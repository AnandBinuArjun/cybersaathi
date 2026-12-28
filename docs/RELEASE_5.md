# Phase 5 release candidate

This branch is for internal review. The public launch remains pending. The Android version is 0.5.0-rc.2, version code 5, compile and target API 36. Check the next version code and target SDK against the intended Play account before distribution.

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

## RC2 deployment and recovery

The compose file is local development only. Build services/api and apps/web from their own directories. Keep server and signing secrets in the deployment secret manager. Run the API image with the same private DATABASE_URL for a one-off alembic upgrade head before starting workers. Back up the database first and validate restore in staging. Use a PostgreSQL connection with the postgresql+psycopg driver and verified transport. Set APP_ENV=staging or production explicitly. Configure CORS_ORIGINS with comma-separated HTTPS origins without paths or trailing slashes. Set SUPABASE_URL to the project HTTPS origin, SUPABASE_JWKS_URL to that origin followed by /auth/v1/.well-known/jwks.json and COMMUNITY_DEDUP_SECRET as described above. Use asymmetric Supabase signing. Do not configure SUPABASE_JWT_SECRET in these environments.

Pass NEXT_PUBLIC_API_URL, NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY as web Docker build arguments. Values are public and embedded at build time. Do not supply a service role key. Restrict reverse proxy logging, disable caching for private responses, enforce HTTPS and verify rate limits. Check sign-in, sign-out, consent, deletion, isolation between two test accounts and disabled networking with disposable staging data. CI uses synthetic origins and cannot validate a live tenant.

Close older browser tabs before upgrading. Export an encrypted backup first. IndexedDB version 3 imports the legacy key metadata on upgrade. A restore keeps one encrypted previous vault on the device. Recover previous vault requires the previous credentials and confirmation. Clearing all records also clears the rollback copy. A stale preview requires fresh verification. Avoid downgrading the client after migration. A rollback deployment must keep support for v3.

After initial service worker installation, offline navigation to / or /emergency provides a local English and Malayalam message and URL checker and immediate guidance. Private routes, uploads, live services and complete emergency guides require a connection. Recheck each locale and verify offline behaviour on the target browser before advertising support.
