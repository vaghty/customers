import { describe, expect, it } from 'vitest';
import { buildIcs } from '@/domain/calendar';

const BASE = {
  uid: 'r-123@vaghty.com',
  title: 'اصلاح مو — آرایشگاه سارا',
  start: new Date('2026-08-25T09:30:00.000Z'),
  end: new Date('2026-08-25T10:30:00.000Z'),
};

describe('buildIcs', () => {
  it('produces a well-formed single-event calendar', () => {
    const ics = buildIcs(BASE);
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics.trimEnd().endsWith('END:VCALENDAR')).toBe(true);
    expect(ics).toContain('UID:r-123@vaghty.com');
    expect(ics).toContain('DTSTART:20260825T093000Z');
    expect(ics).toContain('DTEND:20260825T103000Z');
  });

  it('uses CRLF throughout — iOS Calendar rejects LF-only files', () => {
    const ics = buildIcs(BASE);
    expect(/[^\r]\n/.test(ics)).toBe(false);
  });

  it('escapes ASCII commas, semicolons and newlines in TEXT values', () => {
    const ics = buildIcs({
      ...BASE,
      description: 'cut, colour; blow-dry\nfloor two',
    });
    // Built from char codes on purpose: a JS literal like '\;' is just ';',
    // which is exactly how the semicolon shipped unescaped the first time.
    const BS = String.fromCharCode(92);
    expect(ics).toContain(BS + ',');
    expect(ics).toContain(BS + ';');
    expect(ics).toContain(BS + 'n');
    // The literal newline must be gone, or the line ends the property early.
    expect(ics).not.toContain('blow-dry\nfloor');
  });

  it('leaves the Persian comma alone — RFC 5545 has no opinion about it', () => {
    const ics = buildIcs({ ...BASE, description: 'اصلاح، رنگ' });
    expect(ics).toContain('اصلاح، رنگ');
    expect(ics).not.toContain(String.fromCharCode(92) + '،');
  });

  it('escapes a backslash once, not twice', () => {
    const ics = buildIcs({ ...BASE, location: 'a\\b' });
    expect(ics).toContain('LOCATION:a\\\\b');
    expect(ics).not.toContain('a\\\\\\\\b');
  });

  it('folds long Persian lines at 75 OCTETS, not 75 characters', () => {
    // Persian is two bytes per character, so a character-based fold would
    // emit 150-byte lines and some parsers reject the file.
    const ics = buildIcs({ ...BASE, title: 'آ'.repeat(120) });
    const encoder = new TextEncoder();
    for (const line of ics.split('\r\n')) {
      expect(encoder.encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it('never splits a multi-byte character across a fold', () => {
    const ics = buildIcs({ ...BASE, title: 'آ'.repeat(120) });
    // A split character would round-trip through decode as U+FFFD.
    expect(ics).not.toContain('�');
    const unfolded = ics.replace(/\r\n /g, '');
    expect(unfolded).toContain('آ'.repeat(120));
  });

  it('carries a two-hour reminder', () => {
    expect(buildIcs(BASE)).toContain('TRIGGER:-PT2H');
  });

  it('omits optional properties rather than emitting empty ones', () => {
    const ics = buildIcs(BASE);
    expect(ics).not.toContain('LOCATION:');
    expect(ics).not.toContain('URL:');
    // The VEVENT carries no DESCRIPTION — but the VALARM always does, so the
    // assertion is on the count, not on absence.
    expect(ics.match(/DESCRIPTION:/g)).toHaveLength(1);
  });
});
