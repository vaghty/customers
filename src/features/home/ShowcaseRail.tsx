import { Link } from 'wouter';
import type { ShowcaseItem } from '@/api/home';
import { Rail } from '@/features/home/Rail';
import { homeCopy } from '@/features/home/copy';
import { assetUrl } from '@/lib/env';

const H = homeCopy;

/**
 * Work samples across providers — the rail that actually sells the service.
 *
 * ── WHY THIS SECTION EXISTS ───────────────────────────────────────────────
 *
 * Nobody books a tattoo artist from a star rating. In every beauty vertical
 * the portfolio image IS the product, and until now those images lived only
 * on each provider's own profile — visible exclusively to people who had
 * already chosen that provider. That is backwards: the photograph is the most
 * persuasive thing the marketplace owns and it was behind the decision it was
 * supposed to be making.
 *
 * ── EACH TILE IS A PROVIDER LINK, NOT A LIGHTBOX ──────────────────────────
 *
 * The provider profile has a lightbox because someone there is inspecting a
 * portfolio they have committed to. Here the image is an invitation, and
 * opening a full-screen viewer would answer it with a dead end — the viewer
 * has no booking action in it, so the tap that showed the most interest on
 * the page would be the one that led nowhere. Tapping goes to the salon.
 *
 * The alt text names the provider rather than being empty: unlike the cover
 * image on a card whose heading already says the name, this tile has no text
 * of its own, so an empty alt would make it invisible and unlabelled.
 */
export function ShowcaseRail({ items }: { items: readonly ShowcaseItem[] }) {
  // A young marketplace will have no samples at all. A heading over an empty
  // box reads as a broken app, so the whole section goes.
  if (items.length === 0) return null;

  return (
    <Rail
      title={H.showcaseTitle}
      subtitle={H.showcaseSubtitle}
      itemWidth="8.5rem"
    >
      {items.map((item) => (
        <Link
          key={item.id}
          href={`/${item.provider.username}`}
          className="group flex flex-col gap-1.5 rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <span className="vg-tile shadow-card transition-transform duration-150 ease-(--ease) group-hover:-translate-y-0.5">
            <img
              src={assetUrl(item.photoUrl)}
              alt={H.showcaseAlt(item.provider.displayName)}
              loading="lazy"
              decoding="async"
            />
          </span>
          <span className="truncate text-[0.72rem] font-semibold text-text-soft">
            {item.provider.displayName}
          </span>
        </Link>
      ))}
    </Rail>
  );
}
