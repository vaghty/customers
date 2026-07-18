import { useState, type FormEvent } from 'react';
import { Button } from '@/components/Button';
import { strings } from '@/lib/strings';

interface PhoneStepProps {
  onSubmit: (phone: string) => void | Promise<void>;
  submitting: boolean;
  error: string | null;
}

export function PhoneStep({ onSubmit, submitting, error }: PhoneStepProps) {
  const [value, setValue] = useState('');

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void onSubmit(value);
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-[0.85rem] text-[--color-text-soft]">
        {strings.auth.phoneLabel}
        <input
          type="tel"
          dir="ltr"
          inputMode="tel"
          autoComplete="tel"
          placeholder={strings.auth.phonePlaceholder}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={submitting}
          className="vg-input text-start tabular-nums"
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
        disabled={submitting || value.trim().length === 0}
      >
        {strings.auth.requestCode}
      </Button>
    </form>
  );
}
