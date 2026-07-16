const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];

export function faDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (digit) => PERSIAN_DIGITS[Number(digit)] ?? digit);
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
