'use client';

import { outstanding } from '@/components/receivables/model/rules';
import type { Ticket } from '@/components/receivables/model/types';
import { INR, num } from '@/components/receivables/model/util';
import {
  BAD_INPUT,
  BETWEEN,
  MUT,
  R,
  SM,
  TABLE_CARD,
  rightCols,
} from '@/components/receivables/ui';
import { cn } from '@/lib/utils';
import { Button } from '@/components/receivables/ui-button';
import { Tag } from '@/components/receivables/ui';
import { CommonDataTable } from '@/components/admin/ui/CommonDataTable';
import { Input } from '@/components/admin/ui/Input';

// How much of a combined payment settles each open invoice.
export function CombinedAllocationTable({
  openTickets,
  alloc,
  setAlloc,
  allocErr,
  onAutoAlloc,
}: {
  openTickets: Ticket[];
  alloc: Record<string, string>;
  setAlloc: (next: Record<string, string>) => void;
  allocErr: Record<string, string>;
  onAutoAlloc: () => void;
}) {
  return (
    <>
      <div className={BETWEEN}>
        <b className="font-semibold">Settled against each invoice</b>
        <Button variant="outline" size="xs" onClick={onAutoAlloc}>
          Auto-allocate, oldest first
        </Button>
      </div>
      <CommonDataTable
        headers={['Invoice', 'Outstanding', 'Settled now', 'Result']}
        columnWidths={['30%', '22%', '24%', '24%']}
        className={cn(TABLE_CARD, rightCols(2, 3))}
      >
        {openTickets.map((ticket) => {
          const allocated = num(alloc[ticket.id]),
            outstandingAmount = outstanding(ticket);
          return (
            <tr key={ticket.id}>
              <td>
                <b className="font-semibold">{ticket.inv!.no}</b>
                <div className={cn(SM, MUT)}>{ticket.lid}</div>
              </td>
              <td className={R}>{INR(outstandingAmount)}</td>
              <td>
                <Input
                  value={alloc[ticket.id]}
                  onChange={(event) =>
                    setAlloc({ ...alloc, [ticket.id]: event.target.value })
                  }
                  aria-invalid={!!allocErr[ticket.id]}
                  className={cn(
                    !!allocErr[ticket.id] && BAD_INPUT,
                    'min-h-9 text-right tabular-nums'
                  )}
                />
                {allocErr[ticket.id] && (
                  <div className="mt-[6px] text-[12.5px] text-[#b91c1c]">
                    {allocErr[ticket.id]}
                  </div>
                )}
              </td>
              <td>
                {allocated >= outstandingAmount ? (
                  <Tag tone="green" label="Paid" />
                ) : allocated > 0 ? (
                  <Tag
                    tone="amber"
                    label={`Short ${INR(outstandingAmount - allocated)}`}
                  />
                ) : (
                  <Tag tone="muted" label="Not covered" />
                )}
              </td>
            </tr>
          );
        })}
      </CommonDataTable>
    </>
  );
}
