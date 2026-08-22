import { useCallback } from 'react';
import { buildIcs, type CalendarEvent } from '@/domain/calendar';
import { CalendarIcon } from '@/components/icons';
import { accountCopy } from '@/features/account/copy';
import { Button } from '@/ui';

/**
 * Hands the client an .ics file for their appointment.
 *
 * Generated in the browser rather than fetched, because everything the file
 * needs is already on screen and a round-trip for fifteen lines of text would
 * be the slowest part of the interaction.
 *
 * The object URL is revoked on the next task rather than immediately: Safari
 * reads the blob asynchronously after the synthetic click returns, and
 * revoking in the same tick produces a silently empty download there.
 */
export function AddToCalendarButton({ event }: { event: CalendarEvent }) {
  const handleClick = useCallback(() => {
    const blob = new Blob([buildIcs(event)], {
      type: 'text/calendar;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'vaghty-booking.ics';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(url), 0);
  }, [event]);

  return (
    <Button
      variant="secondary"
      icon={<CalendarIcon className="h-4 w-4" />}
      onClick={handleClick}
    >
      {accountCopy.detailAddToCalendar}
    </Button>
  );
}
