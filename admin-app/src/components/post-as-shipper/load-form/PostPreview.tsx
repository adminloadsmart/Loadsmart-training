'use client';

import { Truck } from 'lucide-react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  MODE_LABELS,
  MODE_TARGETS,
  POST_LOAD_COPY,
  TRUCK_BODY_LABELS,
} from '@/data/post-load-form-content';
import {
  advancePercentage,
  buildMessagePreview,
  formatDateTime,
  freightTotal,
  stageProgress,
  truckSummary,
  weightValue,
} from '@/lib/post-load-form';
import { cn, formatInr } from '@/lib/utils';
import type { PostPreviewProps } from '@/types/components/post-load-form';
import * as React from 'react';

type PreviewField = { label: string; value: string | null };

const initials = (name: string) =>
  name
    .split(' ')
    .map((word) => word[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

export function PostPreview({ form, missing }: PostPreviewProps) {
  const [messageOpen, setMessageOpen] = React.useState(false);
  const { done, total: stageTotal } = stageProgress(missing);
  const weight = weightValue(form);
  const total = freightTotal(form);
  const advance = advancePercentage(form);
  const rate = Number(form.rate);
  const truckLabel = truckSummary(form);
  const body = form.trucks[0]?.body;
  const target = MODE_TARGETS[form.mode];

  const freight =
    form.mode === 'own_fleet'
      ? 'Own truck'
      : total !== null
        ? formatInr(total)
        : form.mode === 'indent'
          ? 'Contract rate'
          : form.priceMode === 'ask_for_quotes'
            ? 'Asking for quotes'
            : rate > 0
              ? `${formatInr(rate)}/T`
              : POST_LOAD_COPY.notSet;

  const freightMeta =
    form.mode === 'own_fleet'
      ? 'No freight payment on your own truck'
      : advance === null
        ? 'Advance not set'
        : advance === 0
          ? 'No advance before loading'
          : total !== null
            ? `${advance}% advance, ${formatInr((total * advance) / 100)} before loading`
            : `${advance}% advance before loading`;

  const fields: PreviewField[] = [
    {
      label: POST_LOAD_COPY.previewPickup,
      value: form.pickupAt ? formatDateTime(form.pickupAt) : null,
    },
    {
      label: POST_LOAD_COPY.previewDeliverBy,
      value: form.deliverByAt ? formatDateTime(form.deliverByAt) : null,
    },
    { label: POST_LOAD_COPY.previewTruck, value: truckLabel },
    {
      label: POST_LOAD_COPY.previewBodyTrucks,
      value: `${body ? TRUCK_BODY_LABELS[body] : 'Body not set'}, ${form.truckCount} truck${form.truckCount === 1 ? '' : 's'}`,
    },
    {
      label: POST_LOAD_COPY.previewCargo,
      value: form.commodity.trim() || null,
    },
    {
      label: POST_LOAD_COPY.previewWeight,
      value: weight !== null ? `${weight} T` : null,
    },
  ];

  return (
    <section
      aria-label={POST_LOAD_COPY.previewTitle}
      className="relative rounded-[14px] bg-[#0B1A33] px-4 pb-[21px] pt-[22px] sm:px-[22px]"
    >
      <div className="flex h-5 items-center justify-between gap-3">
        <p className="truncate text-[11px] font-bold uppercase leading-[13px] text-[#AAB6CC]">
          {form.title.trim() || POST_LOAD_COPY.previewTitle}
        </p>
        <span className="flex h-5 items-center rounded-[6px] bg-[#1E2E4F] px-2 text-[11px] font-bold leading-[13px] text-[#DCE4F5]">
          {MODE_LABELS[form.mode]}
        </span>
      </div>

      <div className="mt-[18px] grid grid-cols-[minmax(0,1fr)_48px_minmax(0,1fr)] gap-x-[10px] sm:grid-cols-[minmax(0,1fr)_60px_minmax(0,1fr)] lg:grid-cols-[130px_60px_130px]">
        <div className="min-w-0">
          <p className="truncate font-poppins text-[18px] font-semibold leading-[24px] text-white sm:text-[22px] sm:leading-[28px]">
            {form.pickup?.city ?? POST_LOAD_COPY.previewPickup}
          </p>
          <p className="mt-[2px] line-clamp-2 text-[11.5px] leading-[16px] text-[#AAB6CC]">
            {form.pickup?.label ?? 'Add pickup'}
          </p>
        </div>
        <div className="flex flex-col items-center pt-4" aria-hidden="true">
          <Truck className="size-[22px] text-[#7FA2FF]" strokeWidth={1.65} />
          <span className="mt-1 w-full border-t-2 border-[#3A4E78]" />
        </div>
        <div className="min-w-0 text-right">
          <p className="truncate font-poppins text-[18px] font-semibold leading-[24px] text-white sm:text-[22px] sm:leading-[28px]">
            {form.drop?.city ?? 'Drop'}
          </p>
          <p className="mt-[2px] line-clamp-2 text-[11.5px] leading-[16px] text-[#AAB6CC]">
            {form.drop?.label ?? 'Add drop'}
          </p>
        </div>
      </div>

      <dl className="mt-[19px] grid grid-cols-2 gap-x-3 gap-y-3 lg:grid-cols-[178px_minmax(0,1fr)] lg:gap-x-0">
        {fields.map((field) => (
          <div key={field.label} className="min-w-0">
            <dt className="text-[11px] leading-[13px] text-[#8391AA]">
              {field.label}
            </dt>
            <dd
              className={cn(
                'mt-[5px] truncate text-[13px] leading-[16px]',
                field.value
                  ? 'font-bold text-white'
                  : 'font-normal text-[#7D8BA6]'
              )}
            >
              {field.value ?? POST_LOAD_COPY.notSet}
            </dd>
          </div>
        ))}
      </dl>

      <div
        className="relative -mx-4 mt-[6px] h-5 sm:-mx-[22px]"
        aria-hidden="true"
      >
        <span className="absolute inset-x-0 top-[9px] border-t-2 border-[#2A3B5C]" />
        <span className="absolute -left-[10px] top-0 size-5 rounded-full bg-[#F4F6FB]" />
        <span className="absolute -right-[10px] top-0 size-5 rounded-full bg-[#F4F6FB]" />
      </div>

      <div className="mt-3">
        <p className="text-[11px] leading-[13px] text-[#8391AA]">
          {form.mode === 'indent'
            ? 'Contract freight'
            : form.mode === 'own_fleet'
              ? 'Freight'
              : POST_LOAD_COPY.targetFreight}
        </p>
        <p className="mt-1 truncate font-poppins text-[26px] font-semibold leading-[34px] text-white sm:text-[32px] sm:leading-[41px]">
          {freight}
        </p>
        <p className="text-[12px] leading-[15px] text-[#AAB6CC]">
          {freightMeta}
        </p>
      </div>

      <div className="mt-[22px]">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] leading-[13px] text-[#8391AA]">
            {form.mode === 'own_fleet' ? 'Assigned to' : POST_LOAD_COPY.goesTo}
          </p>
          {form.mode !== 'own_fleet' ? (
            <button
              type="button"
              onClick={() => setMessageOpen(true)}
              className="text-[12px] font-bold leading-[15px] text-[#9DB8FF] hover:underline"
            >
              {POST_LOAD_COPY.seeMessage}
            </button>
          ) : null}
        </div>
        <div className="mt-[7px] flex flex-wrap gap-[6px]">
          <span className="flex h-[30px] max-w-full items-center gap-[6px] rounded-full bg-[#132544] py-1 pl-1 pr-[10px] text-[12px] leading-[15px] text-[#DCE4F5]">
            <span
              className={cn(
                'flex size-[22px] shrink-0 items-center justify-center rounded-full font-poppins text-[10px] font-semibold text-white',
                form.mode === 'market_fleet' ? 'bg-[#2B5CE6]' : 'bg-[#7C3AED]'
              )}
            >
              {initials(target.name) || '-'}
            </span>
            <span className="truncate">{target.name}</span>
          </span>
        </div>
      </div>

      <div
        className="mt-[18px] h-[6px] overflow-hidden rounded-full bg-[#1E2E4F]"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={stageTotal}
        aria-valuenow={done}
        aria-label={POST_LOAD_COPY.progressDone}
      >
        <div
          className="h-full rounded-full bg-[#22C3A6] transition-[width]"
          style={{ width: `${(done / stageTotal) * 100}%` }}
        />
      </div>
      <p className="mt-[10px] text-[11.5px] leading-[14px] text-[#AAB6CC]">
        {done} of {stageTotal} {POST_LOAD_COPY.progressDone}
      </p>

      <Dialog open={messageOpen} onOpenChange={setMessageOpen}>
        <DialogContent className="max-w-[480px]">
          <DialogHeader>
            <DialogTitle>{POST_LOAD_COPY.messageTitle}</DialogTitle>
            <DialogDescription>{POST_LOAD_COPY.messageNote}</DialogDescription>
          </DialogHeader>
          <pre className="whitespace-pre-wrap rounded-xl bg-muted/50 p-4 font-sans text-[12.5px] leading-relaxed text-foreground">
            {buildMessagePreview(form)}
          </pre>
        </DialogContent>
      </Dialog>
    </section>
  );
}
