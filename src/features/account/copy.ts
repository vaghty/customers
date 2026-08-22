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
} as const;
