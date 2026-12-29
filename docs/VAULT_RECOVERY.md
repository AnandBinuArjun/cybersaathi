# Back up and recover a web vault

[CyberSaathi](../README.md) / [Documentation](README.md) / Use the product

A backup contains encrypted records and wrapped keys. Keep a copy of the recovery secret separate from the file. A sign-in password does not open this backup.

![Saved Assessments page with Import Backup and Recover previous vault](screenshots/web-history.png)

## Back up before an upgrade

1. Unlock the web vault and open **Saved Assessments** at `/history`.
2. Choose **Export Backup** and store the JSON file securely.
3. Verify a disposable copy in a separate browser profile before relying on it. Check the record count and a known synthetic entry.
4. Close older tabs before upgrading. Clearing site storage can remove both the active vault and the rollback copy.

## Restore from a file

Choose **Import Backup**, select the file and choose passphrase or recovery key. Verify the credentials and check the number of records. Confirm only if you intend to replace the current vault. Unlock it again after completion.

```mermaid
flowchart TD
    A["Select encrypted JSON"] --> B{"Format, size and credentials valid?"}
    B -->|No| X["Keep current vault"]
    B -->|Yes| C["Decrypt entries in memory and preview count"]
    C --> D{"Confirmed and revision unchanged?"}
    D -->|No| X
    D -->|Yes| E["Commit records, metadata and rollback together"]
    E -->|Aborted| X
    E -->|Completed| F["Lock and reopen restored vault"]
```

## If something goes wrong

| Situation | Next action |
| --- | --- |
| File exceeds 10 MiB or fails validation | Keep the original file intact. Select a supported backup. The import limit applies to the complete JSON file. |
| The vault changed during review | Verify the file again and review the replacement before confirming. |
| You restored the wrong file | Choose **Recover previous vault**, supply its own credentials and confirm. One previous snapshot is available when a prior vault existed. |
| You deleted all local entries | The clear-all operation also clears rollback storage. Use an external backup. |
| Both credentials are lost | Keep any existing unlocked session available for export. An encrypted file alone cannot restore access. |

## Maintainer notes

IndexedDB v3 imports legacy metadata during upgrade. The [storage transaction](../apps/web/src/lib/storage/encryptedVaultDb.ts) updates records and state together. The [restore manager](../apps/web/src/lib/vault/restoreManager.ts) verifies the preview before writing. The [Chromium tests](../apps/web/e2e/atomic-restore.spec.ts) exercise abort, reload, recovery and concurrent changes.

See [Android vault migration](VAULT_MIGRATION_VERIFICATION.md) for the independent Android storage format.
