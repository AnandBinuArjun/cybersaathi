"""Run python -m tests.test_public_guides from services/api to refresh web data."""
import json
from pathlib import Path

from app.services.emergency import get_emergency_categories, get_emergency_guide

OUTPUT = Path(__file__).resolve().parents[3] / "apps/web/src/lib/guides.json"


def build_guides():
    # Store each distinct checklist once. Keep region and category mappings explicit.
    sections, contacts, languages = [], {}, {}
    for language in ("en", "ml"):
        categories = get_emergency_categories(language)
        languages[language] = categories
        for category in categories:
            indices = category["checklists"] = {}
            for region in ("IN", "GB", "AE"):
                guide = get_emergency_guide(category["slug"], region, language)
                steps = guide["sections"]
                if steps not in sections:
                    sections.append(steps)
                indices[region] = sections.index(steps)
                category["last_verified"] = guide["last_verified"]
                assert contacts.setdefault(region, guide["official_resources"]) == guide["official_resources"]
    return dict(languages=languages, contacts=contacts, sections=sections)


def test_public_guides_current():
    assert json.loads(OUTPUT.read_text(encoding="utf8")) == build_guides()


if __name__ == "__main__":
    OUTPUT.write_text(json.dumps(build_guides(), ensure_ascii=False, indent=2) + "\n", encoding="utf8")
