# Release checklist · Android 0.5.0-rc.2

[CyberSaathi](../README.md) / [Documentation](README.md) / Test and release

This candidate is for internal review. The public launch remains pending. The Android version is 0.5.0-rc.2, version code 5, compile and target API 36. Check the next version code and target SDK against the intended Play account before distribution.

```mermaid
flowchart TD
    A["Review the exact revision"] --> B["Verify CI reports and staging"]
    B --> C["Test development artifacts on disposable profiles"]
    C --> D["Prepare signed candidate from main"]
    D --> E["Hardware trials and store review"]
    E --> F{"Release approved?"}
    F -->|Yes| G["Internal track and staged rollout"]
    F -->|No| H["Hold distribution and resolve findings"]
```

## Repository checks

Review the exact candidate commit in Actions. Require frontend, backend, security, Playwright, Android, emulator, container and extension jobs to pass. Inspect the detection report and the actual device test count. A successful job does not certify fraud detection accuracy.

The Android job builds debug and beta APKs with development credentials and an unsigned release app bundle. Test the beta on disposable profiles. Do not uninstall a user's existing vault to solve a signing conflict. The Play candidate workflow is a separate manual action available from main. It packages and verifies a signed AAB without uploading it to Google Play.

## Deployment prerequisites

1. Apply Alembic migrations in staging. Configure the authenticated FastAPI service, allowed web origins, TLS and Supabase verification. See [community reporting](COMMUNITY.md).
2. Set NEXT_PUBLIC_API_URL to the trusted HTTPS API root ending in /api/v1. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY for the web build. Keep privileged keys off clients.
3. Complete the [consumer and device protocol](CONSUMER_TESTS.md). Review translations with native speakers and verify official sources. Verify cancellation and recovery with realistic staging credentials.
4. Protect the play-candidate GitHub environment with reviewers. Configure CS_STORE_BASE64, CS_STORE_PASSWORD, CS_KEY_ALIAS and CS_KEY_PASSWORD using the authorised upload keystore. Keep signing material out of source control, chat and PR logs. Run the workflow only for the reviewed main revision.
5. Review the merged Android manifest, screenshots, application ID, privacy policy and Data safety declarations against the actual deployed services. Complete the applicable Play testing track and developer account requirements. Check [target API guidance](https://developer.android.com/google/play/requirements/target-sdk) and [signing guidance](https://developer.android.com/studio/publish/app-signing).
6. Obtain explicit release approval. Use an internal track before a staged rollout. Monitor crashes, startup failures and vault migration reports. Halt distribution on evidence loss, accidental disclosures or misleading advice. Fix forward with a higher version code while preserving the database.

## Scope and evidence

Family exchange is recipient-assisted text sharing. It does not create accounts for relatives or track their devices. Sync is manual between web vaults. No live public threat feed is inferred from community votes. The regional checker covers a subset of the app. Public release, independent security review, real participant results, production signing and real-device qualification require evidence outside this repository.

## Deployment and recovery

The compose file is local development only. Build services/api and apps/web from their own directories. Keep server and signing secrets in the deployment secret manager. Run the API image with the same private DATABASE_URL for a one-off alembic upgrade head before starting workers. Back up the database first and validate restore in staging. Use a PostgreSQL connection with the postgresql+psycopg driver and verified transport. Set APP_ENV=staging or production explicitly. Configure CORS_ORIGINS with comma-separated HTTPS origins without paths or trailing slashes. Set SUPABASE_URL to the project HTTPS origin, SUPABASE_JWKS_URL to that origin followed by /auth/v1/.well-known/jwks.json and COMMUNITY_DEDUP_SECRET as described above. Use asymmetric Supabase signing. Do not configure SUPABASE_JWT_SECRET in these environments.

Pass NEXT_PUBLIC_API_URL, NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as web Docker build arguments. Values are public and embedded at build time. Do not supply a service role key. Restrict reverse proxy logging, disable caching for private responses, enforce HTTPS and verify rate limits. Check sign-in, sign-out, consent, deletion, isolation between two test accounts and disabled networking with disposable staging data. CI uses synthetic origins and cannot validate a live tenant.

### Browser upgrades

Close older browser tabs before upgrading. Export an encrypted backup first. IndexedDB version 3 imports the legacy key metadata on upgrade. A restore keeps one encrypted previous vault on the device. Recover previous vault requires the previous credentials and confirmation. Clearing all records also clears the rollback copy. A stale preview requires fresh verification. Avoid downgrading the client after migration. A rollback deployment must keep support for v3.

After initial service worker installation, offline navigation to / or /emergency provides a local English and Malayalam message and URL checker and immediate guidance. Private routes, uploads, live services and complete emergency guides require a connection. Recheck each locale and verify offline behaviour on the target browser before advertising support.

## Data rights checks

Use the privacy page to export application records or confirm online data deletion. Use only disposable test accounts. The export is sensitive JSON and includes encrypted transfers without decryption keys. The privacy delete API requires a JSON confirmation field equal to DELETE_APP_DATA. This is an intentional change from the previous empty request. The operation removes owned application data, including cloud objects and current-month community tags under the configured secret. It retains privacy request and audit history. Previous-month reports follow the community cleanup policy. This operation does not delete the sign-in identity, offline data, downloaded exports or backups. Set the support contact, retention schedule and a verified identity deletion process with the auth provider before public registration. Legacy plaintext history creation is disabled in staging and production.

## Store copy for review

**CyberSaathi**

Check messages, links and QR codes for scam warning signs on your phone.

Review a suspicious message before you send money or share a code. CyberSaathi explains warning signs, offers a payment checklist and lets you practise with examples. Pick a screenshot to read its text, correct any mistakes and review the result. English and Malayalam are available, with selected quick checks in other regional languages. Some features require extra downloads. A check can miss scams or flag legitimate content. Verify requests independently before acting.

Confirm feature descriptions against the signed candidate. Capture screenshots on the actual devices with fictional inputs. Review camera, notifications, biometric access, model downloads and network traffic. Do not claim complete end-to-end encryption, verified fraud detection accuracy or official government affiliation.

## Evidence to attach

Record the source commit, version code, artifact digest, migration rehearsal, hardware results, known limitations and approval owner. Keep signing credentials and personal data out of the release report.

[CI guide](TESTING.md) · [Signing workflow](../.github/workflows/play-candidate.yml) · [Application status](../IMPLEMENTATION_STATUS.md)
