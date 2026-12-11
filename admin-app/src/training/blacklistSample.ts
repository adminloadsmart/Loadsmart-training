// In-browser sample data for the Blacklist prototype. Changes last until the page reloads.
import type {
  BlacklistCandidate,
  BlacklistEntry,
  BlacklistPartyType,
  CreateBlacklistBody,
} from '@/types/blacklist';

export const REASON_CODES = [
  'Backed out after accepting',
  'Documents did not match',
  'Repeated short payments',
  'Left the load',
  'Fraud or fake documents',
  'Other',
];

const d = (days: number, h = 11) => {
  const t = new Date();
  t.setDate(t.getDate() - days);
  t.setHours(h, 20, 0, 0);
  return t.toISOString();
};

export const entries: BlacklistEntry[] = [
  {
    id: 'bl-1', partyType: 'driver', partyId: 'drv-narasimha', name: 'Narasimha Reddy',
    detail: 'Deccan Freight Lines · Transport HMV',
    identifiers: { phones: ['9701945520'], dlNo: 'TS0920180066402' },
    reasonCode: 'Left the load', reason: 'Left the truck twice after loading (LD-260311, LD-260342) and did not answer calls.',
    blacklistedBy: 'Umar', blacklistedAt: d(25), status: 'blacklisted',
    catches: [{ at: d(6, 15), where: 'driver', matchedOn: 'dl', value: 'TS0920180066402', note: 'Named by Sai Transport on LD-260377' }],
  },
  {
    id: 'bl-2', partyType: 'shipper', partyId: 'shp-qabuc1', name: 'QA-BU-C1 Industries',
    detail: 'Mumbai · Chemicals',
    identifiers: { gstin: '27AADCQ1234F1Z5', pan: 'AADCQ1234F', phones: ['9820011452'] },
    reasonCode: 'Repeated short payments', reason: 'Short paid four invoices with no explanation; ₹4.2 lakh outstanding past 60 days.',
    blacklistedBy: 'Umar', blacklistedAt: d(26), status: 'blacklisted',
    catches: [{ at: d(3, 10), where: 'signup', matchedOn: 'pan', value: 'AADCQ1234F', note: 'New sign-up as “QBC Chem Traders”' }],
  },
  {
    id: 'bl-3', partyType: 'truck', partyId: null, name: 'PB 23 K 4410',
    detail: 'Truck · last placed by Sain Freight Movers',
    identifiers: { phones: [], vehicles: ['PB 23 K 4410'] },
    reasonCode: 'Backed out after accepting', reason: 'Truck pulled out after the memo was accepted, twice in one week (LD-260318, LD-260331).',
    blacklistedBy: 'Umar', blacklistedAt: d(27), status: 'blacklisted',
    catches: [{ at: d(9, 17), where: 'truck', matchedOn: 'vehicle', value: 'PB 23 K 4410', note: 'Offered by Punjab Roadlines on LD-260352' }],
  },
  {
    id: 'bl-4', partyType: 'broker', partyId: 'brk-punjabgoods', name: 'Punjab Goods Co',
    detail: 'Ludhiana · Gurmeet Singh',
    identifiers: { pan: 'AAHFP8765N', phones: ['9814011223'] },
    reasonCode: 'Documents did not match', reason: 'Two trucks placed with RC papers that did not match the vehicle on site.',
    blacklistedBy: 'Umar', blacklistedAt: d(32), status: 'blacklisted', catches: [],
  },
  {
    id: 'bl-5', partyType: 'broker', partyId: 'brk-ganesh', name: 'Ganesh Road Carriers',
    detail: 'Indore · Ramesh Patidar',
    identifiers: { pan: 'AAGFG2210Q', phones: ['9826044120'] },
    reasonCode: 'Other', reason: 'Disputed detention charges; settled.',
    blacklistedBy: 'Umar', blacklistedAt: d(60), status: 'lifted',
    liftReason: 'Dispute settled and owner gave a written undertaking.', liftedBy: 'Umar', liftedAt: d(41), catches: [],
  },
];

const load = (ref: string, route: string, stage: string) => ({ ref, route, stage });

export const candidates: Record<BlacklistPartyType, BlacklistCandidate[]> = {
  shipper: [
    { id: 'shp-ultratech', partyType: 'shipper', name: 'Ultratech Cement', detail: 'Jhajjar · 06AAACU1234F1Z8', identifiers: { gstin: '06AAACU1234F1Z8', pan: 'AAACU1234F', phones: ['9812200110'] }, openLoads: [load('LD-260401', 'Jhajjar → Lucknow', 'Reached Loading Point')] },
    { id: 'shp-gndu', partyType: 'shipper', name: 'GNDU Loaders', detail: 'Amritsar · 03AABCG1234D1Z2', identifiers: { gstin: '03AABCG1234D1Z2', pan: 'AABCG1234D', phones: ['9888012345'] }, openLoads: [] },
    { id: 'shp-kirti', partyType: 'shipper', name: 'Kirti Agro Foods', detail: 'Ludhiana · 03AAFCK5521H1Z4', identifiers: { gstin: '03AAFCK5521H1Z4', pan: 'AAFCK5521H', phones: ['9915507788'] }, openLoads: [] },
  ],
  broker: [
    { id: 'brk-sai', partyType: 'broker', name: 'Sai Transport', detail: 'Mumbai · Prakash More', identifiers: { pan: 'AAKFS3340M', phones: ['9822010455'] }, openLoads: [load('LD-260408', 'Mumbai → Nagpur', 'Truck Assigned'), load('LD-260377', 'Pune → Surat', 'Invoice Generated')] },
    { id: 'brk-sainfreight', partyType: 'broker', name: 'Sain Freight Movers', detail: 'Rajpura · Harjit Sain', identifiers: { pan: 'AAPFS9081B', phones: ['9779001234'] }, openLoads: [] },
    { id: 'brk-fastline', partyType: 'broker', name: 'Fastline Carriers', detail: 'Ludhiana · Vinod Thakur', identifiers: { pan: 'AABFF6612C', phones: ['9815670044'] }, openLoads: [] },
  ],
  driver: [
    { id: 'drv-mukesh', partyType: 'driver', name: 'Mukesh Yadav', detail: 'Balaji Roadways', identifiers: { phones: ['9416022110'], dlNo: 'HR1320150034412' }, openLoads: [load('LD-260401', 'Jhajjar → Lucknow', 'Reached Loading Point')] },
    { id: 'drv-satnam', partyType: 'driver', name: 'Satnam Singh', detail: 'Fastline Carriers', identifiers: { phones: ['9876501122'], dlNo: 'PB1020170045521' }, openLoads: [] },
  ],
  truck: [],
};

// Trucks on open loads (Truck Assigned until Closed) in the sample data.
const trucksOnLoads: Record<string, { detail: string; loads: ReturnType<typeof load>[] }> = {
  MH12QR4419: { detail: 'On LD-260408 with Sai Transport', loads: [load('LD-260408', 'Mumbai → Nagpur', 'Truck Assigned')] },
  HR55AB2210: { detail: 'On LD-260401 with Balaji Roadways', loads: [load('LD-260401', 'Jhajjar → Lucknow', 'Reached Loading Point')] },
  GJ05TK8832: { detail: 'On LD-260395 with Shree Ganesh Carriers', loads: [load('LD-260395', 'Ankleshwar → Indore', 'In Transit for Unloading')] },
};
const compact = (v: string) => v.replace(/[^a-z0-9]/gi, '').toUpperCase();

export function checkTruck(number: string): BlacklistCandidate {
  const hit = trucksOnLoads[compact(number)];
  return { id: compact(number), partyType: 'truck', name: number, detail: hit?.detail ?? 'Truck', identifiers: { phones: [], vehicles: [number] }, openLoads: hit?.loads ?? [] };
}

const listed = (type: BlacklistPartyType, id: string) =>
  entries.some((e) => e.status === 'blacklisted' && e.partyType === type && e.partyId === id);

export function listCandidates(type: BlacklistPartyType) {
  return candidates[type].filter((c) => !listed(type, c.id));
}

export function counts() {
  const on = entries.filter((e) => e.status === 'blacklisted');
  return {
    all: on.length,
    shipper: on.filter((e) => e.partyType === 'shipper').length,
    broker: on.filter((e) => e.partyType === 'broker').length,
    driver: on.filter((e) => e.partyType === 'driver').length,
    truck: on.filter((e) => e.partyType === 'truck').length,
    lifted: entries.length - on.length,
  };
}

export function create(body: CreateBlacklistBody, by: string): BlacklistEntry {
  let c: BlacklistCandidate | undefined;
  if (body.partyType === 'truck') {
    const n = body.truckNumber ?? '';
    if (entries.some((e) => e.status === 'blacklisted' && e.partyType === 'truck' && compact(e.name) === compact(n)))
      throw new Error('This truck is already blacklisted.');
    c = checkTruck(n);
  } else {
    c = listCandidates(body.partyType).find((x) => x.id === body.partyId);
  }
  if (!c) throw new Error('That party was not found.');
  if (c.openLoads.length) throw new Error(`On ${c.openLoads.length} open load(s). Try again once they close.`);
  const e: BlacklistEntry = {
    id: `bl-${Date.now()}`, partyType: body.partyType, partyId: body.partyId, name: c.name,
    detail: body.partyType === 'truck' ? 'Truck · added by Super Admin' : c.detail, identifiers: c.identifiers,
    reasonCode: body.reasonCode, reason: body.reason, blacklistedBy: by, blacklistedAt: new Date().toISOString(),
    status: 'blacklisted', catches: [],
  };
  entries.unshift(e);
  return e;
}

export function lift(id: string, reason: string, by: string) {
  const e = entries.find((x) => x.id === id);
  if (!e) throw new Error('Not found');
  Object.assign(e, { status: 'lifted', liftReason: reason, liftedBy: by, liftedAt: new Date().toISOString() });
  return e;
}
