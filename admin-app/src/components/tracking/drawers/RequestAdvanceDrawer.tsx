'use client';

import * as React from 'react';
import { Clock } from 'lucide-react';
import { toast } from 'sonner';

import {
  TrackingCancelButton,
  TrackingDrawer,
  TrackingField,
  TrackingPrimaryButton,
} from '@/components/tracking/ui/TrackingDrawer';
import {
  ALERT,
  CHECK_CARD_CLASSES,
  INPUT_CLASSES,
  LAYOUT,
  STATEMENT,
  SUB_HEADING_CLASSES,
  SUMMARY_BOX_CLASSES,
  TEXT,
} from '@/data/console-ui';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { cn, formatInr } from '@/lib/utils';
import {
  useGetPartnerAdvancePreviewQuery,
  useRaiseCarrierAdvanceMutation,
} from '@/store/api/loadsmartOpsApi';
import type { TrackingDrawerProps } from '@/types/components/tracking';
import type { PartnerAdvancePreview } from '@/types/loadsmart-ops';

const round2 = (value: number) => Math.round(value * 100) / 100;
const percentOf = (amount: number, freight: number) =>
  freight > 0 ? Math.round((amount / freight) * 1000) / 10 : 0;

const APPROVED_VIA = {
  preapproved: 'Pre-approved',
  on_behalf: "Approved on the shipper's behalf",
  shipper: 'Approved by the shipper',
} as const;

/** "Raise advance request", as in "Tracking · Loadsmart Admin". Every figure comes from the
 *  server's preview, so what is shown is what Super Admin gets. */
export function RequestAdvanceDrawer(props: TrackingDrawerProps) {
  const { detail, open, onClose } = props;
  const preview = useGetPartnerAdvancePreviewQuery(detail.load.id, {
    skip: !open,
    refetchOnMountOrArgChange: true,
  });
  const data = preview.currentData;

  if (data && data.carrierFreight !== null && !preview.isFetching) {
    return <AdvanceForm {...props} preview={data} />;
  }
  return (
    <TrackingDrawer
      open={open}
      onClose={onClose}
      title="Raise advance request"
      subtitle={`${detail.elrNumber ?? detail.load.loadNo} · goes to Super Admin`}
      footer={<TrackingCancelButton onClick={onClose} />}
    >
      <p className={TEXT.sub}>
        {preview.isError
          ? getApiErrorMessage(preview.error)
          : data && !preview.isFetching
            ? 'This load has no agreed carrier freight yet.'
            : 'Working out the advance…'}
      </p>
    </TrackingDrawer>
  );
}

function AdvanceForm({
  detail,
  open,
  onClose,
  preview,
}: TrackingDrawerProps & { preview: PartnerAdvancePreview }) {
  const { load } = detail;
  const freight = preview.carrierFreight ?? 0;
  // A request still waiting keeps its advance; only charges can be added to it.
  const raised =
    detail.advance && detail.advance.status !== 'rejected'
      ? detail.advance
      : null;
  const waiting = raised?.status === 'raised';
  const startAmount = raised?.lines[0]?.amount ?? preview.defaultAmount ?? 0;

  const [percent, setPercent] = React.useState(
    String(percentOf(startAmount, freight))
  );
  const [amount, setAmount] = React.useState(String(startAmount));
  const [note, setNote] = React.useState('');
  const [ticked, setTicked] = React.useState(() =>
    preview.charges.map((charge) => charge.id)
  );
  const [error, setError] = React.useState('');
  const [raiseAdvance, { isLoading }] = useRaiseCarrierAdvanceMutation();

  const value = Number(amount) || 0;
  const chargesTotal = preview.charges
    .filter((charge) => ticked.includes(charge.id))
    .reduce((sum, charge) => sum + charge.amount, 0);
  const gross = round2(value + chargesTotal);
  const tds = round2((gross * preview.tdsPercent) / 100);
  const net = round2(gross - tds);
  const max = preview.maxAmount ?? 0;
  const blocked = Boolean(raised) && !(waiting && ticked.length > 0);

  const submit = async () => {
    const problem =
      value <= 0
        ? 'Enter the advance amount.'
        : value > max + 0.005
          ? `The advance can't be more than ${preview.maxPercent}% (${formatInr(max)}).`
          : '';
    setError(problem);
    if (problem || blocked) return;
    try {
      await raiseAdvance({
        loadId: load.id,
        chargeIds: ticked,
        amount: value === preview.defaultAmount ? undefined : value,
        note: note.trim() || undefined,
      }).unwrap();
      toast.success('Advance request sent to Super Admin');
      onClose();
    } catch (raiseError) {
      toast.error('Could not raise the advance', {
        description: getApiErrorMessage(raiseError),
      });
    }
  };

  return (
    <TrackingDrawer
      open={open}
      onClose={onClose}
      title="Raise advance request"
      subtitle={`${detail.elrNumber ?? load.loadNo} · goes to Super Admin`}
      footer={
        <>
          <TrackingCancelButton onClick={onClose} />
          <TrackingPrimaryButton
            disabled={blocked || isLoading}
            onClick={submit}
          >
            {raised && !waiting
              ? 'Advance already requested'
              : raised
                ? 'Add charges to the request'
                : 'Send to Super Admin'}
          </TrackingPrimaryButton>
        </>
      }
    >
      <div className={cn(SUMMARY_BOX_CLASSES, 'mb-4')}>
        <div className={STATEMENT.base}>
          <div className={STATEMENT.row}>
            <div className={LAYOUT.fill}>Agreed carrier freight</div>
            <div className={STATEMENT.amount}>{formatInr(freight)}</div>
          </div>
          <div className={STATEMENT.row}>
            <div className={LAYOUT.fill}>Carrier</div>
            <div className={cn(STATEMENT.amount, 'font-medium')}>
              {load.broker}
            </div>
          </div>
        </div>
      </div>

      <div className={LAYOUT.twoColumns}>
        <TrackingField
          id="apct"
          label="Advance %"
          required
          hint={`Up to ${preview.maxPercent}%.`}
        >
          <input
            id="apct"
            type="number"
            className={INPUT_CLASSES}
            min={1}
            max={preview.maxPercent}
            step={1}
            value={percent}
            disabled={Boolean(raised)}
            onChange={(event) => {
              setPercent(event.target.value);
              setAmount(
                String(
                  Math.round(
                    (freight * (Number(event.target.value) || 0)) / 100
                  )
                )
              );
            }}
          />
        </TrackingField>
        <TrackingField
          id="aamt"
          label="Advance amount (₹)"
          required
          error={error || undefined}
        >
          <input
            id="aamt"
            type="number"
            className={INPUT_CLASSES}
            aria-invalid={Boolean(error)}
            min={1}
            step={1}
            value={amount}
            disabled={Boolean(raised)}
            onChange={(event) => {
              setAmount(event.target.value);
              setPercent(
                String(percentOf(Number(event.target.value) || 0, freight))
              );
            }}
          />
        </TrackingField>
      </div>

      {preview.charges.length > 0 ? (
        <>
          <div className={SUB_HEADING_CLASSES}>
            Charges to pay with the advance
          </div>
          {preview.charges.map((charge) => (
            <label key={charge.id} className={CHECK_CARD_CLASSES}>
              <input
                type="checkbox"
                checked={ticked.includes(charge.id)}
                onChange={(event) =>
                  setTicked((current) =>
                    event.target.checked
                      ? [...current, charge.id]
                      : current.filter((id) => id !== charge.id)
                  )
                }
              />
              <span>
                <b>
                  {charge.label} · {formatInr(charge.amount)}
                </b>
                <span className={cn(TEXT.sub, 'block')}>
                  {APPROVED_VIA[charge.approvedVia ?? 'shipper']}
                </span>
              </span>
            </label>
          ))}
        </>
      ) : null}

      {preview.waitingCharges.length > 0 ? (
        <div className={cn(ALERT.base, ALERT.amber, 'mt-3')}>
          <Clock />
          <div>
            {preview.waitingCharges.join(', ')} still waiting for the shipper,
            so {preview.waitingCharges.length === 1 ? 'it' : 'they'} can&apos;t
            go in this request.
          </div>
        </div>
      ) : null}

      <div className={cn(SUMMARY_BOX_CLASSES, 'mt-4')}>
        <div className={STATEMENT.base}>
          <div className={STATEMENT.row}>
            <div className={LAYOUT.fill}>Advance</div>
            <div className={STATEMENT.amount}>{formatInr(value)}</div>
          </div>
          {chargesTotal > 0 ? (
            <div className={STATEMENT.row}>
              <div className={LAYOUT.fill}>Charges with the advance</div>
              <div className={STATEMENT.amount}>
                + {formatInr(chargesTotal)}
              </div>
            </div>
          ) : null}
          <div className={STATEMENT.row}>
            <div className={LAYOUT.fill}>
              TDS {preview.tdsPercent}%
              <div className={cn(TEXT.sub, STATEMENT.note)}>
                {preview.tdsReason}
              </div>
            </div>
            <div className={cn(STATEMENT.amount, STATEMENT.negative)}>
              − {formatInr(tds)}
            </div>
          </div>
          <div className={cn(STATEMENT.row, STATEMENT.total, STATEMENT.big)}>
            <div className={LAYOUT.fill}>Net transfer</div>
            <div className={STATEMENT.amount}>{formatInr(net)}</div>
          </div>
        </div>
      </div>

      <TrackingField id="anote" label="Remarks for Super Admin">
        <textarea
          id="anote"
          className={INPUT_CLASSES}
          placeholder="Optional"
          maxLength={1000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
        />
      </TrackingField>
    </TrackingDrawer>
  );
}
