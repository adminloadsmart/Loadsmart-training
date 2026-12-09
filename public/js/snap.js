// Snap: brings Umar's exported screens to life without changing their markup.
// Rows are cloned from the export's own sample rows, so new rows look identical.
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const inr = (n) => (n === null || n === undefined || n === '' || isNaN(n) ? '—' : '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 }));
  const fmtDate = (d, year = false) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) }) : '—');
  const fmtDT = (d) => (d ? new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).replace(' am', ' AM').replace(' pm', ' PM') : '—');
  const fmtTime = (d) => (d ? new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : '');
  const initials = (n) => String(n || '?').split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const today = () => new Date().toISOString().slice(0, 10);
  const uid = (p) => `${p}-${Math.random().toString(36).slice(2, 8)}${Date.now().toString(36).slice(-3)}`;

  // ── text nodes ──
  function textNodes(el) {
    const out = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
      acceptNode: (n) => (n.parentElement.closest('svg') || !n.nodeValue.trim() ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
    });
    while (w.nextNode()) out.push(w.currentNode);
    return out;
  }
  // values: string → set; null → hide that element; undefined → keep. Extra values join onto the last node.
  function setTexts(el, values) {
    const nodes = textNodes(el);
    values.forEach((v, i) => {
      if (i >= nodes.length) { if (v && nodes.length) nodes[nodes.length - 1].nodeValue += ' · ' + v; return; }
      if (v === undefined) return;
      const n = nodes[i];
      if (v === null) { n.nodeValue = ''; const p = n.parentElement; if (p && p !== el && !textNodes(p).some((x) => x.nodeValue.trim())) p.style.display = 'none'; return; }
      n.nodeValue = String(v);
      if (n.parentElement) n.parentElement.style.display = '';
    });
    for (let i = values.length; i < nodes.length; i++) if (values.length) { /* keep */ }
  }

  // ── badges: every pill in the export, by its label, so a new status uses the export's colours ──
  const BADGE = {};
  const TONE = {};
  function collectBadges() {
    for (const s of $$('span.rounded-full')) {
      const cls = s.className;
      if (!/ring-1|bg-(green|amber|red|yellow|orange|slate|gray|blue|emerald|rose)-/.test(cls)) continue;
      const t = s.textContent.trim();
      if (t && !BADGE[t]) BADGE[t] = cls;
      const tone = /green|emerald/.test(cls) ? 'green' : /amber|yellow|orange/.test(cls) ? 'amber' : /red|rose/.test(cls) ? 'red' : /blue|sky|indigo/.test(cls) ? 'blue' : 'grey';
      if (!TONE[tone]) TONE[tone] = cls;
    }
  }
  function badge(el, label, tone) {
    if (!el) return;
    const cls = BADGE[label] || (tone && TONE[tone]) || null;
    if (cls) el.className = cls;
    const n = textNodes(el);
    if (n.length) { n[0].nodeValue = label; n.slice(1).forEach((x) => (x.nodeValue = '')); } else el.textContent = label;
  }
  const badgeIn = (td) => td.querySelector('span.rounded-full[class*="ring"], span.rounded-full[class*="bg-"]');

  // ── screens ──
  const TPL = {};
  function captureTemplates() {
    for (const sec of $$('.xp-screen')) {
      const tb = $('tbody', sec);
      if (tb) TPL[sec.id] = $$('tr', tb).map((r) => r.cloneNode(true));
    }
  }
  const section = (id) => document.getElementById(id);
  function show(id) {
    $$('.xp-screen').forEach((s) => (s.dataset.active = String(s.id === id)));
    window.scrollTo(0, 0);
  }

  function kpis(sec, items) {
    const grid = $$('main .grid', sec).find((g) => $$(':scope > .rounded-2xl', g).length);
    if (!grid) return;
    const cards = $$(':scope > .rounded-2xl', grid);
    items.forEach((it, i) => cards[i] && setTexts(cards[i], it.map((v) => (v === undefined ? undefined : String(v)))));
  }

  // Filter tabs with counts. items: [{id,label,count}], returns nothing; calls onPick(id).
  function chips(sec, items, active, onPick) {
    const btn = $$('main button', sec).find((b) => b.querySelector('span.rounded-full') && b.parentElement.querySelectorAll(':scope > button').length > 1);
    if (!btn) return;
    const box = btn.parentElement;
    const kids = $$(':scope > button', box);
    if (!box._cls) box._cls = { on: kids[0].className, off: kids[1].className, onN: kids[0].querySelector('span').className, offN: kids[1].querySelector('span').className };
    const proto = kids[1].cloneNode(true);
    kids.forEach((k) => k.remove());
    for (const it of items) {
      const b = proto.cloneNode(true);
      const on = it.id === active;
      b.className = on ? box._cls.on : box._cls.off;
      const n = b.querySelector('span'); n.className = on ? box._cls.onN : box._cls.offN;
      setTexts(b, [it.label, String(it.count)]);
      b.onclick = () => onPick(it.id);
      box.appendChild(b);
    }
  }

  // Table rows. rowFn(item) → {tpl: index of the export row to copy, cells: [spec per td]}.
  // spec: array of texts (see setTexts) | function(td) | {badge:label, tone, texts}
  function rows(sec, data, rowFn, onRow, emptyText) {
    const tb = $('tbody', sec);
    const tpls = TPL[sec.id] || [];
    tb.innerHTML = '';
    if (!data.length) {
      const tr = document.createElement('tr'); tr.className = 'sx-empty';
      tr.innerHTML = `<td colspan="${$$('thead th', sec).length || 1}">${esc(emptyText || 'Nothing here yet.')}</td>`;
      tb.appendChild(tr); return;
    }
    data.forEach((item) => {
      const spec = rowFn(item);
      const tr = (tpls[spec.tpl || 0] || tpls[0]).cloneNode(true);
      const tds = $$(':scope > td', tr);
      (spec.cells || []).forEach((c, i) => {
        const td = tds[i]; if (!td || c === undefined) return;
        if (typeof c === 'function') c(td);
        else if (Array.isArray(c)) setTexts(td, c);
        else if (c && c.badge !== undefined) { if (c.texts) setTexts(td, c.texts); badge(badgeIn(td), c.badge, c.tone); }
      });
      if (onRow) {
        tr.dataset.sxClick = '1';
        tr.addEventListener('click', (e) => {
          const b = e.target.closest('button');
          const btns = $$('button', tr);
          onRow(item, b ? btns.indexOf(b) : -1, b, e);
        });
      }
      tb.appendChild(tr);
    });
  }

  // Footer/pagination: set the "N rows / Showing x of y" text, hide paging controls.
  function footer(sec, text) {
    for (const n of textNodes(sec)) {
      if (/^\d+ rows?$|^Showing \d+ of \d+|^\d+ (requests|entries)/.test(n.nodeValue.trim())) n.nodeValue = text;
      if (/^Page \d+ of \d+$/.test(n.nodeValue.trim())) n.nodeValue = 'Page 1 of 1';
    }
  }

  const button = (sec, re) => $$('button', sec).find((b) => re.test(b.textContent.trim()));
  function onButton(sec, re, fn) { const b = button(sec, re); if (b) { b.onclick = (e) => { e.preventDefault(); fn(b); }; } return b; }
  function search(sec, onInput) {
    const inp = $('main input[placeholder^="Search"], main input[type="search"]', sec) || $$('main input', sec).find((i) => /search/i.test(i.placeholder));
    if (inp && !inp._sx) { inp._sx = true; inp.addEventListener('input', () => onInput(inp.value.trim().toLowerCase())); }
    return inp;
  }

  // The export saved some entrance animations at their first frame (invisible). Show them as finished.
  function unfreeze() {
    for (const el of $$('[style*="opacity"]')) {
      if (el.style.opacity === '0') { el.style.opacity = ''; el.style.transform = ''; }
    }
  }

  // Remove the export's "Prototype — …" notes.
  function stripNotes() {
    unfreeze();
    for (const n of textNodes(document.body)) {
      const v = n.nodeValue;
      if (v.includes('Prototype —')) {
        const cut = v.replace(/\s*·?\s*Prototype —.*$/, '');
        n.nodeValue = cut;
        if (!cut.trim() && n.parentElement && !textNodes(n.parentElement).some((x) => x.nodeValue.trim())) n.parentElement.style.display = 'none';
      }
    }
  }

  // ── toast, menu ──
  function toast(msg, err = false) {
    const t = document.createElement('div'); t.className = 'sx-toast' + (err ? ' err' : ''); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), err ? 5000 : 3200);
  }
  function menu(anchor, items, header) {
    closeMenu();
    const m = document.createElement('div'); m.className = 'sx-menu';
    m.innerHTML = (header ? `<div class="who">${header}</div>` : '') + items.map((it, i) => (it.href ? `<a href="${it.href}">${esc(it.label)}</a>` : `<button data-i="${i}" class="${it.danger ? 'danger' : ''}">${esc(it.label)}</button>`)).join('');
    document.body.appendChild(m);
    const r = anchor.getBoundingClientRect();
    m.style.top = Math.min(r.bottom + 6, innerHeight - m.offsetHeight - 8) + 'px';
    m.style.left = Math.max(8, Math.min(r.right - m.offsetWidth, innerWidth - m.offsetWidth - 8)) + 'px';
    m.querySelectorAll('button[data-i]').forEach((b) => (b.onclick = () => { closeMenu(); items[b.dataset.i].onClick(); }));
    m._ts = performance.now();
  }
  // One listener: a click outside the open menu, made after it opened, closes it.
  document.addEventListener('click', (e) => { const m = document.querySelector('.sx-menu'); if (m && !m.contains(e.target) && e.timeStamp > m._ts) closeMenu(); });
  function closeMenu() { document.querySelectorAll('.sx-menu').forEach((m) => m.remove()); }

  // ── drawer forms ──
  function fieldHTML(f, v) {
    const id = 'f_' + f.k;
    const req = f.required ? ' <span style="color:#B91C1C">*</span>' : '';
    const hint = f.hint ? `<span class="hint">${esc(f.hint)}</span>` : '';
    if (f.type === 'section') return `<div class="sx-sect">${esc(f.label)}</div>`;
    if (f.type === 'html') return f.html;
    if (f.type === 'row') return `<div class="${f.cols === 3 ? 'sx-g3' : 'sx-g2'}">${f.fields.map((x) => fieldHTML(x, (f.values || {})[x.k] ?? v?.[x.k])).join('')}</div>`;
    if (f.type === 'check') return `<div class="sx-field"><label class="sx-check"><input type="checkbox" id="${id}" ${v ? 'checked' : ''}> ${esc(f.label)}</label>${hint}</div>`;
    let input;
    if (f.type === 'select') {
      input = `<select class="sx-sel" id="${id}">${f.blank !== false ? '<option value="">Select…</option>' : ''}${(f.options || []).map((o) => {
        const [val, lab] = Array.isArray(o) ? o : [o, o];
        return `<option value="${esc(val)}" ${String(v ?? '') === String(val) ? 'selected' : ''}>${esc(lab)}</option>`;
      }).join('')}</select>`;
    } else if (f.type === 'textarea') input = `<textarea class="sx-ta" id="${id}" placeholder="${esc(f.placeholder || '')}">${esc(v ?? '')}</textarea>`;
    else if (f.type === 'checks') { const set = new Set(v || []); input = `<div class="sx-checks" id="${id}">${f.options.map((o) => `<label><input type="checkbox" value="${esc(o)}" ${set.has(o) ? 'checked' : ''}> ${esc(o)}</label>`).join('')}</div>`; }
    else if (f.type === 'radio') input = `<div class="sx-checks" id="${id}">${f.options.map(([val, lab]) => `<label><input type="radio" name="${id}" value="${esc(val)}" ${String(v) === String(val) ? 'checked' : ''}> ${esc(lab)}</label>`).join('')}</div>`;
    else input = `<input class="sx-in" id="${id}" type="${f.type || 'text'}" value="${esc(v ?? '')}" placeholder="${esc(f.placeholder || '')}" ${f.step ? `step="${f.step}"` : ''} ${f.min !== undefined ? `min="${f.min}"` : ''} autocomplete="off">`;
    return `<div class="sx-field"><label for="${id}">${esc(f.label)}${req}</label>${input}${hint}</div>`;
  }
  const flat = (fields) => fields.flatMap((f) => (f.type === 'row' ? f.fields : [f])).filter((f) => !['section', 'html'].includes(f.type));
  function readFields(fields, root) {
    const out = {};
    for (const f of flat(fields)) {
      const el = root.querySelector('#f_' + f.k);
      if (!el) continue;
      if (f.type === 'checks') out[f.k] = [...el.querySelectorAll('input:checked')].map((i) => i.value);
      else if (f.type === 'radio') out[f.k] = el.querySelector('input:checked')?.value || '';
      else if (f.type === 'check') out[f.k] = el.checked;
      else if (f.type === 'number') out[f.k] = el.value === '' ? null : Number(el.value);
      else out[f.k] = el.value.trim();
      const empty = out[f.k] === '' || out[f.k] === null || (Array.isArray(out[f.k]) && !out[f.k].length);
      if (f.required && empty) throw new Error(`${f.label} is required.`);
      if (f.pattern && out[f.k] && !f.pattern.test(out[f.k])) throw new Error(f.patternMsg || `${f.label} looks wrong.`);
      if (f.type === 'number' && out[f.k] !== null && f.min !== undefined && out[f.k] < f.min) throw new Error(`${f.label} cannot be below ${f.min}.`);
    }
    return out;
  }
  const KEEP = Symbol('keep');
  let afterSave = async () => {};
  function drawer(o) {
    closeDrawer();
    const scrim = document.createElement('div'); scrim.className = 'sx-scrim';
    const dw = document.createElement('div'); dw.className = 'sx-dw'; dw.setAttribute('role', 'dialog');
    dw.innerHTML = `<div class="sx-dw-h"><h3>${esc(o.title)}</h3>${o.sub ? `<p>${esc(o.sub)}</p>` : ''}</div>
      <div class="sx-dw-b"><div class="sx-err" hidden></div>${o.top || ''}${(o.fields || []).map((f) => fieldHTML(f, o.values?.[f.k] ?? (f.type === 'row' ? o.values : undefined))).join('')}${o.bottom || ''}</div>
      <div class="sx-dw-f">${(o.extra || []).map((x, i) => `<button class="sx-btn sm ${x.cls || 'ghost'}" data-x="${i}">${esc(x.label)}</button>`).join('')}
        <div class="r"><button class="sx-btn ghost" data-close>${o.onSave ? 'Cancel' : 'Close'}</button>${o.onSave ? `<button class="sx-btn ${o.danger ? 'danger' : ''}" data-save>${esc(o.saveLabel || 'Save')}</button>` : ''}</div></div>`;
    document.body.append(scrim, dw);
    const err = (m) => { const e = $('.sx-err', dw); e.textContent = m || ''; e.hidden = !m; if (m) e.scrollIntoView({ block: 'nearest' }); };
    scrim.onclick = closeDrawer; $('[data-close]', dw).onclick = closeDrawer;
    const run = async (btn, fn) => {
      err(''); btn.disabled = true;
      try { const msg = await fn(); if (msg === KEEP) return; closeDrawer(); if (msg) toast(msg); await afterSave(); }
      catch (e) { err(e.message); btn.disabled = false; }
    };
    if (o.onSave) $('[data-save]', dw).onclick = (e) => run(e.currentTarget, () => o.onSave(readFields(o.fields || [], dw), dw));
    $$('[data-x]', dw).forEach((b) => (b.onclick = (e) => run(e.currentTarget, () => o.extra[b.dataset.x].onClick(dw))));
    if (o.afterOpen) o.afterOpen(dw, err);
    const first = dw.querySelector('.sx-dw-b input:not([type=checkbox]):not([type=radio]), .sx-dw-b select, .sx-dw-b textarea');
    if (first) first.focus();
    return dw;
  }
  function closeDrawer() { $$('.sx-dw, .sx-scrim').forEach((e) => e.remove()); }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeDrawer(); closeMenu(); } });
  function askReason(title, sub, label, onOk, codes) {
    drawer({
      title, sub, saveLabel: 'Confirm',
      fields: codes ? [{ k: 'code', label: 'Reason', type: 'select', options: codes, required: true }, { k: 'reason', label, type: 'textarea' }] : [{ k: 'reason', label, type: 'textarea', required: true }],
      onSave: (v) => onOk([v.code, v.reason].filter(Boolean).join(' — ')),
    });
  }

  function csv(name, headers, data) {
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const blob = new Blob([[headers.map(q).join(','), ...data.map((r) => r.map(q).join(','))].join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `${name}-${today()}.csv`; a.click();
  }

  window.Snap = {
    $, $$, esc, inr, fmtDate, fmtDT, fmtTime, initials, today, uid, textNodes, setTexts, badge, badgeIn, collectBadges, captureTemplates,
    section, show, kpis, chips, rows, footer, button, onButton, search, stripNotes, toast, menu, drawer, closeDrawer, askReason, fieldHTML, readFields, csv, KEEP,
    set afterSave(fn) { afterSave = fn; }, BADGE, TONE,
  };
})();
