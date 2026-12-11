import type {
  PostShipper,
  PostingReasonForm,
} from '@/types/components/post-as-shipper';

export type PostPackaging =
  'bags' | 'boxes' | 'cartons' | 'drums' | 'pallets' | 'pieces' | 'tonnes';

export type PriceMode = 'set_target' | 'ask_for_quotes';
export type PriceBasis = 'per_trip' | 'per_tonne';
export type BalancePaidBy = 'shipper' | 'consignee';
/** The truck type list's bodies: the axle containers are bodies of their own, no tyre step. */
export type TruckBody =
  'open' | 'closed' | 'single_axle' | 'multi_axle' | 'triple_axle';
export type AdvanceChoice = '70' | '80' | '90' | '100' | 'other';

export type PostPlace = {
  id: string;
  label: string;
  city: string;
  /** Which master the id belongs to — the backend takes a different field for each. */
  source: 'loading_point' | 'delivery_point';
};

export type PostCustomer = {
  id: string;
  name: string;
  code: string;
};

/** One truck-type row. The first is the main truck; the rest are "also accept". */
export type TruckLine = {
  id: string;
  body: TruckBody | '';
  capacityTons: string;
  lengthFt: string;
};

export type PostMode = 'market_fleet' | 'indent' | 'own_fleet';

export type PostLoadForm = {
  title: string;
  mode: PostMode;
  customer: PostCustomer | null;
  pickup: PostPlace | null;
  drop: PostPlace | null;
  /** `datetime-local` values (local time, minute precision). */
  pickupAt: string;
  deliverByAt: string;
  commodity: string;
  packaging: PostPackaging | '';
  weightTonnes: string;
  truckCount: number;
  trucks: TruckLine[];
  priceMode: PriceMode;
  priceBasis: PriceBasis;
  rate: string;
  hasAdvance: boolean;
  advance: AdvanceChoice;
  customAdvance: string;
  balancePaidBy: BalancePaidBy;
  note: string;
};

export type FormSection = 'title' | 'movement' | 'route' | 'cargo' | 'price';

export type TruckStepKey = 'body' | 'capacityTons' | 'lengthFt';

export type MissingItem = {
  section: FormSection;
  message: string;
};

export type PostedLoad = {
  code: string;
  /** ISO timestamp of when the post went through. */
  postedAt: string;
  /** Proof of the shipper's request, kept on the load. */
  proof: string;
  form: PostLoadForm;
  shipper: PostShipper;
};

export type MovementSectionProps = {
  form: PostLoadForm;
  missing: readonly MissingItem[];
  onChange: (patch: Partial<PostLoadForm>) => void;
};

export type StageSectionProps = {
  /** Stage number shown on the rail; omit for the unnumbered note stage. */
  stage?: number;
  label: string;
  description?: string;
  required?: boolean;
  done?: boolean;
  /** Last stage draws no rail line below its marker. */
  last?: boolean;
  children: React.ReactNode;
};

export type ChipProps = {
  label: string;
  selected?: boolean;
  onClick: () => void;
};

export type StepperInputProps = {
  id: string;
  label: React.ReactNode;
  value: string;
  min?: number;
  step?: number;
  placeholder?: string;
  onChange: (value: string) => void;
};

export type TruckStepperProps = {
  line: TruckLine;
  onChange: (patch: Partial<TruckLine>) => void;
  /** Where the steps' options come from: the shipper being posted for (default), or the
   *  broker truck list, which needs no shipper. */
  optionsSource?: 'posting' | 'broker';
};

export type SegmentedProps<T extends string> = {
  options: ReadonlyArray<{ id: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
};

export type FormSectionProps = {
  form: PostLoadForm;
  onChange: (patch: Partial<PostLoadForm>) => void;
};

export type PostLoadFormProps = {
  form: PostLoadForm;
  onChange: (patch: Partial<PostLoadForm>) => void;
  shipper: PostShipper;
  /** Why Loadsmart is posting: channel, who asked, and the proof file. */
  request: PostingReasonForm;
  /** Reports whether the form or the review screen is showing. */
  onStageChange: (stage: 'load' | 'review') => void;
  onPosted: (posted: PostedLoad) => void;
};

export type PostPreviewProps = {
  form: PostLoadForm;
  missing: MissingItem[];
};

export type PostActionCardProps = {
  missing: MissingItem[];
  onReview: () => void;
};

export type ReviewCheck = {
  id: string;
  text: string;
};

export type ReviewDrawerProps = {
  open: boolean;
  form: PostLoadForm;
  shipper: PostShipper;
  submitting: boolean;
  onEdit: () => void;
  onPost: () => void;
};

export type PostedStepProps = {
  posted: PostedLoad;
  onPostAnother: () => void;
  onOpenLoads: () => void;
};

export type PostDraft = {
  code: string;
  /** ISO timestamp of the last save. */
  savedAt: string;
  form: PostLoadForm;
};

export type DraftSummary = {
  route: string | null;
  cargo: string | null;
  modeLabel: string;
  done: number;
  total: number;
};

export type LeaveTarget = { kind: 'link'; href: string } | { kind: 'back' };

export type SaveDraftModalProps = {
  open: boolean;
  summary: DraftSummary;
  saving: boolean;
  onSave: () => void;
  onLeave: () => void;
  onKeepEditing: () => void;
};

export type DiscardDraftModalProps = {
  open: boolean;
  summary: DraftSummary;
  code: string | null;
  savedAgo: string | null;
  onDiscard: () => void;
  onKeep: () => void;
};

export type DraftBarProps = {
  hasDraft: boolean;
  saving: boolean;
  onSave: () => void;
  onDiscard: () => void;
};
