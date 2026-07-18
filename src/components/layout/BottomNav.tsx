import type { ReactNode } from 'react';
import { Link, useLocation, useSearchParams } from 'wouter';
import { BookingsIcon, HomeIcon, UserIcon } from '@/components/icons';
import { strings } from '@/lib/strings';

interface Tab {
  href: string;
  label: string;
  icon: ReactNode;
  /** Matches the tab against the current path + `?tab=` value. */
  isActive: (path: string, tab: string | null) => boolean;
}

const TABS: Tab[] = [
  {
    href: '/',
    label: strings.nav.home,
    icon: <HomeIcon className="h-[1.35rem] w-[1.35rem]" />,
    isActive: (path) => path === '/',
  },
  {
    href: '/profile?tab=reservations',
    label: strings.nav.bookings,
    icon: <BookingsIcon className="h-[1.35rem] w-[1.35rem]" />,
    isActive: (path, tab) => path === '/profile' && tab === 'reservations',
  },
  {
    href: '/profile',
    label: strings.nav.account,
    icon: <UserIcon className="h-[1.35rem] w-[1.35rem]" />,
    isActive: (path, tab) => path === '/profile' && tab !== 'reservations',
  },
];

/**
 * Mobile primary navigation. Thumb-reachable tabs pinned to the bottom edge,
 * hidden from `md` up where the header's nav is comfortably reachable.
 *
 * Anonymous taps on the account/bookings tabs need no special handling — they
 * land on `/profile`, which already bounces to `/login?next=/profile`.
 */
export function BottomNav() {
  const [path] = useLocation();
  const [searchParams] = useSearchParams();
  const tab = searchParams.get('tab');

  return (
    <nav
      className="vg-bottomnav fixed inset-x-0 bottom-0 z-30 pb-[env(safe-area-inset-bottom)] md:hidden"
      aria-label={strings.nav.primaryNavLabel}
    >
      <ul className="mx-auto flex max-w-[520px] items-stretch">
        {TABS.map((item) => {
          const active = item.isActive(path, tab);
          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={[
                  'flex min-h-[3.5rem] flex-col items-center justify-center gap-1 px-1 py-2 text-[0.68rem] font-semibold transition-colors duration-150 ease-(--ease)',
                  'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent',
                  active
                    ? 'text-accent'
                    : 'text-text-faint hover:text-text-soft',
                ].join(' ')}
              >
                {item.icon}
                <span>{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export default BottomNav;
