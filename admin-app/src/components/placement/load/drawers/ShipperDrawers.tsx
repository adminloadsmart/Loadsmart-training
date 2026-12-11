'use client';

import * as React from 'react';
import { Send } from 'lucide-react';
import { toast } from 'sonner';

import { useLoadPage } from '@/components/placement/load/LoadPageContext';
import {
  Field,
  KvList,
  Margin,
  PlButton,
  PlDrawer,
  SubHead,
  TextInput,
  WhatsAppPreview,
} from '@/components/placement/ui/pl';
import { getApiErrorMessage } from '@/lib/api/getApiErrorMessage';
import { istDateTime, rupees } from '@/lib/placement/clocks';
import { marginPercent, marginTone } from '@/lib/placement/pricing';
import {
  useAskBrokerMutation,
  useGetShipperBidQuery,
} from '@/store/api/placementApi';
import type { ShipperBidVersion } from '@/types/placement-v2';

/**
 * "Ask the broker" on the shipper's Negotiate price. Placement doesn't accept the shipper's price
 * for him: it offers the broker behind Loadsmart's bid a lower rate first — by default the
 * shipper's price less the central margin, rounded down to ₹100 — on WhatsApp (PLC-05, Accept /
 * Decline). The broker never sees the shipper's price. Once he agrees, Placement sends the
 * revised bid at the shipper's price and the shipper accepts it in his app.
 */
export function AskBrokerDrawer({ bid }: { bid: ShipperBidVersion }) {
  const { header, close } = useLoadPage();
  const { data } = useGetShipperBidQuery(header.sourcingId);
  const asked = bid.priceAsked;
  const [rate, setRate] = React.useState(() =>
    String(asked?.brokerAskDefault ?? '')
  );
  const [error, setError] = React.useState<string | null>(null);
  const [askBroker, { isLoading }] = useAskBrokerMutation();

  if (!asked || !data) return null;
  const settings = data.settings;
  const currentRate = bid.brokerRateNow ?? bid.brokerRate ?? 0;
  const value = Number(rate);
  const valid = value > 0;
  const brokerName =
    (header.pricing.stage === 'with_shipper'
      ? header.pricing.brokerName
      : null) ?? 'The broker';

  const submit = async () => {
    if (!valid) {
      setError('Enter the rate to offer the broker');
      return;
    }
    if (value >= currentRate) {
      setError(`Offer less than his bid of ${rupees(currentRate)}`);
      return;
    }
    try {
      await askBroker({ sourcingId: header.sourcingId, rate: value }).unwrap();
      toast.success(
        `${rupees(value)} sent to ${brokerName}. Record his answer if he replies on a call`
      );
      close();
    } catch (submitError) {
      toast.error(getApiErrorMessage(submitError));
    }
  };

  return (
    <PlDrawer
      open
      onClose={close}
      title="Ask the broker"
      sub={`${header.loadCode} · the shipper asked ${rupees(asked.price)}`}
      footer={
        <>
          <PlButton kind="ghost" onClick={close}>
            Cancel
          </PlButton>
          <PlButton
            kind="pri"
            isLoading={isLoading}
            onClick={() => void submit()}
          >
            <Send />
            Send to broker
          </PlButton>
        </>
      }
    >
      <KvList
        items={[
          { label: 'Broker', value: brokerName },
          { label: 'His bid now', value: rupees(currentRate) },
          {
            label: 'Shipper asked',
            value: `${rupees(asked.price)} (our bid ${rupees(bid.price)})`,
          },
        ]}
      />
      <div className="mt-4">
        <Field
          label="Rate to offer the broker (₹)"
          required
          htmlFor="ab-rate"
          error={error}
          hint={`Default: the shipper's price less ${settings.centralMarginPercent}%, rounded down to ₹100. The broker never sees the shipper's price.`}
        >
          <TextInput
            id="ab-rate"
            inputMode="numeric"
            value={rate}
            onChange={(event) => {
              setRate(event.target.value.replace(/[^\d]/g, ''));
              setError(null);
            }}
          />
        </Field>
      </div>
      {valid ? (
        <div className="mt-1 text-[13px] text-[#5C6779]">
          If he agrees, the margin at {rupees(asked.price)} is{' '}
          <Margin
            percent={marginPercent(asked.price, value)}
            tone={marginTone(asked.price, value, settings)}
          />{' '}
          (now{' '}
          <Margin
            percent={asked.margin?.marginPercent}
            tone={asked.margin?.tone}
          />
          ).
        </div>
      ) : null}

      <SubHead>What the broker sees</SubHead>
      <WhatsAppPreview
        template="PLC-05"
        text={`🤝 *Can you do this rate?*\n\n📍 ${header.lane.from ?? '—'} → ${
          header.lane.to ?? '—'
        }\n🗓️ Reporting: ${istDateTime(header.clocks.reportingAt)}\n💰 Your bid: ₹${Math.round(
          currentRate
        ).toLocaleString(
          'en-IN'
        )}\n✅ Our offer: *${valid ? rupees(value) : '—'}*\n\nThe load is yours at this rate. Tap Accept to take it, or Decline to keep your bid.`}
        buttons={['Accept', 'Decline']}
        note="Accept moves his bid to this rate. If he answers on a call instead, record it on the Shipper bid tab."
      />
    </PlDrawer>
  );
}
