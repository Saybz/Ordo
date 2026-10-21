import { ImageResponse } from 'next/og';

export const size = { width: 32, height: 32 };
export const contentType = 'image/png';

/** Favicon dynamique aux couleurs Ordo. */
export default function Icon() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#4a8e8e',
        borderRadius: 6,
        color: '#ffffff',
        fontSize: 18,
        fontWeight: 700,
        fontFamily: 'sans-serif',
      }}
    >
      O
    </div>,
    { ...size },
  );
}
