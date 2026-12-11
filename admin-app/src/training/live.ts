// Live handlers for the training site: they read and write the training database (Supabase)
// and override the sample handlers. Only loaded when NEXT_PUBLIC_TRAINING_LIVE=1.
/* eslint-disable @typescript-eslint/no-explicit-any */
import { on } from '@/training/registry';
import { currentProfile, ls, rows, sb, type LsProfile } from '@/training/ls';
import { REASON_CODES } from '@/training/blacklistSample';
import type {
  BlacklistCandidate,
  BlacklistEntry,
  BlacklistOpenLoad,
  BlacklistPartyType,
  CreateBlacklistBody,
} from '@/types/blacklist';
import type { Staff, StaffTeam } from '@/types/organisation';

// ── Session ───────────────────────────────────────────────────────────────
on('POST', /^auth\/refresh$/, async () => {
  const p = await currentProfile();
  return {
    accessToken: 'training', refreshToken: 'training', role: 'ls_admin', portal: 'platform', permissions: [],
    user: { id: p.id, phoneNumber: p.mobile ?? '', hasPassword: true, fullName: p.full_name },
    onboardingStatus: 'completed', onboardingStep: 'done', nextStep: 'dashboard',
  };
});
on('GET', /^auth\/me$/, async () => {
  const p = await currentProfile();
  return { id: p.id, tenantId: null, fullName: p.full_name, phoneNumber: p.mobile ?? '', email: p.username.includes('@') ? p.username : null, designation: 'Super Admin', manualDesignation: null, department: null, role: 'ls_admin', coverage: null, permissions: [], hasPassword: true, profilePhotoUrl: null, createdAt: p.created_at, updatedAt: p.created_at };
});
on('POST', /^auth\/logout$/, async () => { await ls().logout(); return {}; });

// ── Team Members (profiles + /api/users) ─────────────────────────────────
const TO_STAFF: Record<string, StaffTeam> = { approval: 'ls_approval', placement: 'ls_placement', tracking: 'ls_tracking', ap: 'ls_payables', ar: 'ls_receivables', cs: 'ls_cs', sales: 'sales' };
const FROM_STAFF: Record<string, string> = Object.fromEntries(Object.entries(TO_STAFF).map(([k, v]) => [v, k]));
const ROLE_OF_TITLE: Record<string, Staff['teamRole']> = { Admin: 'admin', 'Team Member': 'team_member', Salesperson: 'salesperson', ASM: 'asm' };
const TITLE_OF_ROLE: Record<string, string> = { admin: 'Admin', team_member: 'Team Member', salesperson: 'Salesperson', asm: 'ASM' };

async function profiles(): Promise<LsProfile[]> {
  return rows(sb().from('profiles').select('*').order('created_at'));
}
function toStaff(p: LsProfile, all: LsProfile[]): Staff {
  const team: StaffTeam = p.role === 'super_admin' ? 'ls_admin' : TO_STAFF[p.team ?? ''] ?? 'ls_cs';
  const boss = all.find((x) => x.id === p.reports_to);
  return {
    id: p.id, fullName: p.full_name, phoneNumber: p.mobile ?? '', email: p.username.includes('@') ? p.username : p.username,
    role: team, team, teamRole: p.role === 'super_admin' ? 'admin' : ROLE_OF_TITLE[p.title ?? ''] ?? 'team_member',
    employeeId: p.employee_id ?? null, region: null, reportsTo: boss ? { id: boss.id, fullName: boss.full_name } : null,
    sales: null, status: p.active ? (p.last_active_at ? 'active' : 'invited') : 'invited',
    lastActiveAt: p.last_active_at ?? null, coverage: '', referralCodes: [], signupCount: 0, approvedSignupCount: 0, workload: 0, createdAt: p.created_at,
  } as Staff;
}
on('GET', /^admin\/staff$/, async (_m, q) => {
  const all = await profiles();
  const page = Number(q.get('page') || 1), limit = Number(q.get('limit') || 10);
  const team = q.get('team'), s = (q.get('search') || '').toLowerCase();
  const list = all
    .filter((p) => p.active)
    .map((p) => toStaff(p, all))
    .filter((x) => (!team || x.team === team) && (!s || [x.fullName, x.phoneNumber, x.email, x.employeeId].join(' ').toLowerCase().includes(s)));
  return { items: list.slice((page - 1) * limit, page * limit), page, limit, total: list.length, totalPages: Math.max(1, Math.ceil(list.length / limit)) };
});
on('GET', /^admin\/staff\/summary$/, async () => {
  const all = (await profiles()).filter((p) => p.active);
  const out: Record<string, { count: number; workload: number; signups: number; approvedSignups: number }> = {};
  for (const p of all) {
    const t = toStaff(p, all).team as string;
    out[t] = out[t] ?? { count: 0, workload: 0, signups: 0, approvedSignups: 0 };
    out[t].count++;
  }
  return out;
});
on('GET', /^admin\/staff\/teams$/, () =>
  ['ls_admin', 'ls_approval', 'ls_placement', 'ls_tracking', 'ls_cs', 'ls_receivables', 'ls_payables', 'sales'].map((t) => ({
    id: t, name: t, teamRoles: t === 'ls_admin' ? ['admin'] : t === 'sales' ? ['salesperson', 'asm'] : ['team_member'], capabilities: [],
  })));
on('GET', /^admin\/staff\/(?!teams$|summary$)([^/]+)$/, async (m) => {
  const all = await profiles();
  const p = all.find((x) => x.id === m[1]);
  if (!p) throw new Error('Not found');
  return toStaff(p, all);
});
on('POST', /^admin\/staff$/, async (_m, _q, body) => {
  const b = body as any;
  if (!b.password) throw new Error('Type a password. The training site cannot email one.');
  const sa = b.roleId === 'ls_admin';
  const res = await ls().api('/api/users', 'POST', {
    username: String(b.email || '').trim().toLowerCase(), full_name: b.fullName, password: b.password,
    role: sa ? 'super_admin' : 'member', team: sa ? null : FROM_STAFF[b.roleId] ?? null,
    employee_id: b.employeeId || '', mobile: b.phoneNumber || '', title: TITLE_OF_ROLE[b.teamRole] ?? 'Team Member',
    reports_to: b.reportsToUserId || '',
  });
  const all = await profiles();
  return { ...toStaff(res.user, all), permissions: [], referralCode: null };
});
on('PATCH', /^admin\/staff\/([^/]+)$/, async (m, _q, body) => {
  const b = body as any;
  const patch: any = { id: m[1] };
  if (b.fullName !== undefined) patch.full_name = b.fullName;
  if (b.employeeId !== undefined) patch.employee_id = b.employeeId;
  if (b.phoneNumber !== undefined) patch.mobile = b.phoneNumber;
  if (b.teamRole !== undefined) patch.title = TITLE_OF_ROLE[b.teamRole] ?? 'Team Member';
  if (b.reportsToUserId !== undefined) patch.reports_to = b.reportsToUserId || '';
  if (b.roleId !== undefined) {
    if (b.roleId === 'ls_admin') patch.role = 'super_admin';
    else { patch.role = 'member'; patch.team = FROM_STAFF[b.roleId]; }
  }
  await ls().api('/api/users', 'PATCH', patch);
  const all = await profiles();
  return toStaff(all.find((x) => x.id === m[1])!, all);
});
on('POST', /^admin\/staff\/([^/]+)\/reset-password$/, async (m, _q, body) => {
  const pw = (body as any)?.password;
  if (!pw) throw new Error('Type the new password. The training site cannot email one.');
  await ls().api('/api/users', 'PATCH', { id: m[1], password: pw });
  return { success: true, emailedTo: null, generated: false };
});
// Remove = deactivate in training (the login stops working; loads keep their history).
on('DELETE', /^admin\/staff\/([^/]+)$/, async (m) => {
  await ls().api('/api/users', 'PATCH', { id: m[1], active: false });
  return {};
});

// ── Blacklist (masters, type 'blacklist') ─────────────────────────────────
type Master = { type: string; key: string; data: any };
const compact = (v: string) => String(v || '').replace(/[^a-z0-9]/gi, '').toUpperCase();
const digits = (v: string) => String(v || '').replace(/\D/g, '').slice(-10);
const panOf = (gstin?: string | null) => (gstin && gstin.length >= 12 ? gstin.slice(2, 12).toUpperCase() : null);

async function masters(types: string[]): Promise<Master[]> {
  return rows(sb().from('masters').select('type,key,data').in('type', types));
}
async function saveMaster(type: string, key: string, data: any) {
  const { error } = await sb().from('masters').upsert({ type, key, data }, { onConflict: 'type,key' });
  if (error) throw new Error(error.message);
}
function identifiersOf(type: BlacklistPartyType, d: any) {
  if (type === 'driver') return { phones: d.mobile ? [digits(d.mobile)] : [], dlNo: d.dl_no ? compact(d.dl_no) : null };
  return { gstin: d.gstin || null, pan: (d.pan || panOf(d.gstin) || null) && String(d.pan || panOf(d.gstin)).toUpperCase(), phones: d.mobile ? [digits(d.mobile)] : [] };
}
function detailOf(type: BlacklistPartyType, d: any) {
  if (type === 'shipper') return [d.city, d.gstin].filter(Boolean).join(' · ');
  if (type === 'broker') return [d.base, d.contact_name].filter(Boolean).join(' · ');
  return [d.broker_name, d.licence_class].filter(Boolean).join(' · ');
}
// Old entries (from the first training Super Admin) carry party_type/party_key/by_name/date.
function toEntry(m: Master, all: Master[]): BlacklistEntry {
  const d = m.data;
  if (d.partyType) return { ...d, id: m.key };
  const party = all.find((x) => x.type === d.party_type && x.key === d.party_key);
  return {
    id: m.key, partyType: d.party_type, partyId: d.party_key ?? null, name: d.name, detail: d.detail || '',
    identifiers: party ? identifiersOf(d.party_type, party.data) : { phones: [] },
    reasonCode: String(d.reason || '').split(' — ')[0] || 'Other', reason: String(d.reason || '').split(' — ').slice(1).join(' — ') || d.reason || '',
    blacklistedBy: d.by_name || '', blacklistedAt: d.date ? new Date(d.date).toISOString() : new Date().toISOString(),
    status: d.status === 'lifted' ? 'lifted' : 'blacklisted', liftReason: d.lift_reason ?? null, liftedBy: d.lifted_by ?? null, liftedAt: d.lifted_at ?? null,
    catches: d.catches ?? [],
  };
}
const OPEN_TEAMS = ['tracking', 'ap', 'ar'];
async function openLoads(): Promise<any[]> {
  return rows(sb().from('loads').select('load_ref,stage,team,shipper_name,lane,data').in('team', OPEN_TEAMS));
}
const asOpen = (l: any): BlacklistOpenLoad => ({ ref: l.load_ref, route: l.lane || '', stage: l.data?.summary?.stage_label || l.stage });
function loadsFor(type: BlacklistPartyType, d: any, loads: any[]) {
  return loads.filter((l) => {
    const s = l.data?.summary || {};
    if (type === 'shipper') return (l.shipper_name || '').toLowerCase() === String(d.name || '').toLowerCase();
    if (type === 'broker') return (s.carrier || '').toLowerCase() === String(d.name || '').toLowerCase();
    if (type === 'driver') return (s.driver || '').toLowerCase() === String(d.name || '').toLowerCase();
    return compact(s.truck) === compact(d.number);
  }).map(asOpen);
}

on('GET', /^loadsmart-ops\/blacklist$/, async () => {
  const all = await masters(['blacklist', 'shipper', 'broker', 'driver']);
  const items = all.filter((m) => m.type === 'blacklist').map((m) => toEntry(m, all))
    .sort((a, b) => b.blacklistedAt.localeCompare(a.blacklistedAt));
  const on_ = items.filter((e) => e.status === 'blacklisted');
  const n = (t: string) => on_.filter((e) => e.partyType === t).length;
  return { items, counts: { all: on_.length, shipper: n('shipper'), broker: n('broker'), driver: n('driver'), truck: n('truck'), lifted: items.length - on_.length } };
});
on('GET', /^loadsmart-ops\/blacklist\/reason-codes$/, async () => {
  const s = (await masters(['settings']))[0]?.data;
  return s?.reason_codes?.blacklist ?? REASON_CODES;
});
on('GET', /^loadsmart-ops\/blacklist\/candidates$/, async (_m, q) => {
  const type = q.get('type') as BlacklistPartyType;
  const [all, loads] = await Promise.all([masters([type]), openLoads()]);
  return all.filter((m) => m.data.status !== 'blacklisted').map<BlacklistCandidate>((m) => ({
    id: m.key, partyType: type, name: m.data.name, detail: detailOf(type, m.data),
    identifiers: identifiersOf(type, m.data), openLoads: loadsFor(type, m.data, loads),
  })).sort((a, b) => a.name.localeCompare(b.name));
});
on('GET', /^loadsmart-ops\/blacklist\/truck$/, async (_m, q) => {
  const number = q.get('number') || '';
  const loads = await openLoads();
  return { id: compact(number), partyType: 'truck', name: number, detail: 'Truck', identifiers: { phones: [], vehicles: [number] }, openLoads: loadsFor('truck', { number }, loads) };
});
on('POST', /^loadsmart-ops\/blacklist$/, async (_m, _q, body) => {
  const b = body as CreateBlacklistBody;
  const me = await currentProfile();
  const [all, loads] = await Promise.all([masters(['blacklist', b.partyType === 'truck' ? 'blacklist' : b.partyType]), openLoads()]);
  const active = all.filter((m) => m.type === 'blacklist').map((m) => toEntry(m, all)).filter((e) => e.status === 'blacklisted');
  let name: string, detail: string, identifiers: BlacklistEntry['identifiers'], open: BlacklistOpenLoad[], party: Master | undefined;
  if (b.partyType === 'truck') {
    const n = b.truckNumber || '';
    if (active.some((e) => e.partyType === 'truck' && compact(e.name) === compact(n))) throw new Error('This truck is already blacklisted.');
    name = n; detail = 'Truck · added by Super Admin'; identifiers = { phones: [], vehicles: [n] }; open = loadsFor('truck', { number: n }, loads);
  } else {
    party = all.find((m) => m.type === b.partyType && m.key === b.partyId);
    if (!party) throw new Error('That party was not found.');
    if (active.some((e) => e.partyType === b.partyType && e.partyId === b.partyId)) throw new Error('Already blacklisted.');
    name = party.data.name; detail = detailOf(b.partyType, party.data); identifiers = identifiersOf(b.partyType, party.data);
    open = loadsFor(b.partyType, party.data, loads);
  }
  if (open.length) throw new Error(`On ${open.length} open load${open.length === 1 ? '' : 's'} (${open.map((l) => l.ref).join(', ')}). Try again once they close.`);
  const key = 'bl-' + Date.now().toString(36);
  const entry: BlacklistEntry & Record<string, unknown> = {
    id: key, partyType: b.partyType, partyId: b.partyId, name, detail, identifiers,
    reasonCode: b.reasonCode, reason: b.reason, blacklistedBy: me.full_name, blacklistedAt: new Date().toISOString(),
    status: 'blacklisted', catches: [],
    // Fields the older screens read.
    party_type: b.partyType, party_key: b.partyId, by_name: me.full_name, date: new Date().toISOString().slice(0, 10),
    prev_status: party?.data.status ?? null,
  };
  await saveMaster('blacklist', key, entry);
  if (party) await saveMaster(party.type, party.key, { ...party.data, status: 'blacklisted' });
  return entry;
});
on('POST', /^loadsmart-ops\/blacklist\/([^/]+)\/lift$/, async (m, _q, body) => {
  const me = await currentProfile();
  const all = await masters(['blacklist', 'shipper', 'broker', 'driver']);
  const row = all.find((x) => x.type === 'blacklist' && x.key === m[1]);
  if (!row) throw new Error('Not found');
  const e = toEntry(row, all);
  if (e.partyId) {
    const p = all.find((x) => x.type === e.partyType && x.key === e.partyId);
    const prev = row.data.prev_status && row.data.prev_status !== 'blacklisted' ? row.data.prev_status : e.partyType === 'driver' ? 'active' : 'approved';
    if (p) await saveMaster(p.type, p.key, { ...p.data, status: prev });
  }
  const now = new Date().toISOString(), why = (body as any).reason;
  const data = { ...row.data, ...e, status: 'lifted', liftReason: why, liftedBy: me.full_name, liftedAt: now, lift_reason: why, lifted_by: me.full_name, lifted_at: now };
  await saveMaster('blacklist', row.key, data);
  return data;
});

// ── All Loads (read only, from the training loads) ───────────────────────
const TRACK_STATUS: Record<string, string> = { assigned: 'truck_assigned', tl: 'in_transit_loading', rl: 'reached_loading', loaded: 'loaded', tu: 'in_transit_unloading', ru: 'reached_unloading', dwo: 'delivered_ok', dwi: 'delivered_with_issues' };
function statusOf(l: any): string {
  if (l.team === 'closed') return 'closed';
  const ap = l.data?.ap;
  if (l.team === 'ap' && ap && /paid/i.test(String(l.data?.summary?.ap_status || ''))) return 'payment';
  if (TRACK_STATUS[l.stage]) return TRACK_STATUS[l.stage];
  if (l.stage === 'lost') return 'cancelled';
  if (['collecting', 'withshipper', 'negotiating', 'truck', 'memo', 'accepted'].includes(l.stage)) return 'bids_received';
  return 'created';
}
const num = (v: any) => (v == null || v === '' || isNaN(Number(v)) ? null : Number(v));
const when = (v: any) => {
  if (!v) return null;
  const d = new Date(String(v).replace(' ', 'T'));
  return isNaN(+d) ? null : d.toISOString();
};
let staffNames: Record<string, string> = {};
async function loadRows(): Promise<any[]> {
  const [ld, pf] = await Promise.all([rows(sb().from('loads').select('*').order('created_at', { ascending: false })), profiles()]);
  staffNames = Object.fromEntries(pf.map((p) => [p.id, p.full_name]));
  return ld;
}
function toItem(l: any) {
  const b = l.data?.base || {}, s = l.data?.summary || {}, t = l.data?.tracking || {};
  const sp = num(s.shipper_price ?? b.sprice), cp = num(s.carrier_price);
  const status = statusOf(l);
  return {
    loadId: l.id, code: l.load_ref,
    shipper: { tenantId: b.shipper_key || l.shipper_name || '', name: l.shipper_name || b.shipper || null },
    route: { fromCity: b.from?.city || t.from?.city || (l.lane || '').split(/\s*[→⇢-]\s*/)[0] || null, toCity: b.to?.city || t.to?.city || (l.lane || '').split(/\s*[→⇢-]\s*/)[1] || null },
    loadingAt: when(b.report_at) ?? l.created_at,
    truck: { vehicleNumber: s.truck || null, driverName: s.driver || null, carrier: s.carrier || null },
    movement: { status, since: l.updated_at || l.created_at },
    money: sp != null || cp != null ? { shipperFreight: sp, carrierFreight: cp, margin: sp != null && cp != null ? sp - cp : null, marginPercent: sp && cp != null ? Math.round(((sp - cp) / sp) * 1000) / 10 : null } : {},
    carrierAdvance: t.advance ? (t.advance.status === 'paid' ? 'paid' : 'due') : undefined,
    owners: { placement: staffNames[l.placement_owner] || null, tracking: staffNames[l.tracking_owner] || null },
    team: l.team,
  };
}
on('GET', /^loadsmart-ops\/all-loads$/, async (_m, q) => {
  const all = (await loadRows()).map(toItem).filter((x) => x.movement.status !== 'cancelled');
  const want = q.getAll('status'), s = (q.get('q') || '').toLowerCase();
  const items = all.filter((x) => (!want.length || want.includes(x.movement.status)) &&
    (!s || [x.code, x.shipper.name, x.truck.vehicleNumber, x.truck.driverName, x.route.fromCity, x.route.toCity].join(' ').toLowerCase().includes(s)));
  const counts: Record<string, number> = {};
  for (const x of all) counts[x.movement.status] = (counts[x.movement.status] || 0) + 1;
  const page = Number(q.get('page') || 1), limit = Number(q.get('limit') || 500);
  return { total: items.length, counts, page, limit, items: items.slice((page - 1) * limit, page * limit) };
});
on('GET', /^loadsmart-ops\/all-loads\/([^/]+)$/, async (m) => {
  const ld = await loadRows();
  const l = ld.find((x) => x.id === m[1]);
  if (!l) throw new Error('Load not found');
  const it = toItem(l), b = l.data?.base || {}, s = l.data?.summary || {}, t = l.data?.tracking || {};
  const acts = await rows(sb().from('activity').select('*').eq('load_id', l.id).order('at', { ascending: false }).limit(20));
  const ms: any[] = [{ stage: 'created', enteredAt: l.created_at, by: null, channel: null }];
  if (s.best_bid || ['collecting', 'withshipper', 'negotiating', 'truck', 'memo'].includes(l.stage)) ms.push({ stage: 'bids_received', enteredAt: l.created_at, by: null, channel: null });
  for (const j of t.journey || []) if (TRACK_STATUS[j.stage]) ms.push({ stage: TRACK_STATUS[j.stage], enteredAt: when(j.at) ?? l.updated_at, by: j.by || null, channel: null });
  if (it.movement.status === 'payment' || it.movement.status === 'closed') ms.push({ stage: it.movement.status, enteredAt: l.updated_at, by: null, channel: null });
  const milestones = ms.map((x, i) => ({ ...x, exitedAt: i < ms.length - 1 ? ms[i + 1].enteredAt : null }));
  const contact = (n?: string | null, p?: string | null) => (n ? { name: n, phone: p || null } : null);
  const staff = (id?: string | null) => (id ? { id, name: staffNames[id] || '—', phone: null } : null);
  return {
    load: { id: l.id, code: l.load_ref, status: it.movement.status, route: l.lane || '', source: b.from ?? null, destination: b.to ?? null, loadingAt: it.loadingAt },
    team: l.team, milestones,
    money: { ...it.money, carrierAdvance: it.carrierAdvance },
    goods: { commodity: b.material || b.title || null, weightTonnes: b.weight ?? null, packaging: b.packaging ?? null, invoiceNumber: null, ewayBillNumber: null, ewayBillExpiresAt: null, ewayBillAtRisk: false, elrNumber: t.lr ?? null },
    documents: [], charges: [],
    people: {
      driver: { name: s.driver || null, phone: t.driver?.phone || null, licenceNumber: t.driver?.dl || null },
      truck: { vehicleNumber: s.truck || null },
      carrier: contact(s.carrier), truckerSales: null,
      shipper: { name: l.shipper_name || null, contactName: b.contact?.name ?? null, contactPhone: b.contact?.phone ?? null },
      shipperSales: null, placement: staff(l.placement_owner), tracking: staff(l.tracking_owner),
    },
    latestEvents: acts.map((a: any) => ({ id: String(a.id), action: a.summary, fromValue: null, toValue: null, createdAt: a.at, actorName: staffNames[a.actor] || null })),
    tracking: { simConsent: null, position: null, eta: null },
  };
});
