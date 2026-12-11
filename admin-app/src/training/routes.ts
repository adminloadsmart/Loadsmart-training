import '@/training/handlers';
import '@/training/live-loader';
import { table } from '@/training/registry';

// Later registrations win, so the live training store can override the samples.
export async function handle(method: string, path: string, q: URLSearchParams, body: unknown) {
  for (const [m, re, h] of table) {
    if (m !== method) continue;
    const hit = path.match(re);
    if (hit) return h(hit, q, body);
  }
  return undefined;
}
