# AI Document Intelligence

Review a financial PDF from summary to source. Upload a text-based report or try the fictional Northstar sample, read the extracted pages, and use AI to generate structured financial facts or ask questions with page-linked evidence.

[Live demo](https://ai-document-intelligence-one.vercel.app)

## What you can do

- Upload or drop a PDF up to **4 MiB, 20 pages and 60,000 extracted characters**. Inspect the text directly, even when AI is unavailable.
- Open the three-page Northstar FY2025 synthetic report to explore the workflow without uploading your own file.
- When AI is enabled, generate a cited summary and financial facts, or ask a question. Answers with insufficient evidence say so explicitly.
- Follow a quotation to its source page and return to the result. Remove or replace the document to clear the workspace.

### Source reader

![Mobile source reader showing page three of the synthetic Northstar financial report](docs/screenshots/northstar-source-mobile.png)

Captured from the local production build with the synthetic sample.

## How it works

```mermaid
flowchart LR
  PDF[PDF or synthetic sample] --> Extract[Next.js Node.js PDF route]
  Extract --> Browser[Numbered pages in browser memory]
  Browser --> AI[Next.js analysis and Q&A routes]
  AI --> Provider[OpenAI Responses API]
  Provider --> Check[Validate result and match page quotes]
  Check --> Browser
```

**Stack** · Node.js 24, Next.js App Router 16.4.6, React 19.3, TypeScript 6.0, Material UI 9.6 and Emotion 11, Zod 4.6, pdf-parse 2.4.5 with PDF.js, and OpenAI SDK 7.65.0. Tests use Vitest 5.1 and Testing Library. Vercel hosts the public demo.

## Run locally

Use Node.js 24 and npm.

```sh
git clone https://github.com/maidbarion/ai-document-intelligence.git
cd ai-document-intelligence
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) and select **Try sample document**. PDF processing and the production build require no OpenAI key. To use AI locally, copy the variable names from [`.env.example`](.env.example) into your ignored `.env.local`, set the key, and restart the dev server.

| Variable                        | Purpose                                                                                                           |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `OPENAI_API_KEY`                | Server-only credential required for live AI                                                                       |
| `OPENAI_MODEL`                  | Optional model override. Defaults to `gpt-6-luna`.                                                                |
| `OPENAI_MAX_CONTEXT_CHARACTERS` | Optional context cap. Defaults to `40000`, with an accepted range of `1`–`60000`.                                 |
| `ENABLE_LIVE_AI`                | Server-only opt-in for production or Vercel. Set exactly `true` after verifying hosted access and usage controls. |

```sh
npm run lint
npm run typecheck
npm run test
npm run build
```

Tests use real synthetic PDF parsing and mocked OpenAI transport. Run `npm run start` after building to check the production bundle locally. Use the [deployment runbook](docs/DEPLOYMENT.md#preview-and-production-smoke-checks) for hosted and optional billable AI smoke tests.

## Security, trade-offs and limits

Raw PDFs go to the application server for extraction. AI actions send the extracted text and any question to OpenAI with `store: false`. The app has no accounts or durable document storage. The current document and results stay in browser tab memory and API responses use `Cache-Control: no-store`. Provider processing and applicable retention policies still apply.

Each AI call sends the bounded document in full, which keeps original page numbering and avoids a retrieval index. The trade-off is repeated context cost and a rejection when the document exceeds the AI limit. A matched quotation confirms that the passage appears on the cited page. Verify interpretations and calculations before relying on them. AI output can be inaccurate and does not constitute professional financial advice.

The app handles one text-based PDF at a time. Image-only scans need a text layer, and extraction may misread complex layouts. Priorities for future work are synthetic quality evaluations, hosted access and usage verification, and better support for layouts that appear in real reports.

## Engineering notes

[Architecture](docs/ARCHITECTURE.md) · [Decisions](docs/DECISIONS.md) · [Security](docs/SECURITY.md) · [Deployment](docs/DEPLOYMENT.md) · [Product criteria](docs/PRODUCT.md) · [Verification history](docs/PROGRESS.md)

This is an independent portfolio implementation. Northstar Financial Services and its report are fictional. The [sample generator](scripts/generate-sample.mjs) uses synthetic data.
