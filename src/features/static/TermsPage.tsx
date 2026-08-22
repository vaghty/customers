import { pageTitle, useHead } from '@/lib/useHead';
import { Callout } from '@/ui';
import { DocumentPage, DocumentSection } from '@/features/static/DocumentPage';
import { staticCopy as C } from '@/features/static/copy';

/**
 * `/terms` — the route the footer has been advertising as dead grey text.
 *
 * The prose is a reviewed-copy placeholder and says so on the page, in a
 * visible callout rather than only in a comment. The structure is real: these
 * are the sections a payment gateway and an Enamad application both look for,
 * so replacing the wording is the only work left.
 */
export default function TermsPage() {
  useHead({ title: pageTitle(C.termsTitle) });

  return (
    <DocumentPage title={C.termsTitle} meta={C.termsUpdated}>
      <Callout tone="negative">{C.termsDraftNotice}</Callout>

      <DocumentSection heading="۱. پذیرش قوانین">
        <p>
          با استفاده از وقتی، رزرو نوبت یا پرداخت از طریق این سامانه، این قوانین
          را می‌پذیری.
        </p>
      </DocumentSection>

      <DocumentSection heading="۲. نقش وقتی">
        <p>
          وقتی یک سامانهٔ واسط برای رزرو نوبت است. خدمت را ارائه‌دهنده انجام
          می‌دهد و کیفیت آن بر عهدهٔ اوست. وقتی مبلغ پرداختی را تا مشخص‌شدن
          نتیجهٔ نوبت نگه می‌دارد و سپس بر اساس قوانین لغو و عدم‌حضور تسویه
          می‌کند.
        </p>
      </DocumentSection>

      <DocumentSection heading="۳. پرداخت، بیعانه و ضمانت نوبت">
        <p>
          مبلغ قابل پرداخت هنگام رزرو شامل بیعانه و ضمانت نوبت است و پیش از
          پرداخت به‌صورت ردیف‌به‌ردیف نمایش داده می‌شود. عددهای دقیق و جاری در
          صفحهٔ راهنما آمده است.
        </p>
      </DocumentSection>

      <DocumentSection heading="۴. لغو، عدم‌حضور و بازپرداخت">
        <p>
          شرایط لغو بر اساس فاصلهٔ زمانی تا نوبت تعیین می‌شود و پیش از تأیید لغو
          به تو نمایش داده می‌شود. بازپرداخت‌ها به «اعتبار من» در حساب کاربری
          واریز می‌شود.
        </p>
      </DocumentSection>

      <DocumentSection heading="۵. تعهدات کاربر">
        <p>
          شمارهٔ تلفنی که ثبت می‌کنی باید متعلق به خودت باشد. سوءاستفاده از
          سامانه، رزرو غیرواقعی یا اعتراض بی‌اساس می‌تواند به محدودشدن حساب
          منجر شود.
        </p>
      </DocumentSection>

      <DocumentSection heading="۶. تغییر قوانین">
        <p>
          این قوانین ممکن است بروزرسانی شود. تاریخ آخرین بروزرسانی بالای همین
          صفحه درج می‌شود.
        </p>
      </DocumentSection>
    </DocumentPage>
  );
}
