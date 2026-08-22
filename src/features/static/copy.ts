import type { PublicConfigResponse } from '@/api/types';
import { faDigits, formatToman } from '@/domain/money';

/**
 * Terms, privacy, and the help page.
 *
 * ⚠️ The legal text below is a PLACEHOLDER SKELETON, not reviewed copy. The
 * headings and the structure are real — they are what an Iranian payment
 * gateway and an Enamad application both expect to find — but the wording
 * must be replaced by the operator before launch. The route, the layout and
 * the footer links are built so that replacing prose is the only remaining
 * work; it was previously blocked on nothing existing at all, and the footer
 * advertised both pages as dead grey text.
 */
export const staticCopy = {
  termsTitle: 'قوانین و مقررات',
  termsUpdated: 'آخرین بروزرسانی: شهریور ۱۴۰۵',
  termsDraftNotice:
    'این متن پیش‌نویس است و پیش از انتشار عمومی باید بازبینی حقوقی شود.',

  privacyTitle: 'حریم خصوصی',
  helpTitle: 'راهنما و پرسش‌های پرتکرار',
  helpIntro:
    'هر عددی که در این صفحه می‌بینی، همان عددی است که سامانه هنگام رزرو اعمال می‌کند.',

  // ── Help sections that are computed from the live platform config ────────
  helpDepositTitle: 'چقدر باید همان اول پرداخت کنم؟',
  helpDeposit: (floorBp: number) =>
    `دست‌کم ${faDigits(Math.round(floorBp / 100))}٪ از مبلغ خدمت را هنگام رزرو پرداخت می‌کنی. ` +
    'باقیمانده را می‌توانی سر قرار نقدی بدهی یا از همین برنامه پرداخت کنی. ' +
    'اگر بخواهی می‌توانی بیشتر از این مقدار — تا کل مبلغ — را همان اول بپردازی.',

  helpFeeTitle: 'ضمانت نوبت چیست؟',
  helpFee: (rateBp: number, capRial: number) =>
    `ضمانت نوبت ${faDigits(Math.round(rateBp / 100))}٪ مبلغ خدمت است و حداکثر تا ` +
    `${formatToman(capRial)} محاسبه می‌شود. این مبلغ همیشه به‌صورت یک ردیف جدا ` +
    'در صورتحساب نمایش داده می‌شود و هیچ‌وقت داخل قیمت خدمت پنهان نمی‌شود.',

  helpCancelTitle: 'اگر لغو کنم چه می‌شود؟',
  helpCancelFar: (hours: number) =>
    `بیش از ${faDigits(hours)} ساعت قبل از نوبت: کل مبلغ — شامل ضمانت نوبت — به اعتبار تو برمی‌گردد.`,
  helpCancelMid: (farHours: number, nearHours: number, penaltyBp: number) =>
    `بین ${faDigits(nearHours)} تا ${faDigits(farHours)} ساعت قبل: ` +
    `${faDigits(Math.round(penaltyBp / 100))}٪ از حداقلِ بیعانه کسر می‌شود و باقی به اعتبار تو برمی‌گردد.`,
  helpCancelNear: (hours: number) =>
    `کمتر از ${faDigits(hours)} ساعت قبل: کل بیعانه به ارائه‌دهنده می‌رسد.`,
  helpCancelNote:
    'لغو کردن هیچ‌وقت مسدود نمی‌شود — قبل از تأیید، دقیقاً می‌بینی چقدر برمی‌گردد.',

  helpNoShowTitle: 'اگر نروم چه می‌شود؟',
  helpNoShow:
    'اگر بدون لغو کردن سر قرار نروی، بیعانه به ارائه‌دهنده می‌رسد. اگر ارائه‌دهنده نیاید، ' +
    'کل مبلغ به اعتبار تو برمی‌گردد.',

  helpDisputeTitle: 'اگر با نتیجه موافق نباشم؟',
  helpDispute: (hours: number) =>
    `تا ${faDigits(hours)} ساعت بعد از نوبت می‌توانی اعتراض ثبت کنی. تا وقتی اعتراض باز است، ` +
    'پول نزد وقتی نگه داشته می‌شود و به کسی پرداخت نمی‌شود.',

  helpWalletTitle: 'اعتبار من کجاست؟',
  helpWallet:
    'هر بازپرداختی به «اعتبار من» در حساب کاربری‌ات می‌رود و در رزروهای بعدی قابل استفاده است.',

  helpContactTitle: 'هنوز جوابت را نگرفتی؟',

  loadingPolicy: 'در حال دریافت آخرین قوانین…',
  policyUnavailable:
    'قوانین لحظه‌ای را نتوانستیم بیاوریم. هنگام رزرو، عددهای دقیق را می‌بینی.',
} as const;

/** The policy figures the help page reads, all from `GET /public/config`. */
export type PolicyConfig = PublicConfigResponse;
