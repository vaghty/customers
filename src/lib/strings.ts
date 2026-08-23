import type { ProviderCategory } from '@/api/types';

export const strings = {
  brand: {
    wordmark: 'وقتی',
    tagline: 'رزرو آنلاین نوبت',
  },
  nav: {
    home: 'خانه',
    bookings: 'رزروهای من',
    account: 'حساب',
    login: 'ورود',
    back: 'بازگشت',
    goHome: 'رفتن به صفحهٔ اصلی',
    share: 'اشتراک‌گذاری',
    shareCopied: 'لینک کپی شد',
    primaryNavLabel: 'ناوبری اصلی',
    themeToDark: 'حالت تاریک',
    themeToLight: 'حالت روشن',
    skipToContent: 'رفتن به محتوای اصلی',
    settings: 'تنظیمات',
  },
  footer: {
    tagline: 'رزرو آنلاین نوبت — بدون تماس و بدون انتظار.',
    navTitle: 'دسترسی سریع',
    legalTitle: 'قوانین',
    privacy: 'حریم خصوصی',
    terms: 'قوانین و مقررات',
    help: 'راهنما',
    rights: '© وقتی — همهٔ حقوق محفوظ است.',
  },
  head: {
    login: 'ورود',
    profile: 'حساب کاربری',
    reservations: 'رزروهای من',
    wallet: 'اعتبار من',
    paymentCallback: 'در حال تأیید پرداخت',
    paymentSuccess: 'رزرو قطعی شد',
    paymentFailure: 'پرداخت ناموفق',
    notFound: 'صفحه پیدا نشد',
    /** `{name}` is the provider's display name. */
    provider: (name: string) => `${name} — رزرو نوبت`,
    providerDescription: (name: string, category: string) =>
      `رزرو آنلاین نوبت ${category} از ${name} — تقویم زنده، پرداخت آنلاین، بدون تماس تلفنی.`,
  },
  common: {
    retry: 'تلاش دوباره',
    loading: 'در حال بارگذاری…',
    notFoundTitle: 'صفحه پیدا نشد',
    notFoundDescription: 'آدرسی که وارد کردید وجود ندارد.',
    appErrorTitle: 'مشکلی پیش آمد',
    appErrorDescription:
      'برنامه با خطای غیرمنتظره‌ای روبه‌رو شد. صفحه را دوباره بارگذاری کنید.',
    reload: 'بارگذاری دوباره',
  },
  payments: {
    disabledBanner:
      'پرداخت آنلاین به‌زودی فعال می‌شود. تا آن زمان فقط خدمات رایگان این متخصص قابل رزرو هستند.',
    paidServiceBadge: 'فعلاً غیرقابل رزرو',
    paidServiceHint: 'رزرو این خدمت پس از فعال‌شدن پرداخت آنلاین ممکن می‌شود.',
    freeBadge: 'رایگان',
    freeConfirmedTitle: 'نوبت شما ثبت شد',
    freeConfirmedBody:
      'این خدمت رایگان است و نیازی به پرداخت ندارد. نوبت شما قطعی شده است.',
    reserveFree: 'رزرو رایگان',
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
    PAYMENTS_DISABLED:
      'پرداخت آنلاین هنوز فعال نشده است. فعلاً فقط خدمات رایگان قابل رزرو هستند.',
    PAYMENT_NOT_REQUIRED: 'این نوبت رایگان است و نیازی به پرداخت ندارد.',
    SERVICE_NOT_AVAILABLE: 'یکی از خدمات انتخابی دیگر در دسترس نیست.',
    HOLD_EXPIRED: 'مهلت پرداخت تمام شد.',
    INVALID_STATE_TRANSITION: 'این عملیات روی این رزرو ممکن نیست.',
    CANCEL_WINDOW_CLOSED: 'مهلت لغو این رزرو به پایان رسیده است.',
    FORBIDDEN: 'اجازه دسترسی ندارید.',
    NOT_FOUND: 'موردی یافت نشد.',
    TOO_MANY_REQUESTS: 'درخواست‌های زیادی ثبت شده. کمی صبر کنید.',
    NETWORK_ERROR:
      'ارتباط با اینترنت برقرار نشد. اتصال خود را بررسی کنید و دوباره تلاش کنید.',
    UNKNOWN: 'خطای غیرمنتظره‌ای رخ داد. لطفاً دوباره تلاش کنید.',
  },
  reviews: {
    sectionTitle: 'نظر مشتری‌ها',
    countLabel: (n: string) => `${n} نظر`,
    /** Shown in the hero beside the rating, e.g. «۴٫۷ از ۵». */
    outOfFive: (avg: string) => `${avg} از ۵`,
    none: 'هنوز نظری ثبت نشده',
    noneHint: 'اولین کسی باش که بعد از نوبتش نظر می‌دهد.',
    loadMore: 'نظرهای بیشتر',
    anonymous: 'مشتری وقتی',
    ratingAria: (n: string) => `امتیاز ${n} از ۵`,

    // ── Leaving one ────────────────────────────────────────────────────────
    promptTitle: 'نوبتت چطور بود؟',
    promptBody: 'نظرت به بقیه کمک می‌کند و برای ارائه‌دهنده هم ارزشمند است.',
    rateLabel: 'امتیاز',
    commentLabel: 'توضیح (اختیاری)',
    commentPlaceholder: 'چیزی که دوست داشتی یا انتظار داشتی بهتر باشد…',
    submit: 'ثبت نظر',
    submitting: 'در حال ثبت…',
    submitted: 'نظرت ثبت شد. ممنون!',
    yourReview: 'نظر تو',
    starLabel: (n: string) => `${n} ستاره`,
  },
  provider: {
    categoryLabel: {
      barber: 'آرایشگر مردانه',
      tattoo_artist: 'تتوآرتیست',
      makeup_artist: 'میکاپ‌آرتیست',
      other: 'متخصص',
    } satisfies Record<ProviderCategory, string>,
    loadErrorTitle: 'مشکلی در بارگذاری این صفحه پیش آمد',
    avatarAlt: (name: string) => `تصویر ${name}`,
    portfolioAlt: (name: string, index: string) => `نمونه‌کار ${index} ${name}`,
    coverAlt: (name: string) => `تصویر شاخص ${name}`,
    galleryTitle: 'نمونه‌کارها',
    galleryCount: (count: string) => `${count} تصویر`,
    galleryOpen: (index: string) => `بازکردن نمونه‌کار ${index}`,
    lightboxLabel: 'نمایش نمونه‌کارها',
    lightboxClose: 'بستن',
    lightboxPrev: 'تصویر قبلی',
    lightboxNext: 'تصویر بعدی',
    lightboxCounter: (current: string, total: string) =>
      `${current} از ${total}`,
  },
  services: {
    cardTitle: 'خدمات',
    selectPrompt: 'برای شروع یک خدمت انتخاب کنید',
    countSelected: (count: string) => `${count} خدمت انتخاب شده`,
  },
  booking: {
    calendarCardTitle: 'انتخاب زمان',
    dayNavPrev: 'روز قبل',
    dayNavNext: 'روز بعد',
    jumpDefault: 'برو به اولین زمان آزاد',
    jumpWithDuration: (duration: string) => `برو به اولین ${duration} آزاد`,
    jumpNoSlotFound: 'زمان آزادی پیدا نشد',
    slotFreeHint: 'برای انتخاب بزنید',
    slotFreeAriaLabel: (time: string) => `${time}، آزاد، برای انتخاب بزنید`,
    slotSelectedAriaLabel: (time: string) =>
      `${time}، انتخاب شما، برای لغو بزنید`,
    slotHeldLabel: 'در انتظار پرداخت',
    slotReservedLabel: 'رزرو شده',
    slotInactiveLabel: 'بسته',
    dayClosed: 'این روز تعطیل است',
    slotSelectedLabel: (duration: string) => `${duration} شما`,
    slotSelectedContinuation: '↳ ادامه',
    legendFree: 'آزاد',
    legendHeld: 'در انتظار پرداخت',
    legendReserved: 'رزرو شده',
    legendSelected: 'انتخاب شما',
    legendInactive: 'بسته / غیرفعال',
    selectionClearedDuration: 'زمان انتخابی با خدمات جدید هم‌خوانی ندارد',
    selectionClearedTaken: 'این زمان همین الان گرفته شد',
    reserveMetaNoSelection: 'زمانی انتخاب نشده',
    reserveMetaAt: (time: string) => `انتخاب: ${time}`,
    reserveButtonNeedBoth: 'انتخاب خدمت و زمان',
    reserveButtonNeedTime: 'انتخاب زمان',
    reserveButtonConfirm: (time: string) => `رزرو ${time}`,
    loadingLabel: 'در حال بارگذاری زمان‌های آزاد…',
  },
  hold: {
    title: 'خلاصه رزرو',
    countdownSuffix: (mmss: string) => `${mmss} تا پایان مهلت پرداخت`,
    warningAnnouncement:
      'کمتر از دو دقیقه تا پایان مهلت پرداخت باقی مانده است.',
    payButton: 'پرداخت',
    payingButton: 'در حال انتقال به درگاه…',
    cancelButton: 'انصراف',
    cancellingButton: 'در حال لغو…',
  },

  /**
   * The money vocabulary, in one place.
   *
   * Two words here are the product and must never be paraphrased at a call
   * site: «ودیعه» is the deposit held in escrow and returned or forfeited by
   * the cancellation tier, and «ضمانت نوبت» is the platform's guarantee fee,
   * which is charged on the SERVICE price and is not part of the deposit. A
   * screen that folds the second into the first is describing a different
   * product from the one the ledger implements.
   */
  money: {
    // ── Paying from credit ────────────────────────────────────────────────
    walletPayTitle: 'پرداخت با اعتبار',
    walletPayAvailable: (amount: string) => `اعتبار شما: ${amount}`,
    walletPayUse: 'این نوبت را با اعتبارم پرداخت کن',
    walletPayCovered: 'کل مبلغ از اعتبار شما کسر می‌شود — بدون رفتن به درگاه.',
    walletPayShort: (amount: string) =>
      `اعتبار شما برای این نوبت کافی نیست (${amount} لازم است). این بار از درگاه پرداخت می‌کنی.`,
    walletPayLine: 'پرداخت‌شده از اعتبار',
    servicePrice: 'مبلغ خدمت',
    deposit: 'ودیعه',
    depositWithRate: (rate: string) => `ودیعه (${rate})`,
    guaranteeFee: 'ضمانت نوبت',
    guaranteeFeeWithRate: (rate: string) => `ضمانت نوبت (${rate})`,
    payableNow: 'پرداخت شما اکنون',
    remainder: 'باقی‌مانده هنگام مراجعه',
    remainderNote: (amount: string) =>
      `${amount} هنگام مراجعه، مستقیماً به ارائه‌دهنده پرداخت می‌شود.`,
    fullyPrepaidNote: 'کل مبلغ خدمت را اکنون پرداخت می‌کنید؛ چیزی باقی نمی‌ماند.',
    free: 'رایگان',

    /* The deposit chooser. The incentive is credibility, not a discount — and
       saying so plainly is the whole reason anyone would pay above the floor. */
    depositChooserTitle: 'چقدر اکنون پرداخت می‌کنید؟',
    depositChooserHint:
      'حداقل مبلغ را ارائه‌دهنده تعیین می‌کند. پرداخت بیشتر، اعتبار شما را در وقتی بالا می‌برد و در رزروهای بعدی حداقل کمتری از شما خواسته می‌شود.',
    depositMin: 'حداقل',
    depositFull: 'کل مبلغ',
    depositPresetLabel: (rate: string) => rate,
    depositPresetCustom: 'مبلغ دلخواه',
    depositCustomLabel: 'مبلغ موردنظر شما (تومان)',
    // Read back to the client in words. Digits alone hide an extra zero, and
    // this is the only amount on the whole flow that the client types rather
    // than accepts.
    depositCustomInWords: (words: string) => words,
    depositCustomBelowFloor: (min: string) => `حداقل مبلغ مجاز ${min} است.`,
    depositCustomAboveTotal: (max: string) => `بیشتر از ${max} نمی‌توانید بپردازید.`,
    depositPresetsLabel: 'انتخاب مبلغ پیش‌پرداخت',
    depositClampedNote: 'مبلغ به نزدیک‌ترین مقدار مجاز تنظیم شد.',
    depositFloorByProvider: (rate: string) =>
      `این ارائه‌دهنده حداقل ${rate} از مبلغ خدمت را به‌عنوان ودیعه می‌خواهد.`,
    depositFloorByPlatform: (rate: string) =>
      `حداقل ودیعه در وقتی ${rate} از مبلغ خدمت است.`,
    // Says whose rule raised it, and does not hide behind the passive voice.
    // The alternative — the generic platform sentence — tells this client the
    // platform charges everyone this much, which is false and which they will
    // discover the moment a friend books the same service for less.
    depositFloorByCredibility: (rate: string) =>
      `به دلیل سابقه‌ی عدم حضور در نوبت‌های قبلی، حداقل ودیعه‌ی شما ${rate} از مبلغ خدمت است.`,
    quoteFailed: 'محاسبه‌ی مبلغ ممکن نشد. دوباره تلاش کنید.',

    /* Cancellation, priced. Never a bare "are you sure?" — the tier decides
       what it costs, and the client is entitled to see that before deciding. */
    cancelTierFree: 'لغو رایگان',
    cancelTierPartial: 'لغو با جریمه‌ی جزئی',
    cancelTierFull: 'لغو با جریمه‌ی کامل',
    cancelPenalty: 'کسر از ودیعه',
    cancelRefund: 'بازگشت به کیف پول شما',
    cancelGuaranteeRefund: 'بازگشت ضمانت نوبت',
    cancelFreeUntil: (hours: string) =>
      `تا ${hours} ساعت دیگر لغو رایگان است.`,
    cancelTierChangesIn: (hours: string) =>
      `تا ${hours} ساعت دیگر با این شرایط می‌توانید لغو کنید؛ پس از آن جریمه بیشتر می‌شود.`,
    cancelNoRefundNote: 'مبلغی به شما بازگردانده نمی‌شود.',
    cancelPreviewFailed: 'محاسبه‌ی شرایط لغو ممکن نشد.',

    /* The wallet. Refunds land here rather than going back to the card,
       because a card refund in Iran takes days and a wallet credit is
       instant — so the screen has to make clear the money is really theirs. */
    walletTitle: 'کیف پول',
    walletBalance: 'موجودی',
    walletEmpty: 'هنوز تراکنشی نداشته‌اید.',
    walletLedgerTitle: 'گردش حساب',
    walletExplainer:
      'مبالغ بازگشتی به کیف پول شما واریز می‌شود و در رزروهای بعدی قابل استفاده است.',
    walletReason: {
      refund: 'بازگشت وجه',
      penalty: 'جریمه‌ی لغو',
      compensation: 'جبران خسارت',
      booking: 'پرداخت رزرو',
      topup: 'افزایش موجودی',
    } as Record<string, string>,
  },

} as const;

export function errorMessage(code: string, fallback?: string): string {
  const known = (strings.errors as Record<string, string>)[code];
  return known ?? fallback ?? strings.errors.UNKNOWN;
}
