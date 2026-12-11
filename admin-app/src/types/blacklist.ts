// Blacklist: parties Loadsmart must not work with again. Super Admin only.
export type BlacklistPartyType = 'shipper' | 'broker' | 'driver' | 'truck';
export type BlacklistStatus = 'blacklisted' | 'lifted';

export type BlacklistIdentifiers = {
  gstin?: string | null;
  pan?: string | null;
  phones: string[];
  dlNo?: string | null;
  /** Truck only: the truck number. It cannot be assigned to any load. */
  vehicles?: string[];
};

/** Where a match stopped someone, and on which identifier. */
export type BlacklistCatch = {
  at: string;
  where: 'signup' | 'post_load' | 'bid' | 'truck' | 'driver';
  matchedOn: 'gstin' | 'pan' | 'phone' | 'dl' | 'vehicle';
  value: string;
  note: string;
};

export type BlacklistEntry = {
  id: string;
  partyType: BlacklistPartyType;
  partyId: string | null;
  name: string;
  detail: string;
  identifiers: BlacklistIdentifiers;
  reasonCode: string;
  reason: string;
  blacklistedBy: string;
  blacklistedAt: string;
  status: BlacklistStatus;
  liftReason?: string | null;
  liftedBy?: string | null;
  liftedAt?: string | null;
  catches: BlacklistCatch[];
};

export type BlacklistOpenLoad = { ref: string; route: string; stage: string };

export type BlacklistCandidate = {
  id: string;
  partyType: BlacklistPartyType;
  name: string;
  detail: string;
  identifiers: BlacklistIdentifiers;
  /** Loads from Truck Assigned until Closed. Any here blocks blacklisting. */
  openLoads: BlacklistOpenLoad[];
};

export type BlacklistListResponse = {
  items: BlacklistEntry[];
  counts: Record<BlacklistPartyType | 'all', number> & { lifted: number };
};

export type CreateBlacklistBody = {
  partyType: BlacklistPartyType;
  partyId: string | null;
  /** Truck only: the truck number typed by Super Admin. */
  truckNumber?: string | null;
  reasonCode: string;
  reason: string;
};
