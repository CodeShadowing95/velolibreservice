// Jeton public Mapbox. L'ancien nom (VITE_REACT_APP_MAPBOX_ACCESS_TOKEN) reste accepté
// pour ne pas casser un déploiement dont les variables n'ont pas encore été renommées.
export const MAPBOX_TOKEN =
  import.meta.env.VITE_MAPBOX_TOKEN || import.meta.env.VITE_REACT_APP_MAPBOX_ACCESS_TOKEN || ''
