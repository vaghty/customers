import { useEffect } from 'react';
import { useLocation, useSearchParams } from 'wouter';
import { Card, CardTitle } from '@/components/Card';
import { Spinner } from '@/components/Spinner';
import { useSession } from '@/auth/session';
import { strings } from '@/lib/strings';
import { CodeStep } from '@/features/auth/CodeStep';
import { PhoneStep } from '@/features/auth/PhoneStep';
import { useOtpFlow } from '@/features/auth/useOtpFlow';

function resolveNextPath(next: string | null): string {
  if (
    next &&
    next.startsWith('/') &&
    !next.startsWith('//') &&
    !next.includes('://')
  ) {
    return next;
  }
  return '/profile';
}

export default function LoginPage() {
  const { status, login } = useSession();
  const [, navigate] = useLocation();
  const [searchParams] = useSearchParams();
  const target = resolveNextPath(searchParams.get('next'));

  const otp = useOtpFlow({
    onVerified: async (tokens) => {
      await login(tokens);
      navigate(target, { replace: true });
    },
  });

  useEffect(() => {
    if (status === 'authenticated') {
      navigate(target, { replace: true });
    }
  }, [status, target, navigate]);

  if (status === 'restoring' || status === 'authenticated') {
    return (
      <main className="flex flex-1 items-center justify-center p-[clamp(1rem,4vw,2.5rem)]">
        <Spinner label={strings.common.loading} />
      </main>
    );
  }

  return (
    <main className="flex flex-1 items-center justify-center p-[clamp(1rem,4vw,2.5rem)]">
      <Card className="w-full max-w-[380px]">
        <CardTitle>{strings.auth.loginTitle}</CardTitle>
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
      </Card>
    </main>
  );
}
