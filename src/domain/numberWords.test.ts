import { describe, expect, it } from 'vitest';
import { numberToPersianWords } from '@/domain/numberWords';
import { tomanInWords, toToman, fromToman } from '@/domain/money';

describe('numberToPersianWords', () => {
  it.each([
    [0, 'صفر'],
    [7, 'هفت'],
    [15, 'پانزده'],
    [42, 'چهل و دو'],
    [100, 'صد'],
    [250, 'دویست و پنجاه'],
    [1000, 'یک هزار'],
    [250_000, 'دویست و پنجاه هزار'],
  ])('renders %i', (value, expected) => {
    expect(numberToPersianWords(value)).toBe(expected);
  });

  it('handles a non-finite value without throwing', () => {
    expect(numberToPersianWords(Number.NaN)).toBe('');
  });
});

describe('tomanInWords', () => {
  /**
   * The whole reason this exists: these two amounts are one keystroke apart
   * and look nearly identical as digits. In words they cannot be confused,
   * which is the second reading the client gets before being charged.
   */
  it('makes an extra zero unmistakable', () => {
    expect(tomanInWords(2_500_000)).toBe('دویست و پنجاه هزار تومان');
    expect(tomanInWords(25_000_000)).toBe('دو میلیون و پانصد هزار تومان');
  });

  it('states free outright rather than as صفر تومان', () => {
    expect(tomanInWords(0)).toBe('رایگان');
  });
});

describe('the single Rial→Toman conversion', () => {
  it('converts and inverts consistently', () => {
    expect(toToman(2_500_000)).toBe(250_000);
    expect(fromToman(250_000)).toBe(2_500_000);
    expect(fromToman(toToman(2_500_005))).toBe(2_500_000);
  });
});
