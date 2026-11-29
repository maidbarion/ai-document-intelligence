// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, act } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DocumentWorkspace } from '@/features/documents/components/document-workspace';
import { analysis, document } from './ai-fixtures';

const network = vi.fn<typeof fetch>();
const analysisResponse = () => Response.json({ success: true, result: analysis, usage: { inputTokens: 125, outputTokens: 50 } });

beforeEach(() => {
  network.mockReset();
  vi.stubGlobal('fetch', network);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function mockNetwork(respond: (url: string, options?: RequestInit) => Response | Promise<Response>, available = true) {
  network.mockImplementation(async (target, options) => {
    const url = String(target);
    if (url.startsWith('/samples/')) return new Response(new Blob(['synthetic bytes']));
    if (url === '/api/documents/process') return Response.json({ success: true, document });
    if (url === '/api/analyze' && options?.method !== 'POST') {
      return Response.json(available ? { available: true, maxCharacters: 40_000 }
        : { available: false, message: 'Live AI is unavailable.' });
    }
    return respond(url, options);
  });
}

async function loadSample() {
  fireEvent.click(screen.getByRole('button', { name: 'Try sample document' }));
  await screen.findByText('Text extracted');
}

function analyzeButton() {
  return screen.getByRole<HTMLButtonElement>('button', { name: 'Analyze document' });
}

async function startAnalysis() {
  await waitFor(() => expect(analyzeButton().disabled).toBe(false));
  fireEvent.click(analyzeButton());
}

describe('live AI workspace', () => {
  it('shows loading, displays the summary and facts, and opens a cited source page', async () => {
    const pending = Promise.withResolvers<Response>();
    mockNetwork(() => pending.promise);
    render(<DocumentWorkspace />);
    await loadSample();
    await startAnalysis();
    expect(await screen.findByText('Analysing document…')).toBeTruthy();
    expect(analyzeButton().disabled).toBe(true);
    fireEvent.click(analyzeButton());
    expect(network.mock.calls.filter(([, options]) => options?.method === 'POST')).toHaveLength(2);

    pending.resolve(analysisResponse());
    expect(await screen.findByText('Northstar reports on FY2025.')).toBeTruthy();
    expect(screen.getByText(/125 input/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Open source page 2' }));
    expect(await screen.findByText('Page 2 of 2')).toBeTruthy();
    expect(screen.getByText(/Liquidity risk/)).toBeTruthy();
    expect(window.document.activeElement).toBe(screen.getByRole('tabpanel', { name: 'Source text' }));
    fireEvent.change(screen.getByRole('combobox', { name: 'Go to page' }), { target: { value: '1' } });
    expect(screen.getByText('Page 1 of 2')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Back to result' }));
    expect(window.document.activeElement).toBe(screen.getByRole('tab', { name: 'Overview' }));
    expect(screen.getByText('Northstar reports on FY2025.')).toBeTruthy();
    fireEvent.click(screen.getByRole('tab', { name: 'Key information' }));
    expect(screen.getByText('FY2025 revenue')).toBeTruthy();
  });

  it('retries a recoverable error and preserves an explicit insufficient-evidence answer', async () => {
    let attempts = 0;
    mockNetwork((url) => {
      if (url === '/api/ask') return Response.json({
        success: true, result: { outcome: 'insufficient_evidence', answer: null, sources: [] }, usage: null,
      });
      if (++attempts === 1) return Response.json({
        success: false, error: { code: 'RATE_LIMITED', message: 'Wait a moment and retry.', retryable: true },
      }, { status: 429 });
      return analysisResponse();
    });
    render(<DocumentWorkspace />);
    await loadSample();
    await startAnalysis();
    await screen.findByRole('alert');
    expect(screen.getByText('Wait a moment and retry.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await screen.findByText('Northstar reports on FY2025.');

    fireEvent.click(screen.getByRole('tab', { name: 'Ask document' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Question' }), { target: { value: 'Who audited the report?' } });
    fireEvent.click(screen.getByRole('button', { name: 'Ask question' }));
    expect(await screen.findByText(/does not contain sufficient information/)).toBeTruthy();
  });

  it('aborts and ignores an old response after removal and re-upload', async () => {
    const pending = Promise.withResolvers<Response>();
    let signal: AbortSignal | null | undefined;
    mockNetwork((_, options) => {
      signal = options?.signal;
      return pending.promise;
    });
    render(<DocumentWorkspace />);
    await loadSample();
    await startAnalysis();
    await screen.findByText('Analysing document…');

    fireEvent.click(screen.getByRole('button', { name: 'Remove document' }));
    expect(signal?.aborted).toBe(true);
    expect(window.document.activeElement).toBe(screen.getByRole('button', { name: 'Upload PDF' }));
    await loadSample();
    await act(async () => { pending.resolve(analysisResponse()); await pending.promise; });

    fireEvent.click(screen.getByRole('tab', { name: 'Overview' }));
    expect(screen.getByText(/Select Analyze document/)).toBeTruthy();
    expect(screen.queryByText('Northstar reports on FY2025.')).toBeNull();
  });

  it('offers a manual retry for a non-JSON AI rate-limit response', async () => {
    mockNetwork(() => new Response('Too Many Requests', { status: 429 }));
    render(<DocumentWorkspace />);
    await loadSample();
    await startAnalysis();
    expect(await screen.findByText('Too many AI requests. Wait a moment and retry.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
    expect(network.mock.calls.filter(([url, options]) => url === '/api/analyze' && options?.method === 'POST')).toHaveLength(1);
  });

  it('offers a manual retry for a non-JSON upload rate-limit response', async () => {
    network.mockImplementation(async (target) => String(target).startsWith('/samples/')
      ? new Response('synthetic bytes') : new Response('Too Many Requests', { status: 429 }));
    render(<DocumentWorkspace />);
    fireEvent.click(screen.getByRole('button', { name: 'Try sample document' }));
    expect(await screen.findByText('Too many uploads. Wait a moment and retry.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
    expect(network.mock.calls.filter(([url]) => url === '/api/documents/process')).toHaveLength(1);
  });

  it('reports disabled AI while retaining source text access', async () => {
    mockNetwork(() => { throw new Error('Unexpected AI call'); }, false);
    render(<DocumentWorkspace />);
    await loadSample();
    expect(await screen.findByText('Live AI is unavailable.')).toBeTruthy();
    expect(analyzeButton().disabled).toBe(true);
    expect(screen.getByText(/Revenue was AUD/)).toBeTruthy();
  });
});
