import { Checkbox } from '@/components/Checkbox';
import { formatToman } from '@/domain/money';
import { strings } from '@/lib/strings';

interface WalletPayOptionProps {
  balanceRial: number;
  payableNowRial: number;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}

/**
 * "Pay this booking from my credit."
 *
 * Renders nothing when the balance is zero — an empty wallet has nothing to
 * offer and a greyed-out row that says so is noise on the one screen where
 * the client is trying to commit.
 *
 * When the balance is short the row is still shown, disabled, with the amount
 * needed. That is deliberate: silently hiding the option from someone who
 * knows they have credit reads as a bug, and naming the shortfall is the only
 * answer that helps.
 *
 * The server decides the actual amount — the request carries a boolean, never
 * a figure. This component only says whether it is worth asking.
 */
export function WalletPayOption({
  balanceRial,
  payableNowRial,
  checked,
  onChange,
  disabled = false,
}: WalletPayOptionProps) {
  if (balanceRial <= 0) return null;

  // Full coverage only, matching what the API supports. Partial credit would
  // need the wallet debited while a card payment is still in flight; see the
  // note on the server's createHold.
  const covers = balanceRial >= payableNowRial;

  return (
    <div className="flex flex-col gap-1.5 rounded-md border border-hair bg-bg-deep px-3 py-2.5">
      <p className="text-[0.78rem] text-text-faint">
        {strings.money.walletPayAvailable(formatToman(balanceRial))}
      </p>

      {covers ? (
        <>
          <Checkbox
            checked={checked}
            disabled={disabled}
            onChange={() => onChange(!checked)}
          >
            <span className="text-[0.88rem] font-semibold text-text">
              {strings.money.walletPayUse}
            </span>
          </Checkbox>
          {checked && (
            <p className="text-[0.78rem] leading-relaxed text-accent">
              {strings.money.walletPayCovered}
            </p>
          )}
        </>
      ) : (
        <p className="text-[0.78rem] leading-relaxed text-text-soft">
          {strings.money.walletPayShort(formatToman(payableNowRial))}
        </p>
      )}
    </div>
  );
}
