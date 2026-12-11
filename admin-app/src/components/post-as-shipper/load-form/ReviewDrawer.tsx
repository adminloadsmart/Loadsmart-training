import { CommonButton } from '@/components/admin/ui/CommonButton';
import { CommonSideDrawer } from '@/components/admin/ui/CommonSideDrawer';
import { POST_LOAD_COPY } from '@/data/post-load-form-content';
import {
  advancePercentage,
  formatDateTime,
  reviewChecks,
  truckSummary,
  weightValue,
} from '@/lib/post-load-form';
import { formatInr } from '@/lib/utils';
import type { ReviewDrawerProps } from '@/types/components/post-load-form';

export function ReviewDrawer({
  open,
  form,
  shipper,
  submitting,
  onEdit,
  onPost,
}: ReviewDrawerProps) {
  const weight = weightValue(form);
  const advance = advancePercentage(form);
  const labels = POST_LOAD_COPY.reviewRows;
  const price =
    form.priceMode === 'set_target'
      ? formatInr(
          form.priceBasis === 'per_trip'
            ? Number(form.rate)
            : Number(form.rate) * (weight ?? 0)
        )
      : null;
  const rows: Array<[string, string]> = [
    [labels.route, `${form.pickup?.label ?? '—'} → ${form.drop?.label ?? '—'}`],
    [labels.pickup, formatDateTime(form.pickupAt)],
    [
      labels.goods,
      [form.commodity, weight !== null ? `${weight} T` : null]
        .filter(Boolean)
        .join(' · '),
    ],
    [labels.truck, `${truckSummary(form) ?? '—'} × ${form.truckCount}`],
    [
      labels.payment,
      `${advance ? `${advance}% advance` : 'No advance'} · balance by ${form.balancePaidBy}`,
    ],
  ];

  return (
    <CommonSideDrawer
      open={open}
      onClose={onEdit}
      title={`${POST_LOAD_COPY.reviewTitle} ${shipper.name}?`}
      description={POST_LOAD_COPY.reviewNote}
      footer={
        <>
          <CommonButton
            type="button"
            variant="outline"
            size="default"
            onClick={onEdit}
            disabled={submitting}
            label={POST_LOAD_COPY.editButton}
          />
          <CommonButton
            type="button"
            size="default"
            onClick={onPost}
            disabled={submitting}
            label={
              submitting
                ? POST_LOAD_COPY.postingButton
                : POST_LOAD_COPY.postButton
            }
          />
        </>
      }
    >
      <dl className="border-t border-border px-5 text-[13px]">
        {rows.slice(0, 4).map(([label, value]) => (
          <ReviewRow key={label} label={label} value={value} />
        ))}
        <ReviewRow
          label={labels.price}
          value={price ?? 'Ask for quotes'}
          strong
        />
        <ReviewRow label={rows[4][0]} value={rows[4][1]} />
      </dl>

      <ul className="mx-5 mt-6 flex flex-col gap-3 rounded-xl border border-success/30 bg-success/10 p-4 text-[13px] text-success">
        {reviewChecks(form).map((check) => (
          <li key={check.id} className="flex gap-2">
            <span aria-hidden="true">•</span>
            {check.text}
          </li>
        ))}
      </ul>
    </CommonSideDrawer>
  );
}

function ReviewRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4 border-b border-border py-4 last:border-b-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd
        className={
          strong
            ? 'text-right font-poppins text-[16px] font-bold'
            : 'text-right font-medium'
        }
      >
        {value}
      </dd>
    </div>
  );
}
