import 'server-only';

import type { Evidence } from '@/lib/schemas/ai';
import type { DocumentPage } from '@/lib/schemas/document';
import { AiError } from './errors';

const normalize = (text: string) => text.replace(/\s+/gu, ' ').trim();

export function verifyEvidence(pages: DocumentPage[], evidence: Evidence[]) {
  const source = new Map(pages.map(({ pageNumber, text }) => [pageNumber, normalize(text)]));
  for (const { pageNumber, quote } of evidence) {
    const normalized = normalize(quote);
    if (!normalized || !source.get(pageNumber)?.includes(normalized)) {
      throw new AiError('INVALID_EVIDENCE');
    }
  }
}
