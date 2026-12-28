# Before you pay

The payment preview reads a upi://pay URI locally. It displays the sender's name, identifier, amount, currency and note when supplied. Only the identifier is required. Missing fields have no inferred values. Duplicated recognised keys, malformed encodings, suspicious formatting controls and invalid amounts cause the preview to fail.

No ownership verification, link launch, bank connection or transaction occurs. Confirm the amount and payee through an independently chosen channel. The checklist can also be used without a link.

Test a synthetic link such as upi://pay?pa=test@demo&pn=Example+Shop&am=12.40&cu=INR and repeat with a second pa field.
