// Indian driving licence numbers (Sarathi format) — typed, checked and sent as the shipper app
// does it (Loadsmart-V2-Frontend features/drivers/utils/formatDrivingLicence): state code (2
// letters), RTO (2 digits), issue year (4 digits), 7-digit serial. Shown as "PB65 20180098765",
// sent without spaces — the server's rule.

const isLetter = (char: string) => /[A-Z]/.test(char);
const isDigit = (char: string) => /[0-9]/.test(char);

const LICENCE_PATTERN = /^[A-Z]{2}[0-9]{13}$/;

/** Keystrokes → "PB65 20180098765", dropping characters that don't fit their position. Hyphens
 *  and spaces as printed on some cards ("PB-65-2018…") are ignored. */
export function formatLicenceNumber(raw: string): string {
  let rest = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const take = (maxLength: number, isAllowed: (char: string) => boolean) => {
    let taken = '';
    while (rest.length > 0 && taken.length < maxLength && isAllowed(rest[0])) {
      taken += rest[0];
      rest = rest.slice(1);
    }
    return taken;
  };
  const state = take(2, isLetter);
  const rto = state.length === 2 ? take(2, isDigit) : '';
  const serial = rto.length === 2 ? take(11, isDigit) : '';
  return [state + rto, serial].filter(Boolean).join(' ');
}

/** As stored and sent: upper case, no spaces or hyphens. */
export const normalizeLicenceNumber = (value: string) =>
  value.replace(/[\s-]+/g, '').toUpperCase();

export const isValidLicenceNumber = (value: string) =>
  LICENCE_PATTERN.test(normalizeLicenceNumber(value));

/** A saved licence for an edit field: in the display grouping, unless formatting would drop
 *  part of it (an older entry in another shape) — then as saved. */
export function formatStoredLicenceNumber(
  value: string | null | undefined
): string {
  const raw = value ?? '';
  const formatted = formatLicenceNumber(raw);
  return normalizeLicenceNumber(formatted) === normalizeLicenceNumber(raw)
    ? formatted
    : raw;
}

/** Why a licence number isn't valid, or undefined when it is. */
export function licenceNumberError(value: string): string | undefined {
  if (!value.trim()) return 'Enter the licence number.';
  if (!isValidLicenceNumber(value))
    return 'Enter the full 15-character licence number, e.g. MH12 20110012345.';
  return undefined;
}
