// Design tokens: electric blue primary, deep navy headers, off-white sections, thin light-gray borders.
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#2563EB', dark: '#1D4ED8', light: '#EFF6FF' }, // Electric Blue
        ink: '#0F172A',   // deep navy / slate (headers, dark bars)
        road: '#475569',  // body text (slate gray)
        paper: '#F8FAFC', // subtle off-white for section alternation
        line: '#E2E8F0',  // borders
      },
      boxShadow: { soft: '0 8px 30px -12px rgba(15, 23, 42, 0.18)', glow: '0 10px 30px -6px rgba(37, 99, 235, 0.55)' },
      fontFamily: { mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', '"Liberation Mono"', 'monospace'] },
    },
  },
  plugins: [],
};
