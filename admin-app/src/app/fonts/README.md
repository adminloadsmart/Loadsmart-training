# Self-hosted fonts

Loaded via `next/font/local` in `src/app/layout.tsx` — no build-time or runtime network
fetch (see `PROJECT_SETUP_STATUS.md`).

| File                     | Family           | Weight  | Source                     |
| ------------------------ | ---------------- | ------- | -------------------------- |
| `Inter-latin.woff2`      | Inter (variable) | 400–800 | Google Fonts, latin subset |
| `Poppins-Medium.woff2`   | Poppins          | 500     | Google Fonts, latin subset |
| `Poppins-SemiBold.woff2` | Poppins          | 600     | Google Fonts, latin subset |
| `Poppins-Bold.woff2`     | Poppins          | 700     | Google Fonts, latin subset |

Both families are licensed under the SIL Open Font License 1.1.
Exposed to Tailwind as `font-inter` / `font-sans` (`--font-inter`) and `font-poppins`
(`--font-poppins`).
