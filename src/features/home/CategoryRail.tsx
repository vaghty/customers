import type { HomeCategory } from '@/api/home';
import { ScissorsIcon, SparkleIcon, StarIcon, UserIcon } from '@/components/icons';
import { Rail } from '@/features/home/Rail';
import { homeCopy } from '@/features/home/copy';
import { faDigits } from '@/domain/money';

const H = homeCopy;

/**
 * The taxonomy's icon set.
 *
 * Keyed by `iconName`, which the server documents as "an icon NAME the client
 * looks up in its own set — never a URL", with an explicit instruction to
 * always render a fallback because *a slug this client has never seen is the
 * expected case, not an error*. A new market is a database row, not a
 * release, so this map is guaranteed to be incomplete at some point and the
 * fallback is the normal path rather than the error path.
 */
const ICONS: Record<string, typeof ScissorsIcon> = {
  scissors: ScissorsIcon,
  sparkle: SparkleIcon,
  star: StarIcon,
  user: UserIcon,
};

/**
 * Categories as the page's second control, right under search.
 *
 * Tapping one filters the directory at the bottom of the page rather than
 * navigating away: the visitor stays in the same scroll context and the
 * curated rails above stay where they were. A category that navigated to a
 * separate results route would throw away everything else the page had
 * already loaded to answer a question the page can answer in place.
 */
export function CategoryRail({
  categories,
  active,
  onSelect,
}: {
  categories: readonly HomeCategory[];
  active: string | null;
  onSelect: (slug: string | null) => void;
}) {
  if (categories.length === 0) return null;

  return (
    <Rail title={H.categoriesTitle} itemWidth="5.75rem">
      {[{ slug: null as string | null, nameFa: H.categoryAll, iconName: 'star', providerCount: null }, ...categories].map(
        (category) => {
          const Icon = ICONS[category.iconName ?? ''] ?? SparkleIcon;
          const selected = category.slug === active;
          return (
            <button
              key={category.slug ?? 'all'}
              type="button"
              onClick={() => onSelect(category.slug)}
              aria-pressed={selected}
              className="flex flex-col items-center gap-1.5 rounded-lg p-1 text-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span
                className={[
                  'flex h-14 w-14 items-center justify-center rounded-lg transition-colors duration-150 ease-(--ease)',
                  selected
                    ? 'bg-accent text-accent-ink'
                    : 'bg-accent-wash text-accent hover:bg-inactive-bg',
                ].join(' ')}
              >
                <Icon className="h-6 w-6" />
              </span>
              <span
                className={[
                  'w-full truncate text-[0.72rem] font-semibold',
                  selected ? 'text-accent' : 'text-text-soft',
                ].join(' ')}
              >
                {category.nameFa}
              </span>
              {/* Null, not zero. An unknown slug has an unknown count, and
                  «۰ سالن» on a category that has salons reads as a bug. */}
              {category.providerCount !== null && (
                <span className="text-[0.65rem] text-text-faint [font-variant-numeric:tabular-nums]">
                  {H.categoryCount(faDigits(category.providerCount))}
                </span>
              )}
            </button>
          );
        },
      )}
    </Rail>
  );
}
