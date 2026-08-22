import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { Skeleton } from '@/components/Skeleton';
import { BrandMark } from '@/components/BrandMark';
import {
  BackIcon,
  CheckIcon,
  MoonIcon,
  ShareIcon,
  SunIcon,
  UserIcon,
} from '@/components/icons';
import { useSession } from '@/auth/session';
import { formatPhone } from '@/domain/money';
import { strings } from '@/lib/strings';
import { toggleTheme, useTheme } from '@/lib/theme';
import type { HeaderVariant } from '@/components/layout/chrome';
import { Button } from '@/ui';

const ICON_BUTTON =
  'flex h-11 w-11 flex-none items-center justify-center rounded-full text-text transition-colors duration-150 ease-(--ease) hover:bg-surface-hover active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2';

/**
 * Brand lockup — the وقتی mark + wordmark, always a link home.
 *
 * The `.vg-brand` recipe (mark size, gap, weight, hover tilt) is generated
 * into `styles/brand.css` from the same source as the landing site's `.brand`,
 * so the lockup a visitor saw on the marketing page is the one they see here.
 */
function Wordmark() {
  return (
    <Link
      href="/"
      className="vg-brand rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2"
      aria-label={strings.nav.goHome}
    >
      <BrandMark size={1.5} />
      <span className="text-[1.05rem]">{strings.brand.wordmark}</span>
    </Link>
  );
}

/**
 * Desktop-only primary nav. Mobile gets the same destinations from the bottom
 * tab bar, so duplicating them in a cramped app bar would be noise.
 */
function DesktopNav() {
  const [path] = useLocation();

  const items = [
    { href: '/', label: strings.nav.home, active: path === '/' },
    {
      href: '/profile?tab=reservations',
      label: strings.nav.bookings,
      active: path === '/profile',
    },
  ];

  return (
    <nav
      className="ms-4 hidden items-center gap-1 md:flex"
      aria-label={strings.nav.primaryNavLabel}
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={item.active ? 'page' : undefined}
          className={[
            'rounded-sm px-3 py-2 text-[0.85rem] font-semibold transition-colors duration-150 ease-(--ease)',
            'focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2',
            item.active ? 'text-accent' : 'text-text-soft hover:text-text',
          ].join(' ')}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}

/** Light/dark switch. The choice is persisted; until one is made we follow the OS. */
function ThemeToggle() {
  const { theme } = useTheme();
  const label =
    theme === 'dark' ? strings.nav.themeToLight : strings.nav.themeToDark;

  return (
    <button
      type="button"
      className={ICON_BUTTON}
      onClick={toggleTheme}
      aria-label={label}
      title={label}
    >
      {theme === 'dark' ? (
        <SunIcon className="h-5 w-5" />
      ) : (
        <MoonIcon className="h-5 w-5" />
      )}
    </button>
  );
}

/** Session-aware right slot: login CTA when anonymous, account link when not. */
function AuthSlot() {
  const { status, client } = useSession();
  const [, navigate] = useLocation();

  if (status === 'restoring') {
    return <Skeleton className="h-9 w-20 rounded-sm" />;
  }

  if (status === 'authenticated' && client) {
    return (
      <Button
        variant="secondary"
        size="sm"
        onClick={() => navigate('/profile')}
        className="flex max-w-[10rem] items-center gap-2"
      >
        <UserIcon className="h-4 w-4 flex-none text-text-soft" />
        <span className="truncate">
          {client.name ?? formatPhone(client.phone)}
        </span>
      </Button>
    );
  }

  return (
    <Button variant="primary" size="sm" onClick={() => navigate('/login')}>
      {strings.nav.login}
    </Button>
  );
}

/**
 * Share the current page. Prefers the native share sheet (the common case on
 * the mobile devices this app targets) and falls back to copying the link,
 * confirmed inline so the header needs no toast plumbing of its own.
 */
function ShareButton() {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    },
    [],
  );

  const handleShare = useCallback(async () => {
    const url = window.location.href;

    if (navigator.share) {
      try {
        await navigator.share({ title: strings.brand.wordmark, url });
        return;
      } catch (err) {
        // The user dismissing the share sheet is not a failure to fall back from.
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      timeoutRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked (insecure context / denied permission) — nothing
      // useful to say, and the URL is already visible in the address bar.
    }
  }, []);

  return (
    <button
      type="button"
      className={ICON_BUTTON}
      onClick={() => void handleShare()}
      aria-label={copied ? strings.nav.shareCopied : strings.nav.share}
      title={copied ? strings.nav.shareCopied : strings.nav.share}
    >
      {copied ? (
        <CheckIcon className="h-5 w-5 text-accent" />
      ) : (
        <ShareIcon className="h-5 w-5" />
      )}
    </button>
  );
}

interface HeaderProps {
  variant: HeaderVariant;
  share: boolean;
}

/**
 * The app's one header. `full` carries the site nav (wordmark + account
 * slot); `minimal` is the focused variant used on the provider page and the
 * login/payment legs, where a back affordance matters more than site nav.
 */
export function Header({ variant, share }: HeaderProps) {
  const [, navigate] = useLocation();

  function handleBack() {
    // A provider link opened cold has no in-app history to pop.
    if (window.history.length > 1) window.history.back();
    else navigate('/');
  }

  return (
    <header className="vg-appbar sticky top-0 z-30">
      <div className="mx-auto flex h-14 max-w-[1080px] items-center gap-1 px-[clamp(0.75rem,3vw,2rem)]">
        {variant === 'minimal' && (
          <button
            type="button"
            className={ICON_BUTTON}
            onClick={handleBack}
            aria-label={strings.nav.back}
          >
            <BackIcon className="h-5 w-5" />
          </button>
        )}

        <Wordmark />
        {variant === 'full' && <DesktopNav />}

        <div className="ms-auto flex items-center gap-1">
          {share && <ShareButton />}
          <ThemeToggle />
          {variant === 'full' && <AuthSlot />}
        </div>
      </div>
    </header>
  );
}
