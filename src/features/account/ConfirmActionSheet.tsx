import {
  Sheet,
  SheetActions,
  SheetBody,
  SheetError,
} from '@/components/Sheet';
import { Button } from '@/ui';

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
      <SheetBody>
        <p className="text-[0.9rem] text-text">{body}</p>
        <SheetError>{errorMessage}</SheetError>
        <SheetActions>
          {/* `busy`, not `disabled` + a hand-rolled Spinner: Button already
              renders its own indicator for `busy` and keeps focus where it
              was, which a disabled submit does not. */}
          <Button variant="primary" block busy={busy} onClick={onConfirm}>
            {busy ? confirmingLabel : confirmLabel}
          </Button>
          <Button variant="secondary" block disabled={busy} onClick={onClose}>
            {backLabel}
          </Button>
        </SheetActions>
      </SheetBody>
    </Sheet>
  );
}
