import { useEffect, useMemo, useState } from 'react';
import type { QuoteResponse } from '@/api/types';
import { faDigits, formatToman } from '@/domain/money';
import { strings } from '@/lib/strings';

interface DepositChooserProps {
  quote: QuoteResponse;
  /** Rial. Debounced by the parent before it becomes a request. */
  onChange: (depositRial: number) => void;
  disabled?: boolean;
}

/** Basis points → a Persian percentage, e.g. 3000 → «۳۰٪». */
function bpLabel(bp: number): string {
  return `${faDigits(Math.round(bp / 100))}٪`;
}

/**
 * Rounds to a whole Toman so the slider can never produce a Rial amount whose
 * last digit is invisible to the user. Everything the client sees is Toman;
 * a deposit of 1,500,003 Rial displays as 150,000 Toman and then fails to
 * match the total, which reads as a bug in the arithmetic.
 */
function snapToToman(rial: number): number {
  return Math.round(rial / 10) * 10;
}

/**
 * Lets the client choose how much of the service price to pay now, between
 * the provider's floor and the full price.
 *
 * ── WHY THIS EXISTS ───────────────────────────────────────────────────────
 *
 * The deposit floor is the minimum the provider will accept. A client may pay
 * more, and the reason they would is the part that has to be on screen: the
 * cancellation penalty is computed on the FLOOR, never on what was actually
 * deposited, so paying more is never punished — and it raises the client's
 * credibility, which lowers the floor asked of them at every provider on the
 * platform. That is a real incentive with no cash cost to anyone, and it is
 * invisible unless the UI says it.
 *
 * ── WHY THE NUMBERS COME FROM THE SERVER ──────────────────────────────────
 *
 * The component never computes a fee. It moves a slider and shows what
 * `GET /public/providers/:username/quote` says that costs. The floor is
 * blended across a multi-service basket, the guarantee fee is capped, and
 * both rules live in the pricing engine — a second implementation here would
 * be wrong the first time either changed.
 */
export function DepositChooser({
  quote,
  onChange,
  disabled = false,
}: DepositChooserProps) {
  // Where the thumb is, and what the server was last asked to price. Both are
  // state rather than one being a ref: the debounce below reads `sent` during
  // render-adjacent work, and a ref read during render is not safe under
  // concurrent rendering.
  const [value, setValue] = useState(quote.depositRial);
  const [sent, setSent] = useState(quote.depositRial);
  const [seenQuote, setSeenQuote] = useState(quote);

  // Adjusting state during render rather than in an effect — the documented
  // pattern for "a prop changed and local state derived from it is now
  // wrong". In an effect this would paint one frame with the thumb in a
  // position whose price is not the one shown beneath it.
  if (seenQuote !== quote) {
    setSeenQuote(quote);
    // The server clamped the request into the allowed band, so snap the thumb
    // to where it actually landed.
    if (quote.depositClamped) {
      setValue(quote.depositRial);
      setSent(quote.depositRial);
    }
  }

  // Re-price at most once every 250ms while dragging. Without this a drag
  // across the track fires ~60 requests, and the last response to arrive is
  // not necessarily the last one asked for.
  useEffect(() => {
    if (value === sent) return;
    const timer = setTimeout(() => {
      setSent(value);
      onChange(value);
    }, 250);
    return () => clearTimeout(timer);
  }, [value, sent, onChange]);

  const floorNote = useMemo(
    () =>
      quote.floorReason === 'service'
        ? strings.money.depositFloorByProvider(bpLabel(quote.depositFloorBp))
        : strings.money.depositFloorByPlatform(bpLabel(quote.depositFloorBp)),
    [quote.floorReason, quote.depositFloorBp],
  );

  // Nothing to choose: the floor already is the full price, either because the
  // provider asks for 100% or because credibility has pushed this client there.
  if (quote.minDepositRial >= quote.maxDepositRial) {
    return <p className="vg-field__hint">{floorNote}</p>;
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <label
          className="vg-field__label"
          htmlFor="deposit-amount"
        >
          {strings.money.depositChooserTitle}
        </label>
        <output
          htmlFor="deposit-amount"
          className="text-(length:--text-md) font-bold text-text [font-variant-numeric:tabular-nums]"
        >
          {formatToman(value)}
        </output>
      </div>

      <input
        id="deposit-amount"
        type="range"
        className="vg-range"
        min={quote.minDepositRial}
        max={quote.maxDepositRial}
        // One Toman per step. A finer step produces amounts the display
        // rounds away; a coarser one makes the full-price end unreachable
        // when the price is not a round number.
        step={10}
        value={value}
        disabled={disabled}
        onChange={(event) => setValue(snapToToman(Number(event.target.value)))}
        aria-valuetext={formatToman(value)}
      />

      {/* The two ends of the track are named and tappable, so a client who
          wants the minimum or the full price does not have to drag a thumb
          to a pixel — which on a phone is the difference between the feature
          being usable and being decorative. */}
      <div className="flex justify-between text-(length:--text-2xs) text-text-faint">
        <button
          type="button"
          className="underline-offset-2 hover:underline"
          disabled={disabled}
          onClick={() => setValue(quote.minDepositRial)}
        >
          {strings.money.depositMin} · {formatToman(quote.minDepositRial)}
        </button>
        <button
          type="button"
          className="underline-offset-2 hover:underline"
          disabled={disabled}
          onClick={() => setValue(quote.maxDepositRial)}
        >
          {strings.money.depositFull} · {formatToman(quote.maxDepositRial)}
        </button>
      </div>

      <p className="vg-field__hint">{strings.money.depositChooserHint}</p>
      <p className="vg-field__hint">{floorNote}</p>
      {quote.depositClamped && (
        <p className="vg-field__hint" role="status">
          {strings.money.depositClampedNote}
        </p>
      )}
    </div>
  );
}
