import { useState } from 'react';
import {
  Sheet,
  SheetActions,
  SheetBody,
  SheetError,
} from '@/components/Sheet';
import { accountCopy } from '@/features/account/copy';
import { Button } from '@/ui';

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
      setValidationError(accountCopy.disputeTooShort);
      return;
    }
    if (trimmed.length > MAX_LENGTH) {
      setValidationError(accountCopy.disputeTooLong);
      return;
    }
    setValidationError(null);
    onSubmit(trimmed);
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={accountCopy.disputeSheetTitle}
    >
      <SheetBody>
        <p className="text-[0.9rem] text-text">
          {accountCopy.disputeSheetBody}
        </p>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={accountCopy.disputePlaceholder}
          disabled={submitting}
          maxLength={MAX_LENGTH}
          rows={4}
          className="vg-input min-h-[7rem] resize-none"
        />
        <SheetError>{validationError ?? errorMessage}</SheetError>
        <SheetActions>
          <Button variant="primary" block busy={submitting} onClick={handleSubmit}>
            {submitting
              ? accountCopy.disputeSubmitting
              : accountCopy.disputeSubmit}
          </Button>
          <Button
            variant="secondary"
            block
            disabled={submitting}
            onClick={onClose}
          >
            {accountCopy.disputeBack}
          </Button>
        </SheetActions>
      </SheetBody>
    </Sheet>
  );
}
