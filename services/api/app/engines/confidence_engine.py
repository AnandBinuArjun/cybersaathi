from app.schemas.analysis import ConfidenceLevel, Indicator


def assess_confidence(
    indicators: list[Indicator],
    counter_evidence: list[str],
    input_length: int,
    has_external_intel: bool = False,
) -> ConfidenceLevel:
    """Assess evidence confidence independently from risk severity."""
    if input_length < 10 and not indicators:
        return ConfidenceLevel.LOW
    if has_external_intel and len(indicators) >= 2:
        return ConfidenceLevel.HIGH
    if len(indicators) >= 2 and not counter_evidence:
        return ConfidenceLevel.MODERATE
    if len(indicators) == 1 and input_length >= 25:
        return ConfidenceLevel.MODERATE if not counter_evidence else ConfidenceLevel.LOW
    return ConfidenceLevel.LOW
