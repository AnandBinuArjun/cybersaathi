# Consumer evaluation protocol

[CyberSaathi](../README.md) / [Documentation](README.md) / Test and release

## First-use tasks

Use consenting testers and fictional messages. Include first-time and older smartphone users. Test the languages participants actually speak. Do not ask for credentials or real scam evidence.

1. Find the payment check without prompting. Explain whether entering a PIN would be appropriate to receive money.
2. Review a fictional conversation and one legitimate warning. Ask the participant which text caused the warning and what they would do next.
3. Close the review and check input clearing. Test a family exchange using separate routes for the encrypted message and key.
4. On the web, open Help test CyberSaathi. Inspect the JSON before downloading. It includes only the questionnaire version and fixed answer choices. Sharing it with the study organiser is optional. Record aggregate task completion and confusion points. No participant study has been conducted by CI.

## Device checks

Use an Android 8 device, a current Android device and a low-memory phone. Test notification denial, quiet hours, screen rotation, background locking, first launch offline, screen reader output, 200% fonts and optional Malayalam OCR installation. Select five synthetic screenshots and verify order and corrections before analysis. Check cancellation, corrupt input and missing models. Verify vault migration on disposable copies for each prior schema with and without a successful unlock. The emulator exercises synthetic SQLite rows, not real users' Keystore histories.

## Diagnostic results

The frontend workflow creates challenge-report.json from 24 synthetic pairs across six categories and four language styles. It counts suspicious, high and critical assessments as flagged. Caution is below threshold. The original web baseline detected 15 of 24 positive examples with zero flags on 24 controls. These examples informed improvements and are now regression data. Do not use any resulting score as population accuracy.

Obtain independently labelled, consented cases before claiming field performance. Separate by campaign and source before tuning. Report errors and insufficient-information outcomes per language, including ambiguity and false positives. Do not multiply samples through repeated suffixes.

## Follow-up set

A second set of 24 synthetic pairs was first run against 92600a8. It flagged 13 of 24 intended positives and 6 of 24 controls. The sample included English, Malayalam and Manglish rental, delivery, impersonation, job, credential, investment, payment and remote access scenarios. The misses informed further rule changes. The followup-report.json regression output is for development only. Both sets are author-labelled and neither represents a field trial.

## Record outcomes without collecting messages

| Task | Measure | Evidence |
| --- | --- | --- |
| Find the payment checklist | Completed independently, prompted or blocked | Aggregate counts |
| Interpret a warning | Can explain the signal and its limits | Summarised confusion points |
| Clear a review | Can find the action and confirm the text is gone | Completion count |
| Exchange a sample | Understands why the key travels separately | Observed outcome without keys or packets |

Report participant counts per language. Keep results separate from [detection tests](DETECTION_EVALUATION.md) and [hardware qualification](ANDROID_DEVICE_TEST_PLAN.md).
