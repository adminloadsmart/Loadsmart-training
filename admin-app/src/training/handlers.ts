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
