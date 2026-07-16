import { ErrorState } from '@/components/ErrorState';
import { strings } from '@/lib/strings';

export function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center p-[clamp(1rem,4vw,2.5rem)]">
      <ErrorState
        title={strings.common.notFoundTitle}
        description={strings.common.notFoundDescription}
      />
    </main>
  );
}
