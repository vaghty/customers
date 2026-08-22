/**
 * Phone + OTP sign-in. Read by `features/auth/*` and by the booking flow's
 * `OtpSheet` — both lazy, so this lands in a shared chunk rather than in the
 * main one.
 *
 * Split out of `lib/strings.ts` (roadmap W1-3). That file is imported by the
 * app shell, so everything in it lands in the main chunk — 3.32 KB gzip of it
 * was copy that only lazy routes ever read. Feature copy lives with its
 * feature; the shared shell copy stays in `lib/strings.ts`.
 */
export const authCopy = {
    loginTitle: 'ورود به حساب',
    phoneLabel: 'شماره موبایل',
    phonePlaceholder: '۰۹۱۲۳۴۵۶۷۸۹',
    phoneInvalid: 'شماره موبایل را درست وارد کنید.',
    requestCode: 'دریافت کد',
    codeLabel: 'کد تأیید',
    codeHint: (phone: string) => `کد ارسال‌شده به ${phone} را وارد کنید.`,
    verifyCode: 'تأیید کد',
    resend: 'ارسال دوباره کد',
    resendCountdown: (seconds: string) =>
      `ارسال دوباره تا ${seconds} ثانیه دیگر`,
    editPhone: 'ویرایش شماره',
  } as const;
