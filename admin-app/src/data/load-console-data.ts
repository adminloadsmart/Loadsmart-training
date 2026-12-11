import type {
  Bid,
  Carrier,
  ExecutionStep,
  Leg,
  LegSource,
  Load,
  Shipper,
} from '@/types/load-console';

// ── Helpers ───────────────────────────────────────────────────────────────

export const formatCurrency = (n: number) =>
  '₹' + (+n || 0).toLocaleString('en-IN');

export const formatTime = (): string => {
  const d = new Date();
  return (
    String(d.getHours()).padStart(2, '0') +
    ':' +
    String(d.getMinutes()).padStart(2, '0') +
    ' hrs'
  );
};

export const formatDateOffset = (n: number): string => {
  const d = new Date(Date.now() - (n || 0) * 864e5);
  return (
    String(d.getDate()).padStart(2, '0') +
    '/' +
    String(d.getMonth() + 1).padStart(2, '0') +
    '/' +
    d.getFullYear()
  );
};

export const estimateRouteKm = (a: string, bid: string): number =>
  320 +
  ((a + bid).split('').reduce((sum, char) => sum + char.charCodeAt(0), 0) %
    1300);

// ── Mock data ─────────────────────────────────────────────────────────────

export const MOCK_CARRIERS: Carrier[] = [
  {
    id: 'CR-01',
    name: 'Sharma Carriers',
    rating: 4.6,
    base: 'New Delhi',
    trucks: ['HR 09 A 6677', 'HR 26 B 1180', 'DL 01 LX 4420'],
    drivers: ['Surinder Singh', 'Balwant Rai', 'Om Prakash'],
  },
  {
    id: 'CR-02',
    name: 'Maruthi Roadlines',
    rating: 4.4,
    base: 'Coimbatore',
    trucks: ['TN 38 AA 2019', 'TN 45 C 7781'],
    drivers: ['R. Selvam', 'K. Murugan'],
  },
  {
    id: 'CR-03',
    name: 'Gupta Transport Co.',
    rating: 4.1,
    base: 'Ambala',
    trucks: ['PB 11 AB 9021', 'HR 37 D 5510'],
    drivers: ['Jaspreet Singh', 'Devinder Kumar'],
  },
  {
    id: 'CR-04',
    name: 'Konkan Freight Lines',
    rating: 4.8,
    base: 'Mumbai',
    trucks: ['MH 04 GT 8890', 'MH 12 KL 3345', 'MH 46 AB 7712'],
    drivers: ['Santosh Patil', 'Nitin Gawde', 'Ashok More'],
  },
  {
    id: 'CR-05',
    name: 'Rajdhani Movers',
    rating: 3.9,
    base: 'Jaipur',
    trucks: ['RJ 14 GH 2288'],
    drivers: ['Mahendra Yadav'],
  },
  {
    id: 'CR-06',
    name: 'Deccan Cargo Movers',
    rating: 4.5,
    base: 'Hyderabad',
    trucks: ['TS 09 UB 1102', 'AP 16 TX 4477'],
    drivers: ['Y. Ramesh', 'Syed Imran'],
  },
];

export const EXECUTION_STEPS: ExecutionStep[] = [
  {
    stepKey: 'placed',
    label: 'Truck Placed',
    shortLabel: 'Placed',
    subtitle: 'Vehicle Reported at the Pick-Up Point',
  },
  {
    stepKey: 'loading',
    label: 'Loading Confirmed',
    shortLabel: 'Loaded',
    subtitle: 'Invoice, e-Way Bill and e-LR Attached',
  },
  {
    stepKey: 'transit',
    label: 'In Transit',
    shortLabel: 'In Transit',
    subtitle: 'On the Road, Position Updating',
  },
  {
    stepKey: 'reached',
    label: 'Reached Delivery',
    shortLabel: 'Reached',
    subtitle: 'At the Consignee Gate',
  },
  {
    stepKey: 'pod',
    label: 'e-POD received',
    shortLabel: 'e-POD',
    subtitle: 'Delivery Proven',
  },
  {
    stepKey: 'settled',
    label: 'Settled & Closed',
    shortLabel: 'Settled',
    subtitle: 'Advance and Balance Paid Out',
  },
];

// ── Seed helpers ──────────────────────────────────────────────────────────

let loadSequence = 100;
let bidSequence = 400;
let logSequence = 0;

const DEFAULT_SHIPPER: Shipper = {
  name: 'Deshmukh Paints Ltd',
  rating: 4.2,
  orders: 11,
};

function createLoad(o: Partial<Load>): Load {
  return Object.assign(
    {
      id: 'LD-' + ++loadSequence,
      title: '',
      postedAt: formatTime(),
      postedOn: formatDateOffset(0),
      shipper: { ...DEFAULT_SHIPPER },
      customer: '',
      po: '',
      raisedBy: '',
      edd: '',
      from: { area: '', city: '', state: '', pin: '' },
      to: { area: '', city: '', state: '', pin: '' },
      km: 0,
      cargo: { commodity: '', tonnage: 0, qty: '—', items: [] },
      truck: { body: 'Open Body', wheeler: '10 wheeler', ft: '22 ft' },
      pickAt: '14:00 hrs, ' + formatDateOffset(0),
      shipperTotal: 0,
      shipperAdv: 90,
      marginPct: 10,
      payout: 0,
      payoutAdv: 80,
      visibility: 'all',
      status: 'queued',
      bids: [],
      carrier: null,
      memo: null,
      stage: 0,
      trail: [],
      source: 'shipper',
      route: 'market',
      stageIndex: -1,
      stageTimestamps: {},
      pings: [],
      docs: { inv: 0, eway: 0, elr: 0, pod: 0 },
      pay: { advance: null, balance: null },
      legs: [],
    } as Load,
    o
  );
}

function createLeg(
  load: Load,
  source: LegSource,
  tons: number,
  o: Partial<Leg>
): Leg {
  const n = load.legs.length + 1;
  return Object.assign(
    {
      id: load.id + '/' + n,
      load: load.id,
      source,
      tons,
      truckNo: '',
      driver: '',
      driverPhone: '',
      transporterName: '',
      rate: 0,
      advancePct: source === 'own' ? 100 : 70,
      offer: 0,
      margin: 0,
      marginPct: 0,
      shipperPrice: 0,
      bids: [],
      carrier: null,
      quote: null,
      stageIndex: -1,
      stageTimestamps: {},
      pings: [],
      docs: { inv: 0, eway: 0, elr: 0, pod: 0 },
      pay: { advance: null, balance: null },
      log: [],
    } as Leg,
    o
  );
}

function seedBidsForLeg(leg: Leg, load: Load, n: number) {
  const pool = [...MOCK_CARRIERS].sort(
    (first, second) => second.rating - first.rating
  );
  const base = leg.rate || Math.round(leg.tons * 1750);
  for (let i = 0; i < n; i++) {
    const carrier = pool[i % pool.length]!;
    const bid: Bid = {
      id: 'B' + ++bidSequence,
      carrier: carrier.name,
      carrierId: carrier.id,
      rating: carrier.rating,
      truckNo: carrier.trucks[i % carrier.trucks.length] ?? '',
      driver:
        i === 1 ? '' : (carrier.drivers[i % carrier.drivers.length] ?? ''),
      driverPhone:
        '9' +
        String(700000000 + ((bidSequence * 7919 + i * 131) % 299999999)).slice(
          0,
          9
        ),
      amount: Math.max(6000, base + ([-1800, 900, 2600] as number[])[i % 3]!),
      km: 20 + ((i * 37) % 160),
      placedAt:
        (['12:15 hr', '12:48 hr', '13:02 hr'] as string[])[i % 3]! +
        ', ' +
        load.postedOn,
      status: 'open',
      mine: false,
    };
    leg.bids.push(bid);
  }
  leg.bids.sort((first, second) => first.amount - second.amount);
}

function seedTrail(leg: Leg, load: Load, by?: string) {
  leg.log = [];
  const add = (text: string, who: string, audience = 'all') => {
    leg.log.push({
      sequence: ++logSequence,
      text,
      audience,
      by: who,
      timestamp:
        '09:' +
        String((logSequence * 7) % 60).padStart(2, '0') +
        ' hrs, ' +
        load.postedOn,
    });
  };
  add('Requisition Raised — PO ' + (load.po || load.id), by ?? 'System');
  if (leg.source === 'market') {
    add(
      'Sent to Loadsmart — Willing to Pay ' +
        formatCurrency(leg.shipperPrice || 0),
      'Rohit Sharma (Dispatch)'
    );
    if (leg.offer)
      add(
        'Published to Carriers at ' +
          formatCurrency(leg.offer) +
          (leg.marginPct ? ' (' + leg.marginPct + '% cut)' : ''),
        'Vikram Rao (Load Console)',
        'ls'
      );
    if (leg.bids && leg.bids.length)
      add(
        leg.bids.length +
          ' Bids In — Best ' +
          formatCurrency(leg.bids[0]!.amount),
        'Vikram Rao (Load Console)',
        'ls'
      );
    if (leg.carrier)
      add(
        leg.carrier.name +
          ' Selected at ' +
          formatCurrency(leg.carrier.amount) +
          ' payout',
        'Vikram Rao (Load Console)',
        'ls'
      );
    if (leg.quote)
      add(
        'Quote of ' +
          formatCurrency(leg.quote.amount) +
          ' Sent to ' +
          load.shipper.name,
        'Vikram Rao (Load Console)'
      );
    if (leg.quote && leg.quote.status === 'accepted')
      add(
        'Shipper Approved the Quote — Truck Booked',
        'Anita Deshmukh (Org Admin)'
      );
  }
}

interface LegSeedConfig extends Partial<Omit<Leg, 'src'>> {
  source: LegSource;
  tons: number;
  fresh?: number;
  quoted?: number;
  accepted?: number;
}

interface LoadSeed {
  title: string;
  from: [string, string, string];
  to: [string, string, string];
  cargo: [string, string, number];
  by: string;
  legs: LegSeedConfig[];
}

function seedLoad(o: Partial<Load>, legs: LegSeedConfig[]): Load {
  const load = createLoad({ ...o, id: 'LD-' + ++loadSequence, legs: [] });
  load.legs = [];
  (legs || []).forEach((cfg) =>
    load.legs.push(createLeg(load, cfg.source, cfg.tons, cfg))
  );
  return load;
}

// ── Seed the initial state (runs once at module load) ─────────────────────

const SEEDS: LoadSeed[] = [
  {
    title: 'Cotton Bales — Lonavala to Vasant Vihar',
    from: ['Lonavala', 'Mumbai', 'Maharashtra'],
    to: ['Vasant Vihar', 'New Delhi', 'Delhi'],
    cargo: ['Cotton Bales', 'Ginned — 170 kg Bale', 20],
    by: 'Meera Joshi · Sales',
    legs: [],
  },
  {
    title: 'Paper Roll Consignment',
    from: ['Bhiwandi', 'Mumbai', 'Maharashtra'],
    to: ['Baltana', 'Zirakpur', 'Punjab'],
    cargo: ['Paper Roll', 'Kraft 80 gsm', 34],
    by: 'Meera Joshi · Sales',
    legs: [
      {
        source: 'own',
        tons: 16,
        truckNo: 'MH12 KX 4521',
        driver: 'Ramesh Yadav',
        driverPhone: '9820014412',
        rate: 14000,
        advancePct: 100,
        stageIndex: 1,
      },
      { source: 'market', tons: 18, rate: 0, fresh: 1 },
    ],
  },
  {
    title: 'Scrap Metal to Ambala',
    from: ['Kalamboli', 'Mumbai', 'Maharashtra'],
    to: ['Industrial Area', 'Ambala', 'Haryana'],
    cargo: ['Scrap Metal', 'HMS 1&2', 17],
    by: 'Rohit Sharma · Dispatch',
    legs: [
      {
        source: 'hired',
        tons: 17,
        transporterName: 'Shivshakti Roadlines',
        truckNo: 'MH 04 PQ 8841',
        driver: 'Ganesh More',
        driverPhone: '9822041188',
        rate: 38000,
        advancePct: 60,
        stageIndex: 2,
      },
    ],
  },
  {
    title: 'Cement OPC-53 — Sanand to Jaipur',
    from: ['Sanand GIDC', 'Ahmedabad', 'Gujarat'],
    to: ['Sitapura', 'Jaipur', 'Rajasthan'],
    cargo: ['Cement OPC-53', '50kg Bag', 25],
    by: 'Meera Joshi · Sales',
    legs: [{ source: 'market', tons: 25, rate: 34200, quoted: 1 }],
  },
  {
    title: 'Ceramic Tiles — Chakan to Bengaluru',
    from: ['Chakan MIDC', 'Pune', 'Maharashtra'],
    to: ['Peenya', 'Bengaluru', 'Karnataka'],
    cargo: ['Ceramic Tiles', '600×600 vitrified', 22],
    by: 'Anita Deshmukh · Org Admin',
    legs: [
      { source: 'market', tons: 22, rate: 41000, accepted: 1, stageIndex: 3 },
    ],
  },
  {
    title: 'Rice Bags — Ludhiana Run',
    from: ['Focal Point', 'Ludhiana', 'Punjab'],
    to: ['Naraina', 'New Delhi', 'Delhi'],
    cargo: ['Rice Bags', 'Basmati 25 kg', 18],
    by: 'Meera Joshi · Sales',
    legs: [],
  },
  {
    title: 'Polymer Granules — Hyderabad',
    from: ['Balanagar', 'Hyderabad', 'Telangana'],
    to: ['Ambattur', 'Chennai', 'Tamil Nadu'],
    cargo: ['Polymer Granules', 'HDPE', 24],
    by: 'Rohit Sharma · Dispatch',
    legs: [
      {
        source: 'own',
        tons: 10,
        truckNo: 'MH14 AB 9034',
        driver: 'Suresh Patil',
        driverPhone: '9820033471',
        rate: 9000,
        advancePct: 100,
        stageIndex: 5,
      },
      {
        source: 'hired',
        tons: 14,
        transporterName: 'Sai Transport Agency',
        truckNo: 'GJ 01 WW 9087',
        driver: 'Devinder Kumar',
        driverPhone: '9825063410',
        rate: 26000,
        advancePct: 70,
        stageIndex: 5,
      },
    ],
  },
];

const CUSTOMERS = [
  'Asian Paints',
  'Deshmukh Paints Ltd',
  'Shreeji Polymers',
  'Kohinoor Papers',
  'Vikas Metals',
];
const PO_LIST = [
  'AP/PO/88123',
  'DM/SO/5501',
  'SP/PO/2210',
  'KP/SO/7741',
  'VM/PO/9012',
  'AF/SO/3388',
  'DP/PO/6620',
];
const PICK_TIMES = ['08:00 hrs', '10:30 hrs', '14:00 hrs'];
const POSTED_TIMES = ['07:20 hrs', '09:12 hrs', '11:05 hrs', '12:36 hrs'];

// Notification accumulator during seeding
export function seedLegBids(leg: Leg, load: Load, n: number) {
  seedBidsForLeg(leg, load, n);
}

export interface SeedNotification {
  kind: string;
  title: string;
  body: string;
  act: string;
}
export const SEED_NOTIFICATIONS: SeedNotification[] = [];

function buildInitialLoads(): Load[] {
  const mktLoads: Load[] = [];

  SEEDS.forEach((seed, index) => {
    const load = seedLoad(
      {
        title: seed.title,
        customer: CUSTOMERS[index % CUSTOMERS.length] ?? '',
        po: PO_LIST[index] ?? '',
        edd: formatDateOffset(-2 - index),
        shipper: { name: 'Deshmukh Paints Ltd', rating: 4.2, orders: 11 },
        raisedBy: seed.by,
        from: {
          area: seed.from[0],
          city: seed.from[1],
          state: seed.from[2],
          pin: '400001',
        },
        to: {
          area: seed.to[0],
          city: seed.to[1],
          state: seed.to[2],
          pin: '110001',
        },
        km: estimateRouteKm(seed.from[1], seed.to[1]),
        cargo: {
          commodity: seed.cargo[0],
          tonnage: seed.cargo[2],
          qty: '—',
          items: [
            { p: seed.cargo[0], subtitle: seed.cargo[1], q: seed.cargo[2] },
          ],
        },
        truck: { body: 'Open Body', wheeler: '10 wheeler', ft: '22 ft' },
        pickAt:
          (PICK_TIMES[index % PICK_TIMES.length] ?? '') +
          ', ' +
          formatDateOffset(0),
        postedAt: POSTED_TIMES[index % POSTED_TIMES.length] ?? '',
        postedOn: formatDateOffset(index < 4 ? 0 : 1),
      },
      seed.legs
    );

    load.legs.forEach((leg) => {
      if (leg.source === 'market') {
        leg.shipperPrice = leg.shipperPrice || Math.round(leg.tons * 1950);
        if (leg.fresh) {
          SEED_NOTIFICATIONS.push({
            kind: 'b',
            title: 'New Load to Price — ' + leg.id,
            body:
              'They Will Pay ' +
              formatCurrency(leg.shipperPrice) +
              ' for ' +
              leg.tons +
              ' MT',
            act: "go('lboard')",
          });
        } else {
          leg.offer = leg.offer || Math.round(leg.shipperPrice * 0.88);
          leg.margin = leg.shipperPrice - leg.offer;
          leg.marginPct = 12;
          seedLegBids(leg, load, 3);
        }
        if (leg.quoted)
          leg.quote = {
            amount: leg.shipperPrice,
            sentAt: '11:20 hrs, ' + load.postedOn,
            status: 'pending',
          };
        if (leg.accepted) {
          const bid = leg.bids[0]!;
          bid.status = 'accepted';
          leg.carrier = {
            name: bid.carrier,
            rating: bid.rating,
            truckNo: bid.truckNo,
            driver: bid.driver,
            driverPhone: bid.driverPhone,
            amount: bid.amount,
          };
          leg.truckNo = bid.truckNo;
          leg.driver = bid.driver;
          leg.driverPhone = bid.driverPhone;
          leg.rate = leg.shipperPrice;
          leg.quote = {
            amount: leg.shipperPrice,
            sentAt: '11:20 hrs, ' + load.postedOn,
            status: 'accepted',
            ackAt: '11:48 hrs, ' + load.postedOn,
          };
        }
      }
      if (leg.stageIndex == null) leg.stageIndex = -1;
      seedTrail(leg, load, seed.by);
    });

    mktLoads.push(load);
  });

  return mktLoads;
}

export const INITIAL_LOADS: Load[] = buildInitialLoads();

// ── Pure derived helpers (no state) ───────────────────────────────────────

export const getAllLegs = (loads: Load[]) => loads.flatMap((load) => load.legs);

export const getMarketLegs = (loads: Load[]) =>
  getAllLegs(loads).filter((leg) => leg.source === 'market');

export const findLeg = (loads: Load[], id: string) =>
  getAllLegs(loads).find((leg) => leg.id === id) ?? null;

export const findLoadForLeg = (loads: Load[], leg: Leg) =>
  loads.find((load) => load.id === leg.load) ?? null;

export const isLegReady = (leg: Leg): boolean => {
  if (leg.source === 'market')
    return !!(leg.carrier && leg.quote && leg.quote.status === 'accepted');
  return !!leg.truckNo;
};

export const getNextStage = (leg: Leg): ExecutionStep | null =>
  isLegReady(leg) && leg.stageIndex < EXECUTION_STEPS.length - 1
    ? (EXECUTION_STEPS[leg.stageIndex + 1] ?? null)
    : null;

export const calculatePayout = (
  leg: Leg
): { total: number; advancePct: number; advance: number; balance: number } => {
  const t = +(
    leg.rate ||
    (leg.carrier && leg.carrier.amount) ||
    leg.shipperPrice ||
    0
  );
  const a = Math.round(t * ((leg.advancePct || 70) / 100));
  return {
    total: t,
    advancePct: leg.advancePct || 70,
    advance: a,
    balance: t - a,
  };
};

export const getLegProvider = (leg: Leg): string =>
  leg.source === 'own'
    ? 'Own Fleet'
    : leg.source === 'hired'
      ? leg.transporterName || 'Transporter'
      : leg.carrier?.name
        ? leg.carrier.name + ' · via Loadsmart'
        : 'Loadsmart';

export const getLegTrail = (leg: Leg) =>
  (leg.log || [])
    .filter((e) => e.audience !== 'ls' || true) // ls-admin sees all
    .sort((first, second) => first.sequence - second.sequence);
