/**
 * `/settle/:id` — paying the balance still owed on a deposit-based booking.
 *
 * Its own module rather than a namespace in `lib/strings`: the route is lazy
 * and is reached from a link the provider sends, so nothing else in the app
 * ever needs this copy loaded.
 */
export const settlementCopy = {
  title: 'پرداخت باقیمانده',
  intro: 'ارائه‌دهنده باقیماندهٔ این نوبت را درخواست کرده است.',
  amountLabel: 'مبلغ قابل پرداخت',
  reservationLabel: 'نوبت',
  expiresPrefix: 'مهلت پرداخت تا',
  pay: 'پرداخت',
  paying: 'در حال انتقال به درگاه…',
  viewReservation: 'مشاهدهٔ نوبت',

  statusPaidTitle: 'این مبلغ قبلاً پرداخت شده',
  statusPaidBody: 'کاری برای انجام نمانده.',
  statusExpiredTitle: 'مهلت این درخواست تمام شده',
  statusExpiredBody:
    'از ارائه‌دهنده بخواه دوباره درخواست پرداخت را برایت بفرستد.',
  statusCancelledTitle: 'این درخواست لغو شده',
  statusCancelledBody: 'مبلغی برای پرداخت وجود ندارد.',

  loadErrorTitle: 'درخواست پرداخت پیدا نشد',
} as const;
