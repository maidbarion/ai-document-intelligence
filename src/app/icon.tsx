import { ImageResponse } from 'next/og';
import { brandColors } from '@/theme/brand';

export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', height: '100%',
      background: brandColors.navy, borderRadius: 7,
    }}>
      <div style={{
        display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center',
        border: `2px solid ${brandColors.white}`, borderRadius: 3, width: 16, height: 21, gap: 3,
      }}>
        <div style={{ width: 8, height: 2, background: brandColors.white }} />
        <div style={{ width: 8, height: 2, background: brandColors.white }} />
        <div style={{ width: 8, height: 2, background: brandColors.white }} />
      </div>
    </div>,
    size,
  );
}
