# Project progress

Current milestone **02 Document processing**

| Milestone | Status |
| --- | --- |
| 01 Application foundation | Complete. Lint, typecheck, tests, build and production HTTP smoke passed. |
| 02 Document processing | Complete and locally verified. Browser acceptance and Vercel preview checks outstanding. |
| 03 AI analysis | Planned |
| 04 Document Q&A | Planned |
| 05 Quality and polish | Planned |
| 06 Portfolio release | Planned |
| 07 Interview preparation | Planned |

## Implemented

- PDF file picker, keyboard activation, drop zone, sample loading, cancellation, retry and replacement.
- Stateless `POST /api/documents/process` with multipart and PDF validation, bounded in-memory extraction and structured errors.
- Shared Zod contracts and a source panel with document metadata, extraction status and page navigation.
- A three-page synthetic Northstar Financial Services FY2025 report covering performance, balance sheet, risk and outlook. Regenerate it with `node scripts/generate-sample.mjs`.

## Local verification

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

## Manual acceptance checklist

- [ ] Open the dev workspace on desktop and at phone width. Use Tab and Enter to activate **Upload PDF**.
- [ ] Drop one text-based PDF and confirm drag feedback, extraction status and matching text on successive source pages. Try dropping two files and confirm the error.
- [ ] Choose **Try sample document**. Check that it opens Source text, shows 3 pages and displays the FY2026 outlook on page 3.
- [ ] Verify replacement, removal and cancellation during a throttled request. Confirm a cancelled upload cannot replace the next document.
- [ ] Try a corrupt, password-protected, scanned and oversized synthetic PDF. Check the relevant error and confirm another file can be selected.
- [ ] In a Vercel preview, verify worker startup and native canvas packaging, then test a 4 MiB file with multipart overhead and a PDF near the page and text limits.

## Decisions, limitations and next milestone

The Node.js route uses `pdf-parse` 2.4.5 and its documented native canvas and worker setup. The server checks the page count before extracting and rejects a document after the first page that takes it over the character limit. Browser cancellation discards stale results. Processing already underway on the server can continue. The browser retains results in memory until replacement, removal or refresh.

PDF reading order and paragraph breaks depend on how the source was encoded. Scans need a text layer, and password entry and OCR are outside the MVP. ESLint 9 remains in use for compatibility with the Next.js lint plugin peer ranges and npm reports it as deprecated.

No outstanding local build blockers. Milestone 03 will define a structured analysis response, implement server-only OpenAI integration and validate quotations against the extracted page text.
