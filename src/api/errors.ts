export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'OTP_INVALID'
  | 'OTP_EXPIRED'
  | 'OTP_MAX_ATTEMPTS'
  | 'OTP_RATE_LIMITED'
  | 'REFRESH_TOKEN_INVALID'
  | 'PROVIDER_NOT_FOUND'
  | 'DATE_OUT_OF_RANGE'
  | 'SLOT_UNAVAILABLE'
  | 'PAYMENTS_DISABLED'
  | 'PAYMENT_NOT_REQUIRED'
  | 'SERVICE_NOT_AVAILABLE'
  | 'HOLD_EXPIRED'
  | 'INVALID_STATE_TRANSITION'
  | 'CANCEL_WINDOW_CLOSED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'TOO_MANY_REQUESTS'
  | 'NETWORK_ERROR'
  | 'UNKNOWN';

// `& {}` keeps the ErrorCode literals suggested by editor autocomplete
// without TS collapsing the union down to plain `string`.
type ErrorCodeOrString = ErrorCode | (string & {});

export class ApiError extends Error {
  readonly code: ErrorCodeOrString;
  readonly status: number;
  readonly details?: string[];

  constructor(params: {
    code: ErrorCodeOrString;
    status: number;
    message: string;
    details?: string[];
  }) {
    super(params.message);
    this.name = 'ApiError';
    this.code = params.code;
    this.status = params.status;
    this.details = params.details;
  }
}
