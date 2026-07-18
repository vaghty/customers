import { useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { faDigits } from '@/lib/format';
import { strings } from '@/lib/strings';

const CODE_LENGTH = 5;

interface CodeStepProps {
  phone: string;
  onSubmit: (code: string) => void | Promise<void>;
  onResend: () => void | Promise<void>;
  onEditPhone: () => void;
  resendSeconds: number;
  submitting: boolean;
  error: string | null;
}

export function CodeStep({
  phone,
  onSubmit,
  onResend,
  onEditPhone,
  resendSeconds,
  submitting,
  error,
}: CodeStepProps) {
  const [value, setValue] = useState('');

  function handleChange(raw: string) {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, CODE_LENGTH);
    setValue(digitsOnly);
    if (digitsOnly.length === CODE_LENGTH) {
      void onSubmit(digitsOnly);
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (value.length === CODE_LENGTH) void onSubmit(value);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <p className="text-[0.85rem] text-[--color-text-soft]">
        {strings.auth.codeHint(phone)}
      </p>
      <label className="flex flex-col gap-1.5 text-[0.85rem] text-[--color-text-soft]">
        {strings.auth.codeLabel}
        <input
          type="text"
          dir="ltr"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={CODE_LENGTH}
          value={value}
          onChange={(e) => handleChange(e.target.value)}
          disabled={submitting}
          className="vg-input text-center tracking-[0.4em] tabular-nums"
        />
      </label>
      {error && (
        <p role="alert" className="text-[0.82rem] text-[--color-reserved]">
          {error}
        </p>
      )}
      <Button
        type="submit"
        block
        disabled={submitting || value.length !== CODE_LENGTH}
      >
        {strings.auth.verifyCode}
      </Button>
      <div className="flex items-center justify-between text-[0.82rem] text-[--color-text-faint]">
        <button
          type="button"
          onClick={onEditPhone}
          className="rounded-sm underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hover"
        >
          {strings.auth.editPhone}
        </button>
        <button
          type="button"
          onClick={() => void onResend()}
          disabled={resendSeconds > 0}
          className="rounded-sm underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-hover disabled:no-underline disabled:opacity-60"
        >
          {resendSeconds > 0
            ? strings.auth.resendCountdown(faDigits(resendSeconds))
            : strings.auth.resend}
        </button>
      </div>
    </form>
  );
}
