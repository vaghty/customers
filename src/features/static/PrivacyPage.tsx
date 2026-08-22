import { pageTitle, useHead } from '@/lib/useHead';
import { Callout } from '@/ui';
import { DocumentPage, DocumentSection } from '@/features/static/DocumentPage';
import { staticCopy as C } from '@/features/static/copy';

/** `/privacy` — see the note on TermsPage; same placeholder status. */
export default function PrivacyPage() {
  useHead({ title: pageTitle(C.privacyTitle) });

  return (
    <DocumentPage title={C.privacyTitle} meta={C.termsUpdated}>
      <Callout tone="negative">{C.termsDraftNotice}</Callout>

      <DocumentSection heading="چه اطلاعاتی جمع می‌کنیم">
        <p>
          شمارهٔ تلفن، نامی که خودت وارد می‌کنی، و سابقهٔ نوبت‌ها و پرداخت‌هایت.
          اطلاعات کارت بانکی هیچ‌وقت روی سرورهای وقتی ذخیره نمی‌شود — پرداخت در
          درگاه بانکی انجام می‌شود.
        </p>
      </DocumentSection>

      <DocumentSection heading="چرا جمع می‌کنیم">
        <p>
          برای اینکه نوبت‌هایت را نشانت بدهیم، پرداخت‌ها را تسویه کنیم، و پیامک
          یادآوری و تأیید بفرستیم. برای تبلیغات به کسی فروخته نمی‌شود.
        </p>
      </DocumentSection>

      <DocumentSection heading="با چه کسی به اشتراک گذاشته می‌شود">
        <p>
          پس از قطعی‌شدن نوبت، شمارهٔ تماست در اختیار همان ارائه‌دهنده قرار
          می‌گیرد تا بتوانید هماهنگ کنید — و برعکس. درگاه پرداخت و سرویس پیامک
          هم به اندازهٔ لازم برای انجام کارشان به داده دسترسی دارند.
        </p>
      </DocumentSection>

      <DocumentSection heading="نگهداری و حذف">
        <p>
          سابقهٔ مالی تا زمانی که قانون تعیین می‌کند نگه داشته می‌شود. برای حذف
          حساب می‌توانی با پشتیبانی تماس بگیری.
        </p>
      </DocumentSection>

      <DocumentSection heading="آنچه روی دستگاه تو ذخیره می‌شود">
        <p>
          برای اینکه لازم نباشد هر بار وارد شوی، نشانهٔ ورود در حافظهٔ مرورگرت
          نگه داشته می‌شود. انتخاب حالت روشن یا تاریک هم همان‌جا ذخیره می‌شود.
        </p>
      </DocumentSection>
    </DocumentPage>
  );
}
