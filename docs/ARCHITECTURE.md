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

Next.js externalizes `pdf-parse` and its native `@napi-rs/canvas` dependency. Keep the platform-specific optional canvas binary on install. The current lockfile resolves pdf-parse 2.4.5 with canvas 0.1.80 and PDF.js 5.4.296 with its separately resolved optional canvas 0.1.100. The Windows production trace includes the pdf-parse worker and its native canvas binding. The lockfile includes Linux bindings for a fresh Vercel install. The production build and processing route are checked locally on Node.js 24 for Windows. Vercel deployment remains to be verified. [pdf-parse troubleshooting](https://mehmet-kozan.github.io/pdf-parse/typedoc/documents/troubleshooting.html)

Vercel documents a default 4.5 MB request and response limit, including multipart overhead. The 4 MiB file cap leaves room for browser-generated multipart metadata. The handler counts streamed body bytes independently of Content-Length and caps multipart input at 4 MiB plus 64 KiB before parsing it in memory. For self-hosting, apply upstream body, duration and concurrency limits as additional controls. Vercel also enforces execution time and memory limits. Fluid Compute's documented default execution limit is 300 seconds, with plan and configuration differences. Validate near-limit uploads, native worker packaging and timeout behaviour in a preview deployment before release. [Vercel Function limits](https://vercel.com/docs/functions/limitations) · [Vercel duration settings](https://vercel.com/docs/functions/configuring-functions/duration)

The handler uses no upload storage and returns the source text with `Cache-Control: no-store`. It does not log document contents. The parser receives no document URL, ignores hyperlinks for extraction and disables worker fetch and JS evaluation. Document bytes and extracted text are untrusted. Some layouts, scanned files and embedded fonts yield incomplete or unusable text.

## Implemented AI pipeline

The browser keeps one AI session per processed document. Changing the document unmounts the session, aborts in-flight browser requests and clears results. Tabs share the summary, facts, question and answer state. Citation buttons open the cited source page. One in-flight AI request is allowed per workspace.

```mermaid
flowchart LR
  Source[Extracted pages in browser] --> Validate[Validate document and request limits]
  Validate --> OpenAI[OpenAI Responses API]
  OpenAI --> Match[Validate structured output and match quotations]
  Match --> Results[Summary, facts or answer with source links]
```

| Node.js endpoint | Request and result |
| --- | --- |
| `GET /api/analyze` | Returns local configuration availability and context limit. Makes no provider request. |
| `POST /api/analyze` | Accepts `{ document }` and returns the cited summary and financial facts in one response. |
| `POST /api/ask` | Accepts `{ document, question }` and returns an answer with citations or an explicit insufficient-evidence result. |

Both POST responses use shared Zod schemas and return either `{ success: true, result, usage }` or `{ success: false, error: { code, message, retryable } }`. Usage holds provider input and output token counts when available. Responses are marked `no-store`.

The server validates the existing 20-page and 60,000-character document contract, 1,000-character questions and a 400 KiB JSON body cap. The configurable AI context cap defaults to 40,000 extracted characters. Requests exceeding either AI cap get HTTP 413 without sending a partial document. Each AI route declares a 60-second function duration. The SDK uses a 30-second timeout, zero automatic retries, and output caps of 8,000 tokens for analysis and 3,000 for Q&A. HTTP errors include 400 for invalid input, 422 for refusal, 429 for a provider rate limit, 500 for unexpected app errors, 502 for failed, incomplete or unverifiable provider output, 503 for unavailable deployment or provider configuration and 504 for timeouts.

The server-only OpenAI SDK defaults to `gpt-6-luna` and uses `responses.parse` with Zod Structured Outputs. Each request puts page-labelled JSON and the optional question in the input, separate from the instructions. Provider truncation is disabled. Evidence matching compares a case-sensitive quote to the exact cited page after collapsing whitespace. It rejects mismatched or missing quotations. A matching quote confirms that the passage is present. Reviewers still need to verify the interpretation, figures and any calculations. [OpenAI Structured Outputs](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses) · [GPT-6 Luna](https://developers.openai.com/api/docs/models/gpt-6-luna)

PDF files stay with the processing server. Live AI sends extracted page text and questions to OpenAI with `store: false`. Provider processing and applicable retention or abuse-monitoring policies still apply. The app keeps results in memory and logs only operation names and safe error codes for server diagnostics. [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data)

Production builds and Vercel runtimes block provider access by default. The server-only `ENABLE_LIVE_AI=true` opt-in is evaluated at request time. See the [protected Vercel setup](DEPLOYMENT.md). Before enabling public live AI, implement and verify server-enforced access control, abuse protection, per-caller and global usage limits, project spend controls and safe operational monitoring. Request size limits and disabled browser buttons do not provide rate limiting. See [security controls and WAF verification](SECURITY.md).

## Portfolio UI

The MUI workspace keeps its existing processing and AI hooks. Source navigation adds a direct page selector and an in-session return to the originating result tab. Accessible status regions announce processing and AI completion. The source reader keeps extracted text escaped and scrollable. Next.js generates the favicon and social image from shared brand colours without external asset requests or changes to the API contracts.
