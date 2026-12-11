/* ---------- Approval detail ---------- */
const STEPS = [['Submitted', ''], ['Document verification', 'desk · verifier'], ['Handover', 'agent picked'], ['Physical KYC', 'field agent'], ['Back to source', 'source verifier'], ['Final approval', 'source verifier only'], ['Live', 'org active']];
function stepper(a) {
  const now = stepNow(a), denied = a.stage === 'denied', held = a.stage === 'hold';
  return '<section class="rounded-xl border border-border bg-card px-7 py-6"><ol class="flex items-start">' + STEPS.map((s, i) => {
    const n = i + 1, done = n < now || (n === 1), cur = n === now && !done;
    let dot, label, sub;
    if (done) { dot = 'bg-success text-success-foreground ring-success'; label = 'text-foreground'; sub = '<span class="text-[12px] text-muted-foreground">' + (a.t[n] ? fDT(a.t[n]) : 'done') + '</span>'; }
    else if (cur && denied) { dot = 'bg-card text-destructive ring-destructive'; label = 'text-foreground'; sub = '<span class="text-[12px] text-destructive">denied here</span>'; }
    else if (cur && held) { dot = 'bg-card text-blue-600 ring-blue-500'; label = 'text-foreground'; sub = '<span class="text-[12px] text-blue-600">on hold</span>'; }
    else if (cur) { dot = 'bg-card text-primary ring-primary'; label = 'text-foreground'; sub = '<span class="text-[12px] text-primary">' + s[1] + '</span>'; }
    else { dot = 'bg-card text-muted-foreground ring-border'; label = 'text-muted-foreground'; sub = '<span class="text-[12px] text-muted-foreground">' + s[1] + '</span>'; }
    return '<li class="flex flex-1 items-start last:flex-none"><div class="flex w-full flex-col items-center gap-2 text-center"><span class="flex h-9 w-9 items-center justify-center rounded-full text-[14px] font-semibold ring-2 ' + dot + '">' + (done ? I('check', 'h-4 w-4') : n) + '</span><span class="text-[14px] font-semibold ' + label + '">' + s[0] + '</span>' + sub + '</div>' +
      (n < 7 ? '<span aria-hidden="true" class="mt-[18px] h-0.5 w-full min-w-6 flex-1 ' + (n < now ? 'bg-success' : 'bg-border') + '"></span>' : '') + '</li>';
  }).join('') + '</ol></section>';
}
function docState(a) {
  const v = a.docs.filter(d => d.state === 'valid').length;
  return { all: v === a.docs.length, invalid: a.docs.filter(d => d.state === 'invalid'), requested: a.docs.filter(d => d.state === 'requested') };
}
function banner(a) {
  const ds = docState(a);
  const dis = t => '<button type="button" disabled class="h-11 rounded-lg px-5 text-[15px] font-medium transition-colors cursor-not-allowed border border-border bg-card text-muted-foreground opacity-60">' + t + '</button>';
  const pri = (t, act) => '<button type="button" data-act="' + act + '" class="h-11 rounded-lg bg-primary px-5 text-[15px] font-semibold text-primary-foreground transition-opacity hover:opacity-90">' + t + '</button>';
  const out = (t, act) => '<button type="button" data-act="' + act + '" class="h-11 rounded-lg border border-border bg-card px-5 text-[15px] font-medium text-foreground transition-colors hover:bg-muted">' + t + '</button>';
  let b, h, p, btn;
  const s = a.stage;
  if (s === 'live') { b = 'border-l-success'; h = 'Live — ' + a.company + ' can post loads'; p = 'Approved ' + fDT(a.liveAt) + ' by ' + a.claimedBy + '. They can log in, and the Approval team can post loads for them.'; btn = pri('Post a load for them', 'postFor'); }
  else if (s === 'denied') { b = 'border-l-destructive'; h = 'Platform access denied'; p = a.denyReason.reason + (a.denyReason.note ? ' — ' + a.denyReason.note : '') + ' · ' + fDT(a.denyReason.at); btn = out('Reopen application', 'reopen'); }
  else if (s === 'hold') { b = 'border-l-blue-500'; h = 'On hold — ' + a.holdReason.reason; p = (a.holdReason.note ? a.holdReason.note + ' · ' : '') + 'Put on hold by ' + a.holdReason.by + ', ' + ago(a.holdReason.at) + '. Nothing moves until it is resumed.'; btn = pri('Resume', 'resume'); }
  else if (!a.claimedBy) { b = 'border-l-warning'; h = 'Claim this application'; p = 'Nobody is on it yet. Claim it to start document verification — it moves to My Shippers.'; btn = pri('Claim', 'claim'); }
  else if (s === 'reupload') { b = 'border-l-warning'; h = 'Waiting on the shipper to replace documents'; p = 'Asked ' + ago(a.requestedAt) + ': ' + ds.requested.map(d => d.name).join(', ') + '. Sent on WhatsApp and in-app to ' + a.name + ' · ' + a.phone + '. When it comes back on WhatsApp, upload it here.'; btn = '<div class="flex flex-wrap gap-2">' + out('Send reminder', 'remind') + pri('Upload replacement', 'upload') + '</div>'; }
  else if (s === 'physical') { b = 'border-l-primary'; h = 'With ' + a.agent + ' for Physical KYC'; p = 'Visit planned for ' + (a.visitOn ? fDate(a.visitOn) : 'the next working day') + '. It comes back to ' + a.claimedBy + ' for final approval once the field report is in.'; btn = pri('Record visit result', 'physical'); }
  else if (s === 'source') {
    const ok = a.physical.result === 'Passed';
    b = ok ? 'border-l-success' : 'border-l-destructive'; h = 'Physical KYC ' + (ok ? 'passed' : 'failed') + ' — back with ' + (a.claimedBy === ME ? 'you' : a.claimedBy); p = a.agent + ': “' + a.physical.remarks + '” · ' + fDT(a.physical.at);
    btn = ok ? pri('Accept field report', 'acceptReport') : out('Send for another visit', 'handover');
  }
  else if (s === 'final') { b = 'border-l-success'; h = 'Final approval is ' + (a.claimedBy === ME ? 'yours' : a.claimedBy + '’s'); p = 'Fill Added by Loadsmart and the accounts contact, then approve under Decision.'; btn = out('Go to decision', 'toDecision'); }
  else if (a.onlineDone) { b = 'border-l-primary'; h = 'Hand over to Physical KYC'; p = 'Document verification is done. Pick the field agent who visits the premises.'; btn = pri('Hand over to Physical KYC', 'handover'); }
  else if (ds.invalid.length) { b = 'border-l-destructive'; h = 'Some documents are invalid'; p = 'Ask the shipper to replace just those — the valid ones stay as they are.'; btn = dis('Hand over to Physical KYC'); }
  else if (ds.all) { b = 'border-l-warning'; h = 'Complete document verification'; p = 'All documents are valid — complete document verification to unlock handover.'; btn = dis('Hand over to Physical KYC'); }
  else { b = 'border-l-warning'; h = 'Complete document verification'; p = 'Mark each document valid or invalid. Handover unlocks once document verification is complete.'; btn = dis('Hand over to Physical KYC'); }
  return '<section class="rounded-xl border border-border bg-card flex flex-wrap items-center justify-between gap-4 border-l-4 ' + b + ' px-6 py-5"><div class="min-w-0 flex-1"><h2 class="text-[16px] font-semibold text-foreground">' + esc(h) + '</h2><p class="mt-0.5 text-[14px] text-muted-foreground">' + esc(p) + '</p></div>' + btn + '</section>';
}
function infoRow(label, value, copy) {
  return '<div class="grid grid-cols-[150px_1fr] items-start gap-3 py-2"><span class="text-[14px] font-semibold text-foreground">' + label + '</span><span class="flex items-start gap-2 text-[14px] leading-snug text-muted-foreground">' + esc(value) +
    (copy ? '<button type="button" aria-label="Copy ' + label + '" data-act="copy" data-arg="' + esc(value) + '" data-label="' + label + '" class="mt-0.5 shrink-0 text-muted-foreground transition-colors hover:text-foreground">' + I('copy', 'h-3.5 w-3.5') + '</button>' : '') + '</span></div>';
}
function companyCard(a) {
  const st = statusOf(a);
  return '<section class="rounded-xl border border-border bg-card px-7 py-6"><div class="flex items-start justify-between gap-4"><h2 class="font-poppins text-[19px] font-semibold text-foreground">' + esc(a.company) + '</h2>' + pill(st[0], st[1]) + '</div>' +
    '<div class="mt-4 divide-y divide-border/70">' + infoRow('Name', a.name) + infoRow('Phone', a.phone, 1) + infoRow('Email', a.email, 1) + infoRow('City', a.city) + infoRow('Own Fleet', a.fleet ? 'Yes' : 'No') + infoRow('GST Certificate', a.gstin, 1) + infoRow('GST legal name', a.gstLegal || '–') + infoRow('Operational Address', a.address) + '</div>' +
    referralBlock(a) + '</section>';
}
/* Claim sits in the top bar, so the card ends with the referral: code you can copy, and the salesperson to call. */
function referralBlock(a) {
  const r = a.referral;
  const copyBtn = (v, label) => '<button type="button" aria-label="Copy ' + label + '" data-act="copy" data-arg="' + esc(v) + '" data-label="' + label + '" class="flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-[12px] font-medium text-foreground transition-colors hover:bg-muted">' + I('copy', 'h-3.5 w-3.5') + 'Copy</button>';
  if (!r) return '<div class="mt-5 rounded-xl border border-border"><div class="flex items-center justify-between gap-3 px-4 py-3"><span class="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">Referral</span>' + pill('amber', 'No referral') + '</div>' +
    '<p class="border-t border-border bg-warning/10 px-4 py-3 text-[13px] text-foreground">No referral code. The lead may be allotted to the offline verification team.</p></div>';
  return '<div class="mt-5 rounded-xl border border-border"><div class="flex items-center justify-between gap-3 px-4 py-3"><span class="text-[12px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">Referral</span>' + pill('green', 'Referred by sales') + '</div>' +
    '<div class="flex items-center justify-between gap-3 border-t border-border px-4 py-3"><div class="min-w-0"><p class="text-[12px] text-muted-foreground">Referral code</p><p class="mt-0.5 font-mono text-[16px] font-semibold tracking-[0.06em] text-foreground">' + esc(r.code) + '</p></div>' + copyBtn(r.code, 'Referral code') + '</div>' +
    '<div class="flex items-center gap-3 border-t border-border bg-muted/40 px-4 py-3"><span class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-secondary text-[13px] font-semibold text-secondary-foreground">' + esc(initials(r.by)) + '</span><div class="min-w-0 flex-1"><p class="text-[14px] font-semibold text-foreground">' + esc(r.by) + '</p><p class="text-[13px] text-muted-foreground">Shipper sales' + (r.phone ? ' · <span class="font-semibold text-foreground">' + esc(r.phone) + '</span>' : '') + '</p></div>' +
    (r.phone ? copyBtn(r.phone, 'Salesperson mobile') : '') + '</div></div>';
}
function docsCard(a) {
  const ds = docState(a);
  const locked = !a.claimedBy || a.stage !== 'desk' || a.onlineDone;
  const head = ds.all ? pill('green', 'Valid') : ds.requested.length ? pill('orange', 'Replacement asked') : ds.invalid.length ? pill('red', 'Invalid') : pill('grey', 'In review');
  const ok = gstMatch(a);
  const gstNote = '<div class="mt-4 rounded-lg ' + (ok ? 'bg-success/10' : 'bg-warning/10') + ' px-4 py-3"><p class="flex items-center gap-2 text-[14px] font-semibold text-foreground"><span class="h-1.5 w-1.5 rounded-full ' + (ok ? 'bg-success' : 'bg-warning') + '"></span>GST API · ' + (ok ? 'name matches' : 'name does not match') + '</p>' +
    '<p class="mt-1 pl-3.5 text-[13px] text-muted-foreground">Onboarding name “' + esc(a.company) + '” · GST legal name “' + esc(a.gstLegal || '–') + '”. ' + (ok ? 'The GST certificate is verified automatically.' : 'The shipper uploaded the certificate — check it by hand.') + '</p></div>';
  const items = a.docs.map((d, i) => {
    const dot = { valid: 'bg-success', invalid: 'bg-destructive', requested: 'bg-warning', reuploaded: 'bg-primary', pending: 'bg-muted-foreground/60' }[d.state];
    const sub = d.state === 'invalid' ? 'Invalid · ' + d.reason : d.state === 'requested' ? 'Replacement asked ' + ago(a.requestedAt) + ' · ' + d.reason : d.state === 'reuploaded' ? 'Re-uploaded ' + ago(d.at) + ' · needs review' : d.sub;
    const vOn = d.state === 'valid', xOn = d.state === 'invalid';
    const btns = d.auto ? '<span class="flex h-9 items-center gap-1.5 rounded-md bg-success/10 px-4 text-[13px] font-semibold text-success">' + I('check', 'h-3.5 w-3.5') + 'Auto-verified</span>'
      : d.state === 'requested' ? '<span class="flex h-9 items-center rounded-md bg-warning/10 px-4 text-[13px] font-semibold text-foreground">Awaiting re-upload</span>' :
      '<button type="button" ' + (locked ? 'disabled title="' + (!a.claimedBy ? 'Claim the application first' : 'Document verification is closed') + '"' : '') + ' data-act="docValid" data-arg="' + i + '" class="h-9 rounded-md px-4 text-[14px] font-medium transition-colors disabled:opacity-50 ' + (vOn ? 'bg-success text-success-foreground' : 'border border-success/40 text-success hover:bg-success/10') + '">Valid</button>' +
      '<button type="button" ' + (locked ? 'disabled' : '') + ' data-act="docInvalid" data-arg="' + i + '" class="h-9 rounded-md px-4 text-[14px] font-medium transition-colors disabled:opacity-50 ' + (xOn ? 'bg-destructive text-destructive-foreground' : 'border border-destructive/40 text-destructive hover:bg-destructive/10') + '">Invalid</button>';
    return '<li class="flex items-start gap-3"><span aria-hidden="true" class="mt-8 h-2 w-2 shrink-0 rounded-full ' + dot + '"></span><div class="flex min-w-0 flex-1 items-center gap-4 rounded-xl border border-border px-4 py-3.5"><span class="flex h-14 w-20 shrink-0 items-center justify-center rounded-md border border-border bg-muted/60">' + I('file-text', 'h-5 w-5 text-muted-foreground') + '</span><div class="min-w-0 flex-1"><p class="text-[15px] font-semibold text-foreground">' + esc(d.name) + '</p><p class="truncate text-[13px] ' + (d.state === 'invalid' ? 'text-destructive' : 'text-muted-foreground') + '">' + esc(sub) + '</p><button type="button" data-act="viewDoc" data-arg="' + i + '" class="mt-0.5 flex items-center gap-1 text-[13px] font-medium text-primary hover:underline">view upload' + I('arrow-right', 'h-3 w-3') + '</button></div><div class="flex shrink-0 gap-2">' + btns + '</div></div></li>';
  }).join('');
  const off = (t) => '<button type="button" disabled class="flex h-12 w-full items-center justify-center gap-2 rounded-lg text-[15px] font-semibold transition-colors cursor-not-allowed bg-primary/35 text-primary-foreground">' + t + I('arrow-right', 'h-4 w-4') + '</button>';
  let cta, note;
  if (a.onlineDone) { cta = '<button type="button" disabled class="flex h-12 w-full items-center justify-center gap-2 rounded-lg text-[15px] font-semibold transition-colors bg-success/15 text-success">' + I('check', 'h-4 w-4') + 'Document verification completed</button>'; note = 'Completed ' + (a.t[2] ? fDT(a.t[2]) : ''); }
  else if (!a.claimedBy) { cta = off('Document verification'); note = 'Claim the application to start reviewing documents.'; }
  else if (a.stage === 'reupload') { cta = off('Document verification'); note = 'Waiting for the replacement documents.'; }
  else if (a.stage !== 'desk') { cta = off('Document verification'); note = 'Resume the application to continue.'; }
  else if (ds.invalid.length) { const n = ds.invalid.length; cta = '<button type="button" data-act="replace" class="flex h-12 w-full items-center justify-center gap-2 rounded-lg text-[15px] font-semibold transition-colors bg-destructive text-destructive-foreground hover:opacity-90">Ask shipper to replace ' + n + ' document' + (n > 1 ? 's' : '') + I('arrow-right', 'h-4 w-4') + '</button>'; note = 'Only the invalid ones are asked again.'; }
  else if (ds.all) { cta = '<button type="button" data-act="onlineDone" class="flex h-12 w-full items-center justify-center gap-2 rounded-lg text-[15px] font-semibold transition-colors bg-primary text-primary-foreground hover:opacity-90">Document verification' + I('arrow-right', 'h-4 w-4') + '</button>'; note = 'Every document is valid. Complete it to unlock handover.'; }
  else { cta = off('Document verification'); note = 'Unlocks once every document above is marked valid.'; }
  return '<section class="rounded-xl border border-border bg-card flex flex-col px-7 py-6"><div class="flex items-start justify-between gap-4"><h2 class="max-w-[320px] font-poppins text-[19px] font-semibold leading-snug text-foreground">Document verification — each judged individually</h2>' + head + '</div>' + gstNote + '<ul class="mt-5 flex flex-col gap-3">' + items + '</ul><div class="mt-auto pt-6">' + cta + '<p class="mt-2 text-center text-[13px] text-muted-foreground">' + esc(note) + '</p></div></section>';
}
function assignCard(a) {
  let inner;
  if (a.agent) {
    const ag = AGENTS.find(x => x.name === a.agent) || { city: '' };
    inner = '<div class="mt-2 flex items-center gap-3 rounded-lg border border-border px-4 py-3.5"><span class="flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-[13px] font-semibold text-secondary-foreground">' + initials(a.agent) + '</span><div class="min-w-0 flex-1"><p class="text-[14px] font-semibold text-foreground">' + esc(a.agent) + '</p><p class="text-[13px] text-muted-foreground">Field agent · ' + esc(ag.city) + (a.t[3] ? ' · picked ' + fDT(a.t[3]) : '') + '</p></div>' +
      (a.stage === 'physical' ? '<button type="button" data-act="handover" class="text-[13px] font-medium text-primary hover:underline">Change</button>' : (a.physical ? pill(a.physical.result === 'Passed' ? 'green' : 'red', 'Visit ' + a.physical.result.toLowerCase()) : '')) + '</div>';
  } else {
    inner = '<div class="mt-2 rounded-lg border border-border bg-muted/40 px-4 py-3.5"><p class="flex items-center gap-2 text-[14px] text-muted-foreground"><span class="h-1.5 w-1.5 rounded-full bg-muted-foreground/60"></span>Picked from the dropdown at handover — after documents pass.</p></div>';
  }
  return '<section class="rounded-xl border border-border bg-card px-7 py-6"><div class="flex flex-wrap items-baseline justify-between gap-3"><h2 class="font-poppins text-[19px] font-semibold text-foreground">Role-wise assignment</h2><p class="text-[13px] text-muted-foreground">Owner can reassign anyone, on demand</p></div><p class="mt-4 text-[14px] font-semibold text-foreground">Physical KYC — field agent</p>' + inner + '<p class="mt-3 text-[13px] text-muted-foreground">Final approval moves with them — it always belongs to the source verifier' + (a.claimedBy ? ' (' + esc(a.claimedBy) + ')' : '') + '.</p></section>';
}
function field(label, inner, help) {
  return '<div><div class="flex flex-col gap-1.5"><label class="' + C.label + '">' + label + '</label>' + inner + '</div>' + (help ? '<p class="mt-1.5 text-[13px] ' + (help.err ? 'text-destructive' : 'text-muted-foreground') + '">' + esc(help.text) + '</p>' : '') + '</div>';
}
const REQ = ' <span class="font-bold text-destructive" aria-hidden="true">*</span>';
function billingCard(a) {
  const b = a.billing, e = a.err;
  const opts = ['3', '7', '10', '15', '30'].map(d => d + ' days from invoice receipt');
  const bad = k => e[k] ? ' border-destructive' : '';
  const errP = k => e[k] ? '<p class="mt-1.5 text-[13px] text-destructive">' + esc(e[k]) + '</p>' : '';
  return '<section id="billing" class="rounded-xl border border-border bg-card px-7 py-6"><div class="flex flex-wrap items-center justify-between gap-3"><h2 class="font-poppins text-[19px] font-semibold text-foreground">Added by Loadsmart</h2><span class="rounded-md bg-primary/10 px-3 py-1.5 text-[13px] font-semibold text-primary">Approval Fills These</span></div>' +
    '<div class="mt-5 grid grid-cols-1 gap-x-7 gap-y-5 lg:grid-cols-2">' +
    field('Shipper Advance' + REQ, '<div class="relative"><input id="b-advance" inputmode="numeric" placeholder="e.g. 80" aria-label="Shipper advance percentage" class="' + C.input + ' pr-10' + bad('advance') + '" value="' + esc(b.advance) + '" data-in="bill.advance"><span class="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-[14px] font-semibold text-muted-foreground">%</span></div>', e.advance ? { err: 1, text: e.advance } : { text: 'Numbers only. Due within 1 day of loading. Fills in on each load and can be edited per load.' }) +
    '<div><div class="flex flex-col gap-1.5"><label class="' + C.label + '" for="b-balance">Balance Due' + REQ + '</label><div class="relative"><select id="b-balance" aria-label="Balance due" class="' + C.input + ' appearance-none pr-10' + bad('balance') + '" data-in="bill.balance"><option value=""' + (b.balance ? '' : ' selected') + '>Pick the balance terms</option>' + opts.map(o => '<option value="' + o + '"' + (o === b.balance ? ' selected' : '') + '>' + o + '</option>').join('') + '</select>' + I('chevron-down', 'pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground') + '</div></div>' + errP('balance') + '</div>' +
    '<div><div class="flex flex-col gap-1.5"><span class="' + C.label + '">What have you worked on?' + REQ + '</span><div class="inline-flex w-fit rounded-lg border ' + (e.pod ? 'border-destructive' : 'border-border') + ' bg-muted/50 p-1">' + ['POD Image', 'Original POD'].map(o => '<button type="button" data-act="pod" data-arg="' + o + '" aria-pressed="' + (b.pod === o) + '" class="rounded-md px-5 py-2 text-[14px] transition-colors ' + (b.pod === o ? 'bg-card font-semibold text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground') + '">' + o + '</button>').join('') + '</div></div>' + errP('pod') + '</div>' +
    field('Loading Charges Shipper Pays' + REQ, '<input id="b-loading" placeholder="e.g. ₹9 per box, as per actual, will not pay" class="' + C.input + bad('loading') + '" value="' + esc(b.loading) + '" data-in="bill.loading">', e.loading ? { err: 1, text: e.loading } : { text: 'Free text. Tracking, Super Admin and Receivables see it.' }) +
    field('Unloading Charges Shipper Pays' + REQ, '<input id="b-unloading" placeholder="e.g. ₹9 per box, as per actual, will not pay" class="' + C.input + bad('unloading') + '" value="' + esc(b.unloading) + '" data-in="bill.unloading">', e.unloading ? { err: 1, text: e.unloading } : { text: 'Free text. Tracking, Super Admin and Receivables see it.' }) +
    '</div><div class="mt-5"><div class="flex flex-col gap-1.5"><label class="' + C.label + '" for="b-notes">Special Billing Instructions</label><textarea id="b-notes" rows="3" placeholder="e.g. Loading charges up to ₹2,000 are inside the rate; bill only the excess." class="' + C.textarea + '" data-in="bill.notes">' + esc(b.notes) + '</textarea></div></div></section>';
}
function accountsCard(a) {
  const c = a.accounts, e = a.err;
  const f = (k, label, extra) => '<div class="flex flex-col gap-1.5"><label class="' + C.label + '" for="ac-' + k + '">' + label + '</label><input id="ac-' + k + '" class="' + C.input + (e[k] ? ' border-destructive' : '') + '" ' + (extra || '') + ' value="' + esc(c[k]) + '" data-in="acc.' + k + '">' + (e[k] ? '<p class="' + C.err + '">' + esc(e[k]) + '</p>' : '') + '</div>';
  return '<section class="rounded-xl border border-border bg-card px-7 py-6"><h2 class="font-poppins text-[17px] font-semibold text-foreground">Accounts contact</h2><div class="mt-5 grid grid-cols-1 gap-x-7 gap-y-5 lg:grid-cols-2">' +
    f('name', 'Accounts contact name') + f('phone', 'Accounts phone', 'inputmode="tel"') + f('designation', 'Designation') + f('email', 'Accounts email', 'inputmode="email"') + '</div></section>';
}
function decisionCard(a) {
  const s = a.stage, active = ACTIVE.includes(s);
  const canApprove = s === 'final';
  let note = '';
  if (s === 'live') note = 'Approved ' + fDT(a.liveAt) + '. Platform access is on.';
  else if (s === 'denied') note = 'Access denied ' + fDT(a.denyReason.at) + '. Reopen the application to decide again.';
  else if (!a.claimedBy) note = 'Claim the application first.';
  else if (!canApprove) note = 'Approve opens at Final approval — after the field report is accepted. Hold and deny work at any step.';
  const dis = 'disabled class="h-12 rounded-lg text-[15px] font-semibold transition-colors cursor-not-allowed bg-muted text-muted-foreground"';
  return '<section id="decision" class="rounded-xl border border-border bg-card w-full max-w-[560px] px-7 py-6"><h2 class="font-poppins text-[19px] font-semibold text-foreground">Decision</h2><div class="mt-4 flex flex-col gap-3">' +
    (canApprove ? '<button type="button" data-act="approve" class="h-12 rounded-lg text-[15px] font-semibold transition-colors bg-success text-success-foreground hover:opacity-90">Approve — grant platform access</button>' : '<button type="button" ' + dis + '>' + (s === 'live' ? 'Approved — platform access granted' : 'Approve — grant platform access') + '</button>') +
    (s === 'hold' ? '<button type="button" data-act="resume" class="h-12 rounded-lg bg-primary/10 text-[15px] font-semibold text-primary transition-colors hover:bg-primary/20">Resume from hold</button>'
      : active && a.claimedBy ? '<button type="button" data-act="hold" class="h-12 rounded-lg bg-destructive/10 text-[15px] font-semibold text-destructive transition-colors hover:bg-destructive/15">Put on Hold</button>' : '<button type="button" ' + dis + '>Put on Hold</button>') +
    (active && a.claimedBy ? '<button type="button" data-act="deny" class="h-12 rounded-lg border border-border text-[15px] font-medium text-foreground transition-colors hover:bg-muted">Deny platform access</button>' : '<button type="button" ' + dis + '>Deny platform access</button>') +
    '</div>' + (note ? '<p class="mt-3 text-[13px] text-muted-foreground">' + esc(note) + '</p>' : '') + '</section>';
}
function detailScreen() {
  const a = app(UI.appId) || S.apps[0];
  const claimed = !!a.claimedBy;
  const topRight = '<div class="flex items-center gap-3"><span class="flex h-11 items-center gap-2 rounded-lg border border-border bg-card px-4 text-[15px] text-foreground">' + I('user-round', 'h-4 w-4 text-muted-foreground') + (claimed ? 'Claimed by ' + esc(a.claimedBy) : 'Unclaimed') + '</span>' +
    '<div class="relative flex" data-pop="reMenu"><button type="button" data-act="' + (claimed ? 'reassign' : 'claim') + '" class="flex h-11 items-center gap-2 rounded-l-lg bg-primary px-5 text-[15px] font-semibold text-primary-foreground transition-opacity hover:opacity-90">' + I('repeat-2', 'h-4 w-4') + (claimed ? 'Reassign' : 'Claim') + '</button>' +
    '<button type="button" aria-label="More reassign options" data-act="reMenu" class="flex h-11 w-10 items-center justify-center rounded-r-lg border-l border-primary-foreground/25 bg-primary text-primary-foreground transition-opacity hover:opacity-90">' + I('chevron-down', 'h-4 w-4') + '</button>' +
    (UI.pop === 'reMenu' ? '<div class="absolute right-0 top-full z-40 mt-2 w-[240px] rounded-xl border border-border bg-card p-1.5 shadow-lg">' +
      (a.claimedBy !== ME ? '<button type="button" data-act="assignMe" class="' + C.popItem + '"><span class="text-[14px] font-medium text-foreground">Assign to me</span><span class="text-[12px] text-muted-foreground">' + ME + ' takes it over</span></button>' : '') +
      '<button type="button" data-act="reassign" class="' + C.popItem + '"><span class="text-[14px] font-medium text-foreground">Assign to a verifier…</span><span class="text-[12px] text-muted-foreground">Pick from the Verification Team</span></button>' +
      (claimed && ACTIVE.includes(a.stage) ? '<button type="button" data-act="release" class="' + C.popItem + '"><span class="text-[14px] font-medium text-foreground">Release to New Shippers</span><span class="text-[12px] text-muted-foreground">Back to the unclaimed queue</span></button>' : '') + '</div>' : '') +
    '</div></div>';
  const body = '<div class="flex flex-col gap-5 pb-16"><div class="flex flex-wrap items-center justify-between gap-3"><a class="' + C.btnOutline + '" href="#approvals">' + I('arrow-left', 'h-4 w-4') + 'Back to Approvals</a>' + topRight + '</div>' +
    banner(a) + stepper(a) + '<div class="grid grid-cols-1 gap-5 xl:grid-cols-2">' + companyCard(a) + docsCard(a) + '</div>' + assignCard(a) + billingCard(a) + accountsCard(a) + decisionCard(a) + '</div>';
  return shell('approvals', 'Review application', 'Loadsmart Admin Console · Verification queue', body);
}

/* ---------- modal shell ---------- */
function modalShell(title, sub, body, foot, wide) {
  return '<div class="fixed inset-0 z-50 flex items-center justify-center bg-foreground/40 p-6" data-act="modalBg"><div role="dialog" aria-modal="true" aria-label="' + esc(title) + '" class="max-h-[90vh] w-full ' + (wide ? 'max-w-[640px]' : 'max-w-[520px]') + ' overflow-y-auto rounded-xl border border-border bg-card px-7 py-6 shadow-xl">' +
    '<div class="flex items-start justify-between gap-4"><h2 class="font-poppins text-[19px] font-semibold text-foreground">' + esc(title) + '</h2><button type="button" aria-label="Close" data-act="closeModal" class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted">' + I('x', 'h-4 w-4') + '</button></div>' +
    (sub ? '<p class="mt-1 text-[14px] text-muted-foreground">' + sub + '</p>' : '') + '<div class="mt-5">' + body + '</div>' +
    (foot ? '<div class="mt-6 flex flex-wrap justify-end gap-3">' + foot + '</div>' : '') + '</div></div>';
}
function optList(act, options, value) {
  return '<div class="flex flex-col gap-2">' + options.map(o => '<button type="button" data-act="' + act + '" data-arg="' + esc(o) + '" aria-pressed="' + (o === value) + '" class="flex w-full items-center justify-between gap-3 rounded-[10px] border px-4 py-3 text-left text-[14px] transition-colors ' + (o === value ? C.optOn + ' font-semibold text-foreground' : C.optOff + ' text-foreground') + '"><span>' + esc(o) + '</span>' + (o === value ? I('check', 'h-4 w-4 text-primary') : '') + '</button>').join('') + '</div>';
}
const cancelBtn = '<button type="button" data-act="closeModal" class="h-11 rounded-lg border border-border px-6 text-[15px] font-medium text-foreground transition-colors hover:bg-muted">Cancel</button>';
function goBtn(label, act, ok, kind) {
  const k = kind === 'red' ? 'bg-destructive text-destructive-foreground' : kind === 'green' ? 'bg-success text-success-foreground' : 'bg-primary text-primary-foreground';
  return ok ? '<button type="button" data-act="' + act + '" class="h-11 rounded-lg px-6 text-[15px] font-semibold transition-opacity hover:opacity-90 ' + k + '">' + label + '</button>'
    : '<button type="button" disabled class="h-11 rounded-lg px-6 text-[15px] font-semibold transition-colors cursor-not-allowed bg-primary/35 text-primary-foreground">' + label + '</button>';
}
function noteBox(id, label, val, ph) {
  return '<div class="mt-4 flex flex-col gap-1.5"><label class="' + C.label + '" for="' + id + '">' + label + '</label><textarea id="' + id + '" rows="3" placeholder="' + esc(ph || '') + '" class="' + C.textarea + '" data-in="m.note">' + esc(val || '') + '</textarea></div>';
}
function approvalModal(m) {
  const a = app(UI.appId);
  if (m.type === 'reassign') return modalShell('Assign to a verifier', 'Final approval moves with the new verifier.', optList('mPick', VERIFIERS, m.pick), cancelBtn + goBtn('Assign', 'doReassign', !!m.pick && m.pick !== a.claimedBy));
  if (m.type === 'invalid') {
    const d = a.docs[m.doc];
    return modalShell('Why is the ' + d.name + ' invalid?', 'The reason goes to the shipper with the replacement request.', optList('mPick', INVALID_REASONS, m.pick) + (m.pick === 'Other' ? noteBox('m-note', 'Reason', m.note, 'What is wrong with it?') : ''), cancelBtn + goBtn('Mark invalid', 'doInvalid', !!m.pick && (m.pick !== 'Other' || (m.note || '').trim()), 'red'));
  }
  if (m.type === 'replace') {
    const inv = a.docs.filter(d => d.state === 'invalid');
    return modalShell('Ask ' + a.company + ' to replace documents', 'Goes on WhatsApp and in-app to ' + esc(a.name) + ' · ' + esc(a.phone) + '. The application moves to Partially Pending.',
      '<ul class="flex flex-col gap-2">' + inv.map(d => '<li class="flex items-center justify-between gap-3 rounded-[10px] border border-border px-4 py-3"><span class="text-[14px] font-semibold text-foreground">' + esc(d.name) + '</span><span class="text-[13px] text-destructive">' + esc(d.reason) + '</span></li>').join('') + '</ul>' +
      '<p class="mt-4 text-[13px] text-muted-foreground">Valid documents are not asked again.</p>', cancelBtn + goBtn('Send request', 'doReplace', true));
  }
  if (m.type === 'handover') {
    return modalShell('Hand over to Physical KYC', 'Pick the field agent who visits ' + esc(a.address.split(' · ')[0]) + '.',
      '<div class="flex flex-col gap-1.5"><label class="' + C.label + '" for="m-agent">Field agent</label><div class="relative"><select id="m-agent" class="' + C.input + ' appearance-none pr-10" data-in="m.pick"><option value="">Pick a field agent</option>' +
      AGENTS.map(g => '<option value="' + g.name + '"' + (m.pick === g.name ? ' selected' : '') + '>' + g.name + ' · ' + g.city + (g.city === a.city ? ' (same city)' : '') + '</option>').join('') + '</select>' + I('chevron-down', 'pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground') + '</div></div>' +
      '<div class="mt-4 flex flex-col gap-1.5"><label class="' + C.label + '" for="m-date">Visit date</label><input id="m-date" type="date" class="' + C.input + '" value="' + esc(m.date || '') + '" data-in="m.date"></div>' +
      noteBox('m-note', 'Note for the agent (optional)', m.note, 'e.g. Ask for the godown at the back gate'), cancelBtn + goBtn('Hand over', 'doHandover', !!m.pick && !!m.date));
  }
  if (m.type === 'physical') {
    return modalShell('Record visit result', 'Field agent · ' + esc(a.agent) + ' — what was found at the premises.',
      '<div class="flex flex-col gap-1.5"><span class="' + C.label + '">Result</span>' + seg('Result', ['Passed', 'Failed'], m.pick, 'mPick') + '</div>' +
      noteBox('m-note', 'Field remarks', m.note, 'e.g. Premises match the shopboard photo, met the owner') +
      '<label class="mt-4 flex cursor-pointer items-center gap-3 text-[14px] text-foreground"><input type="checkbox" class="h-4 w-4" data-in="m.photo"' + (m.photo ? ' checked' : '') + '>Geo-tagged premises photo uploaded</label>',
      cancelBtn + goBtn('Send to ' + (a.claimedBy === ME ? 'source verifier' : a.claimedBy), 'doPhysical', !!m.pick && (m.note || '').trim().length > 2 && m.photo));
  }
  if (m.type === 'hold') return modalShell('Put ' + a.company + ' on hold', 'The application stays with ' + esc(a.claimedBy) + ' and nothing moves until it is resumed.', optList('mPick', HOLD_REASONS, m.pick) + noteBox('m-note', 'Note' + (m.pick === 'Other' ? '' : ' (optional)'), m.note, 'What are we waiting for?'), cancelBtn + goBtn('Put on hold', 'doHold', !!m.pick && (m.pick !== 'Other' || (m.note || '').trim()), 'red'));
  if (m.type === 'deny') return modalShell('Deny platform access?', esc(a.company) + ' will not be able to log in. The shipper is told on WhatsApp and email.', optList('mPick', DENY_REASONS, m.pick) + noteBox('m-note', 'Note' + (m.pick === 'Other' ? '' : ' (optional)'), m.note, 'Anything the team should know'), cancelBtn + goBtn('Deny platform access', 'doDeny', !!m.pick && (m.pick !== 'Other' || (m.note || '').trim()), 'red'));
  if (m.type === 'approve') {
    const b = a.billing;
    return modalShell('Approve ' + a.company + '?', 'They can log in and post loads. A welcome message goes on WhatsApp and email.',
      '<div class="divide-y divide-border/70 rounded-[10px] border border-border px-4">' +
      [['Shipper advance', (b.advance || '0') + '%'], ['Balance due', b.balance], ['Billing on', b.pod], ['Loading charges', b.loading || '–'], ['Unloading charges', b.unloading || '–'], ['Accounts contact', a.accounts.name ? a.accounts.name + (a.accounts.phone ? ' · ' + a.accounts.phone : '') : 'Not added']].map(r => '<div class="flex items-center justify-between gap-4 py-2.5"><span class="text-[14px] text-muted-foreground">' + r[0] + '</span><span class="text-right text-[14px] font-semibold text-foreground">' + esc(r[1]) + '</span></div>').join('') + '</div>',
      cancelBtn + goBtn('Approve', 'doApprove', true, 'green'));
  }
  if (m.type === 'upload') {
    const req = a.docs.map((d, i) => [d, i]).filter(x => x[0].state === 'requested');
    return modalShell('Upload the replacement', 'For documents the shipper sent back on WhatsApp. Only the ones asked for are listed.',
      '<div class="flex flex-col gap-2">' + req.map(x => '<label class="flex cursor-pointer items-center justify-between gap-3 rounded-[10px] border border-border px-4 py-3"><span class="text-[14px] font-semibold text-foreground">' + esc(x[0].name) + '</span><input type="checkbox" class="h-4 w-4" data-in="m.d' + x[1] + '"' + (m['d' + x[1]] ? ' checked' : '') + '></label>').join('') + '</div>' +
      '<div class="mt-4 flex flex-col gap-1.5"><label class="' + C.label + '" for="m-file">File</label><input id="m-file" type="file" accept="image/*,application/pdf" class="text-[14px] text-foreground" data-in="m.file">' + (m.file ? '<p class="text-[13px] text-muted-foreground">' + esc(String(m.file).split(/[\\/]/).pop()) + '</p>' : '') + '</div>',
      cancelBtn + goBtn('Upload', 'doUpload', req.some(x => m['d' + x[1]]) && !!m.file));
  }
  if (m.type === 'doc') {
    const d = a.docs[m.doc];
    const isGst = d.key === 'gst';
    const preview = isGst
      ? '<div class="rounded-lg border border-border bg-white px-6 py-6"><p class="text-center text-[12px] font-semibold uppercase tracking-[0.07em] text-muted-foreground">Government of India · Form GST REG-06</p><p class="mt-2 text-center font-poppins text-[17px] font-semibold text-foreground">Registration Certificate</p><div class="mt-5 divide-y divide-border/70">' +
        [['Registration Number', a.gstin], ['Legal Name', a.gstLegal || a.company], ['Trade Name', a.company], ['Constitution', 'Private Limited Company'], ['Address of Principal Place', a.address.replace(' · ', ', ')], ['Date of Liability', '01/07/2017']].map(r => '<div class="grid grid-cols-[170px_1fr] gap-3 py-2"><span class="text-[13px] text-muted-foreground">' + r[0] + '</span><span class="text-[13px] font-semibold text-foreground">' + esc(r[1]) + '</span></div>').join('') + '</div></div>'
      : '<div class="flex h-[260px] flex-col items-center justify-center gap-3 rounded-lg border border-border bg-muted/60"><span class="rounded-md bg-[#0B1B3F] px-5 py-2.5 font-poppins text-[17px] font-bold tracking-tight text-white">' + esc(a.company.toUpperCase()) + '</span><p class="text-[13px] text-muted-foreground">Shopboard photo · ' + esc(a.city) + ' · uploaded ' + fDate(a.created) + '</p></div>';
    return modalShell(d.name, esc(d.state === 'reuploaded' ? 'Replacement uploaded ' + ago(d.at) : 'Submitted by the applicant on ' + fDate(a.created)), preview, '<button type="button" data-act="closeModal" class="h-11 rounded-lg border border-border px-6 text-[15px] font-medium text-foreground transition-colors hover:bg-muted">Close</button>', true);
  }
  return '';
}
