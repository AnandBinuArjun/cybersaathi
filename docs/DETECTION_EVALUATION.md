# What the detection tests measure

[CyberSaathi](../README.md) / [Documentation](README.md) / Understand the system

The browser's second set of 48 fictional messages produced **two missed warnings and one false alarm**. This is useful regression evidence. Both sets have informed rule tuning and cannot estimate accuracy for the public.

## Web results at [3252dd0](https://github.com/AnandBinuArjun/cybersaathi/commit/3252dd0c2d30524aab19d23965eef16a690f98dc)

Each [fixture set](../apps/web/src/lib/localEngine/evaluation.test.ts) contains 24 intended positives and 24 legitimate controls. Suspicious, High and Critical count as flagged. Caution falls below this threshold.

| Set | Correctly flagged | Missed | False alarms | Correctly unflagged |
| --- | ---: | ---: | ---: | ---: |
| First challenge | 24 | 0 | 0 | 24 |
| Follow-up | 22 | 2 | 1 | 23 |

Run `npm --prefix apps/web test` after installing dependencies. Inspect the diagnostic and follow-up output. Frontend CI also writes `challenge-report.json` and `followup-report.json`. The [consumer protocol](CONSUMER_TESTS.md) records prior baselines.

## Python diagnostic

The [stored Python report](../services/api/evaluation/reports/latest_synthetic_eval.json) covers 520 synthetic template variations. Its recorded precision, recall and F1 are 1.0 with zero false-positive, false-negative and abstention rates and 0.258 ms average latency. These measurements describe one generated dataset and environment. They do not apply to the Android or browser engines.

## Before a field claim

Use consented, independently labelled samples. Separate campaigns and sources before tuning. Keep a held-out set untouched until evaluation. Report sample size, false alarms, missed warnings, insufficient evidence and label disagreements by language. Include legitimate alerts, quoted scams and protective advice.

[Compare clients](CROSS_PLATFORM_PARITY.md) · [Understand the result](RISK_ENGINE.md)
