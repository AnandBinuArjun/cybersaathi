from contextlib import asynccontextmanager
import uuid
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1.community import router as community_router
from app.api.v1.advisories import router as advisories_router
from app.api.v1.assistant_routes import assistant_router
from app.api.v1.routes import router as v1_router
from app.api.v1.user_routes import user_router
from app.api.v1.zk_routes import zk_router
from app.core.config import get_settings
from app.db import models, zk_models  # noqa: F401
from app.db.session import Base, engine

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    # Only auto-create tables in local development; production uses Alembic migrations
    if settings.app_env == "development":
        Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.engine_version,
    description="Consumer cybersecurity and digital safety REST API.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "X-Device-ID", "X-Assessment-Token", "X-Request-ID"],
)


@app.middleware("http")
async def security_and_request_id_middleware(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID") or str(uuid.uuid4())
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    if request.url.path.startswith(("/api/v1/analyses", "/api/v1/sync", "/api/v1/vault", "/api/v1/keys", "/api/v1/devices")):
        response.headers["Cache-Control"] = "no-store, no-cache, must-revalidate"
        response.headers["Pragma"] = "no-cache"
    return response


app.include_router(v1_router)
app.include_router(user_router)
app.include_router(assistant_router)
app.include_router(zk_router)

app.include_router(advisories_router)

app.include_router(community_router)
