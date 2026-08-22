import { useCallback, useEffect, useRef, useState } from 'react';
import { requestOtp, verifyOtp } from '@/api/auth';
import { ApiError } from '@/api/errors';
import type { VerifyOtpResponse } from '@/api/types';
import { toLatinDigits } from '@/domain/money';
import { errorMessage } from '@/lib/strings';
import { authCopy } from '@/features/auth/copy';

const DEFAULT_EXPIRES_SECONDS = 120;
const PHONE_PATTERN = /^(?:\+98|0098|98|0)?9\d{9}$/;

type OtpStep = 'phone' | 'code';

interface UseOtpFlowOptions {
  onVerified: (tokens: VerifyOtpResponse) => void | Promise<void>;
}

interface UseOtpFlowResult {
  step: OtpStep;
  phone: string;
  submitting: boolean;
  error: string | null;
  resendSeconds: number;
  submitPhone: (rawPhone: string) => Promise<void>;
  submitCode: (rawCode: string) => Promise<void>;
  resend: () => Promise<void>;
  editPhone: () => void;
}

function normalizePhone(raw: string): string {
  return toLatinDigits(raw).replace(/[\s-]/g, '');
}

export function useOtpFlow({
  onVerified,
}: UseOtpFlowOptions): UseOtpFlowResult {
  const [step, setStep] = useState<OtpStep>('phone');
  const [phone, setPhone] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendSeconds, setResendSeconds] = useState(0);
  const countdownTarget = useRef<number | null>(null);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const interval = setInterval(() => {
      const target = countdownTarget.current;
      if (target === null) return;
      const remaining = Math.max(0, Math.ceil((target - Date.now()) / 1000));
      setResendSeconds(remaining);
      if (remaining === 0) countdownTarget.current = null;
    }, 1000);
    return () => clearInterval(interval);
  }, [resendSeconds]);

  const startCountdown = useCallback((seconds: number) => {
    countdownTarget.current = Date.now() + seconds * 1000;
    setResendSeconds(seconds);
  }, []);

  const submitPhone = useCallback(
    async (rawPhone: string) => {
      const normalized = normalizePhone(rawPhone);
      if (!PHONE_PATTERN.test(normalized)) {
        setError(authCopy.phoneInvalid);
        return;
      }
      setSubmitting(true);
      setError(null);
      try {
        const res = await requestOtp({ phone: normalized, role: 'client' });
        setPhone(normalized);
        setStep('code');
        startCountdown(res.expiresInSeconds || DEFAULT_EXPIRES_SECONDS);
      } catch (err) {
        setError(errorMessage(err instanceof ApiError ? err.code : 'UNKNOWN'));
      } finally {
        setSubmitting(false);
      }
    },
    [startCountdown],
  );

  const submitCode = useCallback(
    async (rawCode: string) => {
      const code = toLatinDigits(rawCode).trim();
      setSubmitting(true);
      setError(null);
      try {
        const tokens = await verifyOtp({ phone, role: 'client', code });
        await onVerified(tokens);
      } catch (err) {
        const code2 = err instanceof ApiError ? err.code : 'UNKNOWN';
        setError(errorMessage(code2));
        if (code2 === 'OTP_MAX_ATTEMPTS') {
          setStep('phone');
        }
      } finally {
        setSubmitting(false);
      }
    },
    [phone, onVerified],
  );

  const resend = useCallback(async () => {
    if (resendSeconds > 0 || !phone) return;
    await submitPhone(phone);
  }, [resendSeconds, phone, submitPhone]);

  const editPhone = useCallback(() => {
    setStep('phone');
    setError(null);
    setResendSeconds(0);
    countdownTarget.current = null;
  }, []);

  return {
    step,
    phone,
    submitting,
    error,
    resendSeconds,
    submitPhone,
    submitCode,
    resend,
    editPhone,
  };
}
