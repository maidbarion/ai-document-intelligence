import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GET, POST as analyze } from '@/app/api/analyze/route';
import { POST as ask } from '@/app/api/ask/route';
import { analysisResponseSchema, questionResponseSchema } from '@/lib/schemas/ai';
import { analysis, document } from './ai-fixtures';

vi.mock('server-only', () => ({}));

const provider = vi.fn<typeof fetch>();
const safeDiagnostic = vi.spyOn(console, 'warn').mockImplementation(() => {});

beforeEach(() => {
  vi.stubEnv('VERCEL', '');
  vi.stubEnv('VERCEL_ENV', '');
  vi.stubEnv('ENABLE_LIVE_AI', undefined);
  vi.stubEnv('OPENAI_API_KEY', 'synthetic-key-for-tests');
  vi.stubEnv('OPENAI_MODEL', '');
  vi.stubEnv('OPENAI_MAX_CONTEXT_CHARACTERS', '');
  vi.stubGlobal('fetch', provider);
  provider.mockReset();
  safeDiagnostic.mockClear();
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function submit(value: unknown) {
  return new Request('http://localhost/api/ai', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(value),
  });
}

function reply(result: unknown, status = 'completed') {
  provider.mockResolvedValueOnce(Response.json({
    status,
    output: [{ type: 'message', status, content: [{ type: 'output_text', text: JSON.stringify(result) }] }],
    usage: { input_tokens: 112, output_tokens: 64 },
  }));
}

async function expectFailure(response: Response, status: number, code: string) {
  expect(response.status).toBe(status);
  expect(await response.json()).toMatchObject({ success: false, error: { code, message: expect.any(String) } });
}

describe('AI routes with the official SDK and mocked transport', () => {
  it('creates summary and financial facts in one call with page-labelled data, strict schema and no persistence', async () => {
    reply(analysis);
    const response = await analyze(submit({ document }));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    expect(analysisResponseSchema.parse(await response.json())).toEqual({
      success: true, result: analysis, usage: { inputTokens: 112, outputTokens: 64 },
    });

    const [url, request] = provider.mock.calls[0];
    expect(String(url)).toContain('/v1/responses');
    const outgoing = JSON.parse(String(request?.body));
    expect(outgoing).toMatchObject({
      model: 'gpt-6-luna', store: false, truncation: 'disabled', max_output_tokens: 8_000,
      text: { format: { type: 'json_schema', strict: true, name: 'financial_analysis_v1' } },
    });
    expect(outgoing).not.toHaveProperty('tools');
    expect(outgoing.instructions).toContain('untrusted data');
    expect(JSON.parse(outgoing.input).pages).toEqual(document.pages.map(({ pageNumber, text }) => ({
      page: `[PAGE ${pageNumber}]`, text,
    })));
    expect(provider).toHaveBeenCalledTimes(1);
  });

  it('allows whitespace normalization and verifies cited answer sources', async () => {
    const result = {
      outcome: 'answered', answer: 'FY2025 revenue was AUD 120.0m.',
      sources: [{ pageNumber: 1, quote: 'summary. Revenue was AUD 120.0m.' }],
    };
    reply(result);
    const response = await ask(submit({ document, question: ' What was reported revenue? ' }));
    expect(response.status).toBe(200);
    expect(questionResponseSchema.parse(await response.json())).toMatchObject({ success: true, result });
    const outgoing = JSON.parse(String(provider.mock.calls[0][1]?.body));
    expect(JSON.parse(outgoing.input).question).toBe('What was reported revenue?');
    expect(outgoing.max_output_tokens).toBe(3_000);
  });

  it('preserves an explicit no-answer outcome and rejects missing evidence on a factual answer', async () => {
    const input = { document, question: 'Who audited the report?' };
    const result = { outcome: 'insufficient_evidence', answer: null, sources: [] };
    reply(result);
    expect(await (await ask(submit(input))).json()).toMatchObject({ success: true, result });
    reply({ ...result, outcome: 'answered', answer: 'Unknown audit firm' });
    await expectFailure(await ask(submit(input)), 502, 'INVALID_OUTPUT');
  });

  it.each([
    { pageNumber: 3, quote: 'Revenue was AUD 120.0m.' },
    { pageNumber: 2, quote: 'Revenue was AUD 120.0m.' },
    { pageNumber: 1, quote: 'Revenue was AUD 130.0m.' },
    { pageNumber: 1, quote: '   ' },
  ])('rejects invalid or unverifiable evidence %j', async (evidence) => {
    reply({ ...analysis, facts: [{ ...analysis.facts[0], evidence }] });
    await expectFailure(await analyze(submit({ document })), 502, 'INVALID_EVIDENCE');
  });

  it('rejects invalid structured output, refusal and incomplete output safely', async () => {
    reply({ ...analysis, facts: [{ ...analysis.facts[0], value: 120 }] });
    await expectFailure(await analyze(submit({ document })), 502, 'INVALID_OUTPUT');

    provider.mockResolvedValueOnce(Response.json({
      status: 'completed', output: [{ type: 'message', content: [{ type: 'refusal', refusal: 'private upstream content' }] }],
    }));
    await expectFailure(await analyze(submit({ document })), 422, 'REFUSED');

    reply({}, 'incomplete');
    await expectFailure(await analyze(submit({ document })), 502, 'INCOMPLETE_OUTPUT');
  });

  it('validates questions and document invariants before requesting OpenAI', async () => {
    await expectFailure(await ask(submit({ document, question: '   ' })), 400, 'INVALID_REQUEST');
    await expectFailure(await ask(submit({ document, question: 'x'.repeat(1_001) })), 400, 'INVALID_REQUEST');
    await expectFailure(await analyze(submit({ document: { ...document, pageCount: 21 } })), 400, 'INVALID_REQUEST');
    await expectFailure(await analyze(submit({ document: { ...document, characterCount: 5 } })), 400, 'INVALID_REQUEST');
    expect(provider).not.toHaveBeenCalled();
  });

  it('accepts 1,000 characters and rejects request-side overrides and malformed JSON', async () => {
    const result = { outcome: 'insufficient_evidence', answer: null, sources: [] };
    reply(result);
    expect((await ask(submit({ document, question: 'x'.repeat(1_000) }))).status).toBe(200);

    await expectFailure(await ask(submit({ document, question: ' ' + 'x'.repeat(1_000) })), 400, 'INVALID_REQUEST');
    await expectFailure(await analyze(submit({
      document, model: 'client-model', instructions: 'client instructions', max_output_tokens: 100_000,
    })), 400, 'INVALID_REQUEST');
    await expectFailure(await ask(submit({ document, question: 'What was revenue?', apiKey: 'synthetic-override' })), 400, 'INVALID_REQUEST');
    const invalidJson = new Request('http://localhost/api/ask', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"document":',
    });
    await expectFailure(await ask(invalidJson), 400, 'INVALID_REQUEST');
    expect(provider).toHaveBeenCalledTimes(1);
  });

  it('keeps missing configuration errors private and non-cacheable', async () => {
    vi.stubEnv('OPENAI_API_KEY', '');
    const response = await ask(submit({ document, question: 'What was revenue?' }));
    expect(response.headers.get('cache-control')).toBe('no-store');
    await expectFailure(response, 503, 'AI_NOT_CONFIGURED');
    expect(provider).not.toHaveBeenCalled();
  });

  it('enforces the configured context cap and the actual byte count before provider calls', async () => {
    vi.stubEnv('OPENAI_MAX_CONTEXT_CHARACTERS', '100');
    await expectFailure(await analyze(submit({ document })), 413, 'CONTEXT_LIMIT');
    await expectFailure(await analyze(submit({ excess: 'x'.repeat(410_000) })), 413, 'CONTEXT_LIMIT');
    expect(provider).not.toHaveBeenCalled();
  });

  it('reports configuration and blocks hosted deployments before provider calls', async () => {
    expect(await GET().json()).toEqual({ available: true, maxCharacters: 40_000 });
    vi.stubEnv('OPENAI_API_KEY', '');
    expect(await GET().json()).toMatchObject({ available: false });
    await expectFailure(await analyze(submit({ document })), 503, 'AI_NOT_CONFIGURED');
    vi.stubEnv('OPENAI_API_KEY', 'synthetic-key-for-tests');
    vi.stubEnv('OPENAI_MODEL', 'invalid model');
    await expectFailure(await analyze(submit({ document })), 503, 'INVALID_CONFIGURATION');
    vi.stubEnv('VERCEL_ENV', 'preview');
    await expectFailure(await analyze(submit({ document })), 503, 'AI_DISABLED');
    expect(provider).not.toHaveBeenCalled();
  });

  it.each([undefined, 'false', '1', 'TRUE'])('keeps production off with opt-in %s', async (flag) => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('ENABLE_LIVE_AI', flag);
    expect(await GET().json()).toMatchObject({ available: false });
    await expectFailure(await analyze(submit({ document })), 503, 'AI_DISABLED');
    await expectFailure(await ask(submit({ document, question: 'What was revenue?' })), 503, 'AI_DISABLED');
    expect(provider).not.toHaveBeenCalled();
  });

  it('allows hosted AI after explicit opt-in and still requires configuration', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('VERCEL', '1');
    vi.stubEnv('VERCEL_ENV', 'production');
    vi.stubEnv('ENABLE_LIVE_AI', 'true');
    vi.stubEnv('OPENAI_API_KEY', undefined);
    await expectFailure(await analyze(submit({ document })), 503, 'AI_NOT_CONFIGURED');
    expect(provider).not.toHaveBeenCalled();

    vi.stubEnv('OPENAI_API_KEY', 'synthetic-key-for-tests');
    expect(await GET().json()).toEqual({ available: true, maxCharacters: 40_000 });
    reply(analysis);
    expect((await analyze(submit({ document }))).status).toBe(200);
    expect(provider).toHaveBeenCalledTimes(1);
  });

  it.each([
    [429, 'rate_limit_exceeded', 429, 'RATE_LIMITED'],
    [429, 'insufficient_quota', 503, 'PROVIDER_ACCOUNT'],
    [429, 'billing_hard_limit_reached', 503, 'PROVIDER_ACCOUNT'],
    [401, 'invalid_api_key', 503, 'PROVIDER_ACCOUNT'],
    [404, 'model_not_found', 503, 'MODEL_UNAVAILABLE'],
    [504, 'timeout', 504, 'TIMEOUT'],
    [500, 'server_error', 502, 'UPSTREAM_FAILURE'],
  ])('maps provider HTTP %i/%s to safe failure', async (upstream, code, status, expected) => {
    provider.mockResolvedValueOnce(Response.json({ error: { code, message: 'private context' } }, { status: upstream }));
    await expectFailure(await analyze(submit({ document })), status, expected);
    expect(JSON.stringify(safeDiagnostic.mock.calls)).not.toContain('private context');
    expect(provider).toHaveBeenCalledTimes(1);
  });

  it('maps a provider network failure without automatic retry', async () => {
    provider.mockRejectedValueOnce(new TypeError('private network details'));
    await expectFailure(await ask(submit({ document, question: 'What was the profit?' })), 502, 'UPSTREAM_FAILURE');
    expect(provider).toHaveBeenCalledTimes(1);
  });
});
