import { ImageResponse } from 'next/og';
import { brandColors } from '@/theme/brand';

export const alt = 'AI Document Intelligence, a workspace for financial PDF analysis';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    <div style={{
      display: 'flex', flexDirection: 'column', justifyContent: 'center', width: '100%', height: '100%',
      background: brandColors.navy, color: brandColors.white, padding: 96,
      borderLeft: `16px solid ${brandColors.blue}`,
    }}>
      <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: -3, lineHeight: 1.1, marginBottom: 28 }}>
        AI Document Intelligence
      </div>
      <div style={{ fontSize: 34, color: brandColors.paleBlue, maxWidth: 900 }}>
        Extract, analyse and ask questions about financial PDFs with page-linked evidence.
      </div>
    </div>,
    size,
  );
}
