// API shapes → what the screens draw. Each hydrate* fills SH, LD, TK or CMB (data/records.ts).
// Split by concern — list rows, one ticket's detail, payments and activity, shippers, the
// invoice tracker — across the map-*.ts files beside this one; this is the single entry point
// ReceivablesScreen imports.
export { hydrateRows } from '@/components/receivables/model/map-rows';
export { hydrateDetail } from '@/components/receivables/model/map-detail';
export {
  hydrateShippers,
  hydrateShipper,
} from '@/components/receivables/model/map-shipper';
export {
  hydrateTracker,
  hydrateCombinedDraft,
  hydrateCombined,
} from '@/components/receivables/model/map-combined';
