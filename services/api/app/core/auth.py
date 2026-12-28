from functools import lru_cache
import jwt
from jwt import PyJWKClient
from fastapi import Header, HTTPException, status

from app.core.config import get_settings


@lru_cache
def _get_jwk_client(jwks_url: str) -> PyJWKClient:
    return PyJWKClient(jwks_url)


def get_authenticated_user_id(authorization: str | None = Header(default=None)) -> str:
    """Verify Supabase JWT via JWKS or HS256 secret and extract `sub`.

    Never trusts client-supplied user IDs and never simulates auth when unconfigured.
    """
    settings = get_settings()
    if not settings.supabase_jwt_secret and not settings.supabase_jwks_url:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Authentication provider is not configured in this environment.",
        )

    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing or invalid Authorization header.",
        )

    token = authorization.split(" ", 1)[1].strip()
    payload = None

    # Prefer JWKS (ES256/RS256) if configured, then fall back to HS256 JWT secret
    try:
        header = jwt.get_unverified_header(token)
        alg = header.get("alg", "HS256")
        if alg != "HS256" and settings.supabase_jwks_url:
            signing_key = _get_jwk_client(settings.supabase_jwks_url).get_signing_key_from_jwt(token)
            payload = jwt.decode(
                token,
                signing_key.key,
                algorithms=["ES256", "RS256"],
                audience="authenticated",
                issuer=settings.supabase_url.rstrip("/") + "/auth/v1" if settings.supabase_url else None,
                options={"require": ["exp", "sub", "aud"]},
            )
        elif settings.supabase_jwt_secret:
            payload = jwt.decode(
                token,
                settings.supabase_jwt_secret,
                algorithms=["HS256"],
                audience="authenticated",
                issuer=settings.supabase_url.rstrip("/") + "/auth/v1" if settings.supabase_url else None,
                options={"require": ["exp", "sub", "aud"]},
            )
        elif settings.supabase_jwks_url:
            signing_key = _get_jwk_client(settings.supabase_jwks_url).get_signing_key_from_jwt(token)
            payload = jwt.decode(
                token,
                signing_key.key,
                algorithms=["ES256", "RS256"],
                audience="authenticated",
                issuer=settings.supabase_url.rstrip("/") + "/auth/v1" if settings.supabase_url else None,
                options={"require": ["exp", "sub", "aud"]},
            )
    except jwt.PyJWTError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired authentication token.",
        )

    user_id = (payload or {}).get("sub")
    if not user_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token missing subject claim.",
        )
    return str(user_id)
