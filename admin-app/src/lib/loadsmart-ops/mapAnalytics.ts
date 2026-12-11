import {
  formatChange,
  formatHours,
  formatPercent,
  formatRupeesShort,
} from '@/lib/loadsmart-ops/format';
import type {
  AnalyticsData,
  ReceivableBucket,
} from '@/types/components/analytics';
import type {
  AnalyticsAgeingBucket,
  AnalyticsResponse,
} from '@/types/loadsmart-ops';

export const EMPTY_ANALYTICS: AnalyticsData = {
  kpis: [],
  dailyLoads: [],
  funnel: [],
  stageMedians: [],
  laneMargins: [],
  marginFootnote: '',
  receivables: { total: '₹0', asOf: '', buckets: [], stats: [] },
  topShippers: [],
};

const FUNNEL_STAGES: { key: string; label: string }[] = [
  { key: 'posted', label: 'Posted' },
  { key: 'priceSent', label: 'Price sent' },
  { key: 'won', label: 'Won' },
  { key: 'memoAccepted', label: 'Memo confirmed' },
  { key: 'loaded', label: 'Loaded' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'invoiced', label: 'Invoiced' },
  { key: 'closed', label: 'Closed' },
];

/** Step medians the API returns; the team is who owns the step. */
const STEP_ROWS: { key: string; stage: string; team: string }[] = [
  {
    key: 'postedToPriceHeld',
    stage: 'Posted to rate and truck confirmed',
    team: 'Placement',
  },
  {
    key: 'priceHeldToMemoAccepted',
    stage: 'Rate confirmed to memo confirmed',
    team: 'Placement',
  },
  {
    key: 'papersToApproved',
    stage: 'Driver document to approved',
    team: 'Tracking',
  },
  { key: 'podImageToInvoice', stage: 'ePOD to invoice', team: 'Receivables' },
  {
    key: 'loadingToAdvancePaid',
    stage: 'Loading to carrier advance paid',
    team: 'Payables',
  },
  {
    key: 'deliveryToOriginalPodFiled',
    stage: 'Delivery to original POD filed',
    team: 'Payables',
  },
];

const AGEING_ROWS: {
  key: AnalyticsAgeingBucket;
  label: string;
  colorClassName: string;
}[] = [
  { key: 'not_due', label: 'Not due', colorClassName: 'bg-primary' },
  { key: 'd1_15', label: '1–15 d', colorClassName: 'bg-info' },
  { key: 'd16_30', label: '16–30 d', colorClassName: 'bg-warning' },
  { key: 'd31_45', label: '31–45 d', colorClassName: 'bg-orange-500' },
  { key: 'over_45', label: '45+ d', colorClassName: 'bg-error' },
];

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

export function mapAnalytics(response: AnalyticsResponse): AnalyticsData {
  const { tiles, moneyPosition } = response;
  const paidToCarriers = sum(Object.values(moneyPosition.paidToCarriers));
  const receivablesTotal = sum(Object.values(moneyPosition.receivablesByAge));

  return {
    kpis: [
      {
        id: 'posted',
        label: 'Loads posted',
        value: String(tiles.posted.value),
        detail: formatChange(tiles.posted.changePercent, tiles.posted.previous),
      },
      {
        id: 'placed',
        label: 'Placed',
        value: String(tiles.placed.value),
        detail:
          tiles.placed.percentOfPosted === null
            ? ''
            : `${tiles.placed.percentOfPosted}% of posted`,
      },
      {
        id: 'billed',
        label: 'Billed',
        value: formatRupeesShort(tiles.billed.amount),
        detail: `${tiles.billed.value} invoiced loads`,
      },
      {
        id: 'margin',
        label: 'Gross margin',
        value: formatPercent(tiles.grossMargin.percent),
        detail: `Target ${tiles.grossMargin.target}%`,
      },
      {
        id: 'time-to-place',
        label: 'Time to place',
        value: formatHours(tiles.hoursToPlace.value),
        detail: 'Median, post to placed',
      },
      {
        id: 'on-time',
        label: 'On time',
        value: formatPercent(tiles.onTime.percent),
        detail: 'Within promised ETA',
      },
    ],
    dailyLoads: response.postedPerDay.map((row) => ({
      date: row.day,
      loads: row.posted,
    })),
    funnel: FUNNEL_STAGES.map(({ key, label }) => ({
      id: key,
      label,
      count: response.funnel[key] ?? 0,
    })),
    // The API has no per-step targets yet, so nothing is flagged as breached.
    stageMedians: STEP_ROWS.filter(
      (row) => response.stepMedianHours[row.key] != null
    ).map((row) => {
      const hours = response.stepMedianHours[row.key] as number;
      return {
        id: row.key,
        stage: row.stage,
        team: row.team,
        median: formatHours(hours),
        target: '—',
        medianMinutes: Math.round(hours * 60),
        targetMinutes: 0,
        breached: false,
      };
    }),
    laneMargins: response.marginByLane.slice(0, 5).map((lane, index) => {
      const avg = lane.loads ? lane.shipperTrip / lane.loads : 0;
      return {
        id: `${lane.fromCity ?? 'unknown'}-${lane.toCity ?? 'unknown'}-${index}`,
        lane: `${lane.fromCity ?? '—'} → ${lane.toCity ?? '—'}`,
        loads: lane.loads,
        avgShipperPrice: formatRupeesShort(avg),
        margin: formatPercent(lane.marginPercent),
        avgShipperPriceValue: avg,
        marginPercent: lane.marginPercent ?? 0,
      };
    }),
    marginFootnote: '',
    receivables: {
      total: formatRupeesShort(receivablesTotal),
      asOf: `As on ${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`,
      buckets: AGEING_ROWS.map<ReceivableBucket>((row) => ({
        id: row.key,
        label: row.label,
        percent: receivablesTotal
          ? Math.round(
              (moneyPosition.receivablesByAge[row.key] / receivablesTotal) * 100
            )
          : 0,
        colorClassName: row.colorClassName,
      })),
      stats: [
        {
          id: 'days-to-collect',
          label: 'Days to collect',
          value:
            moneyPosition.medianDaysToCollect === null
              ? '—'
              : String(moneyPosition.medianDaysToCollect),
          detail: 'Median, receipt to settled',
        },
        {
          id: 'paid-to-carriers',
          label: 'Paid to carriers',
          value: formatRupeesShort(paidToCarriers),
          detail: 'Advance and balance, after TDS',
        },
      ],
    },
    topShippers: response.topShippers.map((row) => ({
      id: row.tenantId,
      shipper: row.shipperName ?? 'Unknown shipper',
      // The API does not return the sales owner.
      sales: '—',
      loads: row.posted,
      placed: formatPercent(row.placementRate),
      billed: formatRupeesShort(row.billed),
      margin: formatPercent(row.marginPercent),
      placedPercent: row.placementRate ?? 0,
      billedValue: row.billed,
      marginPercent: row.marginPercent ?? 0,
      daysToPay: row.medianDaysToPay ?? 0,
    })),
  };
}
