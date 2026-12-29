# Web screen walkthrough

[CyberSaathi](../README.md) / [Documentation](README.md) / Design and accessibility

The homepage puts the checker first. The navigation gives access to language choices, privacy information and emergency guidance. On a phone, the same input workspace fits a narrow screen.

![Desktop checker with its input tabs and main action](screenshots/web-home.png)

## From input to action

```mermaid
flowchart TD
    A["Choose message, website, screenshot or QR"] --> B["Review the input"]
    B --> C["Run the check"]
    C --> D["Read risk, confidence and immediate actions"]
    D --> E["Inspect evidence and limitations"]
    E --> F["Change language, clear or save"]
    A -.->|Already acted| G["Open emergency guidance"]
```

## Review points

- [Scanner](../apps/web/src/components/scanner/ScamChecker.tsx) — keep the input type and selected region clear. Mark unavailable controls explicitly.
- [Assessment](../apps/web/src/components/assessment/AssessmentResultCard.tsx) — show an action before technical details, with visible evidence and uncertainty.
- [Privacy page](../apps/web/src/app/privacy/page.tsx) — explain the consequences of online data removal independently of local vault controls.
- [Offline page](../apps/web/offline/index.html) — present the smaller set of available checks without advertising access to live services.

[Mobile and desktop screenshots](SCREENSHOTS.md) · [Accessibility review](ACCESSIBILITY_REPORT.md)
