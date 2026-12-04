
import os
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, ConfigDict
from sqlalchemy.orm import Session, joinedload

from app.auth import (
    require_authenticated_student,
    require_claims,
    verify_student_ownership,
)
from app.database.connection import get_db
from app.database.models import EventWatchlist, Notification, Reminder, Student
from app.security import get_client_ip, rate_limiter
from app.worker import claim_due_reminders, process_reminder


router = APIRouter()


class NotificationOut(BaseModel):
    id: int
    student_id: int
    reminder_id: int
    title: str
    message: str
    is_read: bool
    read_at: datetime | None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class NotificationListOut(BaseModel):
    total: int
    unread: int
    notifications: list[NotificationOut]


@router.get("/{student_id}", response_model=NotificationListOut)
def get_notifications(
    student_id: int,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db)
):
    verify_student_ownership(student_id, current_student, claims)
    notifications = (
        db.query(Notification)
        .filter(Notification.student_id == student_id)
        .order_by(Notification.created_at.desc())
        .all()
    )

    unread_count = sum(
        1 for notification in notifications
        if not notification.is_read
    )

    return {
        "total": len(notifications),
        "unread": unread_count,
        "notifications": notifications
    }


@router.patch("/{notification_id}/read", response_model=NotificationOut)
def mark_notification_as_read(
    notification_id: int,
    student_id: int | None = None,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db)
):
    if student_id is not None:
        verify_student_ownership(student_id, current_student, claims)

    query = db.query(Notification).filter(Notification.id == notification_id)
    if student_id is not None:
        query = query.filter(Notification.student_id == student_id)
    notification = query.first()

    if not notification:
        raise HTTPException(
            status_code=404,
            detail="Notification not found."
        )

    verify_student_ownership(notification.student_id, current_student, claims)

    notification.is_read = True
    notification.read_at = datetime.now(timezone.utc)

    db.commit()
    db.refresh(notification)

    return notification


@router.patch("/{student_id}/read-all")
def mark_all_notifications_as_read(
    student_id: int,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db)
):
    verify_student_ownership(student_id, current_student, claims)
    notifications = (
        db.query(Notification)
        .filter(
            Notification.student_id == student_id,
            Notification.is_read.is_(False)
        )
        .all()
    )

    now = datetime.now(timezone.utc)

    for notification in notifications:
        notification.is_read = True
        notification.read_at = now

    db.commit()

    return {
        "message": "All notifications marked as read.",
        "updated_count": len(notifications)
    }


@router.get("/{student_id}/unread-count")
def get_unread_notification_count(
    student_id: int,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db)
):
    verify_student_ownership(student_id, current_student, claims)
    unread_count = (
        db.query(Notification)
        .filter(
            Notification.student_id == student_id,
            Notification.is_read.is_(False)
        )
        .count()
    )

    return {
        "student_id": student_id,
        "unread_count": unread_count
    }


@router.get("/{student_id}/reminders")
def get_student_reminders(
    student_id: int,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db)
):
    """Return scheduled, sent, failed, and cancelled reminders for a student's watchlist."""
    verify_student_ownership(student_id, current_student, claims)
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")

    entries = (
        db.query(EventWatchlist)
        .options(
            joinedload(EventWatchlist.event),
            joinedload(EventWatchlist.reminders),
        )
        .filter(EventWatchlist.student_id == student_id)
        .all()
    )

    reminders_out = []
    for entry in entries:
        for rem in entry.reminders:
            reminders_out.append({
                "id": rem.id,
                "watchlist_id": entry.id,
                "event_id": entry.event_id,
                "event_title": entry.event.title if entry.event else f"Event #{entry.event_id}",
                "event_start": entry.event.start_at.isoformat() if entry.event and entry.event.start_at else None,
                "scheduled_for": rem.scheduled_for.isoformat() if rem.scheduled_for else None,
                "reminder_minutes_before": rem.reminder_minutes_before,
                "status": rem.status,
                "attempts": rem.attempts,
                "max_attempts": rem.max_attempts,
                "sent_at": rem.sent_at.isoformat() if rem.sent_at else None,
                "last_error": rem.last_error,
                "notify_email": entry.notify_email,
                "notify_in_app": entry.notify_in_app,
            })

    reminders_out.sort(key=lambda r: r["scheduled_for"] or "", reverse=True)

    return {
        "student_id": student_id,
        "email": student.email,
        "resend_configured": bool(os.getenv("RESEND_API_KEY")),
        "worker_poll_interval_seconds": 15,
        "reminders": reminders_out,
    }


@router.post("/{student_id}/reminders/process-due")
def trigger_due_reminders_check(
    student_id: int,
    request: Request,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db)
):
    """Run one on-demand pass of the reminder worker for due watchlist reminders."""
    verify_student_ownership(student_id, current_student, claims)
    rate_limiter.check(
        f"process_due:{current_student.id}:{get_client_ip(request)}",
        limit=5,
        window_seconds=60,
    )
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")

    claimed_ids = claim_due_reminders()
    for reminder_id in claimed_ids:
        process_reminder(reminder_id)

    db.expire_all()
    student_reminders = (
        db.query(Reminder)
        .join(EventWatchlist)
        .filter(EventWatchlist.student_id == student_id)
        .all()
    )

    return {
        "success": True,
        "claimed_count": len(claimed_ids),
        "resend_configured": bool(os.getenv("RESEND_API_KEY")),
        "sent_total": sum(1 for r in student_reminders if r.status == "sent"),
        "pending_total": sum(1 for r in student_reminders if r.status == "pending"),
        "failed_total": sum(1 for r in student_reminders if r.status == "failed"),
        "message": (
            f"Processed {len(claimed_ids)} due reminder(s)."
            if claimed_ids
            else "No due reminders pending right now."
        ),
    }
