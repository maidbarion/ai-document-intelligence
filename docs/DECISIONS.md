# Architectural decisions

| Decision | Status | Rationale and trade-offs |
| --- | --- | --- |
| Use one full-stack Next.js application | Accepted. App Router shell implemented. | A single project keeps UI and API contracts together and simplifies deployment. Runtime and scaling choices follow the hosting platform. |
| Use Material UI | Implemented | Components and theme tokens support consistent presentation and keyboard interaction. Emotion requires App Router SSR integration. |
| Pass bounded document context directly | Implemented | Small documents can be supplied as context without an indexing system. Model latency and cost grow with document length. |
| Use Structured Outputs and Zod | Implemented | An explicit schema gives the UI predictable data. The server still needs to handle refusals, invalid data and schema evolution. |
| Use stateless endpoints and ephemeral browser state | Implemented for PDF processing and AI | This minimises storage and cleanup requirements. Refreshing loses the session and subsequent requests may resend document context. |
| Validate page-level quotations | Implemented | Reviewers can trace claims to evidence. Text normalisation needs careful testing for whitespace and PDF extraction differences. |
| Publish a synthetic demo and protect live AI | Public demo planned. Hosted live AI defaults off and requires explicit opt-in. | A public demo is easy to evaluate while protected AI limits cost and exposure. Access and abuse controls require a release decision and tests. |
| Use pdf-parse v2 backed by PDF.js | Implemented locally with pdf-parse 2.4.5 | The published worker and CanvasFactory support Node.js and Next.js. Native canvas and worker assets require deployment verification. The parser preserves page boundaries, with text order and spacing dependent on the original PDF. |
| Use GPT-6 Luna by default | Implemented, configurable | Supports Responses and Structured Outputs. The default prioritises latency and throughput. Account access and output quality require an optional local live smoke test. |
| Generate summary and facts together | Implemented | One request sends document context once and returns one usage record. An invalid citation rejects the entire result. |
| Use Vercel WAF for deployment rate limiting | Configuration documented and pending | Edge rules can reject traffic before it reaches handlers. Per-region IP limits reduce bursts. Hosted live AI also requires server-enforced access and usage controls. |
| Apply a baseline production CSP | Implemented | Scope covers framing, base URLs, plugins and form targets. Script and style restrictions need browser-tested Next.js and Emotion integration. |
| Set a 60-second function duration on AI routes | Implemented | The platform budget leaves room for the 30-second provider deadline and application response handling. The PDF route retains the hosting default. Preview limits still need verification. |
