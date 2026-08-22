import { describe, expect, it } from 'vitest';
import {
  addDays,
  jalaliDayLabel,
  tehranDateOf,
  tehranDayStart,
  tehranTimeLabel,
} from '@/domain/time';

describe('tehranDateOf', () => {
  it('reads the Tehran calendar date, not the UTC one, across the midnight boundary', () => {
    // 2026-07-15T21:00:00Z is 2026-07-16T00:30:00+03:30 in Tehran.
    expect(tehranDateOf(new Date('2026-07-15T21:00:00Z'))).toBe('2026-07-16');
  });

  it('agrees with the UTC date away from any boundary', () => {
    expect(tehranDateOf(new Date('2026-07-16T10:00:00Z'))).toBe('2026-07-16');
  });
});

describe('tehranDayStart', () => {
  it('returns the exact UTC instant of Tehran midnight', () => {
    expect(tehranDayStart('2026-07-16').toISOString()).toBe(
      '2026-07-15T20:30:00.000Z',
    );
  });
});

describe('addDays', () => {
  it('rolls over a month boundary', () => {
    expect(addDays('2026-07-31', 1)).toBe('2026-08-01');
  });

  it('rolls over a year boundary', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });

  it('supports negative offsets', () => {
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });
});

describe('jalaliDayLabel', () => {
  const now = new Date('2026-07-16T10:00:00Z'); // 2026-07-16 in Tehran

  it('labels the reference day as امروز', () => {
    expect(jalaliDayLabel('2026-07-16', now)).toBe('امروز · ۲۵ تیر');
  });

  it('labels the next day as فردا', () => {
    expect(jalaliDayLabel('2026-07-17', now)).toBe('فردا · ۲۶ تیر');
  });

  it('labels a further day with its Jalali weekday', () => {
    expect(jalaliDayLabel('2026-07-25', now)).toBe('شنبه · ۳ مرداد');
  });
});

describe('tehranTimeLabel', () => {
  it('formats a Tehran time with Persian digits, zero-padded', () => {
    expect(tehranTimeLabel(new Date('2026-07-16T05:30:00Z'))).toBe('۰۹:۰۰');
  });

  it('handles the half-hour Tehran offset correctly', () => {
    expect(tehranTimeLabel(new Date('2026-07-16T00:00:00Z'))).toBe('۰۳:۳۰');
  });
});
