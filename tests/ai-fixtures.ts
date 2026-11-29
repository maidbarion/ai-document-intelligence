import type { Analysis } from '@/lib/schemas/ai';
import type { ProcessedDocument } from '@/lib/schemas/document';

const firstPage = 'Northstar FY2025 financial summary.\nRevenue was AUD 120.0m.';
const secondPage = 'Liquidity risk: AUD 18.0m of debt matures within 12 months.';

export const document: ProcessedDocument = {
  id: '655ac13b-e6e8-44b2-9177-1474c5294bec',
  fileName: 'northstar.pdf',
  fileSize: 500,
  pageCount: 2,
  characterCount: firstPage.length + secondPage.length,
  pages: [{ pageNumber: 1, text: firstPage }, { pageNumber: 2, text: secondPage }],
};

export const analysis: Analysis = {
  summary: {
    overview: { text: 'Northstar reports on FY2025.', evidence: [{ pageNumber: 1, quote: 'Northstar FY2025 financial summary.' }] },
    keyPoints: [{ text: 'Revenue reached AUD 120.0m.', evidence: [{ pageNumber: 1, quote: 'Revenue was AUD 120.0m.' }] }],
    risks: [{ text: 'Debt matures within 12 months.', evidence: [{ pageNumber: 2, quote: 'AUD 18.0m of debt matures within 12 months.' }] }],
  },
  facts: [{ label: 'FY2025 revenue', value: '120.0m', unit: 'AUD', evidence: { pageNumber: 1, quote: 'Revenue was AUD 120.0m.' } }],
};
