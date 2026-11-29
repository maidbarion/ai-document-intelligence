# Project progress

Milestones 01–04D are implemented. Local verification and hosted evidence are recorded separately.

| Milestone | Implemented | Tested locally | Verified in production | Remaining work |
| --- | --- | --- | --- | --- |
| 01 Application foundation | Next.js App Router, TypeScript, MUI workspace and quality scripts | Lint, typecheck, tests, production build and HTTP smoke | Public workspace returned HTTP 200 | Hosted browser and accessibility walkthrough |
| 02 Document processing | Upload, sample, bounded PDF extraction and source reader | Real parser tests and three-page sample through the local production HTTP route | Static sample URL returned HTTP 200 with PDF content type | Hosted upload, Linux worker and canvas loading, and near-limit PDFs |
| 03 Live AI integration | Cited summary, financial facts and grounded Q&A | Official SDK tests with mocked transport, including refusal, limits, citation rejection and insufficient evidence | Configuration probe returned `available: true` | Hosted provider calls, answer quality and citation navigation |
| 04A Production hardening | Bounded requests and outputs, no-store responses, security headers and retry guidance | Regression suite, local production HTTP and bundle inspection. npm audit reported zero advisories during 04A. | Public availability response returned `Cache-Control: no-store` | Hosted POST response headers, verified access and usage controls |
| 04B Vercel readiness | Server-only AI opt-in, 60-second AI function budgets and deployment runbook | Clean Node.js 24 build without dotenv credentials, function manifest inspection, Windows PDF trace and runtime config smoke | Public Vercel URL and runtime config response | Effective hosted function limits, Linux deployment packaging, WAF, protection and rollback smoke |
| 04C Portfolio UI polish | Responsive tabs and source reader, citation return, status and focus feedback, privacy disclosure and metadata images | UI tests and local Edge smoke across 320–1,365 px. Real sample extraction, keyboard and source navigation, and image endpoints passed. | Public HTML showed the revised title, workspace heading and sample control | Screen reader, touch and drag-and-drop, zoom, forced colours and hosted social preview |
| 04D Portfolio documentation | README, architecture and decision records, security and deployment reconciliation, interview guide | Lint, typecheck, 49 tests across 4 files and production build passed on Node.js 24.22.3 | Public read-only checks below | Complete and record the hosted verification checklist |

## Hosted observation on 29 November 2026

The [public GitHub repository](https://github.com/maidbarion/ai-document-intelligence) lists [the Vercel demo](https://ai-document-intelligence-one.vercel.app) as its homepage. Read-only requests returned HTTP 200 for the workspace, the synthetic PDF, and `GET /api/analyze`. The public probe reported `available: true`, a 40,000-character context limit and `Cache-Control: no-store`.

The probe checks application configuration without contacting OpenAI. These requests did not establish which commit is deployed, whether anonymous POST requests are blocked, whether WAF rules are active, or whether live model access and billing work. No hosted upload, AI POST or deployment was performed for 04D.

## Remaining verification

1. Verify signed-out access to the hosted POST routes and review deployment protection, WAF and provider limits in the dashboard. Keep hosted AI off on public environments until the intended controls are verified.
2. Run the [hosted smoke checks](DEPLOYMENT.md#preview-and-production-smoke-checks), recording revision, environment and outcome. Include synthetic near-limit PDFs and an explicitly authorised live AI smoke if appropriate.
3. Complete the accessibility checks listed above. Add a desktop cited-result screenshot when the synthetic live smoke is approved and documented. The README currently shows the existing local source-reader capture.
