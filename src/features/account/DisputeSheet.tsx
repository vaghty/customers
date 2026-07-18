import { useState } from 'react';
import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { Spinner } from '@/components/Spinner';
import { strings } from '@/lib/strings';

const MIN_LENGTH = 10;
const MAX_LENGTH = 1000;

interface DisputeSheetProps {
  open: boolean;
  submitting: boolean;
  errorMessage?: string | null;
  onSubmit: (reason: string) => void;
  onClose: () => void;
}

/**
 * Dispute a `no_show_client` reservation — the one row action needing a form
 * field. The caller remounts this component (via a `key` tied to the
 * reservation id) each time a new dispute opens, so the textarea resets
 * naturally without an effect.
 */
export function DisputeSheet({
  open,
  submitting,
  errorMessage,
  onSubmit,
  onClose,
}: DisputeSheetProps) {
  const [reason, setReason] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  function handleSubmit() {
    const trimmed = reason.trim();
    if (trimmed.length < MIN_LENGTH) {
      setValidationError(strings.account.disputeTooShort);
      return;
    }
    if (trimmed.length > MAX_LENGTH) {
      setValidationError(strings.account.disputeTooLong);
      return;
    }
    setValidationError(null);
    onSubmit(trimmed);
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={strings.account.disputeSheetTitle}
    >
      <div className="flex flex-col gap-3">
        <p className="text-[0.9rem] text-text">
          {strings.account.disputeSheetBody}
        </p>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={strings.account.disputePlaceholder}
          disabled={submitting}
          maxLength={MAX_LENGTH}
          rows={4}
          className="vg-input min-h-[7rem] resize-none"
        />
        {(validationError || errorMessage) && (
          <p role="alert" className="text-[0.82rem] text-reserved">
            {validationError ?? errorMessage}
          </p>
        )}
        <div className="mt-2 flex gap-3">
          <Button
            variant="primary"
            block
            disabled={submitting}
            onClick={handleSubmit}
            className="flex items-center justify-center gap-2"
          >
            {submitting && <Spinner size={1} />}
            {submitting
              ? strings.account.disputeSubmitting
              : strings.account.disputeSubmit}
          </Button>
          <Button variant="ghost" block disabled={submitting} onClick={onClose}>
            {strings.account.disputeBack}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
