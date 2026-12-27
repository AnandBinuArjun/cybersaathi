# CyberSaathi Android Permissions & Privacy Policy

## Permitted & Requested Permissions
- `android.permission.CAMERA` (runtime, requested only when user opens live QR scanner)
- `android.permission.USE_BIOMETRIC` (for optional biometric vault unlock)
- `android.permission.INTERNET` (only for optional opt-in cloud sync / reputation lookup outside Private Mode)

## Explicitly Forbidden Permissions
CyberSaathi **never** requests:
- `READ_SMS` / `RECEIVE_SMS`
- `READ_CALL_LOG`
- `QUERY_ALL_PACKAGES`
- `BIND_ACCESSIBILITY_SERVICE`
- `ACCESS_BACKGROUND_LOCATION`
- `READ_CONTACTS`

All incoming `ACTION_SEND` Sharesheet URIs are processed transiently and never retained without explicit user save.
