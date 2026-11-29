import { documentProcessingResponseSchema, MAX_FILE_BYTES } from '@/lib/schemas/document';
import { validatePdfFile } from '@/lib/schemas/pdf-upload';
import { PdfProcessingError, pdfErrors } from '@/lib/server/pdf/errors';
import { extractPdf } from '@/lib/server/pdf/extract-pdf';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  try {
    if (!/^multipart\/form-data\s*;/i.test(request.headers.get('content-type') ?? '')) {
      throw new PdfProcessingError('INVALID_REQUEST');
    }

    // Leave room for multipart headers while rejecting declared oversized bodies early.
    if (Number(request.headers.get('content-length')) > MAX_FILE_BYTES + 64 * 1024) {
      throw new PdfProcessingError('FILE_TOO_LARGE');
    }

    const form = await request.formData().catch(() => { throw new PdfProcessingError('INVALID_REQUEST'); });
    const values = form.getAll('file');
    if (values.length !== 1 || !(values[0] instanceof File) || Array.from(form.keys()).length !== 1) {
      throw new PdfProcessingError('INVALID_REQUEST');
    }

    const file = values[0];
    const issue = validatePdfFile(file);
    if (issue) throw new PdfProcessingError(issue);
    const document = await extractPdf(file.name, new Uint8Array(await file.arrayBuffer()));

    return Response.json(documentProcessingResponseSchema.parse({ success: true, document }), {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    const code = error instanceof PdfProcessingError ? error.code : 'PROCESSING_FAILED';
    const [status, message] = pdfErrors[code];
    return Response.json(documentProcessingResponseSchema.parse({ success: false, error: { code, message } }), { status });
  }
}
