import { homeCopy } from '@/features/home/copy';

const H = homeCopy;

/**
 * The top of the discovery home: one line of orientation and a search field.
 *
 * ── WHAT THIS IS DELIBERATELY NOT ─────────────────────────────────────────
 *
 * It is not a marketing hero. `CLAUDE.md` is explicit that `/` is the
 * discovery feed and that a second marketing page inside the booking app is a
 * duplicate that drifts and spends the app's most valuable route on copy the
 * visitor has already read in order to arrive. So there is no value
 * proposition, no three-step explainer, and no feature list here — the one
 * headline exists to say what the field below it searches, and then it gets
 * out of the way.
 *
 * What earns the space instead is the search input, which is the single
 * highest-intent control on the page: a visitor who knows what they want can
 * act in the first 200 pixels without scrolling past anything.
 *
 * ── THE AMBIENT WASH IS THE PREMIUM SIGNAL, AND IT IS FREE ────────────────
 *
 * A single accent-wash gradient behind the field, using tokens that already
 * exist. No new colour, no image, no blur — `--glass-blur` is already carried
 * by the app chrome and adding another blurred surface at the top of a
 * scrolling page is per-frame recompositing on exactly the low-end Android
 * hardware this app targets.
 */
export function SearchHero({
  value,
  onChange,
}: {
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <section className="flex flex-col gap-3 rounded-lg bg-linear-to-b from-accent-wash to-transparent p-4">
      <h1 className="text-[clamp(1.35rem,4.5vw,1.9rem)] font-bold leading-tight text-text">
        {H.heroTitle}
      </h1>
      <p className="max-w-[46ch] text-[0.85rem] leading-relaxed text-text-soft">
        {H.heroSubtitle}
      </p>

      <label className="flex flex-col gap-1.5">
        <span className="sr-only">{H.searchLabel}</span>
        <input
          type="search"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder={H.searchPlaceholder}
          enterKeyHint="search"
          className="vg-input"
        />
      </label>

      {/* The server's own two-character minimum, stated rather than enforced
          by silently dropping the term — a search box that ignores what was
          typed and says nothing looks broken. */}
      {value.trim().length === 1 && (
        <p className="text-[0.75rem] text-text-faint">{H.searchMinChars}</p>
      )}
    </section>
  );
}
