import asyncio, json, re
from playwright.async_api import async_playwright
SRC = {'placement':'/home/claude/loadsmart-training/public/m/placement.html',
       'tracking':'/home/claude/loadsmart-training/public/m/tracking.html',
       'ap':'/home/claude/ap/index.html'  # Payables prototype as published (tools/ap/build.py output without the training layer)}
async def main():
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for k, f in SRC.items():
            s = open(f).read()
            s = re.sub(r'<script src="https://cdn[^"]*"></script>', '', s)
            s = s.replace('<script src="/js/config.js"></script>','').replace('<script src="/js/ls.js"></script>','').replace('<script src="/js/sync.js"></script>','')
            s = s.replace('<script>LS.protect("%s")</script>' % k, '')
            i = s.rfind('}</script>')
            # last block-closing brace of the main app script
            j = s.rfind('\n}</script>')
            idx = j if j > 0 else i
            inj = "\ntry{window.__L=JSON.parse(JSON.stringify(LOADS));window.__M=JSON.parse(JSON.stringify(MEMBERS));window.__B=typeof BROKERS!=='undefined'?Object.keys(BROKERS):[];window.__T=typeof TODAY!=='undefined'?TODAY:null;window.__ST=typeof ST!=='undefined'?JSON.parse(JSON.stringify(ST)):(typeof STAGES!=='undefined'?JSON.parse(JSON.stringify(STAGES)):null);}catch(e){window.__E=String(e)}\n"
            s = s[:idx] + inj + s[idx:]
            open(f'/tmp/seed/{k}.html','w').write(s)
            pg = await b.new_page(); errs=[]
            pg.on('pageerror', lambda e: errs.append(str(e)))
            await pg.goto(f'file:///tmp/seed/{k}.html'); await pg.wait_for_timeout(500)
            d = await pg.evaluate("({L:window.__L, M:window.__M, B:window.__B, T:window.__T, E:window.__E, ST:window.__ST})")
            print(k, 'loads', len(d['L'] or []), 'members', [m['id'] for m in d['M'] or []], 'brokers', d['B'], 'today', d['T'], 'err', d['E'], errs[:2])
            out[k] = d
        await b.close()
    json.dump(out, open(__file__.rsplit('/',1)[0] + '/samples.json','w'))
asyncio.run(main())
