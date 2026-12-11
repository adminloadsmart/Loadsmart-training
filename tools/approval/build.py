import json,re
orig=open('orig.html').read().split('\n')
# app stylesheet: from line 7 '<style>' through the line ending with '</style>' before the chrome style
end=[i for i,l in enumerate(orig) if l.rstrip().endswith('</style>')][0]
css='\n'.join(orig[6:end+1])
icons=json.load(open('icons.json'))
I={k:v['inner'] for k,v in icons.items() if k!='logo'}
js='\n'.join(open(f).read() for f in ['app1.js','app2.js','app3.js','app4.js'])
extra=open('extra.css').read()
html=f'''<!DOCTYPE html>
<html lang="en" class="inter_b9d7785-module__VGToaq__variable poppins_60d4a3a5-module__RnlLyq__variable h-full antialiased">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Loadsmart · Approvals</title>
<meta name="claude:search" content="A clickable prototype of the Loadsmart admin console for the Approval team. It covers the shipper verification queue, the review of one application from online KYC through physical KYC to final approval, and posting a load on behalf of an approved shipper. It checks the GST legal name against the onboarding name. Dark navy sidebar, white cards and a live load preview, like an operations back office.">
{css}
<style>
{extra}
</style>
</head>
<body class="h-full bg-background font-sans">
<div id="root"></div>
<div id="overlay"></div>
<div id="toast" class="xp-toast-host" aria-live="polite"></div>
<script>window.__ICONS={json.dumps(I)};</script>
<script>
{js}
</script>
</body>
</html>'''
open('prototype.html','w').write(html)
HEAD='''<head>
<script>document.documentElement.style.visibility="hidden"</script>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="/js/config.js"></script>
<script src="/js/ls.js"></script>
<script>LS.protect("approval")</script>'''
train=html.replace('<head>',HEAD,1)
open('approval-train.html','w').write(train)
stub=open('stub.js').read()
open('approval-test.html','w').write(html.replace('<head>','<head>\n<script>'+stub+'</script>',1))
print(len(html))
