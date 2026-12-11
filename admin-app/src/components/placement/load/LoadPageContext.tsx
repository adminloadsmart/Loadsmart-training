'use client';

import * as React from 'react';

import type {
  BrokerTableRow,
  FloorApprovalKind,
  LoadPageTab,
  PlacementHeader,
  ShipperBidVersion,
} from '@/types/placement-v2';

/** Every drawer the load page opens (prototype openDrawer). One at a time. */
export type LoadDrawer =
  | { kind: 'contacts' }
  | { kind: 'extend' }
  | { kind: 'lost' }
  | { kind: 'reassign' }
  | { kind: 'cancel' }
  | { kind: 'truck_cancelled' }
  | { kind: 'log_call'; partnerId?: string }
  | { kind: 'shipper_call' }
  | {
      kind: 'floor';
      price: number;
      brokerRate: number;
      floorKind: FloorApprovalKind;
      partnerBidId?: string;
      brokerPartnerId?: string;
    }
  | { kind: 'broker_detail'; row: BrokerTableRow }
  | { kind: 'history'; partnerId: string; name: string }
  | { kind: 'send_request'; partnerIds: string[] }
  | { kind: 'add_broker' }
  | { kind: 'min_cut' }
  | { kind: 'not_lowest'; row: BrokerTableRow; price: number }
  | { kind: 'driver' }
  | { kind: 'change_truck' }
  | { kind: 'verify_truck_hand' }
  | { kind: 'verify_dl_hand' }
  | { kind: 'verify_bid_truck'; row: BrokerTableRow }
  | { kind: 'ask_broker'; bid: ShipperBidVersion };

export interface LoadPageApi {
  header: PlacementHeader;
  now: Date;
  open: (drawer: LoadDrawer) => void;
  close: () => void;
  openTab: (tab: LoadPageTab) => void;
  /** "Send revised bid": Brokers and bids with this broker picked and the price filled in. */
  revise: (partnerId: string, price: number) => void;
  /** The latest revise request; the Brokers tab applies each one once. */
  pendingRevise: { partnerId: string; price: number } | null;
}

const LoadPageContext = React.createContext<LoadPageApi | null>(null);

export const LoadPageProvider = LoadPageContext.Provider;

export function useLoadPage(): LoadPageApi {
  const api = React.useContext(LoadPageContext);
  if (!api) throw new Error('useLoadPage outside the Placement load page');
  return api;
}
