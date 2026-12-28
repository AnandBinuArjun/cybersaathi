"""Read-only, editorially reviewed public guidance. No user submission path."""
import json
from functools import lru_cache
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from fastapi import APIRouter, Response

router = APIRouter()


@lru_cache(maxsize=1)
def catalogue():
    records = json.loads(Path(__file__).with_name("advisories.json").read_text(encoding="utf-8"))
    by_id = {}
    for item in records:
        url = urlsplit(item["url"])
        if url.scheme != "https" or url.netloc not in {"www.npci.org.in", "www.gov.uk"}:
            raise ValueError("Advisory source needs review")
        if set(item["translations"]) != {"en", "ml"}:
            raise ValueError("Missing translation")
        previous = by_id.get(item["id"])
        if previous is None or previous["reviewed"] < item["reviewed"]:
            by_id[item["id"]] = item
    return tuple(by_id.values())


@router.get("/api/v1/advisories")
def advisories(response: Response, language: Literal["en", "ml"] = "en",
               country: Literal["IN", "GB"] | None = None):
    response.headers["Cache-Control"] = "public, max-age=3600, must-revalidate"
    return {
        "language": language,
        "items": [
            {**{k: v for k, v in item.items() if k != "translations"},
             **item["translations"][language]}
            for item in catalogue()
            if not country or country == item["country"]
        ],
    }
