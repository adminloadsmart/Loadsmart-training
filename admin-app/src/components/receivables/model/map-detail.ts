// Adds one ticket's page — payments, invoice, notes, papers — over its list row.
import { LD, TK } from '@/components/receivables/data/records';
import { S } from '@/components/receivables/model/store';
import { nameOf } from '@/components/receivables/model/session';
import {
  day,
  emptyLoad,
  party,
  shipperOf,
  ticketOf,
  time,
  title,
} from '@/components/receivables/model/map-shared';
import {
  activityOf,
  paymentOf,
} from '@/components/receivables/model/map-payment';
import { INR } from '@/components/receivables/model/util';
import type { ArActivity, ArDetail } from '@/types/ar-api';
import type { Load, Ticket } from '@/components/receivables/model/types';

/** Adds one ticket's page — payments, invoice, notes, papers — over its list row. */
export function hydrateDetail(detail: ArDetail, activity: ArActivity[]) {
  const row = detail.ticket;
  const shipper = shipperOf(row.tenantId, row.shipper.name);
  const contact = detail.shipper.accountsContact;
  shipper.pod = detail.shipper.podTerms;
  shipper.paidBy = detail.shipper.balancePayer;
  shipper.weekly = detail.shipper.weeklyCombinedBilling;
  shipper.credit = detail.terms.creditDays;
  shipper.adv = detail.terms.advancePercent;
  shipper.gstin = detail.shipper.billTo?.gstin ?? shipper.gstin;
  shipper.addr = detail.shipper.billTo?.address ?? shipper.addr;
  shipper.acc = {
    name: contact.name ?? 'Shipper accounts',
    phone: contact.phone ?? '',
    email: contact.email ?? '',
  };
  shipper.sbi = [
    ...detail.terms.billingInstructions.map(
      (item) => `${item.head} under ${INR(item.notBilledUnder)} not billed`
    ),
    detail.terms.billingNote,
  ]
    .filter(Boolean)
    .join('. ');

  const load = (LD[row.loadCode] ??= emptyLoad(row));
  const invoice = detail.invoice?.status === 'sent' ? detail.invoice : null;
  const draft = detail.invoice?.status === 'draft' ? detail.invoice : null;
  const dispatch = detail.originalPod.dispatch;
  Object.assign(load, {
    driver: detail.load.driver.name ?? '',
    drPhone: detail.load.driver.phone ?? '',
    transport: detail.money.freight,
    charges: detail.charges.map((charge) => ({
      h: title(charge.head.replace(/_/g, ' ')),
      a: charge.amount,
    })),
    advReceived: detail.money.advanceReceived,
    adv: detail.terms.advancePercent,
    paidBy: detail.shipper.balancePayer,
    documents: detail.documents,
    shInv: detail.load.shipperInvoiceNumber
      ? [detail.load.shipperInvoiceNumber]
      : [],
    consignee: {
      name: detail.load.consignee.name ?? 'Consignee',
      addr: detail.load.consignee.city ?? '',
      gstin: '',
    },
    conContact: detail.consigneeContact
      ? {
          name: detail.consigneeContact.name,
          phone: detail.consigneeContact.phone,
          email: detail.consigneeContact.email ?? '',
          role: 'Consignee',
        }
      : null,
    billTo: party(
      detail.invoice?.billTo ?? detail.shipper.billTo,
      shipper.name
    ),
    shipTo: party(
      detail.invoice?.shipTo ?? detail.shipper.shipTo,
      shipper.name
    ),
    pod:
      detail.shipper.podTerms !== 'original'
        ? null
        : {
            status: dispatch?.receivedByShipperOn
              ? 'shipper'
              : dispatch
                ? 'transit'
                : detail.originalPod.atLoadsmart
                  ? 'ap'
                  : 'broker',
            via: dispatch
              ? dispatch.sentVia === 'hand'
                ? 'By hand'
                : (dispatch.courierName ?? 'Courier')
              : undefined,
            awb: dispatch?.awb ?? undefined,
            sentOn: day(dispatch?.sentOn) ?? undefined,
            expOn:
              day(dispatch?.expectedOn ?? detail.originalPod.expectedOn) ??
              undefined,
            recvOn: day(dispatch?.receivedByShipperOn) ?? undefined,
          },
  } satisfies Partial<Load>);

  const ticket = ticketOf(row, load);
  const sentOn = day(invoice?.sentAt);
  const receipt = day(invoice?.receiptDate);
  Object.assign(ticket, {
    full: true,
    invoiceDefault: detail.invoiceDefault,
    reported: detail.reportedPayment
      ? {
          amount: detail.reportedPayment.amount,
          paidOn: day(detail.reportedPayment.paidOn),
          utr: detail.reportedPayment.utrReference ?? '',
          proofKey: detail.reportedPayment.proofFileKey,
        }
      : null,
    pays: detail.payments.map((payment) =>
      paymentOf(payment, row.combinedInvoiceId)
    ),
    inv: invoice
      ? {
          no: invoice.invoiceNumber,
          pdfKey: invoice.pdfFileKey || undefined,
          amount: Number(invoice.amount),
          includesAdv: invoice.advanceIncluded
            ? Math.max(
                0,
                Math.round(
                  (detail.money.freight * detail.terms.advancePercent) / 100
                ) - detail.money.advanceReceived
              )
            : 0,
          sentOn: sentOn!,
          tm: time(invoice.sentAt),
          to: invoice.sentTo ?? '',
          cc: '',
          receipt: receipt ?? sentOn!,
          combined: invoice.combinedInvoiceId,
        }
      : null,
    draft: {
      sheet: !!draft || S.sheets.includes(row.id),
      pdf: draft ? { no: draft.invoiceNumber, file: 'Zoho invoice.pdf' } : null,
    },
    cancelled: detail.invoices
      .filter((item) => item.status === 'cancelled')
      .map((item) => ({
        no: item.invoiceNumber,
        pdfKey: item.pdfFileKey || undefined,
        reason: title((item.cancelReason ?? '').replace(/_/g, ' ')),
        remark: item.cancelRemark ?? '',
        on: day(item.cancelledAt)!,
      })),
    // A receipt date later than the send date was confirmed by the shipper.
    recv:
      receipt && sentOn && +receipt !== +sentOn
        ? { on: receipt, how: 'Confirmed by the shipper' }
        : null,
    fus: detail.followUps.map((followUp) => ({
      m: title(followUp.mode),
      on: day(followUp.happenedAt)!,
      tm: time(followUp.happenedAt),
      by: nameOf(followUp.createdBy),
      to: followUp.withWhom,
      note: followUp.note,
      att: followUp.attachmentFileKey
        ? {
            name: 'Attachment',
            key: followUp.attachmentFileKey,
            url: null,
            type: '',
          }
        : null,
    })),
    rems: detail.reminders.map((reminder) => ({
      id: reminder.id,
      on: day(reminder.remindOn)!,
      tm: reminder.remindTime,
      type: title(reminder.mode),
      to: reminder.toWhom,
      note: reminder.note ?? '',
      by: nameOf(reminder.createdBy),
      done: reminder.doneAt
        ? { on: day(reminder.doneAt)!, tm: time(reminder.doneAt) }
        : null,
      set: day(reminder.createdAt) ?? undefined,
    })),
    act: activity.map(activityOf),
  } satisfies Partial<Ticket>);
  load.tickets[ticket.kind] = ticket;
  TK[ticket.id] = ticket;
}
