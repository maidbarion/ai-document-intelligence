# Vercel deployment

## Enable live AI on a protected deployment

Deploy the revision that reads `ENABLE_LIVE_AI`. Hosted AI stays disabled by default. Ordinary local `npm run dev` continues to use the existing OpenAI configuration.

1. Open the Vercel project and select **Security → Deployment Protection**. To enable live AI on a private production deployment, enable **Vercel Authentication → All Deployments**. This requires authorised visitors to sign in and also protects the production domain. For a public document-processing demo, leave live AI disabled on Production and use a protected Preview for live AI. Check for protection exceptions and confirm that signed-out requests to the target domain and AI routes are blocked. [Vercel production protection](https://vercel.com/changelog/protect-production-deployments-for-free-on-every-plan)
2. Go to **Firewall → Configure** and configure the POST rate-limit rules for `/api/documents/process`, `/api/analyze`, and `/api/ask`. Verify the rules before enabling AI. Set a dedicated OpenAI project's model and rate limits, spend alerts, and spending enforcement where available. [WAF and usage checklist](SECURITY.md)
3. Go to **Settings → Environment Variables**. Scope the entries to **Production** for the private production deployment, or **Preview** for the protected test deployment. Keep any public environment off.

| Variable | Value |
| --- | --- |
| `ENABLE_LIVE_AI` | `true` exactly. Omit it or set `false` to keep hosted live AI off. |
| `OPENAI_API_KEY` | Required. Add the OpenAI project key as a sensitive server variable. |
| `OPENAI_MODEL` | Optional. Omit for `gpt-6-luna` or set an accessible Responses model with Structured Outputs. |
| `OPENAI_MAX_CONTEXT_CHARACTERS` | Optional. Omit for `40000`. Valid range is `1`–`60000`. |

4. Deploy the updated revision or redeploy it from **Deployments → ⋯ → Redeploy**. Environment changes apply to new deployments. [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables)
5. As an authorised user, open `/api/analyze` and confirm `available: true`. This checks local configuration without contacting OpenAI. Load the synthetic sample and run analysis and one question to verify provider access, billing and citations. These calls can incur charges. Confirm a signed-out browser still lacks access.

To disable live AI, remove the flag or change it to `false` and redeploy. The flag controls this deployment's availability. Access restrictions and usage controls are independently configured.
