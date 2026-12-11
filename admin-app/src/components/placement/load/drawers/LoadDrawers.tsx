'use client';

import {
  AddBrokerDrawer,
  BrokerDetailDrawer,
  FloorDrawer,
  MinCutDrawer,
  NotLowestDrawer,
  SendRequestDrawer,
  VerifyBidTruckDrawer,
} from '@/components/placement/load/drawers/BidDrawers';
import { AskBrokerDrawer } from '@/components/placement/load/drawers/ShipperDrawers';
import {
  LogCallDrawer,
  ShipperCallDrawer,
} from '@/components/placement/load/drawers/CallDrawers';
import {
  CancelLoadDrawer,
  ContactsDrawer,
  ExtendDrawer,
  MarkLostDrawer,
  ReassignDrawer,
  TruckCancelledDrawer,
} from '@/components/placement/load/drawers/HeaderDrawers';
import {
  ChangeTruckDrawer,
  DriverDrawer,
  VerifyByHandDrawer,
} from '@/components/placement/load/drawers/TruckDrawers';
import type { LoadDrawer } from '@/components/placement/load/LoadPageContext';

/** The one drawer open on the load page (prototype openDrawer). `history` is rendered by the
 *  screen itself (the shared bid-history drawer). */
export function LoadDrawers({ drawer }: { drawer: LoadDrawer | null }) {
  if (!drawer) return null;
  switch (drawer.kind) {
    case 'contacts':
      return <ContactsDrawer />;
    case 'extend':
      return <ExtendDrawer />;
    case 'lost':
      return <MarkLostDrawer />;
    case 'reassign':
      return <ReassignDrawer />;
    case 'cancel':
      return <CancelLoadDrawer />;
    case 'truck_cancelled':
      return <TruckCancelledDrawer />;
    case 'log_call':
      return <LogCallDrawer partnerId={drawer.partnerId} />;
    case 'shipper_call':
      return <ShipperCallDrawer />;
    case 'floor':
      return (
        <FloorDrawer
          price={drawer.price}
          brokerRate={drawer.brokerRate}
          floorKind={drawer.floorKind}
          partnerBidId={drawer.partnerBidId}
          brokerPartnerId={drawer.brokerPartnerId}
        />
      );
    case 'broker_detail':
      return <BrokerDetailDrawer row={drawer.row} />;
    case 'send_request':
      return <SendRequestDrawer partnerIds={drawer.partnerIds} />;
    case 'add_broker':
      return <AddBrokerDrawer />;
    case 'min_cut':
      return <MinCutDrawer />;
    case 'not_lowest':
      return <NotLowestDrawer row={drawer.row} price={drawer.price} />;
    case 'verify_bid_truck':
      return <VerifyBidTruckDrawer row={drawer.row} />;
    case 'ask_broker':
      return <AskBrokerDrawer bid={drawer.bid} />;
    case 'driver':
      return <DriverDrawer />;
    case 'change_truck':
      return <ChangeTruckDrawer />;
    case 'verify_truck_hand':
      return <VerifyByHandDrawer subject="truck" />;
    case 'verify_dl_hand':
      return <VerifyByHandDrawer subject="licence" />;
    default:
      return null;
  }
}
