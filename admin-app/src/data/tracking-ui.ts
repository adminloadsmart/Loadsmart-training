import { stageIndexOf } from '@/data/tracking-content';
import { TRUCK_BODY_OPTIONS } from '@/data/tracking-detail';
import type {
  ChargeFormValues,
  LogCallValues,
  PaymentRequestStatus,
  PodSide,
} from '@/types/components/tracking';

// ── Shared class names ────────────────────────────────────────────────────

/** Small uppercase label above a group, e.g. "Calculation breakdown". */
export const TRACKING_SECTION_LABEL_CLASSES =
  'text-[11px] font-bold uppercase tracking-[0.06em] text-muted-foreground';

/** Bordered white box inside a drawer. */
export const TRACKING_BOX_CLASSES =
  'rounded-xl border border-border bg-card p-4';

/** Grey formula chip, e.g. "0.90 × ₹63,000". */
export const TRACKING_FORMULA_CLASSES =
  'rounded-md bg-muted px-1.5 py-0.5 text-[10.5px] font-medium text-muted-foreground';

// ── Load detail ───────────────────────────────────────────────────────────

export const TRACKING_HEADER_CLASSES = {
  chip: 'rounded-md border border-border bg-muted/40 px-2 py-0.5 text-[11.5px] font-medium text-foreground',
  iconButton: 'size-8 px-0 text-muted-foreground',
} as const;

export const CHARGE_TABLE_CLASSES = {
  cell: 'px-4 py-3.5 align-top',
  subtext: 'mt-1 text-[11px] leading-snug text-muted-foreground',
} as const;

/** The advance must be raised before the load moves to In transit. */
export const IN_TRANSIT_STAGE_INDEX = stageIndexOf('transit');

/** The carrier advance can only be raised once the load is Loaded — the backend
 *  needs loadingConfirmedAt, which is stamped when the load enters `loaded`. */
export const LOADED_STAGE_INDEX = stageIndexOf('loaded');

export const isLoadedStage = (stageIndex: number) =>
  stageIndex >= LOADED_STAGE_INDEX;

/** Up to this stage the ETA is to the loading point, after it to the drop. */
export const LOADING_POINT_STAGE_INDEX = stageIndexOf('reached-loading');

/** Manual location is open from Truck assigned until Reached unloading. */
export const MANUAL_LOCATION_STAGE_RANGE = {
  from: stageIndexOf('assigned'),
  until: stageIndexOf('reached-unloading'),
} as const;

/** Stepper position: every step up to and including the status is done. */
export const PAYMENT_STEP_INDEX: Record<PaymentRequestStatus, number> = {
  requested: 1,
  on_hold: 1,
  approved: 2,
  paid: 3,
  rejected: 1,
};

// Each paper has its own storage purpose and its own field on the papers call;
// the signed slip is the POD, which is uploaded on the POD tab.
export const POD_SIDES: readonly PodSide[] = ['front', 'back'];

// ── Form initial values ───────────────────────────────────────────────────

export const LOG_CALL_INITIAL_VALUES: LogCallValues = {
  contact: 'driver',
  outcome: 'connected',
  notes: '',
  updateLocation: true,
  city: '',
  eta: '',
};

export const CHARGE_FORM_INITIAL_VALUES: ChargeFormValues = {
  type: '',
  amount: '',
  remark: '',
};

// ── Edit load ─────────────────────────────────────────────────────────────

/** 10-digit Indian mobile, as the unloading-details API validates it. */
export const RECEIVER_MOBILE_REGEX = /^\d{10}$/;

/** Plain truck-type cards as in the design (no description line). */
export const EDIT_LOAD_TRUCK_OPTIONS = TRUCK_BODY_OPTIONS.map(
  ({ value, label }) => ({ value, label })
);
