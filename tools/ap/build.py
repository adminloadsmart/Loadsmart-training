"""Builds public/m/payables.html from Umar's Payables prototype source (app.js, data.js, style.css).

The prototype files are kept exactly as designed. The training changes are small text patches below
plus train.js (login, shared database, real dates). Run from this folder: python3 build.py
"""
import pathlib

HERE = pathlib.Path(__file__).parent
OUT = HERE.parent.parent / 'public' / 'm' / 'payables.html'
rd = lambda n: (HERE / n).read_text()


def patch(src, old, new, name):
    n = src.count(old)
    if n != 1:
        raise SystemExit(f'{name}: expected 1 match, found {n}: {old[:70]!r}')
    return src.replace(old, new)


data, app = rd('data.js'), rd('app.js')

# data: real dates, no sample loads or sample members (they come from the database and logins)
data = patch(data, "const TODAY = '2026-12-06';",
             "const TODAY = (() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();", 'today')
i = data.index('const MEMBERS = ['); j = data.index('];', i) + 2
data = data[:i] + 'const MEMBERS = [];' + data[j:]
i = data.index('const LOADS = ['); j = data.index('\n];', i) + 3
data = data[:i] + 'const LOADS = [];' + data[j:]

# app: names for people no longer active, ids that stay unique across visits
app = patch(app, "const member = id => id === 'super' ? SUPER : MEMBERS.find(m => m.id === id);",
            "const member = id => id === 'super' ? SUPER : (MEMBERS.find(m => m.id === id) || AP_ALL.find(m => m.id === id) || {id, name:'Former team member', ini:'FM', role:'Accounts Payable'});", 'member')
app = patch(app, "let seq = 2000;", "let seq = Date.now() % 1000000000;", 'seq')
app = patch(app, "const id = 'BR-' + (1040 + l.requests.length + Math.floor(Math.random() * 50));",
            "const id = 'BR-' + String(Date.now()).slice(-5);", 'request id')

# app: claiming from the load page re-renders it (the hash does not change there)
app = patch(app, "  location.hash = '#load-' + l.id;\n}", "  if (location.hash === '#load-' + l.id) route(); else location.hash = '#load-' + l.id;\n}", 'claim on detail')

# app: the logged-in user replaces the "View the console as" switcher
app = patch(app, """      <label for="seat">View the console as</label>
      <select id="seat" data-act="seat">
        ${MEMBERS.map(m => `<option value="${m.id}" ${m.id === S.me ? 'selected' : ''}>${m.name} · AP</option>`).join('')}
        <option value="super" ${isSA() ? 'selected' : ''}>Super Admin</option>
      </select>""", """      <button type="button" class="sb-out" onclick="LS.logout()">Sign out</button>""", 'seat')

# app: payment advice is stored with the payment, so it opens for anyone later
app = patch(app, "fileInfo = {adviceUrl: URL.createObjectURL(f), adviceType: f.type};",
            "const kept = payForm.dataUrl && payForm.dataUrl.name === f.name ? payForm.dataUrl : null; fileInfo = {adviceUrl: kept ? kept.url : URL.createObjectURL(f), adviceType: kept ? kept.type : f.type};", 'advice')
app = patch(app, """<button class="btn btn-pri" data-act="dl" data-d="${esc(p.advice)}">${ic('dl')}Download</button></div>`, true);
}
function docView""", """${p.adviceUrl && /^data:/.test(p.adviceUrl) ? `<a class="btn btn-pri" style="text-decoration:none" href="${p.adviceUrl}" download="${esc(p.advice)}">${ic('dl')}Download</a>` : `<button class="btn btn-pri" data-act="dl" data-d="${esc(p.advice)}">${ic('dl')}Download</button>`}</div>`, true);
}
function docView""", 'advice download')

# app: trainer can mark the shipper paid while Receivables is not part of training
app = patch(app, """box('','user',`${esc(member(l.claimedBy).name)} is working this load`, `${STATUS[st].label}.`);""",
            """box('','user',`${esc(member(l.claimedBy).name)} is working this load`, `${STATUS[st].label}.`, sa && l.outcome === 'issue' && !(l.ar && l.ar.shipperPaid) ? `<button class="btn btn-line" data-act="trShipPaid" data-id="${l.id}">Mark shipper paid (training)</button>` : '');""", 'trainer shipper paid')

css = rd('style.css') + rd('pickers.css') + """
.sb-out{margin-top:12px;width:100%;background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:10px;padding:8px 10px;font-size:13px;font-weight:600;cursor:pointer}
.sb-out:hover{background:rgba(255,255,255,.16)}
"""

html = f'''<!DOCTYPE html>
<html lang="en"><head>
<script>document.documentElement.style.visibility="hidden"</script>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="/js/config.js"></script>
<script src="/js/ls.js"></script>
<script src="/js/sync.js"></script>
<script>LS.protect("ap")</script><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Payables · Loadsmart Admin</title>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@500;600;700&family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
<style>{css}</style></head>
<body>
<div class="app"><aside class="sb" id="sb" aria-label="Main navigation"></aside>
<div class="main"><header class="top" id="top"></header><main class="page" id="page"></main></div></div>
<div class="scrim" id="scrim"></div>
<aside class="drawer" id="drawer" role="dialog" aria-modal="true" aria-labelledby="dr-t"></aside>
<div class="modal" id="modal" role="dialog" aria-modal="true"></div>
<div class="pop" id="pop" role="menu"></div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>
<script>{{
const LOGO = "{rd('logo.txt').strip()}";
{data}
{rd('train.js')}
{app}
window.PK_TODAY = () => TODAY;
}}</script>
<script>{rd('pickers.js')}</script>
</body></html>'''
OUT.write_text(html)
print(OUT, len(html))
