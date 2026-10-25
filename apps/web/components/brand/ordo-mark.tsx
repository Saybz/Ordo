/** Géométrie unique du signe Ordo (chargeur + logo). */
export const ORDO_MARK_OUTER = 16;
export const ORDO_MARK_TRAVEL = 3;
/** Couleur du signe (brand). */
export const ORDO_MARK_COLOR = '#4a8e8e';

type OrdoMarkSvgProps = {
  className?: string;
  /**
   * `static` : traits figés.
   * `loader` : inverse de Demander — traits épais au centre → anneau → amincissement → fade.
   * `ask` : traits de l’anneau → centre + recharge sur l’anneau (Demander ouvert).
   */
  variant?: 'static' | 'loader' | 'ask';
  width?: number;
  height?: number;
};

/** Indices de l’anneau (16) animés — espacés d’environ 120° (Demander + chargeur). */
const RING_SLOTS = [0, 5, 10] as const;

/**
 * Signe Ordo en SVG : anneau de 16 traits (longs / courts) + 3 traits centraux.
 * Même dessin pour le logo et le chargeur.
 */
export function OrdoMarkSvg({
  className = '',
  variant = 'static',
  width,
  height,
}: OrdoMarkSvgProps) {
  const isLoader = variant === 'loader';
  const isAsk = variant === 'ask';
  const travelY = -14;

  return (
    <svg
      viewBox="0 0 100 100"
      width={width}
      height={height}
      className={className}
      aria-hidden
    >
      <g transform="translate(50 50)">
        {Array.from({ length: ORDO_MARK_OUTER }, (_, i) => {
          const angle = (360 / ORDO_MARK_OUTER) * i;
          const long = i % 2 === 0;
          const x = long ? -1.7 : -1.4;
          const y = long ? -42 : -39;
          const w = long ? 3.4 : 2.8;
          const h = long ? 13 : 9;
          const ringSlot =
            isAsk || isLoader
              ? (RING_SLOTS as readonly number[]).indexOf(i)
              : -1;

          if (ringSlot >= 0 && isAsk) {
            const delay = `${ringSlot * 0.8}s`;
            return (
              <g key={`o-${i}`} transform={`rotate(${angle})`}>
                <g
                  className="ordo-ask-mark__ring-refill"
                  style={{ animationDelay: delay }}
                >
                  <rect
                    fill="currentColor"
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    rx={1.2}
                  />
                </g>
                <g
                  className="ordo-ask-mark__ring-runner"
                  style={{ animationDelay: delay }}
                >
                  <rect
                    fill="currentColor"
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    rx={1.2}
                  />
                </g>
              </g>
            );
          }

          if (ringSlot >= 0 && isLoader) {
            const delay = `${ringSlot * 0.8}s`;
            return (
              <g key={`o-${i}`} transform={`rotate(${angle})`}>
                <g
                  className="ordo-loader__ring-runner"
                  style={{ animationDelay: delay }}
                >
                  <rect
                    fill="currentColor"
                    x={x}
                    y={y}
                    width={w}
                    height={h}
                    rx={1.2}
                  />
                </g>
              </g>
            );
          }

          return (
            <g key={`o-${i}`} transform={`rotate(${angle})`}>
              <rect
                className={
                  isAsk
                    ? 'ordo-ask-mark__outer'
                    : isLoader
                      ? 'ordo-loader__outer'
                      : undefined
                }
                fill="currentColor"
                x={x}
                y={y}
                width={w}
                height={h}
                rx={1.2}
              />
            </g>
          );
        })}
        {/* Logo statique : 3 traits au centre. Demander / chargeur : uniquement les runners. */}
        {variant === 'static'
          ? Array.from({ length: ORDO_MARK_TRAVEL }, (_, i) => {
              const angle = (360 / ORDO_MARK_TRAVEL) * i;
              return (
                <g key={`t-${i}`} transform={`rotate(${angle})`}>
                  <rect
                    fill="currentColor"
                    x={-3.6}
                    y={travelY}
                    width={7.2}
                    height={12}
                    rx={2.2}
                  />
                </g>
              );
            })
          : null}
      </g>
    </svg>
  );
}

/** Marque UI (top bar, login) : même anneau que le chargeur, 3 traits au centre. */
export function OrdoMark({
  size = 32,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  return (
    <OrdoMarkSvg
      variant="static"
      width={size}
      height={size}
      className={`block shrink-0 ${className || 'text-[var(--action-primary)]'}`.trim()}
    />
  );
}

/**
 * SVG source pour export PNG / favicon.
 * `appIcon` : fond brand + traits blancs (onglet / PWA).
 * Sinon : traits brand sur fond transparent (marque UI).
 */
export function ordoMarkSvgSource(
  size = 512,
  variant: 'mark' | 'appIcon' = 'mark',
): string {
  const tick = variant === 'appIcon' ? '#ffffff' : ORDO_MARK_COLOR;
  const bg =
    variant === 'appIcon'
      ? `<rect width="100" height="100" fill="${ORDO_MARK_COLOR}"/>`
      : '';
  const outer = Array.from({ length: ORDO_MARK_OUTER }, (_, i) => {
    const angle = (360 / ORDO_MARK_OUTER) * i;
    const long = i % 2 === 0;
    const x = long ? -1.7 : -1.4;
    const y = long ? -42 : -39;
    const w = long ? 3.4 : 2.8;
    const h = long ? 13 : 9;
    return `<g transform="rotate(${angle})"><rect fill="${tick}" x="${x}" y="${y}" width="${w}" height="${h}" rx="1.2"/></g>`;
  }).join('');
  const travel = Array.from({ length: ORDO_MARK_TRAVEL }, (_, i) => {
    const angle = (360 / ORDO_MARK_TRAVEL) * i;
    return `<g transform="rotate(${angle})"><rect fill="${tick}" x="-3.6" y="-14" width="7.2" height="12" rx="2.2"/></g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100">${bg}<g transform="translate(50 50)">${outer}${travel}</g></svg>`;
}
