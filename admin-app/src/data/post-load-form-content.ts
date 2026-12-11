import type {
  AdvanceChoice,
  BalancePaidBy,
  FormSection,
  PostMode,
  PostPackaging,
  PriceBasis,
  PriceMode,
  TruckBody,
  TruckStepKey,
} from '@/types/components/post-load-form';

export const NOTE_MAX_LENGTH = 300;
export const TITLE_MAX_LENGTH = 100;
export const MIN_CUSTOM_ADVANCE = 10;
export const HALF_HOUR_MS = 30 * 60 * 1000;
// Loadsmart posts are market fleet: the truck reports at least this long after posting (backend
// MARKET_FLEET_LEAD_MINUTES refuses anything earlier).
export const MARKET_FLEET_LEAD_HOURS = 3;

export const POST_LOAD_COPY = {
  titleLabel: 'Load title',
  titlePlaceholder: 'e.g. Steel coils to Pune plant',
  customerHeading: 'Who is this load for?',
  customerDescription: 'Optional. Indent needs a customer with a contract.',
  customerSearchPlaceholder: 'Search customer by name or code',
  recentLabel: 'Recent',
  movementSection: 'How it Moves',
  movementDescription: 'This decides who gets the requirement.',
  whoGetsIt: 'Who gets it',
  loadsmartNote: 'Always included. Sends the shipper one best bid at a time.',
  movementFooter:
    'Loadsmart sources the carrier and sends back one best bid. Other transporters are not added for admin posting.',
  routeSection: 'Where and When',
  pickupLabel: 'Pickup',
  pickupPlaceholder: 'Search a loading point',
  loadingPointMaster: 'Loading point master',
  dropLabel: 'Drop',
  dropPlaceholder: 'Search a delivery point',
  yourLocations: 'Your locations',
  placeEmpty: 'No locations match.',
  pickupAtLabel: 'Pickup date and time',
  deliverByLabel: 'Deliver by',
  pickerPlaceholder: 'Pick date and time',
  deliverByHint: 'Optional. Must be after pickup.',
  deliverByPlaceholder: 'No deadline',
  pickupHint: `Market fleet: at least ${MARKET_FLEET_LEAD_HOURS} hours after you post.`,
  cargoSection: 'Cargo and Truck',
  commodityLabel: 'Commodity',
  commodityPlaceholder: 'Search commodity',
  packagingLabel: 'Packaging',
  packagingPlaceholder: 'Pick packaging',
  weightLabel: 'Goods Weight (T)',
  weightAdd: 'Add',
  truckCountLabel: 'Trucks',
  truckTypeLabel: 'Truck type',
  alsoAcceptLabel: 'Also accept',
  addTruckType: '+ Add another truck type',
  removeTruckType: 'Remove',
  priceSection: 'Price and Payment',
  priceModeLabel: 'Price',
  rateNote: 'The target price is never shared in the message.',
  advanceLabel: 'Advance before loading',
  customAdvanceLabel: 'Advance (%)',
  balanceLabel: 'Balance paid by',
  noteSection: 'Note for Transporters',
  noteDescription: 'Added to the message that goes out.',
  noteLabel: 'Your note',
  previewTitle: 'Load preview',
  previewPickup: 'Pickup',
  previewDeliverBy: 'Deliver by',
  previewTruck: 'Truck',
  previewBodyTrucks: 'Body and trucks',
  previewCargo: 'Cargo',
  previewWeight: 'Weight',
  notSet: 'Not set',
  targetFreight: 'Target freight',
  goesTo: 'Goes to',
  seeMessage: 'See message',
  progressDone: 'sections done',
  postButton: 'Post load',
  sectionsLeft: 'sections left',
  sectionLeft: 'section left',
  allSectionsDone: 'Ready to send',
  allSectionsNote: 'Loadsmart sources a carrier and sends back one best bid.',
  finishPrefix: 'Complete',
  finishSuffix: 'to post load.',
  reviewTitle: 'Post this load for',
  reviewNote: 'They see it in their app straight away.',
  reviewRows: {
    route: 'Route',
    pickup: 'Pickup',
    goods: 'Goods',
    truck: 'Truck',
    price: 'Expected price',
    payment: 'Payment',
  },
  messageTitle: 'Message to transporters',
  messageNote: 'What goes out on WhatsApp when you post.',
  postingButton: 'Posting…',
  editButton: 'Back to edit',
  postedTitle: 'is posted',
  postedTag: 'tagged "Posted by Loadsmart"',
  happenedTitle: 'What happened',
  happened: {
    added: (shipper: string) => ({
      title: `Added to ${shipper}' loads`,
      meta: 'They can cancel it until they confirm a rate',
    }),
    told: (time: string) => ({
      title: 'Shipper told on the app and WhatsApp',
      meta: `Delivered ${time}`,
    }),
    sourcing: {
      title: 'Loadsmart is sourcing a carrier',
      meta: 'You get one best bid back',
    },
    proof: (proof: string) => ({
      title: 'Proof saved on the load',
      meta: proof,
    }),
  },
  shipperGotTitle: 'What the shipper got',
  shipperGotHeading: 'Loadsmart posted a load for you',
  viewLoad: 'View load',
  nextTitle: 'Next',
  postAnotherFor: 'Post another for',
  openInTheirLoads: 'Open in their loads',
  posted: 'Load posted',
  postedToast: 'was posted on behalf of the shipper.',
  saveDraft: 'Save draft',
  savingDraft: 'Saving…',
  discardDraft: 'Discard draft',
  draftSaved: 'Draft saved.',
  draftDiscarded: 'Draft discarded.',
  draftRestored: 'Restored your saved draft.',
  saveDraftTitle: 'Save this load as a draft?',
  saveDraftNote:
    "You've filled in part of this load. Save it to keep your progress and finish later, or discard your current entries.",
  saveAndLeave: 'Save Draft & Leave',
  leaveWithoutSaving: 'Leave without Saving',
  keepEditing: 'Keep editing',
  discardTitle: 'Discard this draft?',
  discardNote: 'will be deleted. This can’t be undone.',
  discardFallback: 'This draft',
  keepDraft: 'Keep draft',
  lastSaved: 'Last saved',
  sectionsCompleted: 'sections completed',
  completed: 'completed',
  blockedToast: 'Complete the highlighted sections first',
} as const;

export const SECTION_LABELS: Record<FormSection, string> = {
  title: 'load title',
  movement: 'how it Moves',
  route: 'where and When',
  cargo: 'cargo and Truck',
  price: 'price',
};

export const FORM_STAGES: readonly FormSection[] = [
  'movement',
  'route',
  'cargo',
  'price',
];

export const MODE_CARDS: ReadonlyArray<{
  id: PostMode;
  label: string;
  description: string;
  enabled: boolean;
}> = [
  {
    id: 'market_fleet',
    label: 'Market fleet',
    description: 'Loadsmart and the transporters quote. You pick one.',
    enabled: true,
  },
  {
    id: 'indent',
    label: 'Indent',
    description: 'Straight to a contracted transporter at the agreed rate.',
    // Loadsmart posts market loads for a shipper; the backend refuses the others.
    enabled: false,
  },
  {
    id: 'own_fleet',
    label: 'Own fleet',
    description: "One of the shipper's trucks. Nothing goes out to the market.",
    enabled: false,
  },
];

export const MODE_LABELS: Record<PostMode, string> = {
  market_fleet: 'Market fleet',
  indent: 'Indent',
  own_fleet: 'Own fleet',
};

export const MODE_TARGETS: Record<
  PostMode,
  { summary: string; name: string; note: string; badge: string; footer: string }
> = {
  market_fleet: {
    summary: 'Loadsmart only',
    name: 'Loadsmart',
    note: POST_LOAD_COPY.loadsmartNote,
    badge: 'Always included',
    footer: POST_LOAD_COPY.movementFooter,
  },
  indent: {
    summary: 'Contracted transporter',
    name: 'Contracted transporter',
    note: "Picked from the customer's contract at the agreed rate.",
    badge: 'Needs a customer',
    footer:
      'The load goes straight to the transporter on the customer contract. Pick a customer above.',
  },
  own_fleet: {
    summary: "Shipper's own fleet",
    name: "Shipper's own fleet",
    note: 'Assigned to the shipper’s own trucks. Nothing goes to the market.',
    badge: 'No market',
    footer:
      'The shipper moves this load with their own trucks. No bids are collected.',
  },
};

export const QUICK_NOTES = [
  'Tarpaulin required',
  'Driver with helper',
  'Carry e-way bill print',
  'Gate open 8 AM to 8 PM only',
  'Fragile, no stacking',
] as const;

export const RECENT_CUSTOMER_LIMIT = 4;

export const TRUCK_STEPS: ReadonlyArray<{
  key: TruckStepKey;
  label: string;
}> = [
  { key: 'body', label: 'Body' },
  { key: 'capacityTons', label: 'Tonnes' },
  { key: 'lengthFt', label: 'Length' },
];

/** The five bodies, shown in one row (keep the descriptions short). */
export const TRUCK_BODY_CARDS: ReadonlyArray<{
  value: TruckBody;
  label: string;
  description: string;
}> = [
  { value: 'open', label: 'Open', description: 'Flat deck, HSD/DSD' },
  { value: 'closed', label: 'Closed', description: 'Box, up to 34 ft' },
  { value: 'single_axle', label: 'Single axle', description: '32 ft SXL' },
  { value: 'multi_axle', label: 'Multi axle', description: '32 ft MXL' },
  { value: 'triple_axle', label: 'Triple axle', description: '32 ft TXL' },
];

export const TRUCK_BODY_LABELS = Object.fromEntries(
  TRUCK_BODY_CARDS.map((card) => [card.value, card.label])
) as Record<TruckBody, string>;

export const TRUCK_STEP_PROMPTS: Record<
  TruckStepKey,
  { title: string; description: string }
> = {
  body: {
    title: 'Which body?',
    description: 'Single, multi and triple axle are the 32 ft containers.',
  },
  capacityTons: {
    title: 'How many tonnes?',
    description: 'Pick the carrying capacity.',
  },
  lengthFt: {
    title: 'Body length?',
    description: 'Pick the body length in feet.',
  },
};

export const PACKAGING_OPTIONS: ReadonlyArray<{
  value: PostPackaging;
  label: string;
}> = [
  { value: 'bags', label: 'Bags' },
  { value: 'boxes', label: 'Boxes' },
  { value: 'cartons', label: 'Cartons' },
  { value: 'drums', label: 'Drums' },
  { value: 'pallets', label: 'Pallets' },
  { value: 'pieces', label: 'Pieces' },
  { value: 'tonnes', label: 'Tonnes' },
];

export const PRICE_MODES: ReadonlyArray<{ id: PriceMode; label: string }> = [
  { id: 'set_target', label: 'Set a target' },
  { id: 'ask_for_quotes', label: 'Ask for quotes' },
];

export const PRICE_BASES: ReadonlyArray<{ id: PriceBasis; label: string }> = [
  { id: 'per_trip', label: 'Per trip' },
  { id: 'per_tonne', label: 'Per tonne' },
];

export const BALANCE_PAYERS: ReadonlyArray<{
  id: BalancePaidBy;
  label: string;
}> = [
  { id: 'shipper', label: 'Shipper' },
  { id: 'consignee', label: 'Consignee' },
];

export const ADVANCE_OPTIONS: ReadonlyArray<{
  id: AdvanceChoice;
  label: string;
  meta: string;
}> = [
  { id: '70', label: '70%', meta: '30% on delivery' },
  { id: '80', label: '80%', meta: '20% on delivery' },
  { id: '90', label: '90%', meta: '10% on delivery' },
  { id: '100', label: '100%', meta: '0% on delivery' },
  { id: 'other', label: 'Other', meta: 'Own %' },
];

export const HAS_ADVANCE_OPTIONS = [
  { id: 'yes', label: 'Yes' },
  { id: 'no', label: 'No' },
] as const;

export const TRUCK_BODIES = [
  { value: 'open', label: 'Open' },
  { value: 'closed', label: 'Closed' },
] as const;
