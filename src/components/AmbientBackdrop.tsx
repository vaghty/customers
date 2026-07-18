import { useMemo, useState, type CSSProperties } from 'react';
import { BRAND_GLYPH_SHAPES } from '@/components/brandGlyphs';

/** Lifecycle variants: 3s, 4s and 5s holds. See `.vg-glyph-*` in theme.css. */
const VARIANTS = ['a', 'b', 'c'] as const;
type Variant = (typeof VARIANTS)[number];

const CYCLE_SECONDS: Record<Variant, number> = { a: 8, b: 9, c: 10 };

/**
 * Slot counts, not on-screen counts: each slot rests transparent for 3s of its
 * cycle, so roughly two thirds of these are visible at any given moment.
 */
const SLOT_COUNT = 38;
/** Slots beyond this index are hidden on phones — fewer animated elements. */
const MOBILE_SLOT_COUNT = 20;

export interface GlyphSpawn {
  /** Index into `BRAND_GLYPH_SHAPES`. */
  shape: number;
  /** Viewport percentages, kept inside the edges so glyphs aren't half-clipped. */
  top: number;
  left: number;
  /** Rendered size in px. */
  size: number;
  rotate: number;
  opacity: number;
  /** Mint glyphs read as a lighter tier against the accent ones. */
  mint: boolean;
}

/**
 * One glyph's randomised appearance. Pure and injectable so it can be unit
 * tested and so the first paint can be seeded deterministically.
 */
export function createSpawn(rand: () => number): GlyphSpawn {
  return {
    shape: Math.floor(rand() * BRAND_GLYPH_SHAPES.length),
    top: 2 + rand() * 88,
    left: 2 + rand() * 86,
    size: 26 + rand() * 46,
    rotate: rand() * 80 - 40,
    // Read as clear texture in the page gutters while staying harmless behind
    // a card: an 0.86-alpha surface cuts these to ~3% at most.
    opacity: 0.1 + rand() * 0.1,
    mint: rand() > 0.66,
  };
}

/**
 * Small deterministic PRNG (mulberry32) — gives the initial field a stable
 * layout instead of a different scramble on every mount.
 */
function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface GlyphSlotProps {
  variant: Variant;
  /** Negative, so the slot starts partway through its cycle. */
  delay: number;
  initial: GlyphSpawn;
  hiddenOnMobile: boolean;
}

/**
 * A single spawning glyph. Owns its own state, so a respawn re-renders one
 * small SVG and nothing else — notably, the provider page's 20s availability
 * poll re-renders the tree without ever disturbing the field.
 *
 * Respawn is driven by `onAnimationIteration`, which fires exactly at the
 * loop boundary — the one moment opacity is 0 — so the glyph moves and
 * changes shape invisibly. No timers, no cleanup, no drift, and it pauses
 * automatically when the tab is backgrounded.
 */
function GlyphSlot({
  variant,
  delay,
  initial,
  hiddenOnMobile,
}: GlyphSlotProps) {
  const [spawn, setSpawn] = useState(initial);

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={[
        'vg-glyph',
        `vg-glyph-${variant}`,
        spawn.mint ? 'text-mint' : 'text-accent',
        hiddenOnMobile ? 'hidden sm:block' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={
        {
          top: `${spawn.top}%`,
          insetInlineStart: `${spawn.left}%`,
          width: `${spawn.size}px`,
          height: `${spawn.size}px`,
          animationDelay: `${delay}s`,
          '--vg-o': spawn.opacity,
          '--vg-r': `${spawn.rotate}deg`,
        } as CSSProperties
      }
      onAnimationIteration={() => setSpawn(createSpawn(Math.random))}
    >
      {BRAND_GLYPH_SHAPES[spawn.shape]}
    </svg>
  );
}

/**
 * Ambient page backdrop: a soft theme-colored wash with product glyphs that
 * fade in over 1s, linger 3–5s, and fade back out over 1s at fresh random
 * positions.
 *
 * Purely ornamental — `aria-hidden`, `pointer-events-none`, and behind all
 * content, so it can never intercept a tap or reach a screen reader. Fixed to
 * the viewport, so it costs one paint layer rather than growing with the page.
 *
 * Under `prefers-reduced-motion` the global kill-switch in theme.css drops the
 * animation and `.vg-glyph`'s base opacity leaves a tasteful static scatter.
 */
export function AmbientBackdrop() {
  const slots = useMemo(() => {
    const rand = mulberry32(0x5a17c0de);
    return Array.from({ length: SLOT_COUNT }, (_, index) => {
      const variant = VARIANTS[index % VARIANTS.length]!;
      return {
        key: index,
        variant,
        // Negative delay starts each slot partway in, so the field is already
        // populated on arrival instead of fading up from an empty screen.
        delay: -(rand() * CYCLE_SECONDS[variant]),
        initial: createSpawn(rand),
        hiddenOnMobile: index >= MOBILE_SLOT_COUNT,
      };
    });
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
    >
      {/* Theme-colored wash — accent (indigo) only, top and bottom. */}
      <div className="absolute inset-0 bg-gradient-to-b from-accent-wash via-transparent to-accent-wash" />

      {slots.map(({ key, ...slot }) => (
        <GlyphSlot key={key} {...slot} />
      ))}
    </div>
  );
}

export default AmbientBackdrop;
