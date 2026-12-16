// Applique le thème avant le premier rendu pour éviter un flash clair.
// Fichier externe : la politique de sécurité (CSP) interdit les scripts en ligne.
(function () {
  try {
    var saved = localStorage.getItem('bm-theme')
    var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  } catch (e) {
    document.documentElement.dataset.theme = 'light'
  }
})()
