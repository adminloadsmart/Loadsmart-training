import type { Config } from 'tailwindcss';
import tailwindcssAnimate from 'tailwindcss-animate';

const config: Config = {
  darkMode: ['class'],
  content: ['./src/**/*.{js,ts,jsx,tsx,mdx}'],
  theme: {
    extend: {
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
        xl: 'calc(var(--radius) + 4px)',
        '2xl': 'calc(var(--radius) + 8px)',
      },
      fontFamily: {
        sans: [
          'var(--font-inter)',
          'Inter',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
        inter: [
          'var(--font-inter)',
          'Inter',
          'system-ui',
          '-apple-system',
          'sans-serif',
        ],
        poppins: [
          'var(--font-poppins)',
          'Poppins',
          'Inter',
          'system-ui',
          'sans-serif',
        ],
      },
      fontSize: {
        // Design-system spec typography scale (compose with font-poppins / font-inter)
        h1: ['36px', { lineHeight: '1.15', fontWeight: '700' }], // Poppins Bold 32–40px
        h2: ['28px', { lineHeight: '1.2', fontWeight: '600' }], // Poppins SemiBold 24–32px
        h3: ['22px', { lineHeight: '1.3', fontWeight: '500' }], // Poppins Medium 20–24px
        body: ['16px', { lineHeight: '1.5', fontWeight: '400' }], // Inter Regular 16px
        small: ['14px', { lineHeight: '1.5', fontWeight: '400' }], // Inter Regular 14px
        button: ['16px', { lineHeight: '1', fontWeight: '500' }], // Poppins Medium 16px
      },
      fontWeight: {
        regular: '400', // Inter regular
        medium: '500', // Inter & Poppins medium
        semibold: '600', // Inter & Poppins semibold
        bold: '700', // Inter & Poppins bold
        extrabold: '800', // Poppins extrabold
      },
      colors: {
        background: 'hsl(var(--background))',
        'brand-orange': 'hsl(var(--brand-orange))',
        'brand-orange-foreground': 'hsl(var(--brand-orange-foreground))',
        // foreground: 'hsl(var(--foreground))',
        foreground: 'hsl(var(--slate-900))',
        'muted-text': 'hsl(var(--muted-text))', //light gray
        'slate-text': 'hsl(var(--slate-text))',
        'slate-900': 'hsl(var(--slate-900))',
        'hover-light': 'hsl(var(--hover-light))',
        'hover-primary': 'hsl(var(--hover-primary))',
        'head-table': 'hsl(var(--head-table))',
        'button-bg': 'hsl(var(--button-bg))',
        card: {
          DEFAULT: 'hsl(var(--card))', //WHITE
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        // --- Design-system spec palette (client source of truth) ---
        primary: {
          DEFAULT: 'hsl(var(--primary))', // #2563EB
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))', // #1E3A8A (header/sidebar/footer)
          foreground: 'hsl(var(--secondary-foreground))',
        },
        tertiary: {
          DEFAULT: 'hsl(var(--tertiary))', // #14B8A6 (analytics/charts/tracking)
          foreground: 'hsl(var(--tertiary-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))', // #F97316 (CTA/notifications)
          foreground: 'hsl(var(--accent-foreground))',
        },
        success: {
          DEFAULT: 'hsl(var(--success))', // #22C55E
          foreground: 'hsl(var(--success-foreground))',
        },
        warning: {
          DEFAULT: 'hsl(var(--warning))', // #F59E0B
          foreground: 'hsl(var(--warning-foreground))',
        },
        error: {
          DEFAULT: 'hsl(var(--error))', // #EF4444
          foreground: 'hsl(var(--error-foreground))',
        },
        info: {
          DEFAULT: 'hsl(var(--info))', // #0EA5E9
          foreground: 'hsl(var(--info-foreground))',
        },
        surface: 'hsl(var(--surface))', // #FFFFFF (cards/tables)
        'text-primary': 'hsl(var(--text-primary))', // #111827
        'text-secondary': 'hsl(var(--text-secondary))', // #6B7280
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))', // = text-secondary #6B7280
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))', // aliased to error #EF4444
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        'table-header': 'hsl(210 40% 98%)',
        chart: {
          1: 'var(--chart-1)',
          2: 'var(--chart-2)',
          3: 'var(--chart-3)',
          4: 'var(--chart-4)',
          5: 'var(--chart-5)',
        },
        sidebar: {
          DEFAULT: 'hsl(var(--sidebar))',
          foreground: 'hsl(var(--sidebar-foreground))',
          primary: 'hsl(var(--sidebar-primary))',
          'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
          accent: 'hsl(var(--sidebar-accent))',
          'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
          border: 'hsl(var(--sidebar-border))',
          ring: 'hsl(var(--sidebar-ring))',
        },
      },
    },
  },
  plugins: [tailwindcssAnimate],
};

export default config;
