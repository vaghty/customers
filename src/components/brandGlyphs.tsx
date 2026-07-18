import type { ReactNode } from 'react';

/**
 * Decorative shapes for the ambient backdrop — the trade tools of the
 * professionals this product serves (barbers, makeup artists, tattoo
 * artists) plus the booking motifs.
 *
 * These are **inner-SVG fragments, not components**, and that is load-bearing:
 * the backdrop swaps a slot's glyph on every respawn, and swapping one
 * component for another would make React replace the `<svg>` element — the
 * very element carrying the running CSS animation — restarting it mid-cycle
 * as a visible pop. Rendering shapes inside a stable `<svg>` reconciles only
 * the children, so the animation runs uninterrupted.
 *
 * Kept out of `components/icons.tsx` on purpose: those ship in the main chunk
 * for the header, whereas these are only imported by the lazy-loaded
 * `AmbientBackdrop` and must not reach the critical path.
 *
 * Authored on a 24×24 grid, stroked with `currentColor` by the caller.
 */
export const BRAND_GLYPH_SHAPES: ReactNode[] = [
  // Barber comb
  <>
    <path d="M3 8.5h18v2.2a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3Z" />
    <path d="M6.5 8.5V4M10 8.5V4M14 8.5V4M17.5 8.5V4" />
  </>,
  // Straight razor
  <>
    <path d="M3.5 13.5 13 4a3.2 3.2 0 0 1 4.5 4.5l-4 4Z" />
    <path d="M3.5 13.5h10" />
    <path d="M14.5 15.5 20 21" />
  </>,
  // Clippers
  <>
    <rect x="6.5" y="8" width="11" height="12" rx="2.2" />
    <path d="M6.5 12h11" />
    <path d="M8 8V5.5M11 8V4.5M13 8V4.5M16 8V5.5" />
  </>,
  // Hair dryer
  <>
    <path d="M4 9.5a4.5 4.5 0 0 1 4.5-4.5h6a4.5 4.5 0 0 1 0 9h-6A4.5 4.5 0 0 1 4 9.5Z" />
    <path d="M9.5 14v5.5a1.5 1.5 0 0 0 3 0V14" />
    <path d="M18.5 8v3" />
  </>,
  // Hand mirror
  <>
    <ellipse cx="12" cy="8.5" rx="5.5" ry="6" />
    <path d="M12 14.5V20" />
    <path d="M9.5 20.5h5" />
  </>,
  // Spray bottle
  <>
    <path d="M8 9h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2Z" />
    <path d="M9.5 9V5.5h5" />
    <path d="M17 5.5h2.5M17 7.5h2M17 3.5h2" />
  </>,
  // Lipstick
  <>
    <path d="M9 10.5V6a2.5 2.5 0 0 1 5 0v4.5" />
    <rect x="8.2" y="10.5" width="6.6" height="4" rx="1" />
    <rect x="8.8" y="14.5" width="5.4" height="6" rx="1.2" />
  </>,
  // Nail polish
  <>
    <path d="M9 11h6a1.8 1.8 0 0 1 1.8 1.8v6.4A1.8 1.8 0 0 1 15 21H9a1.8 1.8 0 0 1-1.8-1.8v-6.4A1.8 1.8 0 0 1 9 11Z" />
    <path d="M10.5 11V8.5h3V11" />
    <path d="M11 8.5V4.5h2v4" />
  </>,
  // Makeup brush
  <>
    <path d="M14 4.5a2.6 2.6 0 0 1 3.8 3.6l-2.4 2.6-4-3.7Z" />
    <path d="M11.4 7 15.4 10.7l-7.6 8.2a2 2 0 0 1-2.9-2.7Z" />
  </>,
  // Tattoo machine
  <>
    <rect x="7" y="3.5" width="8" height="6.5" rx="1.8" />
    <path d="M11 10v4" />
    <path d="M11 14 9.5 21M11 14l1.5 7" />
    <path d="M15 6.5h3.5a1.5 1.5 0 0 1 1.5 1.5v2" />
  </>,
  // Scissors — the through-line of the brand
  <>
    <circle cx="6.5" cy="6.5" r="2.8" />
    <circle cx="6.5" cy="17.5" r="2.8" />
    <path d="M20 4.5 9 15.2M14.7 14.2 20 19.5M9 8.8l3 3" />
  </>,
  // Calendar — the booking motif
  <>
    <rect x="3" y="4.5" width="18" height="16.5" rx="2.5" />
    <path d="M3 9.5h18" />
    <path d="M8 2.5v4M16 2.5v4" />
  </>,
  // Sparkle
  <>
    <path d="M12 3l1.9 4.6L18.5 9.5l-4.6 1.9L12 16l-1.9-4.6L5.5 9.5l4.6-1.9Z" />
  </>,
  // Star
  <>
    <path d="m12 3.6 2.6 5.3 5.9.86-4.25 4.14 1 5.86L12 17l-5.25 2.76 1-5.86L3.5 9.76l5.9-.86Z" />
  </>,
];
