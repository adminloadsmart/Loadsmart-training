import { format } from 'date-fns';

import { formatAddressLine } from '@/lib/address-format';
import { goodsLabel } from '@/lib/loadsmart-ops/format';

import type {
  PlacementBrokerCallGroup as PlacementBrokerCallGroupView,
  PlacementLoad,
  PlacementMatchedBroker as PlacementMatchedBrokerView,
  PlacementMetric,
  PlacementQueueRow,
} from '@/types/components/placement';
import type {
  PlacementBoardRow,
  PlacementBoardResponse,
  PlacementBrokerCallGroup,
  PlacementFullAddress,
  PlacementMatchedBroker,
  PlacementPageResponse,
} from '@/types/loadsmart-ops';

const reportByLabel = (reportingAt: string | null): string => {
  if (!reportingAt) return 'Not set';
  try {
    return format(new Date(reportingAt), "d MMM '·' HH:mm");
  } catch {
    return 'Not set';
  }
};

const shipperBalanceTermsLabel = (days: number | null): string =>
  days === null ? '—' : `${days} days`;

const TRUCK_BODY_LABELS: Record<'open' | 'closed', string> = {
  open: 'Open body',
  closed: 'Closed body',
};

/** Work-queue row — `GET /placement/loads` → the table. */
export function mapPlacementBoardRow(
  row: PlacementBoardRow
): PlacementQueueRow {
  const lrOrCode = row.lrNumber || row.loadCode;
  return {
    id: row.sourcingId,
    loadId: row.loadId,
    primaryLabel: lrOrCode,
    secondaryLabel: row.lrNumber ? row.loadCode : row.goods || row.loadCode,
    shipper: row.shipperName ?? '—',
    from: row.route.from ?? '—',
    to: row.route.to ?? '—',
    distanceKm: row.route.distanceKm,
    truckBodyLabel: row.truckBody ? TRUCK_BODY_LABELS[row.truckBody] : null,
    reportByLabel: reportByLabel(row.reportingAt),
    truckType: row.truckType ?? '—',
    expectedPrice: row.expectedPrice,
    brokersMatched: row.brokersMatched,
    activeBids: row.activeBids,
    memoStatus: row.memo,
  };
}

/** The 4 tiles above the work queue. */
export function buildPlacementMetrics(
  tiles: PlacementBoardResponse['tiles']
): PlacementMetric[] {
  return [
    { id: 'worked', label: 'Loads worked', value: tiles.loadsWorked },
    { id: 'placed', label: 'Placed', value: tiles.placed },
    { id: 'not-placed', label: 'Not placed', value: tiles.notPlaced },
    {
      id: 'memo-confirmed',
      label: 'Memo confirmed',
      value: tiles.memoConfirmed,
    },
  ];
}

export function mapMatchedBroker(
  broker: PlacementMatchedBroker
): PlacementMatchedBrokerView {
  return {
    partnerId: broker.partnerId,
    brokerId: broker.brokerId ?? null,
    name: broker.name,
    phone: broker.phone,
    added: broker.added,
    reasons: broker.reasons,
    loadsOnLane: broker.loadsOnLane,
    rating: broker.rating,
    laneMatch: broker.laneMatch ?? null,
    truckTypes: broker.truckTypes ?? [],
    region: broker.region ?? null,
    contactName: broker.contactName ?? null,
    whatsapp: broker.whatsapp ?? null,
  };
}

export function mapBrokerCallGroup(
  group: PlacementBrokerCallGroup
): PlacementBrokerCallGroupView {
  return {
    partnerId: group.partnerId,
    brokerName: group.name ?? 'Unknown broker',
    calls: group.calls.map((call) => ({
      id: call.id,
      at: format(new Date(call.at), "d MMM '·' h:mm a"),
      outcome: call.outcome,
      quotedRate: call.quotedRate,
      remarks: call.remarks,
    })),
  };
}

/** The load page (`GET /placement/loads/:sourcingId`) plus its matched brokers and call log,
 *  assembled into the one view-model every detail tab and drawer reads from. */
/** "Gazipur Rd, Zirakpur, Punjab 140603": the address's parts, each place once. The saved label
 *  is often Google's whole description ("Gazipur Rd, Zirakpur, Gazipur, Punjab 140603, India"),
 *  which the backend's `full` line then repeats — so it's rebuilt here without the country or any
 *  place said twice. */
function addressText(address: PlacementFullAddress): string | null {
  if (!address) return null;
  return (
    formatAddressLine({
      lines: [address.label, address.addressLine1, address.areaLocality],
      city: address.city,
      state: address.state,
      pinCode: address.pinCode,
    }) ?? address.full
  );
}

export function mapPlacementLoad(
  page: PlacementPageResponse,
  matchedBrokers: PlacementMatchedBrokerView[],
  calls: PlacementBrokerCallGroupView[]
): PlacementLoad {
  const lrOrCode = page.lrNumber || page.loadCode;
  return {
    id: page.sourcingId,
    loadId: page.loadId,
    primaryLabel: lrOrCode,
    secondaryLabel: page.lrNumber ? page.loadCode : page.goods || page.loadCode,
    shipper: page.shipperName ?? '—',
    from: page.requirements.pickup ?? page.route.from ?? '—',
    to: page.requirements.drop ?? page.route.to ?? '—',
    fromFull:
      addressText(page.requirements.pickupAddress) ??
      page.requirements.pickup ??
      page.route.from ??
      '—',
    toFull:
      addressText(page.requirements.dropAddress) ??
      page.requirements.drop ??
      page.route.to ??
      '—',
    distanceKm: page.route.distanceKm,
    goods: goodsLabel(page.requirements),
    truckType: page.requirements.truckType ?? '—',
    truckLengthFt: page.requirements.truckLengthFt,
    reportByLabel: reportByLabel(page.requirements.reportBy),
    shipperBalanceTermsLabel: shipperBalanceTermsLabel(
      page.requirements.shipperBalanceTermsDays
    ),
    expectedPrice: page.pricing.expectedPrice,
    shipperPrice: page.pricing.shipperPrice,
    marketRate: page.pricing.marketRate,
    rateCeiling: page.pricing.rateCeiling,
    marginPercent: page.pricing.marginPercent,
    marginFloorPercent: page.pricing.marginFloorPercent,
    postedAt: page.postedAt ?? null,
    ownTransporters: page.competing?.ownTransporters ?? 0,
    bidWindow: page.bidWindow
      ? {
          hours: page.bidWindow.hours,
          closesAt: page.bidWindow.closesAt,
          closed: page.bidWindow.closed,
          extendedByMinutes: page.bidWindow.extendedByMinutes,
        }
      : null,
    claimedBy: page.ownerId,
    memoStatus: page.memo.state,
    sourcingStatus: page.sourcingStatus,
    memoDetail: {
      checks: page.memo.checks ?? null,
      document: page.memo.latest,
      expiryMinutes: page.memo.expiryMinutes,
      licencePhotos: page.memo.licencePhotos ?? {
        front: null,
        back: null,
        rcCopy: null,
      },
      licencePhotoUrls: page.memo.licencePhotoUrls ?? {
        front: null,
        back: null,
        rcCopy: null,
      },
    },
    matchedBrokers,
    latestBids: page.latestBids.map((bid) => ({
      id: bid.id,
      partnerId: bid.partner.id,
      brokerName: bid.partner.name,
      rate: Number(bid.rate),
      shipperPrice: bid.shipperPrice,
      tripRate: bid.tripRate ?? Number(bid.rate),
      shipperTripPrice: bid.shipperTripPrice ?? bid.shipperPrice,
      sentTripPrice: bid.sentTripPrice ?? null,
      vehicleNumber: bid.vehicleNumber,
      truckVerified: bid.truckVerified,
      status: bid.status,
      channel: bid.channel,
      createdAt: bid.createdAt,
      updatedAt: bid.updatedAt,
    })),
    calls,
    shipperCounters: page.shipperCounters ?? [],
    rateHandoff: page.rateHandoff,
    truckDriver: {
      truckNumber: page.memo.truckNumber,
      driverName: page.memo.driverName,
      driverPhone: page.memo.driverPhone,
      licenceNumber: page.memo.drivingLicence,
      dateOfBirth: page.memo.driverDateOfBirth?.slice(0, 10) ?? null,
    },
    teamContacts: {
      placementOwner: page.teamContacts.placementOwner,
      driver: page.teamContacts.driver,
      broker: page.teamContacts.broker,
      shipperOperations: page.teamContacts.shipperOperations,
      unloadingContact: page.teamContacts.unloadingContact,
      shipperSales: page.teamContacts.shipperSales,
    },
  };
}
