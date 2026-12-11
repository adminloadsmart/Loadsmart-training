'use client';

import { useState } from 'react';
import Link from 'next/link';
import PhoneStep from '@/components/auth/PhoneStep';
import OtpStep from '@/components/auth/OtpStep';
import { APP_VERSION } from '@/data/common/app-info';
import {
  DEFAULT_OTP_TTL_SECONDS,
  type AuthStep,
} from '@/types/components/authType';

export default function AuthPanel() {
  const [step, setStep] = useState<AuthStep>('phone');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [loginToken, setLoginToken] = useState('');
  const [expiresIn, setExpiresIn] = useState(DEFAULT_OTP_TTL_SECONDS);

  const handleOtpRequested = (
    submittedPhoneNumber: string,
    submittedLoginToken: string,
    submittedExpiresIn: number
  ) => {
    setPhoneNumber(submittedPhoneNumber);
    setLoginToken(submittedLoginToken);
    setExpiresIn(submittedExpiresIn);
    setStep('otp');
  };

  const handleBackToPhone = () => {
    setLoginToken('');
    setStep('phone');
  };

  return (
    <div className="flex h-full w-full flex-col items-center justify-center bg-white px-8 py-12 md:px-16">
      <div className="flex w-full max-w-sm flex-col">
        <h1 className="mb-6 text-2xl font-bold text-gray-900">
          {step === 'phone'
            ? 'Login to Your Loadsmart Account'
            : 'Verify Your Phone Number'}
        </h1>

        {step === 'phone' ? (
          <PhoneStep onOtpRequested={handleOtpRequested} />
        ) : (
          <OtpStep
            phoneNumber={phoneNumber}
            loginToken={loginToken}
            expiresIn={expiresIn}
            onBack={handleBackToPhone}
            onResend={handleOtpRequested}
          />
        )}

        <p className="mt-4 text-center text-xs leading-relaxed text-gray-500">
          By Continuing, I Agree to the{' '}
          <Link href="/terms" className="text-primary hover:underline">
            Terms &amp; Conditions
          </Link>{' '}
          and{' '}
          <Link href="/privacy" className="text-primary hover:underline">
            Privacy Policy
          </Link>
          .
        </p>

        <p className="mt-3 text-center text-xs text-gray-400">
          Version {APP_VERSION} (release)
        </p>
      </div>
    </div>
  );
}
