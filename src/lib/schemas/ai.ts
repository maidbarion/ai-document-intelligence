import { z } from 'zod';
import { MAX_CHARACTERS, MAX_PAGES, processedDocumentSchema } from './document';

export const MAX_QUESTION_LENGTH = 1_000;
export const DEFAULT_AI_CONTEXT_LIMIT = 40_000;

export const analysisRequestSchema = z.strictObject({ document: processedDocumentSchema });
export const questionRequestSchema = analysisRequestSchema.extend({
  question: z.string().max(MAX_QUESTION_LENGTH).trim().min(1),
});

export const evidenceSchema = z.object({
  pageNumber: z.number().int().min(1).max(MAX_PAGES),
  quote: z.string().min(1).max(360),
});

const citedClaimSchema = z.object({
  text: z.string().min(1).max(600),
  evidence: z.array(evidenceSchema).min(1).max(3),
});

export const financialFactSchema = z.object({
  label: z.string().min(1).max(100),
  value: z.string().min(1).max(240),
  unit: z.string().min(1).max(60).nullable(),
  evidence: evidenceSchema,
});

export const analysisSchema = z.object({
  summary: z.object({
    overview: citedClaimSchema,
    keyPoints: z.array(citedClaimSchema).max(6),
    risks: z.array(citedClaimSchema).max(4),
  }),
  facts: z.array(financialFactSchema).max(16),
});

const questionResultShape = z.object({
  outcome: z.enum(['answered', 'insufficient_evidence']),
  answer: z.string().min(1).max(1500).nullable(),
  sources: z.array(evidenceSchema).max(5),
});

export const questionResultSchema = questionResultShape.refine(({ outcome, answer, sources }) =>
  outcome === 'answered' ? Boolean(answer?.trim()) && sources.length > 0 : answer === null && sources.length === 0,
);

export const usageSchema = z.object({
  inputTokens: z.number().int().nonnegative(),
  outputTokens: z.number().int().nonnegative(),
}).nullable();

export const aiErrorCodeSchema = z.enum([
  'INVALID_REQUEST', 'CONTEXT_LIMIT', 'AI_DISABLED', 'AI_NOT_CONFIGURED', 'INVALID_CONFIGURATION',
  'PROVIDER_ACCOUNT', 'MODEL_UNAVAILABLE', 'RATE_LIMITED', 'TIMEOUT', 'UPSTREAM_FAILURE',
  'REFUSED', 'INCOMPLETE_OUTPUT', 'INVALID_OUTPUT', 'INVALID_EVIDENCE', 'INTERNAL_ERROR',
]);

export const aiFailureSchema = z.object({
  success: z.literal(false),
  error: z.object({ code: aiErrorCodeSchema, message: z.string().max(300), retryable: z.boolean() }),
});

export const analysisResponseSchema = z.discriminatedUnion('success', [
  z.object({ success: z.literal(true), result: analysisSchema, usage: usageSchema }),
  aiFailureSchema,
]);

export const questionResponseSchema = z.discriminatedUnion('success', [
  z.object({ success: z.literal(true), result: questionResultSchema, usage: usageSchema }),
  aiFailureSchema,
]);

export const aiStatusSchema = z.discriminatedUnion('available', [
  z.object({ available: z.literal(true), maxCharacters: z.number().int().min(1).max(MAX_CHARACTERS) }),
  z.object({ available: z.literal(false), message: z.string().max(300) }),
]);

export type Evidence = z.infer<typeof evidenceSchema>;
export type AiErrorCode = z.infer<typeof aiErrorCodeSchema>;
export type AiStatus = z.infer<typeof aiStatusSchema>;
export type Analysis = z.infer<typeof analysisSchema>;
export type QuestionResult = z.infer<typeof questionResultSchema>;
export type Usage = z.infer<typeof usageSchema>;
