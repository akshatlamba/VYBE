from datetime import datetime, timedelta
import json

from fastapi import APIRouter, Depends, HTTPException, Query, Request
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.auth import (
    extract_claim_role,
    require_authenticated_student,
    require_claims,
    verify_student_ownership,
)
from app.database.connection import get_db
from app.database.models import (
    Student,
    CommunityPost,
    CommunityComment,
    CommunityVote,
    CommunityReport,
    CommunityChannel,
    CommunityChannelMessage,
)
from app.security import (
    get_client_ip,
    rate_limiter,
    sanitize_text,
    validate_safe_http_url,
)

router = APIRouter()


# ==========================================
# REQUEST SCHEMAS
# ==========================================

class PostCreate(BaseModel):
    student_id: int = Field(gt=0)
    signal_id: str | None = Field(default=None, max_length=100)
    post_type: str = "discussion"
    content: str = Field(min_length=5, max_length=3000)
    source_url: str | None = Field(default=None, max_length=1000)

    @field_validator("signal_id", mode="before")
    @classmethod
    def clean_signal_id(cls, value):
        return sanitize_text(value, max_length=100)

    @field_validator("content")
    @classmethod
    def clean_content(cls, value):
        value = sanitize_text(value) or ""
        if len(value) < 5:
            raise ValueError("Please write at least 5 characters.")
        return value

    @field_validator("post_type")
    @classmethod
    def validate_post_type(cls, value):
        if value not in {"discussion", "note", "question"}:
            raise ValueError("Invalid post type.")
        return value

    @field_validator("source_url")
    @classmethod
    def validate_source_url(cls, value):
        return validate_safe_http_url(value)


class CommentCreate(BaseModel):
    student_id: int = Field(gt=0)
    content: str = Field(min_length=2, max_length=1500)
    parent_comment_id: int | None = Field(default=None, gt=0)

    @field_validator("content")
    @classmethod
    def clean_content(cls, value):
        value = sanitize_text(value) or ""
        if len(value) < 2:
            raise ValueError("Comment is too short.")
        return value


class VoteCreate(BaseModel):
    student_id: int = Field(gt=0)


class ReportCreate(BaseModel):
    reporter_student_id: int = Field(gt=0)
    target_type: str
    target_id: int = Field(gt=0)
    reason: str
    details: str | None = Field(default=None, max_length=1000)

    @field_validator("details", mode="before")
    @classmethod
    def clean_details(cls, value):
        return sanitize_text(value, max_length=1000)

    @field_validator("target_type")
    @classmethod
    def validate_target_type(cls, value):
        if value not in {"post", "comment"}:
            raise ValueError("Target must be a post or comment.")
        return value

    @field_validator("reason")
    @classmethod
    def validate_reason(cls, value):
        allowed = {
            "spam",
            "harassment",
            "misinformation",
            "inappropriate",
            "impersonation",
            "other",
        }
        if value not in allowed:
            raise ValueError("Please select a valid report reason.")
        return value


# ==========================================
# HELPERS
# ==========================================

def require_student(db: Session, student_id: int):
    student = db.query(Student).filter(Student.id == student_id).first()
    if not student:
        raise HTTPException(status_code=404, detail="Student not found.")
    return student


def check_rate_limit(db, model, student_field, student_id, seconds):
    cutoff = datetime.utcnow() - timedelta(seconds=seconds)
    recent = (
        db.query(model)
        .filter(
            getattr(model, student_field) == student_id,
            model.created_at >= cutoff,
        )
        .first()
    )
    if recent:
        raise HTTPException(
            status_code=429,
            detail=f"Please wait {seconds} seconds before posting again.",
        )


def post_to_dict(post, db):
    author = db.query(Student).filter(Student.id == post.student_id).first()
    helpful_count = (
        db.query(CommunityVote)
        .filter(CommunityVote.post_id == post.id)
        .count()
    )
    comment_count = (
        db.query(CommunityComment)
        .filter(
            CommunityComment.post_id == post.id,
            CommunityComment.status == "visible",
        )
        .count()
    )

    return {
        "id": post.id,
        "student_id": post.student_id,
        "author_name": author.name if author else "Student",
        "signal_id": post.signal_id,
        "post_type": post.post_type,
        "content": post.content,
        "source_url": post.source_url,
        "status": post.status,
        "helpful_count": helpful_count,
        "comment_count": comment_count,
        "created_at": post.created_at.isoformat() if post.created_at else None,
    }


def comment_to_dict(comment, db):
    author = db.query(Student).filter(Student.id == comment.student_id).first()
    return {
        "id": comment.id,
        "post_id": comment.post_id,
        "student_id": comment.student_id,
        "author_name": author.name if author else "Student",
        "parent_comment_id": comment.parent_comment_id,
        "content": comment.content,
        "created_at": comment.created_at.isoformat() if comment.created_at else None,
    }


# ==========================================
# CREATE A COMMUNITY POST
# ==========================================

@router.post("/posts")
def create_post(
    payload: PostCreate,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db),
):
    verify_student_ownership(payload.student_id, current_student, claims)
    require_student(db, payload.student_id)

    check_rate_limit(
        db, CommunityPost, "student_id", payload.student_id, 30
    )

    duplicate = (
        db.query(CommunityPost)
        .filter(
            CommunityPost.student_id == payload.student_id,
            CommunityPost.content == payload.content,
            CommunityPost.created_at >= datetime.utcnow() - timedelta(hours=24),
        )
        .first()
    )
    if duplicate:
        raise HTTPException(
            status_code=409,
            detail="You have already posted this content recently.",
        )

    post = CommunityPost(
        student_id=payload.student_id,
        signal_id=payload.signal_id,
        post_type=payload.post_type,
        content=payload.content,
        source_url=payload.source_url,
        status="visible",
    )

    db.add(post)
    db.commit()
    db.refresh(post)

    return {
        "success": True,
        "message": "Community post created.",
        "data": post_to_dict(post, db),
    }


# ==========================================
# GET COMMUNITY POSTS
# ==========================================

@router.get("/posts")
def get_posts(
    signal_id: str | None = Query(default=None, max_length=100),
    post_type: str | None = Query(default=None),
    limit: int = Query(default=20, ge=1, le=50),
    offset: int = Query(default=0, ge=0),
    db: Session = Depends(get_db),
):
    query = db.query(CommunityPost).filter(
        CommunityPost.status == "visible"
    )

    if signal_id:
        query = query.filter(CommunityPost.signal_id == signal_id)

    if post_type:
        if post_type not in {"discussion", "note", "question"}:
            raise HTTPException(status_code=400, detail="Invalid post type.")
        query = query.filter(CommunityPost.post_type == post_type)

    total = query.count()
    posts = (
        query.order_by(desc(CommunityPost.created_at))
        .offset(offset)
        .limit(limit)
        .all()
    )

    return {
        "success": True,
        "total": total,
        "data": [post_to_dict(post, db) for post in posts],
    }


# ==========================================
# ADD A COMMENT OR REPLY
# ==========================================

@router.post("/posts/{post_id}/comments")
def create_comment(
    post_id: int,
    payload: CommentCreate,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db),
):
    verify_student_ownership(payload.student_id, current_student, claims)
    require_student(db, payload.student_id)

    post = (
        db.query(CommunityPost)
        .filter(
            CommunityPost.id == post_id,
            CommunityPost.status == "visible",
        )
        .first()
    )
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")

    check_rate_limit(
        db, CommunityComment, "student_id", payload.student_id, 10
    )

    if payload.parent_comment_id:
        parent = (
            db.query(CommunityComment)
            .filter(
                CommunityComment.id == payload.parent_comment_id,
                CommunityComment.post_id == post_id,
                CommunityComment.status == "visible",
            )
            .first()
        )
        if not parent:
            raise HTTPException(
                status_code=404,
                detail="Parent comment not found in this discussion.",
            )

    duplicate = (
        db.query(CommunityComment)
        .filter(
            CommunityComment.student_id == payload.student_id,
            CommunityComment.post_id == post_id,
            CommunityComment.content == payload.content,
            CommunityComment.created_at >= datetime.utcnow() - timedelta(hours=24),
        )
        .first()
    )
    if duplicate:
        raise HTTPException(
            status_code=409,
            detail="You have already sent this comment recently.",
        )

    comment = CommunityComment(
        post_id=post_id,
        student_id=payload.student_id,
        parent_comment_id=payload.parent_comment_id,
        content=payload.content,
        status="visible",
    )

    db.add(comment)
    db.commit()
    db.refresh(comment)

    return {
        "success": True,
        "message": "Comment added.",
        "data": comment_to_dict(comment, db),
    }


# ==========================================
# GET COMMENTS FOR A POST
# ==========================================

@router.get("/posts/{post_id}/comments")
def get_comments(post_id: int, db: Session = Depends(get_db)):
    post = (
        db.query(CommunityPost)
        .filter(
            CommunityPost.id == post_id,
            CommunityPost.status == "visible",
        )
        .first()
    )
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")

    comments = (
        db.query(CommunityComment)
        .filter(
            CommunityComment.post_id == post_id,
            CommunityComment.status == "visible",
        )
        .order_by(CommunityComment.created_at.asc())
        .all()
    )

    return {
        "success": True,
        "total": len(comments),
        "data": [comment_to_dict(item, db) for item in comments],
    }


# ==========================================
# TOGGLE HELPFUL VOTE
# ==========================================

@router.post("/posts/{post_id}/vote")
def toggle_vote(
    post_id: int,
    payload: VoteCreate,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db),
):
    verify_student_ownership(payload.student_id, current_student, claims)
    require_student(db, payload.student_id)

    post = (
        db.query(CommunityPost)
        .filter(
            CommunityPost.id == post_id,
            CommunityPost.status == "visible",
        )
        .first()
    )
    if not post:
        raise HTTPException(status_code=404, detail="Post not found.")

    existing = (
        db.query(CommunityVote)
        .filter(
            CommunityVote.post_id == post_id,
            CommunityVote.student_id == payload.student_id,
        )
        .first()
    )

    if existing:
        db.delete(existing)
        db.commit()
        action = "removed"
    else:
        vote = CommunityVote(
            post_id=post_id,
            student_id=payload.student_id,
        )
        db.add(vote)
        db.commit()
        action = "added"

    count = (
        db.query(CommunityVote)
        .filter(CommunityVote.post_id == post_id)
        .count()
    )

    return {
        "success": True,
        "action": action,
        "helpful_count": count,
    }


# ==========================================
# REPORT A POST OR COMMENT
# ==========================================

@router.post("/reports")
def create_report(
    payload: ReportCreate,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db),
):
    verify_student_ownership(payload.reporter_student_id, current_student, claims)
    require_student(db, payload.reporter_student_id)

    check_rate_limit(
        db,
        CommunityReport,
        "reporter_student_id",
        payload.reporter_student_id,
        60,
    )

    if payload.target_type == "post":
        target = (
            db.query(CommunityPost)
            .filter(CommunityPost.id == payload.target_id)
            .first()
        )
    else:
        target = (
            db.query(CommunityComment)
            .filter(CommunityComment.id == payload.target_id)
            .first()
        )

    if not target:
        raise HTTPException(status_code=404, detail="Reported content not found.")

    previous = (
        db.query(CommunityReport)
        .filter(
            CommunityReport.reporter_student_id == payload.reporter_student_id,
            CommunityReport.target_type == payload.target_type,
            CommunityReport.target_id == payload.target_id,
            CommunityReport.status == "pending",
        )
        .first()
    )
    if previous:
        raise HTTPException(
            status_code=409,
            detail="You have already reported this content.",
        )

    report = CommunityReport(
        reporter_student_id=payload.reporter_student_id,
        target_type=payload.target_type,
        target_id=payload.target_id,
        reason=payload.reason,
        details=payload.details.strip() if payload.details else None,
        status="pending",
    )

    db.add(report)
    db.commit()
    db.refresh(report)

    return {
        "success": True,
        "message": "Report submitted for review.",
        "report_id": report.id,
        "status": report.status,
    }


# ==========================================
# DISCORD-STYLE COMMUNITY CHANNELS & FEED
# ==========================================

class ChannelMessageCreate(BaseModel):
    author_name: str = Field(min_length=1, max_length=100)
    author_role: str = "builder"
    author_role_label: str | None = "YOU"
    avatar_url: str | None = Field(default=None, max_length=500)
    initials: str = Field(min_length=1, max_length=10)
    content: str = Field(min_length=1, max_length=3000)

    @field_validator("author_name", "author_role_label", "initials", "content", mode="before")
    @classmethod
    def clean_fields(cls, value):
        return sanitize_text(value)

    @field_validator("avatar_url")
    @classmethod
    def check_avatar_url(cls, value):
        if value is None or value == "":
            return None
        value = str(value).strip()
        if value.startswith("/avatars/") and ".." not in value:
            return value
        return validate_safe_http_url(value)


class MessageReactionPayload(BaseModel):
    emoji: str = Field(min_length=1, max_length=16)


def _serialize_channel(ch: CommunityChannel) -> dict:
    try:
        speakers = json.loads(ch.active_speakers_json) if ch.active_speakers_json else None
    except Exception:
        speakers = None
    return {
        "id": ch.slug,
        "name": ch.name,
        "category": ch.category,
        "type": ch.channel_type,
        "unread": ch.unread,
        "topic": ch.topic,
        "activeSpeakers": speakers,
    }


def _serialize_channel_message(msg: CommunityChannelMessage) -> dict:
    try:
        snippet = json.loads(msg.code_snippet_json) if msg.code_snippet_json else None
    except Exception:
        snippet = None
    try:
        embed = json.loads(msg.embed_json) if msg.embed_json else None
    except Exception:
        embed = None
    try:
        reactions = json.loads(msg.reactions_json) if msg.reactions_json else []
    except Exception:
        reactions = []

    return {
        "id": msg.slug,
        "channelId": msg.channel_slug,
        "authorName": msg.author_name,
        "authorRole": msg.author_role,
        "authorRoleLabel": msg.author_role_label,
        "avatarUrl": msg.avatar_url,
        "initials": msg.initials,
        "timestamp": msg.timestamp_label,
        "content": msg.content,
        "isBot": msg.is_bot,
        "codeSnippet": snippet,
        "embed": embed,
        "reactions": reactions,
    }


@router.get("/channels")
def list_community_channels(db: Session = Depends(get_db)):
    channels = db.query(CommunityChannel).order_by(CommunityChannel.sort_order.asc()).all()
    msgs = db.query(CommunityChannelMessage).order_by(CommunityChannelMessage.id.asc()).all()

    messages_by_channel: dict[str, list[dict]] = {ch.slug: [] for ch in channels}
    for msg in msgs:
        messages_by_channel.setdefault(msg.channel_slug, []).append(_serialize_channel_message(msg))

    return {
        "success": True,
        "channels": [_serialize_channel(ch) for ch in channels],
        "messages_by_channel": messages_by_channel,
    }


@router.get("/channels/{channel_slug}/messages")
def get_channel_messages(channel_slug: str, db: Session = Depends(get_db)):
    channel = db.query(CommunityChannel).filter(CommunityChannel.slug == channel_slug).first()
    if not channel:
        raise HTTPException(status_code=404, detail="Channel not found.")
    msgs = (
        db.query(CommunityChannelMessage)
        .filter(CommunityChannelMessage.channel_slug == channel_slug)
        .order_by(CommunityChannelMessage.id.asc())
        .all()
    )
    return {
        "success": True,
        "data": [_serialize_channel_message(m) for m in msgs],
    }


@router.post("/channels/{channel_slug}/messages")
def post_channel_message(
    channel_slug: str,
    payload: ChannelMessageCreate,
    request: Request,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db),
):
    rate_limiter.check(
        f"channel_msg:{current_student.id}:{get_client_ip(request)}",
        limit=30,
        window_seconds=60,
    )
    channel = db.query(CommunityChannel).filter(CommunityChannel.slug == channel_slug).first()
    if not channel:
        raise HTTPException(status_code=404, detail="Channel not found.")

    role = extract_claim_role(claims)
    if role in {"staff", "admin"}:
        safe_author_name = (payload.author_name or current_student.name or "Mentor").strip()
        safe_role = payload.author_role if payload.author_role in {"student", "builder", "mentor", "staff", "admin"} else "mentor"
        safe_label = payload.author_role_label
    else:
        safe_author_name = (current_student.name or payload.author_name or "Student").strip()
        safe_role = payload.author_role if payload.author_role in {"student", "builder"} else "builder"
        raw_label = (payload.author_role_label or "YOU").strip()
        safe_label = "YOU" if raw_label.upper() in {"BOT", "ADMIN", "STAFF", "MENTOR"} else raw_label[:20]

    msg = CommunityChannelMessage(
        slug=f"msg-{int(datetime.utcnow().timestamp() * 1000)}",
        channel_slug=channel_slug,
        author_name=safe_author_name,
        author_role=safe_role,
        author_role_label=safe_label,
        avatar_url=payload.avatar_url,
        initials=(payload.initials or safe_author_name[:2]).strip()[:10],
        timestamp_label="Today at " + datetime.now().strftime("%I:%M %p").lstrip("0"),
        content=(payload.content or "").strip(),
        reactions_json="[]",
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return {
        "success": True,
        "data": _serialize_channel_message(msg),
    }


@router.post("/messages/{msg_slug}/react")
def toggle_channel_message_reaction(
    msg_slug: str,
    payload: MessageReactionPayload,
    request: Request,
    claims: dict = Depends(require_claims),
    current_student: Student = Depends(require_authenticated_student),
    db: Session = Depends(get_db),
):
    rate_limiter.check(
        f"channel_react:{current_student.id}:{get_client_ip(request)}",
        limit=60,
        window_seconds=60,
    )
    msg = (
        db.query(CommunityChannelMessage)
        .filter(CommunityChannelMessage.slug == msg_slug)
        .first()
    )
    if not msg:
        raise HTTPException(status_code=404, detail="Message not found.")

    try:
        reactions = json.loads(msg.reactions_json) if msg.reactions_json else []
    except Exception:
        reactions = []

    found = False
    updated_reactions = []
    for r in reactions:
        if r.get("emoji") == payload.emoji:
            found = True
            if r.get("userReacted"):
                new_count = int(r.get("count", 1)) - 1
                if new_count > 0:
                    updated_reactions.append({**r, "count": new_count, "userReacted": False})
            else:
                updated_reactions.append({**r, "count": int(r.get("count", 0)) + 1, "userReacted": True})
        else:
            updated_reactions.append(r)

    if not found:
        updated_reactions.append({"emoji": payload.emoji, "count": 1, "userReacted": True})

    msg.reactions_json = json.dumps(updated_reactions)
    db.commit()
    db.refresh(msg)
    return {
        "success": True,
        "data": _serialize_channel_message(msg),
    }
