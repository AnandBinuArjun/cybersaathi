# Comparing detection across clients

[CyberSaathi](../README.md) / [Documentation](README.md) / Understand the system

Use this guide when changing a rule. The [feature matrix](FEATURE_PARITY.md) covers platform availability. Different engines can make different decisions even when their screens look similar.

| Target | Implementation | Regression evidence |
| --- | --- | --- |
| Browser | [TypeScript](../apps/web/src/lib/localEngine/riskEngine.ts) | [Local engine tests](../apps/web/src/__tests__/localEngine-parity.test.ts) |
| Android | [Kotlin](../apps/android/app/src/main/java/com/cybersaathi/app/domain/detection/RiskEngine.kt) | [Parity suite](../apps/android/app/src/test/java/com/cybersaathi/app/RiskEngineParityTest.kt) |
| API | [Python](../services/api/app/engines/risk_engine.py) | [Regression and privacy tests](../services/api/tests/test_regression_and_privacy.py) |
| Extension | [Popup inspection rules](../apps/extension/inspect.mjs) | [Extension checks](../apps/extension/test.mjs) |

## Compare one example

1. Choose a fictional input, its language, region and a legitimate comparison case. Start with the [regression corpus](../services/api/evaluation/datasets/regression_corpus.json).
2. Run each supported client with the same input. Compare risk level, confidence, evidence, redaction and recommendations separately.
3. Record expected differences. The extension reports local phrase matches and address flags, so a full assessment label may be unavailable.
4. Add failing cases to regression tests before changing a rule. Keep independent evaluation data separate.

Exercise protective advice, informational notifications, direct credential requests, recruitment fees, brand lookalikes and payment QR payloads. Include English, Malayalam, Manglish and mixed-language text.

[Evaluation methodology](DETECTION_EVALUATION.md) · [Run the tests](TESTING.md)
