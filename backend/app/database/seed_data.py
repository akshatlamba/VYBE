"""
Seed database with initial students, opportunities, tracker items,
mentor workspace records, admin audit/verification queues, community channels,
events, notifications, and calendar items.
"""
from datetime import datetime, timezone, timedelta
import json
from sqlalchemy import text

from app.database.connection import engine, SessionLocal
from app.database.models import (
    Base,
    Student,
    StudentProfile,
    Event,
    EventWatchlist,
    Reminder,
    Notification,
    CalendarEntry,
    Project,
    Milestone,
    ProjectEvidence,
    Opportunity,
    Application,
    ApplicationTask,
    MentorMentee,
    MentorEndorsement,
    MentorOfficeHour,
    AdminUrgentVerification,
    AdminAuditLog,
    PlatformAccount,
    CommunityChannel,
    CommunityChannelMessage,
    CommunityPost,
    CommunityComment,
    CommunityVote,
)


def _ensure_sqlite_columns():
    """Add new nullable columns to pre-existing SQLite tables safely."""
    if engine.dialect.name != "sqlite":
        return
    with engine.connect() as conn:
        cols = [row[1] for row in conn.execute(text("PRAGMA table_info(projects)")).fetchall()]
        if "verification_status" not in cols:
            conn.execute(text("ALTER TABLE projects ADD COLUMN verification_status VARCHAR(30)"))
            conn.commit()


SEED_OPPORTUNITIES = [
    {
        "slug": "opp-001",
        "title": "Smart India Hackathon 2026",
        "organizer": "Ministry of Education & AICTE",
        "type": "Hackathon",
        "source_url": "https://sih.gov.in",
        "source_status": "sourced",
        "dates": "Dec 15 - Dec 17, 2026",
        "deadline": "2026-12-05T23:59:59Z",
        "cost": 0,
        "format": "hybrid",
        "location": "New Delhi & Virtual",
        "level": "All Levels",
        "eligibility": {
            "academic_years": ["1st Year", "2nd Year", "3rd Year", "4th Year"],
            "departments": ["Computer Science", "Engineering", "Design", "Business"],
            "mandatory_criteria": ["Valid College ID", "Team of 6 students with at least 1 female member"],
        },
        "description": "Nationwide initiative providing students a platform to solve pressing challenges of ministries, departments, and leading industries.",
        "checklist": [
            {"task": "Form certified 6-member team", "done": True},
            {"task": "Select problem statement from PS portal", "done": True},
            {"task": "Submit PPT design prototype", "done": False},
            {"task": "Mentor validation review", "done": False},
        ],
        "skills": ["Python", "Web Development", "System Design"],
        "status": "active",
        "last_checked_at": "2026-11-23T08:00:00Z",
    },
    {
        "slug": "opp-002",
        "title": "Google Summer of Code 2027",
        "organizer": "Google Open Source",
        "type": "Fellowship",
        "source_url": "https://summerofcode.withgoogle.com",
        "source_status": "sourced",
        "dates": "May 1 - Aug 30, 2027",
        "deadline": "2027-01-15T23:59:59Z",
        "cost": 0,
        "format": "online",
        "location": "Remote / Global",
        "level": "Intermediate",
        "eligibility": {
            "academic_years": ["1st Year", "2nd Year", "3rd Year", "4th Year", "Postgraduate"],
            "departments": ["Computer Science", "Engineering"],
            "mandatory_criteria": ["Eligible to work in home country", "Active GitHub profile"],
        },
        "description": "Global online program focused on bringing new contributors into open source software development communities.",
        "checklist": [
            {"task": "Explore participating mentoring organizations", "done": True},
            {"task": "Submit 2 PRs to target repository", "done": False},
            {"task": "Draft proposal document", "done": False},
        ],
        "skills": ["Git", "Python", "Open Source"],
        "status": "active",
        "last_checked_at": "2026-11-22T12:00:00Z",
    },
    {
        "slug": "opp-003",
        "title": "Prasunex Innovathon 2026: Round 3 Code Storm",
        "organizer": "Prasunex Consortium",
        "type": "Hackathon",
        "source_url": "https://prasunex.org/innovathon",
        "source_status": "sourced",
        "dates": "Nov 28 - Nov 30, 2026",
        "deadline": "2026-11-27T18:00:00Z",
        "cost": 0,
        "format": "hybrid",
        "location": "Delhi-NCR & Virtual",
        "level": "All Levels",
        "eligibility": {
            "academic_years": ["1st Year", "2nd Year", "3rd Year", "4th Year"],
            "departments": ["Computer Science", "Engineering", "Business", "Design"],
            "mandatory_criteria": ["Round 2 shortlisting qualified"],
        },
        "description": "High-intensity prototype round where shortlisted teams present full-stack web platforms and live architecture demonstrations.",
        "checklist": [
            {"task": "Finalize implementation plan and schema", "done": True},
            {"task": "Verify responsive design system on 390px, 820px, 1280px", "done": True},
            {"task": "Rehearse live product loop", "done": True},
        ],
        "skills": ["Next.js", "TypeScript", "Tailwind CSS"],
        "status": "active",
        "last_checked_at": "2026-11-23T15:00:00Z",
    },
    {
        "slug": "opp-004",
        "title": "Microsoft AI for Good Student Fellowship",
        "organizer": "Microsoft Philanthropies",
        "type": "Fellowship",
        "source_url": "https://microsoft.com/ai-for-good-fellowship",
        "source_status": "sourced",
        "dates": "Jan 15 - Apr 15, 2027",
        "deadline": "2026-12-18T23:59:59Z",
        "cost": 0,
        "format": "online",
        "location": "Remote",
        "level": "Intermediate",
        "eligibility": {
            "academic_years": ["2nd Year", "3rd Year", "4th Year"],
            "departments": ["Computer Science", "Data Science"],
            "mandatory_criteria": ["Prior project in Python or Azure AI"],
        },
        "description": "Empowering university students to solve sustainability and accessibility challenges using cloud AI tooling.",
        "checklist": [
            {"task": "Complete Azure AI fundamentals module", "done": True},
            {"task": "Prepare case study summary", "done": False},
        ],
        "skills": ["Python", "AI Agents", "Cloud Computing"],
        "status": "active",
        "last_checked_at": "2026-11-20T10:00:00Z",
    },
    {
        "slug": "opp-005",
        "title": "Antler India Campus Fellowship",
        "organizer": "Antler Global",
        "type": "Fellowship",
        "source_url": "https://antler.co/india-campus",
        "source_status": "sourced",
        "dates": "Feb 1 - May 30, 2027",
        "deadline": "2026-12-20T23:59:59Z",
        "cost": 0,
        "format": "hybrid",
        "location": "Bangalore & Hybrid",
        "level": "All Levels",
        "eligibility": {
            "academic_years": ["3rd Year", "4th Year", "Postgraduate"],
            "departments": ["Computer Science", "Business", "Design"],
            "mandatory_criteria": ["Aspiring founder with an early hypothesis"],
        },
        "description": "An exclusive pre-idea fellowship for ambitious student founders to build high-scale technology startups.",
        "checklist": [
            {"task": "Draft 1-page problem statement canvas", "done": True},
            {"task": "Conduct 5 customer discovery interviews", "done": False},
            {"task": "Record 2-minute founder pitch video", "done": False},
        ],
        "skills": ["Product Management", "Pitching", "Market Research"],
        "status": "active",
        "last_checked_at": "2026-11-21T18:00:00Z",
    },
    {
        "slug": "opp-006",
        "title": "IISc Bangalore Summer Research Internship (SRIP)",
        "organizer": "Indian Institute of Science",
        "type": "Research Program",
        "source_url": "https://iisc.ac.in/srip-2027",
        "source_status": "sourced",
        "dates": "May 15 - Jul 15, 2027",
        "deadline": "2027-01-05T23:59:59Z",
        "cost": 0,
        "format": "onsite",
        "location": "Bangalore, India",
        "level": "Advanced",
        "eligibility": {
            "academic_years": ["3rd Year", "4th Year"],
            "departments": ["Computer Science", "Electrical", "Data Science"],
            "mandatory_criteria": ["Minimum 8.0 CGPA", "Proficiency in Python/C++"],
        },
        "description": "Work alongside top faculty members on frontier artificial intelligence, distributed systems, and quantum algorithms.",
        "checklist": [
            {"task": "Obtain recommendation letter from HOD", "done": False},
            {"task": "Submit research statement of purpose", "done": False},
            {"task": "Share GitHub portfolio of numerical projects", "done": False},
        ],
        "skills": ["PyTorch", "Distributed Systems", "Mathematical Modeling"],
        "status": "active",
        "last_checked_at": "2026-11-19T14:00:00Z",
    },
    {
        "slug": "opp-007",
        "title": "Kaggle Student Grandmaster Incubator",
        "organizer": "Kaggle & Google",
        "type": "Research Program",
        "source_url": "https://kaggle.com/student-incubator",
        "source_status": "sourced",
        "dates": "Jan 10 - Mar 25, 2027",
        "deadline": "2026-12-15T23:59:59Z",
        "cost": 0,
        "format": "online",
        "location": "Remote",
        "level": "Intermediate",
        "eligibility": {
            "academic_years": ["1st Year", "2nd Year", "3rd Year", "4th Year"],
            "departments": ["Computer Science", "Data Science"],
            "mandatory_criteria": ["Rank of Kaggle Expert or 3 public notebooks"],
        },
        "description": "Mentorship track pairing university data science students with Kaggle Grandmasters on live competitive modeling competitions.",
        "checklist": [
            {"task": "Publish reproducible EDA notebook", "done": True},
            {"task": "Form cross-university competition pair", "done": False},
        ],
        "skills": ["Python", "Machine Learning", "Data Analysis"],
        "status": "active",
        "last_checked_at": "2026-11-22T09:00:00Z",
    },
    {
        "slug": "opp-008",
        "title": "ETHIndia 2026 Hackathon",
        "organizer": "Devfolio & Ethereum Foundation",
        "type": "Hackathon",
        "source_url": "https://ethindia.co",
        "source_status": "sourced",
        "dates": "Dec 8 - Dec 10, 2026",
        "deadline": "2026-12-01T23:59:59Z",
        "cost": 0,
        "format": "onsite",
        "location": "Bangalore, India",
        "level": "Intermediate",
        "eligibility": {
            "academic_years": ["1st Year", "2nd Year", "3rd Year", "4th Year"],
            "departments": ["Computer Science", "Engineering"],
            "mandatory_criteria": ["Approved Devfolio hacker profile"],
        },
        "description": "Asia's largest Web3 hackathon bringing together over 2,000 engineers, designers, and researchers to build decentralized applications.",
        "checklist": [
            {"task": "Complete Solidity syntax basics", "done": True},
            {"task": "Prepare testnet deployment wallet", "done": False},
        ],
        "skills": ["Solidity", "Web3", "JavaScript"],
        "status": "active",
        "last_checked_at": "2026-11-20T16:00:00Z",
    },
    {
        "slug": "opp-009",
        "title": "Y Combinator Student Founder Pitch Days",
        "organizer": "Y Combinator",
        "type": "Fellowship",
        "source_url": "https://ycombinator.com/students",
        "source_status": "sourced",
        "dates": "Mar 1 - Mar 3, 2027",
        "deadline": "2027-01-20T23:59:59Z",
        "cost": 0,
        "format": "online",
        "location": "Remote",
        "level": "All Levels",
        "eligibility": {
            "academic_years": ["2nd Year", "3rd Year", "4th Year"],
            "departments": ["Business", "Computer Science", "Design"],
            "mandatory_criteria": ["Working MVP or demonstrable prototype"],
        },
        "description": "Fast-track pitch session for university student builders directly in front of YC partners.",
        "checklist": [
            {"task": "Deploy functional demo on custom domain", "done": False},
            {"task": "Collect first 10 active student user logs", "done": False},
        ],
        "skills": ["Product Management", "Pitching", "Growth"],
        "status": "active",
        "last_checked_at": "2026-11-18T10:00:00Z",
    },
    {
        "slug": "opp-010",
        "title": "Stanford High-Performance Computing Workshop",
        "organizer": "Stanford University",
        "type": "Conference",
        "source_url": "https://hpc.stanford.edu/workshop-2027",
        "source_status": "unverified",
        "dates": "Apr 10 - Apr 12, 2027",
        "deadline": "2027-02-15T23:59:59Z",
        "cost": 2500,
        "format": "online",
        "location": "Virtual",
        "level": "Advanced",
        "eligibility": {
            "academic_years": ["3rd Year", "4th Year", "Postgraduate"],
            "departments": ["Computer Science"],
            "mandatory_criteria": ["Knowledge of C/CUDA and Linux kernel"],
        },
        "description": "Intensive 3-day deep dive into GPU kernel optimizations, distributed training pipelines, and InfiniBand fabrics.",
        "checklist": [{"task": "Review CUDA programming handbook", "done": False}],
        "skills": ["C++", "CUDA", "Distributed Systems"],
        "status": "active",
        "last_checked_at": "2026-11-15T11:00:00Z",
    },
    {
        "slug": "opp-011",
        "title": "Unstop National Management League 2026",
        "organizer": "Unstop & IIM Calcutta",
        "type": "Hackathon",
        "source_url": "https://unstop.com/management-league",
        "source_status": "sourced",
        "dates": "Dec 20 - Dec 22, 2026",
        "deadline": "2026-12-10T23:59:59Z",
        "cost": 0,
        "format": "online",
        "location": "Remote",
        "level": "All Levels",
        "eligibility": {
            "academic_years": ["1st Year", "2nd Year", "3rd Year", "4th Year"],
            "departments": ["Business", "Design", "Economics"],
            "mandatory_criteria": ["College enrollment certificate"],
        },
        "description": "Nationwide case-study competition solving marketing, operations, and growth roadmaps for Fortune 500 brands.",
        "checklist": [
            {"task": "Review financial model deck", "done": True},
            {"task": "Build 10-slide strategy pitch", "done": False},
        ],
        "skills": ["Market Research", "Product Management", "Pitching"],
        "status": "active",
        "last_checked_at": "2026-11-21T14:00:00Z",
    },
    {
        "slug": "opp-012",
        "title": "CERN OpenLab Summer Student Programme",
        "organizer": "CERN",
        "type": "Research Program",
        "source_url": "https://openlab.cern/summer-student-programme",
        "source_status": "sourced",
        "dates": "Jun 1 - Jul 31, 2027",
        "deadline": "2027-01-31T23:59:59Z",
        "cost": 0,
        "format": "onsite",
        "location": "Geneva, Switzerland",
        "level": "Advanced",
        "eligibility": {
            "academic_years": ["3rd Year", "4th Year"],
            "departments": ["Computer Science", "Engineering", "Data Science"],
            "mandatory_criteria": ["Minimum 3 years university study completed by June", "Fluent English"],
        },
        "description": "Two-month internship at the European Organization for Nuclear Research working with peta-scale physics compute grids.",
        "checklist": [
            {"task": "Prepare academic transcript", "done": True},
            {"task": "Secure 2 academic recommendation letters", "done": False},
        ],
        "skills": ["Distributed Systems", "C++", "Linux"],
        "status": "active",
        "last_checked_at": "2026-11-20T09:30:00Z",
    },
    {
        "slug": "opp-013",
        "title": "Delhi Regional Web Development Camp",
        "organizer": "Delhi Student Developers",
        "type": "Hackathon",
        "source_url": "https://delhidevs.org/camp",
        "source_status": "stale",
        "dates": "Nov 10 - Nov 12, 2026",
        "deadline": "2026-11-05T23:59:59Z",
        "cost": 200,
        "format": "onsite",
        "location": "Delhi-NCR",
        "level": "Beginner",
        "eligibility": {
            "academic_years": ["1st Year", "2nd Year"],
            "departments": ["Computer Science"],
            "mandatory_criteria": ["None"],
        },
        "description": "A student-led local meetup and coding sprint for beginners to build their first personal websites.",
        "checklist": [{"task": "Install VS Code and Node.js", "done": True}],
        "skills": ["HTML/CSS", "JavaScript"],
        "status": "expired",
        "last_checked_at": "2026-11-01T10:00:00Z",
    },
    {
        "slug": "opp-014",
        "title": "Fetch-A-Thon 3.0 Masters Union",
        "organizer": "Masters Union School of Business",
        "type": "Hackathon",
        "source_url": "https://unstop.com/fetch-a-thon",
        "source_status": "sourced",
        "dates": "Nov 1 - Nov 3, 2026",
        "deadline": "2026-10-28T23:59:59Z",
        "cost": 0,
        "format": "hybrid",
        "location": "Gurugram & Virtual",
        "level": "All Levels",
        "eligibility": {
            "academic_years": ["1st Year", "2nd Year", "3rd Year", "4th Year"],
            "departments": ["Computer Science", "Business"],
            "mandatory_criteria": ["Team participation verified"],
        },
        "description": "Fintech and AI innovation hackathon focused on autonomous execution and financial technology solutions.",
        "checklist": [{"task": "Submitted MVP", "done": True}],
        "skills": ["AI Agents", "Python", "Fintech"],
        "status": "expired",
        "last_checked_at": "2026-10-25T12:00:00Z",
    },
]


def seed():
    _ensure_sqlite_columns()
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()

    try:
        # 1. Seed Students
        if not db.query(Student).filter(Student.id == 1).first():
            student1 = Student(
                id=1,
                name="Aarav Patel",
                email="aarav.patel@srmuniversity.ac.in",
                interest="Artificial Intelligence",
                skill_level="Intermediate",
                goal="Secure top AI/ML internship and publish research",
            )
            db.add(student1)
            db.commit()

            profile1 = StudentProfile(
                student_id=1,
                skills="Python, PyTorch, FastAPIs, Docker, TypeScript",
                experience='{"academic_year": "2nd Year", "department": "Computer Science", "location": "India", "availability": "Part-time (10-15 hrs/wk)", "budget_max": 2000, "preferred_format": "hybrid", "interests": ["AI Agents", "SLMs", "System Design"]}',
                career_goal="AI Research Engineer",
                learning_preference="Hands-on building & paper reproduction",
            )
            db.add(profile1)

        if not db.query(Student).filter(Student.id == 2).first():
            student2 = Student(
                id=2,
                name="Riya Sen",
                email="riya.sen@srm.edu.in",
                interest="Product Discovery & Business",
                skill_level="Beginner",
                goal="Launch vertical AI SaaS startup",
            )
            db.add(student2)
            db.commit()

            profile2 = StudentProfile(
                student_id=2,
                skills="Product Management, UI/UX, SaaS Economics, Pitching",
                experience='{"academic_year": "3rd Year", "department": "Business & Technology", "location": "India", "availability": "Flexible", "budget_max": 5000, "preferred_format": "any", "interests": ["Startups", "FinTech", "Product"]}',
                career_goal="Venture Founder",
                learning_preference="Customer discovery & case studies",
            )
            db.add(profile2)

        # 2. Seed Events
        if db.query(Event).count() == 0:
            now = datetime.now(timezone.utc)
            events = [
                Event(
                    id=1,
                    title="Smart India Hackathon 2026",
                    description="Nationwide technology hackathon tackling government and industrial problem statements.",
                    organizer="Ministry of Education & AICTE",
                    category="Hackathon",
                    venue="Hybrid / New Delhi",
                    registration_url="https://sih.gov.in",
                    source_url="https://sih.gov.in",
                    start_at=now + timedelta(days=20),
                    registration_deadline=now + timedelta(days=5),
                ),
                Event(
                    id=2,
                    title="Google Summer of Code 2026",
                    description="Global program bringing student developers into open source software development.",
                    organizer="Google Open Source",
                    category="Open Source Fellowship",
                    venue="Remote",
                    registration_url="https://summerofcode.withgoogle.com",
                    source_url="https://summerofcode.withgoogle.com",
                    start_at=now + timedelta(days=45),
                    registration_deadline=now + timedelta(days=12),
                ),
                Event(
                    id=3,
                    title="IISc Summer Research Internship (SRIP)",
                    description="Research fellowship for undergraduate students at the Indian Institute of Science.",
                    organizer="Indian Institute of Science (IISc Bangalore)",
                    category="Research",
                    venue="Onsite Bangalore",
                    registration_url="https://iisc.ac.in/srip",
                    source_url="https://iisc.ac.in/srip",
                    start_at=now + timedelta(days=60),
                    registration_deadline=now + timedelta(days=7),
                ),
            ]
            for ev in events:
                db.add(ev)

        # 3. Seed Calendar Entries
        if db.query(CalendarEntry).filter(CalendarEntry.student_id == 1).count() == 0:
            now = datetime.now(timezone.utc)
            cal_entries = [
                CalendarEntry(
                    student_id=1,
                    title="SIH Team Architecture Review",
                    description="Review team system design & architecture diagram.",
                    category="Study",
                    start_at=now + timedelta(hours=3),
                    end_at=now + timedelta(hours=5),
                    all_day=False,
                    reminder_enabled=True,
                    reminder_minutes_before=30,
                ),
                CalendarEntry(
                    student_id=1,
                    title="Supabase RLS & API Security Lab",
                    description="Complete hands-on database permissions tutorial.",
                    category="Assignment",
                    start_at=now + timedelta(days=1, hours=2),
                    end_at=now + timedelta(days=1, hours=4),
                    all_day=False,
                    reminder_enabled=False,
                    reminder_minutes_before=15,
                ),
            ]
            for c in cal_entries:
                db.add(c)

        # 4. Seed Growth Passport Projects when empty
        if db.query(Project).filter(Project.student_id == 1).count() == 0:
            p1 = Project(
                student_id=1,
                title="Fetch-A-Thon 3.0 Participation & Fintech MVP",
                description="Collaborated with team CODE STORM on building an intelligent fintech dashboard. Gained solid experience with Next.js, responsive layouts, and REST API integration.",
                category="Finalist Team",
                status="completed",
                verification_status="verified",
            )
            p2 = Project(
                student_id=1,
                title="Autonomous Python Slack Assistant",
                description="Built a small agent bot that pulls daily tech news using Beautiful Soup and posts summaries into our college group.",
                category="Solo Builder",
                status="in_progress",
                verification_status="link_supported",
            )
            p3 = Project(
                student_id=1,
                title="Completed Harvard CS50 Web Development Modules",
                description="Finished SQLite and Django routing assignments. Strengthened foundational understanding of database schemas and HTTP verbs.",
                category="Coursework",
                status="completed",
                verification_status="self_reported",
            )
            db.add_all([p1, p2, p3])
            db.flush()
            db.add_all(
                [
                    ProjectEvidence(
                        project_id=p1.id,
                        title="Certificate Verification",
                        url="https://erpsrm.com/certificate/fetch-a-thon-3-0",
                        evidence_type="documentation",
                    ),
                    ProjectEvidence(
                        project_id=p2.id,
                        title="GitHub Repository",
                        url="https://github.com/ashutosh-code/slack-agent-bot",
                        evidence_type="github",
                    ),
                ]
            )

        # 4b. Seed Sample Project Sub-Milestones when empty
        if db.query(Milestone).count() == 0:
            s1_projects = (
                db.query(Project)
                .filter(Project.student_id == 1)
                .order_by(Project.id.asc())
                .all()
            )
            if len(s1_projects) >= 1:
                now_utc = datetime.utcnow()
                db.add_all(
                    [
                        Milestone(
                            project_id=s1_projects[0].id,
                            title="Responsive Next.js FinTech Dashboard UI",
                            description="Built multi-viewport dashboard layout and token system.",
                            status="completed",
                            completed_at=now_utc,
                        ),
                        Milestone(
                            project_id=s1_projects[0].id,
                            title="REST API & Risk Metrics Integration",
                            description="Wired live portfolio endpoints and fallback cache.",
                            status="completed",
                            completed_at=now_utc,
                        ),
                        Milestone(
                            project_id=s1_projects[0].id,
                            title="Final Jury Live Architecture Walkthrough",
                            description="Completed live demo pitch at Masters Union finals.",
                            status="completed",
                            completed_at=now_utc,
                        ),
                    ]
                )
            if len(s1_projects) >= 2:
                now_utc = datetime.utcnow()
                db.add_all(
                    [
                        Milestone(
                            project_id=s1_projects[1].id,
                            title="Async News Feed Scraper",
                            description="Implemented RSS & BeautifulSoup extraction with rate limiting.",
                            status="completed",
                            completed_at=now_utc,
                        ),
                        Milestone(
                            project_id=s1_projects[1].id,
                            title="Slack Webhook Digest Formatter",
                            description="Format concise bullet summaries per student track.",
                            status="in_progress",
                        ),
                        Milestone(
                            project_id=s1_projects[1].id,
                            title="Add Automated Cron Health Checks",
                            description="Monitor feed parsing failures and retry queue.",
                            status="not_started",
                        ),
                    ]
                )

        # 5. Seed Opportunity Catalogue
        if db.query(Opportunity).count() == 0:
            for item in SEED_OPPORTUNITIES:
                db.add(
                    Opportunity(
                        slug=item["slug"],
                        title=item["title"],
                        organizer=item["organizer"],
                        type=item["type"],
                        source_url=item["source_url"],
                        source_status=item["source_status"],
                        dates=item["dates"],
                        deadline=item["deadline"],
                        cost=item["cost"],
                        format=item["format"],
                        location=item["location"],
                        level=item["level"],
                        eligibility_json=json.dumps(item["eligibility"]),
                        description=item["description"],
                        checklist_json=json.dumps(item["checklist"]),
                        skills_json=json.dumps(item["skills"]),
                        status=item["status"],
                        last_checked_at=item["last_checked_at"],
                        is_sample=True,
                    )
                )

        # 6. Seed Action Tracker Applications & Tasks
        if db.query(Application).count() == 0:
            app1 = Application(
                slug="app-user-001",
                student_id=1,
                student_key="persona-beginner-001",
                opportunity_slug="opp-003",
                stage="preparing",
                notes="Shortlisted for Round 3. Focus on responsive design system showcase and Playwright test.",
                fit_score=94,
                fit_breakdown_json=json.dumps(
                    {
                        "interests_score": 30,
                        "goals_score": 25,
                        "budget_score": 15,
                        "schedule_score": 14,
                        "format_score": 10,
                        "level_score": 5,
                        "reasons": [
                            "100% matched interests in web development and full-stack architecture.",
                            "Aligns with your primary internship and project portfolio goal.",
                            "Free participation well within your budget limit.",
                        ],
                    }
                ),
                readiness_snapshot_json=json.dumps(
                    {
                        "prerequisites_met": True,
                        "skills_to_strengthen": ["TypeScript"],
                        "checklist_completion_ratio": "2 of 3 complete",
                        "readiness_percentage": 67,
                    }
                ),
            )
            app2 = Application(
                slug="app-user-002",
                student_id=1,
                student_key="persona-beginner-001",
                opportunity_slug="opp-001",
                stage="saved",
                notes="Looking for team members for Smart India Hackathon.",
                fit_score=88,
                fit_breakdown_json=json.dumps(
                    {
                        "interests_score": 28,
                        "goals_score": 22,
                        "budget_score": 15,
                        "schedule_score": 13,
                        "format_score": 10,
                        "level_score": 5,
                        "reasons": [
                            "Nationwide visibility aligns with internship preparation.",
                            "Department matches Computer Science.",
                            "Zero registration cost.",
                        ],
                    }
                ),
                readiness_snapshot_json=json.dumps(
                    {
                        "prerequisites_met": True,
                        "skills_to_strengthen": ["System Design"],
                        "checklist_completion_ratio": "2 of 4 complete",
                        "readiness_percentage": 50,
                    }
                ),
            )
            db.add_all([app1, app2])
            db.flush()
            db.add_all(
                [
                    ApplicationTask(
                        slug="task-001",
                        application_id=app1.id,
                        title="Finalize implementation plan & schema",
                        due_date="2026-11-24",
                        priority="high",
                        completed=True,
                    ),
                    ApplicationTask(
                        slug="task-002",
                        application_id=app1.id,
                        title="Verify responsive design system on 390px, 820px, 1280px",
                        due_date="2026-11-25",
                        priority="high",
                        completed=True,
                    ),
                    ApplicationTask(
                        slug="task-003",
                        application_id=app1.id,
                        title="Rehearse live end-to-end product loop",
                        due_date="2026-11-27",
                        priority="medium",
                        completed=False,
                    ),
                    ApplicationTask(
                        slug="task-004",
                        application_id=app2.id,
                        title="Finalize problem statement selection",
                        due_date="2026-11-28",
                        priority="high",
                        completed=False,
                    ),
                    ApplicationTask(
                        slug="task-005",
                        application_id=app2.id,
                        title="Draft 5-slide PPT architecture proposal",
                        due_date="2026-12-01",
                        priority="medium",
                        completed=False,
                    ),
                ]
            )

        # 7. Seed Mentor Portal Records
        if db.query(MentorMentee).count() == 0:
            db.add_all(
                [
                    MentorMentee(
                        slug="m-1",
                        name="Akshat Lamba",
                        initials="AL",
                        track="Full-Stack & AI Agents",
                        department="Computer Science",
                        year="2nd Year",
                        readiness=88,
                        active_opportunity="Smart India Hackathon 2026",
                        last_check_in="2h ago",
                        status="On Track",
                    ),
                    MentorMentee(
                        slug="m-2",
                        name="Piyush",
                        initials="PY",
                        track="Robotics & Autonomous Systems",
                        department="Computer Science",
                        year="2nd Year",
                        readiness=76,
                        active_opportunity="IIT Bombay Techfest Swarm Track",
                        last_check_in="Yesterday",
                        status="Needs Review",
                    ),
                    MentorMentee(
                        slug="m-3",
                        name="Ashutosh",
                        initials="AS",
                        track="Quantum Computing",
                        department="Data Science",
                        year="3rd Year",
                        readiness=81,
                        active_opportunity="DST Quantum Mission Fellowship",
                        last_check_in="1d ago",
                        status="On Track",
                    ),
                    MentorMentee(
                        slug="m-4",
                        name="Anugrah",
                        initials="AN",
                        track="Distributed Systems",
                        department="Computer Science",
                        year="2nd Year",
                        readiness=64,
                        active_opportunity="Google Summer of Code 2027",
                        last_check_in="4d ago",
                        status="Needs Review",
                    ),
                    MentorMentee(
                        slug="m-5",
                        name="Aashi",
                        initials="AA",
                        track="Systems & WebAssembly",
                        department="Computer Science",
                        year="3rd Year",
                        readiness=92,
                        active_opportunity="Prasunex Code Storm",
                        last_check_in="3h ago",
                        status="On Track",
                    ),
                ]
            )

        if db.query(MentorEndorsement).count() == 0:
            db.add_all(
                [
                    MentorEndorsement(
                        slug="end-1",
                        student_name="Akshat Lamba",
                        initials="AL",
                        milestone_title="SIH 2026 FinTech Payment Rail Architecture",
                        category="Hackathon Milestone",
                        evidence_type="SIH Architecture",
                        evidence_url="https://github.com/akshat-lamba/vybe-sih-arch",
                        submitted_at="18m ago",
                        summary="Completed Supabase RLS policy matrix, sequence diagram, and edge rate-limiter prototype.",
                        status="pending",
                    ),
                    MentorEndorsement(
                        slug="end-2",
                        student_name="Piyush",
                        initials="PY",
                        milestone_title="Autonomous Drone Collision Avoidance Benchmark",
                        category="Lab Prototype",
                        evidence_type="GitHub Repo",
                        evidence_url="https://github.com/piyush-labs/autonomous-swarm",
                        submitted_at="1h ago",
                        summary="Uploaded gazebo simulation recordings and PID stabilization weights.",
                        status="pending",
                    ),
                    MentorEndorsement(
                        slug="end-3",
                        student_name="Ashutosh",
                        initials="AS",
                        milestone_title="Qiskit Variational Eigensolver Convergence Study",
                        category="Research Paper",
                        evidence_type="Research Draft",
                        evidence_url="https://dst.gov.in/endorsed/quantum/sr-2026-88",
                        submitted_at="3h ago",
                        summary="Draft ready for faculty signature ahead of DST Quantum Mission Friday deadline.",
                        status="pending",
                    ),
                ]
            )

        if db.query(MentorOfficeHour).count() == 0:
            db.add_all(
                [
                    MentorOfficeHour(
                        slug="oh-1",
                        student_or_squad="Akshat Lamba & Team VYBE",
                        topic="SIH Problem Statement Pitch Review",
                        time_slot="Today · 5:30 PM",
                        mode="Lab 302 · Campus",
                        status="Confirmed",
                    ),
                    MentorOfficeHour(
                        slug="oh-2",
                        student_or_squad="Piyush",
                        topic="Telemetry Pipeline Debugging",
                        time_slot="Today · 7:00 PM",
                        mode="Online · Google Meet",
                        status="Pending",
                    ),
                    MentorOfficeHour(
                        slug="oh-3",
                        student_or_squad="Ashutosh",
                        topic="DST Research Proposal Sign-Off",
                        time_slot="Tomorrow · 11:00 AM",
                        mode="Online · Google Meet",
                        status="Confirmed",
                    ),
                ]
            )

        # 8. Seed Admin Verifications, Audit Logs & Accounts
        if db.query(AdminUrgentVerification).count() == 0:
            db.add_all(
                [
                    AdminUrgentVerification(
                        slug="uq-1",
                        student_name="Akshat Lamba",
                        avatar_seed="AL",
                        achievement_title="Smart India Hackathon 2026 Winner (FinTech Track)",
                        evidence_type="Cryptographic Certificate",
                        evidence_url="https://cert.sih2026.gov.in/verify/VYBE-SIH-9921",
                        status="pending",
                        timestamp_label="12m ago",
                    ),
                    AdminUrgentVerification(
                        slug="uq-2",
                        student_name="Piyush",
                        avatar_seed="P",
                        achievement_title="IIT Bombay Techfest Autonomous Drone Swarm System",
                        evidence_type="GitHub / Demo",
                        evidence_url="https://github.com/piyush-labs/autonomous-swarm",
                        status="pending",
                        timestamp_label="34m ago",
                    ),
                    AdminUrgentVerification(
                        slug="uq-3",
                        student_name="Ashutosh",
                        avatar_seed="AS",
                        achievement_title="DST Quantum Computing Algorithm Benchmark (Qiskit)",
                        evidence_type="College Certified",
                        evidence_url="https://dst.gov.in/endorsed/quantum/sr-2026-88",
                        status="pending",
                        timestamp_label="1h ago",
                    ),
                    AdminUrgentVerification(
                        slug="uq-4",
                        student_name="Aashi",
                        avatar_seed="AA",
                        achievement_title="Rust WebAssembly AST Parser Merged PR",
                        evidence_type="GitHub / Demo",
                        evidence_url="https://github.com/bytecodealliance/wasmtime/pull/8834",
                        status="pending",
                        timestamp_label="2h ago",
                    ),
                ]
            )

        if db.query(AdminAuditLog).count() == 0:
            db.add_all(
                [
                    AdminAuditLog(
                        action="VERIFICATION_REVIEW",
                        actor="admin.ashutosh@vybe.app",
                        target="proj-1",
                        details="Approved certificate link as Verified",
                        timestamp=datetime(2026, 11, 23, 15, 30),
                    ),
                    AdminAuditLog(
                        action="CATALOGUE_FRESHNESS_CHECK",
                        actor="system_cron",
                        target="opp-013",
                        details="Flagged Delhi Regional Camp as Expired",
                        timestamp=datetime(2026, 11, 23, 12, 0),
                    ),
                    AdminAuditLog(
                        action="OPPORTUNITY_INGESTION",
                        actor="admin.ashutosh@vybe.app",
                        target="opp-003",
                        details="Published Prasunex Innovathon Round 3 details",
                        timestamp=datetime(2026, 11, 22, 9, 15),
                    ),
                ]
            )

        if db.query(PlatformAccount).count() == 0:
            db.add_all(
                [
                    PlatformAccount(
                        external_id="persona-beginner-001",
                        name="Aarav Patel",
                        email="aarav.patel@srmuniversity.ac.in",
                        role="student",
                        academic_year="2nd Year",
                        department="Computer Science",
                        avatar_url="/avatars/avatar-1.svg",
                        student_id=1,
                    ),
                    PlatformAccount(
                        external_id="persona-startup-002",
                        name="Riya Sen",
                        email="riya.sen@srm.edu.in",
                        role="student",
                        academic_year="3rd Year",
                        department="Business",
                        avatar_url="/avatars/avatar-2.svg",
                        student_id=2,
                    ),
                    PlatformAccount(
                        external_id="user-staff-001",
                        name="Dr. Arvind Sharma",
                        email="mentor.arvind@srmuniversity.ac.in",
                        role="staff",
                        academic_year="Faculty",
                        department="Computer Science",
                        avatar_url="/avatars/avatar-4.svg",
                    ),
                    PlatformAccount(
                        external_id="user-staff-002",
                        name="Dr. Anand Prakash",
                        email="staff.anand@srmuniversity.ac.in",
                        role="staff",
                        academic_year="Faculty",
                        department="Computer Science",
                        avatar_url="/avatars/avatar-4.svg",
                    ),
                    PlatformAccount(
                        external_id="user-admin-001",
                        name="Jack Hunter",
                        email="admin@vybe.app",
                        role="admin",
                        academic_year="Lead",
                        department="Platform Admin",
                        avatar_url="/avatars/avatar-5.svg",
                    ),
                    PlatformAccount(
                        external_id="user-admin-002",
                        name="Ashutosh Singh",
                        email="admin.ashutosh@vybe.app",
                        role="admin",
                        academic_year="Lead",
                        department="Platform Admin",
                        avatar_url="/avatars/avatar-3.svg",
                    ),
                    PlatformAccount(
                        external_id="user-staff-003",
                        name="Dr. Arvind Sharma",
                        email="arvind.sharma@srmuniversity.ac.in",
                        role="staff",
                        academic_year="Faculty",
                        department="Dean of Research",
                        avatar_url="/avatars/avatar-3.svg",
                    ),
                    PlatformAccount(
                        external_id="user-admin-003",
                        name="Jack Hunter",
                        email="jack.hunter@vybe.ai",
                        role="admin",
                        academic_year="Lead",
                        department="Operations Console",
                        avatar_url="/avatars/avatar-5.svg",
                    ),
                ]
            )

        # 9. Seed Community Hub Channels & Messages
        if db.query(CommunityChannel).count() == 0:
            db.add_all(
                [
                    CommunityChannel(
                        slug="opportunities-intel",
                        name="opportunities-intel",
                        category="OPPORTUNITY & INTEL",
                        channel_type="text",
                        topic="Discuss active hackathons, research grants, team formations & verified signals.",
                        sort_order=1,
                    ),
                    CommunityChannel(
                        slug="hackathon-squads",
                        name="hackathon-squads",
                        category="OPPORTUNITY & INTEL",
                        channel_type="text",
                        unread=3,
                        topic="Find co-founders, teammates, frontend/backend leads for upcoming competitions.",
                        sort_order=2,
                    ),
                    CommunityChannel(
                        slug="research-grants",
                        name="research-grants",
                        category="OPPORTUNITY & INTEL",
                        channel_type="text",
                        topic="Academic papers, ISM student fabrication grants, NSF & DST quantum initiatives.",
                        sort_order=3,
                    ),
                    CommunityChannel(
                        slug="build-in-public",
                        name="build-in-public",
                        category="OPPORTUNITY & INTEL",
                        channel_type="text",
                        topic="Show off PRs, live demo deployments, benchmarks, and portfolio updates.",
                        sort_order=4,
                    ),
                    CommunityChannel(
                        slug="ask-mentors",
                        name="ask-mentors",
                        category="STUDY & SQUADS",
                        channel_type="text",
                        topic="Direct guidance, pitch reviews, and technical AMA.",
                        sort_order=5,
                    ),
                    CommunityChannel(
                        slug="study-hall-lofi",
                        name="Study Hall (Lo-Fi)",
                        category="VOICE CHANNELS",
                        channel_type="voice",
                        active_speakers_json=json.dumps(["Piyush", "Ashutosh", "Aashi"]),
                        sort_order=6,
                    ),
                    CommunityChannel(
                        slug="hackathon-war-room",
                        name="Hackathon War Room #1",
                        category="VOICE CHANNELS",
                        channel_type="voice",
                        active_speakers_json=json.dumps(["Anugrah"]),
                        sort_order=7,
                    ),
                ]
            )
            db.flush()

        if db.query(CommunityChannelMessage).count() == 0:
            db.add_all(
                [
                    CommunityChannelMessage(
                        slug="msg-1",
                        channel_slug="opportunities-intel",
                        author_name="Piyush",
                        author_role="builder",
                        author_role_label="FULLSTACK DEV",
                        initials="P",
                        avatar_url="/avatars/avatar-1.svg",
                        timestamp_label="Today at 2:15 PM",
                        content="Smart India Hackathon 2026 problem statements are live! Akshat, Ashutosh and I were looking at the Smart Automation track. We need to lock in our problem statement before Friday.",
                        reactions_json=json.dumps([{"emoji": "⚡", "count": 8}, {"emoji": "🚀", "count": 6}]),
                    ),
                    CommunityChannelMessage(
                        slug="msg-2",
                        channel_slug="opportunities-intel",
                        author_name="PULSE Intelligence",
                        author_role="bot",
                        author_role_label="BOT",
                        is_bot=True,
                        initials="PI",
                        timestamp_label="Today at 2:48 PM",
                        content="⚡ **New Signal Verified**: India Semiconductor Mission expands student fabrication grants (₹450 Cr) across 80+ engineering colleges. Subsidized MPW tape-outs and VLSI EDA tool licenses are now accessible to SRM University squads.",
                        embed_json=json.dumps(
                            {
                                "type": "signal",
                                "title": "India Semiconductor Mission Student Fabrication Grants",
                                "subtitle": "MeitY & ISM Portal · Verified Government Signal",
                                "badgeText": "₹450 Cr Grant Pool",
                                "details": "Eligible for Electronics & Computer Science teams. Squads led by Akshat Lamba, Piyush, and Ashutosh match domain requirements.",
                                "actionLabel": "View Full Signal in Pulse",
                                "actionHref": "/world-pulse",
                            }
                        ),
                        reactions_json=json.dumps([{"emoji": "🔥", "count": 19, "userReacted": True}, {"emoji": "🎯", "count": 12}]),
                    ),
                    CommunityChannelMessage(
                        slug="msg-3",
                        channel_slug="opportunities-intel",
                        author_name="Ashutosh",
                        author_role="builder",
                        author_role_label="RESEARCH LEAD",
                        initials="A",
                        avatar_url="/avatars/avatar-3.svg",
                        timestamp_label="Today at 3:10 PM",
                        content="We just finished benchmarking the sub-3B quantized model on our local Jetson Orin board. Zero cloud API calls and sub-40ms latency! Here is the setup snippet if anyone wants to run edge inferences for their project:",
                        code_snippet_json=json.dumps(
                            {
                                "language": "python",
                                "code": 'import torch\nfrom transformers import AutoModelForCausalLM, AutoTokenizer\n\n# Local quantized 3B checkpoint for edge deployment\nmodel = AutoModelForCausalLM.from_pretrained(\n    "meta-llama/Llama-3.2-3B-Instruct",\n    torch_dtype=torch.float16,\n    device_map="auto"\n)\nprint("Edge engine active without cloud latency.")',
                            }
                        ),
                        reactions_json=json.dumps([{"emoji": "💡", "count": 14, "userReacted": True}, {"emoji": "👀", "count": 7}]),
                    ),
                    CommunityChannelMessage(
                        slug="msg-4",
                        channel_slug="opportunities-intel",
                        author_name="Aashi",
                        author_role="student",
                        author_role_label="UI/UX LEAD",
                        initials="A",
                        avatar_url="/avatars/avatar-6.svg",
                        timestamp_label="Today at 3:34 PM",
                        content="I have updated the Figma design system with the liquid glass aesthetic and dark theme tokens. Piyush and Akshat, take a look at the component library before we integrate the frontend!",
                        reactions_json=json.dumps([{"emoji": "🎨", "count": 11}, {"emoji": "🙌", "count": 9, "userReacted": True}]),
                    ),
                    CommunityChannelMessage(
                        slug="msg-squad-1",
                        channel_slug="hackathon-squads",
                        author_name="Aashi",
                        author_role="student",
                        author_role_label="UI/UX LEAD",
                        initials="A",
                        avatar_url="/avatars/avatar-6.svg",
                        timestamp_label="Today at 1:12 PM",
                        content="Hey team! I have completed the interactive prototype for our hackathon entry on Framer & Figma. Akshat Lamba, let's sync up on the API contracts so we can plug in the live inference feeds.",
                        reactions_json=json.dumps([{"emoji": "🎨", "count": 9}, {"emoji": "🚀", "count": 8, "userReacted": True}]),
                    ),
                    CommunityChannelMessage(
                        slug="msg-squad-2",
                        channel_slug="hackathon-squads",
                        author_name="Piyush",
                        author_role="builder",
                        author_role_label="FULLSTACK DEV",
                        initials="P",
                        avatar_url="/avatars/avatar-1.svg",
                        timestamp_label="Today at 2:05 PM",
                        content="Team 'NeuralSync' update: Akshat Lamba (Architecture), Ashutosh (AI Models), Aashi (Design), Piyush (Fullstack). Anugrah is deploying our Docker container on the cloud testbed!",
                        reactions_json=json.dumps([{"emoji": "🔥", "count": 14}]),
                    ),
                    CommunityChannelMessage(
                        slug="msg-bip-1",
                        channel_slug="build-in-public",
                        author_name="Anugrah",
                        author_role="builder",
                        author_role_label="CLOUD ENG",
                        initials="A",
                        avatar_url="/avatars/avatar-5.svg",
                        timestamp_label="Today at 12:20 PM",
                        content="Shipped v0.9 of our student credentials verifier! Cryptographic proofs now verify in 12ms inside WebAssembly sandboxes without external auth server roundtrips. Demo test suite is all passing.",
                        reactions_json=json.dumps([{"emoji": "🔥", "count": 16, "userReacted": True}, {"emoji": "🎉", "count": 10}]),
                    ),
                    CommunityChannelMessage(
                        slug="msg-men-1",
                        channel_slug="ask-mentors",
                        author_name="Piyush",
                        author_role="builder",
                        author_role_label="FULLSTACK DEV",
                        initials="P",
                        avatar_url="/avatars/avatar-1.svg",
                        timestamp_label="Today at 11:00 AM",
                        content="Office hours AMA: Drop your questions regarding pitching to hackathon judges, structuring multi-agent workflows, or deploying local SLM backends.",
                        reactions_json=json.dumps([{"emoji": "🙌", "count": 18, "userReacted": True}]),
                    ),
                ]
            )

        # 10. Seed Student 1 Event Watchlist, Reminders & In-App Notifications
        if db.query(EventWatchlist).filter(EventWatchlist.student_id == 1).count() == 0:
            now_utc = datetime.now(timezone.utc)
            wl1 = EventWatchlist(
                student_id=1,
                event_id=1,
                reminder_enabled=True,
                reminder_minutes_before=1440,
                notify_email=True,
                notify_in_app=True,
                sync_to_google_calendar=True,
            )
            wl2 = EventWatchlist(
                student_id=1,
                event_id=2,
                reminder_enabled=True,
                reminder_minutes_before=1440,
                notify_email=True,
                notify_in_app=True,
                sync_to_google_calendar=True,
            )
            db.add_all([wl1, wl2])
            db.flush()

            rem1 = Reminder(
                watchlist_id=wl1.id,
                scheduled_for=now_utc - timedelta(hours=2),
                reminder_minutes_before=1440,
                status="sent",
                attempts=1,
                max_attempts=5,
                sent_at=now_utc - timedelta(hours=2),
            )
            rem2 = Reminder(
                watchlist_id=wl2.id,
                scheduled_for=now_utc - timedelta(minutes=20),
                reminder_minutes_before=1440,
                status="sent",
                attempts=1,
                max_attempts=5,
                sent_at=now_utc - timedelta(minutes=20),
            )
            db.add_all([rem1, rem2])
            db.flush()

            if db.query(Notification).filter(Notification.student_id == 1).count() == 0:
                db.add_all(
                    [
                        Notification(
                            student_id=1,
                            reminder_id=rem1.id,
                            title="Upcoming deadline: Smart India Hackathon 2026",
                            message="Your watchlisted hackathon prototype submission closes soon. Review checklist items in Tracker.",
                            is_read=False,
                        ),
                        Notification(
                            student_id=1,
                            reminder_id=rem2.id,
                            title="Watchlist Alert: Google Summer of Code 2026",
                            message="Organization explorer & email reminder worker active (15s poll cycle).",
                            is_read=False,
                        ),
                    ]
                )

        # 11. Seed Signal Discussions & Nested Threaded Replies
        if db.query(CommunityPost).count() == 0:
            post1 = CommunityPost(
                student_id=1,
                signal_id="sig-001",
                post_type="discussion",
                content="Just tested a Python async tool-calling agent loop for our SIH automation track. Keeping schemas strongly typed cuts hallucinated tool arguments dramatically.",
                source_url="https://github.blog/octoverse-2026",
                status="visible",
            )
            post2 = CommunityPost(
                student_id=2,
                signal_id="sig-001",
                post_type="question",
                content="For beginners in the 2nd year CS cohort, what is the cleanest minimal framework to start building reliable multi-step coding agents?",
                status="visible",
            )
            post3 = CommunityPost(
                student_id=1,
                signal_id="sig-002",
                post_type="note",
                content="India Semiconductor Mission MPW tape-out subsidies open a huge window for VLSI & embedded systems labs—worth pairing with ECE squads on campus.",
                source_url="https://meity.gov.in/semiconductors/student-grants-2026",
                status="visible",
            )
            post4 = CommunityPost(
                student_id=1,
                signal_id="sig-003",
                post_type="discussion",
                content="Running 4-bit quantized 3B SLMs locally gives ~38ms time-to-first-token without API spend—great fit for offline student tools.",
                source_url="https://huggingface.co/blog/edge-slm-benchmarks",
                status="visible",
            )
            db.add_all([post1, post2, post3, post4])
            db.flush()

            c1 = CommunityComment(
                post_id=post1.id,
                student_id=2,
                content="Agreed! Pairing Pydantic schemas with unit tests saved our team hours during hackathon debugging.",
                status="visible",
            )
            db.add(c1)
            db.flush()

            c1_reply = CommunityComment(
                post_id=post1.id,
                student_id=1,
                parent_comment_id=c1.id,
                content="100% — let's share the repo template in #opportunities-intel before Friday check-in!",
                status="visible",
            )
            c2 = CommunityComment(
                post_id=post2.id,
                student_id=1,
                content="Start with raw async HTTP + JSON Schema function calling in Python before adding heavy orchestration abstractions.",
                status="visible",
            )
            db.add_all([c1_reply, c2])
            db.add(CommunityVote(post_id=post1.id, student_id=2))

        db.commit()
        print("Database seeded successfully!")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
