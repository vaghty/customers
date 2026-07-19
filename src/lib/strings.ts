import type { ProviderCategory, ReservationStatus } from '@/api/types';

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
  },
  footer: {
    tagline: 'رزرو آنلاین نوبت — بدون تماس و بدون انتظار.',
    navTitle: 'دسترسی سریع',
    legalTitle: 'قوانین',
    privacy: 'حریم خصوصی',
    terms: 'قوانین و مقررات',
    rights: '© وقتی — همهٔ حقوق محفوظ است.',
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
    resendCountdown: (seconds: string) =>
      `ارسال دوباره تا ${seconds} ثانیه دیگر`,
    editPhone: 'ویرایش شماره',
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
    ratingsSoon: 'امتیازها و نظرها به‌زودی',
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
  payment: {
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
  },
  account: {
    tabAccount: 'حساب',
    tabReservations: 'رزروها',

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
  },
  landing: {
    heroBadge: 'رزرو آنلاین نوبت',
    heroHeadline: 'نوبتت را آنلاین رزرو کن، بدون تماس و انتظار',
    heroSubline:
      'تقویم زنده، پرداخت امن آنلاین و محافظت از زمان رزرو — نوبت‌دهی که خودش کار می‌کند.',
    heroCta: 'ورود با شماره موبایل',
    heroSecondaryCta: 'ویژه‌ی کسب‌وکارها',
    howItWorksTitle: 'چطور کار می‌کند',
    step1Title: 'انتخاب خدمت و زمان',
    step1: 'خدمت مورد نظر و یک بازهٔ خالی را از تقویم زنده انتخاب کن.',
    step2Title: 'پرداخت آنلاین',
    step2: 'مبلغ نوبت را امن و آنلاین پرداخت کن تا زمانت رزرو بماند.',
    step3Title: 'دریافت اطلاعات تماس',
    step3: 'بعد از پرداخت، اطلاعات تماس دو طرف رد و بدل می‌شود.',
    featuresTitle: 'چرا وقتی',
    featurePaymentProtection: 'پرداخت پیش از نوبت و محافظت از زمان رزرو',
    featureLiveCalendar: 'تقویم زنده و همیشه به‌روز',
    featureCancellationRules: 'قوانین شفاف لغو و عدم مراجعه',
    featureSmsNotifications: 'اطلاع‌رسانی پیامکی نوبت‌ها',
    trustTitle: 'خیالت راحت',
    trustSecurePay: 'پرداخت امن',
    trustSecurePayDesc: 'تراکنش‌ها از درگاه معتبر و امن انجام می‌شود.',
    trustProtection: 'حفظ زمان رزرو',
    trustProtectionDesc: 'با پرداخت پیش از نوبت، زمانت برایت نگه داشته می‌شود.',
    trustNoCalls: 'بدون تماس و انتظار',
    trustNoCallsDesc: 'همه‌چیز آنلاین است؛ نیازی به تماس تلفنی نیست.',
    business: {
      tag: 'ویژه‌ی کسب‌وکارها',
      title: 'صاحب آرایشگاه یا سالن هستی؟',
      headline: 'حتی وقتی نمیان، پولت رو می‌گیری',
      subline:
        'نوبت‌دهی تلفنی و پیام‌های اینستاگرام را با یک لینک ساده جایگزین کن؛ مشتری خودش رزرو و پرداخت می‌کند.',
      benefit1: 'یک لینک اختصاصی برای بایوی اینستاگرام',
      benefit2: 'پرداخت پیش از نوبت؛ کنسلیِ بی‌جبران، تمام',
      benefit3: 'تقویم زنده و مدیریت خودکار نوبت‌ها',
      benefit4: 'بدون منشی، بدون تماس تلفنی',
      cta: 'رایگان شروع کنید',
      // Mirrors the providers landing page's own hero CTA and note, so the two
      // surfaces make the same promise — the link goes straight there.
      ctaSecondary: 'قبلاً ثبت‌نام کرده‌اید؟ ورود',
      note: 'بدون اشتراک ماهانه — بدون هزینه راه‌اندازی.',
    },
  },

  pwa: {
    updateTitle: 'نسخهٔ جدید آماده است',
    updateBody: 'برای اعمال تغییرات، برنامه دوباره بارگذاری می‌شود.',
    updateAction: 'بروزرسانی',
    updateDismiss: 'بعداً',
    offline: 'اتصال اینترنت برقرار نیست — اطلاعات ممکن است به‌روز نباشد.',
    installTitle: 'وقتی را روی گوشی‌ات نصب کن',
    installBody: 'دفعهٔ بعد مستقیم از صفحهٔ اصلی گوشی، بدون مرورگر.',
    installAction: 'نصب',
    installDismiss: 'نه، ممنون',
    // — Install guide —
    // Quoted labels stay in English wherever iOS or Chrome renders them in
    // English regardless of device locale. Translating them would leave the user
    // hunting for a menu item that does not exist.
    guideTitle: 'افزودن وقتی به صفحهٔ اصلی',
    guideOpen: 'راهنمای نصب',
    guideClose: 'باشه',

    stepsTitle: 'مرحله‌به‌مرحله',

    iosSafari1: 'در نوار پایین Safari، دکمهٔ اشتراک‌گذاری را بزنید.',
    iosSafari2: 'کمی پایین بروید و «Add to Home Screen» را انتخاب کنید.',
    iosSafari3: 'در بالای صفحه روی «Add» بزنید.',

    // The high-value branch: an Instagram-bio link opens in Instagram's in-app
    // browser, which has no add-to-home-screen anywhere in its UI.
    iosOtherTitle: 'اول این صفحه را در Safari باز کنید',
    iosOther1: 'دکمهٔ منو (⋯) در گوشهٔ صفحه را بزنید.',
    iosOther2: '«Open in Safari» یا «باز کردن در Safari» را انتخاب کنید.',
    iosOther3: 'بعد از باز شدن Safari، دوباره همین راهنما را باز کنید.',
    iosOtherNote:
      'افزودن به صفحهٔ اصلی فقط در Safari ممکن است — مرورگرهای داخل اینستاگرام و تلگرام این امکان را ندارند.',

    androidChrome1: 'دکمهٔ منو (⋮) در گوشهٔ بالای مرورگر را بزنید.',
    androidChrome2:
      '«Install app» یا «Add to Home screen» را انتخاب کنید. اگر دکمهٔ «نصب» بالا را زدید، همین کافی است.',
    androidChrome3: 'روی «Install» یا «Add» بزنید.',

    androidOtherTitle: 'اول این صفحه را در Chrome باز کنید',
    androidOther1: 'دکمهٔ منو (⋮) در گوشهٔ صفحه را بزنید.',
    androidOther2: '«Open in browser» یا «باز کردن در مرورگر» را انتخاب کنید.',
    androidOther3: 'بعد از باز شدن Chrome، دوباره همین راهنما را باز کنید.',
    androidOtherNote:
      'مرورگرهای داخل اینستاگرام و تلگرام امکان افزودن به صفحهٔ اصلی را ندارند.',

    desktop1: 'در نوار آدرس مرورگر، آیکون نصب را بزنید.',
    desktop2: 'اگر آن را نمی‌بینید، از منوی مرورگر «Install» را انتخاب کنید.',
    desktopNote: 'روی گوشی تجربهٔ بهتری خواهید داشت.',

    installedTitle: 'نصب شده است',
    installedBody: 'وقتی از صفحهٔ اصلی گوشی‌ات باز می‌شود. چیزی برای انجام نمانده.',

    benefitsTitle: 'بعد از نصب چه فرقی می‌کند؟',
    benefitFast: 'سریع‌تر باز می‌شود؛ دیگر منتظر بارگذاری مرورگر نمی‌مانی.',
    benefitOffline:
      'با اینترنت ضعیف یا قطع، صفحه باز می‌شود و آخرین اطلاعات را می‌بینی.',
    benefitFullscreen: 'تمام‌صفحه و بدون نوار مرورگر، مثل یک برنامهٔ واقعی.',
    benefitLink: 'نوبت‌هایت همیشه یک ضربه دورتر است.',

    tipsTitle: 'نکته‌ها',
    tipUpdate:
      'هر وقت پیام «نسخهٔ جدید آماده است» را دیدی، روی «بروزرسانی» بزن تا آخرین نسخه را داشته باشی.',
    tipOfflineStale:
      'وقتی نوار «اتصال اینترنت برقرار نیست» را می‌بینی، ساعت‌های خالی ممکن است دیگر آزاد نباشند — قبل از رزرو صبر کن تا اتصال برگردد.',
  },
} as const;

export function errorMessage(code: string, fallback?: string): string {
  const known = (strings.errors as Record<string, string>)[code];
  return known ?? fallback ?? strings.errors.UNKNOWN;
}
