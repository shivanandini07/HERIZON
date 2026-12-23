from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .api.routes.projects import router as projects_router
from .config import settings
from .database.session import init_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title="BriefReady API",
    description="AI-powered requirements clarification and structured project briefing platform.",
    version="2.0.0",
    lifespan=lifespan,
)

origins = [o.strip().rstrip("/") for o in settings.frontend_origin.split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins or ["http://localhost:5173"],
    allow_origin_regex=r"https://.*\.(netlify\.app|vercel\.app)",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"service": "BriefReady API", "docs": "/docs", "health": "/api/health"}


app.include_router(projects_router)
