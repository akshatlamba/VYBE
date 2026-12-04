from datetime import datetime
import json
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from app.auth import (
    extract_claim_role,
    require_authenticated_student,
    require_claims,
    verify_student_ownership,
)
from app.database.connection import get_db
from app.database.models import (
    Application,
    ApplicationTask,
    Event,
    EventWatchlist,
    Opportunity,
    Student,
    StudentProfile,
)
from app.security import sanitize_text
from app.students import parse_dna_profile

opportunities_router = APIRouter()
applications_router = APIRouter()


class ApplicationCreatePayload(BaseModel):
    opportunity_id: str = Field(min_length=1, max_length=120)
    stage: Literal["saved", "preparing", "applied", "attended", "done", "withdrawn"] = "preparing"
    notes: str | None = Field(default=None, max_length=2000)
    student_id: int = Field(default=1, gt=0)
    student_key: str = Field(default="persona-beginner-001", min_length=1, max_length=120)

    @field_validator("opportunity_id", "notes", "student_key", mode="before")
    @classmethod
    def sanitize_fields(cls, value):
        return sanitize_text(value)


class ApplicationUpdatePayload(BaseModel):
    id: str | None = Field(default=None, max_length=120)
    stage: Literal["saved", "preparing", "applied", "attended", "done", "withdrawn"]
    notes: str | None = Field(default=None, max_length=2000)

    @field_validator("id", "notes", mode="before")
    @classmethod
    def sanitize_fields(cls, value):
        return sanitize_text(value)


class TaskCreatePayload(BaseModel):
    title: str = Field(min_length=2, max_length=200)
    due_date: str | None = Field(default=None, max_length=32)
    priority: Literal["low", "medium", "high"] = "medium"

    @field_validator("title", "due_date", mode="before")
    @classmethod
    def sanitize_fields(cls, value):
        return sanitize_text(value)


class TaskUpdatePayload(BaseModel):
    completed: bool | None = None
    title: str | None = Field(default=None, max_length=200)
    priority: Literal["low", "medium", "high"] | None = None

    @field_validator("title", mode="before")
    @classmethod
    def sanitize_fields(cls, value):
        return sanitize_text(value)


def serialize_opportunity(opp: Opportunity) -> dict:
    try:
        eligibility = json.loads(opp.eligibility_json)
    except Exception:
        eligibility = {"academic_years": [], "departments": [], "mandatory_criteria": []}

    try:
        checklist = json.loads(opp.checklist_json)
    except Exception:
        checklist = []

    try:
        skills = json.loads(opp.skills_json)
    except Exception:
        skills = []

    return {
        "id": opp.slug,
        "title": opp.title,
        "organizer": opp.organizer,
        "type": opp.type,
        "source_url": opp.source_url,
        "source_status": opp.source_status,
        "dates": opp.dates,
        "deadline": opp.deadline,
        "cost": opp.cost,
        "format": opp.format,
        "location": opp.location,
        "level": opp.level,
        "eligibility": eligibility,
        "description": opp.description,
        "preparation_checklist": checklist,
        "skills": skills,
        "status": opp.status,
        "last_checked_at": opp.last_checked_at,
        "is_sample": opp.is_sample,
    }


def _normalize_list_field(val, default: list[str]) -> list[str]:
    if isinstance(val, list):
        return [str(x).strip() for x in val if str(x).strip()] or default
    if isinstance(val, str):
        return [s.strip() for s in val.split(",") if s.strip()] or default
    return default


def _resolve_student_context(db: Session, student_id: int = 1, persona: str | None = None) -> dict:
    if persona == "startup":
        return {
            "name": "Riya Sen",
            "academic_year": "3rd Year",
            "department": "Business",
            "budget_max": 5000,
            "preferred_format": "hybrid",
            "skills": ["Product Management", "Figma", "Pitching"],
            "interests": ["Startups", "Venture Capital", "AI Products"],
            "primary_goal": "startup",
            "skill_level": "Intermediate",
        }
    if persona == "research":
        return {
            "name": "Kabir Mehta",
            "academic_year": "4th Year",
            "department": "Computer Science",
            "budget_max": 10000,
            "preferred_format": "any",
            "skills": ["PyTorch", "Machine Learning", "Distributed Systems"],
            "interests": ["LLM Architectures", "Research Labs", "Open Source AI"],
            "primary_goal": "research",
            "skill_level": "Advanced",
        }

    student = db.query(Student).filter(Student.id == student_id).first() or db.query(Student).first()
    if student:
        profile = db.query(StudentProfile).filter(StudentProfile.student_id == student.id).first()
        dna = parse_dna_profile(student, profile)
        return {
            "name": dna.get("name", "Aarav Patel"),
            "academic_year": dna.get("academic_year", "2nd Year"),
            "department": dna.get("department", "Computer Science"),
            "budget_max": int(dna.get("budget_max") or 1000),
            "preferred_format": dna.get("preferred_format", "online"),
            "skills": _normalize_list_field(dna.get("skills"), ["Python", "HTML/CSS", "Git"]),
            "interests": _normalize_list_field(dna.get("interests"), ["Web Development", "AI Agents", "Internships"]),
            "primary_goal": dna.get("goal", "internship"),
            "skill_level": dna.get("skill_level", "Beginner"),
        }

    return {
        "name": "Aarav Patel",
        "academic_year": "2nd Year",
        "department": "Computer Science",
        "budget_max": 1000,
        "preferred_format": "online",
        "skills": ["Python", "HTML/CSS", "Git"],
        "interests": ["Web Development", "AI Agents", "Internships"],
        "primary_goal": "internship",
        "skill_level": "Beginner",
    }


def _evaluate_opportunity(student: dict, opp_dict: dict) -> tuple[dict, dict, dict]:
    elig = opp_dict.get("eligibility", {})
    allowed_years = elig.get("academic_years", [])
    allowed_depts = elig.get("departments", [])
    cost = int(opp_dict.get("cost") or 0)
    budget_max = int(student.get("budget_max") or 1000)

    failures = []
    if opp_dict.get("status") == "expired":
        failures.append("Opportunity deadline has expired.")
    if allowed_years and student["academic_year"] not in allowed_years:
        failures.append(f"Requires academic year in {', '.join(allowed_years)}")
    if allowed_depts and student["department"] not in allowed_depts:
        failures.append(f"Targeted at {', '.join(allowed_depts)}")
    if cost > budget_max:
        failures.append(f"Participation fee ₹{cost} exceeds your ₹{budget_max} limit")

    eligibility_result = {
        "eligible": len(failures) == 0,
        "reasons": failures if failures else ["Meets academic year, department, and budget criteria."],
    }

    opp_skills = [s.lower() for s in opp_dict.get("skills", [])]
    student_skills = [s.lower() for s in student.get("skills", [])]
    student_interests = [i.lower() for i in student.get("interests", [])]

    skill_matches = [s for s in opp_skills if any(s in ss or ss in s for ss in student_skills)]
    interest_hits = [s for s in opp_skills if any(s in ii or ii in s for ii in student_interests)]

    interests_score = min(30, 15 + len(interest_hits) * 8)
    goals_score = 22 if str(student.get("primary_goal", "")).lower() in opp_dict.get("type", "").lower() or len(interest_hits) > 0 else 18
    budget_score = 15 if cost == 0 or cost <= budget_max else 0
    schedule_score = 13
    format_score = 10 if student.get("preferred_format") in ("any", opp_dict.get("format")) else 7
    level_score = 5 if opp_dict.get("level") in ("All Levels", student.get("skill_level")) else 3
    total_score = min(98, interests_score + goals_score + budget_score + schedule_score + format_score + level_score)

    reasons = []
    if interest_hits:
        reasons.append(f"Matches your active interests ({', '.join(interest_hits[:2])}).")
    if cost == 0:
        reasons.append("Zero registration fee fits cleanly within your budget.")
    if allowed_depts:
        reasons.append(f"Open to {student['department']} ({student['academic_year']}).")
    if not reasons:
        reasons.append("Broad skill alignment with your VYBE Student DNA.")

    fit_breakdown = {
        "total_score": total_score,
        "interests_score": interests_score,
        "goals_score": goals_score,
        "budget_score": budget_score,
        "schedule_score": schedule_score,
        "format_score": format_score,
        "level_score": level_score,
        "reasons": reasons,
    }

    checklist = opp_dict.get("preparation_checklist", [])
    done_count = sum(1 for c in checklist if c.get("done"))
    total_count = max(len(checklist), 1)
    readiness_pct = round((done_count / total_count) * 100)
    missing_skills = [s for s in opp_dict.get("skills", []) if s.lower() not in skill_matches]
    readiness = {
        "prerequisitesMet": len(failures) == 0,
        "skillsToStrengthen": missing_skills[:3],
        "checklistRatio": f"{done_count} of {total_count} complete",
        "readinessPercentage": readiness_pct,
        "summaryLine": f"{done_count}/{total_count} prep tasks ready",
    }

    return eligibility_result, fit_breakdown, readiness


def serialize_application(app: Application, opp_map: dict[str, dict]) -> dict:
    try:
        fit_breakdown = json.loads(app.fit_breakdown_json)
    except Exception:
        fit_breakdown = {}
    try:
        readiness_snapshot = json.loads(app.readiness_snapshot_json)
    except Exception:
        readiness_snapshot = {}

    return {
        "id": app.slug,
        "student_id": app.student_key,
        "opportunity_id": app.opportunity_slug,
        "opportunity": opp_map.get(app.opportunity_slug),
        "stage": app.stage,
        "notes": app.notes,
        "fit_score": app.fit_score,
        "fit_breakdown": fit_breakdown,
        "readiness_snapshot": readiness_snapshot,
        "tasks": [
            {
                "id": t.slug,
                "application_id": app.slug,
                "title": t.title,
                "due_date": t.due_date,
                "priority": t.priority,
                "completed": t.completed,
            }
            for t in sorted(app.tasks, key=lambda item: item.id)
        ],
        "created_at": app.created_at.isoformat() if app.created_at else datetime.utcnow().isoformat(),
        "updated_at": app.updated_at.isoformat() if app.updated_at else datetime.utcnow().isoformat(),
    }


# ==========================================
# OPPORTUNITIES ENDPOINTS
# ==========================================

@opportunities_router.get("/")
def list_opportunities(
    type: str | None = None,
    search: str | None = None,
    db: Session = Depends(get_db),
):
    rows = db.query(Opportunity).order_by(Opportunity.id.asc()).all()
    items = [serialize_opportunity(r) for r in rows]

    if type and type.lower() != "all":
        t_low = type.lower()
        items = [o for o in items if t_low in o["type"].lower()]

    if search and search.strip():
        q = search.strip().lower()
        items = [
            o
            for o in items
            if q in o["title"].lower()
            or q in o["organizer"].lower()
            or any(q in s.lower() for s in o["skills"])
        ]

    return {"success": True, "data": items}


@opportunities_router.get("/recommended")
def get_recommended_opportunities(
    student_id: int = 1,
    persona: str | None = None,
    db: Session = Depends(get_db),
):
    student = _resolve_student_context(db, student_id=student_id, persona=persona)
    rows = db.query(Opportunity).order_by(Opportunity.id.asc()).all()
    all_opps = [serialize_opportunity(r) for r in rows]

    recommendations = []
    for opp in all_opps:
        eligibility, fit, readiness = _evaluate_opportunity(student, opp)
        if not eligibility["eligible"]:
            continue
        recommendations.append(
            {
                **opp,
                "fit_score": fit["total_score"],
                "fit_breakdown": fit,
                "readiness": readiness,
                "explanation_line": f"{fit['total_score']}/100 fit | Eligible | {readiness['summaryLine']}",
            }
        )

    recommendations.sort(key=lambda x: x["fit_score"], reverse=True)

    return {
        "success": True,
        "data": {
            "student_context": {
                "name": student["name"],
                "department": student["department"],
                "academic_year": student["academic_year"],
                "primary_goal": student["primary_goal"],
            },
            "total_considered": len(all_opps),
            "total_eligible": len(recommendations),
            "recommendations": recommendations,
        },
    }


@opportunities_router.get("/compare")
def compare_opportunities(
    ids: str = "",
    student_id: int = 1,
    persona: str | None = None,
    db: Session = Depends(get_db),
):
    slugs = [s.strip() for s in ids.split(",") if s.strip()]
    if len(slugs) < 2:
        raise HTTPException(
            status_code=400,
            detail="Compare requires at least 2 valid opportunity IDs.",
        )

    student = _resolve_student_context(db, student_id=student_id, persona=persona)
    rows = db.query(Opportunity).filter(Opportunity.slug.in_(slugs)).all()
    by_slug = {r.slug: serialize_opportunity(r) for r in rows}

    comparison = []
    for slug in slugs:
        opp = by_slug.get(slug)
        if not opp:
            continue
        eligibility, fit, readiness = _evaluate_opportunity(student, opp)
        comparison.append(
            {
                "id": opp["id"],
                "title": opp["title"],
                "organizer": opp["organizer"],
                "type": opp["type"],
                "source_status": opp["source_status"],
                "format": opp["format"],
                "cost": opp["cost"],
                "deadline": opp["deadline"],
                "level": opp["level"],
                "skills": opp["skills"],
                "eligibility": eligibility,
                "fit_score": fit["total_score"],
                "fit_breakdown": fit,
                "readiness": readiness,
            }
        )

    if len(comparison) < 2:
        raise HTTPException(
            status_code=400,
            detail="Compare requires at least 2 valid opportunity IDs.",
        )

    return {"success": True, "data": comparison}


@opportunities_router.get("/{opp_slug}")
def get_opportunity_detail(
    opp_slug: str,
    student_id: int = 1,
    persona: str | None = None,
    db: Session = Depends(get_db),
):
    row = db.query(Opportunity).filter(Opportunity.slug == opp_slug).first()
    if not row:
        raise HTTPException(status_code=404, detail="Opportunity not found.")

    opp = serialize_opportunity(row)
    student = _resolve_student_context(db, student_id=student_id, persona=persona)
    eligibility, fit, readiness = _evaluate_opportunity(student, opp)

    return {
        "success": True,
        "data": {
            **opp,
            "eligibility_result": eligibility,
            "fit_score": fit["total_score"],
            "fit_breakdown": fit,
            "readiness": readiness,
        },
    }


@opportunities_router.get("/{opp_slug}/readiness")
def get_opportunity_readiness(
    opp_slug: str,
    student_id: int = 1,
    persona: str | None = None,
    db: Session = Depends(get_db),
):
    row = db.query(Opportunity).filter(Opportunity.slug == opp_slug).first()
    if not row:
        raise HTTPException(status_code=404, detail="Opportunity not found.")

    opp = serialize_opportunity(row)
    student = _resolve_student_context(db, student_id=student_id, persona=persona)
    _, _, readiness = _evaluate_opportunity(student, opp)

    return {"success": True, "data": readiness}


# ==========================================
# ACTION TRACKER APPLICATIONS & TASKS
# ==========================================

@applications_router.get("/")
def list_applications(
    student_id: int | None = None,
    student_key: str | None = None,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db),
):
    role = extract_claim_role(claims)
    if student_id is not None:
        verify_student_ownership(student_id, current_student, claims)

    if student_key and role not in {"staff", "admin"}:
        other_owner = (
            db.query(Application)
            .filter(
                Application.student_key == student_key,
                Application.student_id != current_student.id,
            )
            .first()
        )
        if other_owner:
            raise HTTPException(
                status_code=403,
                detail="Forbidden: you can only access your own applications.",
            )

    query = db.query(Application)
    if role in {"staff", "admin"}:
        if student_key:
            query = query.filter(Application.student_key == student_key)
        elif student_id is not None:
            query = query.filter(Application.student_id == student_id)
    else:
        query = query.filter(Application.student_id == (student_id or current_student.id))
        if student_key:
            query = query.filter(Application.student_key == student_key)

    apps = query.order_by(Application.updated_at.desc()).all()

    opps = db.query(Opportunity).all()
    opp_map = {o.slug: serialize_opportunity(o) for o in opps}

    return {
        "success": True,
        "data": [serialize_application(a, opp_map) for a in apps],
    }


@applications_router.post("/")
def create_or_upsert_application(
    payload: ApplicationCreatePayload,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db),
):
    verify_student_ownership(payload.student_id, current_student, claims)
    opp = db.query(Opportunity).filter(Opportunity.slug == payload.opportunity_id).first()
    if not opp:
        raise HTTPException(status_code=404, detail="Opportunity not found.")

    opp_dict = serialize_opportunity(opp)
    student_ctx = _resolve_student_context(db, student_id=payload.student_id)
    _, fit, readiness = _evaluate_opportunity(student_ctx, opp_dict)

    existing = (
        db.query(Application)
        .filter(
            Application.student_id == payload.student_id,
            Application.opportunity_slug == payload.opportunity_id,
        )
        .first()
    )

    if existing:
        existing.stage = payload.stage
        if payload.notes:
            existing.notes = payload.notes
        existing.updated_at = datetime.utcnow()
        app_row = existing
    else:
        slug = f"app-{int(datetime.utcnow().timestamp() * 1000)}"
        app_row = Application(
            slug=slug,
            student_id=payload.student_id,
            student_key=payload.student_key,
            opportunity_slug=opp.slug,
            stage=payload.stage,
            notes=payload.notes or "Added to tracker from Opportunity Radar.",
            fit_score=fit["total_score"],
            fit_breakdown_json=json.dumps(fit),
            readiness_snapshot_json=json.dumps(
                {
                    "prerequisites_met": readiness["prerequisitesMet"],
                    "skills_to_strengthen": readiness["skillsToStrengthen"],
                    "checklist_completion_ratio": readiness["checklistRatio"],
                    "readiness_percentage": readiness["readinessPercentage"],
                }
            ),
        )
        db.add(app_row)
        db.flush()

        for idx, item in enumerate(opp_dict["preparation_checklist"]):
            db.add(
                ApplicationTask(
                    slug=f"task-{slug}-{idx}",
                    application_id=app_row.id,
                    title=item.get("task", "Complete milestone"),
                    due_date=datetime.utcnow().strftime("%Y-%m-%d"),
                    priority="high" if idx == 0 else "medium",
                    completed=bool(item.get("done", False)),
                )
            )

    # Sync watchlist entry when matching Event ID exists
    try:
        numeric_ev = int("".join(ch for ch in opp.slug if ch.isdigit()) or 0)
        if numeric_ev and db.query(Event).filter(Event.id == numeric_ev).first():
            w = (
                db.query(EventWatchlist)
                .filter(
                    EventWatchlist.student_id == payload.student_id,
                    EventWatchlist.event_id == numeric_ev,
                )
                .first()
            )
            if not w:
                db.add(
                    EventWatchlist(
                        student_id=payload.student_id,
                        event_id=numeric_ev,
                        stage=payload.stage,
                        notes=payload.notes,
                    )
                )
            else:
                w.stage = payload.stage
    except Exception:
        pass

    db.commit()
    db.refresh(app_row)
    return {
        "success": True,
        "data": serialize_application(app_row, {opp.slug: opp_dict}),
    }


@applications_router.patch("/")
def patch_application(
    payload: ApplicationUpdatePayload,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db),
):
    if not payload.id:
        raise HTTPException(status_code=400, detail="Application id is required.")
    return patch_application_by_slug(
        payload.id,
        payload,
        claims=claims,
        current_student=current_student,
        db=db,
    )


@applications_router.patch("/{app_slug}")
def patch_application_by_slug(
    app_slug: str,
    payload: ApplicationUpdatePayload,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db),
):
    app_row = db.query(Application).filter(Application.slug == app_slug).first()
    if not app_row:
        raise HTTPException(status_code=404, detail="Application not found.")

    verify_student_ownership(
        app_row.student_id if app_row.student_id is not None else 1,
        current_student,
        claims,
    )

    app_row.stage = payload.stage
    if payload.notes is not None:
        app_row.notes = payload.notes
    app_row.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(app_row)

    opp = db.query(Opportunity).filter(Opportunity.slug == app_row.opportunity_slug).first()
    opp_map = {opp.slug: serialize_opportunity(opp)} if opp else {}
    return {
        "success": True,
        "data": serialize_application(app_row, opp_map),
    }


@applications_router.post("/{app_slug}/tasks")
def add_application_task(
    app_slug: str,
    payload: TaskCreatePayload,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db),
):
    app_row = db.query(Application).filter(Application.slug == app_slug).first()
    if not app_row:
        raise HTTPException(status_code=404, detail="Application not found.")

    verify_student_ownership(
        app_row.student_id if app_row.student_id is not None else 1,
        current_student,
        claims,
    )

    task = ApplicationTask(
        slug=f"task-{int(datetime.utcnow().timestamp() * 1000)}",
        application_id=app_row.id,
        title=payload.title.strip(),
        due_date=payload.due_date or datetime.utcnow().strftime("%Y-%m-%d"),
        priority=payload.priority,
        completed=False,
    )
    app_row.updated_at = datetime.utcnow()
    db.add(task)
    db.commit()
    db.refresh(task)

    return {
        "success": True,
        "data": {
            "id": task.slug,
            "application_id": app_row.slug,
            "title": task.title,
            "due_date": task.due_date,
            "priority": task.priority,
            "completed": task.completed,
        },
    }


@applications_router.patch("/{app_slug}/tasks/{task_slug}")
def update_application_task(
    app_slug: str,
    task_slug: str,
    payload: TaskUpdatePayload,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db),
):
    app_row = db.query(Application).filter(Application.slug == app_slug).first()
    if not app_row:
        raise HTTPException(status_code=404, detail="Application not found.")

    verify_student_ownership(
        app_row.student_id if app_row.student_id is not None else 1,
        current_student,
        claims,
    )

    task = (
        db.query(ApplicationTask)
        .filter(
            ApplicationTask.application_id == app_row.id,
            ApplicationTask.slug == task_slug,
        )
        .first()
    )
    if not task:
        raise HTTPException(status_code=404, detail="Task not found.")

    if payload.completed is not None:
        task.completed = payload.completed
    else:
        task.completed = not task.completed

    if payload.title is not None:
        task.title = payload.title.strip()
    if payload.priority is not None:
        task.priority = payload.priority

    app_row.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(task)

    return {
        "success": True,
        "data": {
            "id": task.slug,
            "application_id": app_row.slug,
            "title": task.title,
            "due_date": task.due_date,
            "priority": task.priority,
            "completed": task.completed,
        },
    }
