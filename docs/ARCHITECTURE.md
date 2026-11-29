# Architecture

## System boundaries

| Boundary | Responsibility |
| --- | --- |
| React workspace | Upload or load the sample, hold one processed document and its AI state in tab memory, validate API responses, and show extracted text, analysis and citations. |
| Next.js Node.js handlers | Enforce request constraints, extract PDF text, check runtime AI configuration, call OpenAI and validate evidence. |
| OpenAI Responses API | Generate schema-constrained summaries, financial facts and independent answers from the extracted pages. |
| Vercel | Host the UI and Node.js handlers. Deployment Protection and WAF rules are configured and tested separately in the dashboard. |

| Code | Role |
| --- | --- |
| [`src/app/page.tsx`](../src/app/page.tsx), [document components](../src/features/documents/components) | Server-rendered shell over the client workspace. MUI and Emotion use the App Router cache provider in the root layout. |
| [`use-document-processing.ts`](../src/features/documents/use-document-processing.ts), [`use-document-ai.ts`](../src/features/documents/use-document-ai.ts) | Browser request and result state. The document ID keys the AI session. |
| [`src/lib/schemas`](../src/lib/schemas) | Browser-safe Zod schemas and inferred TypeScript types for requests, responses and errors. |
| [`extract-pdf.ts`](../src/lib/server/pdf/extract-pdf.ts), [`src/lib/server/ai`](../src/lib/server/ai) | Server-only parser and provider integration. |

## Request flow

```mermaid
sequenceDiagram
  participant B as Browser workspace
  participant P as PDF route
  participant A as AI routes
  participant O as OpenAI Responses
  B->>P: POST multipart PDF
  P->>P: Validate and extract numbered pages
  P-->>B: ProcessedDocument
  B->>A: GET availability
  A-->>B: Availability and context limit or safe message
  B->>A: POST document for analysis or document and question
  A->>A: Validate configuration and inputs
  A->>O: Page-labelled text and optional question
  O-->>A: Structured result and available usage
  A->>A: Validate shape and match quotations by page
  A-->>B: Result with evidence or safe failure
```

The synthetic PDF is fetched as a static asset and submitted through the same upload route. The PDF handler checks the multipart envelope, filename, MIME type and PDF signature. It checks the page limit before extraction, accumulates text one page at a time and destroys the parser in a `finally` block. The result retains the original 1-based positions, including blank pages. The character count sums the lengths of trimmed page strings in JavaScript UTF-16 code units.

## API contracts

All three route modules use the Node.js runtime. The responses below describe requests that reach the application.

| Endpoint and source | Request | Success |
| --- | --- | --- |
| [`POST /api/documents/process`](../src/app/api/documents/process/route.ts) | One multipart `file` field | `{ success: true, document }`. The document has a UUID, filename, file size, page count, character count and ordered `{ pageNumber, text }` entries. |
| [`GET /api/analyze`](../src/app/api/analyze/route.ts) | No body | HTTP 200 with `{ available: true, maxCharacters }` or `{ available: false, message }`. Checks local runtime configuration without a provider call. |
| [`POST /api/analyze`](../src/app/api/analyze/route.ts) | JSON `{ document }` | `{ success: true, result, usage }`. Result includes a cited overview, key points, risks and financial facts. |
| [`POST /api/ask`](../src/app/api/ask/route.ts) | JSON `{ document, question }` | Same success envelope. Result includes an `answered` or `insufficient_evidence` outcome, a nullable answer and source references. |

Evidence has the exact shape `{ pageNumber, quote }`. Financial facts have a label, source-written string value, nullable unit and evidence. AI usage is nullable and contains provider input and output token counts when present. Zod checks ordered pages, count consistency, supported answer requirements, field lengths and collection bounds. AI request schemas reject unknown top-level fields. A submitted document is client-provided data. Its schema and UUID provide no proof of upload provenance.

| Request control | Value |
| --- | --- |
| PDF file and multipart body | 4 MiB file, 4 MiB plus 64 KiB body. The handler counts received bytes independently of `Content-Length`. |
| Processed document | 20 pages, 60,000 extracted characters |
| AI body and question | 400 KiB JSON, 1,000 characters per question |
| AI context | 40,000 extracted characters by default, configurable up to 60,000. Over-limit context is rejected. |

## OpenAI and grounding

[`client.ts`](../src/lib/server/ai/client.ts) obtains runtime server configuration and defaults to `gpt-6-luna`. [`service.ts`](../src/lib/server/ai/service.ts) makes one stateless `responses.parse` call per operation with Zod Structured Outputs, `store: false` and provider truncation disabled. The server owns the model, instructions and output limits. Page-labelled JSON separates untrusted document text and questions from instructions. No tool calls or prior conversation are supplied. The SDK has a 30-second timeout, zero automatic retries, and output budgets of 8,000 tokens for analysis and 3,000 for Q&A. [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses)

[`evidence.ts`](../src/lib/server/ai/evidence.ts) requires a nonblank, case-sensitive quotation on the cited page after collapsing whitespace. A missing or mismatched quote rejects the operation. Matching proves the passage exists in the submitted text. It provides no guarantee of interpretation, arithmetic or provenance. Unsupported questions return an explicit outcome with a null answer and empty sources.

## Failure, security and data lifecycle

PDF errors use `{ success: false, error: { code, message } }` with 400 for invalid requests, 413 for limits, 415 for unsupported input, 422 for unreadable, protected or textless PDFs, and 500 for unexpected processing failures. AI errors add `retryable` and distinguish validation, refusal, rate limiting, upstream failure, configuration and timeout. Provider text and exception details are kept out of responses. Both clients handle platform-generated 429 responses and offer manual retry where appropriate.

Raw PDFs go to the extraction server. AI requests send only extracted text and any question to OpenAI. The application has no accounts, database, durable upload storage or stored provider conversation. Removing or replacing the document, refreshing or closing the tab discards browser state. The client aborts stale requests and ignores results against a previous document. Work already started on a server can finish. All application API responses use `Cache-Control: no-store`. Logs contain safe operation names and error codes. OpenAI's applicable processing and retention terms still apply. See [security and privacy](SECURITY.md).

## Deployment and operational limits

Node.js 24 is selected in the package manifest. Next.js externalizes `pdf-parse` and `@napi-rs/canvas`. The lockfile resolves pdf-parse 2.4.5 with canvas 0.1.80 and PDF.js 5.4.296 with a separately resolved optional canvas 0.1.100. Linux bindings are present in the lockfile. The Windows build trace included the worker and Windows binding. Hosted Linux packaging, cold starts and near-limit PDF processing require verification against the deployed revision.

Vercel documents a default 4.5 MB payload limit. The AI routes declare a 60-second function duration, while PDF processing inherits the project default. Platform body, duration and memory limits can reject requests before the application's handlers respond. The production AI opt-in is independent of access and usage controls. See the [deployment runbook](DEPLOYMENT.md) for WAF, smoke checks and rollback. [Vercel Function limits](https://vercel.com/docs/functions/limitations)
