
from datetime import datetime

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    ForeignKey,
    DateTime,
    Boolean,
    UniqueConstraint
)

from sqlalchemy.orm import declarative_base, relationship


Base = declarative_base()


# ==========================================
# STUDENT
# ==========================================

class Student(Base):
    __tablename__ = "students"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(254), nullable=True, unique=True, index=True)
    interest = Column(String(100), nullable=False)
    skill_level = Column(String(50), nullable=False)
    goal = Column(Text, nullable=False)

    profile = relationship(
        "StudentProfile",
        back_populates="student",
        uselist=False,
        cascade="all, delete-orphan"
    )

    projects = relationship(
        "Project",
        back_populates="student",
        cascade="all, delete-orphan"
    )

    watchlist_entries = relationship(
        "EventWatchlist",
        back_populates="student",
        cascade="all, delete-orphan"
    )

    notifications = relationship(
        "Notification",
        back_populates="student",
        cascade="all, delete-orphan"
    )


# ==========================================
# STUDENT DNA PROFILE
# ==========================================

class StudentProfile(Base):
    __tablename__ = "student_profiles"

    id = Column(Integer, primary_key=True, index=True)

    student_id = Column(
        Integer,
        ForeignKey("students.id"),
        unique=True,
        nullable=False
    )

    skills = Column(Text, nullable=True)
    experience = Column(Text, nullable=True)
    career_goal = Column(String(150), nullable=True)
    learning_preference = Column(String(100), nullable=True)

    student = relationship(
        "Student",
        back_populates="profile"
    )


# ==========================================
# GROWTH PASSPORT: PROJECT
# ==========================================

class Project(Base):
    __tablename__ = "projects"

    id = Column(Integer, primary_key=True, index=True)

    student_id = Column(
        Integer,
        ForeignKey("students.id"),
        nullable=False,
        index=True
    )

    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(100), nullable=True)

    status = Column(
        String(30),
        nullable=False,
        default="not_started"
    )

    verification_status = Column(
        String(30),
        nullable=True,
        default=None
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )

    updated_at = Column(
        DateTime,
        default=datetime.utcnow,
        onupdate=datetime.utcnow,
        nullable=False
    )

    student = relationship(
        "Student",
        back_populates="projects"
    )

    milestones = relationship(
        "Milestone",
        back_populates="project",
        cascade="all, delete-orphan"
    )

    evidence = relationship(
        "ProjectEvidence",
        back_populates="project",
        cascade="all, delete-orphan"
    )


# ==========================================
# GROWTH PASSPORT: MILESTONES
# ==========================================

class Milestone(Base):
    __tablename__ = "milestones"

    id = Column(Integer, primary_key=True, index=True)

    project_id = Column(
        Integer,
        ForeignKey("projects.id"),
        nullable=False,
        index=True
    )

    title = Column(String(150), nullable=False)
    description = Column(Text, nullable=True)

    status = Column(
        String(30),
        nullable=False,
        default="not_started"
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )

    completed_at = Column(DateTime, nullable=True)

    project = relationship(
        "Project",
        back_populates="milestones"
    )


# ==========================================
# GROWTH PASSPORT: EVIDENCE
# ==========================================

class ProjectEvidence(Base):
    __tablename__ = "project_evidence"

    id = Column(Integer, primary_key=True, index=True)

    project_id = Column(
        Integer,
        ForeignKey("projects.id"),
        nullable=False,
        index=True
    )

    title = Column(String(150), nullable=False)
    url = Column(String(1000), nullable=False)

    evidence_type = Column(
        String(50),
        nullable=False,
        default="project_link"
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )

    project = relationship(
        "Project",
        back_populates="evidence"
    )


# ==========================================
# EVENTS
# ==========================================

class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    organizer = Column(String(150), nullable=True)
    category = Column(String(100), nullable=True)

    start_at = Column(
        DateTime(timezone=True),
        nullable=False
    )

    end_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    registration_deadline = Column(
        DateTime(timezone=True),
        nullable=True
    )

    venue = Column(String(250), nullable=True)
    registration_url = Column(String(1000), nullable=True)
    source_url = Column(String(1000), nullable=True)

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )

    watchlist_entries = relationship(
        "EventWatchlist",
        back_populates="event",
        cascade="all, delete-orphan"
    )


# ==========================================
# EVENT WATCHLIST
# ==========================================

class EventWatchlist(Base):
    __tablename__ = "event_watchlist"

    __table_args__ = (
        UniqueConstraint(
            "student_id",
            "event_id",
            name="unique_student_event_watchlist"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    student_id = Column(
        Integer,
        ForeignKey("students.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    event_id = Column(
        Integer,
        ForeignKey("events.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    reminder_enabled = Column(
        Boolean,
        nullable=False,
        default=True
    )

    reminder_minutes_before = Column(
        Integer,
        nullable=False,
        default=1440
    )

    notify_email = Column(
        Boolean,
        nullable=False,
        default=True
    )

    notify_in_app = Column(
        Boolean,
        nullable=False,
        default=True
    )

    sync_to_google_calendar = Column(
        Boolean,
        nullable=False,
        default=False
    )

    created_at = Column(
        DateTime,
        default=datetime.utcnow,
        nullable=False
    )

    student = relationship(
        "Student",
        back_populates="watchlist_entries"
    )

    event = relationship(
        "Event",
        back_populates="watchlist_entries"
    )

    reminders = relationship(
        "Reminder",
        back_populates="watchlist",
        cascade="all, delete-orphan"
    )


# ==========================================
# EVENT REMINDERS
# ==========================================

class Reminder(Base):
    __tablename__ = "reminders"

    __table_args__ = (
        UniqueConstraint(
            "watchlist_id",
            "reminder_minutes_before",
            name="unique_watchlist_reminder_offset"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    watchlist_id = Column(
        Integer,
        ForeignKey("event_watchlist.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    scheduled_for = Column(
        DateTime(timezone=True),
        nullable=False,
        index=True
    )

    reminder_minutes_before = Column(
        Integer,
        nullable=False,
        default=1440
    )

    status = Column(
        String(30),
        nullable=False,
        default="pending",
        index=True
    )

    attempts = Column(
        Integer,
        nullable=False,
        default=0
    )

    max_attempts = Column(
        Integer,
        nullable=False,
        default=5
    )

    locked_until = Column(
        DateTime(timezone=True),
        nullable=True
    )

    sent_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    last_error = Column(Text, nullable=True)

    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=datetime.utcnow
    )

    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )

    watchlist = relationship(
        "EventWatchlist",
        back_populates="reminders"
    )

    notification = relationship(
        "Notification",
        back_populates="reminder",
        uselist=False,
        cascade="all, delete-orphan"
    )


# ==========================================
# IN-APP NOTIFICATIONS
# ==========================================

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(Integer, primary_key=True, index=True)

    student_id = Column(
        Integer,
        ForeignKey("students.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    reminder_id = Column(
        Integer,
        ForeignKey("reminders.id", ondelete="CASCADE"),
        unique=True,
        nullable=False
    )

    title = Column(
        String(200),
        nullable=False
    )

    message = Column(
        Text,
        nullable=False
    )

    is_read = Column(
        Boolean,
        nullable=False,
        default=False
    )

    read_at = Column(
        DateTime(timezone=True),
        nullable=True
    )

    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=datetime.utcnow
    )

    student = relationship(
        "Student",
        back_populates="notifications"
    )

    reminder = relationship(
        "Reminder",
        back_populates="notification"
    )

# ==========================================
# PERSONAL CALENDAR
# ==========================================

class CalendarEntry(Base):
    __tablename__ = "calendar_entries"

    id = Column(Integer, primary_key=True, index=True)
    student_id = Column(
        Integer,
        ForeignKey("students.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)
    category = Column(String(40), nullable=False, default="Personal")

    start_at = Column(DateTime(timezone=True), nullable=False)
    end_at = Column(DateTime(timezone=True), nullable=True)
    all_day = Column(Boolean, nullable=False, default=False)

    reminder_enabled = Column(Boolean, nullable=False, default=False)
    reminder_minutes_before = Column(Integer, nullable=False, default=30)

    created_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now().astimezone()
    )
    updated_at = Column(
        DateTime(timezone=True),
        nullable=False,
        default=lambda: datetime.now().astimezone(),
        onupdate=lambda: datetime.now().astimezone()
    )


# ==========================================
# COMMUNITY: DISCUSSION POSTS
# ==========================================

class CommunityPost(Base):
    __tablename__ = "community_posts"

    id = Column(Integer, primary_key=True, index=True)

    student_id = Column(
        Integer,
        ForeignKey("students.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    signal_id = Column(String(100), nullable=True, index=True)
    post_type = Column(String(30), nullable=False, default="discussion")
    content = Column(Text, nullable=False)
    source_url = Column(String(1000), nullable=True)

    status = Column(String(30), nullable=False, default="visible", index=True)

    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(
        DateTime,
        nullable=False,
        default=datetime.utcnow,
        onupdate=datetime.utcnow
    )


# ==========================================
# COMMUNITY: COMMENTS AND REPLIES
# ==========================================

class CommunityComment(Base):
    __tablename__ = "community_comments"

    id = Column(Integer, primary_key=True, index=True)

    post_id = Column(
        Integer,
        ForeignKey("community_posts.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    student_id = Column(
        Integer,
        ForeignKey("students.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    parent_comment_id = Column(
        Integer,
        ForeignKey("community_comments.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )

    content = Column(Text, nullable=False)
    status = Column(String(30), nullable=False, default="visible", index=True)

    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)


# ==========================================
# COMMUNITY: HELPFUL VOTES
# ==========================================

class CommunityVote(Base):
    __tablename__ = "community_votes"

    __table_args__ = (
        UniqueConstraint(
            "student_id",
            "post_id",
            name="unique_student_community_post_vote"
        ),
    )

    id = Column(Integer, primary_key=True, index=True)

    post_id = Column(
        Integer,
        ForeignKey("community_posts.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    student_id = Column(
        Integer,
        ForeignKey("students.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)


# ==========================================
# COMMUNITY: REPORTS
# ==========================================

class CommunityReport(Base):
    __tablename__ = "community_reports"

    id = Column(Integer, primary_key=True, index=True)

    reporter_student_id = Column(
        Integer,
        ForeignKey("students.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )

    target_type = Column(String(20), nullable=False)
    target_id = Column(Integer, nullable=False, index=True)

    reason = Column(String(50), nullable=False)
    details = Column(Text, nullable=True)

    status = Column(String(30), nullable=False, default="pending", index=True)

    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)


# ==========================================
# OPPORTUNITY CATALOGUE & ACTION TRACKER
# ==========================================

class Opportunity(Base):
    __tablename__ = "opportunities"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(60), unique=True, index=True, nullable=False)
    title = Column(String(200), nullable=False)
    organizer = Column(String(200), nullable=False)
    type = Column(String(60), nullable=False, index=True)
    source_url = Column(Text, nullable=False)
    source_status = Column(String(30), nullable=False, default="sourced")
    dates = Column(String(120), nullable=False)
    deadline = Column(String(60), nullable=False)
    cost = Column(Integer, nullable=False, default=0)
    format = Column(String(30), nullable=False, default="online")
    location = Column(String(150), nullable=False, default="Remote")
    level = Column(String(40), nullable=False, default="All Levels")
    eligibility_json = Column(Text, nullable=False, default="{}")
    description = Column(Text, nullable=False)
    checklist_json = Column(Text, nullable=False, default="[]")
    skills_json = Column(Text, nullable=False, default="[]")
    status = Column(String(30), nullable=False, default="active", index=True)
    last_checked_at = Column(String(60), nullable=False)
    is_sample = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)


class Application(Base):
    __tablename__ = "applications"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(60), unique=True, index=True, nullable=False)
    student_id = Column(
        Integer,
        ForeignKey("students.id", ondelete="SET NULL"),
        nullable=True,
        index=True
    )
    student_key = Column(String(80), nullable=False, default="persona-beginner-001", index=True)
    opportunity_slug = Column(String(60), nullable=False, index=True)
    stage = Column(String(30), nullable=False, default="preparing", index=True)
    notes = Column(Text, nullable=True)
    fit_score = Column(Integer, nullable=False, default=80)
    fit_breakdown_json = Column(Text, nullable=False, default="{}")
    readiness_snapshot_json = Column(Text, nullable=False, default="{}")
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)

    tasks = relationship(
        "ApplicationTask",
        back_populates="application",
        cascade="all, delete-orphan"
    )


class ApplicationTask(Base):
    __tablename__ = "application_tasks"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(60), unique=True, index=True, nullable=False)
    application_id = Column(
        Integer,
        ForeignKey("applications.id", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    title = Column(String(200), nullable=False)
    due_date = Column(String(40), nullable=False)
    priority = Column(String(20), nullable=False, default="medium")
    completed = Column(Boolean, nullable=False, default=False)

    application = relationship("Application", back_populates="tasks")


# ==========================================
# MENTOR PORTAL
# ==========================================

class MentorMentee(Base):
    __tablename__ = "mentor_mentees"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(40), unique=True, index=True, nullable=False)
    name = Column(String(120), nullable=False)
    initials = Column(String(10), nullable=False)
    track = Column(String(150), nullable=False)
    department = Column(String(100), nullable=False)
    year = Column(String(40), nullable=False)
    readiness = Column(Integer, nullable=False, default=75)
    active_opportunity = Column(String(200), nullable=False)
    last_check_in = Column(String(60), nullable=False, default="Recently")
    status = Column(String(30), nullable=False, default="On Track")
    latest_note = Column(Text, nullable=True)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)


class MentorEndorsement(Base):
    __tablename__ = "mentor_endorsements"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(40), unique=True, index=True, nullable=False)
    student_name = Column(String(120), nullable=False)
    initials = Column(String(10), nullable=False)
    milestone_title = Column(String(220), nullable=False)
    category = Column(String(80), nullable=False)
    evidence_type = Column(String(80), nullable=False)
    evidence_url = Column(Text, nullable=False)
    submitted_at = Column(String(60), nullable=False)
    summary = Column(Text, nullable=False)
    status = Column(String(30), nullable=False, default="pending", index=True)
    reviewer_note = Column(Text, nullable=True)
    updated_at = Column(DateTime, nullable=False, default=datetime.utcnow, onupdate=datetime.utcnow)


class MentorOfficeHour(Base):
    __tablename__ = "mentor_office_hours"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(40), unique=True, index=True, nullable=False)
    student_or_squad = Column(String(160), nullable=False)
    topic = Column(String(200), nullable=False)
    time_slot = Column(String(80), nullable=False)
    mode = Column(String(80), nullable=False, default="Online · Google Meet")
    status = Column(String(30), nullable=False, default="Confirmed")
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)


# ==========================================
# ADMIN OPERATIONS & PLATFORM ACCOUNTS
# ==========================================

class AdminUrgentVerification(Base):
    __tablename__ = "admin_urgent_verifications"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(40), unique=True, index=True, nullable=False)
    student_name = Column(String(120), nullable=False)
    avatar_seed = Column(String(10), nullable=False)
    achievement_title = Column(String(220), nullable=False)
    evidence_type = Column(String(80), nullable=False)
    evidence_url = Column(Text, nullable=False)
    status = Column(String(30), nullable=False, default="pending", index=True)
    timestamp_label = Column(String(60), nullable=False)
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)


class AdminAuditLog(Base):
    __tablename__ = "admin_audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    action = Column(String(80), nullable=False)
    actor = Column(String(120), nullable=False)
    target = Column(String(120), nullable=False)
    details = Column(Text, nullable=False)
    timestamp = Column(DateTime, nullable=False, default=datetime.utcnow)


class PlatformAccount(Base):
    __tablename__ = "platform_accounts"

    id = Column(Integer, primary_key=True, index=True)
    external_id = Column(String(60), unique=True, index=True, nullable=False)
    name = Column(String(120), nullable=False)
    email = Column(String(254), unique=True, index=True, nullable=False)
    role = Column(String(30), nullable=False, default="student", index=True)
    academic_year = Column(String(40), nullable=False)
    department = Column(String(100), nullable=False)
    avatar_url = Column(String(255), nullable=True)
    student_id = Column(Integer, ForeignKey("students.id", ondelete="SET NULL"), nullable=True)


# ==========================================
# COMMUNITY HUB: CHANNELS & MESSAGES
# ==========================================

class CommunityChannel(Base):
    __tablename__ = "community_channels"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(60), unique=True, index=True, nullable=False)
    name = Column(String(100), nullable=False)
    category = Column(String(80), nullable=False)
    channel_type = Column(String(20), nullable=False, default="text")
    unread = Column(Integer, nullable=True)
    topic = Column(Text, nullable=True)
    active_speakers_json = Column(Text, nullable=True)
    sort_order = Column(Integer, nullable=False, default=0)


class CommunityChannelMessage(Base):
    __tablename__ = "community_channel_messages"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(80), unique=True, index=True, nullable=False)
    channel_slug = Column(
        String(60),
        ForeignKey("community_channels.slug", ondelete="CASCADE"),
        nullable=False,
        index=True
    )
    author_name = Column(String(100), nullable=False)
    author_role = Column(String(30), nullable=False, default="builder")
    author_role_label = Column(String(40), nullable=True)
    avatar_url = Column(String(255), nullable=True)
    initials = Column(String(10), nullable=False)
    timestamp_label = Column(String(60), nullable=False)
    content = Column(Text, nullable=False)
    is_bot = Column(Boolean, nullable=False, default=False)
    code_snippet_json = Column(Text, nullable=True)
    embed_json = Column(Text, nullable=True)
    reactions_json = Column(Text, nullable=False, default="[]")
    created_at = Column(DateTime, nullable=False, default=datetime.utcnow)
