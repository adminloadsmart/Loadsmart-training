'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, TriangleAlert } from 'lucide-react';

import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonPagination } from '@/components/admin/ui/CommonPagination';
import { CommonTableSkeleton } from '@/components/admin/ui/CommonSkeleton';
import { ApprovalDrawer } from '@/components/tracking/drawers/ApprovalDrawer';
import { TRACKING_PAGE_SIZE } from '@/data/tracking-content';
import { usePagination } from '@/hooks/usePagination';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import type { ApprovalItem } from '@/lib/loadsmart-ops/approvals';
import { formatDateTime } from '@/lib/loadsmart-ops/format';
import { formatInr } from '@/lib/utils';

const COLUMNS = [
  { header: 'Request', width: '23%' },
  { header: 'Load', width: '16%' },
  { header: 'Carrier', width: '23%' },
  { header: 'Amount', width: '12%' },
  { header: 'Raised by', width: '15%' },
  { header: '', width: '11%' },
];

const CELL = 'border-b border-border px-3.5 py-3 text-left align-top';
const BOLD = 'text-[13.5px] font-semibold';
const SUB = 'text-[12px] text-muted-foreground';

/** Super Admin's "Waiting for your approval": carrier advances and charges from Tracking. */
export function TrackingApprovalsTable({
  items,
  isLoading,
  error,
  search,
}: {
  items: ApprovalItem[];
  isLoading: boolean;
  error: unknown;
  search: string;
}) {
  const router = useRouter();
  const [deciding, setDeciding] = React.useState<ApprovalItem | null>(null);
  const { page, setPage, totalPages, totalItems, pageItems } = usePagination(
    items,
    TRACKING_PAGE_SIZE,
    search
  );

  const message = (title: string, text: string, icon: React.ReactNode) => (
    <tr>
      <td colSpan={COLUMNS.length} className="px-5 py-14 text-center">
        {icon}
        <h3 className="text-[16px] font-semibold">{title}</h3>
        <p className="mx-auto mt-1.5 max-w-[44ch] text-muted-foreground">
          {text}
        </p>
      </td>
    </tr>
  );

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] table-fixed border-collapse text-left">
          <colgroup>
            {COLUMNS.map(({ header, width }) => (
              <col key={header} style={{ width }} />
            ))}
          </colgroup>
          <thead>
            <tr>
              {COLUMNS.map(({ header }) => (
                <th
                  key={header}
                  scope="col"
                  className="bg-muted/30 px-3.5 py-2.5 text-left align-middle text-[11px] font-bold uppercase tracking-[0.09em] text-muted-foreground shadow-[0_1.5px_0_hsl(var(--border))]"
                >
                  {header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <CommonTableSkeleton
                columns={COLUMNS.length}
                label="Loading approvals"
                className="border-t-0"
                cellClassName="border-b border-border px-3.5"
              />
            ) : error ? (
              message(
                'Could not load approvals',
                getApiErrorMessage(error),
                <TriangleAlert className="mx-auto mb-3 size-11 text-border" />
              )
            ) : pageItems.length ? (
              pageItems.map((item) => (
                <tr
                  key={item.id}
                  tabIndex={0}
                  onClick={() => router.push(`/tracking/${item.loadId}`)}
                  onKeyDown={(event) => {
                    if (
                      event.key === 'Enter' &&
                      event.target === event.currentTarget
                    ) {
                      router.push(`/tracking/${item.loadId}`);
                    }
                  }}
                  className="cursor-pointer transition-colors hover:bg-primary/5 focus-visible:bg-primary/5 focus-visible:outline-none"
                >
                  <td className={CELL}>
                    <div className={BOLD}>{item.title}</div>
                    <div className={SUB}>{item.sub}</div>
                  </td>
                  <td className={CELL}>
                    <div className={BOLD}>{item.reference}</div>
                    <div className={SUB}>{item.shipper}</div>
                  </td>
                  <td className={CELL}>
                    <div className="text-[13px] font-medium">
                      {item.carrier}
                    </div>
                    <div className={SUB}>{item.carrierType}</div>
                  </td>
                  <td className={`${CELL} ${BOLD} tabular-nums`}>
                    {formatInr(item.amount)}
                  </td>
                  <td className={CELL}>
                    <div className="text-[13px] font-medium">
                      {item.raisedBy}
                    </div>
                    <div className={SUB}>
                      {item.raisedAt ? formatDateTime(item.raisedAt) : ''}
                    </div>
                  </td>
                  <td className={CELL}>
                    <CommonButton
                      label="Approve"
                      size="sm"
                      onClick={(event) => {
                        event.stopPropagation();
                        setDeciding(item);
                      }}
                    />
                  </td>
                </tr>
              ))
            ) : (
              message(
                search ? `Nothing matches “${search}”` : 'Nothing waiting',
                'Advance requests and charges from Tracking show up here.',
                <ShieldCheck className="mx-auto mb-3 size-11 text-border" />
              )
            )}
          </tbody>
        </table>
      </div>
      {totalItems > TRACKING_PAGE_SIZE ? (
        <CommonPagination
          currentPage={page}
          pageSize={TRACKING_PAGE_SIZE}
          totalRows={totalItems}
          onPageChange={setPage}
          onPageSizeChange={() => undefined}
          hidePageSizeSelector
          labels={{
            rowCount: () => `${totalItems} items`,
            pageCount: () => `Page ${page} of ${totalPages}`,
          }}
        />
      ) : null}
      {deciding ? (
        <ApprovalDrawer item={deciding} onClose={() => setDeciding(null)} />
      ) : null}
    </>
  );
}
