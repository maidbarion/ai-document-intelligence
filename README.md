# AI Document Intelligence

A portfolio workspace for reviewing PDFs with structured summaries, evidence and document-grounded questions. The intended audience includes financial services analysts, reviewers and engineering teams evaluating document intelligence workflows.

## Current status

Milestone 02 adds PDF upload and drag-and-drop, server-side validation, and page-by-page source text. The workspace shows the filename, file size, page count and extracted character count. Use **Replace PDF** or **Remove document** to change the active file.

Choose a text-based PDF up to 4 MiB, 20 pages and 60,000 extracted characters, or select **Try sample document** to process the three-page synthetic Northstar Financial Services FY2025 summary through the same API.

Milestone 03 adds live executive summaries, structured financial facts and document-grounded Q&A. The application checks that each quote occurs on the cited page. Review the source page when relying on a generated interpretation. Milestone 04A hardens request limits, production response headers and AI cost controls. Hosted live AI and dashboard WAF configuration remain pending deployment work.

## Technology

Next.js App Router, React, strict TypeScript, Material UI with Emotion, Zod, pdf-parse, the official OpenAI SDK, ESLint and Vitest.

## Local development

Use Node.js 24 and npm. No credentials are required for document processing.

```powershell
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000).

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check TypeScript without emitting JavaScript |
| `npm run test` | Run Vitest once |

## Local live AI setup

Copy the missing settings from `.env.example` into your ignored `.env.local`. Set `OPENAI_API_KEY` to a key for an OpenAI project with billing and model access. `OPENAI_MODEL` defaults to `gpt-6-luna`. `OPENAI_MAX_CONTEXT_CHARACTERS` defaults to 40,000 and accepts an integer from 1 to 60,000. Restart `npm run dev` after changes. Hosted live AI is off by default. See the [protected Vercel setup](docs/DEPLOYMENT.md) to enable it.

### Optional live smoke test

This procedure makes billable API requests. The ordinary test suite uses mocked transport and requires no key.

1. Start the development server locally with the AI configuration above.
2. Choose **Try sample document**, then **Analyze document**. Check the overview, risk evidence and FY2025 revenue in **Key information**.
3. In **Ask document**, ask “What was the reported revenue?” Follow a citation to page 1 and compare the quote with the source text.
4. Ask “Who audited the report?” Check for the insufficient-evidence message. Replace or remove the sample and confirm the prior results disappear.
5. If AI is unavailable, check the server setup, project billing and model access. The source text should remain usable.

AI requests send extracted text and questions to OpenAI. Raw PDFs are processed locally by the application server. Use synthetic material for the smoke test. Token counts reflect provider usage and do not estimate charges.

## Project documentation

- [Product and acceptance criteria](docs/PRODUCT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Decision log](docs/DECISIONS.md)
- [Milestones and verification](docs/PROGRESS.md)
- [Security boundaries and Vercel WAF setup](docs/SECURITY.md)