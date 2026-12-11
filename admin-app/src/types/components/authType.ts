export type AuthStep = 'phone' | 'otp';

export type PhoneAuthMode = 'otp' | 'password';

export interface PhoneFormValues {
  phoneNumber: string;
  password: string;
}

export interface OtpFormValues {
  digit1: string;
  digit2: string;
  digit3: string;
  digit4: string;
}

export const OTP_LENGTH = 4;

// How long the "Resend OTP" action stays disabled after an OTP is sent —
// resets to this value on every send/resend. The backend does not return the
// configured resend cooldown, so keep this aligned with the product rule.
export const RESEND_OTP_SECONDS = 600;

// Fallback only — the real value always comes from the request response's
// `expiresIn` (backend's LOGIN_OTP_TTL_SECONDS, default 600).
export const DEFAULT_OTP_TTL_SECONDS = 600;

export const INITIAL_PHONE_VALUES: PhoneFormValues = {
  phoneNumber: '',
  password: '',
};

export const INITIAL_OTP_VALUES: OtpFormValues = {
  digit1: '',
  digit2: '',
  digit3: '',
  digit4: '',
};

export interface PhoneStepProps {
  onOtpRequested: (
    phoneNumber: string,
    loginToken: string,
    expiresIn: number
  ) => void;
}

export interface OtpStepProps {
  phoneNumber: string;
  loginToken: string;
  expiresIn: number;
  onBack: () => void;
  onResend: (
    phoneNumber: string,
    loginToken: string,
    expiresIn: number
  ) => void;
}
