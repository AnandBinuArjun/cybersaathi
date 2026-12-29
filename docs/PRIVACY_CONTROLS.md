# Manage privacy and stored copies

[CyberSaathi](../README.md) / [Documentation](README.md) / Use the product

Choose the control that matches what you want to remove. Data can exist in several places after an export or transfer.

| Goal | Control | What remains |
| --- | --- | --- |
| End a check | Clear the input or delete the result | Previously saved or shared copies |
| Hide saved entries | Lock the vault | Encrypted records on the device |
| Remove local history | Use Delete All in the unlocked web vault | Exported files and separate cloud transfers |
| Remove one transfer | Delete the cloud copy | Imported copies and a server deletion marker |
| Remove online app records | Open Privacy, review the scope and confirm | Sign-in identity, local data, audit records and backups |
| Remove a Malayalam OCR model | Confirm removal in the Android privacy dashboard | Vault entries and unrelated files |

## Before sharing a screenshot

Open **Privacy Check**, review suggested masks and cover missed names, codes or account numbers. Inspect the exported image independently before sharing. A masked copy does not change the source file.

![Saathi Privacy Check showing text and screenshot review options](screenshots/web-privacy-check.png)

## Account requests

The current [request helper](../apps/web/src/lib/exchangeApi.ts) requires sign-in and the cloud sync permission for online export and deletion. Private mode blocks these requests. Review [processing modes](PRIVACY_ARCHITECTURE.md) before changing preferences. Exports can contain private account data alongside ciphertext.

## Android reminders and lessons

Reset lesson progress from the exercises. Disable reminders in Personal safety tools. Optional WorkManager reminders use device time, defer during quiet hours from 20:00 to 08:00 and can be snoozed for a day. Notification denial prevents delivery. Clearing temporary exports does not remove the vault.

[Recovery instructions](VAULT_RECOVERY.md) · [Retention boundaries](DATA_FLOW_INVENTORY.md)
