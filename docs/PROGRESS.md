# Project progress

Current milestone **04C UI/UX portfolio polish**

| Milestone | Status |
| --- | --- |
| 01 Application foundation | Complete. Lint, typecheck, tests, build and production HTTP smoke passed. |
| 02 Document processing | Complete and locally verified. Browser acceptance and Vercel preview checks outstanding. |
| 03 Live AI integration | Implemented and verified with mocked provider transport. Optional live verification outstanding. |
| 04A Production hardening | Implemented and locally verified. |
| 04B Vercel deployment readiness | Code and local verification complete. Dashboard configuration and hosted verification pending. |
| 04C UI/UX portfolio polish | Implemented and locally verified. Assistive technology and hosted checks pending. |
| 05 Quality and polish | Planned |
| 06 Portfolio release | Planned |
| 07 Interview preparation | Planned |

## Milestone 02 implementation

- PDF file picker, keyboard activation, drop zone, sample loading, cancellation, retry and replacement.
- Stateless `POST /api/documents/process` with multipart and PDF validation, bounded in-memory extraction and structured errors.
- Shared Zod contracts and a source panel with document metadata, extraction status and page navigation.
- A three-page synthetic Northstar Financial Services FY2025 report covering performance, balance sheet, risk and outlook. Regenerate it with `node scripts/generate-sample.mjs`.

## Milestone 02 local verification

Run on Windows using Node.js 24.22.3.

| Command or check | Actual result |
| --- | --- |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed. |
| `npm run test` | Passed, 14 tests. Covers contracts, the sample and generated PDFs through the real route, request errors, document limits, blank pages and escaped source markup. |
| `npm run build` | Passed. The processing endpoint is dynamic and the home page prerenders. |
| Production HTTP smoke | Passed. Served the PDF, POSTed it as multipart, returned 3 pages and 1,951 characters, and returned HTTP 400 with `INVALID_REQUEST` for invalid input. |
| Production output inspection | The Windows route trace contains the PDF worker and native canvas binary. No parser markers were found in browser chunks. |
| Deployment verification | Outstanding. No Vercel preview or production deployment tested. |

## Document processing manual acceptance checklist

- [ ] Open the dev workspace on desktop and at phone width. Use Tab and Enter to activate **Upload PDF**.
- [ ] Drop one text-based PDF and confirm drag feedback, extraction status and matching text on successive source pages. Try dropping two files and confirm the error.
- [ ] Choose **Try sample document**. Check that it opens Source text, shows 3 pages and displays the FY2026 outlook on page 3.
- [ ] Verify replacement, removal and cancellation during a throttled request. Confirm a cancelled upload cannot replace the next document.
- [ ] Try a corrupt, password-protected, scanned and oversized synthetic PDF. Check the relevant error and confirm another file can be selected.
- [ ] In a Vercel preview, verify worker startup and native canvas packaging, then test a 4 MiB file with multipart overhead and a PDF near the page and text limits.

## Document processing decisions and limitations

The Node.js route uses `pdf-parse` 2.4.5 and its documented native canvas and worker setup. The server checks the page count before extracting and rejects a document after the first page that takes it over the character limit. Browser cancellation discards stale results. Processing already underway on the server can continue. The browser retains results in memory until replacement, removal or refresh.

PDF reading order and paragraph breaks depend on how the source was encoded. Scans need a text layer, and password entry and OCR are outside the MVP. ESLint 9 remains in use for compatibility with the Next.js lint plugin peer ranges and npm reports it as deprecated.

## Milestone 03 verification

| Check | Result |
| --- | --- |
| `npm run lint` | Passed. |
| `npm run typecheck` | Passed with no emit. |
| `npm run test` | Passed, 36 tests in 4 files. |
| `npm run build` | Passed. Both AI routes are dynamic. |
| Production HTTP smoke | Passed. Availability was false, both AI POST routes returned `503 AI_DISABLED`, and the synthetic PDF still processed successfully. |
| Production browser bundle | No OpenAI endpoint or server prompt-schema markers found. |
| Git ignore | `.env.local` is ignored. |
| Live OpenAI and Vercel | Outstanding. No paid provider call or Vercel deployment was made. |

Implemented summary, fact extraction and Q&A behind server-only Responses API routes. The mock transport tests cover the SDK request and parsing, input and output limits, usage, unavailable configuration, no-answer outcomes, citation rejection, refusal, incomplete output and provider errors. DOM tests exercise loading, retry, result tabs, citation navigation and stale response isolation.

Run the optional synthetic [live smoke test](../README.md#optional-live-smoke-test) with a billed project to verify account access, actual model behaviour and source review. During local use, verify the AI results against the quoted passages, particularly figures and calculations.

Hosted AI requires server-enforced access, rate and usage limits, spend controls and safe operational monitoring. The production gate remains enabled.

## Milestone 04A production hardening

Implemented streamed multipart byte enforcement, no-store error responses, strict top-level AI requests, a 1,000-character question cap, bounded server-owned model settings, production response headers and manual retry feedback for firewall 429 responses. Production and Vercel live AI remain disabled.

| Check | Result |
| --- | --- |
| `npm ci` | Passed using the existing lockfile. npm flagged ESLint 9 as deprecated. |
| `npm audit --json` | Zero reported advisories. |
| `npm run lint` and `npm run typecheck` | Passed. |
| `npm run test` | Passed, 44 tests across 4 files. OpenAI transport was mocked. |
| `npm run build` | Passed in an isolated copy without local dotenv files. |
| Production HTTP smoke | Verified the response headers, Emotion SSR markup, sample PDF success and invalid multipart responses, no-store on API responses, and the disabled AI gate. |
| Browser chunk and Git checks | No provider endpoint or prompt markers in browser chunks. Git ignores `.env.local`. The limited tracked-file and history audit is recorded in [SECURITY.md](SECURITY.md). |

No live credentials or OpenAI calls were used. Browser verification of production hydration and hosted WAF enforcement remains outstanding. Milestone 04B can address preview deployment, dashboard WAF configuration, provider spend controls and server-enforced protection before enabling hosted AI. [Security and WAF checklist](SECURITY.md)

## Milestone 04B hosted AI opt-in

Hosted AI defaults off and can be enabled at server request time with `ENABLE_LIVE_AI=true`. Ordinary local development continues to use the existing configuration. The opt-in does not provide access control or rate limiting. See [deployment setup](DEPLOYMENT.md).

Lint, typecheck, 49 tests and the production build passed in an isolated copy. A local HTTP smoke test confirmed that the same build reported AI unavailable with the flag off and available with the flag on, using a synthetic key and no provider calls. The existing Vercel deployment was reported by the developer. Deploying this revision, checking access controls and WAF, and verifying live AI on Vercel remain outstanding.

## Milestone 04B deployment readiness verification

The AI handlers now declare a 60-second function budget so the existing 30-second SDK timeout can return a safe error. PDF extraction retains the Node.js runtime, native worker setup and the project's function duration default. No dependencies or AI workflow changed.

| Check | Result |
| --- | --- |
| Clean `npm ci` on Node.js 24.22.3 | Passed, with zero reported vulnerabilities and the existing ESLint 9 deprecation warning. |
| `npm run lint` and `npm run typecheck` | Passed. |
| `npm run test` | Passed, 49 tests in 4 files. OpenAI transport mocked. |
| `npm run build` | Passed without an OpenAI key or local dotenv file. All three API routes are dynamic. The Next.js function manifest confirms both AI route durations. |
| Windows route trace | PDF route 31.2 MiB including worker and native canvas binary. AI routes 2.2 MiB each. These are local uncompressed trace totals. |
| Production HTTP smoke | The synthetic PDF returned three pages. Invalid multipart returned 400. The AI availability endpoint and both POSTs returned safe results across disabled, missing and invalid configurations. The availability probe also accepted a synthetic key. Every inspected API response used no-store. |
| Client and repository checks | No provider or PDF parser markers in browser chunks. Git tracks only the example dotenv file and ignores the local one. |

The Linux bindings are present in the lockfile. No local Linux distribution was available for runtime verification. Vercel packaging and execution, browser hydration, near-limit uploads, effective function limits, WAF rules, deployment protection and hosted live AI remain to be checked in Preview. No deployment or live provider request was made. [Deployment runbook](DEPLOYMENT.md)

## Milestone 04C UI/UX portfolio polish

The workspace explains the document workflow, highlights the synthetic sample, clarifies upload progress and data retention, and displays a financial-advice disclosure. Summary, financial facts and answers keep their source references. The source reader supports direct page selection and a return to the originating result tab. Mobile tabs wrap to remain visible. Metadata generates the browser icon and social preview from the theme palette. Server contracts and AI prompts were preserved.

- Lint, typecheck, 49 tests and the production build passed. Updated UI tests cover citation focus, return navigation, direct page selection, removal focus and disclosure text.
- Headless Edge against the local production build verified keyboard skip and tab navigation, real synthetic PDF extraction, source page changes, remove focus, no document overflow from 320 to 1,365 px, and both metadata image endpoints. Desktop and mobile captures were visually reviewed. No hydration warning was observed during the smoke check.
- Manual checks remain for a screen reader, physical touch and drag-and-drop, zoom and forced colours, and the social preview on the hosted URL. The browser smoke used PDF processing with hosted AI off. AI workflows were exercised with mocked transport.
