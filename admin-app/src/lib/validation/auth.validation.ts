import * as Yup from 'yup';
import { OTP_LENGTH } from '@/types/components/authType';

const PHONE_REGEX = /^[6-9]\d{9}$/;

const phoneNumberSchema = Yup.string()
  .trim()
  .required('Enter Your Phone Number')
  .matches(PHONE_REGEX, 'Enter a Valid 10-Digit Phone Number');

export const phoneValidationSchema = Yup.object({
  phoneNumber: phoneNumberSchema,
});

export const passwordValidationSchema = Yup.object({
  phoneNumber: phoneNumberSchema,
  password: Yup.string()
    .required('Enter Your Password')
    .min(8, 'Password Must Be at Least 8 Characters'),
});

const digitSchema = Yup.string()
  .required()
  .matches(/^\d$/, 'Digits Only')
  .length(1);

const otpShape = Array.from({ length: OTP_LENGTH }).reduce<
  Record<string, Yup.StringSchema>
>(
  (shape, _, index) => ({
    ...shape,
    [`digit${index + 1}`]: digitSchema,
  }),
  {}
);

export const otpValidationSchema = Yup.object(otpShape);
