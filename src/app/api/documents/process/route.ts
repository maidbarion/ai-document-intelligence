import { documentProcessingResponseSchema, MAX_FILE_BYTES } from '@/lib/schemas/document';
import { validatePdfFile } from '@/lib/schemas/pdf-upload';
import { PdfProcessingError, pdfErrors } from '@/lib/server/pdf/errors';
import { extractPdf } from '@/lib/server/pdf/extract-pdf';

export const runtime = 'nodejs';

const MAX_MULTIPART_BYTES = MAX_FILE_BYTES + 64 * 1024;
const headers = { 'Cache-Control': 'no-store' };

async function readUpload(request: Request) {
  const contentType = request.headers.get('content-type');
  if (!contentType || !/^multipart\/form-data\s*;/i.test(contentType) || !request.body) {
    throw new PdfProcessingError('INVALID_REQUEST');
  }

  if (Number(request.headers.get('content-length')) > MAX_MULTIPART_BYTES) {
    throw new PdfProcessingError('FILE_TOO_LARGE');
  }

  let bytes = 0;
  const cappedBody = request.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
    transform(chunk, controller) {
      bytes += chunk.byteLength;
      if (bytes > MAX_MULTIPART_BYTES) throw new PdfProcessingError('FILE_TOO_LARGE');
      controller.enqueue(chunk);
    },
  }));

  try {
    return await new Response(cappedBody, { headers: { 'Content-Type': contentType } }).formData();
  } catch (error) {
    if (error instanceof PdfProcessingError) throw error;
    throw new PdfProcessingError('INVALID_REQUEST');
  }
}

export async function POST(request: Request) {
  try {
    const form = await readUpload(request);
    const values = form.getAll('file');
    if (values.length !== 1 || !(values[0] instanceof File) || Array.from(form.keys()).length !== 1) {
      throw new PdfProcessingError('INVALID_REQUEST');
    }

    const file = values[0];
    const issue = validatePdfFile(file);
    if (issue) throw new PdfProcessingError(issue);
    const document = await extractPdf(file.name, new Uint8Array(await file.arrayBuffer()));

    return Response.json(documentProcessingResponseSchema.parse({ success: true, document }), { headers });
  } catch (error) {
    const code = error instanceof PdfProcessingError ? error.code : 'PROCESSING_FAILED';
    const [status, message] = pdfErrors[code];
    return Response.json(documentProcessingResponseSchema.parse({ success: false, error: { code, message } }), {
      status, headers,
    });
  }
}
