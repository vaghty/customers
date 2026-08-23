import type { ReservationStatus } from '@/api/types';

/**
 * The profile area: reservations list, cancellation, disputes, name editing.
 * Read only by `features/account/*`, which is a lazy route.
 *
 * Split out of `lib/strings.ts` (roadmap W1-3). That file is imported by the
 * app shell, so everything in it lands in the main chunk — 3.32 KB gzip of it
 * was copy that only lazy routes ever read. Feature copy lives with its
 * feature; the shared shell copy stays in `lib/strings.ts`.
 */
export const accountCopy = {
    tabAccount: 'حساب',
    tabReservations: 'رزروها',
    tabsLabel: 'بخش‌های حساب کاربری',

    nameLabel: 'نام',
    namePlaceholder: 'نام خود را وارد کنید',
    nameEmptyHint: 'نامی ثبت نشده',
    nameEdit: 'ویرایش',
    nameSave: 'ذخیره',
    nameSaving: 'در حال ذخیره…',
    nameCancelEdit: 'انصراف',
    nameRequired: 'نام نمی‌تواند خالی باشد.',

    phoneLabel: 'شماره موبایل',
    phoneImmutableHint: 'قابل تغییر نیست',

    logout: 'خروج از حساب',

    reservationStatusLabel: {
      held: 'در انتظار پرداخت',
      confirmed: 'قطعی',
      completed: 'انجام شده',
      cancelled_client: 'لغو توسط شما',
      cancelled_provider: 'لغو توسط ارائه‌دهنده',
      no_show_client: 'عدم مراجعه',
      no_show_provider: 'عدم حضور ارائه‌دهنده',
    } satisfies Record<ReservationStatus, string>,

    reservationsLoadingLabel: 'در حال بارگذاری رزروها…',
    emptyTitle: 'هنوز رزروی ثبت نکرده‌اید',
    emptyDescription: 'پس از رزرو یک نوبت، اینجا نمایش داده می‌شود.',
    loadMore: 'موارد بیشتر',
    loadingMore: 'در حال بارگذاری…',
    callProviderLabel: 'تماس با ارائه‌دهنده',

    cancelAction: 'لغو رزرو',
    reportNoShowAction: 'گزارش عدم حضور ارائه‌دهنده',
    disputeAction: 'اعتراض',

    cancelSheetTitle: 'لغو رزرو',
    cancelSheetBody: 'آیا از لغو این رزرو مطمئن هستید؟',
    cancelSheetConfirm: 'لغو رزرو',
    cancelSheetConfirming: 'در حال لغو…',
    cancelSheetBack: 'انصراف',
    cancelSuccessToast: 'رزرو با موفقیت لغو شد.',

    noShowSheetTitle: 'گزارش عدم حضور ارائه‌دهنده',
    noShowSheetBody: 'در صورت تأیید، این مورد برای بررسی ثبت می‌شود.',
    noShowSheetConfirm: 'ثبت گزارش',
    noShowSheetConfirming: 'در حال ثبت…',
    noShowSheetBack: 'انصراف',
    noShowSuccessToast: 'گزارش شما ثبت شد.',

    disputeSheetTitle: 'ثبت اعتراض',
    disputeSheetBody: 'دلیل اعتراض خود را بنویسید.',
    disputePlaceholder: 'توضیح دهید چه اتفاقی افتاده…',
    disputeTooShort: 'دلیل اعتراض باید حداقل ۱۰ نویسه باشد.',
    disputeTooLong: 'دلیل اعتراض نباید بیش از ۱۰۰۰ نویسه باشد.',
    disputeSubmit: 'ثبت اعتراض',
    disputeSubmitting: 'در حال ثبت…',
    disputeBack: 'انصراف',
    disputeSuccessToast: 'اعتراض شما ثبت شد.',
  
  // ── Booking detail (`/reservations/:id`) ────────────────────────────────
  detailTitle: 'جزئیات رزرو',
  detailBack: 'بازگشت به رزروها',
  detailLoadError: 'جزئیات این رزرو را نتوانستیم بیاوریم.',
  detailServices: 'خدمات',
  detailWhen: 'زمان',
  detailWhere: 'نشانی',
  detailProvider: 'ارائه‌دهنده',
  detailMoney: 'پرداخت',
  detailDirections: 'مسیریابی',
  detailCopyAddress: 'کپی نشانی',
  detailAddressCopied: 'نشانی کپی شد',
  detailAddToCalendar: 'افزودن به تقویم',
  detailRebook: 'رزرو دوباره',
  detailReschedule: 'تغییر زمان',
  detailSettle: 'پرداخت باقیمانده',

  // ── Reschedule ──────────────────────────────────────────────────────────
  rescheduleTitle: 'تغییر زمان نوبت',
  rescheduleBody: 'زمان تازه را انتخاب کن. نوبت قبلی بعد از تأیید آزاد می‌شود.',
  rescheduleConfirm: 'تأیید زمان تازه',
  rescheduleConfirming: 'در حال تغییر…',
  rescheduleBack: 'بی‌خیال',
  rescheduleNeedTime: 'اول یک ساعت خالی را انتخاب کن.',
  rescheduleDone: 'زمان نوبت تغییر کرد.',

  // ── List grouping ───────────────────────────────────────────────────────
  groupUpcoming: 'نوبت‌های پیش رو',
  groupPast: 'گذشته',
  groupUpcomingCount: (n: string) => `${n} نوبت پیش رو`,

  /* ── Credibility ──────────────────────────────────────────────────────
     A raised deposit floor is the only thing on this platform that silently
     changes what one person pays versus another. Saying why, and saying when
     it ends, is what makes it a rule instead of a penalty nobody explained. */
  credibilityTitle: 'اعتبار رزرو شما',
  credibilityTier: {
    new: 'تازه‌وارد',
    good: 'خوش‌حساب',
    watch: 'زیر نظر',
    restricted: 'پیش‌پرداخت کامل',
    suspended: 'معلق',
  } as Record<string, string>,

  credibilityCleanTitle: 'سابقه‌ی شما بدون اشکال است',
  credibilityCleanBody:
    'تا وقتی در نوبت‌هایتان حاضر شوید، حداقل ودیعه‌ی شما همان چیزی است که ارائه‌دهنده تعیین می‌کند.',

  credibilityNoShows: (n: string) => `${n} بار عدم حضور`,
  credibilityLateCancels: (n: string) => `${n} بار لغو دیرهنگام`,
  credibilityCompleted: (n: string) => `${n} نوبت انجام‌شده`,
  credibilityWindow: (days: string) =>
    `فقط ${days} روز گذشته شمرده می‌شود.`,

  credibilityFloorRaised: (rate: string) =>
    `حداقل ودیعه‌ی شما در همه‌ی سالن‌ها ${rate} از مبلغ خدمت است.`,
  credibilityNoFloor: 'حداقل ودیعه‌ی ویژه‌ای برای شما اعمال نمی‌شود.',

  // The date is the point. Without it the client has no way to know the
  // higher floor is temporary, and every one of them assumes it is not.
  credibilityRestoresAt: (date: string) =>
    `اگر عدم حضور تازه‌ای ثبت نشود، در ${date} این محدودیت برداشته می‌شود.`,
  credibilityOneMoreStrike: (n: string) =>
    `با ${n} بار عدم حضور دیگر، در همه‌ی سالن‌ها باید کل مبلغ را از پیش بپردازید.`,

  credibilitySuspended:
    'حساب شما فعلاً نمی‌تواند نوبت رزرو کند. برای بررسی با پشتیبانی تماس بگیرید.',
} as const;