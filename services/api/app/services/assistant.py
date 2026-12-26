import json
from pathlib import Path
from typing import Literal

import httpx

from app.core.config import get_settings
from app.services.redaction import redact_sensitive_content

AssistantMode = Literal["quick_answer", "explain_simply", "step_by_step", "technical"]

_KB_PATH = Path(__file__).resolve().parent / "kb_articles.json"
_KB_ARTICLES: list[dict] = json.loads(_KB_PATH.read_text(encoding="utf-8"))


def retrieve_relevant_articles(query: str, country: str = "IN", limit: int = 2) -> list[dict]:
    """Retrieve curated, verified knowledge articles matching keywords."""
    q_lower = query.lower()
    scored: list[tuple[int, dict]] = []
    for art in _KB_ARTICLES:
        hits = sum(1 for kw in art.get("keywords", []) if kw in q_lower)
        if art.get("country") == country:
            hits += 1
        if hits > 0:
            scored.append((hits, art))
    scored.sort(key=lambda x: x[0], reverse=True)
    return [a for _, a in scored[:limit]]


def generate_assistant_reply(
    user_message: str,
    mode: AssistantMode = "explain_simply",
    language: str = "en",
    country: str = "IN",
) -> dict:
    """Generate a privacy-safe, grounded Saathi AI reply with deterministic fallback."""
    settings = get_settings()
    redacted_query, pii_detected = redact_sensitive_content(user_message)
    articles = retrieve_relevant_articles(redacted_query, country=country)

    citations = [
        {
            "id": a["id"],
            "title": a["title"],
            "organisation": a["organisation"],
            "official_url": a["official_url"],
            "verified_at": a["verified_at"],
        }
        for a in articles
    ]

    # Try Ollama if explicitly configured
    if settings.ai_provider == "ollama":
        try:
            system_prompt = (
                "You are Saathi AI, a calm consumer cybersecurity assistant. "
                "Never ask for passwords, OTPs, PINs, or card details. "
                "Never guarantee safety. Distinguish observed facts from assumptions. "
                f"Respond in {'Malayalam' if language == 'ml' else 'English'} in mode '{mode}'."
            )
            resp = httpx.post(
                f"{settings.ollama_base_url}/api/chat",
                json={
                    "model": settings.ollama_model,
                    "stream": False,
                    "messages": [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": redacted_query},
                    ],
                },
                timeout=8.0,
            )
            if resp.status_code == 200:
                content = resp.json().get("message", {}).get("content", "").strip()
                if content:
                    return {
                        "reply": content,
                        "provider": "ollama",
                        "mode": mode,
                        "pii_redacted": bool(pii_detected),
                        "citations": citations,
                    }
        except Exception:
            pass

    # Deterministic, clearly labelled rule-based fallback
    if language == "ml":
        lead = "സാത്തി AI (റൂൾ-അധിഷ്ഠിത സഹായി):"
        body = (
            articles[0]["content"]
            if articles
            else "സംശയാസ്പദമായ ലിങ്കുകളിലോ സന്ദേശങ്ങളിലോ ക്ലിക്ക് ചെയ്യുന്നതിന് മുമ്പ് ഔദ്യോഗിക ആപ്പ് വഴിയോ വെബ്സൈറ്റ് വഴിയോ ഉറപ്പുവരുത്തുക. OTP, PIN, പാസ്‌വേഡ് എന്നിവ ആരുമായും പങ്കുവെക്കരുത്."
        )
        reply = f"{lead} {body}"
    else:
        lead = "Saathi AI (Rule-based guidance — external LLM unconfigured):"
        if mode == "step_by_step":
            steps = [
                "1. Pause and do not click links or reply to unknown senders.",
                "2. Never share OTPs, PINs, passwords, or scan a QR code to 'receive' money.",
                "3. Verify independently using the official app or helpline.",
            ]
            if articles:
                steps.append(f"4. Guidance from {articles[0]['organisation']}: {articles[0]['content']}")
            reply = f"{lead}\n" + "\n".join(steps)
        else:
            core = (
                articles[0]["content"]
                if articles
                else "Verify unexpected requests through an official app or known phone number. Never share OTPs, PINs, or passwords."
            )
            reply = f"{lead} {core}"

    return {
        "reply": reply,
        "provider": "deterministic_fallback",
        "mode": mode,
        "pii_redacted": bool(pii_detected),
        "citations": citations,
    }
