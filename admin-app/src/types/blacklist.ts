// Blacklist: parties Loadsmart must not work with again. Super Admin only.
export type BlacklistPartyType = 'shipper' | 'broker' | 'fleet_owner' | 'driver';
export type BlacklistStatus = 'blacklisted' | 'lifted';

export type BlacklistIdentifiers = {
  gstin?: string | null;
  pan?: string | null;
  phones: string[];
  dlNo?: string | null;
  /** Fleet owner only: trucks on their RC. Any broker offering one is stopped. */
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
  /** Fleet owner blacklisted from behind a broker. */
  viaBroker: { id: string; name: string } | null;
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
  viaBrokerId?: string | null;
  /** Fleet owner typed in from the RC when they are not on the platform. */
  owner?: { name: string; phone: string; pan: string; vehicles: string[] } | null;
  reasonCode: string;
  reason: string;
};
