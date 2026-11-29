# Vercel deployment

The public demo is available. A read-only check on 29 November 2026 confirmed the workspace, synthetic PDF and configuration probe. The probe reports AI available. Verify protection of the POST routes before treating that as permission to expose live AI. Hosted upload, provider calls and dashboard protections remain unverified. [Public demo](https://ai-document-intelligence-one.vercel.app) · [Verification record](PROGRESS.md#hosted-observation-on-29-november-2026)

## Build and runtime

1. In the Vercel project, open **Settings → Build and Deployment**. Use the **Next.js** preset, the repository root and **Node.js 24.x**. The package manifest already pins the Node major version. Keep the standard Next.js build output and use `npm ci` if overriding the install command. Preserve optional dependencies so npm can install the native canvas binding for the build platform. [Vercel Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
2. Validate the release candidate locally with `npm ci`, `npm run lint`, `npm run typecheck`, `npm run test` and `npm run build`. The build and tests need no OpenAI key. Review the Vercel build logs for runtime selection, missing native dependencies or function size warnings.
3. Use the Git integration to build a Preview from the release candidate branch. After preview checks pass, deploy the reviewed revision from the configured Production branch. Confirm the deployed commit in **Deployments**. For environment-only changes, select the intended revision and choose **⋯ → Redeploy**. Environment changes apply to new deployments. [Managing deployments](https://vercel.com/docs/deployments/managing-deployments) · [Environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables)

The three API routes run on Node.js. PDF extraction uses the existing externalized PDF parser, worker and platform-specific canvas packages. The AI routes each request a 60-second function duration around the SDK's 30-second timeout. The PDF route uses the project's function default. Check the effective duration, function size and memory in the target deployment. A platform timeout can still return its own error. The application caps uploads at 4 MiB plus 64 KiB of multipart overhead, within Vercel's documented default 4.5 MB payload allowance. Confirm the effective limit with a near-limit synthetic PDF in Preview. [Vercel Function limits](https://vercel.com/docs/functions/limitations) · [Function duration configuration](https://vercel.com/docs/functions/configuring-functions/duration)

## Environment variables and access

In **Settings → Environment Variables**, scope each value to the intended deployment environment. PDF-only deployments and production builds require no OpenAI configuration. Use a protected Preview for live AI while keeping a public Production demo PDF-only. For private Production, enable **Security → Deployment Protection → Vercel Authentication → All Deployments**. Check that the target domain and API routes block signed-out requests and that no protection exception applies. [Vercel production protection](https://vercel.com/changelog/protect-production-deployments-for-free-on-every-plan)

| Variable | Hosted configuration |
| --- | --- |
| `ENABLE_LIVE_AI` | Defaults off. Set exactly `true` after verifying access and usage controls in the target environment. |
| `OPENAI_API_KEY` | Required only for live AI. Add as a sensitive server variable from the dedicated OpenAI project. |
| `OPENAI_MODEL` | Optional. Defaults to `gpt-6-luna`. Use an accessible Responses model supporting Structured Outputs. |
| `OPENAI_MAX_CONTEXT_CHARACTERS` | Optional. Defaults to `40000`. Valid integer range is `1`–`60000`. |

Next.js and Vercel supply `NODE_ENV`, `VERCEL` and `VERCEL_ENV`. Set project model access, rate limits, spend alerts and spending enforcement where available before enabling hosted AI. A successful availability probe confirms runtime configuration shape. The synthetic live smoke verifies model access and billing. [OpenAI project settings](https://help.openai.com/en/articles/9186755-managing-projects-in-the-api-platform)

## Firewall

In **Firewall → Configure → New Rule**, match **Method equals POST** and **Request Path** for `/api/documents/process`, `/api/analyze` and `/api/ask`. Use **Is any of** to combine paths when the plan permits only one rate-limit rule. Match the desired environment, use **Rate Limit → Fixed Window**, choose an IP counting key, and set thresholds based on expected traffic and spend. Observe matches with the Log action in Preview, then publish with the **Too Many Requests (429)** follow-up action. Validate all routes, aliases and protection exceptions. Leave the GET availability probe outside the rule. [Vercel WAF rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) · [Detailed verification](SECURITY.md#vercel-waf-setup-and-verification)

## Preview and production smoke checks

- Load the page at desktop and phone widths. Confirm styling, hydration and the sample PDF picker work.
- Process the synthetic sample. Expect three pages and preserve the source page boundaries. Verify HTTP 200 and `Cache-Control: no-store` on the POST response. Send an invalid multipart request and check the safe error and the same cache policy. Upload a valid synthetic PDF near 4 MiB, and verify an over-limit upload is rejected.
- For PDF-only mode, `GET /api/analyze` should report `available: false`. Both AI POST routes should return `503 AI_DISABLED` when they reach the application. For protected live AI, confirm the unauthenticated request is blocked and an authorised GET reports `available: true`.
- With explicit permission to incur API charges, analyse the synthetic sample and ask about its reported revenue. Check `Cache-Control: no-store`, verify a citation against the referenced page, and check the insufficient-evidence result. Use synthetic data only.
- On a controlled Preview, cross a temporary low WAF threshold using synthetic requests. Confirm HTTP 429, the firewall event and the retry message. Restore the intended threshold. Check runtime logs for native binding or worker errors and verify they contain no request bodies or credentials.

## Rollback and disabling live AI

For a bad release, use **Deployments → ⋯ → Instant Rollback** on an eligible known-good production deployment. Verify the production domain and repeat the relevant smoke checks. Instant Rollback redirects to an existing build with its original environment configuration. For an AI issue alone, remove `ENABLE_LIVE_AI` or change it to `false` and redeploy. Confirm the availability probe and both AI POST gates on the new deployment. Keep older AI-enabled deployment URLs protected and check the WAF and access rules independently of rollback. [Vercel rollback guide](https://vercel.com/docs/deployments/rollback-production-deployment) · [Deployment promotion and environment behavior](https://vercel.com/docs/deployments/promoting-a-deployment)
