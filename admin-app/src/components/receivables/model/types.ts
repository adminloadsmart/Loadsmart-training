import type { PipTone } from '@/types/common';

// What the Receivables screens draw, mapped from the API (model/map.ts).

export interface Person {
  name: string;
  phone: string;
  email: string;
  role?: string;
}

export interface Party {
  name: string;
  addr: string;
  gstin: string;
}

export interface Shipper {
  id: string;
  name: string;
  city: string;
  gstin: string;
  addr: string;
  pod: 'image' | 'original';
  credit: number;
  adv: number;
  weekly: boolean;
  paidBy: 'shipper' | 'consignee';
  sbi: string;
  acc: Person;
  sales: Person;
}

export type PodStatus = 'broker' | 'ap' | 'transit' | 'shipper';

export interface OriginalPod {
  status: PodStatus;
  apOn?: Date;
  apBy?: string;
  via?: string;
  awb?: string;
  hand?: string;
  sentOn?: Date;
  expOn?: Date;
  recvOn?: Date;
}

export interface Load {
  /** The load's code, as shown. */
  id: string;
  uuid: string;
  tickets: { A?: Ticket; B?: Ticket };
  advReceived: number;
  documents: { docType: string; fileKey: string }[];
  lr: string;
  sh: string;
  from: string;
  to: string;
  truck: string;
  driver: string;
  drPhone: string;
  loaded: Date;
  delivered: Date | null;
  podOn: Date | null;
  remark: string;
  transport: number;
  charges: { h: string; a: number }[];
  shInv: string[];
  adv: number;
  paidBy: 'shipper' | 'consignee';
  consignee: Party;
  conContact: Person | null;
  billTo: Party;
  shipTo: Party;
  pod: OriginalPod | null;
}

export interface FileRef {
  name: string;
  /** The stored file; opened through a signed link. */
  key?: string;
  url: string | null;
  type: string;
}

export interface Cheque {
  no: string;
  bank: string;
  date: Date | null;
  status: 'clearing' | 'cleared' | 'bounced';
  clearedOn?: Date;
  bouncedOn?: Date;
  bounceReason?: string;
}

export interface PaymentEdit {
  on: Date;
  tm: string;
  by: string;
  changes: string[];
  reason: string;
}

export interface Payment {
  id: string;
  amt: number;
  on: Date;
  mode: string;
  modeOther?: string;
  from: string;
  utr: string;
  chq: Cheque | null;
  tds: number;
  ded: { a: number; r: string }[];
  remark: string;
  by: string;
  tm: string;
  payer: string;
  withBalance: boolean;
  combined: string | null;
  cmb?: { amount: number; tds: number; ded: number };
  proof: FileRef | null;
  edits?: PaymentEdit[];
}

export interface Invoice {
  no: string;
  pdfKey?: string;
  amount: number;
  includesAdv: number;
  sentOn: Date;
  tm: string;
  to: string;
  cc: string;
  receipt: Date;
  combined: string | null;
}

export interface FollowUp {
  m: string;
  on: Date;
  tm: string;
  by: string;
  to: string;
  note: string;
  recv?: boolean;
  att?: FileRef | null;
}

export interface Reminder {
  id: string;
  on: Date;
  tm: string;
  type: string;
  to: string;
  note: string;
  by: string;
  done: { on: Date; tm: string } | null;
  set?: Date;
}

export interface Activity {
  t: string;
  on: Date;
  tm: string;
  by: string;
}

export type CloseHow = 'paid' | 'withBalance' | 'excess' | 'writeoff' | 'short';

export interface TicketNumbers {
  toCollect: number;
  chargeable: number;
  settled: number;
  outstanding: number;
  due: Date | null;
  followUp: Date | null;
  overdue: number;
  /** 1 to 9, the position in STAGES. */
  stage: number;
  flags: string[];
  canAct: boolean;
  combinedId: string | null;
}

export interface Ticket {
  id: string;
  number: string;
  lid: string;
  kind: 'A' | 'B';
  owner: string | null;
  ownerId: string | null;
  /** Worked out by the server. */
  srv: TicketNumbers;
  /** True once the ticket's own page has loaded its payments, notes and papers. */
  full: boolean;
  invoiceDefault: { amount: number; gst: number } | null;
  reported: {
    amount: number;
    paidOn: Date | null;
    utr: string;
    proofKey: string | null;
  } | null;
  created: { on: Date; tm: string };
  requested: { on: Date } | null;
  pays: Payment[];
  closed: {
    on: Date;
    tm: string;
    by: string;
    how: CloseHow;
    remark?: string;
  } | null;
  inv: Invoice | null;
  draft: {
    sheet: boolean;
    pdf: { file?: string; url?: string | null; no: string; by?: string } | null;
  };
  cancelled: {
    no: string;
    reason: string;
    remark: string;
    on: Date;
    pdfKey?: string;
  }[];
  recv: { on: Date; how: string } | null;
  fus: FollowUp[];
  act: Activity[];
  rems: Reminder[];
}

export interface Combined {
  id: string;
  number: string;
  ownerId: string;
  canAct: boolean;
  sh: string;
  tickets: string[];
  created: Date;
  by: string;
  sheet: boolean;
  pdfs: Record<string, { file: string; no: string }>;
  summary: string | boolean;
  sentOn: Date | null;
  to: string;
  cc: string;
  status: 'draft' | 'sent' | 'paid' | 'partly paid';
}

// Pip colours: amber, green, blue, red, grey, teal.
export type Tone = PipTone;
