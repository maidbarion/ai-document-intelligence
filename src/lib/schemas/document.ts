import { z } from 'zod';

export const MAX_FILE_BYTES = 4 * 1024 * 1024;
export const MAX_PAGES = 20;
export const MAX_CHARACTERS = 60_000;

export function hasUsableText(text: string): boolean {
  return /[\p{L}\p{N}\p{P}\p{S}]/u.test(text);
}

export const documentErrorCodes = [
  'INVALID_REQUEST', 'INVALID_FILE', 'FILE_TOO_LARGE', 'UNSUPPORTED_FILE_TYPE',
  'INVALID_PDF', 'PDF_PASSWORD_PROTECTED', 'PAGE_LIMIT_EXCEEDED',
  'TEXT_LIMIT_EXCEEDED', 'NO_EXTRACTABLE_TEXT', 'PROCESSING_FAILED',
] as const;

export const documentPageSchema = z.object({
  pageNumber: z.number().int().min(1).max(MAX_PAGES),
  text: z.string().max(MAX_CHARACTERS),
});

export const processedDocumentSchema = z.object({
  id: z.uuid(),
  fileName: z.string().min(1).max(255),
  fileSize: z.number().int().min(1).max(MAX_FILE_BYTES),
  pageCount: z.number().int().min(1).max(MAX_PAGES),
  characterCount: z.number().int().min(1).max(MAX_CHARACTERS),
  pages: z.array(documentPageSchema).min(1).max(MAX_PAGES),
}).refine(({ pageCount, characterCount, pages }) =>
  pages.length === pageCount &&
  pages.every((page, index) => page.pageNumber === index + 1) &&
  pages.reduce((total, page) => total + page.text.length, 0) === characterCount &&
  pages.some(({ text }) => hasUsableText(text)),
  'Document pages and counts must be consistent and contain readable text.',
);

export const documentProcessingResponseSchema = z.discriminatedUnion('success', [
  z.object({ success: z.literal(true), document: processedDocumentSchema }),
  z.object({
    success: z.literal(false),
    error: z.object({ code: z.enum(documentErrorCodes), message: z.string().min(1).max(250) }),
  }),
]);

export type DocumentPage = z.infer<typeof documentPageSchema>;
export type ProcessedDocument = z.infer<typeof processedDocumentSchema>;
export type DocumentProcessingResponse = z.infer<typeof documentProcessingResponseSchema>;
export type DocumentErrorCode = Extract<DocumentProcessingResponse, { success: false }>['error']['code'];
