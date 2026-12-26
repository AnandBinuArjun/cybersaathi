# CyberSaathi UI/UX Redesign Specification

## Overview
The CyberSaathi frontend (`apps/web`) has been redesigned around a calm, midnight-navy consumer cybersecurity identity derived from the Kingfisher brand mark (`#050D20`, `#0757FF`, `#24EACB`, `#FF8800`), with deliberate Dark (primary) and Light themes plus System preference persistence.

## Key Improvements
1. **Kingfisher Brand System (`components/brand/`):** Replaced generic initials with the supplied Kingfisher logo (`cybersaathi-dark.jpg` and `cybersaathi-logo.png`), adding `KingfisherMark` state feedback (`idle`, `ready`, `analyzing`, `complete`, `warning`, `error`).
2. **Signature Scam Checker (`components/scanner/ScamChecker.tsx`):** 860px centered workspace with segmented tabs (`Message`, `Website`, `Screenshot`, `QR Code`, `Document [Soon]`), clipboard paste, character counter, illustrative example loader, branded `AnalysisProgress` stages, and direct emergency link.
3. **5-Section Result Hierarchy (`components/assessment/AssessmentResultCard.tsx`):** Primary Assessment → What Should I Do? → Why Was This Flagged? & What to Avoid → What Remains Unknown? (with progressive technical disclosure) → Result Actions (`Explain in Malayalam`, `Check another message`, `Ask Saathi AI`, `Delete result`, `Get emergency help`).
4. **Homepage & Trust Pages:** Editorial 3-step How It Works, interactive Common Scams example loader, bilingual English/Malayalam showcase, Kingfisher-orange Emergency Assistance banner, Privacy Trust Centre, and keyboard-accessible FAQ accordion.
