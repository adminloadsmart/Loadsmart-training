import re, base64, sys, pathlib, mimetypes
out = pathlib.Path(sys.argv[1]); page = sys.argv[2]; dest = sys.argv[3]
html = (out / page / 'index.html').read_text()
def datauri(p):
    f = out / p.lstrip('/')
    mt = mimetypes.guess_type(str(f))[0] or ('font/woff2' if str(f).endswith('woff2') else 'application/octet-stream')
    return f'data:{mt};base64,' + base64.b64encode(f.read_bytes()).decode()
def fix_css(css):
    return re.sub(r'url\((/_next/static/media/[^)]+)\)', lambda m: 'url(' + datauri(m.group(1)) + ')', css)
def fix_js(js):
    for p in re.findall(r'"(/(?:logo|icons|assets)/[^"]+)"', js):
        f = out / p.lstrip('/')
        if f.exists(): js = js.replace(f'"{p}"', '"' + datauri(p) + '"')
    js = js.replace('let{pathname:t}=new URL(e.src),r=t.indexOf("/_next/")', 'let{pathname:t}=new URL(e.src||"http://x/_next/x"),r=t.indexOf("/_next/")')
    return js.replace('</script', '<\\/script')
html = re.sub(r'<link rel="stylesheet" href="([^"]+)"[^>]*/?>', lambda m: '<style>' + fix_css((out / m.group(1).lstrip('/')).read_text()) + '</style>', html)
html = re.sub(r'<link rel="preload"[^>]*/?>', '', html)
html = re.sub(r'<link rel="(?:icon|modulepreload)"[^>]*/?>', '', html)
html = re.sub(r'<script src="([^"]+)"[^>]*></script>', lambda m: '<script>' + fix_js((out / m.group(1).lstrip('/')).read_text()) + '</script>', html)
for p in set(re.findall(r'src="(/(?:logo|icons|assets)/[^"]+)"', html)):
    html = html.replace(f'src="{p}"', 'src="' + datauri(p) + '"')
for p in set(re.findall(r'/_next/static/media/[^"\\]+', html)):
    html = html.replace(p, datauri(p))
for p in set(re.findall(r'/_next/static/css/[^"\\]+', html)):
    html = html.replace(p, 'data:text/css,')
shim = '''<script>(function(){if(location.origin!=='null')return;var U=URL;function F(u,b){if(b==='null'||(b==null&&typeof u==='string'&&u.charAt(0)==='/'))b='http://localhost';return b==null?new U(u):new U(u,b)}F.prototype=U.prototype;Object.setPrototypeOf(F,U);window.URL=F;})()</script>'''
html = html.replace('<head>', '<head>' + shim, 1)
html = html.replace('<title>', '<title>Blacklist · Prototype · ', 1) if False else html
pathlib.Path(dest).write_text(html)
print(dest, len(html), 'remaining external:', re.findall(r'(?:src|href)="/[^"]*"', html)[:10])
