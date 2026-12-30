"""Public information only. No account, analysis or storage routes."""
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.advisories import router
from app.schemas.analysis import LanguageCode, RegionCode
from app.services.emergency import get_emergency_categories, get_emergency_guide

app = FastAPI(title="CyberSaathi public guidance", docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://cybersaathi.abarjun.online", "https://cybersaathi-mauve.vercel.app"],
    allow_methods=["GET"],
)
app.include_router(router)


@app.middleware("http")
async def headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers.setdefault("Cache-Control", "no-store")
    return response


@app.get("/healthz")
def health():
    return {"status": "ok", "mode": "public-guidance"}


@app.get("/api/v1/emergency/categories")
def categories(language: LanguageCode = "en"):
    return {"categories": get_emergency_categories(language)}


@app.get("/api/v1/emergency/guides/{category}")
def guide(category: str, region: RegionCode = "IN", language: LanguageCode = "en"):
    result = get_emergency_guide(category, region, language)
    if not result:
        raise HTTPException(404, "Unknown guide")
    return result
