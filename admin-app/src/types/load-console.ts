// ── Load Console domain types ──────────────────────────────────────────────

export type PipTone =
  'blue' | 'green' | 'amber' | 'red' | 'orange' | 'teal' | 'muted';

export type BidStatus = 'open' | 'accepted' | 'rejected';

export type QuoteStatus = 'pending' | 'accepted' | 'rejected';

export type LegSource = 'market' | 'own' | 'hired';

export interface Carrier {
  id: string;
  name: string;
  rating: number;
  base: string;
  trucks: string[];
  drivers: string[];
}

export interface Bid {
  id: string;
  carrier: string;
  carrierId: string;
  rating: number;
  truckNo: string;
  driver: string;
  driverPhone: string;
  amount: number;
  km: number;
  placedAt: string;
  status: BidStatus;
  mine: boolean;
  negotiated?: boolean;
  took?: boolean;
}

export interface Quote {
  amount: number;
  sentAt: string;
  status: QuoteStatus;
  margin?: number;
  ackAt?: string;
}

export interface LegDocs {
  inv: number;
  eway: number;
  elr: number;
  pod: number;
}

export interface LegPayout {
  total: number;
  advancePct: number;
  advance: number;
  balance: number;
}

export interface LegPaymentRecord {
  advance: number | null;
  balance: number | null;
  utrNumber?: string;
}

export interface AuditEntry {
  sequence: number;
  text: string;
  audience: string;
  by: string;
  timestamp: string;
}

export interface PositionPing {
  location: string;
  timestamp: string;
}

export interface SelectedCarrier {
  name: string;
  rating: number;
  truckNo: string;
  driver: string;
  driverPhone: string;
  amount: number;
}

export interface Leg {
  id: string;
  load: string;
  source: LegSource;
  tons: number;
  truckNo: string;
  driver: string;
  driverPhone: string;
  transporterName: string;
  rate: number;
  advancePct: number;
  offer: number;
  margin: number;
  marginPct: number;
  shipperPrice: number;
  bids: Bid[];
  carrier: SelectedCarrier | null;
  quote: Quote | null;
  stageIndex: number;
  stageTimestamps: Record<string, string>;
  pings: PositionPing[];
  docs: LegDocs;
  pay: LegPaymentRecord;
  log: AuditEntry[];
  // seed-time convenience flags (not used at runtime)
  fresh?: number;
  quoted?: number;
  accepted?: number;
}

export interface CargoItem {
  p: string;
  subtitle: string;
  q: number;
}

export interface Cargo {
  commodity: string;
  tonnage: number;
  qty: string;
  items: CargoItem[];
}

export interface RoutePoint {
  area: string;
  city: string;
  state: string;
  pin: string;
}

export interface Truck {
  body: string;
  wheeler: string;
  ft: string;
}

export interface Shipper {
  name: string;
  rating: number;
  orders: number;
}

export interface Load {
  id: string;
  title: string;
  postedAt: string;
  postedOn: string;
  shipper: Shipper;
  customer: string;
  po: string;
  raisedBy: string;
  edd: string;
  from: RoutePoint;
  to: RoutePoint;
  km: number;
  cargo: Cargo;
  truck: Truck;
  pickAt: string;
  shipperTotal: number;
  shipperAdv: number;
  marginPct: number;
  payout: number;
  payoutAdv: number;
  visibility: string;
  status: string;
  bids: Bid[];
  carrier: SelectedCarrier | null;
  memo: string | null;
  stage: number;
  trail: Array<[string, string, string]>;
  source: string;
  route: string;
  stageIndex: number;
  stageTimestamps: Record<string, string>;
  pings: PositionPing[];
  docs: LegDocs;
  pay: LegPaymentRecord;
  legs: Leg[];
}

export interface ExecutionStep {
  stepKey: string;
  label: string;
  shortLabel: string;
  subtitle: string;
}

// Drawer sub-states
export interface PublishDraft {
  id: string;
  margin: number;
  price?: number;
}

export interface QuoteDraft {
  id: string;
  margin: number;
}

export type DrawerState =
  | { type: 'pub'; legId: string }
  | { type: 'sourcing'; legId: string }
  | { type: 'negotiate'; legId: string; bidId: string }
  | { type: 'quote'; legId: string }
  | { type: 'notifs' }
  | null;
