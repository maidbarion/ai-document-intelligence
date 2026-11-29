import 'server-only';

import type { DocumentErrorCode } from '@/lib/schemas/document';
import { uploadErrors } from '@/lib/schemas/pdf-upload';

export class PdfProcessingError extends Error {
  constructor(readonly code: DocumentErrorCode) {
    super(code);
  }
}

export const pdfErrors = {
  INVALID_REQUEST: [400, 'Send exactly one PDF in a multipart file field named file.'],
  INVALID_FILE: [400, uploadErrors.INVALID_FILE],
  FILE_TOO_LARGE: [413, uploadErrors.FILE_TOO_LARGE],
  UNSUPPORTED_FILE_TYPE: [415, uploadErrors.UNSUPPORTED_FILE_TYPE],
  INVALID_PDF: [422, 'This PDF is corrupt or unreadable. Try opening and re-exporting it.'],
  PDF_PASSWORD_PROTECTED: [422, 'This PDF requires a password. Choose an unlocked copy.'],
  PAGE_LIMIT_EXCEEDED: [413, 'The PDF exceeds 20 pages. Choose a shorter document.'],
  TEXT_LIMIT_EXCEEDED: [413, 'The PDF exceeds 60,000 extracted characters. Choose a shorter document.'],
  NO_EXTRACTABLE_TEXT: [422, 'No readable text was found. Choose a text-based PDF.'],
  PROCESSING_FAILED: [500, 'The PDF could not be processed. Try again.'],
} satisfies Record<DocumentErrorCode, [number, string]>;
