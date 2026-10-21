import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

/** Icône « Ajouter à l’écran d’accueil » iOS. */
export default function AppleIcon() {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#4a8e8e',
        color: '#ffffff',
        fontSize: 96,
        fontWeight: 700,
        fontFamily: 'sans-serif',
      }}
    >
      O
    </div>,
    { ...size },
  );
}
