import { alertRuleLabel } from '@/data/tracking-console';
import { stageIndexOf } from '@/data/tracking-content';
import { formatTrackingTime, goodsLabel } from '@/lib/loadsmart-ops/format';
import { mapTrackingItem } from '@/lib/loadsmart-ops/mapTracking';
import type { PipTone } from '@/types/common';
import type {
  PaymentRequest,
  TrackingSignal,
  TrackingStageMeta,
  TrackingCall,
  TrackingCharge,
  TrackingContact,
  TrackingDocument,
  TrackingLoad,
  TrackingLoadDetail,
} from '@/types/components/tracking';
import type {
  AllLoadsItem,
  LoadCall,
  LoadPanelResponse,
  LoadPartnerPayment,
  TrackingAlert,
} from '@/types/loadsmart-ops';

const addressField = (address: unknown, key: string): string | null => {
  if (!address || typeof address !== 'object') return null;
  const value = (address as Record<string, unknown>)[key];
  return typeof value === 'string' && value ? value : null;
};

const streetOf = (address: unknown): string =>
  [
    addressField(address, 'addressLine1') ??
      addressField(address, 'addressLine') ??
      addressField(address, 'line1'),
    addressField(address, 'areaLocality'),
  ]
    .filter(Boolean)
    .join(', ');

/** City, state and PIN: "Mandi Gobindgarh, Punjab 147301". */
const placeOf = (address: unknown): string =>
  [
    addressField(address, 'city'),
    [addressField(address, 'state'), addressField(address, 'pinCode')]
      .filter(Boolean)
      .join(' '),
  ]
    .filter(Boolean)
    .join(', ');

/** Edit load changes the first address line; the area, city, state and PIN stay. */
const editableStreet = (address: unknown) => ({
  street: addressField(address, 'addressLine1') ?? '',
  rest: [addressField(address, 'areaLocality'), placeOf(address)]
    .filter(Boolean)
    .join(', '),
});

/** The full address: street, area, city, state and PIN. */
const addressLine = (address: unknown): string =>
  [streetOf(address), placeOf(address)].filter(Boolean).join(', ') || '—';

const label = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).replace(/_/g, ' ');

const formatWhen = formatTrackingTime;

/** `YYYY-MM-DDTHH:mm` in local (IST) time, the value shape of the date-time inputs. The API
 *  sends UTC — slicing it showed 23:59 IST as 18:29. Saving reads the input as local time too. */
const toInputDateTime = (iso: string | null | undefined) => {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
};

/** The header row, rebuilt from the load panel (the inbox row is not at hand here). */
export function trackingLoadFromPanel(
  panel: LoadPanelResponse,
  currentUserId: string | undefined
): TrackingLoad {
  const item: AllLoadsItem = {
    loadId: panel.load.id,
    code: panel.load.code,
    shipper: { tenantId: '', name: panel.people.shipper.name },
    route: {
      fromCity: addressField(panel.load.source, 'city'),
      toCity: addressField(panel.load.destination, 'city'),
    },
    loadingAt: panel.load.loadingAt,
    truck: {
      vehicleNumber: panel.people.truck.vehicleNumber,
      driverName: panel.people.driver.name,
      carrier: panel.people.carrier?.name ?? null,
    },
    movement: { status: panel.load.status, since: null },
    money: panel.money,
    carrierAdvance: panel.money.carrierAdvance,
    owners: {
      placement: panel.people.placement?.id ?? null,
      tracking: panel.people.tracking?.id ?? null,
    },
    team: panel.team,
  };
  const row = mapTrackingItem(item, currentUserId);
  return {
    ...row,
    fromState: addressField(panel.load.source, 'state') ?? '',
    toState: addressField(panel.load.destination, 'state') ?? '',
    isLoadsmartCarrier: panel.load.route === 'loadsmart',
    rawStatus: panel.load.status,
  };
}

const documentRow = (
  id: TrackingDocument['id'],
  rowLabel: string,
  file: string | null,
  panel: LoadPanelResponse,
  typeMatch: (docType: string) => boolean
): TrackingDocument => {
  const doc = panel.documents.find((item) => typeMatch(item.docType));
  return {
    id,
    label: rowLabel,
    source: doc ? (doc.source === 'console' ? 'tracking' : 'shipper') : null,
    file: file ?? (doc ? doc.docType : null),
    approved: doc?.reviewStatus === 'approved',
    rejected: doc?.reviewStatus === 'rejected',
    docId: doc?.id,
  };
};

/** The e-LR row: the signed LR uploaded (approved in the register), or the e-LR Tracking issued
 *  from inside the load — that one is Tracking's own, so it counts as approved, as the backend
 *  does when it moves the load to Loaded. */
const elrRow = (
  elrNumber: string | null,
  panel: LoadPanelResponse
): TrackingDocument => {
  const row = documentRow('lr', 'e-LR', elrNumber, panel, (t) =>
    t.includes('lr')
  );
  const issued = panel.documents.find((item) => item.docType === 'elr');
  return elrNumber && issued
    ? {
        ...row,
        source: 'tracking',
        approved: true,
        rejected: false,
        docId: issued.id,
      }
    : row;
};

const chargeTone = (status: string): PipTone =>
  status === 'approved'
    ? 'green'
    : status === 'rejected' || status === 'queried'
      ? 'red'
      : status === 'pending_admin'
        ? 'blue'
        : 'amber';

/** What the charge's status means for whoever is watching it. */
const CHARGE_STATUS_TEXT: Record<string, { label: string; note: string }> = {
  raised: {
    label: 'Waiting for shipper',
    note: 'Sent to the shipper for approval',
  },
  queried: {
    label: 'Shipper queried',
    note: 'Open the charge to reply to the shipper',
  },
  pending_admin: {
    label: 'Waiting for Super Admin',
    note: 'The shipper approved it; Super Admin checks it next',
  },
  approved: { label: 'Approved', note: 'Approved by the shipper' },
  rejected: { label: 'Rejected', note: 'Will not be paid' },
};

const mapCharge = (
  charge: LoadPanelResponse['charges'][number]
): TrackingCharge => {
  const answered = charge.status === 'raised' && Boolean(charge.query?.reply);
  const text = answered
    ? {
        label: 'Answered — with shipper',
        note: 'You replied; waiting for the shipper to decide',
      }
    : charge.status === 'raised' &&
        charge.adminDecision?.decision === 'approved'
      ? {
          label: 'Waiting for shipper',
          note: 'Super Admin approved it; sent to the shipper',
        }
      : charge.status === 'rejected' &&
          charge.adminDecision?.decision === 'rejected'
        ? { label: 'Rejected', note: 'Rejected by Super Admin' }
        : (CHARGE_STATUS_TEXT[charge.status] ?? {
            label: label(charge.status),
            note: '',
          });
  const payKind =
    charge.carrierPaidWith ??
    charge.requestedPaidWith ??
    (charge.withAdvance ? 'advance' : 'balance');
  return {
    id: charge.id,
    label: label(charge.type),
    note:
      charge.note ??
      `Raised by ${label(charge.raisedByParty)}${charge.createdAt ? ` · ${formatWhen(charge.createdAt)}` : ''}`,
    amount: Number(charge.amount),
    proof: charge.proof?.name ?? '—',
    proofMeta: charge.proof ? '' : 'No proof attached',
    proofUrl: charge.proof?.url ?? undefined,
    query: charge.query ?? null,
    adminDecision: charge.adminDecision ?? null,
    shipperApproval: { label: text.label, tone: chargeTone(charge.status) },
    approvalNote: text.note,
    paidWith: { now: 'Now', advance: 'Advance', balance: 'Balance' }[payKind],
    payKind,
    paid: Boolean(charge.payment),
    invoice: { primary: charge.status === 'approved' ? 'Yes' : '—' },
    status: charge.status,
    // Only an approved charge not yet paid with something can ride with the advance.
    bundleable: !charge.withAdvance && charge.status === 'approved',
  };
};

const mapCall = (call: LoadCall): TrackingCall => ({
  id: call.id,
  outcome: call.outcome as TrackingCall['outcome'],
  meta: `${label(call.contact)} · ${formatWhen(call.calledAt)}`,
  note: call.note ?? label(call.outcome),
  location: call.locationLabel ?? undefined,
  eta: call.etaAt ? formatWhen(call.etaAt) : undefined,
});

const PAYMENT_STATUS: Record<string, PaymentRequest['status']> = {
  raised: 'requested',
  on_hold: 'on_hold',
  approved: 'approved',
  paid: 'paid',
  rejected: 'rejected',
};

const mapPayment = (
  payment: LoadPartnerPayment & { proofFileKey?: string | null }
): PaymentRequest => ({
  id: payment.id,
  title: `${label(payment.paymentType)} to carrier`,
  amount: Number(payment.netAmount || payment.grossAmount),
  raisedAt: formatWhen(payment.raisedAt),
  status: PAYMENT_STATUS[payment.status] ?? 'requested',
  utr: payment.utrReference ?? undefined,
  proofFileKey: payment.proofFileKey ?? undefined,
});

/** The stage navigator's list index for each backend load status. */
/** "Rate & truck confirmed" in TRACKING_STAGES. */
const CONFIRMED_STAGE_INDEX = stageIndexOf('confirmed');

const STAGE_INDEX_OF_STATUS: Record<string, number> = {
  created: stageIndexOf('posted'),
  bids_received: stageIndexOf('bids'),
  truck_assigned: stageIndexOf('assigned'),
  in_transit_loading: stageIndexOf('transit-loading'),
  reached_loading: stageIndexOf('reached-loading'),
  loaded: stageIndexOf('loaded'),
  in_transit_unloading: stageIndexOf('transit'),
  reached_unloading: stageIndexOf('reached-unloading'),
  delivered_ok: stageIndexOf('delivered'),
  delivered_with_issues: stageIndexOf('delivered'),
  invoice_generated: stageIndexOf('settled'),
  payment: stageIndexOf('settled'),
  closed: stageIndexOf('settled'),
};

/** Tracking's consent states (SimConsentView) as the pill reads them. */
const SIM_CONSENT_VIEW_LABELS: Record<string, string> = {
  valid: 'Valid',
  link_sent: 'Link sent · waiting',
  given: 'Given',
  unavailable: 'Not available',
  no_number: 'No driver number',
};

const SIM_GRANTED = ['granted', 'approved', 'active', 'consented', 'yes'];

const contact = (
  id: TrackingContact['id'],
  role: string,
  who: { name: string | null; phone: string | null } | null
): TrackingContact[] =>
  who?.name || who?.phone
    ? [{ id, role, name: who.name ?? '—', phone: who.phone ?? '' }]
    : [];

const BEFORE_LOADING_STATUSES = [
  'truck_assigned',
  'in_transit_loading',
  'reached_loading',
];

const DELIVERED_STATUSES = [
  'delivered_ok',
  'delivered_with_issues',
  'invoice_generated',
  'payment',
  'closed',
];

/** The promised delivery: the posting's deliver-by, else the end of the appointment slot. */
const promisedAt = (load: LoadPanelResponse['load']): Date | null => {
  if (load.deliverByAt) return new Date(load.deliverByAt);
  const appointment = load.appointment;
  if (!appointment) return null;
  const end = appointment.slot?.match(/(\d{1,2}):(\d{2})\s*$/);
  const at = new Date(
    `${appointment.date.slice(0, 10)}T${end ? `${end[1].padStart(2, '0')}:${end[2]}` : '23:59'}:00`
  );
  return Number.isNaN(at.getTime()) ? null : at;
};

/** Late once the drop ETA, or the clock, is past the promised delivery. */
const deliveryTimingOf = (
  panel: LoadPanelResponse,
  promised: Date | null
): TrackingLoadDetail['deliveryTiming'] => {
  if (!promised || DELIVERED_STATUSES.includes(panel.load.status)) return null;
  const eta = panel.tracking.eta;
  const etaMs =
    eta?.etaAt && eta.target !== 'loading'
      ? new Date(eta.etaAt).getTime()
      : null;
  const promisedMs = promised.getTime();
  return Date.now() > promisedMs || (etaMs !== null && etaMs > promisedMs)
    ? 'late'
    : 'on_time';
};

/** A closed alert as the Activity tab words it, when the close came from the system. */
const systemCloseText = (alert: TrackingAlert): string => {
  const rule = alertRuleLabel(alert.ruleId);
  if (alert.closeRemark === 'load_delivered')
    return `${rule} alert closed: Load delivered`;
  if (alert.closeRemark === 'condition_cleared') {
    if (alert.ruleId.startsWith('EWAY'))
      return 'E-way bill alert cleared, validity now covers the ETA';
    if (alert.ruleId.startsWith('DELAY'))
      return 'Delayed alert cleared, ETA is back within the promised time';
  }
  return `${rule} alert cleared`;
};

export function mapTrackingDetail(
  load: TrackingLoad,
  panel: LoadPanelResponse,
  calls: LoadCall[],
  payments: LoadPartnerPayment[],
  /** The load's closed alerts: the ones the system closed join the activity. */
  closedAlerts: TrackingAlert[] = []
): TrackingLoadDetail {
  const { goods, people, tracking } = panel;
  const documents: TrackingDocument[] = [
    documentRow('invoice', 'Invoice', goods.invoiceNumber, panel, (t) =>
      t.includes('invoice')
    ),
    documentRow('eway', 'E-way bill', goods.ewayBillNumber, panel, (t) =>
      t.includes('eway')
    ),
    elrRow(goods.elrNumber, panel),
    documentRow(
      'slip',
      'Loading slip',
      null,
      panel,
      (t) => t === 'loading_slip'
    ),
  ];
  const slip = documents.find((doc) => doc.id === 'slip');
  const promised = promisedAt(panel.load);
  const podFront = panel.documents.find((d) => d.docType === 'pod_front');
  const podBack = panel.documents.find((d) => d.docType === 'pod_back');
  const latestCallWithEta = calls.find((call) => call.etaAt);
  // Before the truck reaches the loading point the ETA shown is the one to the loading point
  // (Tracking's entry); after, the one to the drop.
  const toLoading = BEFORE_LOADING_STATUSES.includes(panel.load.status);
  const shownEta: { etaAt: string; fromTracking: boolean } | null = toLoading
    ? tracking.etaToLoading?.etaAt
      ? { etaAt: tracking.etaToLoading.etaAt, fromTracking: false }
      : tracking.eta?.etaAt && tracking.eta.target === 'loading'
        ? {
            etaAt: tracking.eta.etaAt,
            fromTracking: tracking.eta.source === 'tracking',
          }
        : null
    : tracking.eta?.etaAt
      ? {
          etaAt: tracking.eta.etaAt,
          fromTracking: tracking.eta.source === 'tracking',
        }
      : null;
  const etaAtShown = shownEta?.etaAt ?? latestCallWithEta?.etaAt ?? null;
  // A GPS / SIM ping; a place Tracking entered or got on a call is not one.
  const pinged =
    tracking.position?.source === 'tracking' && tracking.position.recordedAt
      ? tracking.position
      : null;
  const consent = tracking.simConsent?.consentStatus ?? null;
  // Tracking's live view of the consent, when it could be reached.
  const consentLive = tracking.simConsentActions?.applicable
    ? tracking.simConsentActions
    : null;
  const consentGiven =
    Boolean(consent && SIM_GRANTED.includes(consent.toLowerCase())) ||
    consentLive?.status === 'valid' ||
    consentLive?.status === 'given';
  // When each stage was entered, for the stage navigator.
  const stageNotes: TrackingStageMeta[] = [];
  for (const milestone of panel.milestones) {
    const index = STAGE_INDEX_OF_STATUS[milestone.stage];
    if (index !== undefined) {
      stageNotes[index] = { note: formatWhen(milestone.enteredAt) };
    }
    // E2E-66 · "Rate & truck confirmed" has no load status of its own: the shipper accepting the
    // memo is what moves the load into Truck assigned (backend stage rule `memo_accepted`), so
    // that moment is when the rate and truck were confirmed.
    if (
      milestone.stage === 'truck_assigned' &&
      !stageNotes[CONFIRMED_STAGE_INDEX]
    ) {
      stageNotes[CONFIRMED_STAGE_INDEX] = {
        note: formatWhen(milestone.enteredAt),
      };
    }
  }
  const signals: TrackingSignal[] = [
    ...(tracking.simConsent
      ? [
          {
            id: 'sim',
            label: 'SIM consent',
            value: consent ? label(consent) : '—',
            tone: (consentGiven ? 'green' : 'amber') as PipTone,
          },
        ]
      : []),
    ...(pinged
      ? [
          {
            id: 'position',
            label: 'Last position',
            value: formatWhen(pinged.recordedAt),
            tone: 'green' as PipTone,
          },
        ]
      : []),
    ...(etaAtShown
      ? [
          {
            id: 'eta',
            label: 'ETA',
            value: formatWhen(etaAtShown),
            tone: 'blue' as PipTone,
          },
        ]
      : []),
  ];

  const advancePayment = payments.find(
    (payment) =>
      payment.paymentType === 'advance' && payment.status !== 'rejected'
  );

  const trackingOwner = panel.people.tracking
    ? {
        id: panel.people.tracking.id,
        name: panel.people.tracking.name,
        isMe: load.isMine,
      }
    : null;
  // GPS or SIM pings, a SIM consent still pending, or nothing at all. A load with a SIM consent is
  // followed on the driver's SIM; any other live ping is the truck's GPS.
  const trackingSource = pinged
    ? {
        label: tracking.simConsent ? 'SIM active' : 'GPS active',
        tone: 'green' as PipTone,
      }
    : tracking.simConsent && !consentGiven
      ? { label: 'Consent pending', tone: 'amber' as PipTone }
      : tracking.simConsent
        ? { label: 'SIM tracking', tone: 'teal' as PipTone }
        : { label: 'No tracking', tone: 'muted' as PipTone };

  return {
    load,
    trackingOwner,
    journey: panel.milestones.map((milestone) => ({
      status: milestone.stage,
      at: milestone.enteredAt,
      by: milestone.by,
    })),
    activity: [
      ...(panel.latestEvents ?? []).map((event) => ({
        id: event.id,
        atIso: event.createdAt,
        text:
          event.toValue === 'tracking_alert_closed'
            ? `${alertRuleLabel(String(event.metadata?.ruleId ?? ''))} alert closed${
                event.metadata?.remark
                  ? `: ${String(event.metadata.remark)}`
                  : ''
              }`
            : [
                label(event.action.toLowerCase()),
                event.fromValue && event.toValue
                  ? `${label(event.fromValue)} → ${label(event.toValue)}`
                  : event.toValue
                    ? label(event.toValue)
                    : '',
              ]
                .filter(Boolean)
                .join(': '),
        by: event.actorName ?? 'System',
      })),
      // Alerts the system closed (cleared on its own, or the load delivered); one closed by
      // hand is already an activity row.
      ...closedAlerts
        .filter(
          (alert) =>
            alert.closedAt &&
            // A system close carries a reason code; a hand close carries the remark.
            /^[a-z_]+$/.test(alert.closeRemark ?? '') &&
            !(panel.latestEvents ?? []).some(
              (event) => event.metadata?.alertId === alert.id
            )
        )
        .map((alert) => ({
          id: `alert-${alert.id}`,
          atIso: alert.closedAt!,
          text: systemCloseText(alert),
          by: 'System',
        })),
    ]
      .sort((a, b) => b.atIso.localeCompare(a.atIso))
      .map(({ atIso, ...row }) => ({ ...row, at: formatWhen(atIso) })),
    ewayBillNumber: goods.ewayBillNumber,
    ewayAtRisk: goods.ewayBillAtRisk,
    dropPoint: addressLine(panel.load.destination),
    pickupStreet: editableStreet(panel.load.source),
    dropStreet: editableStreet(panel.load.destination),
    locationSource: tracking.position
      ? tracking.position.source === 'tracking'
        ? 'tracking'
        : 'call'
      : calls.some((call) => call.locationLabel)
        ? 'call'
        : null,
    etaSource: shownEta
      ? shownEta.fromTracking
        ? 'tracking'
        : 'call'
      : latestCallWithEta
        ? 'call'
        : null,
    publicLink: tracking.publicLink ?? null,
    trackingSource,
    advance: advancePayment
      ? {
          id: advancePayment.id,
          number: advancePayment.paymentNumber ?? null,
          status: advancePayment.status,
          gross: Number(advancePayment.grossAmount),
          tds: Number(advancePayment.tdsAmount),
          net: Number(advancePayment.netAmount),
          lines: advancePayment.lines ?? [],
          requestNote: advancePayment.requestNote ?? null,
        }
      : null,
    lrNo: goods.elrNumber ?? '—',
    elrNumber: goods.elrNumber,
    documents,
    ewayExpiry: toInputDateTime(goods.ewayBillExpiresAt),
    dropEta: toInputDateTime(etaAtShown),
    pod: podFront
      ? {
          source: podFront.source === 'console' ? 'whatsapp' : 'driver-app',
          front: podFront.docType,
          back: podBack ? podBack.docType : null,
          frontDocId: podFront.id,
          backDocId: podBack ? podBack.id : null,
          receivedAt: '',
          // The POD's own documents follow the POD decision (backend's doc-types comment) — so
          // this is the load's actual podStatus, not just this document's review state.
          review:
            podFront.reviewStatus === 'approved' ||
            podFront.reviewStatus === 'rejected'
              ? podFront.reviewStatus
              : 'pending',
        }
      : null,
    truckChips: [people.truck.vehicleNumber ?? '—'],
    detention: null,
    loadingPoint: addressLine(panel.load.source),
    goods: goodsLabel({
      goods: goods.commodity,
      weightTonnes: goods.weightTonnes,
      packaging: goods.packaging,
    }),
    shipperContact: people.shipper.contactName ?? '—',
    shipperPhone: people.shipper.contactPhone ?? null,
    pickupWindow: formatWhen(panel.load.loadingAt),
    pickupNote: '',
    contacts: [
      ...contact('driver', 'Driver', people.driver),
      ...contact('broker', 'Broker', people.carrier),
      ...contact(
        'loading-point',
        'Loading point',
        people.loadingContact ?? null
      ),
      ...contact('unloading-point', 'Unloading point', people.receiver ?? null),
      ...contact('shipper-sales', 'Shipper sales', people.shipperSales),
      ...contact('trucker-sales', 'Trucker sales', people.truckerSales),
      ...contact('placement', 'Placement owner', people.placement),
    ],
    driverConsent: consentGiven,
    simConsentLabel: consent
      ? label(consent)
      : consentLive?.status
        ? (SIM_CONSENT_VIEW_LABELS[consentLive.status] ??
          label(consentLive.status))
        : consentLive
          ? 'Consent not checked yet'
          : 'No SIM tracking on this load',
    simConsentResend: consentLive
      ? {
          canResend: consentLive.canResend,
          blockedReason: consentLive.resendBlockedReason,
          sent: Boolean(consentLive.sentAt),
        }
      : null,
    vehicleClass: '—',
    rcStatus: '—',
    lastPing: pinged?.recordedAt ? formatWhen(pinged.recordedAt) : null,
    lastPingNote: tracking.position?.placeName ?? '',
    stageNotes,
    calls: calls.map(mapCall),
    currentLocation: {
      city:
        tracking.position?.placeName ??
        calls.find((c) => c.locationLabel)?.locationLabel ??
        '—',
      state: '',
      updatedAt: formatWhen(tracking.position?.recordedAt),
      eta: formatWhen(etaAtShown),
    },
    signals,
    charges: panel.charges.map(mapCharge),
    // Loaded needs the invoice and the e-way bill; the signed LR can follow (delivery needs it).
    advanceChecks: documents
      .filter((doc) => doc.id === 'invoice' || doc.id === 'eway')
      .map((doc) => ({
        id: doc.id,
        label: `${doc.label} approved`,
        done: doc.approved,
      })),
    requests: payments.map(mapPayment),
    signedLrOnFile: panel.documents.some(
      (doc) => doc.docType === 'signed_lr' && doc.reviewStatus !== 'rejected'
    ),
    deliveryTiming: deliveryTimingOf(panel, promised),
    promisedText: promised ? formatWhen(promised.toISOString()) : null,
    slipState: slip?.approved
      ? 'approved'
      : slip?.file && !slip.rejected
        ? 'pending'
        : 'missing',
  };
}
