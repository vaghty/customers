import { strings } from '@/lib/strings';

const SWATCH_BASE =
  'inline-block h-[0.9rem] w-[0.9rem] flex-none rounded-[4px]';

/** Static five-state legend for the hour grid (mockup .swatchrow). */
export function Legend() {
  return (
    <div className="mt-[1.1rem] flex flex-wrap gap-[0.9rem] border-t border-hair pt-4">
      <span className="flex items-center gap-2 text-[0.76rem] text-text-soft">
        <i
          className={`${SWATCH_BASE} border border-card-border bg-transparent`}
          aria-hidden="true"
        />
        {strings.booking.legendFree}
      </span>
      <span className="flex items-center gap-2 text-[0.76rem] text-text-soft">
        <i className={`${SWATCH_BASE} bg-held`} aria-hidden="true" />
        {strings.booking.legendHeld}
      </span>
      <span className="flex items-center gap-2 text-[0.76rem] text-text-soft">
        <i className={`${SWATCH_BASE} bg-reserved`} aria-hidden="true" />
        {strings.booking.legendReserved}
      </span>
      <span className="flex items-center gap-2 text-[0.76rem] text-text-soft">
        <i className={`${SWATCH_BASE} bg-accent`} aria-hidden="true" />
        {strings.booking.legendSelected}
      </span>
      <span className="flex items-center gap-2 text-[0.76rem] text-text-soft">
        <i
          className={`${SWATCH_BASE} vg-hatch border border-hair`}
          aria-hidden="true"
        />
        {strings.booking.legendInactive}
      </span>
    </div>
  );
}
