import { ErrorState } from '@/components/ErrorState';
import { strings } from '@/lib/strings';
import { pageTitle, useHead } from '@/lib/useHead';

export function NotFound() {
  useHead({ title: pageTitle(strings.head.notFound) });

  return (
    <main className="flex flex-1 items-center justify-center p-[clamp(1rem,4vw,2.5rem)]">
      <ErrorState
        title={strings.common.notFoundTitle}
        description={strings.common.notFoundDescription}
      />
    </main>
  );
}
