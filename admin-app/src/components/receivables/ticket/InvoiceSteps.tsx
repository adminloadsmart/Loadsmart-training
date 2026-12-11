'use client';

import * as React from 'react';
import { downloadSheet } from '@/components/receivables/model/actions';
import { run, send as sendToServer } from '@/components/receivables/model/api';
import { arApi } from '@/store/api/arApi';
import { session } from '@/components/receivables/model/session';
import { AddressDrawer } from '@/components/receivables/drawers/ticket/AddressDrawer';
import { PdfDrawer } from '@/components/receivables/drawers/ticket/PdfDrawer';
import { SH } from '@/components/receivables/data/records';
import {
  advExpected,
  advRecv,
  canAct,
  chargeable,
  L,
} from '@/components/receivables/model/rules';
import { open, S } from '@/components/receivables/model/store';
import type { Ticket } from '@/components/receivables/model/types';
import {
  add,
  badEmails,
  fd,
  INR,
  TODAY,
} from '@/components/receivables/model/util';
import {
  BAD_INPUT,
  BETWEEN,
  CALC,
  Chip,
  G2,
  HSTACK,
  Kv,
  LINK_BTN,
  MUT,
  Note,
  R,
  SM,
  Src,
  STACK,
  SUBMUT,
  TABLE_BOXED,
  rightCols,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button, buttonVariants } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonDataTable } from '@/components/admin/ui/CommonDataTable';
import { CommonSectionCard } from '@/components/admin/ui/CommonSectionCard';
import { CommonFormField } from '@/components/admin/ui/CommonFormField';
import { Input } from '@/components/admin/ui/Input';

export function AddressCol({
  ticket,
  which,
}: {
  ticket: Ticket;
  which: 'billTo' | 'shipTo';
}) {
  const address = L(ticket)[which];
  return (
    <div className="min-w-0">
      <div className={BETWEEN}>
        <span className={SUBMUT}>
          {which === 'billTo' ? 'Bill to' : 'Ship to'}
        </span>
        {canAct(ticket) && (
          <Button
            variant="ghost"
            size="sm"
            className={LINK_BTN}
            onClick={open(<AddressDrawer t={ticket} which={which} />)}
          >
            Edit
          </Button>
        )}
      </div>
      <div className="mt-[4px] font-semibold">{address.name}</div>
      <div className="text-[13px] text-[#3F4856]">{address.addr}</div>
      <div className={cn(SM, 'mt-[4px]')}>
        GSTIN <span className="tabular-nums">{address.gstin}</span>
      </div>
    </div>
  );
}

// The three steps before an invoice goes out: sheet, Zoho PDF, send.
export function InvoiceSteps({ t: ticket }: { t: Ticket }) {
  const load = L(ticket),
    shipper = SH[load.sh],
    chargeableAmount = chargeable(load),
    advReceived = advRecv(load),
    advExpectedAmount = advExpected(load),
    balance = ticket.invoiceDefault?.amount ?? chargeableAmount - advReceived,
    canEdit = canAct(ticket),
    pdf = ticket.draft.pdf,
    isOriginalPod = shipper.pod === 'original',
    isConsignee = load.paidBy === 'consignee';
  const dueOn = add(TODAY, shipper.credit),
    followUpOn = shipper.credit <= 6 ? add(TODAY, 1) : add(dueOn, -6);
  const [to, setTo] = React.useState(shipper.acc.email);
  const [cc, setCc] = React.useState(
    isConsignee && load.conContact ? load.conContact.email : ''
  );
  const [errors, setErrors] = React.useState<{ to?: string; cc?: string }>({});
  const live = canEdit && !!pdf;
  // The fields stay for the email still to be built; nothing is emailed yet.
  const send = () => {
    const newErrors = {
      to: to && badEmails(to) ? 'One of these emails is not valid' : '',
      cc: cc && badEmails(cc) ? 'One of these emails is not valid' : '',
    };
    setErrors(newErrors);
    if (!newErrors.to && !newErrors.cc)
      run(
        () =>
          sendToServer(
            arApi.endpoints.sendArInvoice.initiate({ ticketId: ticket.id })
          ),
        'Invoice sent to the shipper’s app'
      );
  };
  return (
    <>
      <CommonSectionCard
        title="1 · Invoice sheet"
        action={ticket.draft.sheet && <Tag tone="green" label="Downloaded" />}
      >
        {shipper.sbi && (
          <Note className="mb-[16px]">
            <div className={cn(BETWEEN, 'mb-[4px]')}>
              <b className="font-semibold text-[#111827]">
                Special billing instructions
              </b>
              <Src>Shipper master</Src>
            </div>
            {shipper.sbi}
          </Note>
        )}
        <div className="mb-[16px] grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-[20px] rounded-[10px] border border-[#E3E7EE] px-[16px] py-[14px]">
          <AddressCol ticket={ticket} which="billTo" />
          <AddressCol ticket={ticket} which="shipTo" />
          <div
            className={cn(
              BETWEEN,
              'col-span-full border-t border-[#EEF1F6] pt-[12px]'
            )}
          >
            <span className={SM}>
              <span className={MUT}>Shipper invoice numbers</span>
              <b className="ml-[6px] font-semibold tabular-nums">
                {load.shInv.join(', ')}
              </b>
            </span>
            <Src>Tracking</Src>
          </div>
        </div>
        {load.remark !== 'Delivered without issues' && (
          <Note kind="warn" className="mb-[16px]">
            POD remark from Tracking: <b>{load.remark}</b>. The shipper may
            deduct this at payment.
          </Note>
        )}
        <CommonDataTable
          headers={['Particulars', 'Amount']}
          columnWidths={['60%', 'auto']}
          className={cn(TABLE_BOXED, rightCols(2))}
        >
          <tr>
            <td>Transportation charges</td>
            <td className={R}>{INR(load.transport)}</td>
          </tr>
          {load.charges.map((charge) => (
            <tr key={charge.h}>
              <td>
                {charge.h}{' '}
                <Tag
                  tone="green"
                  label="Approved"
                  className="ml-[6px] text-[11px]"
                />
              </td>
              <td className={R}>{INR(charge.a)}</td>
            </tr>
          ))}
          <tr className="font-semibold">
            <td>Amount chargeable</td>
            <td className={R}>{INR(chargeableAmount)}</td>
          </tr>
          {load.adv > 0 && (
            <tr>
              <td>
                (less) Advance paid
                {advReceived < advExpectedAmount && (
                  <Tag
                    tone="amber"
                    label={String(
                      advReceived
                        ? 'Short ' + INR(advExpectedAmount - advReceived)
                        : 'Not received'
                    )}
                    className="ml-[6px] text-[11px]"
                  />
                )}
              </td>
              <td className={R}>− {INR(advReceived)}</td>
            </tr>
          )}
          <tr className="font-semibold">
            <td>Balance amount</td>
            <td className={R}>{INR(balance)}</td>
          </tr>
        </CommonDataTable>
        <div className={cn(HSTACK, 'mt-[16px]')}>
          {canEdit && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => downloadSheet(ticket)}
            >
              Download Excel
            </Button>
          )}
          {shipper.weekly && canEdit && (
            <a
              className={buttonVariants({ variant: 'outline', size: 'xs' })}
              href="#tracker"
              onClick={() =>
                Object.assign(S, { trSh: shipper.id, trTab: 1, trSel: [] })
              }
            >
              Add to a combined invoice
            </a>
          )}
        </div>
      </CommonSectionCard>

      <CommonSectionCard
        title="2 · Upload the Zoho invoice"
        action={pdf && <Tag tone="green" label="Uploaded" />}
      >
        {!ticket.draft.sheet ? (
          <div className={MUT}>
            Download the invoice sheet and send it to accounts first.
          </div>
        ) : !pdf ? (
          canEdit ? (
            <Button size="sm" onClick={open(<PdfDrawer t={ticket} />)}>
              Upload Zoho PDF
            </Button>
          ) : (
            <div className={MUT}>
              Waiting for the owner to upload the Zoho PDF.
            </div>
          )
        ) : (
          <>
            <Kv
              w={140}
              rows={[
                [
                  'Zoho PDF',
                  <Chip key="f" clip>
                    {pdf.file}
                  </Chip>,
                ],
                [
                  'Invoice number',
                  <>
                    <b className="tabular-nums">{pdf.no}</b>{' '}
                    <Src man>Entered by {pdf.by || session.userName}</Src>
                  </>,
                ],
                [
                  'Balance to collect',
                  <>
                    <span className="tabular-nums">{INR(balance)}</span>{' '}
                    <span className={SUBMUT}>
                      {ticket.invoiceDefault?.gst
                        ? `includes ${INR(ticket.invoiceDefault.gst)} GST`
                        : 'from the invoice sheet. GST on the PDF is paid by the shipper under RCM.'}
                    </span>
                  </>,
                ],
              ]}
            />
            {canEdit && (
              <div className="mt-[14px]">
                <Button
                  variant="outline"
                  size="xs"
                  onClick={open(<PdfDrawer t={ticket} />)}
                >
                  Replace PDF or edit number
                </Button>
              </div>
            )}
          </>
        )}
      </CommonSectionCard>

      <div id="s3">
        <CommonSectionCard title="3 · Send the invoice">
          <div className={cn(G2, 'mb-[16px]')}>
            <CommonFormField label="Invoice receipt date">
              <div className={CALC}>{fd(TODAY)} (on send)</div>
            </CommonFormField>
            <CommonFormField label={`Due date · ${shipper.credit} credit days`}>
              <div className={CALC}>
                {isOriginalPod
                  ? 'Starts when the shipper receives the original POD'
                  : fd(dueOn)}
              </div>
            </CommonFormField>
            <CommonFormField
              label={`Follow-up date · ${shipper.credit <= 6 ? 'day after send' : 'due − 6 days'}`}
            >
              <div className={CALC}>
                {isOriginalPod ? 'Set with the due date' : fd(followUpOn)}
              </div>
            </CommonFormField>
          </div>
          {isConsignee && !load.conContact && (
            <Note kind="warn" className="mb-[16px]">
              The consignee pays this balance but there is no consignee contact
              yet. Add it so the follow-ups have someone to call.
            </Note>
          )}
          <div className="rounded-[10px] border border-[#E3E7EE] bg-[#FAFBFD]">
            <div
              className={cn(
                STACK,
                'border-b border-[#E3E7EE] px-[16px] py-[14px]'
              )}
            >
              <CommonFormField label="To" error={errors.to}>
                <Input
                  id="invoice-send-to"
                  value={to}
                  onChange={(event) => setTo(event.target.value)}
                  disabled={!live}
                  aria-invalid={!!errors.to}
                  className={!!errors.to ? BAD_INPUT : undefined}
                />
              </CommonFormField>
              <CommonFormField label="CC" error={errors.cc}>
                <Input
                  value={cc}
                  onChange={(event) => setCc(event.target.value)}
                  disabled={!live}
                  aria-invalid={!!errors.cc}
                  className={!!errors.cc ? BAD_INPUT : undefined}
                />
              </CommonFormField>
              <div className={SM}>
                <span className={MUT}>Subject</span> &nbsp;Invoice{' '}
                {pdf ? pdf.no : '—'} · LR {load.lr} · {INR(balance)}
              </div>
            </div>
            <div className={cn(SUBMUT, 'px-[16px] pt-[10px]')}>
              Email isn’t sent from here yet. Sending puts the invoice in the
              shipper’s app.
            </div>
            <div className={cn(HSTACK, 'px-[16px] py-[12px]')}>
              <Chip>Invoice PDF</Chip>
              <Chip>POD image, front and back</Chip>
            </div>
          </div>
          <div className={cn(HSTACK, 'mt-[16px]')}>
            <Button size="sm" disabled={!live} onClick={send}>
              Review and send invoice
            </Button>
            {!pdf && canEdit && (
              <span className={SUBMUT}>
                Upload the Zoho PDF and enter its invoice number first
              </span>
            )}
          </div>
        </CommonSectionCard>
      </div>
    </>
  );
}
