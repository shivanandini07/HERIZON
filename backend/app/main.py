import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api.routes.projects import router as projects_router
from .config import settings
from .database.session import init_db

logger = logging.getLogger("briefready")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    try:
        init_db()
    except Exception as exc:
        # Keep the process alive so /api/health/db can report the failure instead of crashing on boot.
        logger.error("Database initialisation failed: %s", type(exc).__name__)
    yield


app = FastAPI(
    title="BriefReady API",
    description="AI-powered requirements clarification and structured project briefing platform.",
    version="2.0.0",
    lifespan=lifespan,
)

# Exact origins only. Preview deployments are allowed explicitly via FRONTEND_ORIGIN, not by wildcard.
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.frontend_origins or ["http://localhost:5173"],
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.get("/")
def root():
    return {"service": "BriefReady API", "docs": "/docs", "health": "/api/health"}


app.include_router(projects_router)
