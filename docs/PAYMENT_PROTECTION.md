# Before you pay

[CyberSaathi](../README.md) / [Documentation](README.md) / Use the product

Open **Before you pay** and review the request before making a decision. The checklist works without a payment link. CyberSaathi does not connect to a bank or initiate a transfer.

![The payment review input and checklist](screenshots/web-before-you-pay.png)

## Try a fictional request

```text
upi://pay?pa=test@demo&pn=Example+Shop&am=12.40&cu=INR
```

| Field | Meaning in this preview |
| --- | --- |
| `pa` | Required payee identifier, here `test@demo` |
| `pn` | Supplied payee name, here Example Shop |
| `am` and `cu` | Supplied amount and currency, here 12.40 INR |
| `tn` | Optional note, absent here |

The [preview parser](../apps/web/src/components/home/safetySignals.ts) leaves missing fields blank. Duplicated recognised keys, invalid amounts, malformed encodings and certain formatting controls cause rejection. For a negative test, append `&pa=other@demo` to the example and confirm that no valid preview appears.

The displayed name comes from the request. Verify the destination and amount independently. A valid format cannot establish ownership.

[Conversation review](CONVERSATION_ANALYSIS.md) · [Emergency guide selection](screenshots/web-emergency.png)
