import type {
  Combined,
  Load,
  Shipper,
  Ticket,
} from '@/components/receivables/model/types';

// What the screens read: shippers (SH), loads (LD), tickets (TK) and combined invoices (CMB),
// keyed by id. Filled from the API by model/map.ts before a screen draws them; never edited by
// a screen — changes go to the server (model/api.ts) and come back.
export const SH: Record<string, Shipper> = {};
export const LD: Record<string, Load> = {};
export const TK: Record<string, Ticket> = {};
export const CMB: Record<string, Combined> = {};
