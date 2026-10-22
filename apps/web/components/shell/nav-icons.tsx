import { forwardRef, type SVGProps } from 'react';

type NavIconProps = SVGProps<SVGSVGElement> & {
  size?: number | string;
  absoluteStrokeWidth?: boolean;
};

/**
 * Variantes Lucide réordonnées : le corps est peint avant les traits intérieurs.
 * Sinon `fill-current` (entrée active) recouvre le motif (rabat, plateau).
 */
export const NavInboxIcon = forwardRef<SVGSVGElement, NavIconProps>(
  function NavInboxIcon(
    {
      size = 24,
      color = 'currentColor',
      strokeWidth = 2,
      className,
      absoluteStrokeWidth: _absoluteStrokeWidth,
      ...props
    },
    ref,
  ) {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        {...props}
      >
        <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z" />
        <polyline points="22 12 16 12 14 15 10 15 8 12 2 12" />
      </svg>
    );
  },
);

export const NavMailIcon = forwardRef<SVGSVGElement, NavIconProps>(
  function NavMailIcon(
    {
      size = 24,
      color = 'currentColor',
      strokeWidth = 2,
      className,
      absoluteStrokeWidth: _absoluteStrokeWidth,
      ...props
    },
    ref,
  ) {
    return (
      <svg
        ref={ref}
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        {...props}
      >
        <rect x="2" y="4" width="20" height="16" rx="2" />
        <path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7" />
      </svg>
    );
  },
);
