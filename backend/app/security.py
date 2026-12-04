import ipaddress
import re
import time
from collections import defaultdict, deque
from threading import Lock
from urllib.parse import urlparse
from fastapi import HTTPException, Request, status

_CONTROL_CHARS_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_BLOCKED_HOSTNAMES = {"localhost", "127.0.0.1", "0.0.0.0", "::1", "metadata.google.internal"}


def sanitize_text(value: str | None, max_length: int | None = None) -> str | None:
    """Strip NUL and unsafe ASCII control characters from user-supplied strings."""
    if value is None:
        return None
    cleaned = _CONTROL_CHARS_RE.sub("", str(value)).strip()
    if max_length is not None and len(cleaned) > max_length:
        cleaned = cleaned[:max_length].strip()
    return cleaned


def validate_safe_http_url(value: str | None) -> str | None:
    """Enforce HTTP/HTTPS scheme and block credentials, private/loopback IPs, and metadata SSRF targets."""
    if value is None:
        return None
    cleaned = sanitize_text(value)
    if not cleaned:
        return None

    parsed = urlparse(cleaned)
    if parsed.scheme not in ("http", "https") or not parsed.netloc:
        raise ValueError("URL must start with http:// or https://")
    if parsed.username or parsed.password:
        raise ValueError("URLs containing embedded credentials are not allowed.")

    hostname = (parsed.hostname or "").strip().lower()
    if not hostname:
        raise ValueError("URL must specify a valid hostname.")
    if hostname in _BLOCKED_HOSTNAMES or hostname.endswith(".local") or hostname.endswith(".internal"):
        raise ValueError("Local or internal hostnames are not allowed.")

    try:
        ip = ipaddress.ip_address(hostname)
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
            raise ValueError("Private, loopback, or reserved IP targets are not allowed.")
    except ValueError as err:
        # Either invalid IP (which is a normal DNS hostname) or blocked IP error raised above
        if "not allowed" in str(err):
            raise

    return cleaned


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding-window rate limiter keyed by client IP + bucket."""

    def __init__(self) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, key: str, limit: int, window_seconds: int) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            q = self._buckets[key]
            while q and q[0] < cutoff:
                q.popleft()
            if len(q) >= limit:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many requests. Please wait a moment and try again.",
                )
            q.append(now)

    def reset(self) -> None:
        with self._lock:
            self._buckets.clear()


rate_limiter = SlidingWindowRateLimiter()


def get_client_ip(request: Request | None) -> str:
    if request is None:
        return "test-client"
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    real_ip = request.headers.get("x-real-ip")
    if real_ip:
        return real_ip.strip()
    return request.client.host if request.client else "unknown"
