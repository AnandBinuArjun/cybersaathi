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

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
