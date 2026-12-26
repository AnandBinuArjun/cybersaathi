from dataclasses import dataclass


@dataclass
class EvaluationMetrics:
    total: int
    true_positives: int
    false_positives: int
    true_negatives: int
    false_negatives: int
    abstentions: int
    precision: float
    recall: float
    f1: float
    false_positive_rate: float
    false_negative_rate: float
    abstention_rate: float


def compute_metrics(
    y_true_scam: list[bool],
    y_pred_scam: list[bool | None],
) -> EvaluationMetrics:
    """Compute precision, recall, F1, FPR, FNR, and abstention rate."""
    tp = fp = tn = fn = abst = 0
    for truth, pred in zip(y_true_scam, y_pred_scam):
        if pred is None:
            abst += 1
            continue
        if truth and pred:
            tp += 1
        elif not truth and pred:
            fp += 1
        elif not truth and not pred:
            tn += 1
        else:
            fn += 1

    precision = tp / (tp + fp) if (tp + fp) else 0.0
    recall = tp / (tp + fn) if (tp + fn) else 0.0
    f1 = (2 * precision * recall / (precision + recall)) if (precision + recall) else 0.0
    fpr = fp / (fp + tn) if (fp + tn) else 0.0
    fnr = fn / (fn + tp) if (fn + tp) else 0.0
    total = len(y_true_scam)
    abst_rate = abst / total if total else 0.0

    return EvaluationMetrics(
        total=total,
        true_positives=tp,
        false_positives=fp,
        true_negatives=tn,
        false_negatives=fn,
        abstentions=abst,
        precision=round(precision, 4),
        recall=round(recall, 4),
        f1=round(f1, 4),
        false_positive_rate=round(fpr, 4),
        false_negative_rate=round(fnr, 4),
        abstention_rate=round(abst_rate, 4),
    )
