/** Géométrie unique du signe Ordo (chargeur + logo). */
export const ORDO_MARK_OUTER = 16;
export const ORDO_MARK_TRAVEL = 3;
/** Couleur du signe (brand). */
export const ORDO_MARK_COLOR = '#4a8e8e';

type OrdoMarkSvgProps = {
  className?: string;
  /** `static` : 3 traits figés au centre. `loader` : départ pour l’animation. */
  variant?: 'static' | 'loader';
  width?: number;
  height?: number;
};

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
  /**
   * Centre figé : même position que le départ du chargeur.
   * Chargeur : part de là puis rejoint l’anneau.
   */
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
          return (
            <g key={`o-${i}`} transform={`rotate(${angle})`}>
              <rect
                className={isLoader ? 'ordo-loader__outer' : undefined}
                fill={isLoader ? undefined : 'currentColor'}
                x={long ? -1.7 : -1.4}
                y={long ? -42 : -39}
                width={long ? 3.4 : 2.8}
                height={long ? 13 : 9}
                rx={1.2}
              />
            </g>
          );
        })}
        {Array.from({ length: ORDO_MARK_TRAVEL }, (_, i) => {
          const angle = (360 / ORDO_MARK_TRAVEL) * i;
          return (
            <g key={`t-${i}`} transform={`rotate(${angle})`}>
              <rect
                className={isLoader ? 'ordo-loader__travel' : undefined}
                fill={isLoader ? undefined : 'currentColor'}
                style={
                  isLoader
                    ? { animationDelay: `${i * (1.8 / ORDO_MARK_TRAVEL)}s` }
                    : undefined
                }
                x={-3.6}
                y={travelY}
                width={7.2}
                height={12}
                rx={2.2}
              />
            </g>
          );
        })}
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
      className={`block shrink-0 text-[var(--action-primary)] ${className}`.trim()}
    />
  );
}

/** SVG source pour export PNG / favicon (fond transparent). */
export function ordoMarkSvgSource(size = 512): string {
  const color = ORDO_MARK_COLOR;
  const outer = Array.from({ length: ORDO_MARK_OUTER }, (_, i) => {
    const angle = (360 / ORDO_MARK_OUTER) * i;
    const long = i % 2 === 0;
    const x = long ? -1.7 : -1.4;
    const y = long ? -42 : -39;
    const w = long ? 3.4 : 2.8;
    const h = long ? 13 : 9;
    return `<g transform="rotate(${angle})"><rect fill="${color}" x="${x}" y="${y}" width="${w}" height="${h}" rx="1.2"/></g>`;
  }).join('');
  const travel = Array.from({ length: ORDO_MARK_TRAVEL }, (_, i) => {
    const angle = (360 / ORDO_MARK_TRAVEL) * i;
    return `<g transform="rotate(${angle})"><rect fill="${color}" x="-3.6" y="-14" width="7.2" height="12" rx="2.2"/></g>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 100 100"><g transform="translate(50 50)">${outer}${travel}</g></svg>`;
}
