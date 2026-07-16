export const strings = {
  common: {
    retry: 'تلاش دوباره',
    loading: 'در حال بارگذاری…',
    notFoundTitle: 'صفحه پیدا نشد',
    notFoundDescription: 'آدرسی که وارد کردید وجود ندارد.',
  },
  auth: {
    loginTitle: 'ورود به حساب',
    phoneLabel: 'شماره موبایل',
    phonePlaceholder: '۰۹۱۲۳۴۵۶۷۸۹',
    phoneInvalid: 'شماره موبایل را درست وارد کنید.',
    requestCode: 'دریافت کد',
    codeLabel: 'کد تأیید',
    codeHint: (phone: string) => `کد ارسال‌شده به ${phone} را وارد کنید.`,
    verifyCode: 'تأیید کد',
    resend: 'ارسال دوباره کد',
    resendCountdown: (seconds: string) => `ارسال دوباره تا ${seconds} ثانیه دیگر`,
    editPhone: 'ویرایش شماره',
  },
  errors: {
    VALIDATION_ERROR: 'اطلاعات وارد شده معتبر نیست.',
    OTP_INVALID: 'کد وارد شده نادرست است.',
    OTP_EXPIRED: 'کد منقضی شده است. کد جدید دریافت کنید.',
    OTP_MAX_ATTEMPTS: 'تعداد تلاش‌های مجاز به پایان رسید.',
    OTP_RATE_LIMITED: 'درخواست‌های زیادی ثبت شده. کمی بعد دوباره تلاش کنید.',
    REFRESH_TOKEN_INVALID: 'نشست شما منقضی شده. دوباره وارد شوید.',
    PROVIDER_NOT_FOUND: 'چنین صفحه‌ای پیدا نشد.',
    DATE_OUT_OF_RANGE: 'این تاریخ خارج از بازه رزرو است.',
    SLOT_UNAVAILABLE: 'این زمان دیگر آزاد نیست.',
    SERVICE_NOT_AVAILABLE: 'یکی از خدمات انتخابی دیگر در دسترس نیست.',
    HOLD_EXPIRED: 'مهلت پرداخت تمام شد.',
    INVALID_STATE_TRANSITION: 'این عملیات روی این رزرو ممکن نیست.',
    CANCEL_WINDOW_CLOSED: 'مهلت لغو این رزرو به پایان رسیده است.',
    FORBIDDEN: 'اجازه دسترسی ندارید.',
    NOT_FOUND: 'موردی یافت نشد.',
    TOO_MANY_REQUESTS: 'درخواست‌های زیادی ثبت شده. کمی صبر کنید.',
    UNKNOWN: 'خطای غیرمنتظره‌ای رخ داد. لطفاً دوباره تلاش کنید.',
  },
} as const;

export function errorMessage(code: string, fallback?: string): string {
  const known = (strings.errors as Record<string, string>)[code];
  return known ?? fallback ?? strings.errors.UNKNOWN;
}
