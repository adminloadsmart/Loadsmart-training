export type SettingsSectionId =
  'margin' | 'timers' | 'truck-types' | 'reason-codes';

/** Numeric settings shown under Timers and Money; each is a key of the backend settings. */
export type TimerSettingId =
  | 'memoExpiryMinutes'
  | 'minReportingLeadMinutes'
  | 'defaultCarrierAdvancePercent'
  | 'originalPodDueDays'
  | 'originalPodPenaltyPerDay'
  | 'defaultShipperCreditDays'
  | 'maxShipperCreditDays'
  | 'invoiceTargetDays';

export type TimerSetting = {
  id: TimerSettingId;
  label: string;
  hint: string;
  value: string;
  unit: string;
};

/** Body / axle classes trucks are grouped by (replaces LCV / Container labels). */
export type TruckClassId =
  | 'open_body'
  | 'closed_body'
  | 'single_axle'
  | 'single_axle_95'
  | 'single_axle_10'
  | 'multi_axle'
  | 'triple_axle';

export type TruckTypeRow = {
  id: string;
  truckClass: TruckClassId;
  /** Tyre count, or null for axle trucks (the file has none). */
  wheels: number | null;
  tonnage: string;
  lengthFt: string;
  active: boolean;
};

export type MarginSettings = {
  centralMargin: number;
  marginFloor: number;
};
