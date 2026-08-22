import { describe, expect, it } from 'vitest';
import { cancellationLines } from '@/features/account/CancelSheet';
import type { CancellationPreviewResponse } from '@/api/types';

function preview(
  over: Partial<CancellationPreviewResponse> = {},
): CancellationPreviewResponse {
  return {
    tier: 'partial',
    hoursUntilStart: 30,
    hoursUntilNextTier: 6,
    penaltyRial: 750_000,
    refundRial: 750_000,
    guaranteeFeeRefundRial: 0,
    escrowedRial: 1_500_000,
    cancellable: true,
    ...over,
  };
}

/**
 * What the client is told they will be charged for cancelling. Wrong numbers
 * here are worse than a crash: the sheet still works, the client agrees, and
 * the amount that leaves their escrow is not the one they consented to.
 */
describe('cancellationLines', () => {
  it('shows the penalty as a debit and the refund as the total', () => {
    const lines = cancellationLines(preview());
    expect(lines[0]?.kind).toBe('debit');
    expect(lines[0]?.rial).toBe(750_000);
    expect(lines.find((l) => l.kind === 'total')?.rial).toBe(750_000);
  });

  it('adds the returned guarantee fee into the refund total', () => {
    // The free tier is the only one where the fee comes back. The client's
    // total refund is escrow + fee, and quoting only the escrow would
    // understate it — a rare bug, in that it makes the product look worse
    // than it is, but still a wrong number.
    const lines = cancellationLines(
      preview({
        tier: 'free',
        penaltyRial: 0,
        refundRial: 1_500_000,
        guaranteeFeeRefundRial: 175_000,
      }),
    );
    expect(lines.find((l) => l.kind === 'total')?.rial).toBe(1_675_000);
  });

  it('keeps a zero refund visible', () => {
    // The case that most needs saying out loud: inside the near window the
    // whole floor is forfeit and nothing comes back. Hiding a zero total
    // would leave the sheet showing a penalty and no consequence.
    const lines = cancellationLines(
      preview({
        tier: 'full',
        penaltyRial: 1_500_000,
        refundRial: 0,
        guaranteeFeeRefundRial: 0,
        hoursUntilNextTier: null,
      }),
    );
    const total = lines.find((l) => l.kind === 'total');
    expect(total?.rial).toBe(0);
    expect(total?.hideWhenZero).toBe(false);
  });
});
