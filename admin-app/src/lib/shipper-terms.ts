import type { ShipperTerms, ShipperTermsBody } from '@/types/loadsmart-ops';

/** The charge heads a shipper's terms can name, as the backend's charge types spell them. */
export const TERM_HEADS = [
  { value: 'loading', label: 'Loading' },
  { value: 'loading_detention', label: 'Loading detention' },
  { value: 'tarpaulin', label: 'Tarpaulin' },
  { value: 'overloading', label: 'Overloading' },
  { value: 'parking', label: 'Parking' },
  { value: 'godown', label: 'Godown' },
  { value: 'unloading', label: 'Unloading' },
  { value: 'unloading_detention', label: 'Unloading detention' },
  { value: 'toll', label: 'Toll' },
  { value: 'other', label: 'Other' },
] as const;

export const headLabel = (head: string): string =>
  TERM_HEADS.find((item) => item.value === head)?.label ?? head;

export const inr = (value: number): string =>
  `₹${Math.round(value).toLocaleString('en-IN')}`;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

export const advanceText = (terms: ShipperTerms): string => {
  if (terms.shipperAdvancePercent === null) return 'No advance';
  const due =
    terms.shipperAdvanceDays === null
      ? ''
      : ` · due within ${plural(terms.shipperAdvanceDays, 'day')} of loading`;
  return `${terms.shipperAdvancePercent}%${due}`;
};

export const podText = (podType: ShipperTerms['podType']): string =>
  podType === 'original' ? 'Original POD (physical)' : 'ePOD (POD image)';

export const termsToBody = (terms: ShipperTerms): ShipperTermsBody => ({
  shipperAdvancePercent: terms.shipperAdvancePercent,
  shipperAdvanceDays: terms.shipperAdvanceDays,
  balancePayer: terms.balancePayer,
  podType: terms.podType,
  creditDays: terms.creditDays,
  physicalLr: terms.physicalLr,
  physicalLrNote: terms.physicalLrNote,
  preapprovedCharges: terms.preapprovedCharges,
  billingInstructions: terms.billingInstructions,
  billingNote: terms.billingNote,
  gstTreatment: terms.gstTreatment,
});

/** The shipper's GST treatment as the terms show it. */
export const gstTreatmentText = (
  value: ShipperTerms['gstTreatment']
): string =>
  value === 'reverse_charge'
    ? 'Reverse charge'
    : value === 'forward_charge'
      ? 'Forward charge'
      : 'Default from Settings';

/** "super_admin" -> "Super Admin". */
export const roleLabel = (role: string): string =>
  role
    .split('_')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
