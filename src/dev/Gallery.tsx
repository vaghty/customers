import { useState } from 'react';
import { SystemGallery } from '@/dev/SystemGallery';
import { Checkbox } from '@/components/Checkbox';
import { Sheet } from '@/components/Sheet';
import { Skeleton } from '@/components/Skeleton';
import { Spinner } from '@/components/Spinner';
import { Toast } from '@/components/Toast';
import { ErrorState } from '@/components/ErrorState';
import { EmptyState } from '@/components/EmptyState';
import Lightbox, { type LightboxImage } from '@/components/Lightbox';
import { useSession } from '@/auth/session';
import { toggleTheme, useTheme } from '@/lib/theme';
import { Button, Card, CardTitle } from '@/ui';

/** Asset-free placeholder photos so the gallery/lightbox are demoable offline. */
function swatch(fill: string, label: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600"><rect width="600" height="600" fill="${fill}"/><text x="300" y="325" font-size="90" text-anchor="middle" fill="#ffffff" font-family="sans-serif">${label}</text></svg>`,
  )}`;
}

const DEMO_IMAGES: LightboxImage[] = [
  { id: '1', src: swatch('#0c7a44', '۱'), alt: 'نمونه‌کار ۱' },
  { id: '2', src: swatch('#b8730f', '۲'), alt: 'نمونه‌کار ۲' },
  { id: '3', src: swatch('#16211c', '۳'), alt: 'نمونه‌کار ۳' },
];

/**
 * TEMPORARY dev-only gallery (Phase 1 acceptance), reachable at /dev/gallery.
 * Renders every primitive for side-by-side comparison with
 * html/provider-profile.html, plus a Session debug section (Phase 3) for
 * manually exercising session restore/logout before /profile exists.
 */
export function Gallery() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [checked, setChecked] = useState(true);
  const [lightboxAt, setLightboxAt] = useState<number | null>(null);
  const session = useSession();
  const { theme } = useTheme();

  return (
    <div className="mx-auto grid max-w-[720px] gap-[1.1rem] p-[clamp(1rem,4vw,2.5rem)]">
      {/* The shared system, generated identically into both apps. Anything
          below it is this app's own. */}
      <SystemGallery />

      <Card>
        <CardTitle>نشست (Session)</CardTitle>
        <p className="text-[0.85rem] text-text-soft">
          وضعیت: <span className="tabular-nums">{session.status}</span>
        </p>
        {session.client && (
          <p className="mt-1 text-[0.85rem] text-text-soft">
            {session.client.name ?? '(بدون نام)'} · {session.client.phone}
          </p>
        )}
        {session.client && (
          <Button
            variant="secondary"
            className="mt-3"
            onClick={() => void session.logout()}
          >
            خروج از حساب
          </Button>
        )}
      </Card>

      <Card delay={0.01}>
        <CardTitle>تم و پالت</CardTitle>
        <button
          type="button"
          className="vg-btn vg-btn--secondary vg-btn--sm"
          onClick={toggleTheme}
        >
          تغییر تم (فعلی: {theme})
        </button>
        <div className="mt-4 grid grid-cols-4 gap-2">
          {[
            ['bg-accent', 'accent'],
            ['bg-mint', 'mint'],
            ['bg-held', 'held'],
            ['bg-reserved', 'reserved'],
          ].map(([cls, name]) => (
            <div key={name} className="flex flex-col items-center gap-1">
              <span className={`${cls} h-10 w-full rounded-sm`} />
              <span className="text-[0.68rem] text-text-faint">{name}</span>
            </div>
          ))}
        </div>
      </Card>

      <Card delay={0.015}>
        <CardTitle>عناصر پایه (HTML)</CardTitle>
        <h1>سرتیتر یک</h1>
        <h2>سرتیتر دو</h2>
        <h3>سرتیتر سه</h3>
        <p className="mt-2">
          متن معمولی با یک <a href="#top">پیوند نمونه</a> و{' '}
          <strong>متن پررنگ</strong> و <code>کد درون‌خطی</code>.
        </p>
        <ul className="mt-3">
          <li>مورد اول فهرست</li>
          <li>مورد دوم فهرست</li>
        </ul>
        <blockquote className="mt-3">نقل‌قول نمونه برای بررسی سبک.</blockquote>
        <hr />
        <label htmlFor="vg-demo-input">برچسب ورودی</label>
        <input
          id="vg-demo-input"
          className="vg-input mt-1"
          placeholder="نمونه‌ی ورودی…"
        />
      </Card>

      <Card delay={0.02}>
        <CardTitle>کارت</CardTitle>
        <p className="text-[0.9rem] text-text-soft">
          سطح روشن با حاشیه‌ی مویی، سایه‌ی نرم و محوشدن ورودی — پایه‌ی تم روشن.
        </p>
        <p className="mt-2 text-[0.85rem] text-text-faint">
          متن کم‌رنگ · اعداد جدولی <span className="tabular-nums">۱۲۳٬۴۵۶</span>
        </p>
      </Card>

      <Card delay={0.08}>
        <CardTitle>دکمه‌ها</CardTitle>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary">دکمه‌ی اصلی</Button>
          <Button variant="secondary">دکمه‌ی فرعی</Button>
          <Button variant="primary" disabled>
            غیرفعال
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button variant="primary" size="sm">
            کوچک (هدر)
          </Button>
          <Button variant="secondary" size="sm">
            کوچک فرعی
          </Button>
        </div>
        <Button variant="primary" block className="mt-3">
          دکمه‌ی تمام‌عرض
        </Button>
      </Card>

      <Card delay={0.1}>
        <CardTitle>نمونه‌کارها و لایت‌باکس</CardTitle>
        <ul className="grid grid-cols-3 gap-2">
          {DEMO_IMAGES.map((image, index) => (
            <li key={image.id}>
              <button
                type="button"
                onClick={() => setLightboxAt(index)}
                className="block w-full overflow-hidden rounded-sm border border-hair focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <img
                  src={image.src}
                  alt={image.alt}
                  className="aspect-square w-full object-cover"
                />
              </button>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-[0.78rem] text-text-faint">
          لمس تصویر → لایت‌باکس تمام‌صفحه (سوایپ، کلید جهت‌دار، Escape).
        </p>
      </Card>

      <Card delay={0.14}>
        <CardTitle>چک‌باکس</CardTitle>
        <Checkbox
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
        >
          <span className="flex-1 text-[0.92rem] text-text">اصلاح مو</span>
          <span className="text-[0.82rem] text-text-faint tabular-nums">
            ۳۰ دقیقه
          </span>
          <span className="min-w-[6rem] text-end text-[0.92rem] font-bold text-text tabular-nums">
            ۲۵۰٬۰۰۰ تومان
          </span>
        </Checkbox>
        <Checkbox className="mt-2">
          <span className="flex-1 text-[0.92rem] text-text">اصلاح ریش</span>
          <span className="text-[0.82rem] text-text-faint tabular-nums">
            ۱۵ دقیقه
          </span>
          <span className="min-w-[6rem] text-end text-[0.92rem] font-bold text-text tabular-nums">
            ۱۲۰٬۰۰۰ تومان
          </span>
        </Checkbox>
      </Card>

      <Card>
        <CardTitle>اسکلت‌ها و اسپینر</CardTitle>
        <div className="flex items-center gap-3">
          <Skeleton circle style={{ width: '3.6rem', height: '3.6rem' }} />
          <div className="flex-1">
            <Skeleton style={{ height: '0.9rem', width: '60%' }} />
            <Skeleton
              className="mt-2"
              style={{ height: '0.7rem', width: '40%' }}
            />
          </div>
          <Spinner label="در حال بارگذاری" />
        </div>
      </Card>

      <Card>
        <CardTitle>سوئچ‌های تقویم</CardTitle>
        <div className="flex flex-wrap gap-[0.9rem] text-[0.76rem] text-text-soft">
          <span className="flex items-center gap-2">
            <i className="inline-block h-[0.9rem] w-[0.9rem] flex-none rounded-[4px] border border-card-border" />
            آزاد
          </span>
          <span className="flex items-center gap-2">
            <i className="inline-block h-[0.9rem] w-[0.9rem] flex-none rounded-[4px] bg-held" />
            در انتظار پرداخت
          </span>
          <span className="flex items-center gap-2">
            <i className="inline-block h-[0.9rem] w-[0.9rem] flex-none rounded-[4px] bg-reserved" />
            رزرو شده
          </span>
          <span className="flex items-center gap-2">
            <i className="inline-block h-[0.9rem] w-[0.9rem] flex-none rounded-[4px] bg-accent" />
            انتخاب شما
          </span>
          <span className="flex items-center gap-2">
            <i className="vg-hatch inline-block h-[0.9rem] w-[0.9rem] flex-none rounded-[4px] border border-hair" />
            بسته
          </span>
        </div>
      </Card>

      <ErrorState
        title="چنین صفحه‌ای پیدا نشد"
        description="آدرس واردشده معتبر نیست یا صفحه حذف شده است."
        onRetry={() => undefined}
        retryLabel="تلاش دوباره"
      />

      <EmptyState
        title="هنوز رزروی ندارید"
        description="پس از اولین رزرو، تاریخچه اینجا نمایش داده می‌شود."
      />

      <Card>
        <CardTitle>پنجره و توست</CardTitle>
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={() => setSheetOpen(true)}>
            باز کردن پنجره
          </Button>
          <Button variant="secondary" onClick={() => setShowToast((v) => !v)}>
            نمایش توست
          </Button>
        </div>
      </Card>

      <Sheet
        open={sheetOpen}
        onClose={() => setSheetOpen(false)}
        title="نمونه‌ی پنجره"
      >
        <p className="text-[0.9rem] text-text-soft">
          پنجره‌ی پایین‌چسب با پس‌زمینه‌ی شیشه‌ای، تله‌ی فوکوس و بستن با کلید
          Escape یا لمس پس‌زمینه.
        </p>
        <Button
          variant="primary"
          block
          className="mt-4"
          onClick={() => setSheetOpen(false)}
        >
          بستن
        </Button>
      </Sheet>

      {showToast && (
        <Toast message="این زمان همین الان گرفته شد" tone="error" />
      )}

      {lightboxAt !== null && (
        <Lightbox
          images={DEMO_IMAGES}
          startIndex={lightboxAt}
          onClose={() => setLightboxAt(null)}
        />
      )}
    </div>
  );
}
