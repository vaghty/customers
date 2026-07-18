import { request } from '@/api/http';
import type {
  RequestOtpRequest,
  RequestOtpResponse,
  VerifyOtpRequest,
  VerifyOtpResponse,
  RefreshRequest,
  RefreshResponse,
  LogoutRequest,
} from '@/api/types';

export function requestOtp(
  body: RequestOtpRequest,
): Promise<RequestOtpResponse> {
  return request<RequestOtpResponse>('/auth/otp/request', {
    method: 'POST',
    body,
  });
}

export function verifyOtp(body: VerifyOtpRequest): Promise<VerifyOtpResponse> {
  return request<VerifyOtpResponse>('/auth/otp/verify', {
    method: 'POST',
    body,
  });
}

export function refresh(body: RefreshRequest): Promise<RefreshResponse> {
  return request<RefreshResponse>('/auth/refresh', { method: 'POST', body });
}

export function logout(body: LogoutRequest): Promise<void> {
  return request<void>('/auth/logout', { method: 'POST', body, auth: true });
}
