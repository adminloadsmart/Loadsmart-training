#!/bin/bash
# Build the training Super Admin (static) into $2/public/sa2 from the admin-app source in $1.
set -e
SRC="$1"; REPO="$2"; BASE="${3:-/sa2}"
W="${TMPDIR:-/tmp}/sa-build"; rm -rf "$W"; mkdir -p "$W"
(cd "$SRC" && tar cf - --exclude=node_modules --exclude=.next --exclude=out --exclude=.git .) | (cd "$W" && tar xf -)
ln -s "$(cd "$SRC" && pwd)/node_modules" "$W/node_modules"  # run npm ci in the source folder first
cd "$W/src/app/(console)"
KEEP="layout.tsx overview all-loads employees blacklist receivables"
for d in *; do case " $KEEP " in *" $d "*) ;; *) rm -rf "$d";; esac; done
rm -rf ../auth employees/\[id\] employees/new
cat > receivables/page.tsx <<'P'
'use client';
import { useEffect } from 'react';
// Training: Receivables is Umar's own prototype page.
export default function ReceivablesRedirect() {
  useEffect(() => {
    window.location.replace('/m/receivables.html');
  }, []);
  return null;
}
P
cd "$W"
cat > next.config.ts <<P
import type { NextConfig } from 'next';
const nextConfig: NextConfig = { output: 'export', basePath: '$BASE', trailingSlash: true, devIndicators: false, images: { unoptimized: true }, experimental: { useTypeScriptCli: false } };
export default nextConfig;
P
cat > .env.local <<P
NEXT_PUBLIC_TRAINING=1
NEXT_PUBLIC_TRAINING_LIVE=1
NEXT_PUBLIC_TRAINING_READY=adash,loadboard,team-receivables,team,blacklist
NEXT_PUBLIC_API_BASE_URL=https://api.training
P
NODE_OPTIONS=--max-old-space-size=4096 npx next build --webpack 2>&1 | grep -E "rror|✓ Compiled|Route|○ /" | head -30
rm -rf "$REPO/public${BASE}"; mkdir -p "$REPO/public${BASE}"; cp -r out/. "$REPO/public${BASE}/"
du -sh "$REPO/public${BASE}"
