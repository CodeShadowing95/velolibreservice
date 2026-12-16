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
        brume: '#F3F1EC',
        surface: '#FFFFFF',
        encre: '#17212B',
        sauge: { DEFAULT: '#2E6B5E', fonce: '#1F4C42', clair: '#8CC2B3' },
        menthe: '#DCEBE5',
        abricot: { DEFAULT: '#E9A15E', texte: '#9A5419' },
        galet: '#9AA3AD',
        ardoise: '#5B6673',
        ligne: '#E2DED6',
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
