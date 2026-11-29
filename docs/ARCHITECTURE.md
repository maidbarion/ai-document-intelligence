# Architecture

## Implemented document pipeline

The Next.js App Router serves a React workspace styled with Material UI and Emotion. The page is a Server Component. The document workspace is a client component that owns the current tab and ephemeral processing state. A request controller prevents duplicate submissions and lets users cancel a request without restoring stale results. Cancel stops the browser from waiting for a result. Server-side work may continue until extraction finishes.

```mermaid
flowchart LR
  Upload[Pick or drop a PDF, or load the sample] --> Validate[Validate multipart file and PDF signature]
  Validate --> Extract[Extract text page by page]
  Extract --> Contract[Validate document response]
  Contract --> Browser[Store in browser memory and show Source text]
```

The shared Zod contracts in `src/lib/schemas/document.ts` define a page, a processed document and the discriminated API response. A processed document has a generated UUID, filename, bytes, page count, character count and contiguous 1-based pages. Blank pages retain their position. Character count is the sum of each page's JavaScript string length after whitespace normalisation, measured in UTF-16 code units. Both the server and browser validate the response.

### Processing API

`POST /api/documents/process` runs on the Node.js runtime. Submit `multipart/form-data` with one `File` field named `file`. Maximums are 4 MiB, 20 pages and 60,000 extracted characters. The route accepts PDF MIME as well as missing or generic binary MIME when the extension and file signature also pass.

| HTTP status | Error codes |
| --- | --- |
| 200 | Success with `{ success: true, document }` |
| 400 | `INVALID_REQUEST`, `INVALID_FILE` |
| 413 | `FILE_TOO_LARGE`, `PAGE_LIMIT_EXCEEDED`, `TEXT_LIMIT_EXCEEDED` |
| 415 | `UNSUPPORTED_FILE_TYPE` |
| 422 | `INVALID_PDF`, `PDF_PASSWORD_PROTECTED`, `NO_EXTRACTABLE_TEXT` |
| 500 | `PROCESSING_FAILED` |

Failures use `{ success: false, error: { code, message } }`. Hosting infrastructure can reject an upload before the handler and return its own error format.

The server-only adapter uses `pdf-parse` v2 with the documented worker entry and CanvasFactory. The route passes bytes into the parser and checks the page count before requesting text. It extracts one page at a time and rejects an over-limit document as soon as the running character count exceeds the cap. Line breaks are retained where the parser can infer them. The adapter destroys the parser in a `finally` block. The workspace displays extracted text as escaped React text.

## Deployment, security and privacy

Next.js externalizes `pdf-parse` and its native `@napi-rs/canvas` dependency. Keep the platform-specific optional canvas binary on install. The production build and processing route are checked locally on Node.js 24 for Windows. Vercel deployment remains to be verified. [pdf-parse troubleshooting](https://mehmet-kozan.github.io/pdf-parse/typedoc/documents/troubleshooting.html)

Vercel documents a default 4.5 MB request and response limit, including multipart overhead. The 4 MiB file cap leaves room for browser-generated multipart metadata. The handler uses `request.formData()` and processes buffered bytes in memory. For direct self-hosted use, configure the reverse proxy's request-body limit to cover requests with absent or unreliable Content-Length. Vercel also enforces execution time and memory limits. Fluid Compute's documented default execution limit is 300 seconds, with plan and configuration differences. Validate near-limit uploads, native worker packaging and timeout behaviour in a preview deployment before release. [Vercel Function limits](https://vercel.com/docs/functions/limitations) · [Vercel duration settings](https://vercel.com/docs/functions/configuring-functions/duration)

The handler uses no upload storage and returns the source text with `Cache-Control: no-store`. It does not log document contents. The parser receives no document URL, ignores hyperlinks for extraction and disables worker fetch and JS evaluation. Document bytes and extracted text are untrusted. Some layouts, scanned files and embedded fonts yield incomplete or unusable text.

## Planned AI architecture

```mermaid
flowchart LR
  Source[Processed document in browser] --> Analyse[Generate structured analysis]
  Analyse --> Evidence[Validate citations against source pages]
  Evidence --> Render[Render results]
  Source --> Ask[Answer document-grounded questions]
  Ask --> Evidence
```

| Proposed endpoint | Responsibility |
| --- | --- |
| `POST /api/analyze` | Validate source data, generate structured analysis and verify citations. |
| `POST /api/ask` | Validate the question and source data, then return an evidence-backed answer or insufficient-evidence state. |

A server-only service will use the OpenAI Responses API and Structured Outputs, validate results with Zod and match each quoted passage to its cited page using a defined normalisation rule. Treat document contents as data rather than instructions. Explain transmission of document text to the AI provider before live use and protect live AI with access and cost controls.
