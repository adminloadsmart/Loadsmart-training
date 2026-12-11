// Indian truck registration numbers — typed, checked and sent exactly as the shipper app does it
// (Loadsmart-V2-Frontend features/fleet/utils/formatVehicleNumber + tracking/utils/vehicleNumber):
// shown as "PB10 ZM 2976" (or Bharat series "22 BH 1234 AB"), sent without spaces.

const isLetter = (char: string) => /[A-Z]/.test(char);
const isDigit = (char: string) => /[0-9]/.test(char);

/** A complete plate in the display grouping. */
export const PLATE_NUMBER_PATTERN =
  /^[A-Z]{2}[0-9]{1,2} [A-Z]{1,3} [0-9]{4}$|^[0-9]{2} BH [0-9]{4} [A-Z]{1,2}$/;

/** State and union-territory codes in use (old OR / UA plates included). */
const STATE_CODES = new Set([
  'AN',
  'AP',
  'AR',
  'AS',
  'BR',
  'CG',
  'CH',
  'DD',
  'DL',
  'DN',
  'GA',
  'GJ',
  'HP',
  'HR',
  'JH',
  'JK',
  'KA',
  'KL',
  'LA',
  'LD',
  'MH',
  'ML',
  'MN',
  'MP',
  'MZ',
  'NL',
  'OD',
  'OR',
  'PB',
  'PY',
  'RJ',
  'SK',
  'TG',
  'TN',
  'TR',
  'TS',
  'UA',
  'UK',
  'UP',
  'WB',
]);

/**
 * Keystrokes → "PB10 ZM 2976" as the user types, dropping characters that don't fit their
 * position (a stray digit among the leading letters), so the field only ever holds a plate shape.
 * Spaces and hyphens typed ("MH-12-AB-1234") are ignored.
 */
export function formatTruckNumber(raw: string): string {
  let rest = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const take = (maxLength: number, isAllowed: (char: string) => boolean) => {
    let taken = '';
    while (rest.length > 0 && taken.length < maxLength && isAllowed(rest[0])) {
      taken += rest[0];
      rest = rest.slice(1);
    }
    return taken;
  };
  if (isDigit(rest[0] ?? '')) {
    // Bharat series: registration year, BH, 4 digits, 1-2 letters.
    return [
      take(2, isDigit),
      take(2, (char) => char === 'B' || char === 'H'),
      take(4, isDigit),
      take(2, isLetter),
    ]
      .filter(Boolean)
      .join(' ');
  }
  const stateAndRto = take(2, isLetter) + take(2, isDigit);
  return [stateAndRto, take(3, isLetter), take(4, isDigit)]
    .filter(Boolean)
    .join(' ');
}

/** As stored and sent: upper case, no spaces or hyphens ("PB10 ZM 2976" → "PB10ZM2976"). */
export const normalizeVehicleNumber = (value: string) =>
  value.replace(/[\s-]+/g, '').toUpperCase();

/** Why a truck number isn't a valid registration, or undefined when it is. */
export function vehicleNumberError(value: string): string | undefined {
  const number = formatTruckNumber(value);
  if (!number) return 'Enter the truck number.';
  if (!PLATE_NUMBER_PATTERN.test(number))
    return 'Enter the full registration number, e.g. PB10 ZM 2976.';
  if (isDigit(number[0])) return undefined; // Bharat series — no state code.
  const state = number.slice(0, 2);
  if (!STATE_CODES.has(state)) return `${state} is not an Indian state code.`;
  if (/^[A-Z]{2}0+ /.test(number)) return "The RTO code can't be 0.";
  return undefined;
}

/** A saved number for an edit field: in the display grouping, unless formatting would drop part
 *  of it (an older entry in another shape) — then as saved, so opening the form changes nothing. */
export function formatStoredTruckNumber(
  value: string | null | undefined
): string {
  const raw = value ?? '';
  const formatted = formatTruckNumber(raw);
  return normalizeVehicleNumber(formatted) === normalizeVehicleNumber(raw)
    ? formatted
    : raw;
}

export const isValidVehicleNumber = (value: string) =>
  vehicleNumberError(value) === undefined;
