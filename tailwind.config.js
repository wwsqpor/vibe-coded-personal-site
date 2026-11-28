/** @type {import('tailwindcss').Config} */
const token = (name) => `rgb(var(--${name}) / <alpha-value>)`;

export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      // All colours come from CSS variables in src/index.css,
      // so light and dark themes are defined in one place.
      colors: {
        bg: token('bg'),
        raised: token('raised'),
        surface: token('surface'),
        line: token('line'),
        fg: token('fg'),
        muted: token('muted'),
        accent: token('accent'),
        'on-accent': token('on-accent'),
        brass: token('brass'),
        danger: token('danger'),
        bark: token('bark'),
      },
      fontFamily: {
        serif: ['Literata', 'Georgia', 'ui-serif', 'serif'],
        sans: ['"Golos Text"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      maxWidth: {
        page: '68rem',
      },
      transitionTimingFunction: {
        out: 'cubic-bezier(0.2, 0.7, 0.2, 1)',
      },
    },
  },
  plugins: [],
};
