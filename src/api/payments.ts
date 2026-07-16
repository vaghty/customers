import { request } from '@/api/http';
import type { PaymentResponse } from '@/api/types';

export function getPayment(id: string): Promise<PaymentResponse> {
  return request<PaymentResponse>(`/payments/${id}`, { auth: true });
}
