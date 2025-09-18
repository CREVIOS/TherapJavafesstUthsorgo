import logging
import os
import time
import uuid
from typing import Callable

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from ai_clients import AIClients
from config import settings
from models import QueryType
from routes.core import build_core_router
from routes.multimodal import build_multimodal_router
from routes.flashcards import build_flashcards_router
from routes.local_meds import build_local_meds_router
from routes.deep_research import build_deep_research_router
from workflow.medical_workflow import MedicalWorkflow
from tools.local_db import LocalCatalog


def create_app() -> FastAPI:
    # Ensure env vars are available for libraries that read from os.environ
    if settings.openai_api_key and not os.getenv("OPENAI_API_KEY"):
        os.environ["OPENAI_API_KEY"] = settings.openai_api_key
    if settings.anthropic_api_key and not os.getenv("ANTHROPIC_API_KEY"):
        os.environ["ANTHROPIC_API_KEY"] = settings.anthropic_api_key
    if settings.google_api_key and not os.getenv("GOOGLE_API_KEY"):
        os.environ["GOOGLE_API_KEY"] = settings.google_api_key
    if settings.tavily_api_key and not os.getenv("TAVILY_API_KEY"):
        os.environ["TAVILY_API_KEY"] = settings.tavily_api_key

    ai = AIClients(
        openai_api_key=settings.openai_api_key,
        anthropic_api_key=settings.anthropic_api_key,
        google_api_key=settings.google_api_key,
    )

    workflow = MedicalWorkflow(ai.llm)
    # Local catalog DB (optional)
    local_db = LocalCatalog(settings.medicine_csv_path, settings.generic_csv_path)

    app = FastAPI(
        title="Medical AI Microservice",
        description="LangGraph-powered medical assistant for drug identification and information",
        version="1.0.0",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Routers
    app.include_router(build_core_router(workflow, ai.llm))
    app.include_router(build_multimodal_router(ai.gemini))
    app.include_router(build_flashcards_router(ai.llm))
    app.include_router(build_local_meds_router(local_db))
    app.include_router(build_deep_research_router())

    # Observability middleware
    logger = logging.getLogger(__name__)

    @app.middleware("http")
    async def logging_middleware(request: Request, call_next: Callable):
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        start = time.time()
        try:
            response = await call_next(request)
            duration_ms = int((time.time() - start) * 1000)
            size = response.headers.get("content-length") or "-"
            try:
                logger.info(
                    "req_id=%s method=%s path=%s status=%s duration_ms=%s size=%s",
                    request_id, request.method, request.url.path, response.status_code, duration_ms, size
                )
            except Exception:
                pass
            response.headers["X-Request-ID"] = request_id
            return response
        except Exception as e:
            duration_ms = int((time.time() - start) * 1000)
            try:
                logger.exception("req_id=%s error after %sms: %s", request_id, duration_ms, e)
            except Exception:
                pass
            raise

    return app


