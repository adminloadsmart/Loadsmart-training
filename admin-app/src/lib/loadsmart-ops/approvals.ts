// What Super Admin approves for Tracking: a carrier advance or a charge, in one
// shape for the queue's table and the confirm popup.

import { formatInr } from '@/lib/utils';
import type { TrackingLoadDetail } from '@/types/components/tracking';
import type { TrackingApprovalsResponse } from '@/types/loadsmart-ops';

export type ApprovalItem = {
  kind: 'advance' | 'charge';
  /** The advance payment's id, or the charge's. */
  id: string;
  loadId: string;
  title: string;
  sub: string;
  reference: string;
  shipper: string;
  carrier: string;
  carrierType: string;
  amount: number;
  /** An advance's transfer after TDS. */
  net?: number;
  tds?: number;
  raisedBy: string;
  raisedAt: string | null;
  payKind: 'now' | 'advance' | 'balance' | null;
};

export const PAY_KIND_LABELS = {
  now: 'paid now',
  advance: 'with advance',
  balance: 'with balance',
} as const;

const VIA = {
  shipper: 'Approved by the shipper',
  on_behalf: 'Approved on the shipper’s behalf',
  preapproved: 'Pre-approved in the shipper master',
} as const;

const carrierType = (type: string) =>
  type.charAt(0).toUpperCase() + type.slice(1).replace(/_/g, ' ');

export function approvalItems(data: TrackingApprovalsResponse): ApprovalItem[] {
  const facts = (
    row:
      | TrackingApprovalsResponse['advances'][number]
      | TrackingApprovalsResponse['pendingCharges'][number]
  ) => ({
    loadId: row.load.id,
    reference: row.load.lrNumber ?? row.load.code,
    shipper: row.shipperName ?? '—',
    carrier: row.carrier?.name ?? '—',
    carrierType: row.carrier ? carrierType(row.carrier.type) : '',
    raisedBy: row.raisedByName ?? '—',
  });
  return [
    ...data.advances.map((row) => ({
      ...facts(row),
      kind: 'advance' as const,
      id: row.payment.id,
      title: 'Broker advance',
      sub:
        (row.payment.paymentNumber ?? 'Advance') +
        (row.payment.status === 'on_hold' ? ' · on hold' : ''),
      amount: Number(row.payment.grossAmount),
      net: Number(row.payment.netAmount),
      tds: Number(row.payment.tdsAmount),
      raisedAt: row.payment.raisedAt,
      payKind: null,
    })),
    ...data.pendingCharges.map((row) => ({
      ...facts(row),
      kind: 'charge' as const,
      id: row.id,
      title: `${row.label} charges${row.paidWith ? ` · ${PAY_KIND_LABELS[row.paidWith]}` : ''}`,
      sub: VIA[row.shipperApprovalVia ?? 'shipper'],
      amount: Number(row.amount),
      raisedAt: row.createdAt,
      payKind: row.paidWith,
    })),
  ].sort((a, b) => (a.raisedAt ?? '').localeCompare(b.raisedAt ?? ''));
}

/** The same item built from a load's page. */
export function approvalFromDetail(
  detail: TrackingLoadDetail,
  chargeId?: string
): ApprovalItem | null {
  const { load, advance } = detail;
  const base = {
    loadId: load.id,
    reference: detail.elrNumber ?? load.loadNo,
    shipper: load.shipper,
    carrier: load.broker,
    carrierType: '',
    raisedBy: '',
    raisedAt: null,
  };
  if (chargeId) {
    const charge = detail.charges.find((item) => item.id === chargeId);
    return charge
      ? {
          ...base,
          kind: 'charge',
          id: charge.id,
          title: `${charge.label} charges`,
          sub: charge.note,
          amount: charge.amount,
          payKind: charge.payKind,
        }
      : null;
  }
  return advance
    ? {
        ...base,
        kind: 'advance',
        id: advance.id,
        title: 'Broker advance',
        sub: advance.number ?? 'Advance',
        amount: advance.gross,
        net: advance.net,
        tds: advance.tds,
        payKind: null,
      }
    : null;
}

export const approvalName = (item: ApprovalItem) =>
  item.kind === 'advance'
    ? `advance ${item.sub.split(' · ')[0]}`
    : `${item.title.toLowerCase()} of ${formatInr(item.amount)}`;
