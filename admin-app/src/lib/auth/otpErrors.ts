import {
  getApiErrorCode,
  getApiErrorMessage,
} from '@/lib/api/getApiErrorMessage';

// POST /auth/login/otp/request failures (see OTP_VERIFICATION.md §4.1) —
// used by both the initial "Send OTP" and "Resend OTP" calls, since they're
// the same endpoint. Branches on the stable `error.code`, not message text.
export const getOtpRequestErrorMessage = (error: unknown) => {
  const code = getApiErrorCode(error);
  if (code === 'AUTHENTICATION_ERROR') {
    return 'This phone number is not registered. Contact your administrator for access.';
  }
  if (code === 'AUTHORIZATION_ERROR') {
    return 'This account belongs to the organization portal, not this one.';
  }
  if (code === 'RATE_LIMIT_EXCEEDED') {
    return (
      getApiErrorMessage(error) ||
      'Too many requests — please wait a moment and try again.'
    );
  }
  return getApiErrorMessage(error);
};

// POST /auth/login/otp/verify failures (see OTP_VERIFICATION.md §4.2) —
// the backend uses the same AUTHENTICATION_ERROR code for "invalid OTP",
// "too many attempts" and "expired token", differentiated only by message,
// so those three cases still need text matching; everything else branches
// on code.
export const getOtpVerifyErrorMessage = (error: unknown) => {
  const code = getApiErrorCode(error);
  if (code === 'AUTHORIZATION_ERROR') {
    return "This organisation's access is suspended. Contact your administrator.";
  }
  if (code === 'RATE_LIMIT_EXCEEDED') {
    return (
      getApiErrorMessage(error) ||
      'Too many requests — please wait a moment and try again.'
    );
  }

  const raw = getApiErrorMessage(error).toLowerCase();
  if (raw.includes('too many')) {
    return 'Too many incorrect attempts. Please request a new OTP.';
  }
  if (raw.includes('expired')) {
    return 'This code has expired. Please request a new OTP.';
  }
  if (raw.includes('invalid')) {
    return 'Invalid OTP. Please try again.';
  }
  return getApiErrorMessage(error);
};
