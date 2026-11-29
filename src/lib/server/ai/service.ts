import 'server-only';

import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import { z } from 'zod';
import { analysisSchema, questionResultSchema, usageSchema } from '@/lib/schemas/ai';
import type { ProcessedDocument } from '@/lib/schemas/document';
import { AI_LIMITS, createAiClient, getAiConfig } from './client';
import { AiError } from './errors';
import { verifyEvidence } from './evidence';
import { analysisPrompt, documentContext, questionPrompt } from './prompts';

function translateProviderError(error: unknown): AiError {
  if (error instanceof AiError) return error;
  if (error instanceof z.ZodError || error instanceof SyntaxError) return new AiError('INVALID_OUTPUT');
  if (error instanceof OpenAI.APIConnectionTimeoutError) return new AiError('TIMEOUT');
  if (error instanceof OpenAI.APIConnectionError) return new AiError('UPSTREAM_FAILURE');
  if (!(error instanceof OpenAI.APIError)) return new AiError('INTERNAL_ERROR');
  if (['insufficient_quota', 'billing_hard_limit_reached'].includes(error.code ?? '') || error.status === 401 || error.status === 402 || error.status === 403) {
    return new AiError('PROVIDER_ACCOUNT');
  }
  if (error.status === 429) return new AiError('RATE_LIMITED');
  if (error.status === 408 || error.status === 504) return new AiError('TIMEOUT');
  if (error.status === 400 || error.status === 404) return new AiError('MODEL_UNAVAILABLE');
  return new AiError('UPSTREAM_FAILURE');
}

async function generate<T extends z.ZodType>(
  document: ProcessedDocument,
  options: { schema: T; name: string; instructions: string; maxTokens: number; signal: AbortSignal; question?: string },
) {
  const { apiKey, model, maxCharacters } = getAiConfig();
  if (document.characterCount > maxCharacters) {
    throw new AiError('CONTEXT_LIMIT', `This document exceeds the ${maxCharacters.toLocaleString('en-AU')}-character AI limit. Upload a shorter PDF.`);
  }

  try {
    const response = await createAiClient(apiKey).responses.parse({
      model,
      instructions: options.instructions,
      input: documentContext(document.pages, options.question),
      text: { format: zodTextFormat(options.schema, options.name) },
      max_output_tokens: options.maxTokens,
      store: false,
      truncation: 'disabled',
    }, { signal: options.signal });

    if (response.output.some((item) => item.type === 'message' &&
        item.content.some((content) => content.type === 'refusal'))) throw new AiError('REFUSED');
    if (response.status === 'incomplete') throw new AiError('INCOMPLETE_OUTPUT');
    if (response.status !== 'completed') throw new AiError('UPSTREAM_FAILURE');

    const output = options.schema.safeParse(response.output_parsed);
    if (!output.success) throw new AiError('INVALID_OUTPUT');
    const usage = usageSchema.safeParse(response.usage ? {
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
    } : null);

    return { result: output.data, usage: usage.success ? usage.data : null };
  } catch (error) {
    throw translateProviderError(error);
  }
}

export async function analyzeDocument(document: ProcessedDocument, signal: AbortSignal) {
  const output = await generate(document, {
    schema: analysisSchema, name: 'financial_analysis_v1', instructions: analysisPrompt, maxTokens: AI_LIMITS.analysisOutputTokens, signal,
  });
  const { summary, facts } = output.result;
  verifyEvidence(document.pages, [
    ...[summary.overview, ...summary.keyPoints, ...summary.risks].flatMap(({ evidence }) => evidence),
    ...facts.map(({ evidence }) => evidence),
  ]);
  return output;
}

export async function askDocument(document: ProcessedDocument, question: string, signal: AbortSignal) {
  const output = await generate(document, {
    schema: questionResultSchema, name: 'document_answer_v1', instructions: questionPrompt, maxTokens: AI_LIMITS.questionOutputTokens, signal, question,
  });
  verifyEvidence(document.pages, output.result.sources);
  return output;
}
