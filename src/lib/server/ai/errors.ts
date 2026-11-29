import 'server-only';

import type { AiErrorCode } from '@/lib/schemas/ai';

const errors = {
  INVALID_REQUEST: [400, 'Send a valid processed document and, when asking a question, use 1–1,000 characters.', false],
  CONTEXT_LIMIT: [413, 'This document exceeds the AI context limit. Upload a shorter PDF.', false],
  AI_DISABLED: [503, 'Live AI is disabled on this deployment. You can still inspect source text.', false],
  AI_NOT_CONFIGURED: [503, 'Live AI is unavailable. Set OPENAI_API_KEY on the local server and restart it.', false],
  INVALID_CONFIGURATION: [503, 'Live AI settings are invalid. Check the server environment and restart it.', false],
  PROVIDER_ACCOUNT: [503, 'OpenAI could not authorise this request. Check the server API key and project billing.', false],
  MODEL_UNAVAILABLE: [503, 'The configured OpenAI model is unavailable or incompatible. Check OPENAI_MODEL and project access.', false],
  RATE_LIMITED: [429, 'OpenAI is rate limiting requests. Wait a moment and retry.', true],
  TIMEOUT: [504, 'OpenAI took too long to respond. Retry or use a shorter document.', true],
  UPSTREAM_FAILURE: [502, 'OpenAI could not complete the request. Try again shortly.', true],
  REFUSED: [422, 'The model declined this request. Try rephrasing the question or using a different document.', false],
  INCOMPLETE_OUTPUT: [502, 'The model returned an incomplete result. Retry or use a shorter document.', true],
  INVALID_OUTPUT: [502, 'The model returned an unexpected result format. Please retry.', true],
  INVALID_EVIDENCE: [502, 'The model cited evidence that could not be matched to the source pages. Please retry.', true],
  INTERNAL_ERROR: [500, 'The AI request failed. Please retry.', true],
} satisfies Record<AiErrorCode, [number, string, boolean]>;

export class AiError extends Error {
  constructor(
    readonly code: AiErrorCode,
    readonly publicMessage = errors[code][1],
  ) {
    super(code);
  }

  get status() { return errors[this.code][0]; }
  get retryable() { return errors[this.code][2]; }
}
