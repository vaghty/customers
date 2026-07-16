import { describe, expect, it } from 'vitest';
import { faDigits, formatDuration, formatPhone, formatToman } from '@/lib/format';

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

describe('formatPhone', () => {
  it('converts a +98 E.164 number to the 0-prefixed Persian-digit display form', () => {
    expect(formatPhone('+989123456789')).toBe('۰۹۱۲۳۴۵۶۷۸۹');
  });
});
