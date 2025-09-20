import base64
import re
import uuid
import time
from dataclasses import dataclass, field
from typing import Dict, Optional

import httpx
from bs4 import BeautifulSoup, NavigableString, Tag
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field
from urllib.parse import urljoin
from prometheus_client import Counter, Histogram, Gauge, generate_latest, CONTENT_TYPE_LATEST

BMDC_HOME = "https://verify.bmdc.org.bd/"
REG_FIND = urljoin(BMDC_HOME, "regfind")     # MBBS/BDS
RELOAD_CAPTCHA = urljoin(BMDC_HOME, "portal/captcha")

USER_AGENT = (
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
    "(KHTML, like Gecko) Chrome/125.0 Safari/537.36"
)

# Prometheus metrics
REQUEST_COUNT = Counter('http_requests_total', 'Total HTTP requests', ['method', 'endpoint', 'status_code'])
REQUEST_DURATION = Histogram('http_request_duration_seconds', 'HTTP request duration', ['method', 'endpoint'])
ACTIVE_REQUESTS = Gauge('http_requests_active', 'Active HTTP requests')
BMDC_OPERATIONS = Counter('bmdc_operations_total', 'Total BMDC operations', ['operation', 'status'])
BMDC_SESSIONS = Gauge('bmdc_sessions_active', 'Active BMDC sessions')
CAPTCHA_REFRESHES = Counter('bmdc_captcha_refreshes_total', 'Total captcha refreshes')
VERIFICATION_ATTEMPTS = Counter('bmdc_verification_attempts_total', 'Total verification attempts', ['doctor_type', 'result'])


@dataclass
class SessionData:
    cookies: httpx.Cookies
    csrf_token: str
    action_key: str
    action_flag: str
    created_at: float = field(default_factory=lambda: time.time())

SESSIONS: Dict[str, SessionData] = {}
SESSION_TTL_SECONDS = 15 * 60  # 15 minutes

# ---------- Models ----------
class StartResponse(BaseModel):
    session_id: str
    captcha_image_base64: str
    captcha_mime: str = "image/jpeg"
    expires_in_seconds: int = SESSION_TTL_SECONDS

class VerifyRequest(BaseModel):
    session_id: str = Field(..., description="ID from /bmdc/start")
    reg_id: str = Field(..., description="Doctor's BM&DC registration number (digits; 'A-' prefix optional)")
    doctor_type: str = Field(..., description="MBBS or BDS")
    captcha_code: str = Field(..., min_length=1, max_length=8)

class VerifyResponse(BaseModel):
    found: bool
    source_url: Optional[str] = None
    data: Optional[dict] = None
    error: Optional[str] = None

# ---------- Helpers ----------
def _new_client(cookies: Optional[httpx.Cookies] = None) -> httpx.Client:
    return httpx.Client(
        headers={"User-Agent": USER_AGENT, "Referer": BMDC_HOME},
        follow_redirects=True,
        cookies=cookies or httpx.Cookies(),
        timeout=30.0,
    )

def _cleanup_sessions():
    now = time.time()
    expired = [sid for sid, s in SESSIONS.items() if now - s.created_at > SESSION_TTL_SECONDS]
    for sid in expired:
        SESSIONS.pop(sid, None)

def _extract_start_fields(html: str) -> dict:
    soup = BeautifulSoup(html, "lxml")
    form = soup.select_one("form#regform")
    if not form:
        raise ValueError("Unable to locate BM&DC form")
    def _val(name: str) -> str:
        el = form.select_one(f'input[name="{name}"]')
        return el.get("value", "") if el else ""
    csrf = form.select_one('input[name="bmdckyc_csrf_token"]')
    if not csrf or not csrf.get("value"):
        raise ValueError("Missing CSRF token")
    img = soup.select_one("#captcha1 img")
    if not img or not img.get("src"):
        raise ValueError("Missing captcha image")
    return {
        "csrf_token": csrf["value"],
        "action_key": _val("action_key"),
        "action_flag": _val("action_flag"),
        "captcha_src": img["src"],
    }

def _fetch_captcha_base64(client: httpx.Client, src: str) -> str:
    url = src if src.startswith("http") else urljoin(BMDC_HOME, src)
    r = client.get(url)
    r.raise_for_status()
    return base64.b64encode(r.content).decode("ascii")

def _normalize_doctor_type(dt: str) -> str:
    d = dt.strip().upper()
    if d in ("MBBS", "M"):
        return "MBBS"
    if d in ("BDS", "D"):
        return "BDS"
    raise HTTPException(status_code=400, detail="doctor_type must be MBBS or BDS")

def _label_value(soup: BeautifulSoup, label: str) -> Optional[str]:
    # Find a text node that matches the label and grab the next header-ish value
    node = soup.find(string=lambda t: isinstance(t, NavigableString) and t.strip() == label)
    if not node:
        # Sometimes labels appear without exact match; try contains
        node = soup.find(string=lambda t: isinstance(t, NavigableString) and label.lower() in t.lower())
    if not node:
        return None
    parent = node.parent if isinstance(node, NavigableString) else node
    # Look ahead for the next H6/H5/H4/H3 value block
    for nxt in parent.find_all_next(["h6", "h5", "h4", "h3"], limit=3):
        txt = nxt.get_text(strip=True)
        if txt:
            return txt
    return None

def _parse_profile(html: str) -> dict:
    soup = BeautifulSoup(html, "lxml")

    # Doctor type inferred from heading
    heading = soup.find(["h3", "h2"], string=lambda s: s and "Registered" in s)
    kind = None
    if heading:
        htxt = heading.get_text(strip=True)
        if "MBBS" in htxt: kind = "MBBS"
        elif "BDS" in htxt: kind = "BDS"
        elif "Medical Assistant" in htxt: kind = "MATS"

    # Registration number and name
    reg_no = _label_value(soup, "BM&DC Full Reg. Number") or _label_value(soup, "Medical Assistant Reg. Number")
    # The name is the H3 immediately after reg no block; fallback to the largest next H element
    name = None
    if reg_no:
        reg_h = soup.find(["h3", "h4", "h5", "h6"], string=lambda s: s and s.strip() == reg_no)
        if reg_h:
            nxt = reg_h.find_next(["h3", "h4", "h5", "h6"])
            if nxt:
                name = nxt.get_text(strip=True)
    if not name:
        # fallback: the first big H3 after the "Registered ..." heading
        if heading:
            maybe = heading.find_next("h3")
            if maybe:
                name = maybe.get_text(strip=True)

    # Key fields
    data = {
        "kind": kind,
        "registration_no": reg_no,
        "full_name": name,
        "reg_year": _label_value(soup, "Reg. Year"),
        "reg_valid_till": _label_value(soup, "Reg. Valid Till"),
        "portable_card_no": _label_value(soup, "Portable Card No"),
        "date_of_birth": _label_value(soup, "Date of Birth"),
        "blood_group": _label_value(soup, "Blood Group"),
        "father_name": _label_value(soup, "Father's Name"),
        "mother_name": _label_value(soup, "Mother's Name"),
        "address": _label_value(soup, "Address"),  # appears for MATS
        "registration_status": _label_value(soup, "Registration Status"),
    }

    # Generated on:
    gen_txt = soup.find(string=re.compile(r"Generated on:"))
    if gen_txt:
        m = re.search(r"Generated on:\s*(.*)", gen_txt)
        if m:
            data["generated_on"] = m.group(1).strip()

    # Profile image url if present
    img = soup.select_one("img")
    if img and img.get("src"):
        data["photo_url"] = img["src"] if img["src"].startswith("http") else urljoin(BMDC_HOME, img["src"])

    return data

# ---------- FastAPI ----------
app = FastAPI(title="BMDC Verification Bridge", version="1.0.0")

# CORS for local Next.js dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "*",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# Metrics middleware
@app.middleware("http")
async def metrics_middleware(request: Request, call_next):
    # Skip metrics for metrics endpoint to avoid recursion
    if request.url.path == "/metrics":
        return await call_next(request)

    start_time = time.time()
    ACTIVE_REQUESTS.inc()

    try:
        response = await call_next(request)
        duration = time.time() - start_time

        REQUEST_COUNT.labels(
            method=request.method,
            endpoint=request.url.path,
            status_code=response.status_code
        ).inc()

        REQUEST_DURATION.labels(
            method=request.method,
            endpoint=request.url.path
        ).observe(duration)

        return response
    except Exception as e:
        duration = time.time() - start_time

        REQUEST_COUNT.labels(
            method=request.method,
            endpoint=request.url.path,
            status_code="500"
        ).inc()

        REQUEST_DURATION.labels(
            method=request.method,
            endpoint=request.url.path
        ).observe(duration)

        raise
    finally:
        ACTIVE_REQUESTS.dec()

@app.get("/health")
def health_check():
    return {"status": "healthy", "service": "bmdc", "timestamp": time.time()}

@app.get("/metrics")
def metrics():
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)

@app.get("/bmdc/start", response_model=StartResponse)
def start():
    _cleanup_sessions()

    try:
        client = _new_client()
        r = client.get(BMDC_HOME)
        r.raise_for_status()

        fields = _extract_start_fields(r.text)
        captcha_b64 = _fetch_captcha_base64(client, fields["captcha_src"])

        sid = uuid.uuid4().hex
        SESSIONS[sid] = SessionData(
            cookies=client.cookies,
            csrf_token=fields["csrf_token"],
            action_key=fields["action_key"],
            action_flag=fields["action_flag"],
        )

        BMDC_OPERATIONS.labels(operation="start", status="success").inc()
        BMDC_SESSIONS.set(len(SESSIONS))

        return StartResponse(
            session_id=sid,
            captcha_image_base64=captcha_b64,
        )
    except Exception as e:
        BMDC_OPERATIONS.labels(operation="start", status="error").inc()
        raise

@app.get("/bmdc/refresh", response_model=StartResponse)
def refresh(session_id: str):
    _cleanup_sessions()
    sess = SESSIONS.get(session_id)
    if not sess:
        BMDC_OPERATIONS.labels(operation="refresh", status="session_expired").inc()
        raise HTTPException(status_code=400, detail="Invalid or expired session_id")

    try:
        client = _new_client(sess.cookies)
        # The reload endpoint returns HTML with <img> tags for new captcha(s)
        r = client.get(RELOAD_CAPTCHA)
        r.raise_for_status()
        soup = BeautifulSoup(r.text, "lxml")
        img = soup.find("img")
        if not img or not img.get("src"):
            BMDC_OPERATIONS.labels(operation="refresh", status="captcha_load_failed").inc()
            raise HTTPException(status_code=500, detail="Failed to load new captcha")
        captcha_b64 = _fetch_captcha_base64(client, img["src"])
        # update cookies in case server added any
        sess.cookies = client.cookies

        CAPTCHA_REFRESHES.inc()
        BMDC_OPERATIONS.labels(operation="refresh", status="success").inc()

        return StartResponse(session_id=session_id, captcha_image_base64=captcha_b64)
    except HTTPException:
        raise
    except Exception as e:
        BMDC_OPERATIONS.labels(operation="refresh", status="error").inc()
        raise

@app.post("/bmdc/verify", response_model=VerifyResponse)
def verify(req: VerifyRequest):
    _cleanup_sessions()
    sess = SESSIONS.get(req.session_id)
    if not sess:
        BMDC_OPERATIONS.labels(operation="verify", status="session_expired").inc()
        raise HTTPException(status_code=400, detail="Invalid or expired session_id")

    try:
        doctor_type = _normalize_doctor_type(req.doctor_type)
        reg_student = "1" if doctor_type == "MBBS" else "2"

        client = _new_client(sess.cookies)
        form = {
            "bmdckyc_csrf_token": sess.csrf_token,
            "reg_ful_no": req.reg_id.strip(),
            "reg_student": reg_student,
            "captcha_code": req.captcha_code.strip(),
            "action_key": sess.action_key,
            "action_flag": sess.action_flag,
        }

        r = client.post(REG_FIND, data=form)
        html = r.text

        # Common failure messages
        if "Captcha" in html and ("invalid" in html.lower() or "wrong" in html.lower()):
            VERIFICATION_ATTEMPTS.labels(doctor_type=doctor_type, result="captcha_failed").inc()
            BMDC_OPERATIONS.labels(operation="verify", status="captcha_failed").inc()
            return VerifyResponse(found=False, error="Captcha failed")
        if "No valid registration found" in html:
            VERIFICATION_ATTEMPTS.labels(doctor_type=doctor_type, result="not_found").inc()
            BMDC_OPERATIONS.labels(operation="verify", status="not_found").inc()
            return VerifyResponse(found=False, error="Not found")

        # Expect a redirect to /regdata/<token>; follow_redirects=True ensures we land there
        profile_url = str(r.url)
        data = _parse_profile(html)

        # Basic sanity check
        if not data.get("registration_no") and "/regdata/" not in profile_url:
            VERIFICATION_ATTEMPTS.labels(doctor_type=doctor_type, result="unexpected_response").inc()
            BMDC_OPERATIONS.labels(operation="verify", status="unexpected_response").inc()
            return VerifyResponse(found=False, error="Unexpected response; try a fresh captcha via /bmdc/refresh")

        # Update cookies (optional)
        sess.cookies = client.cookies

        VERIFICATION_ATTEMPTS.labels(doctor_type=doctor_type, result="success").inc()
        BMDC_OPERATIONS.labels(operation="verify", status="success").inc()

        return VerifyResponse(found=True, source_url=profile_url, data=data)

    except HTTPException:
        raise
    except Exception as e:
        BMDC_OPERATIONS.labels(operation="verify", status="error").inc()
        raise
