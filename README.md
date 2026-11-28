# AI Document Intelligence

A portfolio workspace for reviewing PDFs with structured summaries, evidence and document-grounded questions. The intended audience includes financial services analysts, reviewers and engineering teams evaluating document intelligence workflows.

## Current status

Milestone 01 implements the responsive application shell, Material UI theme and four analysis views with empty states. The PDF and sample controls are disabled.

The planned MVP adds validated PDF upload and drag-and-drop, page-preserving text extraction, executive summaries, structured key information, evidence-linked Q&A and a synthetic sample on Vercel.

## Technology

Next.js App Router, React, strict TypeScript, Material UI with Emotion, Zod for planned contracts, ESLint and Vitest.

## Local development

Use Node.js 24 and npm. No credentials are required for the foundation.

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