import os
from urllib.parse import urlsplit
from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_env: str = "development"
    app_name: str = "CyberSaathi API"
    engine_version: str = "1.0.0"
    cors_origins: str = "http://localhost:3000,http://localhost:3001"
    anonymous_rate_limit_per_minute: int = 30
    ephemeral_result_ttl_seconds: int = 1800
    max_message_length: int = 10000
    max_url_length: int = 2048
    max_qr_payload_length: int = 4096

    # Optional external intelligence providers
    google_web_risk_api_key: str = ""
    virustotal_api_key: str = ""
    urlhaus_enabled: bool = False
    rdap_enabled: bool = False

    # Database & Auth
    database_url: str = "sqlite:///./cybersaathi_dev.db"
    supabase_url: str = ""
    supabase_jwks_url: str = ""
    supabase_jwt_secret: str = ""

    # Optional AI provider
    ai_provider: str = "none"
    ollama_base_url: str = "http://localhost:11434"
    ollama_model: str = "llama3.2"

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    def validate_deployment(self) -> None:
        if self.app_env in {"development", "test"}:
            return
        if self.app_env not in {"production", "staging"}:
            raise RuntimeError("Unknown APP_ENV")

        def secure_origin(value: str) -> bool:
            url = urlsplit(value)
            return bool(url.scheme == "https" and url.hostname and "*" not in value
                        and url.username is None and not url.path and not url.query
                        and not url.fragment and url.hostname not in {"localhost", "127.0.0.1", "::1"})

        if not self.cors_origin_list or not all(map(secure_origin, self.cors_origin_list)):
            raise RuntimeError("CORS_ORIGINS must list explicit HTTPS origins")
        if not self.database_url.startswith("postgresql+psycopg://"):
            raise RuntimeError("Configure PostgreSQL with the psycopg driver")
        if not secure_origin(self.supabase_url):
            raise RuntimeError("Set SUPABASE_URL to the project HTTPS origin")
        if self.supabase_jwks_url != self.supabase_url + "/auth/v1/.well-known/jwks.json" or self.supabase_jwt_secret:
            raise RuntimeError("Use the project JWKS endpoint and asymmetric signing only")
        if len(os.environ.get("COMMUNITY_DEDUP_SECRET", "").strip()) < 32:
            raise RuntimeError("Configure COMMUNITY_DEDUP_SECRET in the server environment")

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
