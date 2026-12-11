import { on } from '@/training/registry';
import * as BL from '@/training/blacklistSample';
import type { BlacklistPartyType, CreateBlacklistBody } from '@/types/blacklist';

const SESSION = {
  accessToken: 'training', refreshToken: 'training', role: 'ls_admin', portal: 'platform', permissions: [],
  user: { id: 'sa', phoneNumber: '', hasPassword: true, fullName: 'Super Admin' },
  onboardingStatus: 'completed', onboardingStep: 'done', nextStep: 'dashboard',
};
on('POST', /^auth\/refresh$/, () => SESSION);
on('GET', /^auth\/me$/, () => ({ id: 'sa', tenantId: null, fullName: 'Super Admin', phoneNumber: '', email: null, designation: 'Super Admin', manualDesignation: null, department: null, role: 'ls_admin', coverage: null, permissions: [], hasPassword: true, profilePhotoUrl: null, createdAt: '2026-12-01', updatedAt: '2026-12-01' }));

// ── Blacklist (sample store; the training site swaps in the live store) ──

on('GET', /^loadsmart-ops\/blacklist$/, () => ({ items: BL.entries.slice(), counts: BL.counts() }));
on('GET', /^loadsmart-ops\/blacklist\/reason-codes$/, () => BL.REASON_CODES);
on('GET', /^loadsmart-ops\/blacklist\/candidates$/, (_m, q) =>
  BL.listCandidates(q.get('type') as BlacklistPartyType));
on('GET', /^loadsmart-ops\/blacklist\/truck$/, (_m, q) => BL.checkTruck(q.get('number') || ''));
on('POST', /^loadsmart-ops\/blacklist$/, (_m, _q, b) => BL.create(b as CreateBlacklistBody, 'Super Admin'));
on('POST', /^loadsmart-ops\/blacklist\/([^/]+)\/lift$/, (m, _q, b) => BL.lift(m[1], (b as { reason: string }).reason, 'Super Admin'));
on('GET', /^admin\/organizations$/, () => ({ items: [], total: 0, page: 1, limit: 50 }));
on('GET', /^loadsmart-ops\/notifications$/, () => ({ items: [], unread: 0 }));

// ── Analytics (the design's sample figures) ──────────────────────────────
on('GET', /^loadsmart-ops\/analytics$/, (_m, q) => {
  const to = new Date(q.get('to') || Date.now()), from = new Date(q.get('from') || to.getTime() - 30 * 864e5);
  const days = Math.max(1, Math.round((+to - +from) / 864e5));
  const span = +to - +from;
  const postedPerDay = Array.from({ length: Math.min(days, 92) }, (_, i) => {
    const d = new Date(+from + i * 864e5);
    const base = d.getUTCDay() === 0 ? 4 : 14 + ((i * 7) % 9);
    return { day: d.toISOString().slice(0, 10), posted: base };
  });
  const posted = postedPerDay.reduce((a, x) => a + x.posted, 0);
  const ch = (value: number, previous: number) => ({ value, previous, changePercent: previous ? Math.round(((value - previous) / previous) * 1000) / 10 : null });
  return {
    period: { from: from.toISOString(), to: to.toISOString(), previous: { from: new Date(+from - span).toISOString(), to: from.toISOString() } },
    tiles: {
      posted: ch(posted, Math.round(posted * 0.91)),
      placed: { ...ch(Math.round(posted * 0.78), Math.round(posted * 0.69)), percentOfPosted: 78 },
      billed: { ...ch(Math.round(posted * 0.62), Math.round(posted * 0.58)), amount: Math.round(posted * 0.62) * 58400 },
      grossMargin: { percent: 10.8, previous: 9.9, target: 10 },
      hoursToPlace: { value: 5.4, previous: 6.8 },
      onTime: { percent: 87, previous: 84 },
    },
    postedPerDay,
    funnel: { posted, priceSent: Math.round(posted * 0.93), won: Math.round(posted * 0.81), memoAccepted: Math.round(posted * 0.78), loaded: Math.round(posted * 0.74), delivered: Math.round(posted * 0.69), invoiced: Math.round(posted * 0.62), closed: Math.round(posted * 0.41) },
    stepMedianHours: { postedToPriceHeld: 3.4, priceHeldToMemoAccepted: 1.8, papersToApproved: 0.7, podImageToInvoice: 46, loadingToAdvancePaid: 20, deliveryToOriginalPodFiled: 212 },
    stageMedianHours: [
      { stage: 'created', medianHours: 0.6, loads: posted },
      { stage: 'bids_received', medianHours: 2.4, loads: Math.round(posted * 0.93) },
      { stage: 'truck_assigned', medianHours: 9.8, loads: Math.round(posted * 0.78) },
      { stage: 'loaded', medianHours: 4.2, loads: Math.round(posted * 0.74) },
      { stage: 'in_transit_unloading', medianHours: 31, loads: Math.round(posted * 0.72) },
      { stage: 'delivered_ok', medianHours: 18, loads: Math.round(posted * 0.69) },
      { stage: 'invoice_generated', medianHours: 260, loads: Math.round(posted * 0.62) },
    ],
    marginByLane: [
      { fromCity: 'Ludhiana', toCity: 'Delhi', loads: 64, shipperTrip: 28500, carrierTrip: 25200, marginPercent: 11.6 },
      { fromCity: 'Jhajjar', toCity: 'Jaipur', loads: 41, shipperTrip: 41500, carrierTrip: 37100, marginPercent: 10.6 },
      { fromCity: 'Mumbai', toCity: 'Nagpur', loads: 33, shipperTrip: 76000, carrierTrip: 67500, marginPercent: 11.2 },
      { fromCity: 'Khandala', toCity: 'Hyderabad', loads: 27, shipperTrip: 58000, carrierTrip: 52300, marginPercent: 9.8 },
      { fromCity: 'Ankleshwar', toCity: 'Indore', loads: 22, shipperTrip: 47000, carrierTrip: 42800, marginPercent: 8.9 },
    ],
    moneyPosition: {
      receivablesByAge: { not_due: 4210000, d1_15: 1840000, d16_30: 920000, d31_45: 310000, over_45: 145000 },
      medianDaysToCollect: 24,
      paidToCarriers: { advance: 6120000, balance: 3480000, charges: 212000 },
    },
    topShippers: [
      { tenantId: 's1', shipperName: 'Ultratech Cement', posted: 118, placementRate: 84, billed: 6850000, marginPercent: 10.9, medianDaysToPay: 21 },
      { tenantId: 's2', shipperName: 'Asian Paints', posted: 74, placementRate: 79, billed: 4120000, marginPercent: 11.8, medianDaysToPay: 28 },
      { tenantId: 's3', shipperName: 'BSE Limited', posted: 51, placementRate: 76, billed: 3010000, marginPercent: 9.7, medianDaysToPay: 33 },
      { tenantId: 's4', shipperName: 'Harmilap Steel', posted: 38, placementRate: 81, billed: 1640000, marginPercent: 12.4, medianDaysToPay: 18 },
      { tenantId: 's5', shipperName: 'Kirti Agro Foods', posted: 29, placementRate: 72, billed: 980000, marginPercent: 10.1, medianDaysToPay: 26 },
    ],
  };
});
