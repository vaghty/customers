import { useState } from 'react';
import { Card, CardTitle } from '@/components/Card';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Sheet } from '@/components/Sheet';
import { Skeleton } from '@/components/Skeleton';
import { Spinner } from '@/components/Spinner';
import { Toast } from '@/components/Toast';
import { ErrorState } from '@/components/ErrorState';
import { EmptyState } from '@/components/EmptyState';
import { useSession } from '@/auth/session';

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
  const session = useSession();

  return (
    <div className="mx-auto grid max-w-[720px] gap-[1.1rem] p-[clamp(1rem,4vw,2.5rem)]">
      <Card delay={0} noAnimation>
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
          <Button variant="ghost" className="mt-3" onClick={() => void session.logout()}>
            خروج از حساب
          </Button>
        )}
      </Card>

      <Card delay={0.02}>
        <CardTitle>کارت شیشه‌ای</CardTitle>
        <p className="text-[0.9rem] text-text-soft">
          سطح شیشه‌ای با گرادیان لایه‌ای، محو‌شدن ورودی و سایه‌ی تماس نرم — عیناً
          مطابق ماک‌آپ.
        </p>
        <p className="mt-2 text-[0.85rem] text-text-faint">
          متن کم‌رنگ · اعداد جدولی{' '}
          <span className="tabular-nums">۱۲۳٬۴۵۶</span>
        </p>
      </Card>

      <Card delay={0.08}>
        <CardTitle>دکمه‌ها</CardTitle>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary">دکمه‌ی اصلی</Button>
          <Button variant="ghost">دکمه‌ی فرعی</Button>
          <Button variant="primary" disabled>
            غیرفعال
          </Button>
        </div>
        <Button variant="primary" block className="mt-3">
          دکمه‌ی تمام‌عرض
        </Button>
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
            <Skeleton className="mt-2" style={{ height: '0.7rem', width: '40%' }} />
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
          <Button variant="ghost" onClick={() => setSheetOpen(true)}>
            باز کردن پنجره
          </Button>
          <Button variant="ghost" onClick={() => setShowToast((v) => !v)}>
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

      {showToast && <Toast message="این زمان همین الان گرفته شد" tone="error" />}
    </div>
  );
}
