# Web and Android capabilities

[CyberSaathi](../README.md) / [Documentation](README.md) / Use the product

Use this matrix to choose a client. The [extension](../apps/extension/README.md) offers a smaller set of address and phrase checks.

| Capability | Android | Web |
| --- | --- | --- |
| Local vault | Android Keystore and SQLite v4 | Web Crypto and IndexedDB v3 |
| Record recovery | Device-specific storage and migration | Encrypted JSON import and one previous vault |
| Offline operation | Local tools with installed resources | Message and link fallback after installation |
| Conversation review | Local text or up to five screenshots | Local text |
| Encrypted family exchange | Text or selected summary | Text or selected summary |
| Signed-in vault sync | Unavailable | Selected record, manual upload and import |
| Community category votes | Unavailable | Signed-in contribution, public grouped counts |
| Hindi, Kannada, Tamil, Telugu | Quick check and guidance | Quick check and guidance |
| Feedback | Existing beta form | Voluntary local questionnaire |
| UPI preview and checklist | Local | Local |
| Learning | Five lessons, local progress | Five lessons, session only |
| Public alerts | Bundled with selectable sources | Bundled with source links |
| OS share review | Text and single image | Manual input |
| Optional reminders | WorkManager | Unavailable |
| Model management | Malayalam model removal | Separate browser storage |

The bundled cards do not depend on the advisory API. After a successful online installation, the web service worker offers a standalone English and Malayalam message and link checker offline. Chromium CI tests offline reload. Physical-device validation remains pending.

[Detection comparison](CROSS_PLATFORM_PARITY.md) · [Screenshots](SCREENSHOTS.md) · [Known limitations](../KNOWN_ISSUES.md)
