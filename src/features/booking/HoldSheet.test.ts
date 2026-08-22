import { describe, expect, it } from 'vitest';
import { checkoutLines } from '@/features/booking/HoldSheet';
import type { ReservationMoneyResponse } from '@/api/types';

const POLICY = {
  farHours: 48,
  nearHours: 24,
  midPenaltyBp: 5000,
  disputeWindowHours: 24,
};

function money(
  over: Partial<ReservationMoneyResponse> = {},
): ReservationMoneyResponse {
  return {
    totalPriceRial: 5_000_000,
    depositFloorBp: 3000,
    depositRial: 1_500_000,
    guaranteeFeeRial: 175_000,
    payableNowRial: 1_675_000,
    walletAppliedRial: 0,
    remainderRial: 3_500_000,
    remainderStatus: 'not_due',
    cancellationPolicy: POLICY,
    ...over,
  };
}

/**
 * The one arithmetic claim this screen makes: what the gateway is about to
 * charge. Getting it wrong does not look like a bug — it looks like a working
 * checkout quoting the wrong number, which is the worst failure mode a
 * payment screen has.
 */
describe('checkoutLines', () => {
  it('quotes payableNow as the total, never the service price', () => {
    const total = checkoutLines(money()).find((l) => l.kind === 'total');
    expect(total?.rial).toBe(1_675_000);
    // The trap this test exists for.
    expect(total?.rial).not.toBe(5_000_000);
  });

  it('shows the deposit at the floor with its rate', () => {
    const lines = checkoutLines(money());
    expect(lines[1]?.label).toContain('۳۰');
    expect(lines[1]?.rial).toBe(1_500_000);
  });

  it('keeps the guarantee fee as its own line, never folded into the deposit', () => {
    const lines = checkoutLines(money());
    const guarantee = lines.find((l) => l.rial === 175_000);
    expect(guarantee).toBeDefined();
    // Deposit and fee are separate figures that happen to sum to the total.
    expect((lines[1]?.rial ?? 0) + (guarantee?.rial ?? 0)).toBe(1_675_000);
  });

  it('handles a deposit above the floor: the fee does not move with it', () => {
    // The guarantee fee is a share of the SERVICE price, so two clients
    // booking the same haircut owe the same fee whether one pays 30% and the
    // other 100%. A fee computed off the deposit would be wrong here.
    const lines = checkoutLines(
      money({
        depositRial: 5_000_000,
        payableNowRial: 5_175_000,
        remainderRial: 0,
      }),
    );
    expect(lines.find((l) => l.rial === 175_000)).toBeDefined();
    expect(lines.find((l) => l.kind === 'total')?.rial).toBe(5_175_000);
  });

  it('still renders a total line for a free booking', () => {
    // Every other line drops out at zero. The total must not, or the sheet
    // renders empty and reads as a load failure rather than as "free".
    const lines = checkoutLines(
      money({
        totalPriceRial: 0,
        depositRial: 0,
        guaranteeFeeRial: 0,
        payableNowRial: 0,
        remainderRial: 0,
      }),
    );
    const total = lines.find((l) => l.kind === 'total');
    expect(total).toBeDefined();
    expect(total?.hideWhenZero).toBe(false);
  });
});

describe('checkoutLines — paying from credit', () => {
  it('adds a credit line and nets the total when credit was applied', () => {
    const lines = checkoutLines(
      money({ payableNowRial: 1_675_000, walletAppliedRial: 1_675_000 }),
    );

    const credit = lines.find((l) => l.kind === 'credit');
    expect(credit).toBeDefined();
    // Negative, so the breakdown reads as a deduction rather than a charge.
    expect(credit?.rial).toBe(-1_675_000);

    const total = lines.find((l) => l.kind === 'total');
    expect(total?.rial).toBe(0);
  });

  it('shows no credit line on an ordinary card booking', () => {
    const lines = checkoutLines(money({ walletAppliedRial: 0 }));
    expect(lines.some((l) => l.kind === 'credit')).toBe(false);
    expect(lines.find((l) => l.kind === 'total')?.rial).toBe(1_675_000);
  });

  it('still states a zero total, so the sheet never looks unloaded', () => {
    const lines = checkoutLines(
      money({ payableNowRial: 1_675_000, walletAppliedRial: 1_675_000 }),
    );
    const total = lines.find((l) => l.kind === 'total');
    expect(total?.hideWhenZero).toBe(false);
  });
});
