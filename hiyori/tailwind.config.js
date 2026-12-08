/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        washi: '#F7F5F0',
        sumi: '#1C1C1E',
        gold: { DEFAULT: '#C5A059', soft: '#DCC596', deep: '#A8853F' },
        amber: { mist: '#EBCB9C' },
        sage: { DEFAULT: '#A9B79B', mist: '#C9D2BC', deep: '#7D8C70' },
      },
      fontFamily: {
        serif: ['"Shippori Mincho"', '"Cormorant Garamond"', '"Noto Serif JP"', 'serif'],
        sans: ['Inter', '"Noto Sans JP"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        display: ['"Cormorant Garamond"', '"Shippori Mincho"', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(28,28,30,0.04), 0 8px 24px -12px rgba(28,28,30,0.10)',
        float: '0 24px 48px -24px rgba(28,28,30,0.28)',
        phone: '0 60px 120px -40px rgba(28,28,30,0.45), 0 30px 60px -30px rgba(28,28,30,0.30)',
      },
      transitionTimingFunction: {
        spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
        silk: 'cubic-bezier(0.22, 1, 0.36, 1)',
      },
      keyframes: {
        breathe: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.75' },
          '50%': { transform: 'scale(1.09)', opacity: '1' },
        },
        drift: {
          '0%': { transform: 'translate(0,0) rotate(0deg)' },
          '50%': { transform: 'translate(10px,-8px) rotate(180deg)' },
          '100%': { transform: 'translate(0,0) rotate(360deg)' },
        },
        floaty: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-5px)' },
        },
        screenIn: {
          '0%': { opacity: '0', transform: 'translateY(10px)', filter: 'blur(4px)' },
          '100%': { opacity: '1', transform: 'translateY(0)', filter: 'blur(0)' },
        },
        sheetIn: {
          '0%': { opacity: '0', transform: 'translateY(14px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        pop: {
          '0%': { transform: 'scale(1)' },
          '35%': { transform: 'scale(0.95)' },
          '70%': { transform: 'scale(1.025)' },
          '100%': { transform: 'scale(1)' },
        },
        ripple: {
          '0%': { transform: 'scale(0.4)', opacity: '0.55' },
          '100%': { transform: 'scale(2.6)', opacity: '0' },
        },
        fadeIn: { '0%': { opacity: '0' }, '100%': { opacity: '1' } },
        modalUp: {
          '0%': { transform: 'translateY(100%)' },
          '100%': { transform: 'translateY(0)' },
        },
      },
      animation: {
        breathe: 'breathe 8s ease-in-out infinite',
        'breathe-slow': 'breathe 11s ease-in-out infinite',
        drift: 'drift 26s linear infinite',
        'drift-rev': 'drift 34s linear infinite reverse',
        floaty: 'floaty 7s ease-in-out infinite',
        screenIn: 'screenIn 0.6s cubic-bezier(0.22,1,0.36,1) both',
        sheetIn: 'sheetIn 0.5s cubic-bezier(0.22,1,0.36,1) both',
        pop: 'pop 0.55s cubic-bezier(0.34,1.56,0.64,1)',
        ripple: 'ripple 0.9s cubic-bezier(0.22,1,0.36,1) forwards',
        fadeIn: 'fadeIn 0.35s ease-out both',
        modalUp: 'modalUp 0.55s cubic-bezier(0.22,1,0.36,1) both',
      },
    },
  },
  plugins: [],
};
