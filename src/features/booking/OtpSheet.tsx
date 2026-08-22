import { Sheet } from '@/components/Sheet';
import { useSession } from '@/auth/session';
import { authCopy } from '@/features/auth/copy';
import { CodeStep } from '@/features/auth/CodeStep';
import { PhoneStep } from '@/features/auth/PhoneStep';
import { useOtpFlow } from '@/features/auth/useOtpFlow';

interface OtpSheetProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

/** Mid-booking login: same OTP flow as `/login`, inside a bottom sheet. */
export function OtpSheet({ open, onClose, onSuccess }: OtpSheetProps) {
  const { login } = useSession();

  const otp = useOtpFlow({
    onVerified: async (tokens) => {
      await login(tokens);
      onSuccess();
    },
  });

  return (
    <Sheet open={open} onClose={onClose} title={authCopy.loginTitle}>
      {otp.step === 'phone' ? (
        <PhoneStep
          onSubmit={otp.submitPhone}
          submitting={otp.submitting}
          error={otp.error}
        />
      ) : (
        <CodeStep
          phone={otp.phone}
          onSubmit={otp.submitCode}
          onResend={otp.resend}
          onEditPhone={otp.editPhone}
          resendSeconds={otp.resendSeconds}
          submitting={otp.submitting}
          error={otp.error}
        />
      )}
    </Sheet>
  );
}
