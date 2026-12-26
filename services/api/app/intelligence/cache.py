import hashlib
import time
from threading import Lock
from app.intelligence.base import ProviderResult


class IntelligenceCache:
    """Privacy-aware in-memory TTL cache keyed by SHA-256 of normalized URL."""

    def __init__(self, ttl_seconds: int = 300) -> None:
        self._ttl = ttl_seconds
        self._store: dict[str, tuple[float, list[ProviderResult]]] = {}
        self._lock = Lock()

    @staticmethod
    def _key(url: str) -> str:
        return hashlib.sha256(url.encode("utf-8")).hexdigest()

    def get(self, url: str) -> list[ProviderResult] | None:
        k = self._key(url)
        now = time.monotonic()
        with self._lock:
            entry = self._store.get(k)
            if not entry:
                return None
            exp, val = entry
            if exp <= now:
                del self._store[k]
                return None
            return val

    def set(self, url: str, results: list[ProviderResult]) -> None:
        k = self._key(url)
        with self._lock:
            self._store[k] = (time.monotonic() + self._ttl, results)
