// Static sample data for the Fleet Owners master (UI only, no API yet).

export type Tone = 'green' | 'amber' | 'red' | 'blue' | 'muted' | 'orange';

export type FleetOwnerRow = {
  id: string;
  name: string;
  contact: string;
  phone: string;
  base: string;
  trucks: number;
  lanes: string;
  tds: string;
  sales: string;
  rating: number | null;
  status: { label: string; tone: Tone };
  note?: { text: string; tone: 'muted' | 'orange' };
};

export const FLEET_OWNERS_PAGE = {
  title: 'Fleet Owners',
  subtitle: 'Carriers who own trucks · Verified via Vahan & Sarathi daily',
};

export const FLEET_OWNER_TABS = [
  { id: 'all', label: 'All' },
  { id: 'approved', label: 'Approved' },
  { id: 'awaiting', label: 'Awaiting' },
  { id: 'hold', label: 'On Hold' },
  { id: 'rejected', label: 'Rejected' },
] as const;
export type FleetTabId = (typeof FLEET_OWNER_TABS)[number]['id'];

export const FLEET_STATUS_GROUP: Record<string, FleetTabId> = {
  Approved: 'approved',
  'Awaiting approval': 'awaiting',
  'On hold': 'hold',
  Rejected: 'rejected',
};

export const FLEET_OWNERS: FleetOwnerRow[] = [
  {
    id: 'jagat-roadways',
    name: 'Jagat Roadways',
    contact: 'Jagat Singh',
    phone: '98155 06526',
    base: 'Kurukshetra',
    trucks: 4,
    lanes: 'Punjab ⇔ Maharashtra, Karnataka',
    tds: '1%',
    sales: 'Garv Malhotra',
    rating: 4.4,
    status: { label: 'Approved', tone: 'green' },
  },
  {
    id: 'ghaggar-carriers',
    name: 'Ghaggar Carriers',
    contact: 'Ravinder Saini',
    phone: '95018 60076',
    base: 'Chandigarh',
    trucks: 3,
    lanes: 'North ⇔ South',
    tds: '0%',
    sales: 'Sukhnoor Gill',
    rating: 4.7,
    status: { label: 'Approved', tone: 'green' },
  },
  {
    id: 'shahabad-freight-lines',
    name: 'Shahabad Freight Lines',
    contact: 'Sombir Dalal',
    phone: '94162 79796',
    base: 'Shahabad',
    trucks: 6,
    lanes: 'Haryana ⇔ Kerala, Karnataka',
    tds: '1%',
    sales: 'Garv Malhotra',
    rating: 4.1,
    status: { label: 'Approved', tone: 'green' },
  },
  {
    id: 'mohri-transport-co',
    name: 'Mohri Transport Co',
    contact: 'Amandeep Kumar',
    phone: '72062 32579',
    base: 'Kurukshetra',
    trucks: 2,
    lanes: 'UP, Bihar, Jharkhand',
    tds: '1%',
    sales: 'Garv Malhotra',
    rating: null,
    status: { label: 'On hold', tone: 'orange' },
    note: { text: 'Aadhaar missing', tone: 'muted' },
  },
  {
    id: 'sirhind-goods-carrier',
    name: 'Sirhind Goods Carrier',
    contact: 'Paramjit Singh',
    phone: '98760 41128',
    base: 'Sirhind',
    trucks: 1,
    lanes: 'Punjab ⇔ Gujarat',
    tds: '20%',
    sales: 'Sukhnoor Gill',
    rating: null,
    status: { label: 'Awaiting approval', tone: 'amber' },
    note: { text: 'Aadhaar & PAN not linked', tone: 'muted' },
  },
  {
    id: 'rajpura-haulage',
    name: 'Rajpura Haulage',
    contact: 'Kuldeep Saini',
    phone: '99880 03486',
    base: 'Rajpura',
    trucks: 8,
    lanes: 'Punjab ⇔ Delhi NCR',
    tds: '2%',
    sales: 'Garv Malhotra',
    rating: 3.8,
    status: { label: 'Approved', tone: 'green' },
    note: { text: 'PUC expires in 6 days', tone: 'orange' },
  },
];

// ── Detail ────────────────────────────────────────────────────────────────
export type TruckRow = {
  reg: string;
  type: string;
  gvw: string;
  papers: { label: string; tone: Tone };
  status: { label: string; tone: Tone };
};
export type DriverRow = {
  name: string;
  phone: string;
  classes: string;
  validTill: string;
  dlCopy: { label: string; tone: Tone };
  status: { label: string; tone: Tone };
};

export type FleetOwnerDetail = {
  kpis: { label: string; value: string; note: string }[];
  location: string;
  whatsapp: boolean;
  approvedLine: string;
  trucks: TruckRow[];
  drivers: DriverRow[];
  activity: { tone: Tone; text: string; meta: string }[];
  owner: { name: string; phone: string; manager: string; managerPhone: string };
  firm: {
    type: string;
    pan: string;
    panCheck: string;
    aadhaar: string;
    aadhaarCheck: string;
    address: string;
    tds: string;
  };
  bank: {
    name: string;
    number: string;
    ifsc: string;
    check: string;
    checkNote: string;
  };
  added: { sales: string; advance: string; advanceNote: string; note: string };
  documents: {
    title: string;
    meta: string;
    tag: { label: string; tone: Tone };
  }[];
  lanes: string[];
};

export const FLEET_OWNER_DETAIL: FleetOwnerDetail = {
  kpis: [
    { label: 'Loads moved', value: '23', note: '6 in the last 30 days' },
    {
      label: 'Balance due to carrier',
      value: '₹38,400',
      note: '2 loads, waiting on POD',
    },
    {
      label: 'Original POD, average',
      value: '16 days',
      note: '₹600 in penalties so far',
    },
    { label: 'Rating', value: '4.4', note: 'Shippers and Loadsmart' },
  ],
  location: 'Kurukshetra, Haryana',
  whatsapp: true,
  approvedLine: 'Approved 20 Jul by Riyaz Khan',
  trucks: [
    {
      reg: 'HR65B1904',
      type: 'Open Body · 6W · 10 T · 22 ft',
      gvw: '16,200 kg',
      papers: { label: 'All valid', tone: 'green' },
      status: { label: 'Approved', tone: 'green' },
    },
    {
      reg: 'HR65C2271',
      type: 'Multi Axle · 15 T · 32 ft',
      gvw: '25,000 kg',
      papers: { label: 'PUC expires 2 Nov', tone: 'amber' },
      status: { label: 'Approved', tone: 'green' },
    },
    {
      reg: 'HR65D0417',
      type: 'Open Body · 10W · 18 T · 24 ft',
      gvw: '25,000 kg',
      papers: { label: 'PUC expired', tone: 'red' },
      status: { label: 'Placeable with warning', tone: 'amber' },
    },
    {
      reg: 'HR65E8890',
      type: 'Single Axle · 7 T · 32 ft',
      gvw: '16,200 kg',
      papers: { label: 'All valid', tone: 'green' },
      status: { label: 'Awaiting approval', tone: 'amber' },
    },
  ],
  drivers: [
    {
      name: 'Baldev Singh',
      phone: '98031 37608',
      classes: 'HGMV transport · LMV',
      validTill: 'Mar 2029',
      dlCopy: { label: 'Uploaded', tone: 'green' },
      status: { label: 'Approved', tone: 'green' },
    },
    {
      name: 'Mahesh Singh',
      phone: '91377 03143',
      classes: 'LMV non-transport only',
      validTill: 'Aug 2027',
      dlCopy: { label: 'Uploaded', tone: 'green' },
      status: { label: 'Up to 7,500 kg GVW', tone: 'amber' },
    },
    {
      name: 'Raju Pal',
      phone: '70098 99381',
      classes: 'HGMV transport',
      validTill: 'Jan 2031',
      dlCopy: { label: 'Missing', tone: 'red' },
      status: { label: 'On hold', tone: 'amber' },
    },
  ],
  activity: [
    {
      tone: 'amber',
      text: 'Truck HR65E8890 added in the carrier app',
      meta: '17 Oct, 09:10 · Jagat Singh · waiting for Approval',
    },
    {
      tone: 'red',
      text: 'Driver Raju Pal on hold: DL copy missing',
      meta: '15 Oct, 12:30 · Riyaz Khan (Approval)',
    },
    {
      tone: 'amber',
      text: 'Insurance on HR65D0417 lapsed, placeable with warning',
      meta: '12 Oct, 00:00 · automatic Vahan check',
    },
    {
      tone: 'green',
      text: 'Approved, matched loads on WhatsApp switched on',
      meta: '20 Jul, 16:05 · Riyaz Khan (Approval)',
    },
    {
      tone: 'muted',
      text: 'Signed up in the carrier app',
      meta: '19 Jul, 11:40 · onboarded by Garv Malhotra',
    },
  ],
  owner: {
    name: 'Jagat Singh',
    phone: '98155 06526',
    manager: 'Lakhvinder',
    managerPhone: '99915 38206',
  },
  firm: {
    type: 'Proprietorship',
    pan: 'BQEPS7719K',
    panCheck: 'PAN API · active',
    aadhaar: '3961 8204 4417',
    aadhaarCheck: 'Linked to PAN',
    address: 'Village Mohri, Kurukshetra, Haryana',
    tds: '1% · PAN type P, Aadhaar linked',
  },
  bank: {
    name: 'Jagat Singh',
    number: '5010566143355108',
    ifsc: 'ICIC0001842',
    check: 'Penny drop · 16 Oct 11:24',
    checkNote: 'name matches PAN',
  },
  added: {
    sales: 'Garv Malhotra',
    advance: '90% (default)',
    advanceNote: '85%, 80% (needs Super Admin approval)',
    note: 'Owner drives on long trips himself. Fleet prefers return loads towards North.',
  },
  documents: [
    {
      title: 'PAN card',
      meta: 'Onboarding · PAN API',
      tag: { label: 'Approved', tone: 'green' },
    },
    {
      title: 'Aadhaar',
      meta: 'Onboarding · linked to PAN',
      tag: { label: 'Approved', tone: 'green' },
    },
    {
      title: 'Cancelled cheque',
      meta: 'Onboarding · matches bank account',
      tag: { label: 'Approved', tone: 'green' },
    },
    {
      title: 'RC copies · 4 trucks',
      meta: 'Carrier app',
      tag: { label: '1 to review', tone: 'amber' },
    },
    {
      title: 'DL copies · 3 drivers',
      meta: 'Carrier app',
      tag: { label: '1 missing', tone: 'red' },
    },
  ],
  lanes: [
    'Punjab → Maharashtra',
    'Punjab → Karnataka',
    'Haryana → Gujarat',
    'Return: Pune → Delhi NCR',
  ],
};

const groupOf = (row: FleetOwnerRow) => FLEET_STATUS_GROUP[row.status.label];

/** Tab and card figures, counted from the owners listed above. */
export function fleetOwnerStats(rows: FleetOwnerRow[] = FLEET_OWNERS) {
  const count = (id: FleetTabId) =>
    id === 'all' ? rows.length : rows.filter((r) => groupOf(r) === id).length;
  const approved = rows.filter((r) => groupOf(r) === 'approved');
  const trucks = approved.reduce((sum, r) => sum + r.trucks, 0);
  const expiring = rows.filter((r) => r.note?.text.includes('expires')).length;
  return {
    count,
    cards: [
      {
        label: 'Approved',
        value: String(count('approved')),
        note: `${trucks} approved trucks across active fleets`,
      },
      {
        label: 'Awaiting approval',
        value: String(count('awaiting')),
        note: 'Waiting on the Approval team',
      },
      {
        label: 'On hold',
        value: String(count('hold')),
        note: 'Documents missing or KYC pending',
      },
      {
        label: 'Papers expiring in 15 days',
        value: String(expiring),
        note: 'Watched daily on Vahan and Sarathi',
      },
    ],
  };
}
