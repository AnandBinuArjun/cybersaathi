# Free web beta

Import the GitHub repository into a personal Vercel Hobby workspace. Select Next.js, set the root to `apps/web`, use Node 22 and run `npm run build`. This runs the offline asset generator before Next.js builds. Keep the provider URL to avoid domain costs.

Leave the API URL and Supabase settings unset. Production builds without `NEXT_PUBLIC_API_URL` default to local-only mode. Set `NEXT_PUBLIC_LOCAL_ONLY=1` to force this mode even if a URL exists. Rebuild after changing settings. Never place private credentials in public environment variables.

## What users get

- Device-based checks and browser vault. Clearing site data can erase local records. Keep encrypted exports separately.
- Emergency checklists in English and Malayalam with India, UK and UAE contacts.
- Once the service worker has installed, reopen `/`, `/check` or `/emergency` without a query string for offline text and URL checks and guidance. External links and first-time downloads need a connection.
- Accounts, cloud backup, online sharing, remote assistance and live reputation checks are unavailable. Hosting still receives normal web request metadata.

## Release checks

Run `npm ci`, `npm run typecheck`, `npm test`, `npm run build` and `npm start` from the web root. From another terminal run `npx playwright test e2e/offline.spec.ts` with Chromium installed. Verify all regions on `/emergency/sent-money` and verify that scans make no API requests.

To refresh the guide snapshot after reviewing official sources, run `python -m tests.test_public_guides` and `python -m pytest` from `services/api`. Commit the source and generated snapshot together.

Monitor Hobby usage before promoting the beta. Free quotas may interrupt availability. Keep a known working deployment for rollback. Do not enable cloud features without a separately provisioned API, authenticated storage, tested access controls and a privacy review.
