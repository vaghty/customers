import type { ReactNode } from 'react';
import { Link } from 'wouter';
import { homeCopy } from '@/features/home/copy';

const H = homeCopy;

interface RailProps {
  title: string;
  subtitle?: string;
  /** Where «همه ›» goes. Omitted when the rail has no fuller view. */
  seeAllHref?: string;
  /** Width of every item, as a CSS length. Drives `--vg-rail-item`. */
  itemWidth: string;
  children: ReactNode;
}

/**
 * A horizontally-scrolling section of the discovery home.
 *
 * ── WHY A RAIL RATHER THAN A GRID ─────────────────────────────────────────
 *
 * A grid says "here is everything"; a rail says "here is a selection". The
 * home page's job is to turn a visitor with no salon in mind into a visitor
 * looking at one specific salon, and curation is what does that — so the
 * curated sections are rails and the exhaustive directory at the bottom of
 * the page is the grid. Rails also let the page carry seven sections in the
 * height of two, which is the only reason this much content fits above a
 * footer that still has to hold sign-in and the install guide.
 *
 * ── THE KEYBOARD IS NOT AN AFTERTHOUGHT HERE ──────────────────────────────
 *
 * A scroll container that only a finger can operate is not premium, it is
 * broken, and it fails WCAG 2.1.1. Three things make this one operable:
 *
 *   1. `tabIndex={0}` on the track. A focusable scroll container gets arrow-
 *      key scrolling from the browser for free — but ONLY if it is focusable,
 *      which a plain `<div class="overflow-x-auto">` is not.
 *   2. `role="group"` + `aria-label`, so the thing that just took focus
 *      announces itself as a scrollable region rather than as an unlabelled
 *      div. The label repeats the heading, which is what a sighted user has
 *      just read directly above it.
 *   3. The «همه ›» link. Every rail's content is reachable at a URL without
 *      any horizontal scrolling at all. That is the real accessibility
 *      backstop: the rail is an affordance, never the only route to the data.
 *
 * The `.vg-rail` recipe leaves block padding specifically so the focus ring
 * on an item is not clipped by the container's own `overflow`.
 *
 * ── WHY THE ITEM WIDTH IS A CSS VARIABLE ──────────────────────────────────
 *
 * The CSS gate is 15 KB gzip and the app measured 14.55 KB with this recipe
 * in it. Five rails at five widths written as five modifier classes is five
 * rules; the same five driven by one inline custom property is one. That is
 * the whole reason this prop is a string rather than a variant union.
 */
export function Rail({
  title,
  subtitle,
  seeAllHref,
  itemWidth,
  children,
}: RailProps) {
  return (
    <section className="flex flex-col gap-1">
      <div className="flex items-baseline justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <h2 className="text-[0.98rem] font-bold text-text">{title}</h2>
          {subtitle && (
            <p className="truncate text-[0.75rem] text-text-faint">
              {subtitle}
            </p>
          )}
        </div>
        {seeAllHref && (
          <Link
            href={seeAllHref}
            className="flex-none rounded-sm text-[0.8rem] font-semibold text-accent transition-colors duration-150 ease-(--ease) hover:text-accent-strong focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            {H.railSeeAll} ›
          </Link>
        )}
      </div>

      <div
        role="group"
        aria-label={title}
        tabIndex={0}
        className="vg-rail focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        style={
          {
            '--vg-rail-item': itemWidth,
            // Bleeds the track out to the page gutter so a card is cut by the
            // viewport edge rather than stopping short of it — the cheapest
            // honest signal that there is more to the side.
            '--vg-rail-bleed': 'clamp(1rem, 4vw, 2rem)',
          } as React.CSSProperties
        }
      >
        {children}
      </div>
    </section>
  );
}
