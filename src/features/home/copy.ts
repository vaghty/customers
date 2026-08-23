/**
 * The home feed — what `/` says now that it is a booking surface rather than
 * a marketing page.
 *
 * Feature copy lives with its feature (roadmap W1-3); only the shell's own
 * strings belong in `lib/strings.ts`, because that module is imported by the
 * app shell and everything in it lands in the main chunk.
 */
export const homeCopy = {
  heroTitle: 'نوبت بگیر، بی‌تماس، بی‌انتظار',
  heroSubtitle:
    'آرایشگاه، سالن زیبایی و تتو استودیو نزدیک خودت را ببین و همین حالا نوبتت را رزرو کن.',

  searchLabel: 'دنبال چه می‌گردی؟',
  searchPlaceholder: 'نام سالن یا خدمت',
  searchAction: 'جست‌وجو',
  searchMinChars: 'دست‌کم دو حرف بنویس.',

  categoriesTitle: 'دسته‌ها',
  categoryAll: 'همه',

  resultsTitle: 'سالن‌ها',
  resultsFor: (term: string) => `نتایج برای «${term}»`,
  resultsCount: (n: string) => `${n} سالن`,

  // Non-negotiable, and not softened. A paid placement a client cannot tell
  // apart from an organic result is an advertisement disguised as a
  // recommendation — and the ordering is the product.
  sponsored: 'تبلیغ',
  sponsoredExplain: 'این سالن برای نمایش در این جایگاه هزینه پرداخت کرده است.',

  fromPrice: (amount: string) => `از ${amount}`,
  noPrice: 'هنوز خدمتی ثبت نشده',
  serviceCount: (n: string) => `${n} خدمت`,
  rating: (average: string, count: string) => `${average} از ${count} نظر`,
  unrated: 'هنوز نظری ثبت نشده',
  distance: (km: string) => `${km} کیلومتر`,

  empty: 'سالنی پیدا نشد',
  emptyHint: 'دسته‌ی دیگری را امتحان کن یا عبارت جست‌وجو را کوتاه‌تر کن.',
  pagePrevious: 'قبلی',
  pageNext: 'بعدی',
  failed: 'فهرست سالن‌ها بارگذاری نشد.',
  retry: 'تلاش دوباره',

  /* The rest of the app, reachable from the surface it replaced. The old
     landing page was the only route that linked to any of this. */
  yourBookingsTitle: 'رزروهای تو',
  yourBookingsBody: 'وضعیت نوبت‌ها، پرداخت‌ها و کیف پول در یک جا.',
  yourBookingsCta: 'رزروهای من',
  signInCta: 'ورود یا ثبت‌نام',
  signInBody: 'برای رزرو نوبت و دیدن سابقه‌ات وارد شو.',

  businessTag: 'صاحب کسب‌وکاری؟',
  businessBody:
    'صفحه‌ی نوبت‌دهی اختصاصی، تقویم آنلاین و ودیعه‌ی تضمینی — بدون تماس تلفنی.',
  businessCta: 'ثبت‌نام کسب‌وکار',
} as const;
