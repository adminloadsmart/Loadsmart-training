// Turns one API payment, and one activity-log entry, into what the screens draw.
import { nameOf } from '@/components/receivables/model/session';
import { day, time, title } from '@/components/receivables/model/map-shared';
import { INR } from '@/components/receivables/model/util';
import type { ArActivity, ArPayment } from '@/types/ar-api';
import type { Activity, Payment } from '@/components/receivables/model/types';

export const MODE_LABEL: Record<string, string> = {
  neft: 'NEFT',
  rtgs: 'RTGS',
  imps: 'IMPS',
  upi: 'UPI',
  cheque: 'Cheque',
  other: 'Other',
};

const FIELD_LABEL: Record<string, string> = {
  amount: 'Amount',
  paidOn: 'Date',
  mode: 'Mode',
  modeNote: 'Mode note',
  paidFrom: 'Paid from',
  utrReference: 'UTR',
  proofFileKey: 'Proof',
  remark: 'Remark',
  tdsHeld: 'TDS',
  deductions: 'Deductions',
};

export function paymentOf(row: ArPayment, combinedId: string | null): Payment {
  return {
    id: row.id,
    amt: Number(row.amount),
    on: day(row.paidOn)!,
    mode: MODE_LABEL[row.mode],
    modeOther: row.modeNote ?? '',
    from: row.paidFrom ?? 'Company account',
    utr: row.utrReference ?? '',
    chq: row.chequeStatus
      ? {
          no: row.chequeNumber ?? '',
          bank: row.chequeBank ?? '',
          date: day(row.chequeDate),
          status: row.chequeStatus,
          clearedOn: day(row.chequeClearedOn) ?? undefined,
          bouncedOn: day(row.chequeBouncedOn) ?? undefined,
          bounceReason: row.chequeBounceReason ?? undefined,
        }
      : null,
    tds: Number(row.tdsHeld),
    ded: row.deductions.map((deduction) => ({
      a: deduction.amount,
      r: deduction.reason,
    })),
    remark: row.remark ?? '',
    by: nameOf(row.recordedBy) || 'System',
    tm: time(row.recordedAt),
    payer: title(row.payer),
    withBalance: false,
    combined: row.combinedPaymentId ? (combinedId ?? 'combined') : null,
    proof: row.proofFileKey
      ? { name: 'Payment proof', key: row.proofFileKey, url: null, type: '' }
      : null,
    edits: row.editHistory.map((edit) => ({
      on: day(edit.at)!,
      tm: time(edit.at),
      by: nameOf(edit.by),
      reason: edit.reason,
      changes: Object.entries(edit.changes).map(([key, change]) =>
        key === 'proofFileKey'
          ? 'Proof replaced'
          : `${FIELD_LABEL[key] ?? key}: ${JSON.stringify(change.from ?? '—')} → ${JSON.stringify(change.to)}`
      ),
    })),
  };
}

const STEP_TEXT: Record<string, string> = {
  ar_ticket_created: 'Ticket created',
  ar_ticket_claimed: 'Claimed',
  ar_ticket_released: 'Released to the unclaimed queue',
  ar_ticket_moved: 'Ticket reassigned',
  ar_follow_up_logged: 'Follow-up logged',
  ar_reminder_set: 'Reminder set',
  ar_reminder_done: 'Reminder done',
  ar_consignee_contact_set: 'Consignee payment contact saved',
  ar_payment_recorded: 'Payment recorded',
  ar_payment_edited: 'Payment edited',
  ar_cheque_cleared: 'Cheque cleared',
  ar_cheque_bounced: 'Cheque bounced',
  ar_ticket_closed: 'Ticket closed',
  ar_ticket_reopened: 'Ticket reopened',
  ar_invoice_uploaded: 'Invoice PDF uploaded',
  ar_invoice_sent: 'Invoice sent',
  ar_invoice_cancelled: 'Invoice cancelled and reissued',
  ar_original_pod_sent: 'Original POD sent to the shipper',
  ar_original_pod_received: 'Shipper received the original POD',
};

export const activityOf = (row: ArActivity): Activity => {
  const extra = row.metadata;
  const detail = [
    typeof extra.amount === 'number' && INR(extra.amount),
    extra.invoiceNumber,
    extra.withWhom,
    extra.reason,
  ]
    .filter(Boolean)
    .join(' · ');
  return {
    t: `${STEP_TEXT[row.toValue] ?? row.toValue}${detail ? `: ${detail}` : ''}`,
    on: day(row.createdAt)!,
    tm: time(row.createdAt),
    by: row.actorName ?? 'System',
  };
};
