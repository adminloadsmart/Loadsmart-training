"""Builds public/m/receivables.html from Umar's Receivables prototype (receivables-prototype.html).

The prototype runs on its own sample data for now (nothing is saved). Training changes:
login guard for Super Admin and the Receivables team, and Sign out in place of the
"View the console as" / "Switch user" pickers. Run: python3 tools/ar/build.py
"""
import pathlib
HERE = pathlib.Path(__file__).parent
OUT = HERE.parent.parent / 'public' / 'm' / 'receivables.html'
src = (HERE / 'receivables-prototype.html').read_text()

def patch(s, old, new, name, count=1):
    n = s.count(old)
    if n != count:
        raise SystemExit(f'{name}: expected {count}, found {n}')
    return s.replace(old, new)

head = '''<head><script>document.documentElement.style.visibility="hidden"</script>
<script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
<script src="/js/config.js"></script>
<script src="/js/ls.js"></script>
<script>LS.protect("ar")</script>'''
src = patch(src, '<head>', head, 'head')
SIGN_OUT = '<button type="button" onclick="LS.logout()">Sign out</button>'
src = patch(src, '''<label for="who">View the console as</label><select id="who" data-ch="user">${USERS.map(u => `<option${u === S.user ? ' selected' : ''}>${u}</option>`).join('')}</select>
      <button class="reset" data-a="reset">Reset sample data</button>''', '<div class="rl" style="margin-top:6px">Practice data · not saved</div>' + SIGN_OUT.replace('<button', '<button class="reset"'), 'seat A')
src = patch(src, '''<label class="sr" for="who">Switch user</label><select id="who" data-ch="user">${USERS.map(u=>`<option${u===S.user?' selected':''}>${u}</option>`).join('')}</select><button data-a="reset">Reset sample data</button>''', SIGN_OUT, 'seat B')
src = patch(src, 'Prototype · signed in as', 'Practising as', 'label')
OUT.write_text(src)
print('wrote', OUT, len(src))
