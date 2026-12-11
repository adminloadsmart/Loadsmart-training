'use client';

import { Phone } from 'lucide-react';

import { Pip } from '@/components/admin/ui/Pip';
import { CommonSideDrawer } from '@/components/admin/ui/CommonSideDrawer';
import { LoadTimeline } from '@/components/all-loads/LoadTimeline';
import { LOAD_DETAIL_COPY, UPDATE_DOT_CLASSES } from '@/data/all-loads-detail';
import { getStageMeta } from '@/lib/all-loads-filters';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { mapLoadPanel } from '@/lib/loadsmart-ops/mapAllLoads';
import { useGetAllLoadQuery } from '@/store/api/loadsmartOpsApi';
import { cn } from '@/lib/utils';
import type { LoadDetailSheetProps } from '@/types/components/all-loads';

const SECTION_CLASSES = 'border-b border-border px-5 py-5';
const SECTION_TITLE_CLASSES =
  'text-[11.5px] font-bold uppercase tracking-[0.06em] text-muted-foreground';

export function LoadDetailSheet({ row, onClose }: LoadDetailSheetProps) {
  const {
    data: panel,
    isFetching,
    isError,
    error,
  } = useGetAllLoadQuery(row?.id ?? '', { skip: !row });
  const detail = row && panel ? mapLoadPanel(row, panel) : null;

  return (
    <CommonSideDrawer
      open={row !== null}
      onClose={onClose}
      title={row?.loadNo ?? ''}
      badge={
        row ? (
          <Pip
            label={getStageMeta(row.stage).label}
            tone={getStageMeta(row.stage).tone}
            className="px-2.5 py-1.5 text-[11.5px]"
          />
        ) : null
      }
      subtitle={
        row
          ? `${detail?.shipperName ?? row.shipper} · ${row.from} → ${row.to}`
          : null
      }
      description={detail?.truckSummary}
    >
      {row && !detail ? (
        <p className="px-5 py-6 text-[13px] text-muted-foreground">
          {isError ? getApiErrorMessage(error) : isFetching ? 'Loading…' : null}
        </p>
      ) : null}
      {row && detail ? (
        <>
          <section className={cn(SECTION_CLASSES, 'border-t')}>
            <div className="grid grid-cols-2 gap-6">
              <LoadTimeline
                title={LOAD_DETAIL_COPY.movement}
                steps={detail.movement}
              />
              <LoadTimeline
                title={LOAD_DETAIL_COPY.money}
                steps={detail.money}
              />
            </div>
          </section>

          <section className={cn(SECTION_CLASSES, 'flex flex-col gap-3')}>
            {detail.financials.map((group, index) => (
              <dl
                key={index}
                className={cn(
                  'flex flex-col gap-2.5 text-[13px]',
                  index > 0 && 'border-t border-border pt-3'
                )}
              >
                {group.map((item) => (
                  <div
                    key={item.id}
                    className="flex justify-between gap-4 tabular-nums"
                  >
                    <dt className="text-muted-foreground">{item.label}</dt>
                    <dd
                      className={cn(
                        'text-right font-semibold',
                        item.tone === 'danger' && 'text-error'
                      )}
                    >
                      {item.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ))}
          </section>

          {detail.contacts.length ? (
            <section className={SECTION_CLASSES}>
              <h4 className={SECTION_TITLE_CLASSES}>
                {LOAD_DETAIL_COPY.contacts}
              </h4>
              <ul className="mt-3 flex flex-col gap-3">
                {detail.contacts.map((contact) => (
                  <li key={contact.id} className="flex items-center gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-muted text-[11.5px] font-bold text-foreground">
                      {contact.initials}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[13px] font-semibold">
                        {contact.name}
                      </div>
                      <div className="truncate text-[11.5px] text-muted-foreground">
                        {contact.role}
                      </div>
                    </div>
                    <span className="text-[13px] tabular-nums">
                      {contact.phone}
                    </span>
                    <a
                      href={`tel:${contact.phone.replace(/\s/g, '')}`}
                      aria-label={`${LOAD_DETAIL_COPY.call} ${contact.name}`}
                      className="flex size-8 items-center justify-center rounded-lg border border-border text-primary transition-colors hover:bg-muted"
                    >
                      <Phone className="size-3.5" />
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {detail.updates.length ? (
            <section className="px-5 py-5">
              <h4 className={SECTION_TITLE_CLASSES}>
                {LOAD_DETAIL_COPY.latest}
              </h4>
              <ul className="mt-3 flex flex-col gap-4">
                {detail.updates.map((update) => (
                  <li key={update.id} className="flex gap-3">
                    <span
                      aria-hidden="true"
                      className={cn(
                        'mt-1.5 size-2 shrink-0 rounded-full',
                        UPDATE_DOT_CLASSES[update.tone]
                      )}
                    />
                    <div>
                      <div className="text-[13px] font-medium">
                        {update.text}
                      </div>
                      <div className="mt-0.5 text-[11.5px] text-muted-foreground">
                        {update.meta}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      ) : null}
    </CommonSideDrawer>
  );
}
