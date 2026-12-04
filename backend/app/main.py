import os
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.students import router as student_router
from app.pulse import router as pulse_router
from app.world_action import router as world_action_router
from app.growth_passport import router as growth_passport_router
from app.events import router as events_router
from app.calendar import router as calendar_router
from app.notifications import router as notifications_router
from app.community import router as community_router
from app.mentor import router as mentor_router
from app.admin import router as admin_router
from app.opportunities import opportunities_router, applications_router
from app.database.connection import engine
from app.database.models import Base
from app.database.seed_data import seed

# Auto-initialize database tables and seed sample records
try:
    Base.metadata.create_all(bind=engine)
    seed()
except Exception as e:
    print(f"Notice: Database init check: {type(e).__name__}")

_IS_PROD = os.getenv("ENV", "").lower() == "production" or os.getenv("ENVIRONMENT", "").lower() == "production"

app = FastAPI(
    title="VYBE API",
    description="Backend for the VYBE Student Growth Ecosystem",
    version="1.0.0",
    docs_url=None if _IS_PROD else "/docs",
    redoc_url=None if _IS_PROD else "/redoc",
    openapi_url=None if _IS_PROD else "/openapi.json",
)

# Restrict CORS origins to configured frontend URLs (never '*' with allow_credentials=True)
_DEFAULT_ORIGINS = [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
]
_EXTRA_ORIGINS = [
    o.strip()
    for o in os.getenv("FRONTEND_ORIGINS", "").split(",")
    if o.strip()
]
ALLOWED_ORIGINS = list(dict.fromkeys(_DEFAULT_ORIGINS + _EXTRA_ORIGINS))

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)


@app.middleware("http")
async def add_security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    response.headers["X-XSS-Protection"] = "0"
    if not request.url.path.startswith("/docs"):
        response.headers.setdefault("Cache-Control", "no-store")
    return response


@app.exception_handler(Exception)
async def safe_unhandled_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred."},
    )


@app.get("/")
def home():
    return {
        "message": "Welcome to VYBE!",
        "status": "Backend is running successfully",
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "project": "VYBE",
    }


app.include_router(student_router, prefix="/students", tags=["Students"])
app.include_router(notifications_router, prefix="/notifications", tags=["Notifications"])
app.include_router(pulse_router, prefix="/pulse", tags=["PULSE AI"])
app.include_router(world_action_router, prefix="/world-to-action", tags=["World-to-Action"])
app.include_router(growth_passport_router, prefix="/growth-passport", tags=["Growth Passport"])
app.include_router(events_router, prefix="/events", tags=["Events & Watchlist"])
app.include_router(calendar_router, prefix="/calendar", tags=["Student Calendar"])
app.include_router(community_router, prefix="/community", tags=["Community"])
app.include_router(mentor_router, prefix="/mentor", tags=["Mentor Portal"])
app.include_router(admin_router, prefix="/admin", tags=["Admin Console"])
app.include_router(opportunities_router, prefix="/opportunities", tags=["Opportunities"])
app.include_router(applications_router, prefix="/applications", tags=["Action Tracker"])
