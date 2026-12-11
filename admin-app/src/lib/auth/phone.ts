// The backend stores Indian mobile numbers as local 10-digit values.
// Accept common user/API input shapes like "+916284333505",
// "916284333505", or "6284333505" and submit the stored format.
export const toBackendPhoneNumber = (phoneNumber: string) => {
  const digits = phoneNumber.replace(/\D/g, '');

  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }

  return digits;
};
