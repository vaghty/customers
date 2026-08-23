import { useEffect } from 'react';
import { useLocation, useSearchParams } from 'wouter';
import { Spinner } from '@/components/Spinner';
import { useSession } from '@/auth/session';
import { formatPhone } from '@/domain/money';
import { strings } from '@/lib/strings';
import { pageTitle, useHead } from '@/lib/useHead';
import { accountCopy } from '@/features/account/copy';
import { CredibilityPanel } from '@/features/account/CredibilityPanel';
import { NameEditor } from '@/features/account/NameEditor';
import { ReservationList } from '@/features/account/ReservationList';
import { WalletPanel } from '@/features/account/WalletPanel';
import { Button, Card, Tabs } from '@/ui';

type Tab = 'account' | 'reservations' | 'wallet';

const TABS = [
  { value: 'account', label: accountCopy.tabAccount },
  { value: 'reservations', label: accountCopy.tabReservations },
  { value: 'wallet', label: strings.money.walletTitle },
] as const satisfies readonly { value: Tab; label: string }[];

/** The URL is the source of truth for the tab, so the bottom nav can deep-link. */
function tabFromParam(value: string | null): Tab {
  return value === 'reservations' || value === 'wallet' ? value : 'account';
}

function pathForTab(tab: Tab): string {
  return tab === 'account' ? '/profile' : `/profile?tab=${tab}`;
}

export default function ProfilePage() {
  const session = useSession();
  const [, navigate] = useLocation();
  const [searchParams] = useSearchParams();

  // `replace` keeps tab toggling out of the back-button history — otherwise
  // Back from the wallet lands on the bookings tab rather than leaving the
  // profile, which is never what the gesture meant.
  const tab = tabFromParam(searchParams.get('tab'));

  // The title tracks the tab, because the tab is in the URL: a bookmark or a
  // back-button entry for «رزروهای من» that is titled «حساب کاربری» is
  // describing a different page than the one it opens.
  useHead({
    title: pageTitle(
      tab === 'reservations'
        ? strings.head.reservations
        : tab === 'wallet'
          ? strings.head.wallet
          : strings.head.profile,
    ),
  });
  const selectTab = (next: Tab) =>
    navigate(pathForTab(next), { replace: true });

  useEffect(() => {
    if (session.status === 'anonymous') {
      navigate('/login?next=/profile', { replace: true });
    }
  }, [session.status, navigate]);

  if (session.status !== 'authenticated' || !session.client) {
    return (
      <main className="flex flex-1 items-center justify-center p-[clamp(1rem,4vw,2.5rem)]">
        <Spinner label={strings.common.loading} />
      </main>
    );
  }

  const client = session.client;

  async function handleLogout() {
    await session.logout();
    navigate('/');
  }

  return (
    <main className="mx-auto max-w-[560px] p-[clamp(1rem,4vw,2.5rem)]">
      <Tabs
        items={TABS}
        value={tab}
        onChange={selectTab}
        label={accountCopy.tabsLabel}
        className="mb-5"
      />

      {tab === 'account' ? (
        <div className="flex flex-col gap-4">
        <Card className="flex flex-col gap-4">
          <NameEditor client={client} onUpdated={session.updateClient} />

          <div className="border-t border-hair pt-4">
            <p className="text-[0.85rem] text-text-soft">
              {accountCopy.phoneLabel}
            </p>
            <p className="mt-1 text-[0.95rem] font-bold text-text tabular-nums">
              {formatPhone(client.phone)}
            </p>
            <p className="mt-1 text-[0.78rem] text-text-faint">
              {accountCopy.phoneImmutableHint}
            </p>
          </div>

          <Button variant="secondary" block onClick={() => void handleLogout()}>
            {accountCopy.logout}
          </Button>
        </Card>

        {/* Under the account details rather than above them: most clients
            have a clean record and the panel then says so in one line, which
            is reassurance, not the reason they opened this screen. */}
        <CredibilityPanel />
        </div>
      ) : tab === 'reservations' ? (
        <ReservationList />
      ) : (
        <WalletPanel />
      )}
    </main>
  );
}
