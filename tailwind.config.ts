import type { Config } from 'tailwindcss';
import typography from '@tailwindcss/typography';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: 'var(--brand-primary, #1B3A4B)',
          'primary-dark': 'var(--brand-primary-dark, #122835)',
          accent: 'var(--brand-accent, #0D9488)',
          'accent-light': 'var(--brand-accent-light, #CCFBF1)',
          warm: '#F7F5F0',
          sand: '#ECE8DF',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['Georgia', 'Cambria', 'Times New Roman', 'serif'],
      },
      typography: {
        DEFAULT: {
          css: {
            maxWidth: 'none',
            color: '#1f2937',
            a: {
              color: 'var(--brand-accent, #0D9488)',
              fontWeight: '500',
              textDecoration: 'underline',
              textUnderlineOffset: '3px',
            },
            h2: {
              color: 'var(--brand-primary, #1B3A4B)',
              fontWeight: '700',
              marginTop: '2em',
              marginBottom: '0.75em',
            },
            h3: {
              color: 'var(--brand-primary, #1B3A4B)',
              fontWeight: '600',
            },
            table: {
              width: '100%',
              borderCollapse: 'collapse',
              marginTop: '1.5em',
              marginBottom: '1.5em',
            },
            th: {
              backgroundColor: '#f1f5f9',
              color: 'var(--brand-primary, #1B3A4B)',
              fontWeight: '600',
              padding: '0.75rem 1rem',
              borderBottom: '2px solid #cbd5e1',
              textAlign: 'start',
            },
            td: {
              padding: '0.75rem 1rem',
              borderBottom: '1px solid #e2e8f0',
              verticalAlign: 'top',
            },
          },
        },
      },
    },
  },
  plugins: [typography],
};

export default config;
