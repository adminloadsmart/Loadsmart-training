import type { MarginSettings, MarginTone } from '@/types/placement-v2';

/**
 * The backend's pricing rules (placement-pricing.ts), mirrored so the send bar can show the margin
 * while the price is typed. The backend checks again on send — these only preview it.
 * Floor rule: 'margin_based' (handover doc §10.1) — a price is below the floor when its margin
 * (price − rate) ÷ price is under the floor %: the lowest price is broker rate ÷ (1 − floor %),
 * ₹38,200 ÷ 1.05 = ₹36,381, shown rounded up to ₹36,390.
 */
const round2 = (value: number) => Math.round(value * 100) / 100;

export function marginPercent(
  price: number,
  brokerRate: number
): number | null {
  if (!(price > 0)) return null;
  return Math.round(((price - brokerRate) / price) * 1000) / 10;
}

/** "Default: broker rate + central margin, rounded to the nearest ₹100." */
export function defaultPriceToShipper(
  brokerRate: number,
  settings: MarginSettings
): number {
  return (
    Math.round((brokerRate * (1 + settings.centralMarginPercent / 100)) / 100) *
    100
  );
}

function lowestExact(brokerRate: number, settings: MarginSettings): number {
  return brokerRate / (1 - settings.marginFloorPercent / 100);
}

/** "Lowest shipper price this rate allows" — rounded up to the next ₹10. */
export function lowestPriceAllowed(
  brokerRate: number,
  settings: MarginSettings
): number {
  return Math.ceil(round2(lowestExact(brokerRate, settings)) / 10) * 10;
}

export function isBelowFloor(
  price: number,
  brokerRate: number,
  settings: MarginSettings
): boolean {
  return round2(price) < round2(lowestExact(brokerRate, settings));
}

export function marginTone(
  price: number,
  brokerRate: number,
  settings: MarginSettings
): MarginTone {
  if (round2(price) <= round2(lowestExact(brokerRate, settings))) return 'red';
  const margin = marginPercent(price, brokerRate);
  return margin !== null && margin >= settings.centralMarginPercent
    ? 'green'
    : 'amber';
}

/** "−5%" / "5%" — a signed percent for the floor and target hints. */
export function signedPercent(value: number): string {
  return `${value < 0 ? '−' : ''}${Math.abs(value)}%`;
}
