import { ImageResponse } from 'next/og';

export const dynamic = 'force-static';
export const alt = 'AgentCraft — AI Agent Engineering Bootcamp';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px',
          background: 'linear-gradient(135deg, #0b0f17 0%, #0f172a 60%, #082f49 100%)',
          color: '#f8fafc',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '14px',
              background: 'rgba(14, 165, 233, 0.2)',
              border: '2px solid #38bdf8',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '26px',
              fontWeight: 700,
              color: '#7dd3fc',
            }}
          >
            AC
          </div>
          <div style={{ fontSize: '30px', fontWeight: 700, color: '#e0f2fe' }}>AgentCraft</div>
          <div
            style={{
              marginLeft: '12px',
              padding: '6px 14px',
              borderRadius: '999px',
              background: 'rgba(16, 185, 129, 0.18)',
              border: '1px solid #34d399',
              fontSize: '18px',
              color: '#6ee7b7',
            }}
          >
            0 to Expert | C# / .NET 9 & Python
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          <div style={{ fontSize: '56px', fontWeight: 800, lineHeight: 1.15 }}>
            AI Agent Engineering Bootcamp
          </div>
          <div style={{ fontSize: '26px', color: '#cbd5e1', lineHeight: 1.4 }}>
            31 Chapters | 45 Production Cases | 60 Plain-Language Glossary Terms | Zero-Key Sandbox
          </div>
        </div>

        <div style={{ display: 'flex', gap: '20px', fontSize: '20px', color: '#38bdf8' }}>
          <span>ShopPilot v0.1 to v1.0</span>
          <span>|</span>
          <span>On-Call & ADR Drills</span>
          <span>|</span>
          <span>SM-2 Spaced Repetition</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
