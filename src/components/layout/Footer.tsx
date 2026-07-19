import { Link } from 'wouter';
import { CalendarIcon } from '@/components/icons';
import { TrustSeal } from '@/components/TrustSeal';
import { strings } from '@/lib/strings';
// Function-only import: the guide itself lives in the PWA chunk, so linking to
// it from here costs a few bytes rather than pulling the sheet into the footer.
import { openInstallGuide } from '@/pwa/guideBus';

const NAV_LINK =
  'text-[0.8rem] text-text-soft transition-colors duration-150 ease-(--ease) hover:text-accent rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2';

const NAV_ITEMS = [
  { href: '/', label: strings.nav.home },
  { href: '/profile?tab=reservations', label: strings.nav.bookings },
  { href: '/profile', label: strings.nav.account },
];

/**
 * Site footer. Carries real in-app navigation (not just legal boilerplate) so
 * the end of a page is still a way forward. The legal entries are plain text
 * until those pages exist — deliberately not styled as links, so nothing
 * advertises a destination that would 404.
 */
export function Footer() {
  return (
    <footer className="mt-auto border-t border-hair bg-card-fill">
      <div className="mx-auto flex max-w-[1080px] flex-col gap-6 px-[clamp(1rem,4vw,2rem)] py-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:justify-between">
          {/* Brand */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span
                className="flex h-8 w-8 flex-none items-center justify-center rounded-md bg-accent text-accent-ink"
                aria-hidden="true"
              >
                <CalendarIcon className="h-[1.05rem] w-[1.05rem]" />
              </span>
              <span className="text-[1.05rem] font-bold text-text">
                {strings.brand.wordmark}
              </span>
            </div>
            <p className="max-w-[30ch] text-[0.8rem] leading-relaxed text-text-soft">
              {strings.footer.tagline}
            </p>
          </div>

          {/* In-app navigation */}
          <nav
            className="flex flex-col gap-2"
            aria-label={strings.footer.navTitle}
          >
            <h2 className="vg-card-title mb-0">{strings.footer.navTitle}</h2>
            {NAV_ITEMS.map((item) => (
              <Link key={item.href} href={item.href} className={NAV_LINK}>
                {item.label}
              </Link>
            ))}
          </nav>

          {/* Legal — placeholders until the pages exist. The trust seal lives
              here because it is the same kind of claim: who stands behind the
              site. Unlike the placeholders, it is a real destination. */}
          <div className="flex flex-col gap-2">
            <h2 className="vg-card-title mb-0">{strings.footer.legalTitle}</h2>
            <span className="text-[0.8rem] text-text-faint">
              {strings.footer.privacy}
            </span>
            <span className="text-[0.8rem] text-text-faint">
              {strings.footer.terms}
            </span>
            {/* The permanent way back to the install guide. Without it, anyone
                who dismissed the banner — or who is in an in-app browser and
                never saw one — has no route to the instructions at all. */}
            <button
              type="button"
              onClick={openInstallGuide}
              className="text-start text-[0.8rem] text-text-soft underline underline-offset-2 hover:text-text"
            >
              {strings.pwa.guideOpen}
            </button>
            <TrustSeal />
          </div>
        </div>

        <p className="border-t border-hair pt-4 text-center text-[0.75rem] text-text-faint">
          {strings.footer.rights}
        </p>
      </div>
    </footer>
  );
}

export default Footer;
