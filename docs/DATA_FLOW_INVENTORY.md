# Data flow inventory

[CyberSaathi](../README.md) / [Documentation](README.md) / Review privacy and security

Use the action a person chooses to determine what can leave the device. The table distinguishes the standard client experience from calling an API directly.

| Action | Destination | Retention and user control |
| --- | --- | --- |
| Check text locally | Browser or Android memory | Clear the result. Saving is a separate action. |
| Request an API analysis | FastAPI process | Temporary result, default 30 minutes. Use the separate assessment token to remove it. |
| Install OCR resources | Model host receives a download request | Android users can remove the optional Malayalam model. Review generated text before sharing. |
| Save a web assessment | Encrypted IndexedDB records | Delete entries or clear history. A restore can preserve one previous snapshot. |
| Save an Android assessment | Keystore-backed local vault and SQLite | Local deletion is independent of web records. |
| Send a family message | Delivery channels chosen by sender | The recipient may keep a copy. The client checks a 24-hour deadline. |
| Transfer a web record | Account-linked encrypted object on the API | Removing the object clears ciphertext and retains a deletion marker. Other copies survive. |
| Contribute to community counts | API receives a category and authenticated request | A monthly pseudonymous tag limits repeated contributions. |
| Export online records | JSON file on the device | Protect and delete the downloaded file separately. |
| Remove online app data | Account-scoped database transaction | Sign-in identity, audit and privacy records, external backups and local copies have separate lifecycles. |

## Optional services

The processing policy limits cloud AI and reputation requests. The selected service can read the input sent to it. Avoid submitting sensitive text or private links. Operators must review infrastructure logs, provider retention and backups separately.

[Classification](DATA_CLASSIFICATION.md) · [Metadata fields](METADATA_EXPOSURE.md) · [Transfer protocol](EXCHANGE.md)
