import { useLocation } from 'wouter';
import { useSession } from '@/auth/session';
import { pageTitle, useHead } from '@/lib/useHead';
import { setMode, useTheme, type ThemeMode } from '@/lib/theme';
import { openInstallGuide } from '@/pwa/guideBus';
import { settingsCopy as C } from '@/features/settings/copy';
import { Button, Card, CardTitle } from '@/ui';

const MODES: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: C.themeLight },
  { value: 'dark', label: C.themeDark },
  { value: 'system', label: C.themeSystem },
];

/**
 * `/settings` — the route this app was missing while `providers/` had one.
 *
 * The reason it matters more than a settings page usually does: the header's
 * theme control is a two-state toggle, so the moment a client taps it once
 * they are pinned to an explicit light or dark choice with **no way back to
 * following the OS**. `system` is the default every new install starts in and
 * was unreachable for anyone who had ever touched the toggle. This is where it
 * comes back.
 *
 * A radiogroup rather than three loose buttons: these are three mutually
 * exclusive values of one setting, and that is what tells a screen-reader user
 * so.
 */
export default function SettingsPage() {
  const [, navigate] = useLocation();
  const session = useSession();
  const { mode } = useTheme();

  useHead({ title: pageTitle(C.title) });

  async function handleLogout() {
    await session.logout();
    navigate('/');
  }

  return (
    <main className="mx-auto flex w-full max-w-[560px] flex-col gap-4 p-[clamp(1rem,4vw,2.5rem)]">
      <Card>
        <CardTitle as="h1">{C.themeTitle}</CardTitle>

        <div
          role="radiogroup"
          aria-label={C.themeGroupLabel}
          className="flex flex-wrap gap-2"
        >
          {MODES.map((option) => {
            const selected = mode === option.value;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => setMode(option.value)}
                className={[
                  'rounded-full border px-4 py-2 text-[0.85rem] font-semibold transition-colors duration-150 ease-(--ease)',
                  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                  // Selection carries border AND fill AND weight, never the
                  // accent alone — the same rule the rest of the system follows.
                  selected
                    ? 'border-accent/40 bg-accent-wash text-accent'
                    : 'border-card-border text-text-soft hover:bg-surface-hover',
                ].join(' ')}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <p className="vg-card__body">{C.themeHint}</p>
      </Card>

      <Card>
        <CardTitle>{C.appTitle}</CardTitle>
        <Button variant="secondary" block onClick={openInstallGuide}>
          {C.installGuide}
        </Button>
        <Button variant="ghost" block onClick={() => navigate('/help')}>
          {C.help}
        </Button>
      </Card>

      {session.status === 'authenticated' && (
        <Card>
          <CardTitle>{C.accountTitle}</CardTitle>
          <Button
            variant="ghost"
            block
            onClick={() => navigate('/profile?tab=reservations')}
          >
            {C.reservations}
          </Button>
          <Button
            variant="ghost"
            block
            onClick={() => navigate('/profile?tab=wallet')}
          >
            {C.wallet}
          </Button>
          <Button variant="secondary" block onClick={() => void handleLogout()}>
            {C.logout}
          </Button>
        </Card>
      )}
    </main>
  );
}
