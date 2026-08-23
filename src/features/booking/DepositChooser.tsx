import { useEffect, useMemo, useState } from 'react';
import type { QuoteResponse } from '@/api/types';
import {
  faDigits,
  formatToman,
  fromToman,
  toLatinDigits,
  toToman,
  tomanInWords,
} from '@/domain/money';
import { strings } from '@/lib/strings';
import { cx, Field, Input } from '@/ui';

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

/** The presets the plan specifies, as basis points of the service price. */
const PRESET_BP = [3000, 5000, 10000] as const;

type Mode = 'preset' | 'custom';

/**
 * Lets the client choose how much of the service price to pay now, between
 * the provider's floor and the full price.
 *
 * ── WHY PRESETS AND NOT ONLY A SLIDER ─────────────────────────────────────
 *
 * This shipped first as a bare slider. A slider is the wrong primary control
 * here for a reason that only shows up on a phone: the three amounts anyone
 * actually wants — the floor, half, all of it — are three exact values, and
 * hitting an exact value by dragging a thumb across a 340px track is a game,
 * not a choice. The presets are the choice; the slider survives underneath as
 * the way to express something that is not one of them.
 *
 * ── WHY THE CUSTOM AMOUNT IS READ BACK IN WORDS ───────────────────────────
 *
 * Every other number on this flow is computed by the server and rendered.
 * This is the one the client types, and «۲۵۰۰۰۰۰» and «۲۵۰۰۰۰» are the same
 * shape at a glance. Spelling it out gives a second, structurally different
 * reading of the same value, so an extra zero is visible before the client is
 * charged for it. The same rule already governs the providers app, where it
 * guards a price being set; it applies at least as strongly on the side where
 * money actually leaves someone's account.
 *
 * ── WHY THE NUMBERS COME FROM THE SERVER ──────────────────────────────────
 *
 * The component never computes a fee. It picks an amount and shows what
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
  const [value, setValue] = useState(quote.depositRial);
  const [sent, setSent] = useState(quote.depositRial);
  const [seenQuote, setSeenQuote] = useState(quote);
  const [mode, setMode] = useState<Mode>('preset');
  /** What is in the custom box, in TOMAN, as typed. Kept as a string so a
   *  half-deleted entry does not snap to a number mid-edit. */
  const [customText, setCustomText] = useState('');

  // Adjusting state during render rather than in an effect — the documented
  // pattern for "a prop changed and local state derived from it is now
  // wrong". In an effect this would paint one frame with the amount in a
  // position whose price is not the one shown beneath it.
  if (seenQuote !== quote) {
    setSeenQuote(quote);
    if (quote.depositClamped) {
      setValue(quote.depositRial);
      setSent(quote.depositRial);
      if (mode === 'custom') setCustomText(String(toToman(quote.depositRial)));
    }
  }

  // Re-price at most once every 250ms while the amount is moving. Without
  // this a drag across the track fires ~60 requests, and the last response to
  // arrive is not necessarily the last one asked for.
  useEffect(() => {
    if (value === sent) return;
    const timer = setTimeout(() => {
      setSent(value);
      onChange(value);
    }, 250);
    return () => clearTimeout(timer);
  }, [value, sent, onChange]);

  /**
   * Whose rule set the floor, in that rule's own words.
   *
   * Exhaustive on purpose rather than `service ? … : platform`. When
   * `credibility` was added to the contract, the two-branch version quietly
   * routed it to the platform sentence — «حداقل ودیعه در وقتی ۱۰۰٪ است» —
   * which tells this client the platform charges everyone that, and they
   * find out it is false the moment a friend books the same service.
   *
   * The rate shown is `depositFloorBp`, the EFFECTIVE floor, which is what
   * the band above is built from. It is not re-derived here: which rule won
   * is the server's answer, not an inference from comparing numbers.
   */
  const floorNote = useMemo(() => {
    switch (quote.floorReason) {
      case 'service':
        return strings.money.depositFloorByProvider(
          bpLabel(quote.depositFloorBp),
        );
      case 'credibility':
        return strings.money.depositFloorByCredibility(
          bpLabel(quote.depositFloorBp),
        );
      case 'platform':
      default:
        return strings.money.depositFloorByPlatform(
          bpLabel(quote.depositFloorBp),
        );
    }
  }, [quote.floorReason, quote.depositFloorBp]);

  /**
   * A preset is offered only when it lands inside the allowed band. A ۳۰٪
   * button that silently produces ۵۰٪ because the floor is higher is worse
   * than no button: the client believes they chose the smaller amount.
   */
  const presets = useMemo(
    () =>
      PRESET_BP.map((bp) => ({
        bp,
        // Rounded to a whole Toman so the amount the button produces is the
        // amount the button shows.
        rial: fromToman(toToman((quote.totalPriceRial * bp) / 10000)),
      })).filter(
        (preset) =>
          preset.rial >= quote.minDepositRial &&
          preset.rial <= quote.maxDepositRial,
      ),
    [quote.totalPriceRial, quote.minDepositRial, quote.maxDepositRial],
  );

  // Nothing to choose: the floor already is the full price, either because the
  // provider asks for 100% or because credibility has pushed this client there.
  if (quote.minDepositRial >= quote.maxDepositRial) {
    return <p className="vg-field__hint">{floorNote}</p>;
  }

  const customRial = customText.trim() === '' ? null : fromToman(Number(toLatinDigits(customText)));
  const customError =
    customRial === null || Number.isNaN(customRial)
      ? null
      : customRial < quote.minDepositRial
        ? strings.money.depositCustomBelowFloor(formatToman(quote.minDepositRial))
        : customRial > quote.maxDepositRial
          ? strings.money.depositCustomAboveTotal(formatToman(quote.maxDepositRial))
          : null;

  function chooseCustom(text: string) {
    setCustomText(text);
    const rial = text.trim() === '' ? null : fromToman(Number(toLatinDigits(text)));
    if (rial === null || Number.isNaN(rial)) return;
    // Only re-price once the typed amount is actually payable. Sending an
    // out-of-band value would have the server clamp it and snap the box to
    // something the client did not type, mid-keystroke.
    if (rial < quote.minDepositRial || rial > quote.maxDepositRial) return;
    setValue(rial);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <span className="vg-field__label">
          {strings.money.depositChooserTitle}
        </span>
        <output className="text-(length:--text-md) font-bold text-text [font-variant-numeric:tabular-nums]">
          {formatToman(value)}
        </output>
      </div>

      {/* A radiogroup, not a row of buttons: the options are mutually
          exclusive and arrow keys should move between them. */}
      <div
        role="radiogroup"
        aria-label={strings.money.depositPresetsLabel}
        className="flex flex-wrap gap-2"
      >
        {presets.map((preset) => {
          const selected = mode === 'preset' && value === preset.rial;
          return (
            <button
              key={preset.bp}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              onClick={() => {
                setMode('preset');
                setValue(preset.rial);
              }}
              className={cx(
                'vg-chip',
                selected &&
                  'border-(--color-accent) bg-(--color-accent-wash) font-bold text-(--color-text)',
              )}
            >
              {/* Percentage AND amount: the percentage is what the client is
                  choosing, the amount is what they will be charged, and
                  neither alone answers "how much is this". */}
              {strings.money.depositPresetLabel(bpLabel(preset.bp))} ·{' '}
              {formatToman(preset.rial)}
            </button>
          );
        })}

        <button
          type="button"
          role="radio"
          aria-checked={mode === 'custom'}
          disabled={disabled}
          onClick={() => {
            setMode('custom');
            setCustomText(String(toToman(value)));
          }}
          className={cx(
            'vg-chip',
            mode === 'custom' &&
              'border-(--color-accent) bg-(--color-accent-wash) font-bold text-(--color-text)',
          )}
        >
          {strings.money.depositPresetCustom}
        </button>
      </div>

      {mode === 'custom' && (
        <Field
          label={strings.money.depositCustomLabel}
          error={customError ?? undefined}
          // The words are the point of this field, so they are the hint
          // rather than an aside — and they update as the client types.
          hint={
            customRial !== null && !Number.isNaN(customRial)
              ? strings.money.depositCustomInWords(tomanInWords(customRial))
              : undefined
          }
        >
          {(fieldProps) => (
            <Input
              {...fieldProps}
              // `inputMode` rather than `type="number"`: a number input
              // silently discards Persian digits, which is what an Iranian
              // keyboard produces.
              inputMode="numeric"
              dir="ltr"
              value={customText}
              disabled={disabled}
              onChange={(event) => chooseCustom(event.target.value)}
            />
          )}
        </Field>
      )}

      <input
        type="range"
        aria-label={strings.money.depositChooserTitle}
        className="vg-range"
        min={quote.minDepositRial}
        max={quote.maxDepositRial}
        // One Toman per step. A finer step produces amounts the display
        // rounds away; a coarser one makes the full-price end unreachable
        // when the price is not a round number.
        step={10}
        value={value}
        disabled={disabled}
        onChange={(event) => {
          setMode('preset');
          setValue(fromToman(toToman(Number(event.target.value))));
        }}
        aria-valuetext={formatToman(value)}
      />

      <div className="flex justify-between text-(length:--text-2xs) text-text-faint">
        <button
          type="button"
          className="underline-offset-2 hover:underline"
          disabled={disabled}
          onClick={() => {
            setMode('preset');
            setValue(quote.minDepositRial);
          }}
        >
          {strings.money.depositMin} · {formatToman(quote.minDepositRial)}
        </button>
        <button
          type="button"
          className="underline-offset-2 hover:underline"
          disabled={disabled}
          onClick={() => {
            setMode('preset');
            setValue(quote.maxDepositRial);
          }}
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
