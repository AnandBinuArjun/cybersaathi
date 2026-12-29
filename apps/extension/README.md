# CyberSaathi for Chromium

Check the active page address on request or review a pasted message. The Manifest V3 popup runs local checks in English and Malayalam, with phrase matching for Manglish.

<img src="../../docs/screenshots/extension.png" width="355" alt="Extension popup showing urgency and credential request matches in a fictional message">

## Load an unpacked build

1. Install Node.js 22. Run `npm --prefix apps/extension test` from the repository root. This generates `apps/extension/dist` and runs the extension tests.
2. Open `chrome://extensions`, enable **Developer mode** and choose **Load unpacked**.
3. Select `apps/extension/dist`. For an Actions download, extract `CyberSaathi-MV3` and choose the directory containing `manifest.json`.
4. Pin the extension and try it on an ordinary HTTPS page where you have permission to test.

## What the popup reads

```mermaid
flowchart TD
    A["Open popup"] --> B["Inspect this tab"]
    A --> C["Paste fictional text"]
    B --> D["Worker reads active address"]
    D --> E["Display host and structural flags"]
    C --> F["Local phrase review"]
    F --> G["Clear message or close popup"]
```

The [manifest](manifest.json) declares `activeTab` without permanent host permissions. The [worker](worker.js) handles explicit inspection requests. The [popup](popup.js) does not need a reputation service. Address inspection cannot establish who owns a site.

## Verify the installation

Test a language switch, a cleared message and the toolbar permission on an ordinary tab. The [browser test](../web/e2e/extension.spec.ts) exercises popup text processing. Toolbar grants still need a manual check. This is an unpacked test build.

[Documentation](../../docs/README.md) · [Repository](../../README.md)
