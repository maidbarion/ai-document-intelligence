# AI Document Intelligence

A portfolio workspace for reviewing PDFs with structured summaries, evidence and document-grounded questions. The intended audience includes financial services analysts, reviewers and engineering teams evaluating document intelligence workflows.

## Current status

Milestone 02 adds PDF upload and drag-and-drop, server-side validation, and page-by-page source text. The workspace shows the filename, file size, page count and extracted character count. Use **Replace PDF** or **Remove document** to change the active file.

Choose a text-based PDF up to 4 MiB, 20 pages and 60,000 extracted characters, or select **Try sample document** to process the three-page synthetic Northstar Financial Services FY2025 summary through the same API.

Executive summaries, structured key information, evidence-linked Q&A and public Vercel deployment are planned.

## Technology

Next.js App Router, React, strict TypeScript, Material UI with Emotion, Zod, pdf-parse, ESLint and Vitest.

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

## Project documentation

- [Product and acceptance criteria](docs/PRODUCT.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Decision log](docs/DECISIONS.md)
- [Milestones and verification](docs/PROGRESS.md)