import 'server-only';

import OpenAI from 'openai';
import { DEFAULT_AI_CONTEXT_LIMIT } from '@/lib/schemas/ai';
import { MAX_CHARACTERS } from '@/lib/schemas/document';
import { AiError } from './errors';

export const AI_LIMITS = {
  timeoutMs: 30_000,
  maxRetries: 0,
  analysisOutputTokens: 8_000,
  questionOutputTokens: 3_000,
} as const;

export function getAiConfig() {
  const requiresOptIn = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1' || Boolean(process.env.VERCEL_ENV);
  if (requiresOptIn && process.env.ENABLE_LIVE_AI !== 'true') throw new AiError('AI_DISABLED');
  const apiKey = process.env.OPENAI_API_KEY?.trim();
  if (!apiKey) throw new AiError('AI_NOT_CONFIGURED');

  const model = process.env.OPENAI_MODEL?.trim() || 'gpt-6-luna';
  const setting = process.env.OPENAI_MAX_CONTEXT_CHARACTERS?.trim();
  const maxCharacters = setting ? Number(setting) : DEFAULT_AI_CONTEXT_LIMIT;
  if (!/^[\w][\w.:\-]{0,127}$/.test(model) || (setting && !/^\d+$/.test(setting)) ||
      !Number.isInteger(maxCharacters) || maxCharacters < 1 || maxCharacters > MAX_CHARACTERS) {
    throw new AiError('INVALID_CONFIGURATION');
  }

  return { apiKey, model, maxCharacters };
}

export function createAiClient(apiKey: string) {
  return new OpenAI({ apiKey, baseURL: 'https://api.openai.com/v1', timeout: AI_LIMITS.timeoutMs, maxRetries: AI_LIMITS.maxRetries, logLevel: 'off' });
}
