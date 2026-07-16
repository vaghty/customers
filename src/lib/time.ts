const TEHRAN_TZ = 'Asia/Tehran';

/** Gregorian YYYY-MM-DD of the given instant, read in Tehran local time. */
export function tehranDateOf(d: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TEHRAN_TZ }).format(d);
}

/** The exact UTC instant of 00:00 Tehran time on the given Gregorian date. */
export function tehranDayStart(date: string): Date {
  return new Date(`${date}T00:00:00+03:30`);
}

export function addDays(date: string, n: number): string {
  const instant = tehranDayStart(date);
  instant.setUTCDate(instant.getUTCDate() + n);
  return tehranDateOf(instant);
}

/** e.g. "امروز · ۲۵ تیر" / "فردا · ۲۶ تیر" / "شنبه · ۳ مرداد". */
export function jalaliDayLabel(date: string, now: Date = new Date()): string {
  const today = tehranDateOf(now);
  const tomorrow = addDays(today, 1);
  const instant = tehranDayStart(date);
  const dayMonth = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    timeZone: TEHRAN_TZ,
    day: 'numeric',
    month: 'long',
  }).format(instant);

  if (date === today) return `امروز · ${dayMonth}`;
  if (date === tomorrow) return `فردا · ${dayMonth}`;

  const weekday = new Intl.DateTimeFormat('fa-IR-u-ca-persian', {
    timeZone: TEHRAN_TZ,
    weekday: 'long',
  }).format(instant);
  return `${weekday} · ${dayMonth}`;
}

/** HH:mm in Tehran time, Persian digits. */
export function tehranTimeLabel(d: Date): string {
  return new Intl.DateTimeFormat('fa-IR', {
    timeZone: TEHRAN_TZ,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(d);
}
