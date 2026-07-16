import { useEffect, useState } from 'react';
import { useLocation } from 'wouter';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { Spinner } from '@/components/Spinner';
import { useSession } from '@/auth/session';
import { formatPhone } from '@/lib/format';
import { strings } from '@/lib/strings';
import { NameEditor } from '@/features/account/NameEditor';
import { ReservationList } from '@/features/account/ReservationList';

type Tab = 'account' | 'reservations';

interface TabButtonProps {
  active: boolean;
  onClick: () => void;
  children: string;
}

function TabButton({ active, onClick, children }: TabButtonProps) {
  return (
    <Button
      type="button"
      role="tab"
      aria-selected={active}
      variant={active ? 'primary' : 'ghost'}
      onClick={onClick}
      className="flex-1"
    >
      {children}
    </Button>
  );
}

export default function ProfilePage() {
  const session = useSession();
  const [, navigate] = useLocation();
  const [tab, setTab] = useState<Tab>('account');

  useEffect(() => {
    if (session.status === 'anonymous') {
      navigate('/login?next=/profile', { replace: true });
    }
  }, [session.status, navigate]);

  if (session.status !== 'authenticated' || !session.client) {
    return (
      <main className="flex min-h-screen items-center justify-center p-[clamp(1rem,4vw,2.5rem)]">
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
      <div role="tablist" className="mb-4 flex gap-2">
        <TabButton active={tab === 'account'} onClick={() => setTab('account')}>
          {strings.account.tabAccount}
        </TabButton>
        <TabButton active={tab === 'reservations'} onClick={() => setTab('reservations')}>
          {strings.account.tabReservations}
        </TabButton>
      </div>

      {tab === 'account' ? (
        <Card className="flex flex-col gap-4">
          <NameEditor client={client} onUpdated={session.updateClient} />

          <div className="border-t border-hair pt-4">
            <p className="text-[0.85rem] text-text-soft">{strings.account.phoneLabel}</p>
            <p className="mt-1 text-[0.95rem] font-bold text-text tabular-nums">
              {formatPhone(client.phone)}
            </p>
            <p className="mt-1 text-[0.78rem] text-text-faint">{strings.account.phoneImmutableHint}</p>
          </div>

          <Button variant="ghost" block onClick={() => void handleLogout()}>
            {strings.account.logout}
          </Button>
        </Card>
      ) : (
        <ReservationList />
      )}
    </main>
  );
}
