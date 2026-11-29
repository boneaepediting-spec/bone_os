/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    // Только две насыщенности SF Pro: Light и Medium
    fontWeight: {
      light: '300',
      normal: '500',
      medium: '500',
      semibold: '500',
      bold: '500',
    },
    extend: {
      colors: {
        bg: '#0F0518',
        panel: '#1B0E2E',
        card: '#17102A',
        field: '#0F0518',
        line: '#2E1B47',
        accent: '#9146FF',
        accent2: '#B892F2',
        ink: '#F5F3F7',
        sub: '#A59CAF',
        mute: '#6B6478',
        ok: '#3D9A5C',
        warn: '#D9A03B',
        bad: '#E06B6B',
      },
      keyframes: {
        fade: { from: { opacity: 0 }, to: { opacity: 1 } },
        pop: { from: { opacity: 0, transform: 'scale(0.96) translateY(6px)' }, to: { opacity: 1, transform: 'none' } },
        rise: { from: { opacity: 0, transform: 'translateY(8px)' }, to: { opacity: 1, transform: 'none' } },
      },
      animation: {
        fade: 'fade 0.15s ease',
        pop: 'pop 0.18s ease',
        rise: 'rise 0.3s cubic-bezier(0.22, 1, 0.36, 1)',
      },
    },
  },
  plugins: [],
};
