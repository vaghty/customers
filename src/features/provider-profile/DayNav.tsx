import { addDays, jalaliDayLabel } from '@/domain/time';
import { strings } from '@/lib/strings';

interface DayNavProps {
  date: string;
  minDate: string;
  maxDate: string;
  onChangeDate: (date: string) => void;
}

const NAV_BUTTON_CLASS =
  'flex h-[2.3rem] w-[2.3rem] flex-none items-center justify-center rounded-full border border-card-border bg-transparent text-[1rem] text-text transition-[background-color,transform,opacity] duration-150 ease-(--ease) [&:not(:disabled):hover]:scale-[1.06] [&:not(:disabled):hover]:bg-surface-hover [&:not(:disabled):active]:scale-95 disabled:cursor-not-allowed disabled:opacity-30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-hover focus-visible:outline-offset-2';

/** Prev/next day switcher (mockup .daynav). */
export function DayNav({ date, minDate, maxDate, onChangeDate }: DayNavProps) {
  return (
    <div className="mb-[0.9rem] flex items-center gap-[0.7rem]">
      <button
        type="button"
        className={NAV_BUTTON_CLASS}
        disabled={date <= minDate}
        onClick={() => onChangeDate(addDays(date, -1))}
        aria-label={strings.booking.dayNavPrev}
      >
        ‹
      </button>
      <p className="flex-1 text-center text-[0.95rem] font-bold text-text">
        {jalaliDayLabel(date)}
      </p>
      <button
        type="button"
        className={NAV_BUTTON_CLASS}
        disabled={date >= maxDate}
        onClick={() => onChangeDate(addDays(date, 1))}
        aria-label={strings.booking.dayNavNext}
      >
        ›
      </button>
    </div>
  );
}
