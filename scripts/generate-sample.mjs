import { mkdirSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const pages = [
  ['Company overview', [
    'Northstar Financial Services provides fictional payment processing',
    'and treasury services to mid-market businesses across Australia.',
    'FY2025 closed on 30 June 2025. All figures are in AUD millions.',
    '',
    'Financial performance',
    'Revenue rose from AUD 108.0m in FY2024 to AUD 120.0m in FY2025.',
    'Operating expenses increased from AUD 85.0m to AUD 92.0m.',
    'Operating profit rose from AUD 23.0m to AUD 28.0m, with FY2025',
    'operating margin of 23.3%. Interest expense was AUD 4.0m.',
    'Income tax of AUD 7.2m left a net profit of AUD 16.8m.',
  ]],
  ['Balance sheet highlights', [
    'At 30 June 2025, total assets were AUD 210.0m.',
    'Cash was AUD 45.0m, receivables were AUD 68.0m, and other',
    'assets were AUD 97.0m.',
    '',
    'Total liabilities were AUD 132.0m, comprising AUD 58.0m of debt',
    'and AUD 74.0m of other liabilities. Equity was AUD 78.0m.',
    'Net debt was AUD 13.0m after deducting cash from gross debt.',
    '',
    'Cash flows',
    'Opening cash was AUD 36.0m. Operating cash inflow of AUD 26.0m',
    'was offset by investing outflows of AUD 11.0m and financing',
    'outflows of AUD 6.0m, leaving closing cash of AUD 45.0m.',
  ]],
  ['Financial risks and outlook', [
    'Credit risk: the three largest merchants represented 21% of',
    'year-end receivables. The risk team reviews balances monthly.',
    '',
    'Liquidity risk: AUD 18.0m of debt matures within 12 months.',
    'Management models weekly cash flows and maintains a cash reserve.',
    '',
    'FY2026 outlook',
    'Management projects AUD 126.0m to AUD 132.0m in revenue, driven',
    'by payment volume and treasury adoption. The range assumes stable',
    'merchant retention and remains sensitive to consumer spending.',
    '',
    'All entities, figures and projections in this report are fictional.',
  ]],
];

function pdfText(text) {
  return text.replace(/[\\()]/g, '\\$&');
}

/** Builds a minimal, uncompressed PDF using ASCII page streams. */
export function buildPdf(pageStreams) {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Count ${pageStreams.length} /Kids [${pageStreams.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}] >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  pageStreams.forEach((stream, index) => {
    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ${5 + index * 2} 0 R >>`,
      `<< /Length ${Buffer.byteLength(stream)} >>\nstream\n${stream}\nendstream`,
    );
  });

  let pdf = '%PDF-1.7\n';
  const offsets = objects.map((object, index) => {
    const offset = Buffer.byteLength(pdf);
    pdf += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const xref = Buffer.byteLength(pdf);
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  pdf += offsets.map((offset) => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(pdf);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const streams = pages.map(([heading, lines], index) => [
    '0.08 0.16 0.28 rg',
    'BT /F1 10 Tf 54 785 Td (SYNTHETIC SAMPLE DATA) Tj ET',
    'BT /F1 23 Tf 54 739 Td (Northstar Financial Services) Tj ET',
    'BT /F1 15 Tf 54 710 Td (FY2025 Financial Summary) Tj ET',
    `BT /F1 17 Tf 54 653 Td (${pdfText(heading)}) Tj ET`,
    'BT /F1 12 Tf 54 620 Td 20 TL',
    ...lines.map((line) => `(${pdfText(line)}) Tj T*`),
    'ET',
    `BT /F1 10 Tf 54 50 Td (Northstar Financial Services | ${index + 1} of 3) Tj ET`,
  ].join('\n'));

  const directory = new URL('../public/samples/', import.meta.url);
  mkdirSync(directory, { recursive: true });
  writeFileSync(new URL('northstar-fy2025.pdf', directory), buildPdf(streams));
}
