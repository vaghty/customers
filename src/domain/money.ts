import { numberToPersianWords } from '@/domain/numberWords';

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function faDigits(value: string | number): string {
  return String(value).replace(
    /[0-9]/g,
    (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit,
  );
}

/** Converts Persian/Arabic-Indic digits to plain Latin ones, e.g. for normalizing user input before validation/submission. */
export function toLatinDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const persianIndex = PERSIAN_DIGITS.indexOf(digit);
    if (persianIndex !== -1) return String(persianIndex);
    const arabicIndex = ARABIC_INDIC_DIGITS.indexOf(digit);
    return arabicIndex !== -1 ? String(arabicIndex) : digit;
  });
}

/**
 * The ONE place Rial→Toman division (÷10) happens in this app.
 *
 * That claim used to sit on `formatToman` and was not true: `DepositChooser`
 * rounded with `rial / 10 * 10` and `ProviderPage` divided again to report an
 * analytics price. Three sites, each correct in isolation, is exactly the
 * shape risk 2 in the plan's register describes — a 10× error on real money,
 * rated critical, whose stated mitigation is a single conversion per app.
 * They now all come through here.
 */
export function toToman(rial: number): number {
  return Math.floor(rial / 10);
}

/** Toman → Rial, for a value the client entered in Toman. The inverse of
 *  `toToman`, in the same module, so the pair cannot drift apart. */
export function fromToman(toman: number): number {
  return Math.round(toman) * 10;
}

export function formatToman(rial: number): string {
  return `${new Intl.NumberFormat('fa-IR').format(toToman(rial))} تومان`;
}

/**
 * The amount spelled out, e.g. «دویست و پنجاه هزار تومان».
 *
 * Shown under a custom deposit the client typed. Digits alone hide an extra
 * zero; words do not, and this is the one screen where the client chooses the
 * number themselves rather than accepting one the server computed.
 *
 * Free is stated outright rather than as «صفر تومان», which reads like a
 * missing value instead of a deliberate one.
 */
export function tomanInWords(rial: number): string {
  const toman = toToman(rial);
  if (toman === 0) return 'رایگان';
  return `${numberToPersianWords(toman)} تومان`;
}

export function formatDuration(min: number): string {
  return `${faDigits(min)} دقیقه`;
}

export function formatPhone(e164: string): string {
  return faDigits(e164.replace(/^\+98/, '0'));
}

/** mm:ss countdown display, fa digits, clamped to 00:00 — the hold countdown. */
export function formatCountdown(msRemaining: number): string {
  const totalSeconds = Math.max(0, Math.ceil(msRemaining / 1000));
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0');
  const seconds = String(totalSeconds % 60).padStart(2, '0');
  return faDigits(`${minutes}:${seconds}`);
}
