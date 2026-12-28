# Dated public guidance

The clients bundle two offline reference cards. The public GET /api/v1/advisories endpoint accepts language=en or ml and an optional country=IN or GB. It accepts no user submissions. A one-hour public cache policy applies. Server restarts load updated editorial data. The bundled client copy changes on release. No automatic third-party retrieval occurs.

Review [NPCI](https://www.npci.org.in/what-we-do/upi/faqs) and [HMRC](https://www.gov.uk/find-hmrc-contacts/report-suspicious-hmrc-emails-texts-social-media-accounts-and-phone-calls) before changing the review date. Preserve a null publication date when the publisher does not provide one. Update services/api/app/api/v1/advisories.json and both client translations in the same change. The service chooses the newest reviewed record per identifier.
