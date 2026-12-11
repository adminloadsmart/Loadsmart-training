'use client';

import * as React from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Formik, Form } from 'formik';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonLoader } from '@/components/admin/ui/CommonLoader';
import OtpInput from '@/components/auth/OtpInput';
import { formatApiToastMessage } from '@/lib/api/getApiErrorMessage';
import {
  clearRefreshTokenCookie,
  setRefreshTokenCookie,
} from '@/lib/api/refreshTokenCookie';
import { getAuthRedirectPath } from '@/lib/auth/redirect';
import {
  getOtpRequestErrorMessage,
  getOtpVerifyErrorMessage,
} from '@/lib/auth/otpErrors';
import { stripRefreshToken } from '@/lib/auth/session';
import { otpValidationSchema } from '@/lib/validation/auth.validation';
import {
  useRequestLoginOtpMutation,
  useVerifyLoginOtpMutation,
} from '@/store/api/authApi';
import { useAppDispatch } from '@/store/hooks';
import { setSession } from '@/store/slices/authSlice';
import { ALL_AUTH_ROLES } from '@/data/auth/roles';
import {
  INITIAL_OTP_VALUES,
  RESEND_OTP_SECONDS,
  type OtpFormValues,
  type OtpStepProps,
} from '@/types/components/authType';

const formatCountdown = (totalSeconds: number) => {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
};

// Keyed by loginToken from the parent (see below) so a fresh send/resend
// remounts this and restarts the countdown from `expiresIn` (the login
// token's real TTL, from the request response — not a hardcoded 600),
// instead of resetting state imperatively inside an effect.
function OtpExpiry({ expiresIn }: { expiresIn: number }) {
  const [secondsLeft, setSecondsLeft] = React.useState(expiresIn);

  React.useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  if (secondsLeft <= 0) {
    return (
      <p className="mb-4 text-sm font-medium text-destructive">
        This Code has Expired — Request a New One Below.
      </p>
    );
  }

  return (
    <p className="mb-4 text-sm text-gray-600">
      This Code Expires in{' '}
      <span className="font-medium text-gray-900">
        {formatCountdown(secondsLeft)}
      </span>
    </p>
  );
}

// Keyed by loginToken from the parent (see below) so a fresh send/resend
// remounts this and restarts the countdown from RESEND_OTP_SECONDS, instead
// of resetting state imperatively inside an effect.
function ResendOtp({
  phoneNumber,
  onResend,
}: {
  phoneNumber: string;
  onResend: (
    phoneNumber: string,
    loginToken: string,
    expiresIn: number
  ) => void;
}) {
  const [secondsLeft, setSecondsLeft] = React.useState(RESEND_OTP_SECONDS);
  const [requestLoginOtp, { isLoading: isResending }] =
    useRequestLoginOtpMutation();

  React.useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleResend = async () => {
    if (secondsLeft > 0 || isResending) return;
    try {
      const response = await requestLoginOtp({ phoneNumber }).unwrap();
      toast.success('OTP resent', {
        description: formatApiToastMessage(response.data.message),
      });
      onResend(phoneNumber, response.data.loginToken, response.data.expiresIn);
    } catch (error) {
      toast.error('Could not resend OTP', {
        description: getOtpRequestErrorMessage(error),
      });
    }
  };

  return (
    <p className="mt-3 text-center text-sm text-gray-600">
      Didn&apos;t get it?{' '}
      {secondsLeft > 0 ? (
        <span className="font-medium text-gray-500">
          Retry sending OTP in {formatCountdown(secondsLeft)}
        </span>
      ) : (
        <button
          type="button"
          onClick={handleResend}
          disabled={isResending}
          aria-busy={isResending || undefined}
          className="inline-flex items-center gap-1.5 font-semibold text-primary hover:underline disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isResending && (
            <CommonLoader
              className="size-3 border-current/30 border-t-current"
              label="Resending OTP"
            />
          )}
          {isResending ? 'Resending…' : 'Resend OTP'}
        </button>
      )}
    </p>
  );
}

export default function OtpStep({
  phoneNumber,
  loginToken,
  expiresIn,
  onBack,
  onResend,
}: OtpStepProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [verifyLoginOtp] = useVerifyLoginOtpMutation();

  const handleSubmit = async (values: OtpFormValues) => {
    try {
      const otp = Object.values(values).join('');
      const response = await verifyLoginOtp({ otp, loginToken }).unwrap();

      if (
        response.data.portal !== 'platform' ||
        !ALL_AUTH_ROLES.includes(
          response.data.role as (typeof ALL_AUTH_ROLES)[number]
        )
      ) {
        clearRefreshTokenCookie();
        toast.error('This account belongs to the organization portal.');
        return;
      }

      setRefreshTokenCookie(response.data.refreshToken);
      dispatch(setSession(stripRefreshToken(response.data)));
      toast.success('Logged in', {
        description: 'Redirecting you to your workspace.',
      });
      router.push(getAuthRedirectPath());
    } catch (error) {
      toast.error('OTP verification failed', {
        description: getOtpVerifyErrorMessage(error),
      });
    }
  };

  return (
    <Formik
      initialValues={INITIAL_OTP_VALUES}
      validationSchema={otpValidationSchema}
      onSubmit={handleSubmit}
    >
      {({ isSubmitting, isValid, dirty }) => (
        <Form noValidate className="w-full">
          <p className="mb-4 text-sm text-gray-600">
            Enter the 4-Digit Code Sent to{' '}
            <span className="font-medium text-gray-900">+91 {phoneNumber}</span>
          </p>

          <OtpExpiry key={`expiry-${loginToken}`} expiresIn={expiresIn} />

          <OtpInput />

          <ResendOtp
            key={`resend-${loginToken}`}
            phoneNumber={phoneNumber}
            onResend={onResend}
          />

          <CommonButton
            type="submit"
            disabled={!dirty || !isValid || !loginToken}
            isLoading={isSubmitting}
            loadingText="Verifying OTP..."
            className="mt-6 h-12 text-[16px] w-full rounded-lg font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            label="Verify OTP"
          />

          <CommonButton
            type="button"
            onClick={onBack}
            variant="outline"
            className="mt-3 text-[16px] h-12 w-full rounded-lg font-semibold text-primary transition-colors hover:bg-gray-50"
            label="Change Phone Number"
          />
        </Form>
      )}
    </Formik>
  );
}
