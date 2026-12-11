// The Payables API turned into the shapes the screens work with.

import type { ApApiLoad, ApApiQueueItem } from '@/types/ap-api';

import type { ApLoad } from './ap-data';

/** The day, and the day with its time, in India — what the formatters read. */
export const istDay = (iso: string) => istStamp(iso).slice(0, 10);
const istStamp = (iso: string) =>
  new Date(new Date(iso).getTime() + 5.5 * 3_600_000)
    .toISOString()
    .slice(0, 16)
    .replace('T', ' ');

const title = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, ' ');

const fileName = (key: string) => key.split('/').pop() ?? key;

/** The 4th letter of a PAN says what kind of holder it is. */
const panCategory = (pan: string) =>
  ({ P: 'Individual', H: 'HUF', C: 'Company', F: 'Firm' })[pan.charAt(3)] ??
  (pan ? 'Other' : '—');

const DOC_NAMES: Record<string, string> = {
  signed_lr: 'Signed LR',
  elr: 'e-LR',
  load_memo: 'Load memo',
  loading_slip: 'Loading slip',
  loading_photo: 'Loading photo',
  weighing_slip: 'Weighing slip',
  pod_front: 'POD image (front)',
  pod_back: 'POD image (back)',
  damage_photo: 'Damage photo',
  claim_evidence: 'Claim evidence',
  rc_copy: 'RC copy',
  driver_licence_front: 'Driving licence (front)',
  driver_licence_back: 'Driving licence (back)',
};

const STEPS: Record<string, string> = {
  payables_owner_claimed: 'Claimed',
  payables_owner_released: 'Released to New loads',
  payables_owner_moved: 'Moved to another member',
  original_pod_method_set: 'POD details recorded',
  original_pod_received_filed: 'Original POD received',
  original_pod_lost: 'Original POD marked lost',
  original_pod_lost_cleared: 'Lost mark removed',
  original_pod_dispatched: 'Original POD dispatched',
  deduction_added: 'Deduction added',
  deduction_edited: 'Deduction changed',
  deduction_removed: 'Deduction removed',
  partner_balance_raised: 'Balance request raised',
  partner_balance_withdrawn: 'Balance request withdrawn',
  partner_balance_approved: 'Balance request approved',
  partner_balance_rejected: 'Balance request rejected',
  partner_balance_paid: 'Balance payment recorded',
  partner_balance_payment_edited: 'Balance payment edited',
};

const CALL_WHO: Record<string, string> = {
  driver: 'Driver',
  carrier: 'Carrier',
  courier: 'Courier',
  shipper: 'Shipper',
  other: 'Other',
};

/** A queue row: the list's fields filled, the load page's parts left empty. */
export function apRow(item: ApApiQueueItem): ApLoad {
  const pod = item.originalPod;
  return {
    id: item.load.id,
    code: item.load.code,
    lr: item.load.lrNumber ?? item.load.code,
    shipper: item.shipperName ?? '—',
    from: item.route.from ?? '—',
    to: item.route.to ?? '—',
    podAt: item.podImageOn,
    claimedBy: item.owner?.id ?? null,
    ownerName: item.owner?.name ?? 'Member',
    apStatus: item.apStatus ?? 'new',
    carrier: {
      name: item.carrier?.name ?? '—',
      type: title(item.carrier?.type ?? 'carrier'),
      panCat: '—',
      pan: '',
      aadhaarLinked: false,
      declaration: false,
      phone: '',
      bank: null,
    },
    driver: { name: '—', phone: '' },
    freight: 0,
    advance: 0,
    outcome: item.deliveredWithIssues ? 'issue' : 'clean',
    issue: null,
    ar: null,
    originalPodShipper: false,
    charges: [],
    deductions: [],
    requests: [],
    calls: [],
    activity: [],
    pod: {
      method: pod.method,
      courier: pod.courierName ?? '',
      awb: pod.awb ?? '',
      expected: pod.expectedOn ?? '',
      receivedOn: pod.receivedOn ?? '',
      lost: pod.lostBy
        ? { by: title(pod.lostBy), on: pod.lostOn ?? '', note: '' }
        : null,
      note: '',
    },
    docs: [],
    bucketDays: item.daysInBucket,
    podPenalty: item.podPenalty,
    before: item.beforeTds,
    available: item.carrierBalance,
    requested: 0,
    tdsPercent: 0,
    holds: [],
    rejected: item.lastRequestRejected,
  };
}

export function apLoad(data: ApApiLoad): ApLoad {
  const row = apRow(data);
  const { balance, carrierDetail: carrier } = data;
  const account = balance.bank.bankAccountNumber;
  return {
    ...row,
    carrier: {
      ...row.carrier,
      pan: carrier.panNumber ?? '',
      panCat: panCategory(carrier.panNumber ?? ''),
      aadhaarLinked: carrier.aadhaarLinked,
      declaration: carrier.tdsDeclarationOnFile,
      phone: carrier.phone ?? '',
      bank:
        account && balance.bank.bankIfsc
          ? {
              bank: carrier.bankName ?? 'Bank',
              last4: account.slice(-4),
              ifsc: balance.bank.bankIfsc,
              holder: carrier.bankAccountName ?? row.carrier.name,
            }
          : null,
    },
    driver: {
      name: data.driver.name ?? '—',
      phone: data.driver.phone ?? '',
    },
    freight: balance.figures.partnerTrip,
    advance: balance.figures.advancePaid,
    issue:
      [data.delivery.issue, data.delivery.details, data.delivery.remarks]
        .filter((part) => part && part !== 'none')
        .map((part) => title(part!))
        .join('. ') || null,
    ar: {
      shipperPaid: data.shipperPayment.paid,
      paidOn: data.shipperPayment.paidAt
        ? istDay(data.shipperPayment.paidAt)
        : undefined,
    },
    originalPodShipper: data.shipperNeedsOriginal,
    charges: data.charges.map((charge) => ({
      id: charge.id,
      head: title(charge.type),
      amount: charge.amount,
      mode: charge.withAdvance ? 'paid' : 'with_balance',
    })),
    deductions: [
      ...balance.deductions.map((deduction) => ({
        id: deduction.id,
        amount: Number(deduction.amount),
        reason: deduction.reason,
        source:
          deduction.source === 'customer_support'
            ? ('CS' as const)
            : ('AP' as const),
      })),
      // Customer Support's agreed recovery from the claim — locked here.
      ...(balance.figures.csDeduction
        ? [
            {
              id: 'cs-claim',
              amount: balance.figures.csDeduction,
              reason: 'Customer Support recovery on the claim',
              source: 'CS' as const,
            },
          ]
        : []),
    ],
    requests: balance.requests.map((request) => ({
      id: request.id,
      no: request.requestNumber,
      gross: Number(request.grossAmount),
      tdsPercent: Number(request.tdsPercent),
      tds: Number(request.tdsAmount),
      net: Number(request.netAmount),
      raisedOn: istDay(request.raisedAt),
      raisedBy: request.raisedByName ?? 'Payables',
      status: request.status,
      decidedOn:
        (request.decidedAt ?? request.withdrawnAt)
          ? istDay((request.decidedAt ?? request.withdrawnAt)!)
          : undefined,
      reason: request.decisionReason ?? undefined,
      note: request.note ?? undefined,
      payments: request.payments.map((payment) => ({
        id: payment.id,
        amount: Number(payment.amount),
        utr: payment.utrReference,
        mode: payment.mode.toUpperCase(),
        paidOn: payment.paidOn,
        advice: fileName(payment.proofFileKey),
        adviceKey: payment.proofFileKey,
        by: payment.recordedByName ?? 'Payables',
        at: istStamp(payment.recordedAt),
      })),
    })),
    calls: data.calls.map((call) => ({
      id: call.id,
      who: CALL_WHO[call.contact ?? 'other'] ?? 'Other',
      name: call.name ?? '',
      phone: call.phone ?? '',
      outcome: call.outcome,
      note: call.note ?? '',
      at: istStamp(call.at),
      by: call.byName ?? 'Payables',
      byId: call.by,
      follow: call.followUpOn ?? undefined,
    })),
    activity: data.activity.map((entry) => ({
      id: entry.id,
      t: STEPS[entry.step] ?? title(entry.step),
      by: entry.byName ?? 'System',
      at: istStamp(entry.at),
    })),
    pod: {
      ...row.pod,
      note: data.podNote ?? '',
      lost: row.pod.lost
        ? { ...row.pod.lost, note: data.lostNote ?? '' }
        : null,
    },
    docs: data.documents.map((document) => ({
      id: document.id,
      name: DOC_NAMES[document.docType] ?? title(document.docType),
      kind:
        document.docType === 'damage_photo'
          ? 'dmg'
          : /\.(jpe?g|png|webp)$/i.test(document.fileKey)
            ? 'img'
            : 'doc',
      by: document.uploadedByName ?? '—',
      on: istDay(document.createdAt),
      fileKey: document.fileKey,
    })),
    requested: balance.alreadyRequested,
    available: balance.available,
    before: balance.beforeTds,
    tdsPercent: balance.tdsPercent,
    holds: balance.holds,
  };
}
