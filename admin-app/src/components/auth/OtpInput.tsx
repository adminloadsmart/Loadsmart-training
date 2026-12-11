'use client';

import { useRef } from 'react';
import { useFormikContext } from 'formik';
import { OTP_LENGTH, type OtpFormValues } from '@/types/components/authType';

const DIGIT_KEYS = Array.from(
  { length: OTP_LENGTH },
  (_, i) => `digit${i + 1}` as keyof OtpFormValues
);

export default function OtpInput() {
  const { values, errors, touched, setFieldValue, setFieldTouched } =
    useFormikContext<OtpFormValues>();

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  // Typing digit1 auto-advances focus to digit2, which blurs (and thus
  // touches) digit1 immediately — so gating on "any touched digit has an
  // error" flagged the group as soon as the first character was typed,
  // while digit2-4 were still legitimately empty. Only surface the error
  // once the user has reached/left the last box, i.e. had a full pass at
  // entering the code.
  const hasError =
    touched[DIGIT_KEYS[OTP_LENGTH - 1]] &&
    DIGIT_KEYS.some((key) => errors[key]);

  const focusInput = (index: number) => {
    inputRefs.current[index]?.focus();
    inputRefs.current[index]?.select();
  };

  const handleChange = (index: number, rawValue: string) => {
    const value = rawValue.replace(/\D/g, '');

    if (!value) {
      setFieldValue(DIGIT_KEYS[index], '');
      return;
    }

    if (value.length > 1) {
      const pasted = value.slice(0, OTP_LENGTH - index).split('');
      pasted.forEach((digit, offset) => {
        setFieldValue(DIGIT_KEYS[index + offset], digit);
      });
      const nextIndex = Math.min(index + pasted.length, OTP_LENGTH - 1);
      focusInput(nextIndex);
      return;
    }

    setFieldValue(DIGIT_KEYS[index], value);
    if (index < OTP_LENGTH - 1) {
      focusInput(index + 1);
    }
  };

  const handleKeyDown = (
    index: number,
    event: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (event.key === 'Backspace' && !values[DIGIT_KEYS[index]] && index > 0) {
      focusInput(index - 1);
    }
    if (event.key === 'ArrowLeft' && index > 0) {
      focusInput(index - 1);
    }
    if (event.key === 'ArrowRight' && index < OTP_LENGTH - 1) {
      focusInput(index + 1);
    }
  };

  return (
    <div>
      <div className="flex justify-around gap-2">
        {DIGIT_KEYS.map((key, index) => (
          <input
            key={key}
            ref={(el) => {
              inputRefs.current[index] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? 'one-time-code' : 'off'}
            maxLength={OTP_LENGTH}
            value={values[key]}
            onChange={(e) => handleChange(index, e.target.value)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onBlur={() => setFieldTouched(key, true)}
            aria-label={`OTP digit ${index + 1}`}
            className={`h-14 w-full max-w-[52px] rounded-lg border text-center text-lg font-semibold text-gray-900 transition-colors outline-none focus:border-primary focus:ring-2 focus:ring-primary/15 ${
              hasError ? 'border-red-400' : 'border-gray-300'
            }`}
          />
        ))}
      </div>
      {hasError && (
        <p className="mt-2 text-sm text-red-500">Enter the 4-Digit Code</p>
      )}
    </div>
  );
}
