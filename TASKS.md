# CyberSaathi Task Tracker

## Phase 0
- [x] Inspect workspace and available tooling (`node` 26.13, `python` 3.12, `git`)
- [x] Create monorepo root configuration (`.gitignore`, `.env.example`, `docker-compose.yml`, `README.md`)
- [x] Create `IMPLEMENTATION_STATUS.md`, `TASKS.md`, `DECISIONS.md`, `KNOWN_ISSUES.md`, `ROADMAP.md`, `CHANGELOG.md`, `AGENTS.md`
- [x] Create `docs/ARCHITECTURE.md`, `docs/RISK_ENGINE.md`, `docs/THREAT_MODEL.md`, `docs/API_CONTRACTS.md`, `docs/DESIGN_SYSTEM.md`

## Phase 1 (First Functional Milestone)
- [ ] Create `packages/design-tokens` and `packages/localisation` (`en`, `ml`)
- [ ] Build `services/api` FastAPI modular monolith with `/api/v1` endpoints
- [ ] Implement deterministic risk assessment engine (`v1.0.0`) with PII redaction & prompt-injection isolation
- [ ] Implement URL safety checker with SSRF protection and punycode/lookalike detection
- [ ] Implement QR payload safety analyzer (UPI, URL, Wi-Fi, vCard, plain text)
- [ ] Implement Emergency Centre data & endpoints for India, UK, UAE
- [ ] Write `pytest` unit & API integration tests for all representative scenarios
- [ ] Scaffold `apps/web` (Next.js App Router, TypeScript strict, Tailwind CSS, `next-intl` for `en`/`ml`)
- [ ] Build Hero Scam Checker, Result View (with "Explain in Malayalam" & "Clear submitted data"), and `/emergency` pages
- [ ] Run backend tests, frontend typecheck, production build, and live end-to-end verification
