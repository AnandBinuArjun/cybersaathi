# CyberSaathi

**Your personal cybersecurity expert.**  
*Think before you click. Verify before you trust.*

CyberSaathi is a consumer cybersecurity and digital safety platform designed to make cybersecurity understandable, accessible, and actionable for everyone — regardless of technical knowledge, language, or age.

## Repository Structure

```
cybersaathi/
├── apps/
│   ├── web/                # Public website & Consumer Web App (Next.js App Router)
│   ├── android/            # Native Android App (Kotlin + Jetpack Compose) [Planned Phase 3]
│   └── admin/              # Administrative Portal [Planned Phase 5]
├── services/
│   ├── api/                # Central REST API (FastAPI + Pydantic + SQLAlchemy)
│   ├── analysis/           # AI & ML analysis modules [Planned Phase 2]
│   └── workers/            # Celery background workers [Planned Phase 2]
├── packages/
│   ├── design-tokens/      # Shared CyberSaathi color, typography, and spacing tokens
│   ├── api-contracts/      # Shared OpenAPI / JSON schema contracts
│   ├── localisation/       # Shared translation dictionaries (en, ml, ...)
│   └── shared-types/       # Shared TypeScript domain types
├── database/
│   └── migrations/         # Alembic database migrations
├── knowledge-base/         # Curated country-specific safety & recovery guides
├── tests/                  # Integration, E2E, security, and accessibility tests
└── docs/                   # Architecture, Threat Model, PRD, Risk Engine, API Contracts
```

## Quick Start (Local Development)

### 1. Backend API (`services/api`)

```powershell
cd services/api
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

API docs are available at `http://localhost:8000/docs`.

### 2. Web Application (`apps/web`)

```powershell
cd apps/web
npm install
npm run dev
```

Open `http://localhost:3000`.

### 3. Running Tests

```powershell
# Backend unit & API tests
cd services/api
pytest

# Web typecheck & unit tests
cd apps/web
npm run typecheck
npm test
```

## Core Principles

- **Privacy by design:** Anonymous checks do not require registration and are not retained by default.
- **No fabricated certainty:** CyberSaathi never guarantees a message or website is safe; risk severity is separated from evidence confidence.
- **Honest coverage:** When external threat-intelligence or AI providers are unavailable, limitations are shown explicitly.
- **Accessible & multilingual:** Built with WCAG 2.2 AA targets, English and Malayalam (`Noto Sans Malayalam`) from the MVP.
