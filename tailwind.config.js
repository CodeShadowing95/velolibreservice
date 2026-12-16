/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        lato: ['Lato', 'system-ui', 'sans-serif'],
        roboto: ['Roboto', 'system-ui', 'sans-serif'],
        sans: ['Lato', 'system-ui', 'sans-serif'],
      },
      colors: {
        brume: 'rgb(var(--brume) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        pastille: 'rgb(var(--pastille) / <alpha-value>)',
        encre: 'rgb(var(--encre) / <alpha-value>)',
        sauge: { DEFAULT: 'rgb(var(--sauge) / <alpha-value>)', fonce: 'rgb(var(--sauge-fonce) / <alpha-value>)', clair: '#8CC2B3' },
        menthe: 'rgb(var(--menthe) / <alpha-value>)',
        abricot: { DEFAULT: '#E9A15E', texte: 'rgb(var(--abricot-texte) / <alpha-value>)' },
        galet: 'rgb(var(--galet) / <alpha-value>)',
        ardoise: 'rgb(var(--ardoise) / <alpha-value>)',
        ligne: 'rgb(var(--ligne) / <alpha-value>)',
        nuit: '#17212B',
      },
      boxShadow: {
        doux: '0 8px 30px rgba(23,33,43,.08)',
        badge: '0 2px 10px rgba(23,33,43,.16)',
        panneau: '0 12px 40px rgba(23,33,43,.10)',
        fiche: '0 18px 50px rgba(23,33,43,.16)',
      },
      transitionTimingFunction: {
        doux: 'cubic-bezier(.22,1,.36,1)',
        vol: 'cubic-bezier(.65,0,.35,1)',
      },
    },
  },
  plugins: [],
}
