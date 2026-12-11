// One address line, each place once: 'Gazipur Rd, Zirakpur, Punjab 140603'.
//
// Google's place description ("Gazipur Rd, Zirakpur, Gazipur, Punjab 140603, India") is often
// saved as the address label, and the screens then add the city, state and PIN again — which is
// how '…, Punjab 140603, India, Zirakpur, Punjab 140603' ended up on the load. These helpers take
// the address apart, drop the country and anything said twice, and put the city, state and PIN
// back once, at the end.

export interface AddressParts {
  /** Free-text lines, most specific first: label, address line, area/locality. */
  lines?: ReadonlyArray<string | null | undefined>;
  city?: string | null;
  state?: string | null;
  pinCode?: string | null;
}

const COUNTRY = /^india$/i;
const PIN = /\b\d{6}\b/g;

const norm = (value: string) => value.replace(/\s+/g, ' ').trim().toLowerCase();

/** True when `small` appears in `big` as whole words ('Gazipur' in 'Gazipur Rd'). */
function containsWords(big: string, small: string) {
  const escaped = small.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(^|\\W)${escaped}(\\W|$)`, 'i').test(big);
}

/** The street-level pieces of an address — no country, PIN, state or city, each piece once
 *  ("Gazipur Rd, Zirakpur, Gazipur, Punjab 140603, India" → ['Gazipur Rd'] for city Zirakpur). */
export function addressStreetPieces(parts: AddressParts): string[] {
  const city = parts.city?.trim() ? norm(parts.city) : null;
  const state = parts.state?.trim() ? norm(parts.state) : null;
  const kept: string[] = [];
  for (const line of parts.lines ?? []) {
    for (const raw of (line ?? '').split(',')) {
      const piece = raw
        .replace(PIN, '')
        .replace(/[\s–-]+$/, '')
        .replace(/\s+/g, ' ')
        .trim();
      if (!piece || COUNTRY.test(piece) || /^\d+$/.test(piece)) continue;
      const key = norm(piece);
      if (key === city || key === state) continue;
      // Already said by a kept piece ('Gazipur' after 'Gazipur Rd') — skip it.
      if (kept.some((existing) => containsWords(existing, piece))) continue;
      // This piece says more than one already kept ('Gazipur Rd' after 'Gazipur') — replace it.
      const shorter = kept.findIndex((existing) =>
        containsWords(piece, existing)
      );
      if (shorter >= 0) kept.splice(shorter, 1, piece);
      else kept.push(piece);
    }
  }
  return kept;
}

/** 'Gazipur Rd, Zirakpur, Punjab 140603' — street pieces, then city, then 'State PIN', once each. */
export function formatAddressLine(parts: AddressParts): string | null {
  const city = parts.city?.trim() || null;
  const state = parts.state?.trim() || null;
  const pin = parts.pinCode?.trim() || null;
  const statePin = [state, pin].filter(Boolean).join(' ') || null;
  const text = [...addressStreetPieces(parts), city, statePin]
    .filter(Boolean)
    .join(', ');
  return text || null;
}
