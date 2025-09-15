import base64
import logging
import re
from typing import List, Optional, Dict, Any

from fastapi import APIRouter, HTTPException, UploadFile, File, Form

from models import (
    MultimodalAnalysisRequest,
    MultimodalAnalysisResponse,
    MedImageUnderstandRequest,
    MedImageUnderstandResponse,
    WebLink,
)


def build_multimodal_router(gemini_client) -> APIRouter:
    router = APIRouter(prefix="/multimodal", tags=["multimodal"])
    logger = logging.getLogger(__name__)

    def _parse_json_safely(text: Optional[str]) -> Dict[str, Any]:
        if not text:
            return {}
        s = text.strip()
        try:
            m = re.search(r"```(?:json)?\s*([\s\S]*?)```", s, re.IGNORECASE)
            if m:
                return __import__("json").loads(m.group(1).strip())
        except Exception:
            pass
        try:
            return __import__("json").loads(s)
        except Exception:
            pass
        try:
            start = s.find('{'); end = s.rfind('}')
            if start != -1 and end != -1 and end > start:
                return __import__("json").loads(s[start:end+1])
        except Exception:
            pass
        return {}

    @router.post("/analyze", response_model=MultimodalAnalysisResponse)
    async def analyze_images(
        text: str = Form(default=""),
        files: List[UploadFile] = File(default_factory=list)
    ):
        if gemini_client is None:
            raise HTTPException(status_code=500, detail="Gemini client not configured")

        if not files and not text:
            raise HTTPException(status_code=400, detail="Provide text and/or up to 5 images")
        if len(files) > 5:
            raise HTTPException(status_code=400, detail="Maximum of 5 images allowed")

        # Build Gemini input parts using base64 images
        parts: List = []
        if text:
            parts.append({"text": text})
        for f in files:
            content = await f.read()
            encoded = base64.b64encode(content).decode("utf-8")
            mime = f.content_type or "image/jpeg"
            try:
                logger.info("/multimodal/analyze file name=%s mime=%s size=%d", f.filename, mime, len(content))
            except Exception:
                pass
            parts.append({
                "inline_data": {"mime_type": mime, "data": encoded}
            })

        # System instruction to ensure structured output
        system = (
            "You are a careful clinical imaging assistant. Analyze the provided images (and optional text). "
            "Return ONLY raw JSON (no markdown, no code fences). Schema: {"
            "\"findings\": string, \"risks\": [string], \"recommendations\": [string], \"citations\": [{\"title\": string, \"url\": string}]}."
        )

        prompt = (
            "Analyze the images and context. Provide clinically cautious, concise findings. "
            "Include 2-3 credible citations (WHO, CDC, NIH, FDA, PubMed). "
            "Do NOT include any text outside JSON."
        )

        try:
            resp = gemini_client.generate_content([
                {"text": system},
                *parts,
                {"text": prompt},
            ])
            raw = resp.text or "{}"
            try:
                logger.info("Gemini analyze raw len=%d preview=%s", len(raw), raw[:300])
            except Exception:
                pass
        except Exception as e:
            logger.exception("Gemini analyze error: %s", e)
            raise HTTPException(status_code=500, detail="Gemini analyze failed")

        # Best-effort JSON parsing with safe defaults
        import json

        data = _parse_json_safely(raw)
        if not data:
            data = {"findings": (raw or "")[:500], "risks": [], "recommendations": [], "citations": []}

        links = []
        for c in data.get("citations", [])[:3]:
            try:
                links.append(WebLink(title=c.get("title"), url=c.get("url")))
            except Exception:
                continue

        return MultimodalAnalysisResponse(
            findings=data.get("findings", ""),
            risks=list(filter(None, data.get("risks", [])))[:5],
            recommendations=list(filter(None, data.get("recommendations", [])))[:5],
            citations=links,
        )

    @router.post("/medicine/understand", response_model=MedImageUnderstandResponse)
    async def understand_medicine(file: UploadFile = File(...)):
        if gemini_client is None:
            raise HTTPException(status_code=500, detail="Gemini client not configured")

        content = await file.read()
        encoded = base64.b64encode(content).decode("utf-8")
        mime = file.content_type or "image/jpeg"
        try:
            logger.info("/multimodal/medicine file name=%s mime=%s size=%d", file.filename, mime, len(content))
        except Exception:
            pass

        try:
            resp = gemini_client.generate_content([
                {"text": (
                    "You are a careful pharmacist assistant. From the image, identify the medicine name, its purpose, "
                    "active ingredients, and key safety notes. Return ONLY raw JSON (no markdown, no code fences). "
                    "Schema: {\"name\": string|null, \"identified_text\": string|null, \"purpose\": string|null, "
                    "\"active_ingredients\": [string], \"safety_notes\": [string], \"links\": [{\"title\": string, \"url\": string}]}."
                )},
                {"inline_data": {"mime_type": mime, "data": encoded}},
            ])
            raw = resp.text or "{}"
            try:
                logger.info("Gemini medicine raw len=%d preview=%s", len(raw), raw[:300])
            except Exception:
                pass
        except Exception as e:
            logger.exception("Gemini medicine error: %s", e)
            raise HTTPException(status_code=500, detail="Gemini medicine failed")

        import json
        data = _parse_json_safely(raw) or {"identified_text": (raw or "")[:500]}

        links = []
        for c in data.get("links", [])[:3]:
            try:
                links.append(WebLink(title=c.get("title"), url=c.get("url")))
            except Exception:
                continue

        return MedImageUnderstandResponse(
            name=data.get("name"),
            identified_text=data.get("identified_text"),
            purpose=data.get("purpose"),
            active_ingredients=list(filter(None, data.get("active_ingredients", [])))[:5],
            safety_notes=list(filter(None, data.get("safety_notes", [])))[:7],
            links=links,
        )

    return router


