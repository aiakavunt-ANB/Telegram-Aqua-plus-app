import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Aqua Plus — premium ko'k-oq palitra
        aqua: {
          50: '#eff8ff',
          100: '#daeeff',
          200: '#bde2ff',
          300: '#8fd0ff',
          400: '#5ab5fd',
          500: '#3496f9',
          600: '#1e77ee',
          700: '#1760db',
          800: '#1a4fb1',
          900: '#1b448b',
          950: '#152b54',
        },
        ink: {
          50: '#f6f7f9',
          100: '#eceef2',
          200: '#d5dae2',
          300: '#b0bac9',
          400: '#8595ab',
          500: '#667890',
          600: '#526177',
          700: '#434f61',
          800: '#3a4352',
          900: '#343b47',
          950: '#23272f',
        },
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(21, 43, 84, 0.04), 0 4px 16px rgba(21, 43, 84, 0.06)',
        'card-hover': '0 2px 4px rgba(21, 43, 84, 0.06), 0 12px 28px rgba(21, 43, 84, 0.10)',
        float: '0 8px 30px rgba(21, 43, 84, 0.14)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.125rem',
        '3xl': '1.5rem',
      },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'slide-up': {
          from: { opacity: '0', transform: 'translateY(12px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        'slide-down-sheet': {
          from: { transform: 'translateY(100%)' },
          to: { transform: 'translateY(0)' },
        },
        shimmer: { '100%': { transform: 'translateX(100%)' } },
        'scale-in': {
          from: { opacity: '0', transform: 'scale(.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'fade-in': 'fade-in .25s ease-out both',
        'slide-up': 'slide-up .32s cubic-bezier(.2,.8,.2,1) both',
        sheet: 'slide-down-sheet .28s cubic-bezier(.2,.8,.2,1) both',
        'scale-in': 'scale-in .2s ease-out both',
      },
    },
  },
  plugins: [],
};

export default config;
