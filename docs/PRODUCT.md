# Product

AI Document Intelligence helps an analyst or reviewer understand one PDF and trace findings to source pages. The application implements single-PDF processing and page-by-page source inspection. When enabled, AI adds executive summaries, structured financial facts and document-grounded questions. A public Vercel demo is published. The [verification record](PROGRESS.md) distinguishes the confirmed public pages from hosted workflow and protection checks.

## MVP acceptance criteria

| Capability | Acceptance criterion |
| --- | --- |
| Single PDF upload | Selecting or dropping one PDF starts extraction. A multi-file drop is rejected with an explanation. |
| Validation | Invalid, unreadable or over-limit files receive actionable errors. Boundary tests cover each limit and the first value over it. |
| Page-aware extraction | A synthetic multi-page fixture returns text associated with its original one-based page numbers, including after a blank page. |
| Executive summary | An extracted document can produce a concise summary grounded in the document evidence. |
| Key information | Results show the reporting entity, periods and financial metrics when supported. Values preserve source wording and unknown units are empty. Findings and risks appear in the summary. |
| Document Q&A | Users can submit a natural-language question and receive an evidence-backed answer. Questions lacking evidence return a clear insufficient-evidence state. |
| Evidence | Quotations resolve to text on the referenced original page. Invalid page numbers and mismatched quotations fail validation. |
| Synthetic sample | The sample control sends the synthetic Northstar PDF through the upload endpoint and opens its extracted source pages. |
| Accessible responsive UI | Keyboard users can operate the workspace with visible focus. The layout reflows at phone widths without page-level horizontal overflow. |
| Interface states | Empty, loading, success and error states are distinguishable. Recoverable failures provide a retry where appropriate. |
| Public Vercel deployment | The public URL serves the synthetic demo. Live AI remains protected. |

## Implemented limits

- Maximum PDF size of 4 MiB (4,194,304 bytes)
- Maximum document length of 20 pages
- Maximum extracted text length of 60,000 characters
- AI context default of 40,000 extracted characters, configurable up to the document maximum
- Maximum question length of 1,000 characters

## Out of scope

Authentication, persistent document storage, multi-document analysis, a vector database, a complex RAG pipeline, OCR, autonomous agents and MCP integrations.
## Portfolio workspace

The workspace introduces document extraction, structured financial analysis and grounded Q&A together. The fictional Northstar report provides a complete sample without a customer PDF. Visitors can inspect source pages directly, follow a citation and return to the associated result tab. Unsupported answers explain the evidence gap. The interface identifies what stays in tab memory, when extracted text is sent to OpenAI, and the need to review AI interpretations before relying on them.
