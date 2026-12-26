from dataclasses import dataclass, field
from datetime import datetime, timezone
from enum import Enum


class ProviderState(str, Enum):
    AVAILABLE = "AVAILABLE"
    NOT_CONFIGURED = "NOT_CONFIGURED"
    NO_MATCH = "NO_MATCH"
    MATCH = "MATCH"
    RATE_LIMITED = "RATE_LIMITED"
    TIMEOUT = "TIMEOUT"
    ERROR = "ERROR"
    SKIPPED_FOR_PRIVACY = "SKIPPED_FOR_PRIVACY"


@dataclass
class ProviderResult:
    provider: str
    state: ProviderState
    detail: str
    threat_type: str | None = None
    checked_at: datetime = field(default_factory=lambda: datetime.now(timezone.utc))
