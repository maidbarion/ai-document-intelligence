# Architecture

## Implemented foundation

The Next.js App Router serves a React workspace styled with Material UI and Emotion. The root layout uses Material UI's App Router cache provider for streamed server styles and a client theme provider. The page composes the layout and document components as a Server Component. Analysis tabs hold their selection in local client state. The application builds without AI credentials.

## Planned document pipeline

The browser will hold the active document and results in ephemeral React state. Shared Zod schemas will define browser-safe contracts and infer TypeScript types. Stateless Next.js route handlers will validate incoming data before passing it to server-only PDF extraction or OpenAI services.

```mermaid
flowchart LR
  Upload[Upload PDF] --> Validate[Validate file]
  Validate --> Extract[Extract page text]
  Extract --> Browser[Return document to browser]
  Browser --> Analyse[Generate structured analysis]
  Analyse --> Evidence[Validate citations]
  Evidence --> Render[Render results]
  Render --> Ask[Support document-grounded Q&A]
```

| Proposed endpoint | Responsibility |
| --- | --- |
| `POST /api/documents/extract` | Validate the upload and return extracted text with original page numbers. |
| `POST /api/analyze` | Validate extracted text, generate structured analysis and validate evidence before returning it. |
| `POST /api/ask` | Validate the question and document, then return a grounded answer and validated evidence or an insufficient-evidence result. |

Future route files belong under `src/app/api/documents/extract/route.ts`, `src/app/api/analyze/route.ts` and `src/app/api/ask/route.ts`. Future server services belong in `src/lib/server/pdf/`, `src/lib/server/ai/` and `src/lib/server/validation/`. Synthetic public assets belong in `public/samples/`. These locations are reserved until implementation.

The OpenAI service will use the Responses API and Structured Outputs. A server check will validate the response with Zod and match every quoted passage to its cited page using a defined text normalisation rule. Failed evidence validation must prevent presentation of the affected claim as verified.

## Deployment, security and privacy

Vercel will serve the UI and run stateless Node.js route handlers. Verify function request, memory and runtime limits before accepting the proposed PDF limits. Server-only credentials will live in Vercel environment configuration. The public demo will use synthetic material. Access and cost controls for live AI need implementation and verification before enabling it.

Files, extracted text and questions are untrusted. Enforce input limits and keep document instructions separate from model instructions. Keep document content out of logs and permanent application storage. Communicate the transmission of document text to the AI provider before live use.