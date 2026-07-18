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

/** The only place Rial→Toman division (÷10) happens in the codebase. */
export function formatToman(rial: number): string {
  return `${new Intl.NumberFormat('fa-IR').format(Math.floor(rial / 10))} تومان`;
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
