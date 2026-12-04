import os
import json
import hmac
import hashlib
import base64
import time
import secrets
from pathlib import Path
from dotenv import load_dotenv
from fastapi import Depends, HTTPException, Header, status
from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.database.models import Student

BASE_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BASE_DIR / ".env")

SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET")
_ENV_SESSION_SECRET = os.getenv("VYBE_SESSION_SECRET")
_KEY_FILE = BASE_DIR / ".vybe_session_key"
_RUNTIME_SESSION_SECRET: str | None = None


def get_session_secret() -> str:
    """Return a persistent cryptographic HMAC secret for server-issued VYBE session JWTs."""
    global _RUNTIME_SESSION_SECRET
    if _ENV_SESSION_SECRET:
        return _ENV_SESSION_SECRET
    if _RUNTIME_SESSION_SECRET:
        return _RUNTIME_SESSION_SECRET
    try:
        if _KEY_FILE.exists():
            stored = _KEY_FILE.read_text(encoding="utf-8").strip()
            if len(stored) >= 32:
                _RUNTIME_SESSION_SECRET = stored
                return stored
        generated = secrets.token_urlsafe(48)
        _KEY_FILE.write_text(generated, encoding="utf-8")
        try:
            os.chmod(_KEY_FILE, 0o600)
        except OSError:
            pass
        _RUNTIME_SESSION_SECRET = generated
        return generated
    except OSError:
        _RUNTIME_SESSION_SECRET = secrets.token_urlsafe(48)
        return _RUNTIME_SESSION_SECRET


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("ascii")


def _b64url_decode(segment: str) -> bytes:
    remainder = len(segment) % 4
    if remainder > 0:
        segment += "=" * (4 - remainder)
    return base64.urlsafe_b64decode(segment)


def issue_session_token(
    student_id: int,
    email: str,
    name: str,
    role: str = "student",
    ttl_seconds: int = 60 * 60 * 24 * 7,
) -> str:
    """Issue a cryptographically signed HS256 JWT for an authenticated VYBE portal session."""
    secret = get_session_secret()
    now_sec = int(time.time())
    header = _b64url_encode(json.dumps({"alg": "HS256", "typ": "JWT"}, separators=(",", ":")).encode("utf-8"))
    payload = _b64url_encode(
        json.dumps(
            {
                "sub": f"{role}-{student_id}",
                "student_id": student_id,
                "email": email.strip().lower(),
                "name": name.strip(),
                "role": role,
                "iss": "vybe-api",
                "iat": now_sec,
                "exp": now_sec + ttl_seconds,
            },
            separators=(",", ":"),
        ).encode("utf-8")
    )
    signing_input = f"{header}.{payload}".encode("utf-8")
    sig = _b64url_encode(hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest())
    return f"{header}.{payload}.{sig}"


def verify_and_decode_jwt(token: str) -> dict:
    """Verify HS256 HMAC signature and expiry on incoming JWTs (never accepts unsigned tokens)."""
    try:
        parts = token.split(".")
        if len(parts) != 3:
            raise ValueError("Malformed JWT format")

        header_segment, payload_segment, signature_segment = parts
        header = json.loads(_b64url_decode(header_segment).decode("utf-8"))
        claims = json.loads(_b64url_decode(payload_segment).decode("utf-8"))

        if header.get("alg") != "HS256":
            raise ValueError("Unsupported JWT signing algorithm")

        signing_input = f"{header_segment}.{payload_segment}".encode("utf-8")
        provided_sig = _b64url_decode(signature_segment)

        secrets_to_try = [s for s in (SUPABASE_JWT_SECRET, get_session_secret()) if s]
        verified = any(
            hmac.compare_digest(
                hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest(),
                provided_sig,
            )
            for secret in secrets_to_try
        )
        if not verified:
            raise ValueError("Signature mismatch")

        now_sec = time.time()
        exp = claims.get("exp")
        if not isinstance(exp, (int, float)) or now_sec > float(exp):
            raise ValueError("Token expired")

        nbf = claims.get("nbf")
        if isinstance(nbf, (int, float)) and now_sec < float(nbf):
            raise ValueError("Token not active yet")

        return claims
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
        )


def decode_jwt_unverified(token: str) -> dict:
    """Backward-compatible wrapper requiring valid signed JWT verification."""
    return verify_and_decode_jwt(token)


def get_token_claims(authorization: str | None = Header(None)) -> dict | None:
    """Extract and validate JWT claims when Authorization header is supplied."""
    if not authorization:
        return None

    if not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authorization header must use Bearer token format.",
        )

    token = authorization.split("Bearer ", 1)[1].strip()
    if not token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication token missing.",
        )

    return verify_and_decode_jwt(token)


def require_claims(claims: dict | None = Depends(get_token_claims)) -> dict:
    """Strictly require a valid signed Bearer JWT."""
    if not claims:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Please sign in.",
        )
    return claims


def extract_claim_role(claims: dict | None) -> str:
    if not claims:
        return "anonymous"
    app_meta = claims.get("app_metadata") or {}
    user_meta = claims.get("user_metadata") or {}
    role = claims.get("role") or app_meta.get("role") or user_meta.get("role") or "student"
    if role == "authenticated":
        role = app_meta.get("vybe_role") or user_meta.get("vybe_role") or "student"
    return str(role).lower()


def require_role(*allowed_roles: str):
    """Dependency factory enforcing RBAC against verified JWT role claims."""
    allowed = {r.lower() for r in allowed_roles}

    def _dependency(claims: dict = Depends(require_claims)) -> dict:
        caller_role = extract_claim_role(claims)
        if caller_role not in allowed:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions for this portal action.",
            )
        return claims

    return _dependency


def get_current_student(
    claims: dict | None = Depends(get_token_claims),
    db: Session = Depends(get_db),
) -> Student | None:
    """Resolve authenticated Student strictly from verified JWT claims (never falls back to Student #1)."""
    if not claims:
        return None

    email = claims.get("email")
    claimed_student_id = claims.get("student_id")

    student = None
    if email:
        student = db.query(Student).filter(Student.email == str(email).strip().lower()).first()

    if not student and claimed_student_id is not None:
        try:
            student = db.query(Student).filter(Student.id == int(claimed_student_id)).first()
        except (TypeError, ValueError):
            student = None

    return student


def require_authenticated_student(
    claims: dict = Depends(require_claims),
    db: Session = Depends(get_db),
) -> Student:
    """Strict dependency requiring valid authentication tied to a Student or portal Staff/Admin."""
    student = get_current_student(claims=claims, db=db)
    if student:
        return student

    if extract_claim_role(claims) in ("admin", "staff"):
        fallback = db.query(Student).order_by(Student.id.asc()).first()
        if fallback:
            return fallback

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Authentication required. Please sign in with a valid account.",
    )


def verify_student_ownership(
    target_student_id: int,
    current_student: Student | None,
    claims: dict | None = None,
) -> None:
    """Prevent IDOR by verifying caller owns target_student_id or holds staff/admin role."""
    if claims and extract_claim_role(claims) in ("admin", "staff"):
        return
    if not current_student:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )
    if current_student.id != target_student_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied: You do not own this student resource.",
        )
