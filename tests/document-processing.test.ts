import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { POST } from '@/app/api/documents/process/route';
import { documentProcessingResponseSchema, MAX_CHARACTERS, MAX_FILE_BYTES, MAX_PAGES } from '@/lib/schemas/document';
import { validatePdfFile } from '@/lib/schemas/pdf-upload';
import { hasPdfSignature, mapPdfPages } from '@/lib/server/pdf/extract-pdf';
import { buildPdf } from '../scripts/generate-sample.mjs';

// Vitest runs outside Next's server module graph. The parser and handler are real.
vi.mock('server-only', () => ({}));

const endpoint = 'http://localhost/api/documents/process';
const textStream = (text: string) => `BT /F1 12 Tf 54 700 Td (${text}) Tj ET`;
const pdfFile = (bytes: BlobPart, name = 'fixture.pdf', type = 'application/pdf') => new File([bytes], name, { type });

function submit(...files: File[]) {
  const body = new FormData();
  files.forEach((file) => body.append('file', file));
  return POST(new Request(endpoint, { method: 'POST', body }));
}

async function expectFailure(pending: Promise<Response>, status: number, code: string) {
  const response = await pending;
  expect(response.status).toBe(status);
  const body = documentProcessingResponseSchema.parse(await response.json());
  expect(body).toMatchObject({ success: false, error: { code, message: expect.any(String) } });
}

describe('PDF validation and contracts', () => {
  it('accepts the exact file size limit and rejects the first byte above it', () => {
    const file = { name: 'report.PDF', size: MAX_FILE_BYTES, type: 'application/pdf' };
    expect(validatePdfFile(file)).toBeUndefined();
    expect(validatePdfFile({ ...file, size: MAX_FILE_BYTES + 1 })).toBe('FILE_TOO_LARGE');
  });

  it('checks file extension, MIME and actual signature independently', () => {
    expect(validatePdfFile(pdfFile('data', 'document.txt'))).toBe('UNSUPPORTED_FILE_TYPE');
    expect(validatePdfFile(pdfFile('data', 'document.pdf', 'text/plain'))).toBe('UNSUPPORTED_FILE_TYPE');
    expect(validatePdfFile(pdfFile('data', 'document.pdf', 'application/octet-stream'))).toBeUndefined();
    expect(hasPdfSignature(new TextEncoder().encode('%PDF-1.7\r\n'))).toBe(true);
    expect(hasPdfSignature(new TextEncoder().encode('%PDF-fake'))).toBe(false);
  });

  it('preserves 1-based page identities and line breaks in deterministic order', () => {
    expect(mapPdfPages([{ num: 2, text: '  ' }, { num: 1, text: 'First\r\n\r\nSecond ' }])).toEqual([
      { pageNumber: 1, text: 'First\n\nSecond' },
      { pageNumber: 2, text: '' },
    ]);
  });

  it('rejects mismatched counts, missing pages and out-of-order page identities', () => {
    const document = {
      id: '05bd3b09-4b6e-4a74-91f4-9358602240cc', fileName: 'test.pdf', fileSize: 100,
      pageCount: 2, characterCount: 3, pages: [{ pageNumber: 1, text: 'abc' }, { pageNumber: 2, text: '' }],
    };
    const valid = (overrides: Partial<typeof document> = {}) =>
      documentProcessingResponseSchema.safeParse({ success: true, document: { ...document, ...overrides } }).success;
    expect(valid()).toBe(true);
    expect(valid({ characterCount: 4 })).toBe(false);
    expect(valid({ pageCount: 3 })).toBe(false);
    expect(valid({ pages: [...document.pages].reverse() })).toBe(false);
    expect(valid({ pages: [document.pages[0], document.pages[0]], characterCount: 6 })).toBe(false);
    expect(valid({ characterCount: MAX_CHARACTERS, pages: [
      { pageNumber: 1, text: 'A'.repeat(MAX_CHARACTERS) }, document.pages[1],
    ] })).toBe(true);
    expect(valid({ characterCount: MAX_CHARACTERS + 1 })).toBe(false);
  });
});

describe('document processing route with real PDFs', () => {
  it('processes the synthetic sample and returns accurate page-specific text and metadata', async () => {
    const bytes = readFileSync(new URL('../public/samples/northstar-fy2025.pdf', import.meta.url));
    const response = await submit(pdfFile(new Uint8Array(bytes), 'northstar-fy2025.pdf'));
    expect(response.status).toBe(200);
    expect(response.headers.get('cache-control')).toBe('no-store');
    const result = documentProcessingResponseSchema.parse(await response.json());
    if (!result.success) throw new Error(result.error.message);

    const { document } = result;
    expect(document).toMatchObject({ fileName: 'northstar-fy2025.pdf', fileSize: bytes.length, pageCount: 3 });
    expect(document.pages.map((page) => page.pageNumber)).toEqual([1, 2, 3]);
    expect(document.pages[0].text).toContain('Operating profit');
    expect(document.pages[1].text).toContain('Balance sheet highlights');
    expect(document.pages[1].text).not.toContain('Operating profit');
    expect(document.pages[2].text).toContain('FY2026 outlook');
    expect(document.pages[2].text).not.toContain('Balance sheet highlights');
    expect(document.characterCount).toBe(document.pages.reduce((sum, page) => sum + page.text.length, 0));
  });

  it('keeps the original page number across a blank page and accepts the page limit', async () => {
    const streams = Array<string>(MAX_PAGES).fill('');
    streams[0] = textStream('First page');
    streams[MAX_PAGES - 1] = textStream('Last page');
    const response = await submit(pdfFile(new Uint8Array(buildPdf(streams))));
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ success: true, document: { pages: [
      { pageNumber: 1, text: 'First page' },
      ...Array.from({ length: MAX_PAGES - 2 }, (_, index) => ({ pageNumber: index + 2, text: '' })),
      { pageNumber: MAX_PAGES, text: 'Last page' },
    ] } });
  });

  it('rejects missing, repeated and unexpected file fields', async () => {
    await expectFailure(submit(), 400, 'INVALID_REQUEST');
    await expectFailure(submit(pdfFile('one'), pdfFile('two')), 400, 'INVALID_REQUEST');
    const body = new FormData();
    body.set('document', pdfFile('data'));
    await expectFailure(POST(new Request(endpoint, { method: 'POST', body })), 400, 'INVALID_REQUEST');
  });

  it('rejects non-multipart and malformed multipart bodies', async () => {
    await expectFailure(POST(new Request(endpoint, { method: 'POST', body: 'text' })), 400, 'INVALID_REQUEST');
    await expectFailure(POST(new Request(endpoint, {
      method: 'POST', body: 'invalid', headers: { 'content-type': 'multipart/form-data; boundary=test' },
    })), 400, 'INVALID_REQUEST');
  });

  it('rejects empty, oversized and mislabeled files', async () => {
    await expectFailure(submit(pdfFile('')), 400, 'INVALID_FILE');
    await expectFailure(submit(pdfFile(new Uint8Array(MAX_FILE_BYTES + 1))), 413, 'FILE_TOO_LARGE');
    await expectFailure(submit(pdfFile('this is not a PDF')), 415, 'UNSUPPORTED_FILE_TYPE');
  });

  it.each([undefined, '1'])('bounds streamed multipart even with Content-Length %s', async (length) => {
    const headers = new Headers({ 'Content-Type': 'multipart/form-data; boundary=test' });
    if (length) headers.set('Content-Length', length);
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(MAX_FILE_BYTES));
        controller.enqueue(new Uint8Array(64 * 1024 + 1));
        controller.close();
      },
    });
    const options: RequestInit & { duplex: 'half' } = { method: 'POST', headers, body, duplex: 'half' };
    const response = await POST(new Request(endpoint, options));
    expect(response.headers.get('cache-control')).toBe('no-store');
    await expectFailure(Promise.resolve(response), 413, 'FILE_TOO_LARGE');
  });

  it('rejects a declared oversized multipart request before reading it', async () => {
    const response = await POST(new Request(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'multipart/form-data; boundary=test', 'Content-Length': String(MAX_FILE_BYTES + 65_537) },
      body: 'undersized dummy body',
    }));
    expect(response.headers.get('cache-control')).toBe('no-store');
    await expectFailure(Promise.resolve(response), 413, 'FILE_TOO_LARGE');
  });

  it('maps corrupt PDF data and textless pages to safe errors', async () => {
    await expectFailure(submit(pdfFile('%PDF-1.7\ntruncated structure')), 422, 'INVALID_PDF');
    await expectFailure(submit(pdfFile(new Uint8Array(buildPdf(['0 0 20 20 re f'])))), 422, 'NO_EXTRACTABLE_TEXT');
  });

  it('rejects PDFs above the page or extracted text limit', async () => {
    await expectFailure(submit(pdfFile(new Uint8Array(buildPdf(Array(MAX_PAGES + 1).fill(''))))), 413, 'PAGE_LIMIT_EXCEEDED');
    const line = `(${'Long readable text '.repeat(6)}) Tj T*`;
    const densePage = `BT /F1 7 Tf 30 800 Td 11 TL\n${Array(60).fill(line).join('\n')}\nET`;
    await expectFailure(submit(pdfFile(new Uint8Array(buildPdf(Array(12).fill(densePage))))), 413, 'TEXT_LIMIT_EXCEEDED');
  });
});
