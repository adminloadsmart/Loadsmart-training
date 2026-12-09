// Mock Vahan (truck registration checks) for training.
// GET /api/vahan?rc=PB10AB1234
// Result depends on the last digit of the truck number:
//   1–7 all clear · 8 insurance expired · 9 no record (service down) · 0 body type mismatch
import { json, fail } from '../../lib/sb.js';

const day = (offsetDays) => {
  const d = new Date(Date.now() + offsetDays * 864e5);
  return d.toISOString().slice(0, 10);
};

export async function onRequestGet({ request }) {
  const rc = (new URL(request.url).searchParams.get('rc') || '').toUpperCase().replace(/[\s-]/g, '');
  if (!/^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{1,4}$/.test(rc)) return fail('Enter a valid truck number, for example PB10AB1234.');
  await new Promise((r) => setTimeout(r, 600)); // feel like a real call
  const last = Number(rc.slice(-1));
  const fetched_at = new Date().toISOString();

  if (last === 9) {
    return json({ rc, status: 'no_record', message: 'Vahan returned no record. Verify by hand with a note.', fetched_at });
  }
  const owners = ['Gurpreet Singh Transport', 'Sharma Roadlines', 'Rajput Carriers', 'Balaji Logistics', 'Shree Ganesh Transport', 'Malwa Goods Carrier', 'Jai Hind Roadways'];
  const ok = (name, validTill) => ({ name, status: 'valid', valid_till: validTill });
  const checks = [
    { ...ok('RC', day(3650)), owner: owners[last % owners.length] },
    ok('Fitness', day(220)),
    last === 8 ? { name: 'Insurance', status: 'expired', valid_till: day(-12) } : ok('Insurance', day(160)),
    ok('PUCC', day(95)),
    ok('National permit', day(400)),
    ok('Road tax', day(300)),
  ];
  return json({
    rc,
    status: last === 8 || last === 0 ? 'failed' : 'ok',
    body_type: last === 0 ? 'Open body' : 'Container (closed body)',
    body_type_matches: last !== 0,
    gross_vehicle_weight_kg: [16200, 18500, 25000, 28000, 31000, 35000, 40000, 49000, 55000, 18500][last],
    checks,
    fetched_at,
  });
}
