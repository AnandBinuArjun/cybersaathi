# CyberSaathi API Contracts (`/api/v1`)

## Base Path
`/api/v1`

## Phase 1 Endpoints

### Health
- `GET /api/v1/health` — Returns service status, engine version, and configured provider availability.

### Analyses (Anonymous & Authenticated)
- `POST /api/v1/analyses/message`
  - Body: `{ "text": string, "language": "en" | "ml", "region": "IN" | "GB" | "AE", "context"?: string }`
  - Returns: `201 Created` with `AssessmentResponse` (includes `assessment_id` and `access_token`).
- `POST /api/v1/analyses/url`
  - Body: `{ "url": string, "language": "en" | "ml", "region": "IN" | "GB" | "AE" }`
  - Returns: `201 Created` with `AssessmentResponse` + `url_details` (normalised host, punycode flag, shortener flag, scheme, SSRF validation status).
- `POST /api/v1/analyses/qr`
  - Body: `{ "payload": string, "language": "en" | "ml", "region": "IN" | "GB" | "AE" }`
  - Returns: `201 Created` with `AssessmentResponse` + `qr_details` (decoded type: `URL`, `UPI_PAYMENT`, `WIFI`, `CONTACT`, `TEXT`, parsed fields, destination preview).
- `GET /api/v1/analyses/{assessment_id}?language=en|ml`
  - Header: `X-Assessment-Token: <token>`
  - Returns: `200 OK` with `AssessmentResponse` (translated on-demand to `en` or `ml`).
- `DELETE /api/v1/analyses/{assessment_id}`
  - Header: `X-Assessment-Token: <token>`
  - Immediately purges the ephemeral assessment. Returns `200 OK` `{ "deleted": true }`.

### Digital Emergency Centre
- `GET /api/v1/emergency/categories?language=en|ml`
  - Returns all 11 incident categories with localized titles and urgency levels.
- `GET /api/v1/emergency/guides/{category}?region=IN|GB|AE&language=en|ml`
  - Returns structured recovery checklist (Immediate actions, Account protection, Evidence preservation, Official reporting, Follow-up, Prevention) and verified official regional contacts.
