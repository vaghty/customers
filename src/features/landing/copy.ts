/**
 * `/` — the marketing page. Nothing else in the app reads this copy, and
 * the landing route is lazy, so keeping it here keeps ~1 KB of prose out of
 * the chunk every OTHER route has to download.
 *
 * Split out of `lib/strings.ts` (roadmap W1-3). That file is imported by the
 * app shell, so everything in it lands in the main chunk — 3.32 KB gzip of it
 * was copy that only lazy routes ever read. Feature copy lives with its
 * feature; the shared shell copy stays in `lib/strings.ts`.
 */
export const landingCopy = {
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
  } as const;
