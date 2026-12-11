// Fills in a shipper's billing and master details from the shippers list and the shipper page.
import { shipperOf } from '@/components/receivables/model/map-shared';
import type { ArShipperDetail, ArShipperSummary } from '@/types/ar-api';

export function hydrateShippers(list: ArShipperSummary[]) {
  for (const item of list) {
    const shipper = shipperOf(item.tenantId, item.name);
    shipper.pod = item.podTerms;
    shipper.credit = item.creditDays;
    shipper.weekly = item.billing === 'weekly_combined';
  }
}

export function hydrateShipper(detail: ArShipperDetail) {
  const shipper = shipperOf(detail.tenantId, detail.name);
  const terms = detail.terms;
  if (!terms) return;
  shipper.pod = terms.podType;
  shipper.credit = terms.creditDays ?? shipper.credit;
  shipper.adv = Number(terms.shipperAdvancePercent ?? shipper.adv);
  shipper.weekly = terms.weeklyCombinedBilling;
  shipper.paidBy = terms.balancePayer;
  shipper.gstin = terms.billTo?.gstin ?? '';
  shipper.addr = terms.billTo?.address ?? '';
  shipper.sbi = terms.billingNote ?? '';
  shipper.acc = {
    name: terms.accountsContactName ?? 'Shipper accounts',
    phone: terms.accountsContactPhone ?? '',
    email: terms.accountsContactEmail ?? '',
  };
}
