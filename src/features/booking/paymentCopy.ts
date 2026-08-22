/**
 * The three gateway-return legs: callback, success, failure. Only reachable
 * after a redirect, so never needed on a first paint.
 *
 * Split out of `lib/strings.ts` (roadmap W1-3). That file is imported by the
 * app shell, so everything in it lands in the main chunk — 3.32 KB gzip of it
 * was copy that only lazy routes ever read. Feature copy lives with its
 * feature; the shared shell copy stays in `lib/strings.ts`.
 */
export const paymentCopy = {
    /* The callback page — where the gateway returns the payer. */
    verifyingCallbackTitle: 'در حال بررسی پرداخت…',
    verifyingCallbackBody:
      'چند لحظه صبر کنید. این صفحه را نبندید و دکمه‌ی بازگشت را نزنید.',
    callbackPendingTitle: 'پرداخت شما در حال بررسی است',
    callbackPendingBody:
      'ارتباط با درگاه برقرار نشد و نتیجه هنوز قطعی نیست. اگر مبلغی از حساب شما کسر شده باشد، به‌صورت خودکار بررسی و تعیین تکلیف می‌شود. لطفاً دوباره پرداخت نکنید.',
    callbackUnknownTitle: 'این پرداخت پیدا نشد',
    callbackUnknownBody:
      'اگر مبلغی از حساب شما کسر شده، طی چند دقیقه بررسی می‌شود. برای پیگیری با پشتیبانی تماس بگیرید.',
    callbackRetry: 'تلاش دوباره',
    successTitle: 'رزرو قطعی شد',
    genericSuccessTitle: 'پرداخت با موفقیت انجام شد',
    genericSuccessDescription:
      'برای مشاهده جزئیات رزرو خود وارد حساب کاربری شوید.',
    verifyingTitle: 'در حال تأیید پرداخت…',
    verifyingDescription: 'این کار معمولاً چند ثانیه طول می‌کشد.',
    verifyingTimeoutDescription:
      'تأیید پرداخت بیشتر از حد معمول طول کشید. نتیجه را از «رزروهای من» بررسی کنید.',
    providerPhoneLabel: 'برای هماهنگی با این شماره تماس بگیرید',
    viewReservationsCta: 'مشاهده رزروها',
    failureTitle: 'پرداخت انجام نشد',
    failureDescription: 'مبلغی از حساب شما کسر نشده است.',
    backToProviderCta: 'بازگشت به صفحه رزرو',
  } as const;
