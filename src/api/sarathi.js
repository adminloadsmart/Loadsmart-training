// Mock Sarathi (driving licence check) for training.
// GET /api/sarathi?dl=PB1020190012345&dob=1990-05-12&gvw=25000
// Result depends on the last digit of the DL number:
//   1–7 valid, class fits · 8 DL expired · 9 class does not fit the truck · 0 no record
import { json, fail } from '../../lib/sb.js';

const day = (offsetDays) => new Date(Date.now() + offsetDays * 864e5).toISOString().slice(0, 10);

export async function onRequestGet({ request }) {
  const q = new URL(request.url).searchParams;
  const dl = (q.get('dl') || '').toUpperCase().replace(/[\s-]/g, '');
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{6,14}$/.test(dl)) return fail('Enter a valid DL number, for example PB1020190012345.');
  await new Promise((r) => setTimeout(r, 600));
  const last = Number(dl.slice(-1));
  const fetched_at = new Date().toISOString();
  if (last === 0) return json({ dl, status: 'no_record', message: 'Sarathi returned no record. Verify by hand with a note.', fetched_at });

  const names = ['Harpreet Singh', 'Ramesh Kumar', 'Sukhwinder Singh', 'Mohd. Arif', 'Rajesh Yadav', 'Baldev Raj', 'Manoj Gurjar', 'Kuldeep Singh', 'Anil Meena'];
  const expired = last === 8;
  const classFits = last !== 9;
  return json({
    dl,
    status: expired || !classFits ? 'failed' : 'ok',
    name: names[last - 1],
    dob: q.get('dob') || null,
    licence_class: classFits ? 'TRANS (HGMV)' : 'LMV',
    valid_till: expired ? day(-40) : day(900),
    dl_status: expired ? 'expired' : 'active',
    class_fits_truck: classFits,
    fetched_at,
  });
}
