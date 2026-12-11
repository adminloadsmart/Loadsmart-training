// The training site's shared login layer (public/js/ls.js), loaded by the page before the app.
/* eslint-disable @typescript-eslint/no-explicit-any */
export type LsProfile = {
  id: string; username: string; full_name: string; role: 'super_admin' | 'member'; team: string | null;
  active: boolean; employee_id?: string | null; mobile?: string | null; title?: string | null;
  reports_to?: string | null; works_on?: string | null; last_active_at?: string | null; created_at: string;
};
export const LIVE = process.env.NEXT_PUBLIC_TRAINING_LIVE === '1';
export const ls = (): any => (typeof window !== 'undefined' ? (window as any).LS : null);
export const sb = (): any => ls().sb;

let me: LsProfile | null = null;
export async function currentProfile(): Promise<LsProfile> {
  if (me) return me;
  const p = (await ls().getProfile()) as LsProfile | null;
  if (!p || !p.active) {
    location.replace('/?next=' + encodeURIComponent(location.pathname));
    throw new Error('Not signed in');
  }
  if (p.role !== 'super_admin') {
    location.replace('/home.html');
    throw new Error('Super Admin only');
  }
  me = p;
  sb().rpc('touch_me').then(() => {});
  return p;
}
export async function rows<T = any>(q: Promise<{ data: T[] | null; error: any }>): Promise<T[]> {
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return data ?? [];
}
