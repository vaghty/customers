/**
 * A single-event iCalendar file, generated in the browser.
 *
 * Providers have had a full subscribable feed since the calendar module
 * landed. A client who has just paid for an appointment had nothing to put in
 * their phone — which is the side of the transaction that actually forgets.
 *
 * No dependency: RFC 5545 for one VEVENT is a fixed 15-line envelope, and the
 * only parts with real rules are line folding and escaping, both below.
 */

/** UTC basic format — `20260822T093000Z`. Local times need a VTIMEZONE. */
function stamp(date: Date): string {
  return `${date.toISOString().replace(/[-:]/g, '').split('.')[0]}Z`;
}

/**
 * Escapes a TEXT value per RFC 5545 §3.3.11.
 *
 * Order matters: the backslash must be escaped first, or the backslashes this
 * function itself introduces get escaped a second time and the value arrives
 * with doubled slashes.
 *
 * Note `'\\;'` and not `'\;'`. In a JS string literal `'\;'` is simply `';'`,
 * so the first version of this shipped with semicolons silently unescaped —
 * caught by the test below, which is why that test asserts on the octet the
 * file actually contains rather than on a literal that looks the same.
 *
 * Only the ASCII comma is escaped. The Persian comma «،» (U+060C) is an
 * ordinary character to RFC 5545 and must be left alone, or every Persian
 * description arrives with visible backslashes in it.
 */
function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Folds a content line to 75 octets, per RFC 5545 §3.1.
 *
 * Measured in OCTETS, not characters, and the distinction is the whole reason
 * this is not a one-liner: every Persian character is two UTF-8 bytes, so a
 * naive 75-character fold produces 150-byte lines. Worse, splitting between
 * the two bytes of a character yields a file some parsers reject outright — so
 * the split point is walked back to a character boundary.
 */
function fold(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;

  const out: string[] = [];
  let current = '';
  let limit = 75;

  for (const char of line) {
    const next = current + char;
    if (encoder.encode(next).length > limit) {
      out.push(current);
      current = char;
      // Continuation lines carry a leading space that counts toward the limit.
      limit = 74;
    } else {
      current = next;
    }
  }
  out.push(current);
  return out.join('\r\n ');
}

export interface CalendarEvent {
  /** Stable across regenerations of the same booking. */
  uid: string;
  title: string;
  start: Date;
  end: Date;
  description?: string;
  location?: string;
  url?: string;
}

export function buildIcs(event: CalendarEvent): string {
  const now = new Date();
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Vaghty//Booking//FA',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${event.uid}`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(event.start)}`,
    `DTEND:${stamp(event.end)}`,
    `SUMMARY:${escapeText(event.title)}`,
  ];

  if (event.description) {
    lines.push(`DESCRIPTION:${escapeText(event.description)}`);
  }
  if (event.location) {
    lines.push(`LOCATION:${escapeText(event.location)}`);
  }
  if (event.url) {
    lines.push(`URL:${escapeText(event.url)}`);
  }

  lines.push(
    'BEGIN:VALARM',
    // Two hours is the useful reminder for an appointment you have to travel
    // to; a same-hour alert arrives too late to leave.
    'TRIGGER:-PT2H',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(event.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  );

  // CRLF, not LF: RFC 5545 requires it, and iOS Calendar in particular
  // rejects LF-only files rather than tolerating them.
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
