import type { ReactNode } from 'react';
import { Card, CardTitle } from '@/ui';

interface DocumentPageProps {
  title: string;
  /** Small line under the title — a revision date, a scope note. */
  meta?: ReactNode;
  children: ReactNode;
}

/**
 * The shared shell for prose routes: terms, privacy, help.
 *
 * Narrower than the account pages on purpose. These are the only screens in
 * the app that are *read* rather than operated, and a 560px column of Persian
 * body copy at the app's 1.7 line-height is roughly the 65-character measure
 * that keeps long-form text readable.
 */
export function DocumentPage({ title, meta, children }: DocumentPageProps) {
  return (
    <main className="mx-auto w-full max-w-[620px] p-[clamp(1rem,4vw,2.5rem)]">
      <Card>
        <CardTitle as="h1">{title}</CardTitle>
        {meta && <p className="text-[0.78rem] text-text-faint">{meta}</p>}
        <div className="flex flex-col gap-5">{children}</div>
      </Card>
    </main>
  );
}

/**
 * One section of a prose document.
 *
 * A real `<h2>`, so the page has a document outline a screen reader can
 * navigate by heading — which for a terms page is the difference between
 * skimmable and unusable.
 */
export function DocumentSection({
  heading,
  children,
}: {
  heading: string;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-[0.98rem] font-bold text-text">{heading}</h2>
      <div className="flex flex-col gap-2 text-[0.88rem] leading-[1.9] text-text-soft">
        {children}
      </div>
    </section>
  );
}
