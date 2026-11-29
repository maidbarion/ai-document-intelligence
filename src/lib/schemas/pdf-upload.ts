import { MAX_FILE_BYTES, type DocumentErrorCode } from './document';

export const uploadErrors = {
  INVALID_FILE: 'Choose a single, nonempty PDF with a filename of up to 255 characters.',
  FILE_TOO_LARGE: 'The PDF exceeds 4 MiB. Choose a smaller file.',
  UNSUPPORTED_FILE_TYPE: 'Choose a PDF file with a .pdf extension.',
} satisfies Partial<Record<DocumentErrorCode, string>>;

export function validatePdfFile(file: Pick<File, 'name' | 'size' | 'type'>): keyof typeof uploadErrors | undefined {
  if (file.size === 0 || file.name.length > 255) return 'INVALID_FILE';
  if (file.size > MAX_FILE_BYTES) return 'FILE_TOO_LARGE';
  if (!/\.pdf$/i.test(file.name) || !['', 'application/pdf', 'application/octet-stream'].includes(file.type)) {
    return 'UNSUPPORTED_FILE_TYPE';
  }
}
