# API reference

[CyberSaathi](../README.md) / [Documentation](README.md) / Understand the system

Start the [local API](../README.md#api). Open [Swagger UI](http://localhost:8000/docs) to try requests or [OpenAPI JSON](http://localhost:8000/openapi.json) for exact schemas, defaults and validation. Paths below are relative to `/api/v1`.

> Calling a server analysis endpoint sends the submitted content to the server. The standard browser checker evaluates text locally. Use fictional inputs in API examples.

## First request

```sh
curl -fsS http://127.0.0.1:8000/api/v1/health
```

For a sample `POST /analyses/message` in Swagger, use this body.

```json
{
  "text": "Share your OTP immediately or your account will be blocked.",
  "language": "en",
  "region": "IN"
}
```

A successful analysis returns HTTP 201 with the assessment ID, a private access token, risk level, confidence, evidence, limitations and actions. Keep the token out of URLs, screenshots and logs.

```mermaid
sequenceDiagram
    participant Client
    participant API
    participant Memory
    Client->>API: POST analysis
    API->>Memory: Hold temporary result
    API-->>Client: Assessment ID and token
    Client->>API: GET by ID with assessment token
    API-->>Client: Requested explanation
    Client->>API: DELETE by ID with assessment token
    API->>Memory: Remove result
    API-->>Client: Deletion acknowledgement
```

## Analysis and public information

| Method | Route | Input or purpose |
| --- | --- | --- |
| GET | `/health` | Service, engine and provider state |
| POST | `/analyses/message`, `/analyses/url`, `/analyses/qr` | Use `text`, `url` or `payload` respectively |
| POST | `/ocr/extract`, `/analyses/image` | Server OCR and image checks. Inspect the schema before submitting files |
| GET, DELETE | `/analyses/{assessment_id}` | Send `X-Assessment-Token`. GET accepts `language=en` or `ml` |
| POST | `/reputation/url` | Optional provider lookup subject to filtering |
| GET | `/emergency/categories`, `/emergency/guides/{category}` | Localised categories and guidance. Guide regions include IN, GB and AE |
| GET | `/advisories` | Public editorial items for IN or GB, cached for one hour |
| GET | `/community` | Current grouped counts with at least five contributors |

The analysis token and the account bearer token serve different purposes. A missing assessment token returns 401. An invalid token, expiry or deletion can yield 404. See the [API tests](../services/api/tests/test_api.py).

## Signed-in operations

Send the account access token in the `Authorization` header using the Bearer scheme. Derive ownership from the verified session. Never put server credentials in clients.

| Method | Route | Behaviour |
| --- | --- | --- |
| GET, POST | `/vault/objects` | List or create encrypted objects |
| DELETE | `/vault/objects/{object_id}` | Clear ciphertext and retain a deletion marker |
| POST, GET | `/sync/push`, `/sync/pull` | Push a batch or retrieve pages including deletion markers |
| GET, POST, DELETE | `/devices`, `/devices/enrol`, `/devices/{device_id}` | List, register or revoke a device |
| GET, POST | `/keys/envelopes` | List or store wrapped key material |
| POST | `/community` | Submit one supported category after consent |
| GET, POST, DELETE | `/history` | Legacy history. New plaintext entries return 410 in staging and production |
| DELETE | `/history/{item_id}` | Remove one owned legacy item |
| GET, POST | `/security/assessment` | Read or save self-reported progress |
| POST | `/privacy/export` | Download sensitive application records |
| POST | `/privacy/delete` | Require explicit confirmation of application data removal |

The deletion body is `{"confirmation":"DELETE_APP_DATA"}`. A successful response includes `"identity_deleted":false`. This operation leaves provider identity, audit history, downloaded files and local vaults separate. [Review the retention boundaries](DATA_FLOW_INVENTORY.md).

## Assistant routes

The [assistant router](../services/api/app/api/v1/assistant_routes.py) exposes GET and POST on `/assistant/conversations`, DELETE on `/assistant/conversations/{conversation_id}` and POST on `/assistant/messages`. Conversation state is held in process memory. Confirm account isolation and retention requirements before enabling a shared deployment.

[Local testing](TESTING.md) · [Web transfer format](EXCHANGE.md) · [Community rules](COMMUNITY.md)
