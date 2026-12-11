import type {
  SettingsSectionId,
  TimerSetting,
} from '@/types/components/settings';

// Super Admin → Settings (spec S03). Every value applies to loads posted after
// a save; none is hard-coded elsewhere. UI-first until a settings endpoint
// exists.

export const SETTINGS_PAGE = {
  title: 'Settings',
  crumb: 'Margin, timers, truck types and reason codes',
} as const;

export const SETTINGS_COPY = {
  note: 'Changes apply to loads posted after you save',
  save: 'Save Settings',
  savedTitle: 'Settings Saved',
  savedDescription: 'New values apply to loads posted from now on.',
  sectionsNav: 'Settings Sections',
  margin: {
    title: 'Margin and Pricing',
    central: 'Central Margin, Applied the Moment a Load Posts',
    decrease: 'Decrease Margin',
    increase: 'Increase Margin',
    expectedTitle: 'Shipper Gives an Expected Price',
    expectedLine: (expected: string, market: string) =>
      `Expected ${expected} → goes to market at ${market}`,
    quoteTitle: 'Shipper Asks for a Quote',
    quoteLine: (bid: string, shipper: string) =>
      `Carrier bids ${bid} → shipper sees ${shipper}`,
    floor: 'Margin Floor',
    floorHint:
      'Hard stop: no negotiated rate may leave less than this. Can be negative.',
  },
  timers: { title: 'Timers and Money' },
  truckTypes: {
    title: 'Truck Types',
    subtitle: (types: number, classes: number) =>
      `${types} types · ${classes} body and axle classes`,
    add: 'Add Truck Type',
    axleNote: 'Axle trucks have no wheel count in the file',
    empty: 'No Truck Types in This Class Yet',
    active: 'Active',
    inactive: 'Inactive',
    shownAs: (body: string, ton: string, ft: string) =>
      `${body} (${ton} Ton / ${ft} ft)`,
    addTitle: 'Add Truck Type',
    addSub: 'Pick the body or axle type, then its tonnage and length.',
    bodyAxle: 'Body / Axle Type',
    wheels: 'Wheels',
    wheelsPlaceholder: 'Select wheels',
    wheelOption: (count: number) => `${count} wheels`,
    tonnage: 'Tonnage (Ton)',
    length: 'Length (ft)',
    confirm: 'Add Truck Type',
    edit: 'Edit',
    editLabel: (label: string) => `Edit ${label}`,
    editTitle: 'Edit Truck Type',
    editSub: (body: string) =>
      `Changes this ${body} type for loads posted after you save.`,
    saveEdit: 'Save Changes',
    status: 'Status',
    statusHint:
      'Inactive types stay on past loads but are not offered for new ones.',
    toggleStatus: (label: string, active: boolean) =>
      `${active ? 'Deactivate' : 'Activate'} ${label}`,
  },
  reasonCodes: {
    title: 'Reason Codes',
    add: 'Add Code',
    addTitle: 'Add Reason Code',
    addSub: 'Used for lost loads and rejections.',
    label: 'Reason',
    confirm: 'Add Code',
  },
} as const;

export const SETTINGS_SECTIONS: ReadonlyArray<{
  id: SettingsSectionId;
  label: string;
}> = [
  { id: 'margin', label: 'Margin and Pricing' },
  { id: 'timers', label: 'Timers and Money' },
  { id: 'reason-codes', label: 'Reason Codes' },
];

export const MARGIN_STEP = 0.5;

// "Tracking updates to shipper" is intentionally absent — it moves to
// notification settings.
export const DEFAULT_TIMER_SETTINGS: readonly TimerSetting[] = [
  {
    id: 'memoExpiryMinutes',
    label: 'Load Memo Expires After',
    hint: 'From when it is sent to the shipper',
    value: '60',
    unit: 'min',
  },
  {
    id: 'minReportingLeadMinutes',
    label: 'Minimum Lead Before Reporting Time',
    hint: 'A load cannot be posted with a reporting time sooner than this',
    value: '30',
    unit: 'min',
  },
  {
    id: 'defaultCarrierAdvancePercent',
    label: 'Default Carrier Advance',
    hint: "Of carrier freight. Used only when the shipper's onboarding terms don't set one",
    value: '90',
    unit: '%',
  },
  {
    id: 'originalPodDueDays',
    label: 'Original POD Due',
    hint: 'From delivery, then a daily penalty comes off the broker balance',
    value: '15',
    unit: 'days',
  },
  {
    id: 'originalPodPenaltyPerDay',
    label: 'Original POD Penalty',
    hint: 'Per day late, in rupees',
    value: '100',
    unit: '₹/day',
  },
  {
    id: 'defaultShipperCreditDays',
    label: 'Default Shipper Credit',
    hint: "Used when the shipper's terms don't set credit days",
    value: '3',
    unit: 'days',
  },
  {
    id: 'maxShipperCreditDays',
    label: 'Maximum Shipper Credit',
    hint: 'Capped at 45 days (MSME rule)',
    value: '45',
    unit: 'days',
  },
  {
    id: 'invoiceTargetDays',
    label: 'Invoice Within',
    hint: 'Days after delivery; later is flagged late',
    value: '1',
    unit: 'days',
  },
];
