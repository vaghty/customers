import { Button } from '@/components/Button';
import { Spinner } from '@/components/Spinner';
import { formatDuration } from '@/lib/format';
import { strings } from '@/lib/strings';

interface JumpButtonProps {
  totalDurationMin: number;
  loading: boolean;
  onJump: () => void;
}

/** Adaptive "jump to next free slot" control (mockup .jumpbtn). */
export function JumpButton({
  totalDurationMin,
  loading,
  onJump,
}: JumpButtonProps) {
  const label =
    totalDurationMin > 0
      ? strings.booking.jumpWithDuration(formatDuration(totalDurationMin))
      : strings.booking.jumpDefault;

  return (
    <Button
      variant="primary"
      block
      disabled={loading}
      onClick={onJump}
      className="mb-4 flex items-center justify-center gap-2"
    >
      {loading && <Spinner size={1} label={strings.booking.loadingLabel} />}
      {label}
    </Button>
  );
}
