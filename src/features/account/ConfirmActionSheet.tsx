import { Button } from '@/components/Button';
import { Sheet } from '@/components/Sheet';
import { Spinner } from '@/components/Spinner';

interface ConfirmActionSheetProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  confirmingLabel: string;
  backLabel: string;
  busy: boolean;
  errorMessage?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * Generic confirm/back sheet shared by the cancel and report-no-show row
 * actions — both are just "summary + confirm/back," differing only in copy
 * and the wired handler. Structure mirrors `HoldSheet`'s button row exactly.
 */
export function ConfirmActionSheet({
  open,
  title,
  body,
  confirmLabel,
  confirmingLabel,
  backLabel,
  busy,
  errorMessage,
  onConfirm,
  onClose,
}: ConfirmActionSheetProps) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      <div className="flex flex-col gap-3">
        <p className="text-[0.9rem] text-text">{body}</p>
        {errorMessage && (
          <p role="alert" className="text-[0.82rem] text-reserved">
            {errorMessage}
          </p>
        )}
        <div className="mt-2 flex gap-3">
          <Button
            variant="primary"
            block
            disabled={busy}
            onClick={onConfirm}
            className="flex items-center justify-center gap-2"
          >
            {busy && <Spinner size={1} />}
            {busy ? confirmingLabel : confirmLabel}
          </Button>
          <Button variant="ghost" block disabled={busy} onClick={onClose}>
            {backLabel}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
