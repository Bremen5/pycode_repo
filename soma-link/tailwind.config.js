/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#EEF2F1',
        ink: { DEFAULT: '#13294B', 2: '#45566B', 3: '#6F7D8C' },
        line: '#D8E0DF',
        teal: { DEFAULT: '#256F6E', soft: '#DCEBE8', deep: '#1A4D5A' },
        sage: { DEFAULT: '#7E9B7C', soft: '#E4ECE2' },
        vital: '#3A6FB5',
        signal: { DEFAULT: '#C9822E', soft: '#F6E9D8' },
      },
      fontFamily: {
        sans: ['"Zen Kaku Gothic New"', '"Hiragino Sans"', '"Noto Sans JP"', 'system-ui', 'sans-serif'],
        num: ['"IBM Plex Sans"', '"Zen Kaku Gothic New"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
