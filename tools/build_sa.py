#!/usr/bin/env python3
"""Build public/sa/index.html from Umar's Super Admin export (snapshots/super-admin.html).

Keeps every screen's markup and CSS as exported. Removes only the export's
"Prototype" switcher bar and its script, then adds the login guard, the live-data
scripts and the drawer styles. Re-run after replacing the snapshot.
"""
import re, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
src = (root / 'snapshots/super-admin.html').read_text(encoding='utf-8')

# 1. Drop the export's switcher bar and its script (the last <script> in the file).
src = re.sub(r'<nav class="xp-bar">.*?</nav>', '', src, count=1, flags=re.S)
src = re.sub(r'<script>\s*const screens = \[\.\.\.document\.querySelectorAll\(\'\.xp-screen\'\)\].*?</script>', '', src, flags=re.S)

# 1b. Post as Shipper is exported as three screens with no form in them; keep the first as
#     'post-as-shipper' (the app draws the steps) and drop the other two.
src = src.replace('<section class="xp-screen" id="1-pick-the-shipper">', '<section class="xp-screen" id="post-as-shipper">')
for sid in ('2-the-load-form', '3-posted'):
    src = re.sub(r'<section class="xp-screen" id="%s">.*?</section>' % sid, '', src, count=1, flags=re.S)
src = re.sub(r'href="#(1-pick-the-shipper|2-the-load-form|3-posted)"', 'href="#post-as-shipper"', src)

# 2. Full-height screens now that the bar is gone; hide every screen until the app picks one.
src = src.replace('</head>', '''<style>:root{--xp-nav:0px}</style>
<link rel="stylesheet" href="/css/snap.css">
<script>document.documentElement.style.visibility="hidden"</script>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="/js/config.js"></script>
<script src="/js/ls.js"></script>
</head>''', 1)

# 3. Live-data scripts at the end of the body.
src = src.replace('</body>', '<script src="/js/snap.js"></script>\n<script src="/js/sa.js"></script>\n</body>', 1)

out = root / 'public/sa/index.html'
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(src, encoding='utf-8')
print('wrote', out, len(src), 'bytes;', src.count('class="xp-screen"'), 'screens')
