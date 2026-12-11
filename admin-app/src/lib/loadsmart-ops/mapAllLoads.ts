import { formatInr } from '@/lib/utils';
import { initialsOf } from '@/lib/loadsmart-ops/format';
import type {
  AllLoadsRow,
  LoadContact,
  LoadDetail,
  LoadPaymentState,
  LoadStageNumber,
  TimelineStep,
} from '@/types/components/all-loads';
import type { AllLoadsItem, LoadPanelResponse } from '@/types/loadsmart-ops';

/** Backend load statuses in stage order (loads.types.ts LOAD_STATUSES). */
const STATUS_ORDER = [
  'created',
  'bids_received',
  'truck_assigned',
  'in_transit_loading',
  'reached_loading',
  'loaded',
  'in_transit_unloading',
  'reached_unloading',
  'delivered_ok',
  'delivered_with_issues',
  'invoice_generated',
  'payment',
  'closed',
] as const;

/** Stage 1–13 for a status; null for `cancelled`, which sits outside the 13. */
export const stageOfStatus = (status: string): LoadStageNumber | null => {
  const index = STATUS_ORDER.indexOf(status as (typeof STATUS_ORDER)[number]);
  return index === -1 ? null : ((index + 1) as LoadStageNumber);
};

const paymentState = (status: string | undefined): LoadPaymentState =>
  status === 'paid' ? 'paid' : status === 'not_raised' ? 'pending' : 'due';

export function mapAllLoadsItem(item: AllLoadsItem): AllLoadsRow | null {
  const stage = stageOfStatus(item.movement.status);
  if (stage === null) return null;
  const { money } = item;
  const hasFreight = money.shipperFreight !== undefined;

  return {
    id: item.loadId,
    loadNo: item.code,
    shipper: item.shipper.name ?? '—',
    // Not in the list response.
    customer: '',
    from: item.route.fromCity ?? '—',
    to: item.route.toCity ?? '—',
    distanceKm: 0,
    createdAt: item.loadingAt ?? item.movement.since ?? '',
    // The list does not carry the route; this endpoint only returns Loadsmart loads.
    route: 'loadsmart',
    carrier: item.truck.carrier ?? undefined,
    stage,
    truckNo: item.truck.vehicleNumber ?? undefined,
    truckType: '',
    driverName: item.truck.driverName ?? undefined,
    payment:
      item.carrierAdvance === undefined
        ? null
        : { advance: paymentState(item.carrierAdvance) },
    money: hasFreight
      ? {
          shipper: {
            amount: money.shipperFreight ?? 0,
            note: '',
            noteTone: 'muted',
          },
          carrier: {
            amount: money.carrierFreight ?? 0,
            note: '',
            noteTone: 'muted',
          },
          marginEstimated: money.carrierFreight == null,
        }
      : null,
  };
}

export const mapAllLoads = (items: AllLoadsItem[]): AllLoadsRow[] =>
  items.flatMap((item) => mapAllLoadsItem(item) ?? []);

const label = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, ' ');

const formatWhen = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : undefined;

export function mapLoadPanel(
  row: AllLoadsRow,
  panel: LoadPanelResponse
): LoadDetail {
  const { people, money, milestones } = panel;

  const movement: TimelineStep[] = milestones.map((milestone) => ({
    id: `${milestone.stage}-${milestone.enteredAt}`,
    label: label(milestone.stage),
    detail: formatWhen(milestone.enteredAt),
    state: milestone.exitedAt ? 'done' : 'current',
  }));

  const moneySteps: TimelineStep[] = [];
  if (money.shipperAdvance !== undefined) {
    moneySteps.push({
      id: 'shipper-advance',
      label: `Shipper advance: ${label(money.shipperAdvance)}`,
      state: money.shipperAdvance === 'paid' ? 'done' : 'upcoming',
    });
  }
  if (money.carrierAdvance !== undefined) {
    moneySteps.push({
      id: 'carrier-advance',
      label: `Carrier advance: ${label(money.carrierAdvance)}`,
      state: money.carrierAdvance === 'paid' ? 'done' : 'upcoming',
    });
  }
  if (money.carrierBalance !== undefined) {
    moneySteps.push({
      id: 'carrier-balance',
      label: `Carrier balance: ${label(money.carrierBalance)}`,
      state: money.carrierBalance === 'paid' ? 'done' : 'upcoming',
    });
  }
  if (money.invoice) {
    moneySteps.push({
      id: 'invoice',
      label: `Invoice ${money.invoice.number}: ${label(money.invoice.status)}`,
      state: money.invoice.status === 'paid' ? 'done' : 'current',
    });
  }

  const financials: LoadDetail['financials'] = [];
  const freight = [
    money.shipperFreight != null && {
      id: 'shipper',
      label: 'Shipper freight',
      value: formatInr(money.shipperFreight),
    },
    money.carrierFreight != null && {
      id: 'carrier',
      label: 'Carrier freight',
      value: formatInr(money.carrierFreight),
    },
  ].filter((item) => item !== false);
  if (freight.length) financials.push(freight);
  if (money.margin != null) {
    financials.push([
      {
        id: 'margin',
        label: 'Margin',
        value:
          money.marginPercent == null
            ? formatInr(money.margin)
            : `${formatInr(money.margin)} (${money.marginPercent}%)`,
        tone: money.margin < 0 ? 'danger' : undefined,
      },
    ]);
  }

  const contact = (
    id: string,
    role: string,
    who: { name: string | null; phone: string | null } | null
  ): LoadContact[] =>
    who?.name && who.phone
      ? [
          {
            id,
            role,
            name: who.name,
            phone: who.phone,
            initials: initialsOf(who.name),
          },
        ]
      : [];

  return {
    shipperName: people.shipper.name ?? row.shipper,
    truckSummary: [people.truck.vehicleNumber, people.driver.name]
      .filter(Boolean)
      .join(' · '),
    movement,
    money: moneySteps,
    financials,
    contacts: [
      ...contact('driver', 'Driver', people.driver),
      ...contact('carrier', 'Transporter', people.carrier),
      ...contact('shipper-sales', 'Shipper sales', people.shipperSales),
      ...contact('placement', 'Placement owner', people.placement),
      ...contact('tracking', 'Tracking owner', people.tracking),
    ],
    updates: panel.latestEvents.slice(0, 8).map((event) => ({
      id: event.id,
      text: [label(event.action), event.toValue && `→ ${label(event.toValue)}`]
        .filter(Boolean)
        .join(' '),
      meta: [event.actorName, formatWhen(event.createdAt)]
        .filter(Boolean)
        .join(' · '),
      tone: 'primary' as const,
    })),
  };
}
