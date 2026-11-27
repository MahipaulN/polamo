// Colours come from CSS variables (see src/index.css), which mirror src/design/tokens.js.
const v = (name) => `rgb(var(--${name}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        soil: { DEFAULT: v('soil'), soft: v('soil-soft') },
        straw: v('straw'),
        husk: v('husk'),
        furrow: v('furrow'),
        leaf: { DEFAULT: v('leaf'), deep: v('leaf-deep'), wash: v('leaf-wash') },
        sunrise: { DEFAULT: v('sunrise'), wash: v('sunrise-wash') },
        sky: { DEFAULT: v('sky'), wash: v('sky-wash') },
        clay: { DEFAULT: v('clay'), wash: v('clay-wash') },
        onleaf: v('on-leaf'),
        onsun: v('on-sun'),
      },
      fontFamily: {
        display: ['"Young Serif"', '"Baloo Tamma 2"', '"Baloo 2"', 'Georgia', 'serif'],
        sans: ['"Hanken Grotesk"', '"Baloo Tamma 2"', '"Baloo 2"', 'system-ui', 'sans-serif'],
      },
      fontSize: {
        // Modular scale, ratio 1.25 from 16px
        'xs': ['0.8rem', { lineHeight: '1.15rem' }],
        'sm': ['0.9rem', { lineHeight: '1.3rem' }],
        'base': ['1rem', { lineHeight: '1.55rem' }],
        'lg': ['1.25rem', { lineHeight: '1.75rem' }],
        'xl': ['1.5625rem', { lineHeight: '2rem' }],
        '2xl': ['1.953rem', { lineHeight: '2.35rem' }],
        '3xl': ['2.441rem', { lineHeight: '2.75rem' }],
        '4xl': ['3.052rem', { lineHeight: '3.2rem' }],
      },
      borderRadius: {
        tag: '0.9rem 0.9rem 1.4rem 0.9rem',
      },
      boxShadow: {
        lift: '0 1px 0 rgb(var(--furrow)), 0 10px 24px -14px rgb(var(--soil) / 0.35)',
        press: 'inset 0 -3px 0 rgb(0 0 0 / 0.18)',
      },
      maxWidth: {
        page: '72rem',
        read: '38rem',
      },
    },
  },
  plugins: [],
};
