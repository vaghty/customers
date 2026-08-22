/**
 * Install guide, update prompt, offline bar. Every consumer is lazy —
 * `PwaSurfaces`, `InstallGuide` and the footer link.
 *
 * Split out of `lib/strings.ts` (roadmap W1-3). That file is imported by the
 * app shell, so everything in it lands in the main chunk — 3.32 KB gzip of it
 * was copy that only lazy routes ever read. Feature copy lives with its
 * feature; the shared shell copy stays in `lib/strings.ts`.
 */
export const pwaCopy = {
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
  } as const;
