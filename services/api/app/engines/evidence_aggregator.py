from dataclasses import dataclass


@dataclass
class EvidenceFinding:
    rule_id: str
    evidence_group: str
    category: str
    severity: str  # "low" | "medium" | "high" | "critical"
    weight: int
    en: str
    ml: str


def deduplicate_evidence(findings: list[EvidenceFinding]) -> list[EvidenceFinding]:
    """Keep the highest-severity finding per evidence_group to prevent score inflation."""
    severity_rank = {"low": 1, "medium": 2, "high": 3, "critical": 4}
    by_group: dict[str, EvidenceFinding] = {}
    for f in findings:
        existing = by_group.get(f.evidence_group)
        if not existing:
            by_group[f.evidence_group] = f
        else:
            if (severity_rank[f.severity], f.weight) > (severity_rank[existing.severity], existing.weight):
                by_group[f.evidence_group] = f
    return list(by_group.values())
