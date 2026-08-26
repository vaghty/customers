import { CalendarIcon, CardIcon, ShieldIcon } from '@/components/icons';
import { homeCopy } from '@/features/home/copy';

const H = homeCopy;

const FACTS = [
  { Icon: ShieldIcon, title: H.trustDepositTitle, body: H.trustDepositBody },
  { Icon: CardIcon, title: H.trustCancelTitle, body: H.trustCancelBody },
  { Icon: CalendarIcon, title: H.trustNoCallTitle, body: H.trustNoCallBody },
];

/**
 * Three facts about how booking here works.
 *
 * ── WHY IT SITS IN THE MIDDLE OF THE PAGE ─────────────────────────────────
 *
 * Vaghty charges a deposit before the appointment, and that is the single
 * most common reason a first-time visitor abandons. It has to be explained.
 * But explaining it at the top means answering an objection the visitor has
 * not formed yet, which does not reassure anyone — it plants the doubt. So it
 * goes where the objection actually forms: after they have scrolled through
 * salons and started to consider one, and before the exhaustive directory
 * where they would pick.
 *
 * ── THE COPY NAMES THE MECHANIC, NOT A FEELING ────────────────────────────
 *
 * «فقط بخشی از مبلغ را آنلاین می‌دهی، باقی را سر صندلی» is a fact someone
 * can act on. «خیالت راحت باشد» is a promise with nothing behind it. The same
 * rule holds on the cancellation line: the app's whole position is that a
 * cancellation is *priced, never blocked*, and stating that plainly here is
 * what makes the priced cancellation sheet later feel like a policy the
 * visitor was told about rather than a charge sprung on them.
 */
export function TrustStrip() {
  return (
    <section
      aria-label={H.trustTitle}
      className="vg-surface grid gap-3 p-4 sm:grid-cols-3"
    >
      {FACTS.map(({ Icon, title, body }) => (
        <div key={title} className="flex items-start gap-2.5">
          <span className="flex h-8 w-8 flex-none items-center justify-center rounded-md bg-accent-wash text-accent">
            <Icon className="h-4 w-4" />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-[0.8rem] font-bold text-text">{title}</span>
            <span className="text-[0.75rem] leading-relaxed text-text-faint">
              {body}
            </span>
          </div>
        </div>
      ))}
    </section>
  );
}
