import { AlertTriangle, Phone } from 'lucide-react';

import { Pip } from '@/components/admin/ui/Pip';
import {
  ALL_LOADS_PAGE as COPY,
  LOAD_ROUTE_LABELS,
  LOAD_ROUTE_TONES,
  MARGIN_BOX_CLASSES,
  MONEY_NOTE_CLASSES,
  PAYMENT_DOT_CLASSES,
  STAGE_PROGRESS_CLASSES,
} from '@/data/all-loads-content';
import { getMargin, getStageMeta } from '@/lib/all-loads-filters';
import { formatDateTimeParts } from '@/lib/date';
import { cn, formatInr } from '@/lib/utils';
import type {
  AllLoadsRowProps,
  LoadMoneyLine,
  LoadPaymentState,
} from '@/types/components/all-loads';

const CELL_CLASSES = 'px-4 py-4 align-middle';
const SUBTEXT_CLASSES = 'mt-0.5 text-[11.5px] text-muted-foreground';
const PILL_CLASSES = 'px-2.5 py-1.5 text-[11.5px]';

function PaymentDot({
  label,
  state,
}: {
  label: string;
  state: LoadPaymentState;
}) {
  return (
    <span className="flex items-center gap-1.5 text-[12.5px] font-medium">
      <span
        aria-hidden="true"
        className={cn('size-2 rounded-full', PAYMENT_DOT_CLASSES[state])}
      />
      {label}
    </span>
  );
}

function MoneyLine({ prefix, line }: { prefix: string; line: LoadMoneyLine }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <span className="text-[13px] font-semibold tabular-nums">
        <span className="mr-1 text-[11.5px] font-medium text-muted-foreground">
          {prefix}
        </span>
        {line.amount ? formatInr(line.amount) : '—'}
      </span>
      <span
        className={cn(
          'truncate text-right text-[11.5px] font-medium',
          MONEY_NOTE_CLASSES[line.noteTone]
        )}
      >
        {line.note}
      </span>
    </div>
  );
}

export function AllLoadsRow({ row, onSelect }: AllLoadsRowProps) {
  const stage = getStageMeta(row.stage);
  const margin = getMargin(row);
  const [createdDate, createdTime] = formatDateTimeParts(row.createdAt);

  return (
    <tr
      tabIndex={0}
      onClick={() => onSelect(row)}
      onKeyDown={(event) => {
        if (event.key === 'Enter') onSelect(row);
      }}
      className="cursor-pointer border-t border-border transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
    >
      <td className={CELL_CLASSES}>
        <div className="text-[13.5px] font-semibold text-primary">
          {row.loadNo}
        </div>
        <div className="mt-0.5 text-[12.5px] font-medium">
          {row.from} → {row.to}
        </div>
        <div className={SUBTEXT_CLASSES}>{row.shipper}</div>
      </td>

      <td className={cn(CELL_CLASSES, 'whitespace-nowrap')}>
        <div className="text-[13px] font-medium">{createdDate}</div>
        <div className={SUBTEXT_CLASSES}>{createdTime}</div>
      </td>

      <td className={CELL_CLASSES}>
        <Pip
          label={LOAD_ROUTE_LABELS[row.route]}
          tone={LOAD_ROUTE_TONES[row.route]}
          dot={false}
          highContrast
          className={PILL_CLASSES}
        />
        {row.carrier ? (
          <div className={cn(SUBTEXT_CLASSES, 'mt-1.5 truncate')}>
            {row.carrier}
          </div>
        ) : null}
      </td>

      <td className={CELL_CLASSES}>
        <Pip
          label={stage.label}
          tone={stage.tone}
          dot={false}
          highContrast
          className={PILL_CLASSES}
        />
        <div
          className="mt-2 h-1 w-full max-w-[180px] overflow-hidden rounded-full bg-muted"
          aria-hidden="true"
        >
          <div
            className={cn(
              'h-full rounded-full',
              STAGE_PROGRESS_CLASSES[stage.tone]
            )}
            style={{ width: `${stage.progress}%` }}
          />
        </div>
        {row.alert ? (
          <div className="mt-1.5 flex items-center gap-1 text-[11.5px] font-semibold text-error">
            <AlertTriangle aria-hidden="true" className="size-3.5" />
            {row.alert.label}
          </div>
        ) : row.stageNote ? (
          <div className={cn(SUBTEXT_CLASSES, 'mt-1.5')}>{row.stageNote}</div>
        ) : null}
      </td>

      <td className={CELL_CLASSES}>
        {row.truckNo ? (
          <span className="inline-block rounded-md bg-muted px-2 py-1 text-[12.5px] font-bold tracking-wide ring-1 ring-inset ring-border">
            {row.truckNo}
          </span>
        ) : (
          <span className="text-[12.5px] text-muted-foreground">
            {COPY.awaitingTruck}
          </span>
        )}
        {row.driverName ? (
          <a
            href={row.driverPhone ? `tel:${row.driverPhone}` : undefined}
            onClick={(event) => event.stopPropagation()}
            aria-label={COPY.callDriver(row.driverName)}
            className="mt-1.5 flex items-center gap-1.5 text-[12px] text-muted-foreground hover:text-foreground"
          >
            <Phone aria-hidden="true" className="size-3.5" />
            {row.driverName}
          </a>
        ) : (
          <div className={SUBTEXT_CLASSES}>{row.truckType}</div>
        )}
      </td>

      <td className={CELL_CLASSES}>
        {row.payment ? (
          <div className="flex flex-col gap-1">
            <PaymentDot label={COPY.advance} state={row.payment.advance} />
            {row.payment.balance ? (
              <PaymentDot label={COPY.balance} state={row.payment.balance} />
            ) : null}
          </div>
        ) : (
          <span className="text-[12.5px] text-muted-foreground">—</span>
        )}
      </td>

      <td className={CELL_CLASSES}>
        {row.money ? (
          <div className="flex flex-col gap-1">
            <MoneyLine prefix={COPY.shipperPrefix} line={row.money.shipper} />
            <MoneyLine prefix={COPY.carrierPrefix} line={row.money.carrier} />
            {margin ? (
              <div
                className={cn(
                  'mt-1 flex items-center justify-between rounded-md px-2.5 py-1 text-[12px] ring-1 ring-inset',
                  row.money.marginEstimated
                    ? MARGIN_BOX_CLASSES.estimated
                    : MARGIN_BOX_CLASSES.settled
                )}
              >
                <span className="font-medium">
                  {row.money.marginEstimated ? COPY.estMargin : COPY.margin}
                </span>
                <span className="font-bold tabular-nums">
                  {formatInr(margin.amount)} · {margin.percent}%
                </span>
              </div>
            ) : null}
          </div>
        ) : (
          <span className="text-[12.5px] text-muted-foreground">
            {COPY.noFreight}
          </span>
        )}
      </td>
    </tr>
  );
}
