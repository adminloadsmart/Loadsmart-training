"""Balanced extraction of <section class="xp-screen" id="..."> blocks (screens can contain nested <section> tags)."""
import re
def sections(src):
    out = {}
    for m in re.finditer(r'<section class="xp-screen" id="([^"]+)">', src):
        depth, i = 0, m.start()
        for t in re.finditer(r'<(/?)section\b[^>]*>', src[m.start():]):
            depth += -1 if t.group(1) else 1
            if depth == 0:
                end = m.start() + t.end(); break
        out[m.group(1)] = (m.start(), end)
    return out
