import type { Metadata } from 'next';
import localFont from 'next/font/local';
import { Toaster } from '@/components/ui/sonner';
import { StoreProvider } from '@/store/provider';
import { APP_CONTENT } from '@/data/common/app-content';
import './globals.css';

// Self-hosted (no build-time network fetch). Files: src/app/fonts/*.woff2 (SIL OFL 1.1).
const inter = localFont({
  src: [
    { path: './fonts/Inter-latin.woff2', weight: '400 800', style: 'normal' },
  ],
  variable: '--font-inter',
  display: 'swap',
  fallback: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
});

const poppins = localFont({
  src: [
    { path: './fonts/Poppins-Medium.woff2', weight: '500', style: 'normal' },
    { path: './fonts/Poppins-SemiBold.woff2', weight: '600', style: 'normal' },
    { path: './fonts/Poppins-Bold.woff2', weight: '700', style: 'normal' },
  ],
  variable: '--font-poppins',
  display: 'swap',
  fallback: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
});

const { title, description } = APP_CONTENT.metadata.root;

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    type: 'website',
  },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${poppins.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      {process.env.NEXT_PUBLIC_TRAINING_LIVE === '1' ? (
        <head>
          {/* Training site login layer (public/js) — must load before the app. */}
          {/* eslint-disable-next-line @next/next/no-sync-scripts */}
          <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2" />
          {/* eslint-disable-next-line @next/next/no-sync-scripts */}
          <script src="/js/config.js" />
          {/* eslint-disable-next-line @next/next/no-sync-scripts */}
          <script src="/js/ls.js" />
        </head>
      ) : null}
      <body className="h-full bg-background font-sans">
        <StoreProvider>
          <div className="flex h-full flex-col overflow-hidden rounded-lg border border-white p-2 m-0">
            {children}
          </div>
          <Toaster position="top-right" />
        </StoreProvider>
      </body>
    </html>
  );
}
