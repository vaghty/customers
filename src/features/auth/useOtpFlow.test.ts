// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import * as authApi from '@/api/auth';
import { ApiError } from '@/api/errors';
import type { VerifyOtpResponse } from '@/api/types';
import { useOtpFlow } from '@/features/auth/useOtpFlow';
import { strings } from '@/lib/strings';
import { authCopy } from '@/features/auth/copy';

vi.mock('@/api/auth', () => ({
  requestOtp: vi.fn(),
  verifyOtp: vi.fn(),
}));

const requestOtpMock = vi.mocked(authApi.requestOtp);
const verifyOtpMock = vi.mocked(authApi.verifyOtp);

const TOKENS: VerifyOtpResponse = {
  accessToken: 'access',
  refreshToken: 'refresh',
  profileComplete: true,
  role: 'client',
};

beforeEach(() => {
  requestOtpMock.mockReset();
  verifyOtpMock.mockReset();
});

afterEach(() => {
  cleanup();
});

describe('useOtpFlow', () => {
  it('walks phone → code → verified on the happy path (normalizing Persian digits)', async () => {
    requestOtpMock.mockResolvedValue({ expiresInSeconds: 120 });
    verifyOtpMock.mockResolvedValue(TOKENS);
    const onVerified = vi.fn();

    const { result } = renderHook(() => useOtpFlow({ onVerified }));
    expect(result.current.step).toBe('phone');

    await act(async () => {
      await result.current.submitPhone('۰۹۱۲۳۴۵۶۷۸۹');
    });

    expect(requestOtpMock).toHaveBeenCalledWith({
      phone: '09123456789',
      role: 'client',
    });
    expect(result.current.step).toBe('code');
    expect(result.current.resendSeconds).toBe(120);
    expect(result.current.error).toBeNull();

    await act(async () => {
      await result.current.submitCode('۱۲۳۴۵');
    });

    expect(verifyOtpMock).toHaveBeenCalledWith({
      phone: '09123456789',
      role: 'client',
      code: '12345',
    });
    expect(onVerified).toHaveBeenCalledWith(TOKENS);
  });

  it('rejects an invalid phone locally without calling the API', async () => {
    const onVerified = vi.fn();
    const { result } = renderHook(() => useOtpFlow({ onVerified }));

    await act(async () => {
      await result.current.submitPhone('12345');
    });

    expect(requestOtpMock).not.toHaveBeenCalled();
    expect(result.current.error).toBe(authCopy.phoneInvalid);
    expect(result.current.step).toBe('phone');
  });

  it('shows the OTP_INVALID message and stays on the code step for a wrong code', async () => {
    requestOtpMock.mockResolvedValue({ expiresInSeconds: 120 });
    verifyOtpMock.mockRejectedValue(
      new ApiError({
        code: 'OTP_INVALID',
        status: 400,
        message: 'server message',
      }),
    );
    const onVerified = vi.fn();

    const { result } = renderHook(() => useOtpFlow({ onVerified }));
    await act(async () => {
      await result.current.submitPhone('09123456789');
    });
    await act(async () => {
      await result.current.submitCode('00000');
    });

    expect(result.current.error).toBe(strings.errors.OTP_INVALID);
    expect(result.current.step).toBe('code');
    expect(onVerified).not.toHaveBeenCalled();
  });

  it('shows the rate-limit message and stays on the phone step', async () => {
    requestOtpMock.mockRejectedValue(
      new ApiError({
        code: 'OTP_RATE_LIMITED',
        status: 429,
        message: 'server message',
      }),
    );
    const onVerified = vi.fn();

    const { result } = renderHook(() => useOtpFlow({ onVerified }));
    await act(async () => {
      await result.current.submitPhone('09123456789');
    });

    expect(result.current.error).toBe(strings.errors.OTP_RATE_LIMITED);
    expect(result.current.step).toBe('phone');
  });

  it('resets to the phone step when the OTP max attempts are exceeded', async () => {
    requestOtpMock.mockResolvedValue({ expiresInSeconds: 120 });
    verifyOtpMock.mockRejectedValue(
      new ApiError({
        code: 'OTP_MAX_ATTEMPTS',
        status: 429,
        message: 'server message',
      }),
    );
    const onVerified = vi.fn();

    const { result } = renderHook(() => useOtpFlow({ onVerified }));
    await act(async () => {
      await result.current.submitPhone('09123456789');
    });
    expect(result.current.step).toBe('code');

    await act(async () => {
      await result.current.submitCode('00000');
    });

    expect(result.current.error).toBe(strings.errors.OTP_MAX_ATTEMPTS);
    expect(result.current.step).toBe('phone');
  });

  it('runs the resend countdown and blocks resend until it reaches zero', async () => {
    vi.useFakeTimers();
    try {
      requestOtpMock.mockResolvedValue({ expiresInSeconds: 3 });
      const onVerified = vi.fn();

      const { result } = renderHook(() => useOtpFlow({ onVerified }));
      await act(async () => {
        await result.current.submitPhone('09123456789');
      });
      expect(result.current.resendSeconds).toBe(3);

      // resend is a no-op while the countdown is still running
      await act(async () => {
        await result.current.resend();
      });
      expect(requestOtpMock).toHaveBeenCalledTimes(1);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(3000);
      });
      expect(result.current.resendSeconds).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });
});
