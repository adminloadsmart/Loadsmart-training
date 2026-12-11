// Pure rules for the Post as Shipper load form. Mirrors the shipper app's
// validator (market fleet only), kept free of React.

import {
  FORM_STAGES,
  HALF_HOUR_MS,
  MARKET_FLEET_LEAD_HOURS,
  MIN_CUSTOM_ADVANCE,
  SECTION_LABELS,
  MODE_LABELS,
  TRUCK_BODY_LABELS,
} from '@/data/post-load-form-content';
import type { PostingBody, PostingTruckPick } from '@/types/loadsmart-ops';
import type {
  FormSection,
  MissingItem,
  DraftSummary,
  ReviewCheck,
  PostLoadForm,
  TruckBody,
  TruckLine,
} from '@/types/components/post-load-form';

const TIME_FORMAT = new Intl.DateTimeFormat('en-IN', {
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
  timeZone: 'Asia/Kolkata',
});

const IST_FORMAT = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  hour: 'numeric',
  minute: '2-digit',
  hour12: true,
  timeZone: 'Asia/Kolkata',
});

let lineCounter = 0;

export function newTruckLine(): TruckLine {
  lineCounter += 1;
  return {
    id: `truck-${lineCounter}`,
    body: '',
    capacityTons: '',
    lengthFt: '',
  };
}

export function initialPostLoadForm(): PostLoadForm {
  return {
    title: '',
    mode: 'market_fleet',
    customer: null,
    pickup: null,
    drop: null,
    pickupAt: '',
    deliverByAt: '',
    commodity: '',
    packaging: '',
    weightTonnes: '',
    truckCount: 1,
    trucks: [newTruckLine()],
    priceMode: 'set_target',
    priceBasis: 'per_trip',
    rate: '',
    hasAdvance: true,
    advance: '80',
    customAdvance: '',
    balancePaidBy: 'shipper',
    note: '',
  };
}

// --- Time ---

/** Earliest pickup: Loadsmart posts are market fleet, so 3 hours from now rounded up to the next
 *  half hour, as the backend's `earliestReporting` for market_fleet, which refuses anything earlier. */
export function earliestPickup(now = new Date()): Date {
  const earliest = now.getTime() + MARKET_FLEET_LEAD_HOURS * 60 * 60 * 1000;
  return new Date(Math.ceil(earliest / HALF_HOUR_MS) * HALF_HOUR_MS);
}

/** Earliest Deliver by: the next half-hour slot strictly after pickup. */
export function earliestDeliverBy(pickupAt: string): Date {
  const date = new Date(pickupAt);
  if (Number.isNaN(date.getTime())) return date;
  return new Date(
    (Math.floor(date.getTime() / HALF_HOUR_MS) + 1) * HALF_HOUR_MS
  );
}

export function toDateTimeLocal(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDateTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : IST_FORMAT.format(date);
}

export function formatTime(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : TIME_FORMAT.format(date);
}

// --- Derived values ---

export function weightValue(form: PostLoadForm): number | null {
  const value = Number(form.weightTonnes);
  return form.weightTonnes.trim() && Number.isFinite(value) && value > 0
    ? value
    : null;
}

/** 0 for "No advance"; null while no valid option is picked. */
export function advancePercentage(form: PostLoadForm): number | null {
  if (!form.hasAdvance) return 0;
  if (form.advance !== 'other') return Number(form.advance);
  const value = Number(form.customAdvance);
  return form.customAdvance.trim() &&
    Number.isInteger(value) &&
    value >= MIN_CUSTOM_ADVANCE &&
    value <= 100
    ? value
    : null;
}

export function isTruckComplete(line: TruckLine): boolean {
  return Boolean(line.body && line.capacityTons && line.lengthFt);
}

/** "Multi axle · 18T · 32ft", or null until all three steps are picked. */
export function truckLineLabel(line: TruckLine): string | null {
  if (!isTruckComplete(line) || !line.body) return null;
  return `${TRUCK_BODY_LABELS[line.body]} · ${line.capacityTons}T · ${line.lengthFt}ft`;
}

export function truckSummary(form: PostLoadForm): string | null {
  const labels = form.trucks
    .map(truckLineLabel)
    .filter((label): label is string => label !== null);
  return labels.length ? labels.join(' / ') : null;
}

// --- Validation ---

/** Everything still blocking Post, in form order. */
export function missingItems(
  form: PostLoadForm,
  now = new Date()
): MissingItem[] {
  const items: MissingItem[] = [];
  const add = (section: FormSection, message: string) =>
    items.push({ section, message });

  if (!form.title.trim()) add('title', 'Add a load title');

  if (form.mode === 'indent' && !form.customer) {
    add('movement', 'Pick a customer. Indent needs one with a contract.');
  }

  if (!form.pickup) add('route', 'Pick a pickup point');
  if (!form.drop) add('route', 'Pick a drop point');
  if (!form.pickupAt) {
    add('route', 'Pick the pickup date and time');
  } else if (
    new Date(form.pickupAt).getTime() < earliestPickup(now).getTime()
  ) {
    add(
      'route',
      `Market fleet loads need a truck reporting time at least ${MARKET_FLEET_LEAD_HOURS} hours after posting`
    );
  }
  if (
    form.deliverByAt &&
    form.pickupAt &&
    new Date(form.deliverByAt).getTime() <= new Date(form.pickupAt).getTime()
  ) {
    add('route', 'Deliver by must be after pickup');
  }

  if (!form.commodity.trim()) add('cargo', 'Add the commodity');
  if (!form.packaging) add('cargo', 'Pick the packaging');
  if (form.weightTonnes.trim() && weightValue(form) === null) {
    add('cargo', 'Weight must be more than 0');
  }
  const [main, ...extra] = form.trucks;
  if (!main || !isTruckComplete(main)) add('cargo', 'Pick the truck type');
  if (extra.some((line) => !isTruckComplete(line))) {
    add('cargo', 'Finish or remove the extra truck type');
  }

  if (form.priceMode === 'set_target') {
    if (!(Number(form.rate) > 0))
      add('price', 'Target price must be more than 0');
    if (form.priceBasis === 'per_tonne' && weightValue(form) === null) {
      add('cargo', 'Add the weight. A per-tonne price needs it.');
    }
  }
  if (advancePercentage(form) === null) {
    add(
      'price',
      form.advance === 'other'
        ? `Enter an advance from ${MIN_CUSTOM_ADVANCE} to 100%`
        : 'Pick the advance before loading'
    );
  }

  return items;
}

/** True when nothing in `missing` blocks this stage. */
export function isStageDone(
  missing: readonly MissingItem[],
  stage: FormSection
): boolean {
  return !missing.some((item) => item.section === stage);
}

export function stageProgress(missing: readonly MissingItem[]): {
  done: number;
  total: number;
} {
  return {
    done: FORM_STAGES.filter((stage) => isStageDone(missing, stage)).length,
    total: FORM_STAGES.length,
  };
}

/** Whole-trip target freight in rupees, or null until a valid target is set. */
export function freightTotal(form: PostLoadForm): number | null {
  if (form.priceMode !== 'set_target') return null;
  const rate = Number(form.rate);
  if (!(rate > 0)) return null;
  if (form.priceBasis === 'per_trip') return rate;
  const weight = weightValue(form);
  return weight !== null ? rate * weight : null;
}

export function missingSectionsLabel(items: readonly MissingItem[]): string {
  const sections = [
    ...new Set(items.map((item) => SECTION_LABELS[item.section])),
  ];
  if (sections.length <= 1) return sections[0] ?? '';
  return `${sections.slice(0, -1).join(', ')} and ${sections[sections.length - 1]}`;
}

/** The WhatsApp message transporters receive, previewed before posting. */
export function buildMessagePreview(form: PostLoadForm): string {
  const place = (value: PostLoadForm['pickup']) =>
    value ? `${value.label}, ${value.city}` : 'Not set';
  const lines = ['New load on Loadsmart'];
  lines.push(
    `Pickup: ${place(form.pickup)}${form.pickupAt ? ` - ${formatDateTime(form.pickupAt)}` : ''}`
  );
  lines.push(`Drop: ${place(form.drop)}`);
  if (form.deliverByAt) {
    lines.push(`Deliver by: ${formatDateTime(form.deliverByAt)}`);
  }
  lines.push(`Truck: ${truckSummary(form) ?? 'Not set'} x ${form.truckCount}`);
  const cargo = [form.commodity || 'Not set', form.packaging || null];
  const weight = weightValue(form);
  if (weight !== null) cargo.push(`${weight} T`);
  lines.push(`Cargo: ${cargo.filter(Boolean).join(', ')}`);
  const advance = advancePercentage(form);
  if (advance) lines.push(`Advance: ${advance}% before loading`);
  if (form.note.trim()) lines.push(`Note: ${form.note.trim()}`);
  lines.push('Reply: Accept, Negotiate or Reject.');
  return lines.join('\n');
}

/** Plain-language confirmations shown in the review drawer. */
export function reviewChecks(
  form: PostLoadForm,
  now = new Date()
): ReviewCheck[] {
  const checks: ReviewCheck[] = [];
  const pickup = new Date(form.pickupAt).getTime();
  if (Number.isFinite(pickup)) {
    const minutes = Math.floor((pickup - now.getTime()) / 60_000);
    const away =
      minutes >= 120 ? `${Math.floor(minutes / 60)} h` : `${minutes} min`;
    checks.push({
      id: 'lead',
      text: `Pickup ${away} away, more than the ${MARKET_FLEET_LEAD_HOURS} h minimum`,
    });
  }
  const weight = weightValue(form);
  const capacity = Number(form.trucks[0]?.capacityTons);
  if (weight !== null && capacity > 0 && weight <= capacity * form.truckCount) {
    checks.push({
      id: 'capacity',
      text: `Truck carries ${(capacity * form.truckCount).toLocaleString('en-IN')} T, load is ${weight} T`,
    });
  }
  return checks;
}

// --- Drafts ---

/** Cheap change detector: the form is plain JSON. */
export function formSignature(form: PostLoadForm): string {
  return JSON.stringify(form);
}

export function draftSummary(form: PostLoadForm): DraftSummary {
  const { done, total } = stageProgress(missingItems(form));
  const route = [form.pickup?.label, form.drop?.label].filter(Boolean);
  const weight = weightValue(form);
  const cargo = [weight !== null ? `${weight} T` : null, form.commodity.trim()]
    .filter(Boolean)
    .join(' ');
  return {
    route: route.length ? route.join(' → ') : null,
    cargo: cargo || null,
    modeLabel: MODE_LABELS[form.mode],
    done,
    total,
  };
}

export function formatSavedAgo(value: string, now = new Date()): string | null {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const minutes = Math.max(
    0,
    Math.floor((now.getTime() - date.getTime()) / 60_000)
  );
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return days < 7 ? `${days}d ago` : formatDateTime(value);
}

// --- Posting payload ---

const toTruckPick = (line: TruckLine): PostingTruckPick => ({
  body: line.body as TruckBody,
  capacityTons: Number(line.capacityTons),
  bodyLengthFt: line.lengthFt,
});

/**
 * The shipper's own posting body for this form. Call once `missingItems`
 * is empty. A commodity picked from the master goes by id, so it is not
 * added a second time under the same name.
 */
export function buildPostingBody(
  form: PostLoadForm,
  commodities: ReadonlyArray<{ id: string; name: string }>
): PostingBody {
  const [main, ...extra] = form.trucks;
  const weight = weightValue(form);
  const commodity = commodities.find((entry) => entry.name === form.commodity);
  const drop = form.drop!;
  return {
    mode: 'market_fleet',
    ...(form.customer ? { customerId: form.customer.id } : {}),
    pickup: { loadingPointId: form.pickup!.id },
    drop:
      drop.source === 'delivery_point'
        ? { customerDeliveryPointId: drop.id }
        : { loadingPointId: drop.id },
    pickupAt: new Date(form.pickupAt).toISOString(),
    ...(form.deliverByAt
      ? { deliverByAt: new Date(form.deliverByAt).toISOString() }
      : {}),
    commodity: commodity
      ? { productId: commodity.id }
      : { name: form.commodity.trim() },
    packaging: form.packaging,
    ...(weight !== null ? { weightTonnes: weight } : {}),
    truckCount: form.truckCount,
    truck: toTruckPick(main),
    ...(extra.length ? { acceptedTrucks: extra.map(toTruckPick) } : {}),
    price:
      form.priceMode === 'set_target'
        ? {
            mode: 'set_target',
            basis: form.priceBasis,
            rate: Number(form.rate),
          }
        : { mode: 'ask_for_quotes' },
    advancePercentage: advancePercentage(form) ?? 0,
    balancePaidBy: form.balancePaidBy,
    ...(form.note.trim() ? { note: form.note.trim() } : {}),
    ...(form.title.trim() ? { title: form.title.trim() } : {}),
  };
}
