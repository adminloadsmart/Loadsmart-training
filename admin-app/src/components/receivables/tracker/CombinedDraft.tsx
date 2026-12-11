'use client';

import type * as React from 'react';

import {
  downloadCombined,
  removeFromCombined,
} from '@/components/receivables/model/actions';

import { SummarySheetDrawer } from '@/components/receivables/drawers/pod/ShipperEditDrawer';
import { PdfDrawer } from '@/components/receivables/drawers/ticket/PdfDrawer';

import { SH, TK } from '@/components/receivables/data/records';
import { advRecv, chargeable, L } from '@/components/receivables/model/rules';
import { openDrawer } from '@/components/receivables/model/store';

import { INR, sum } from '@/components/receivables/model/util';
import {
  Chip,
  COL,
  HSTACK,
  Kv,
  LINK_BTN,
  LNK,
  MUT,
  R,
  ROW,
  SM,
  Src,
  SUBMUT,
  TABLE_CARD,
  rightCols,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonDataTable } from '@/components/admin/ui/CommonDataTable';
import { CommonSectionCard } from '@/components/admin/ui/CommonSectionCard';

import { balance } from '@/components/receivables/tracker/TrackerView';
import {
  AmountBox,
  SendCombined,
} from '@/components/receivables/tracker/SendCombined';

import type { Combined } from '@/components/receivables/model/types';

// A combined invoice being prepared: sheet, Zoho PDFs and summary, then send.
export function CombinedDraft({
  c: combined,
  head,
}: {
  c: Combined;
  head: React.ReactNode;
}) {
  const shipper = SH[combined.sh],
    tickets = combined.tickets.map((ticketId) => TK[ticketId]),
    canManage = combined.canAct,
    total = sum(tickets.map(balance));
  const uploadedCount = tickets.filter(
    (ticket) => combined.pdfs[ticket.id]
  ).length;
  const ready =
    combined.sheet &&
    uploadedCount === tickets.length &&
    !!combined.summary &&
    tickets.length >= 2 &&
    canManage;
  const why = !canManage
    ? 'Only the owner of every load can send'
    : !combined.sheet
      ? 'Download the sheet first'
      : uploadedCount < tickets.length
        ? 'Upload every PDF with its invoice number'
        : !combined.summary
          ? 'Upload the summary sheet'
          : 'Needs at least two loads';
  return (
    <>
      {head}
      <div className={ROW}>
        <div className={COL}>
          <CommonSectionCard
            title="1 · Combined invoice sheet"
            action={combined.sheet && <Tag tone="green" label="Downloaded" />}
          >
            <CommonDataTable
              headers={[
                'Load',
                'Shipper invoice numbers',
                'Chargeable',
                'Advance',
                'Balance',
                '',
              ]}
              columnWidths={['18%', '28%', '16%', '14%', '14%', '10%']}
              className={cn(TABLE_CARD, rightCols(3, 4, 5))}
            >
              {tickets.map((ticket) => {
                const load = L(ticket);
                return (
                  <tr key={ticket.id}>
                    <td>
                      <a className={LNK} href={'#t-' + ticket.id}>
                        {ticket.lid}
                      </a>
                      <div className={SUBMUT}>LR {load.lr}</div>
                    </td>
                    <td className={cn(SM, '[overflow-wrap:anywhere]')}>
                      {load.shInv.join(', ')}
                    </td>
                    <td className={R}>{INR(chargeable(load))}</td>
                    <td className={R}>
                      {advRecv(load) ? INR(advRecv(load)) : '—'}
                    </td>
                    <td className={R}>{INR(balance(ticket))}</td>
                    <td className={R}>
                      {canManage && tickets.length > 2 && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className={LINK_BTN}
                          onClick={() =>
                            removeFromCombined(combined, ticket.id)
                          }
                        >
                          Remove
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
              <tr className="font-semibold">
                <td colSpan={4}>Total balance</td>
                <td className={R}>{INR(total)}</td>
                <td />
              </tr>
            </CommonDataTable>
            {canManage && (
              <div className={cn(HSTACK, 'mt-[16px]')}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => downloadCombined(combined)}
                >
                  Download Excel
                </Button>
              </div>
            )}
          </CommonSectionCard>
          <CommonSectionCard
            title="2 · Upload the Zoho invoices"
            action={
              <Tag
                tone={uploadedCount === tickets.length ? 'green' : 'amber'}
                label={`${uploadedCount} of ${tickets.length} uploaded`}
              />
            }
          >
            {!combined.sheet && (
              <div className={cn(MUT, 'mb-[12px]')}>
                Download the sheet and send it to accounts first.
              </div>
            )}
            <CommonDataTable
              headers={['Load', 'Zoho PDF', 'Invoice number', 'Balance', '']}
              columnWidths={['20%', '30%', '22%', '16%', '12%']}
              className={cn(TABLE_CARD, rightCols(4))}
            >
              {tickets.map((ticket) => {
                const pdf = combined.pdfs[ticket.id];
                return (
                  <tr key={ticket.id}>
                    <td>{ticket.lid}</td>
                    <td>
                      {pdf ? (
                        <Chip>{pdf.file}</Chip>
                      ) : canManage && combined.sheet ? (
                        <Button
                          variant="outline"
                          size="xs"
                          onClick={() =>
                            openDrawer(<PdfDrawer t={ticket} c={combined} />)
                          }
                        >
                          Upload PDF
                        </Button>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="tabular-nums">
                      {pdf ? <b>{pdf.no}</b> : '—'}
                    </td>
                    <td className={R}>{INR(balance(ticket))}</td>
                    <td className={R}>
                      {pdf && canManage && (
                        <Button
                          variant="ghost"
                          size="sm"
                          className={LINK_BTN}
                          onClick={() =>
                            openDrawer(<PdfDrawer t={ticket} c={combined} />)
                          }
                        >
                          Edit
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </CommonDataTable>
            <div className={cn(HSTACK, 'mt-[16px]')}>
              <span className={SUBMUT}>Summary sheet from accounts</span>
              {combined.summary ? (
                <Chip>{String(combined.summary)}</Chip>
              ) : canManage && combined.sheet ? (
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() =>
                    openDrawer(<SummarySheetDrawer c={combined} />)
                  }
                >
                  Upload summary sheet
                </Button>
              ) : (
                <span className={MUT}>—</span>
              )}
            </div>
          </CommonSectionCard>
          <SendCombined
            combined={combined}
            ready={ready}
            why={why}
            total={total}
            count={tickets.length}
          />
        </div>
        <div className={COL}>
          <AmountBox
            label="Amount to collect"
            value={INR(total)}
            sub={`${tickets.length} balance tickets`}
          />
          <CommonSectionCard title="Shipper" action={<Src>Shipper master</Src>}>
            <Kv
              rows={[
                [
                  'Bill to',
                  <>
                    {shipper.name}, {shipper.addr}
                    <br />
                    GSTIN <span className="tabular-nums">{shipper.gstin}</span>
                  </>,
                ],
                [
                  'Accounts',
                  <>
                    <b>{shipper.acc.name}</b>
                    <br />
                    {shipper.acc.email}
                  </>,
                ],
                ['Credit days', shipper.credit],
                ['Special billing instructions', shipper.sbi || '—'],
              ]}
            />
          </CommonSectionCard>
        </div>
      </div>
    </>
  );
}
