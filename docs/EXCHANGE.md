# Share a message or transfer a vault record

[CyberSaathi](../README.md) / [Documentation](README.md) / Use the product

| Goal | Method | What the recipient needs |
| --- | --- | --- |
| Ask a person for advice | Family message | The packet and a separately delivered key |
| Copy a saved entry to another browser | Manual web transfer | The same account, a destination vault and the transfer key |
| Restore the entire browser vault | [Encrypted backup](VAULT_RECOVERY.md) | The JSON file and a valid vault credential |

```mermaid
sequenceDiagram
    actor Sender
    participant App
    actor Recipient
    Sender->>App: Approve the exact text
    App-->>Sender: Encrypted packet and separate key
    Sender->>Recipient: Deliver packet
    Sender->>Recipient: Use a separate confidential route for the key
    Recipient->>Recipient: Decrypt locally and review
```

## Ask a trusted person

Agree with the recipient first. Enter up to 3,000 characters or choose a saved summary while the vault is open. Check the exact draft. Masking is best effort. Confirm and encrypt. Give the encrypted message to the recipient. Show the key separately and transfer it over an independently verified confidential route. A recipient can create a fresh message to reply.

Web Crypto and Android platform AES-GCM handle authenticated encryption. Each message has a fresh generated 256-bit key. The recipient enters the message and key locally. Compatible clients check the embedded deadline using the device clock. Expiry is an application rule. It cannot destroy copies, authenticate a sender, prevent replay or revoke a disclosed key. Clipboard managers, screenshots and compromised endpoints can expose data. No background monitoring or contact harvesting is included. Use synthetic content for the interoperability tests.

## Encrypted vault transfers

Sign in on both browsers and allow cloud sync in privacy settings. Unlock the source vault. Select a record, review its summary and notes, and upload explicitly. The encrypted payload includes the assessment and notes. The access token and resource links are excluded. Preserve the generated key separately before closing the panel. Match the displayed identifier on the second browser, unlock its vault, load the list, enter the key and inspect the result. Saving creates a new local ID so an existing record is never overwritten. Repeated imports create separate copies.

The API stores encrypted content plus account, identifier, time, size and version metadata. It cannot recover a lost transfer key. Cloud deletion clears the ciphertext and keeps a tombstone. Copies on other devices remain. This flow does not offer background reconciliation, automatic conflict resolution or native Android account sync. Test with two staging accounts before production. The default private mode blocks cloud transfers.

## Implementation references

[Family packet](../apps/web/src/lib/crypto/exchange.ts) · [Transfer client](../apps/web/src/lib/exchangeApi.ts) · [Server routes](../services/api/app/api/v1/zk_routes.py) · [Browser test](../apps/web/e2e/family.spec.ts)
