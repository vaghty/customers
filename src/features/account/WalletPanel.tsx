import { getWallet, getWalletLedger } from '@/api/wallet';
import { useResource } from '@/application/resource';
import type { WalletBalanceResponse, WalletLedgerResponse } from '@/api/types';
import { Card, CardTitle, Stat, Tag } from '@/ui';
import { EmptyState } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { Skeleton } from '@/components/Skeleton';
import { formatToman } from '@/domain/money';
import { jalaliDayLabel, tehranDateOf } from '@/domain/time';
import { errorMessage, strings } from '@/lib/strings';
import { ApiError } from '@/api/errors';

const LEDGER_PAGE_SIZE = 20;

/**
 * Turns a ledger reason code into Persian.
 *
 * Falls back to the raw code rather than to a generic "transaction": the
 * reasons come from the backend's ledger and new ones get added there. A row
 * reading `instant_settlement_fee` is ugly but tells the client and a support
 * agent what happened; a row reading «تراکنش» hides it from both.
 */
function reasonLabel(reason: string): string {
  return strings.money.walletReason[reason] ?? reason;
}

export function WalletPanel() {
  const balance = useResource<WalletBalanceResponse>(
    '/clients/me/wallet',
    () => getWallet(),
    // A balance changes only when the client acts, and every action that moves
    // it invalidates this key. 60s keeps a tab switch from re-fetching.
    { staleMs: 60_000 },
  );

  const ledger = useResource<WalletLedgerResponse>(
    '/clients/me/wallet/ledger',
    () => getWalletLedger({ limit: LEDGER_PAGE_SIZE }),
    { staleMs: 60_000 },
  );

  if (balance.error) {
    return (
      <ErrorState
        title={strings.money.walletTitle}
        description={errorMessage(
          balance.error instanceof ApiError ? balance.error.code : 'UNKNOWN',
        )}
      />
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardTitle>{strings.money.walletTitle}</CardTitle>
        {balance.isLoading || !balance.data ? (
          <Skeleton className="h-16 w-full rounded-md" />
        ) : (
          <Stat
            label={strings.money.walletBalance}
            value={formatToman(balance.data.balanceRial)}
            tone={balance.data.balanceRial > 0 ? 'accent' : 'neutral'}
          />
        )}
        <p className="vg-card__body">{strings.money.walletExplainer}</p>
      </Card>

      <Card>
        <CardTitle>{strings.money.walletLedgerTitle}</CardTitle>
        {ledger.isLoading || !ledger.data ? (
          <Skeleton className="h-24 w-full rounded-md" />
        ) : ledger.data.items.length === 0 ? (
          <EmptyState
            title={strings.money.walletEmpty}
            description={strings.money.walletExplainer}
          />
        ) : (
          <ul className="flex flex-col">
            {ledger.data.items.map((entry) => {
              const credited = entry.amountRial >= 0;
              return (
                <li
                  key={entry.id}
                  className="flex items-baseline justify-between gap-3 border-b border-hair py-3 last:border-b-0"
                >
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="truncate text-(length:--text-sm) text-text">
                      {reasonLabel(entry.reason)}
                    </span>
                    <span className="text-(length:--text-2xs) text-text-faint">
                      {jalaliDayLabel(tehranDateOf(new Date(entry.occurredAt)))}
                    </span>
                  </span>
                  {/* Sign and colour both. A credit that is only green is
                      invisible to roughly one man in twelve. */}
                  <Tag tone={credited ? 'positive' : 'negative'}>
                    {credited ? '+' : '−'}
                    {formatToman(Math.abs(entry.amountRial))}
                  </Tag>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
