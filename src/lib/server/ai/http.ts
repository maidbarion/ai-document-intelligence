import 'server-only';

import { aiFailureSchema, aiStatusSchema, analysisRequestSchema, analysisResponseSchema, questionRequestSchema, questionResponseSchema } from '@/lib/schemas/ai';
import { getAiConfig } from './client';
import { AiError } from './errors';
import { analyzeDocument, askDocument } from './service';

// 60,000 document code units can each occupy up to six bytes when JSON-escaped.
const MAX_REQUEST_BYTES = 400 * 1024;
const headers = { 'Cache-Control': 'no-store' };

async function readJson(request: Request): Promise<unknown> {
  if (!/^application\/json(?:\s*;|$)/i.test(request.headers.get('content-type') ?? '') || !request.body) {
    throw new AiError('INVALID_REQUEST');
  }
  if (Number(request.headers.get('content-length')) > MAX_REQUEST_BYTES) throw new AiError('CONTEXT_LIMIT');
  const reader = request.body.getReader();
  const decoder = new TextDecoder('utf-8', { fatal: true });
  let size = 0;
  let body = '';
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_REQUEST_BYTES) {
        void reader.cancel().catch(() => {});
        throw new AiError('CONTEXT_LIMIT');
      }
      body += decoder.decode(value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } catch (error) {
    if (error instanceof AiError) throw error;
    throw new AiError('INVALID_REQUEST');
  } finally {
    reader.releaseLock();
  }
}

export function aiStatus() {
  try {
    const { maxCharacters } = getAiConfig();
    return Response.json(aiStatusSchema.parse({ available: true, maxCharacters }), { headers });
  } catch (error) {
    const message = error instanceof AiError ? error.publicMessage : 'Live AI configuration could not be checked.';
    return Response.json(aiStatusSchema.parse({ available: false, message }), { headers });
  }
}

export async function handleAiRequest(request: Request, operation: 'analysis' | 'question') {
  try {
    // Gate provider access before reading document contents.
    getAiConfig();
    const body = await readJson(request);
    if (operation === 'analysis') {
      const parsed = analysisRequestSchema.safeParse(body);
      if (!parsed.success) throw new AiError('INVALID_REQUEST');
      const payload = await analyzeDocument(parsed.data.document, request.signal);
      return Response.json(analysisResponseSchema.parse({ success: true, ...payload }), { headers });
    }
    const parsed = questionRequestSchema.safeParse(body);
    if (!parsed.success) throw new AiError('INVALID_REQUEST');
    const payload = await askDocument(parsed.data.document, parsed.data.question, request.signal);
    return Response.json(questionResponseSchema.parse({ success: true, ...payload }), { headers });
  } catch (error) {
    const safe = error instanceof AiError ? error : new AiError('INTERNAL_ERROR');
    if (safe.status >= 500 || safe.status === 429) console.warn('[ai]', { operation, code: safe.code });
    const result = aiFailureSchema.parse({
      success: false,
      error: { code: safe.code, message: safe.publicMessage, retryable: safe.retryable },
    });
    return Response.json(result, { headers, status: safe.status });
  }
}
