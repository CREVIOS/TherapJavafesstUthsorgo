import logging
import os
import time
import uuid
from typing import Callable

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from prometheus_client import Counter, Histogram, Gauge, generate_latest, CONTENT_TYPE_LATEST
from fastapi.responses import Response

from ai_clients import AIClients
from config import settings
from models import QueryType
from routes.core import build_core_router
from routes.multimodal import build_multimodal_router
from routes.flashcards import build_flashcards_router
from routes.local_meds import build_local_meds_router
from routes.deep_research import build_deep_research_router
from routes.test_analysis import build_test_analysis_router
from workflow.medical_workflow import MedicalWorkflow
from tools.local_db import LocalCatalog

# Prometheus metrics
REQUEST_COUNT = Counter('http_requests_total', 'Total HTTP requests', ['method', 'endpoint', 'status_code'])
REQUEST_DURATION = Histogram('http_request_duration_seconds', 'HTTP request duration', ['method', 'endpoint'])
REQUEST_SIZE = Histogram('http_request_size_bytes', 'HTTP request size in bytes', ['method', 'endpoint'])
RESPONSE_SIZE = Histogram('http_response_size_bytes', 'HTTP response size in bytes', ['method', 'endpoint'])
ACTIVE_REQUESTS = Gauge('http_requests_active', 'Active HTTP requests')
AI_PROCESSING_TIME = Histogram('ai_processing_duration_seconds', 'AI processing time', ['operation_type'])
AI_OPERATION_COUNT = Counter('ai_operations_total', 'Total AI operations', ['operation_type', 'status'])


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
    app.include_router(build_test_analysis_router(ai.gemini))

    # Health check endpoint
    @app.get("/health")
    async def health_check():
        return {"status": "healthy", "service": "ai", "timestamp": time.time()}

    # Metrics endpoint
    @app.get("/metrics")
    async def metrics():
        return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)

    # Observability middleware
    logger = logging.getLogger(__name__)

    @app.middleware("http")
    async def logging_middleware(request: Request, call_next: Callable):
        request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
        start = time.time()

        # Skip metrics for metrics endpoint to avoid recursion
        if request.url.path == "/metrics":
            return await call_next(request)

        ACTIVE_REQUESTS.inc()

        # Get request size
        request_size = 0
        if hasattr(request, "body"):
            try:
                body = await request.body()
                request_size = len(body) if body else 0
            except Exception:
                pass

        try:
            response = await call_next(request)
            duration = time.time() - start
            duration_ms = int(duration * 1000)

            # Get response size
            response_size = 0
            if hasattr(response, "body") and response.body:
                response_size = len(response.body)
            elif response.headers.get("content-length"):
                try:
                    response_size = int(response.headers["content-length"])
                except (ValueError, TypeError):
                    pass

            # Update metrics
            REQUEST_COUNT.labels(
                method=request.method,
                endpoint=request.url.path,
                status_code=response.status_code
            ).inc()

            REQUEST_DURATION.labels(
                method=request.method,
                endpoint=request.url.path
            ).observe(duration)

            if request_size > 0:
                REQUEST_SIZE.labels(
                    method=request.method,
                    endpoint=request.url.path
                ).observe(request_size)

            if response_size > 0:
                RESPONSE_SIZE.labels(
                    method=request.method,
                    endpoint=request.url.path
                ).observe(response_size)

            try:
                logger.info(
                    "req_id=%s method=%s path=%s status=%s duration_ms=%s size=%s",
                    request_id, request.method, request.url.path, response.status_code, duration_ms, response_size or "-"
                )
            except Exception:
                pass
            response.headers["X-Request-ID"] = request_id
            return response
        except Exception as e:
            duration_ms = int((time.time() - start) * 1000)

            # Update error metrics
            REQUEST_COUNT.labels(
                method=request.method,
                endpoint=request.url.path,
                status_code="500"
            ).inc()

            try:
                logger.exception("req_id=%s error after %sms: %s", request_id, duration_ms, e)
            except Exception:
                pass
            raise
        finally:
            ACTIVE_REQUESTS.dec()

    return app


