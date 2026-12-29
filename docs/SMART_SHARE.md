# Share into Android for review

[CyberSaathi](../README.md) / [Documentation](README.md) / Use the product

Select a single message, URL or image in its source app. Choose **Share → CyberSaathi**. Review the text before checking it. This is a user-initiated operation with no continuous inbox monitoring.

```mermaid
flowchart TD
    A["Android Sharesheet"] --> B{"Input type"}
    B -->|Plain text| C["Review message or URL"]
    B -->|Image| D["Validate image and review OCR text"]
    C --> E{"User decision"}
    D --> E
    E -->|Cancel| F["Clear pending share"]
    E -->|Proceed| G["Run selected local check"]
```

Editing changes which message and URL actions are available. Cancel, Back or leaving review clears the pending share. A new share starts a new review. Process recreation can discard unsaved input.

## Device checks

Exercise cold and warm starts, empty input, 10,000 and 10,001 characters, rotation and a second share during review. Test a revoked image URI and unsupported MIME type. The image validator checks the declared length when available and inspects decoded bounds. Unknown stream lengths have no guaranteed byte ceiling.

[Review screen](../apps/android/app/src/main/java/com/cybersaathi/app/features/sharesheet/ShareReviewScreen.kt) · [Device test plan](ANDROID_DEVICE_TEST_PLAN.md)
