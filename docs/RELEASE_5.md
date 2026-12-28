# Phase 5 release candidate

This branch is for internal review. The public launch remains pending. The Android version is 0.5.0-rc.1, version code 4. Check the next version code and target SDK against the intended Play account before distribution.

## Repository checks

Review the exact candidate commit in Actions. Require frontend, backend, security, Playwright, Android, emulator and extension jobs to pass. Inspect the detection report and the actual device test count. A successful job does not certify fraud detection accuracy.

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
