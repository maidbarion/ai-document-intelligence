import 'server-only';

import { randomUUID } from 'node:crypto';
// The worker entry point initializes the Node canvas environment before PDF.js.
import { CanvasFactory, getData } from 'pdf-parse/worker';
import { FormatError, InvalidPDFException, PasswordException, PDFParse, type PageTextResult } from 'pdf-parse';
import { hasUsableText, MAX_CHARACTERS, MAX_PAGES, type DocumentPage, type ProcessedDocument } from '@/lib/schemas/document';
import { PdfProcessingError } from './errors';

PDFParse.setWorker(getData());

export function hasPdfSignature(bytes: Uint8Array): boolean {
  return /^%PDF-[12]\.\d(?:\r|\n)/.test(new TextDecoder('ascii').decode(bytes.subarray(0, 9)));
}

export function mapPdfPages(pages: readonly PageTextResult[]): DocumentPage[] {
  return pages.map(({ num, text }) => ({
    pageNumber: num,
    text: text.replace(/\r\n?/g, '\n').trim(),
  })).sort((a, b) => a.pageNumber - b.pageNumber);
}

export async function extractPdf(fileName: string, bytes: Uint8Array): Promise<ProcessedDocument> {
  if (!hasPdfSignature(bytes)) throw new PdfProcessingError('UNSUPPORTED_FILE_TYPE');
  const fileSize = bytes.byteLength;
  const parser = new PDFParse({
    data: bytes,
    CanvasFactory,
    stopAtErrors: true,
    isEvalSupported: false,
    useWorkerFetch: false,
    verbosity: 0,
  });

  try {
    const { total: pageCount } = await parser.getInfo({ parsePageInfo: false });
    if (pageCount < 1) throw new PdfProcessingError('INVALID_PDF');
    if (pageCount > MAX_PAGES) throw new PdfProcessingError('PAGE_LIMIT_EXCEEDED');

    const pages: DocumentPage[] = [];
    let characterCount = 0;
    for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) {
      const result = await parser.getText({ partial: [pageNumber], parseHyperlinks: false });
      const [page] = mapPdfPages(result.pages);
      if (result.pages.length !== 1 || page?.pageNumber !== pageNumber) {
        throw new PdfProcessingError('INVALID_PDF');
      }
      characterCount += page.text.length;
      if (characterCount > MAX_CHARACTERS) throw new PdfProcessingError('TEXT_LIMIT_EXCEEDED');
      pages.push(page);
    }

    if (!pages.some(({ text }) => hasUsableText(text))) {
      throw new PdfProcessingError('NO_EXTRACTABLE_TEXT');
    }
    return { id: randomUUID(), fileName, fileSize, pageCount, characterCount, pages };
  } catch (error) {
    if (error instanceof PasswordException) throw new PdfProcessingError('PDF_PASSWORD_PROTECTED');
    if (error instanceof InvalidPDFException || error instanceof FormatError) throw new PdfProcessingError('INVALID_PDF');
    throw error;
  } finally {
    await parser.destroy();
  }
}
