import { describe, expect, it } from 'vitest';
import {
  faDigits,
  formatCountdown,
  formatDuration,
  formatPhone,
  formatToman,
  toLatinDigits,
} from '@/domain/money';

describe('formatToman', () => {
  it('divides Rial by 10 and appends the toman label', () => {
    expect(formatToman(370_000)).toBe('۳۷٬۰۰۰ تومان');
  });

  it('floors odd Rial values instead of rounding', () => {
    expect(formatToman(1005)).toBe('۱۰۰ تومان');
  });

  it('formats zero', () => {
    expect(formatToman(0)).toBe('۰ تومان');
  });
});

describe('formatDuration', () => {
  it('formats single-digit minutes', () => {
    expect(formatDuration(5)).toBe('۵ دقیقه');
  });

  it('formats double-digit minutes', () => {
    expect(formatDuration(45)).toBe('۴۵ دقیقه');
  });

  it('formats triple-digit minutes', () => {
    expect(formatDuration(120)).toBe('۱۲۰ دقیقه');
  });
});

describe('faDigits', () => {
  it('converts a plain number', () => {
    expect(faDigits(1394)).toBe('۱۳۹۴');
  });

  it('converts digits embedded in a mixed string', () => {
    expect(faDigits('09:30')).toBe('۰۹:۳۰');
  });
});

describe('toLatinDigits', () => {
  it('converts Persian digits to Latin', () => {
    expect(toLatinDigits('۰۹۱۲۳۴۵۶۷۸۹')).toBe('09123456789');
  });

  it('converts Arabic-Indic digits to Latin', () => {
    expect(toLatinDigits('٠٩١٢٣٤٥٦٧٨٩')).toBe('09123456789');
  });

  it('leaves Latin digits and surrounding characters untouched', () => {
    expect(toLatinDigits('+98 ۹۱۲')).toBe('+98 912');
  });
});

describe('formatPhone', () => {
  it('converts a +98 E.164 number to the 0-prefixed Persian-digit display form', () => {
    expect(formatPhone('+989123456789')).toBe('۰۹۱۲۳۴۵۶۷۸۹');
  });
});

describe('formatCountdown', () => {
  it('formats a whole-minute remainder', () => {
    expect(formatCountdown(600_000)).toBe('۱۰:۰۰');
  });

  it('formats minutes and seconds', () => {
    expect(formatCountdown(65_000)).toBe('۰۱:۰۵');
  });

  it('formats zero', () => {
    expect(formatCountdown(0)).toBe('۰۰:۰۰');
  });

  it('clamps a negative remainder to 00:00', () => {
    expect(formatCountdown(-5000)).toBe('۰۰:۰۰');
  });

  it('rounds a sub-second remainder up to one second', () => {
    expect(formatCountdown(400)).toBe('۰۰:۰۱');
  });
});
