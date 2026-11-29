# Security and production readiness

## Application controls

- PDF uploads use one multipart file, a 4 MiB file maximum, and a 4 MiB plus 64 KiB multipart body maximum. The handler counts actual streamed bytes before multipart parsing, independently of the declared Content-Length. File type and signature checks precede PDF parsing. Extraction requires usable text, at most 20 pages and 60,000 characters, and contiguous page numbers. Signature validation does not establish that a file is harmless.
- AI requests use shared Zod schemas, a 400 KiB JSON body limit, the validated 20-page document contract and a 1,000-character question maximum. The context limit defaults to 40,000 extracted characters and can be set up to 60,000. Oversized context is rejected without sending a partial document. The server selects the model, output budgets, credentials and instructions. Unknown top-level request fields are rejected.
- The server-only OpenAI client defaults to `gpt-6-luna`, a 30-second SDK timeout, and zero automatic retries. Responses API output budgets are 8,000 tokens for analysis and 3,000 for Q&A, including model reasoning. Larger budgets give structured outputs more room and increase maximum per-call consumption. Completion and cost depend on the document and model. The UI offers manual retry for transient errors, including provider limits and non-JSON firewall 429 responses. Billing and quota failures surface as configuration errors without automatic retries.
- The application sends only extracted page text and any question to OpenAI, with `store: false`. These requests are stateless, so response storage is unnecessary. OpenAI still receives and processes this data, and its applicable retention and abuse-monitoring policies apply. Document and AI results stay in browser memory. Application diagnostics contain only operation names and safe error codes. The SDK logger is disabled. Keep platform logging and analytics from recording bodies, questions, PDF content, authorization headers or full prompts. [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data)
- Prompt instructions are separate from untrusted page and question data. Structured output validation and quote matching reject malformed results and unsupported page references. A matching quote confirms passage presence. It cannot establish that a generated interpretation or calculation is correct. The app renders extracted and generated text as escaped React text.
- Production sends `nosniff`, frame denial, no-referrer and a permissions policy that disables camera, microphone and geolocation. The baseline CSP restricts base URLs, embedding, plugins and form targets. It leaves script and style policies unset so Next.js hydration and Emotion style injection continue to work. It does not provide script-level XSS containment. A stricter policy requires report-only evaluation, nonce or hash design, and browser tests. HTTPS and HSTS are deployment responsibilities. The app adds no custom CORS, CSRF or origin restrictions. API responses from the document and AI handlers, including errors, use `Cache-Control: no-store`. Platform-generated responses can have their own headers. [Next.js CSP guidance](https://nextjs.org/docs/app/guides/content-security-policy)

## Credential and dependency audit

`OPENAI_API_KEY` is read only by the server-only client module. Git ignores local dotenv files and tracks the blank `.env.example`. A filename-only scan of matches in the tracked snapshot found no obvious key or private-key pattern. The reachable history filename check found only `.env.example` among the checked dotenv and key paths. This does not rule out secrets in other files, unreachable history, forks, logs or deployment artifacts. Investigate and rotate a suspected exposed credential before considering history remediation.

The current lockfile returned zero reported advisories from `npm audit --json` during this milestone. Keep lockfile-based installs and rerun the advisory check before release. Prioritise targeted fixes for affected packages, especially Next.js and the PDF.js/native canvas chain. An advisory scan cannot detect unknown vulnerabilities.

## Vercel WAF setup and verification

These controls require dashboard configuration. They have not been applied or verified. Keep the hosted AI gate enabled while configuring them.

1. Open the Vercel project, then **Firewall → Configure → New Rule**. Match **Method equals POST** and match **Request Path** against the relevant routes. On plans with one rate-limit rule, use **Is any of** with all three paths. Where the plan allows, use separate upload and AI rules so their thresholds can differ. Check that existing bypasses, aliases and path variants cannot reach the handlers without the intended rule.
2. Set **Then** to **Rate Limit**, choose **Fixed Window** with IP as the counting key, and set the window and threshold for expected traffic and the project budget. These counters are per region and shared IPs can group multiple users. They do not enforce per-user quotas or a global spending ceiling.
3. Use the **Log** follow-up action in a controlled preview to check matching traffic. Then select **Too Many Requests (429)** as the action, save, review and publish the rule for the intended environment. Confirm that the `GET /api/analyze` availability probe and ordinary page traffic stay outside the POST rule.
4. On a preview you control, temporarily use a low threshold. Submit synthetic requests below and just above it. Confirm the excess response is HTTP 429, the Firewall overview attributes it to the intended rule, and the application does not invoke an expensive handler for a blocked request. Verify the browser shows wait-and-retry feedback for an upload 429 and accepts retry after the window resets. AI can stay disabled while verifying the POST matches and 429 responses. The AI browser fallback is covered by mocked UI tests. Restore the intended threshold.

| Request | Exposure |
| --- | --- |
| `POST /api/documents/process` | Multipart buffering, PDF parsing, CPU and memory |
| `POST /api/analyze` | Summary and fact extraction when live AI is separately enabled |
| `POST /api/ask` | Document Q&A when live AI is separately enabled |

[Vercel WAF rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) · [Rule configuration reference](https://vercel.com/docs/vercel-firewall/vercel-waf/rule-configuration)

## Remaining deployment risks and controls

The byte caps limit what the app reads per request. They do not cap parser CPU, decompressed PDF complexity, slow uploads, concurrent requests or total spend. Vercel can reject bodies before they reach the app. Verify platform payload limits, function duration and memory, and near-limit multipart uploads on the intended deployment. For self-hosting, apply upstream body, timeout and concurrency controls. No process-local rate limiter is used. [Vercel Function limits](https://vercel.com/docs/functions/limitations)

Production and Vercel live AI default off. Use the explicit opt-in only on a protected deployment after following the [Vercel setup](DEPLOYMENT.md). Before enabling hosted live AI, require server-enforced access and usage controls in addition to the WAF. Use a dedicated OpenAI project and scoped key with model and rate limits, spend alerts and enforced project spend limits where available. Check whether enforcement is enabled and account for reporting delay. Verify the gateway and project controls without logging user data. [OpenAI project limits](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform)
