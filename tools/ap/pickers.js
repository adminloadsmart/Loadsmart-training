/* ---------- date + time pickers: enhance every input[type=date] / input[type=time] ---------- */
(() => {
  const MN = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const MS = MN.map(m => m.slice(0, 3));
  const WD = ['Mo','Tu','We','Th','Fr','Sa','Su'];
  const SVG = {
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    l: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>',
    r: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>'
  };
  const pad = n => String(n).padStart(2, '0');
  const toIso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const parse = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
  const todayIso = () => { try { if (typeof window.PK_TODAY === 'function') return window.PK_TODAY(); } catch (e) {} return toIso(new Date()); };
  const fmtD = s => { const d = parse(s); return d ? `${d.getDate()} ${MS[d.getMonth()]} ${d.getFullYear()}` : ''; };
  const fmtT = s => { const m = /^(\d{1,2}):(\d{2})/.exec(s || ''); return m ? `${pad(+m[1])}:${m[2]}` : ''; };
  const CLEARABLE = new Set(['cfollow', 'shf', 'sht']);

  let pop = null, cur = null; // cur = {inp, btn, kind, orig, view}
  function ensurePop(){ if (!pop){ pop = document.createElement('div'); pop.className = 'pk-pop'; pop.setAttribute('role', 'dialog'); document.body.appendChild(pop); } return pop; }

  function labelText(inp){ const l = inp.id && document.querySelector(`label[for="${CSS.escape(inp.id)}"]`); return l ? l.textContent.trim() : ''; }
  function paint(inp){
    const b = inp._pk; if (!b) return;
    const v = inp.value, kind = inp.dataset.pk;
    const txt = kind === 'date' ? fmtD(v) : fmtT(v);
    b.querySelector('.pk-v').textContent = txt || (kind === 'date' ? 'Pick a date' : 'Pick a time');
    b.querySelector('.pk-v').classList.toggle('ph', !txt);
    b.setAttribute('aria-label', `${labelText(inp) || (kind === 'date' ? 'Date' : 'Time')}: ${txt || 'not set'}`);
  }
  function enhance(inp){
    if (inp.dataset.pk) return;
    const kind = inp.type === 'time' ? 'time' : 'date';
    const v = inp.value;
    inp.dataset.pk = kind;
    ['min', 'max', 'step'].forEach(a => { if (inp.hasAttribute(a)) inp.dataset['pk' + a] = inp.getAttribute(a); });
    inp.type = 'hidden'; inp.value = v;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'pk-btn'; b.setAttribute('aria-haspopup', 'dialog'); b.setAttribute('aria-expanded', 'false');
    b.innerHTML = `${kind === 'date' ? SVG.cal : SVG.clock}<span class="pk-v"></span>`;
    if (inp.disabled) b.disabled = true;
    b.addEventListener('click', () => (cur && cur.inp === inp) ? close(true) : open(inp));
    inp.parentNode.insertBefore(b, inp);
    inp._pk = b; paint(inp);
  }
  function scan(root){ (root.querySelectorAll ? root : document).querySelectorAll('input[type=date]:not([data-pk]),input[type=time]:not([data-pk])').forEach(enhance); }

  function emit(inp){ inp.dispatchEvent(new Event('input', {bubbles: true})); inp.dispatchEvent(new Event('change', {bubbles: true})); }
  function setVal(inp, v){ if (inp.value === v) return; inp.value = v; paint(inp); emit(inp); }

  function place(){
    if (!cur) return;
    const r = cur.btn.getBoundingClientRect(), p = pop, h = p.offsetHeight, w = p.offsetWidth;
    if (!document.body.contains(cur.btn) || r.bottom < 0 || r.top > innerHeight){ close(true); return; }
    const below = innerHeight - r.bottom, up = below < h + 12 && r.top > h + 12;
    p.classList.toggle('up', up);
    p.style.top = (up ? r.top - h - 6 : r.bottom + 6) + 'px';
    p.style.left = Math.max(12, Math.min(innerWidth - w - 12, r.left)) + 'px';
  }
  function open(inp){
    close(true);
    ensurePop();
    cur = {inp, btn: inp._pk, kind: inp.dataset.pk, orig: inp.value};
    cur.btn.setAttribute('aria-expanded', 'true');
    pop.setAttribute('aria-label', labelText(inp) || (cur.kind === 'date' ? 'Choose a date' : 'Choose a time'));
    if (cur.kind === 'date'){ const d = parse(inp.value) || parse(todayIso()); cur.view = new Date(d.getFullYear(), d.getMonth(), 1); drawCal(true); }
    else drawTime();
    place(); requestAnimationFrame(() => pop.classList.add('on'));
  }
  function close(keep){
    if (!cur) return;
    if (!keep) setVal(cur.inp, cur.orig);
    cur.btn.setAttribute('aria-expanded', 'false');
    const b = cur.btn; cur = null; pop.classList.remove('on');
    if (document.activeElement && pop.contains(document.activeElement)) b.focus();
  }

  /* ---- calendar ---- */
  function bounds(){ return {min: parse(cur.inp.dataset.pkmin), max: parse(cur.inp.dataset.pkmax)}; }
  function allowed(d){ const {min, max} = bounds(); return !(min && d < min) && !(max && d > max); }
  function drawCal(focusSel, focusIso){
    const v = cur.view, y = v.getFullYear(), m = v.getMonth(), {min, max} = bounds();
    const sel = cur.inp.value, tIso = todayIso();
    const start = new Date(y, m, 1 - ((new Date(y, m, 1).getDay() + 6) % 7));
    const prevOk = !min || new Date(y, m, 0) >= min, nextOk = !max || new Date(y, m + 1, 1) <= max;
    let cells = '';
    for (let i = 0; i < 42; i++){
      const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i), iso = toIso(d);
      if (i === 35 && d.getMonth() !== m) break;
      const cls = ['dp-d', d.getMonth() !== m ? 'out' : '', iso === tIso ? 'today' : '', iso === sel ? 'sel' : ''].filter(Boolean).join(' ');
      cells += `<button type="button" class="${cls}" data-iso="${iso}" tabindex="-1"${allowed(d) ? '' : ' disabled'} aria-label="${d.getDate()} ${MN[d.getMonth()]} ${d.getFullYear()}${iso === tIso ? ', today' : ''}"${iso === sel ? ' aria-pressed="true"' : ''}>${d.getDate()}</button>`;
    }
    const tOk = allowed(parse(tIso));
    pop.innerHTML = `<div class="dp"><div class="dp-h"><span class="dp-t" aria-live="polite">${MN[m]} ${y}</span><button type="button" class="dp-nav" data-nav="-1" aria-label="Previous month"${prevOk ? '' : ' disabled'}>${SVG.l}</button><button type="button" class="dp-nav" data-nav="1" aria-label="Next month"${nextOk ? '' : ' disabled'}>${SVG.r}</button></div>
      <div class="dp-w" aria-hidden="true">${WD.map(w => `<span>${w}</span>`).join('')}</div><div class="dp-g" role="grid">${cells}</div>
      <div class="dp-f">${CLEARABLE.has(cur.inp.id) ? '<button type="button" class="mute" data-clear>Clear</button>' : ''}<span class="sp"></span><button type="button" data-today${tOk ? '' : ' disabled'}>Today</button></div></div>`;
    const btns = [...pop.querySelectorAll('.dp-d:not(:disabled)')];
    const target = (focusIso && pop.querySelector(`.dp-d[data-iso="${focusIso}"]:not(:disabled)`)) || pop.querySelector('.dp-d.sel:not(:disabled)') || pop.querySelector('.dp-d.today:not(:disabled)') || btns.find(b => !b.classList.contains('out')) || btns[0];
    if (target){ target.tabIndex = 0; if (focusSel || focusIso) target.focus({preventScroll: true}); }
  }
  function pickDate(iso){ setVal(cur.inp, iso); close(true); }
  function moveFocus(days){
    const a = document.activeElement; if (!a || !a.dataset.iso) return;
    const d = parse(a.dataset.iso); d.setDate(d.getDate() + days);
    let n = 0; while (!allowed(d) && n++ < 400) d.setDate(d.getDate() + Math.sign(days));
    if (!allowed(d)) return;
    const iso = toIso(d);
    if (d.getMonth() !== cur.view.getMonth() || d.getFullYear() !== cur.view.getFullYear()) cur.view = new Date(d.getFullYear(), d.getMonth(), 1);
    drawCal(false, iso);
  }

  /* ---- time roller ---- */
  const ROW = 36;
  function drawTime(){
    const m0 = /^(\d{1,2}):(\d{2})/.exec(cur.inp.value) || /^(\d{1,2}):(\d{2})/.exec(`${pad(new Date().getHours())}:${pad(new Date().getMinutes())}`);
    const step = Math.max(1, Math.round((+cur.inp.dataset.pkstep || 60) / 60));
    const H = Array.from({length: 24}, (_, i) => i), M = Array.from({length: Math.ceil(60 / step)}, (_, i) => i * step);
    let h = +m0[1], mi = +m0[2];
    if (mi % step) { mi = Math.round(mi / step) * step; if (mi >= 60) { mi = 60 - step; } }
    cur.t = {h, m: mi, H, M};
    const col = (k, arr, lab, f) => `<div class="tp-col" tabindex="0" data-col="${k}" role="listbox" aria-label="${lab}"><ul>${arr.map(x => `<li role="option" data-v="${x}">${f(x)}</li>`).join('')}</ul></div>`;
    pop.innerHTML = `<div class="tp"><div class="tp-lbl" aria-hidden="true"><span>Hour</span><span>Minute</span></div><div class="tp-wheels"><div class="tp-band"></div>${col('h', H, 'Hour', pad)}${col('m', M, 'Minute', pad)}<span class="tp-sep">:</span></div>
      <div class="dp-f"><button type="button" class="mute" data-now>Now</button><span class="sp"></span><button type="button" data-done>Done</button></div></div>`;
    pop.querySelectorAll('.tp-col').forEach(c => {
      const k = c.dataset.col, arr = cur.t[k.toUpperCase()], v = k === 'h' ? cur.t.h : cur.t.m;
      const i = Math.max(0, arr.indexOf(v)); c.scrollTop = i * ROW; mark(c, i);
      let tm; c.addEventListener('scroll', () => { clearTimeout(tm); const ii = Math.round(c.scrollTop / ROW); mark(c, ii); tm = setTimeout(() => settle(c), 90); }, {passive: true});
    });
    setTimeout(() => { const c = pop.querySelector('.tp-col'); c && c.focus({preventScroll: true}); }, 30);
  }
  function mark(c, i){ c.querySelectorAll('li').forEach((li, j) => { li.classList.toggle('on', j === i); li.setAttribute('aria-selected', j === i); }); }
  function settle(c){
    if (!cur || cur.kind !== 'time') return;
    const k = c.dataset.col, arr = cur.t[k.toUpperCase()], i = Math.max(0, Math.min(arr.length - 1, Math.round(c.scrollTop / ROW)));
    const v = arr[i]; if (k === 'h') cur.t.h = v; else cur.t.m = v;
    setVal(cur.inp, `${pad(cur.t.h)}:${pad(cur.t.m)}`);
  }
  function spin(c, d){ const arr = cur.t[c.dataset.col.toUpperCase()]; const i = Math.max(0, Math.min(arr.length - 1, Math.round(c.scrollTop / ROW) + d)); c.scrollTo({top: i * ROW, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'}); }

  /* ---- events ---- */
  document.addEventListener('click', e => {
    const lab = e.target.closest('label[for]');
    if (lab){ const i = document.getElementById(lab.htmlFor); if (i && i.dataset.pk && i._pk){ e.preventDefault(); i._pk.focus(); open(i); return; } }
    if (!cur) return;
    if (pop.contains(e.target)){
      const t = e.target.closest('button,li'); if (!t) return;
      if (t.dataset.nav){ cur.view = new Date(cur.view.getFullYear(), cur.view.getMonth() + +t.dataset.nav, 1); drawCal(false); pop.querySelector(`[data-nav="${t.dataset.nav}"]`).focus(); }
      else if (t.dataset.iso) pickDate(t.dataset.iso);
      else if (t.hasAttribute('data-today')) pickDate(todayIso());
      else if (t.hasAttribute('data-clear')) { setVal(cur.inp, ''); close(true); }
      else if (t.hasAttribute('data-done')) close(true);
      else if (t.hasAttribute('data-now')) { const n = new Date(); cur.inp.value = `${pad(n.getHours())}:${pad(n.getMinutes())}`; drawTime(); pop.querySelectorAll('.tp-col').forEach(settle); }
      else if (t.tagName === 'LI'){ const c = t.closest('.tp-col'); const i = [...c.querySelectorAll('li')].indexOf(t); c.scrollTo({top: i * ROW, behavior: 'smooth'}); }
      return;
    }
    if (!e.target.closest('.pk-btn')) close(true);
  }, true);
  document.addEventListener('keydown', e => {
    if (!cur) return;
    if (e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); close(false); return; }
    if (!pop.contains(document.activeElement)) return;
    if (e.key === 'Tab'){ const f = [...pop.querySelectorAll('button:not(:disabled):not([tabindex="-1"]),.dp-d[tabindex="0"],.tp-col')]; const i = f.indexOf(document.activeElement); if (i >= 0){ e.preventDefault(); f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus(); } return; }
    const a = document.activeElement;
    if (cur.kind === 'date' && a.dataset.iso){
      const map = {ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7};
      if (map[e.key]){ e.preventDefault(); moveFocus(map[e.key]); }
      else if (e.key === 'PageUp' || e.key === 'PageDown'){ e.preventDefault(); const d = parse(a.dataset.iso); d.setMonth(d.getMonth() + (e.key === 'PageUp' ? -1 : 1)); if (allowed(d)){ cur.view = new Date(d.getFullYear(), d.getMonth(), 1); drawCal(false, toIso(d)); } }
      else if (e.key === 'Enter' || e.key === ' '){ e.preventDefault(); pickDate(a.dataset.iso); }
    } else if (cur.kind === 'time' && a.classList.contains('tp-col')){
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown'){ e.preventDefault(); spin(a, e.key === 'ArrowUp' ? -1 : 1); }
      else if (e.key === 'Enter'){ e.preventDefault(); close(true); }
    }
  }, true);
  addEventListener('resize', place); addEventListener('scroll', place, true);

  new MutationObserver(ms => {
    for (const m of ms){
      if (m.type === 'attributes'){ if (m.target.dataset && m.target.dataset.pk) paint(m.target); continue; }
      m.addedNodes.forEach(n => { if (n.nodeType === 1 && n !== pop && !(pop && pop.contains(n))) scan(n.parentNode || n); });
      if (cur && !document.body.contains(cur.btn)) close(true);
    }
  }).observe(document.documentElement, {childList: true, subtree: true, attributes: true, attributeFilter: ['value']});
  document.addEventListener('DOMContentLoaded', () => scan(document));
  scan(document);
})();
