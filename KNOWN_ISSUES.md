# Known Issues & Limitations

1. **Docker unavailable on local workstation:** `docker` is not installed in the current environment, so `docker-compose.yml` is provided for containerized environments, while local development runs directly via Python 3.12 venv (`uvicorn`) and Node.js (`next`).
2. **External Threat Intelligence Providers:** Google Web Risk, VirusTotal, URLhaus, and RDAP adapters are architected as configurable providers. Without API keys/network enablement, URL checks rely on deterministic structural, punycode, lookalike, and URL-shortener heuristics, and explicitly report `source_availability` limitations.
3. **External AI Providers:** No external LLM API key is configured by default; Saathi AI and screenshot OCR fallbacks will be added in Phase 2 with explicit consent and PII redaction.
4. **PowerShell Script Execution Policy:** On Windows, `npm` and `npx` `.ps1` shims are blocked by system execution policy; use `npm.cmd` and `npx.cmd`.
