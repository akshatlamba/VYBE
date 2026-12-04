import base64
import hmac
import hashlib
import json
import sys
import time
import unittest
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[1]
if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))

from fastapi.testclient import TestClient

from app.main import app
from app.auth import get_session_secret, issue_session_token
from app.security import rate_limiter


def _make_unsigned_jwt(payload: dict) -> str:
    h = base64.urlsafe_b64encode(json.dumps({"alg": "none", "typ": "JWT"}).encode()).rstrip(b"=").decode()
    p = base64.urlsafe_b64encode(json.dumps(payload).encode()).rstrip(b"=").decode()
    return f"{h}.{p}."


def _make_hmac_jwt(payload: dict, secret: str) -> str:
    h = base64.urlsafe_b64encode(json.dumps({"alg": "HS256", "typ": "JWT"}).encode()).rstrip(b"=").decode()
    p = base64.urlsafe_b64encode(json.dumps(payload).encode()).rstrip(b"=").decode()
    signing_input = f"{h}.{p}".encode("utf-8")
    sig = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
    s = base64.urlsafe_b64encode(sig).rstrip(b"=").decode()
    return f"{h}.{p}.{s}"


class TestSecurityAndVoice(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def setUp(self):
        rate_limiter.reset()

    def test_unauthenticated_endpoints_require_token(self):
        protected_gets = [
            "/students/",
            "/students/1",
            "/students/1/profile",
            "/growth-passport/projects/student/1",
            "/growth-passport/summary/1",
            "/applications/?student_id=1",
            "/calendar/1",
            "/notifications/1",
            "/events/watchlist/1",
            "/world-to-action/1",
            "/mentor/dashboard",
            "/admin/overview",
        ]
        for path in protected_gets:
            res = self.client.get(path)
            self.assertEqual(res.status_code, 401, f"Expected 401 on {path}, got {res.status_code}")

    def test_forged_and_expired_tokens_rejected(self):
        unsigned = _make_unsigned_jwt({"sub": "student-1", "student_id": 1, "role": "admin", "exp": int(time.time()) + 3600})
        wrong_secret = _make_hmac_jwt({"sub": "student-1", "student_id": 1, "role": "admin", "exp": int(time.time()) + 3600}, "wrong-secret-key")
        expired = _make_hmac_jwt({"sub": "student-1", "student_id": 1, "role": "student", "exp": int(time.time()) - 120}, get_session_secret())

        for tok in (unsigned, wrong_secret, expired):
            res = self.client.get("/students/1", headers={"Authorization": f"Bearer {tok}"})
            self.assertEqual(res.status_code, 401)

    def test_privilege_escalation_and_rbac_blocked(self):
        esc_res = self.client.post(
            "/admin/session",
            json={"email": "random.attacker@gmail.com", "role": "admin"},
        )
        self.assertEqual(esc_res.status_code, 403)

        student_tok = issue_session_token(1, "aarav.patel@srmuniversity.ac.in", "Aarav Patel", role="student")
        self.assertEqual(
            self.client.get("/admin/overview", headers={"Authorization": f"Bearer {student_tok}"}).status_code,
            403,
        )
        self.assertEqual(
            self.client.get("/mentor/dashboard", headers={"Authorization": f"Bearer {student_tok}"}).status_code,
            403,
        )

    def test_cross_student_idor_blocked(self):
        student1_tok = issue_session_token(1, "aarav.patel@srmuniversity.ac.in", "Aarav Patel", role="student")
        headers = {"Authorization": f"Bearer {student1_tok}"}
        for path in [
            "/students/2",
            "/students/2/profile",
            "/growth-passport/projects/student/2",
            "/growth-passport/summary/2",
            "/applications/?student_id=2",
            "/calendar/2",
            "/notifications/2",
            "/events/watchlist/2",
            "/world-to-action/2",
        ]:
            res = self.client.get(path, headers=headers)
            self.assertEqual(res.status_code, 403, f"Expected 403 IDOR guard on {path}, got {res.status_code}")

    def test_ssrf_and_invalid_urls_rejected(self):
        student1_tok = issue_session_token(1, "aarav.patel@srmuniversity.ac.in", "Aarav Patel", role="student")
        headers = {"Authorization": f"Bearer {student1_tok}"}
        bad_urls = [
            "http://127.0.0.1:8000/admin/overview",
            "http://169.254.169.254/latest/meta-data",
            "javascript:alert(1)",
        ]
        for bad_url in bad_urls:
            res = self.client.post(
                "/growth-passport/projects/1/evidence",
                headers=headers,
                json={"title": "Proof", "url": bad_url, "evidence_type": "project_link"},
            )
            self.assertEqual(res.status_code, 422, f"Expected 422 SSRF rejection for {bad_url}")

    def test_security_headers_and_signed_roles_succeed(self):
        admin_session = self.client.post(
            "/admin/session",
            json={"email": "jack.hunter@vybe.ai", "role": "admin"},
        )
        self.assertEqual(admin_session.status_code, 200)
        admin_tok = admin_session.json()["access_token"]
        overview = self.client.get("/admin/overview", headers={"Authorization": f"Bearer {admin_tok}"})
        self.assertEqual(overview.status_code, 200)
        self.assertEqual(overview.headers.get("x-content-type-options"), "nosniff")
        self.assertEqual(overview.headers.get("x-frame-options"), "DENY")

    def test_pulse_same_language_replies_across_all_22_scheduled_languages(self):
        student1_tok = issue_session_token(1, "aarav.patel@srmuniversity.ac.in", "Aarav Patel", role="student")
        headers = {"Authorization": f"Bearer {student1_tok}"}
        scheduled_22 = [
            "hi", "bn", "te", "mr", "ta", "ur", "gu", "kn", "ml", "or", "pa",
            "as", "mai", "sa", "sat", "ks", "ne", "kok", "sd", "doi", "mni", "brx",
        ]
        for idx, lang in enumerate(scheduled_22):
            if idx % 15 == 0:
                rate_limiter.reset()
            res = self.client.post(
                "/pulse/ask",
                headers=headers,
                json={
                    "student_id": 1,
                    "question": "Which Python hackathons match my skills?",
                    "language": lang,
                },
            )
            self.assertEqual(res.status_code, 200, f"Language {lang} failed: {res.text}")
            body = res.json()
            self.assertEqual(body["response_language"], lang)
            self.assertNotIn("A simple, confidence-building path for a beginner", body["content"])
            self.assertEqual(len(body["action_proposals"]), 3)

    def test_pulse_script_auto_detection_and_transcribe_guard(self):
        student1_tok = issue_session_token(1, "aarav.patel@srmuniversity.ac.in", "Aarav Patel", role="student")
        headers = {"Authorization": f"Bearer {student1_tok}"}
        res = self.client.post(
            "/pulse/ask",
            headers=headers,
            json={
                "student_id": 1,
                "question": "எனது Python திறன்களுக்கு எந்த ஹேக்கத்தான் சிறந்தது?",
                "language": "en",
            },
        )
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()["response_language"], "ta")

        # Unauthenticated transcribe rejected
        sample_b64 = base64.b64encode(b"1234").decode()
        no_auth = self.client.post(
            "/pulse/transcribe",
            json={"audio_base64": sample_b64, "mime_type": "audio/webm", "language": "hi"},
        )
        self.assertEqual(no_auth.status_code, 401)

        # Invalid MIME rejected
        bad_mime = self.client.post(
            "/pulse/transcribe",
            headers=headers,
            json={"audio_base64": sample_b64, "mime_type": "text/plain", "language": "hi"},
        )
        self.assertEqual(bad_mime.status_code, 400)


if __name__ == "__main__":
    unittest.main()
