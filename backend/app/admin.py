from datetime import datetime, timezone
import json
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from app.auth import extract_claim_role, issue_session_token, require_role
from app.database.connection import get_db
from app.database.models import (
    AdminAuditLog,
    AdminUrgentVerification,
    Opportunity,
    PlatformAccount,
    Project,
    Student,
    StudentProfile,
)
from app.opportunities import serialize_opportunity
from app.security import get_client_ip, rate_limiter, sanitize_text, validate_safe_http_url
from app.students import parse_dna_profile

router = APIRouter()

_ADMIN_ALLOWED_DEMO_EMAILS = {"jack.hunter@vybe.ai", "admin@vybe.app", "admin.ashutosh@vybe.app"}
_MENTOR_ALLOWED_DEMO_EMAILS = {
    "arvind.sharma@srmuniversity.ac.in",
    "mentor.arvind@srmuniversity.ac.in",
    "staff.anand@srmuniversity.ac.in",
    "mentor.riya@srm.edu.in",
}


class CatalogueCreatePayload(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    organizer: str = Field(min_length=2, max_length=200)
    type: Literal["Hackathon", "Internship", "Research Program", "Fellowship", "Conference"]
    source_url: str
    source_status: Literal["sourced", "unverified", "stale"] = "sourced"
    dates: str
    deadline: str
    cost: float = Field(ge=0)
    format: Literal["online", "onsite", "hybrid"] = "online"
    location: str = "Remote"
    level: Literal["Beginner", "Intermediate", "Advanced", "All Levels"] = "All Levels"
    description: str
    skills: list[str] = []

    @field_validator("source_url")
    @classmethod
    def check_source_url(cls, value: str) -> str:
        return validate_safe_http_url(value) or ""

    @field_validator("title", "organizer", "description", "location", "dates")
    @classmethod
    def clean_fields(cls, value: str) -> str:
        return sanitize_text(value) or ""


class CataloguePatchPayload(BaseModel):
    id: str | None = None
    source_status: Literal["sourced", "unverified", "stale"] | None = None
    status: Literal["active", "expired", "draft"] | None = None


class OutcomeVerificationPatchPayload(BaseModel):
    outcome_id: str
    verification: Literal["self_reported", "link_supported", "verified"]


class PortalSessionPayload(BaseModel):
    email: str
    role: Literal["student", "staff", "admin"] = "student"
    name: str | None = None


def _serialize_project_as_outcome(project: Project) -> dict:
    has_evidence = any(bool(e.url and e.url.startswith("http")) for e in project.evidence)
    verification = project.verification_status or ("link_supported" if has_evidence else "self_reported")
    return {
        "id": f"proj-{project.id}",
        "student_id": f"student-{project.student_id}",
        "title": project.title,
        "participation": project.category or "Project Lead",
        "reflection": project.description or "Completed milestone deliverables.",
        "skills_gained": [m.title for m in project.milestones][:3] or ["System Design", "Python"],
        "verification": verification,
        "evidence_url": project.evidence[0].url if project.evidence else None,
        "created_at": project.created_at.isoformat() if project.created_at else datetime.utcnow().isoformat(),
    }


def _serialize_urgent(item: AdminUrgentVerification) -> dict:
    return {
        "id": item.slug,
        "studentName": item.student_name,
        "avatarSeed": item.avatar_seed,
        "achievementTitle": item.achievement_title,
        "evidenceType": item.evidence_type,
        "evidenceUrl": item.evidence_url,
        "status": item.status,
        "timestamp": item.timestamp_label,
    }


def _serialize_audit(log: AdminAuditLog) -> dict:
    return {
        "id": log.id,
        "action": log.action,
        "actor": log.actor,
        "target": log.target,
        "details": log.details,
        "timestamp": log.timestamp.isoformat() + "Z" if log.timestamp else datetime.utcnow().isoformat() + "Z",
    }


def _serialize_users(db: Session) -> list[dict]:
    accounts = db.query(PlatformAccount).order_by(PlatformAccount.id.asc()).all()
    seen_emails = set()
    users: list[dict] = []
    for acc in accounts:
        seen_emails.add(acc.email.lower())
        users.append(
            {
                "id": acc.external_id,
                "name": acc.name,
                "email": acc.email,
                "role": acc.role,
                "academic_year": acc.academic_year,
                "department": acc.department,
                "avatar_url": acc.avatar_url,
                "student_id": acc.student_id,
            }
        )

    students = db.query(Student).order_by(Student.id.asc()).all()
    for st in students:
        if (st.email or "").lower() in seen_emails:
            continue
        prof = db.query(StudentProfile).filter(StudentProfile.student_id == st.id).first()
        dna = parse_dna_profile(st, prof)
        users.append(
            {
                "id": f"student-{st.id}",
                "name": st.name,
                "email": st.email,
                "role": "student",
                "academic_year": dna.get("academic_year", "2nd Year"),
                "department": dna.get("department", "Computer Science"),
                "student_id": st.id,
            }
        )
    return users


@router.post("/session")
def resolve_portal_session(
    payload: PortalSessionPayload,
    request: Request,
    db: Session = Depends(get_db),
):
    """Resolve and verify portal login across student, staff (mentor), and admin roles and mint a signed JWT."""
    client_ip = get_client_ip(request)
    rate_limiter.check(f"session:{client_ip}", limit=25, window_seconds=60)

    normalized = (sanitize_text(payload.email, 254) or "").lower()
    if "@" not in normalized:
        raise HTTPException(status_code=400, detail="Valid email address is required.")

    requested_role = payload.role
    account = (
        db.query(PlatformAccount)
        .filter(PlatformAccount.email == normalized)
        .first()
    )

    if account:
        actual_role = account.role.lower()
        if requested_role == "admin" and actual_role != "admin":
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin role not authorized for this account.")
        if requested_role == "staff" and actual_role not in ("staff", "admin"):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Mentor role not authorized for this account.")
        resolved_role = actual_role if requested_role == "student" and actual_role != "student" else requested_role
        student_id_val = account.student_id or 1
        token = issue_session_token(student_id_val, account.email, account.name, role=resolved_role)
        return {
            "success": True,
            "access_token": token,
            "data": {
                "id": student_id_val,
                "external_id": account.external_id,
                "name": account.name,
                "email": account.email,
                "role": resolved_role,
                "academic_year": account.academic_year,
                "department": account.department,
                "avatar_url": account.avatar_url,
            },
        }

    student = db.query(Student).filter(Student.email == normalized).first()
    if student:
        if requested_role in ("admin", "staff"):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Student account cannot escalate to Mentor or Admin role.",
            )
        prof = db.query(StudentProfile).filter(StudentProfile.student_id == student.id).first()
        dna = parse_dna_profile(student, prof)
        token = issue_session_token(student.id, student.email, student.name, role="student")
        return {
            "success": True,
            "access_token": token,
            "data": {
                "id": student.id,
                "external_id": f"student-{student.id}",
                "name": student.name,
                "email": student.email,
                "role": "student",
                "academic_year": dna.get("academic_year", "2nd Year"),
                "department": dna.get("department", "Computer Science"),
                "avatar_url": "/avatars/avatar-1.svg",
            },
        }

    if requested_role == "admin" and normalized not in _ADMIN_ALLOWED_DEMO_EMAILS:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unrecognized administrator email.")
    if requested_role == "staff" and normalized not in (_MENTOR_ALLOWED_DEMO_EMAILS | _ADMIN_ALLOWED_DEMO_EMAILS):
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Unrecognized mentor/faculty email.")

    fallback_name = sanitize_text(
        payload.name.strip()
        if payload.name and payload.name.strip()
        else (
            "Dr. Arvind Sharma"
            if requested_role == "staff"
            else "Jack Hunter"
            if requested_role == "admin"
            else "Aarav Patel"
        ),
        120,
    ) or "Student"
    token = issue_session_token(1, normalized, fallback_name, role=requested_role)
    return {
        "success": True,
        "access_token": token,
        "data": {
            "id": 1,
            "external_id": f"{requested_role}-{abs(hash(normalized)) % 10000}",
            "name": fallback_name,
            "email": normalized,
            "role": requested_role,
            "academic_year": "Faculty" if requested_role == "staff" else "Lead" if requested_role == "admin" else "2nd Year",
            "department": "Computer Science" if requested_role == "staff" else "Platform Admin" if requested_role == "admin" else "Computer Science",
            "avatar_url": "/avatars/avatar-1.svg",
        },
    }


@router.get("/overview")
def get_admin_overview(
    db: Session = Depends(get_db),
    _claims: dict = Depends(require_role("admin")),
):
    opps = db.query(Opportunity).order_by(Opportunity.id.asc()).all()
    projects = db.query(Project).order_by(Project.created_at.desc()).all()
    urgent = db.query(AdminUrgentVerification).order_by(AdminUrgentVerification.id.asc()).all()
    logs = db.query(AdminAuditLog).order_by(AdminAuditLog.timestamp.desc()).limit(40).all()

    return {
        "success": True,
        "data": {
            "catalogue": [serialize_opportunity(o) for o in opps],
            "outcomes_queue": [_serialize_project_as_outcome(p) for p in projects],
            "urgent_queue": [_serialize_urgent(u) for u in urgent],
            "audit_logs": [_serialize_audit(l) for l in logs],
            "users": _serialize_users(db),
        },
    }


@router.get("/users")
def get_admin_users(
    db: Session = Depends(get_db),
    _claims: dict = Depends(require_role("admin")),
):
    logs = db.query(AdminAuditLog).order_by(AdminAuditLog.timestamp.desc()).limit(40).all()
    return {
        "success": True,
        "data": {
            "users": _serialize_users(db),
            "audit_logs": [_serialize_audit(l) for l in logs],
        },
    }


@router.get("/catalogue")
def get_admin_catalogue(
    db: Session = Depends(get_db),
    _claims: dict = Depends(require_role("admin")),
):
    opps = db.query(Opportunity).order_by(Opportunity.id.asc()).all()
    now_ts = datetime.now(timezone.utc).timestamp()
    catalogue = []
    for o in opps:
        serialized = serialize_opportunity(o)
        try:
            deadline_dt = datetime.fromisoformat(o.deadline.replace("Z", "+00:00"))
            is_past = deadline_dt.timestamp() < now_ts
        except Exception:
            is_past = False
        catalogue.append(
            {
                **serialized,
                "is_past_deadline": is_past,
                "needs_freshness_check": o.source_status == "stale",
            }
        )
    return {"success": True, "data": catalogue}


@router.post("/catalogue")
def create_admin_catalogue_item(
    payload: CatalogueCreatePayload,
    db: Session = Depends(get_db),
    claims: dict = Depends(require_role("admin")),
):
    actor = str(claims.get("email") or "admin@vybe.app")
    slug = f"opp-admin-{int(datetime.utcnow().timestamp() * 1000)}"
    now_iso = datetime.utcnow().isoformat() + "Z"
    new_opp = Opportunity(
        slug=slug,
        title=payload.title.strip(),
        organizer=payload.organizer.strip(),
        type=payload.type,
        source_url=payload.source_url.strip(),
        source_status=payload.source_status,
        dates=payload.dates,
        deadline=payload.deadline,
        cost=int(payload.cost),
        format=payload.format,
        location=payload.location,
        level=payload.level,
        eligibility_json=json.dumps(
            {
                "academic_years": ["1st Year", "2nd Year", "3rd Year", "4th Year"],
                "departments": ["Computer Science", "Engineering"],
                "mandatory_criteria": ["Enrolled college student"],
            }
        ),
        description=payload.description.strip(),
        checklist_json=json.dumps([{"task": "Review requirements", "done": True}]),
        skills_json=json.dumps(payload.skills),
        status="active",
        last_checked_at=now_iso,
        is_sample=False,
    )
    db.add(new_opp)
    log = AdminAuditLog(
        action="OPPORTUNITY_INGESTION",
        actor=actor,
        target=slug,
        details=f"Published '{new_opp.title}' into Opportunity Catalogue",
        timestamp=datetime.utcnow(),
    )
    db.add(log)
    db.commit()
    db.refresh(new_opp)
    return {"success": True, "data": serialize_opportunity(new_opp), "audit_log": _serialize_audit(log)}


def _apply_catalogue_patch(opp: Opportunity, payload: CataloguePatchPayload, db: Session, actor: str) -> dict:
    if payload.source_status is not None:
        opp.source_status = payload.source_status
    if payload.status is not None:
        opp.status = payload.status
    opp.last_checked_at = datetime.utcnow().isoformat() + "Z"

    log = AdminAuditLog(
        action="CATALOGUE_FRESHNESS_CHECK",
        actor=actor,
        target=opp.slug,
        details=f"Updated '{opp.title}' source_status={opp.source_status}, status={opp.status}",
        timestamp=datetime.utcnow(),
    )
    db.add(log)
    db.commit()
    db.refresh(opp)
    return {"success": True, "data": serialize_opportunity(opp), "audit_log": _serialize_audit(log)}


@router.patch("/catalogue")
def patch_admin_catalogue(
    payload: CataloguePatchPayload,
    db: Session = Depends(get_db),
    claims: dict = Depends(require_role("admin")),
):
    if not payload.id:
        raise HTTPException(status_code=400, detail="Opportunity id is required.")
    opp = db.query(Opportunity).filter(Opportunity.slug == payload.id).first()
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found.")
    return _apply_catalogue_patch(opp, payload, db, str(claims.get("email") or "admin@vybe.app"))


@router.patch("/catalogue/{opp_slug}")
def patch_admin_catalogue_by_slug(
    opp_slug: str,
    payload: CataloguePatchPayload,
    db: Session = Depends(get_db),
    claims: dict = Depends(require_role("admin")),
):
    opp = db.query(Opportunity).filter(Opportunity.slug == opp_slug).first()
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found.")
    return _apply_catalogue_patch(opp, payload, db, str(claims.get("email") or "admin@vybe.app"))


@router.get("/verification")
def get_admin_verification_queue(
    db: Session = Depends(get_db),
    _claims: dict = Depends(require_role("admin")),
):
    projects = db.query(Project).order_by(Project.created_at.desc()).all()
    urgent = db.query(AdminUrgentVerification).order_by(AdminUrgentVerification.id.asc()).all()
    return {
        "success": True,
        "data": [_serialize_project_as_outcome(p) for p in projects],
        "urgent_queue": [_serialize_urgent(u) for u in urgent],
    }


@router.patch("/verification")
def update_outcome_verification(
    payload: OutcomeVerificationPatchPayload,
    db: Session = Depends(get_db),
    claims: dict = Depends(require_role("admin")),
):
    raw_id = payload.outcome_id.strip()
    numeric_id = None
    if raw_id.startswith("proj-") and raw_id[5:].isdigit():
        numeric_id = int(raw_id[5:])
    elif raw_id.startswith("out-") and raw_id[4:].isdigit():
        numeric_id = int(raw_id[4:])
    elif raw_id.isdigit():
        numeric_id = int(raw_id)

    project = db.query(Project).filter(Project.id == numeric_id).first() if numeric_id else None
    if not project:
        raise HTTPException(status_code=404, detail="Outcome record not found.")

    project.verification_status = payload.verification
    project.updated_at = datetime.utcnow()

    log = AdminAuditLog(
        action="VERIFICATION_REVIEW",
        actor=str(claims.get("email") or "admin@vybe.app"),
        target=raw_id,
        details=f"Updated '{project.title}' verification status to '{payload.verification}'",
        timestamp=datetime.utcnow(),
    )
    db.add(log)
    db.commit()
    db.refresh(project)

    return {
        "success": True,
        "data": _serialize_project_as_outcome(project),
        "audit_log": _serialize_audit(log),
    }


@router.post("/urgent-queue/{item_slug}/approve")
def approve_urgent_verification(
    item_slug: str,
    db: Session = Depends(get_db),
    claims: dict = Depends(require_role("admin")),
):
    item = (
        db.query(AdminUrgentVerification)
        .filter(AdminUrgentVerification.slug == item_slug)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Urgent verification item not found.")

    item.status = "verified"
    log = AdminAuditLog(
        action="CRYPTOGRAPHIC_ATTESTATION",
        actor=str(claims.get("email") or "admin@vybe.app"),
        target=item.slug,
        details=f"Approved urgent proof for {item.student_name}: {item.achievement_title}",
        timestamp=datetime.utcnow(),
    )
    db.add(log)
    db.commit()
    db.refresh(item)
    return {"success": True, "data": _serialize_urgent(item), "audit_log": _serialize_audit(log)}
