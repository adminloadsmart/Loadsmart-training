'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { useRouter } from 'next/navigation';
import { Eye, EyeOff } from 'lucide-react';
import {
  Field,
  Form,
  Formik,
  type FieldProps,
  type FormikHelpers,
} from 'formik';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { LoginInputText } from '@/components/admin/ui/LoginInputText';
import {
  formatApiToastMessage,
  getApiErrorMessage,
} from '@/lib/api/getApiErrorMessage';
import {
  clearRefreshTokenCookie,
  setRefreshTokenCookie,
} from '@/lib/api/refreshTokenCookie';
import { getAuthRedirectPath } from '@/lib/auth/redirect';
import { getOtpRequestErrorMessage } from '@/lib/auth/otpErrors';
import { stripRefreshToken } from '@/lib/auth/session';
import {
  passwordValidationSchema,
  phoneValidationSchema,
} from '@/lib/validation/auth.validation';
import {
  useLoginWithPasswordMutation,
  useRequestLoginOtpMutation,
} from '@/store/api/authApi';
import { useAppDispatch } from '@/store/hooks';
import { setSession } from '@/store/slices/authSlice';
import { ALL_AUTH_ROLES } from '@/data/auth/roles';
import {
  INITIAL_PHONE_VALUES,
  type PhoneAuthMode,
  type PhoneFormValues,
  type PhoneStepProps,
} from '@/types/components/authType';

export default function PhoneStep({ onOtpRequested }: PhoneStepProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [mode, setMode] = useState<PhoneAuthMode>('otp');
  const [showPassword, setShowPassword] = useState(false);
  const [requestLoginOtp] = useRequestLoginOtpMutation();
  const [loginWithPassword] = useLoginWithPasswordMutation();

  const handleSubmit = async (
    values: PhoneFormValues,
    { setSubmitting }: FormikHelpers<PhoneFormValues>
  ) => {
    if (mode === 'otp') {
      try {
        const response = await requestLoginOtp({
          phoneNumber: values.phoneNumber,
        }).unwrap();

        toast.success('OTP sent', {
          description: formatApiToastMessage(response.data.message),
        });
        onOtpRequested(
          values.phoneNumber,
          response.data.loginToken,
          response.data.expiresIn
        );
      } catch (error) {
        toast.error('Could not send OTP', {
          description: getOtpRequestErrorMessage(error),
        });
      } finally {
        setSubmitting(false);
      }

      return;
    }

    try {
      const response = await loginWithPassword({
        phoneNumber: values.phoneNumber,
        password: values.password,
      }).unwrap();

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
      toast.error('Login failed', {
        description: getApiErrorMessage(error),
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Formik
      initialValues={INITIAL_PHONE_VALUES}
      validationSchema={
        mode === 'otp' ? phoneValidationSchema : passwordValidationSchema
      }
      onSubmit={handleSubmit}
    >
      {({ isSubmitting, isValid, dirty }) => (
        <Form noValidate className="w-full">
          <Field name="phoneNumber">
            {({ field, meta }: FieldProps<string>) => (
              <LoginInputText
                id="phoneNumber"
                label="Mobile Number"
                type="tel"
                inputMode="numeric"
                autoComplete="tel-national"
                placeholder="9876543210"
                maxLength={10}
                value={field.value}
                leadingAddon="+91"
                onChange={field.onChange}
                onBlur={field.onBlur}
                error={meta.touched ? meta.error : undefined}
                className="h-12"
              />
            )}
          </Field>

          {mode === 'password' ? (
            <Field name="password">
              {({ field, meta }: FieldProps<string>) => (
                <LoginInputText
                  id="password"
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Enter Your Password"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={meta.touched ? meta.error : undefined}
                  containerClassName="mt-4"
                  className="h-12"
                  trailingElement={
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={
                        showPassword ? 'Hide Password' : 'Show Password'
                      }
                      className="text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  }
                />
              )}
            </Field>
          ) : null}

          <CommonButton
            type="submit"
            disabled={!dirty || !isValid}
            isLoading={isSubmitting}
            loadingText={mode === 'otp' ? 'Sending OTP...' : 'Logging in...'}
            className="mt-4 h-12 w-full rounded-lg text-[16px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-60"
            label={mode === 'otp' ? 'Send OTP' : 'Login with Password'}
          />

          {mode === 'otp' ? (
            <CommonButton
              type="button"
              onClick={() => setMode('password')}
              variant="outline"
              className="mt-3 h-12 w-full rounded-lg text-[16px] font-semibold text-primary transition-colors hover:bg-gray-50"
              label="Login with Password"
            />
          ) : (
            <CommonButton
              type="button"
              onClick={() => setMode('otp')}
              variant="outline"
              className="mt-3 h-12 w-full rounded-lg text-[16px] font-semibold text-primary transition-colors hover:bg-gray-50"
              label="Login with OTP"
            />
          )}
        </Form>
      )}
    </Formik>
  );
}
