# Bikemapper · vélos en libre-service en temps réel

Carte des stations de vélos en libre-service des réseaux JCDecaux (Lyon, Toulouse, Bruxelles, Séville, Dublin…), avec la disponibilité des vélos mécaniques, électriques et des places libres, mise à jour chaque minute.

En ligne : https://bikemapper.netlify.app

## Fonctionnalités

- Carte Mapbox avec regroupement des stations, apparition des marqueurs en vague et vol de caméra dont la durée suit la distance parcourue.
- Recherche accessible (clavier, lecteur d'écran) de stations et de villes, sans tenir compte des accents.
- Fiche station : vélos mécaniques et électriques, places libres, itinéraire à pied, partage d'un lien direct (`?ville=lyon&station=1002`).
- Géolocalisation vers la station disponible la plus proche.
- Cinq styles de carte, mémorisés d'une visite à l'autre.
- Interface adaptée au mobile (panneau en tiroir) et respect de `prefers-reduced-motion`.

## Stack

Vite, React 18, Tailwind CSS, react-map-gl + mapbox-gl, Lato et Roboto via Fontsource, fonction Netlify pour l'API JCDecaux.

## Installation

```bash
npm install
cp .env.example .env   # puis renseigner les deux variables
npm run dev
```

### Variables d'environnement

| Variable | Où | Rôle |
| --- | --- | --- |
| `VITE_MAPBOX_TOKEN` | navigateur | Jeton public Mapbox (`pk.…`). Restreignez-le à vos URL dans le tableau de bord Mapbox. |
| `JCDECAUX_API_KEY` | serveur uniquement | Clé de l'API JCDecaux. Sans préfixe `VITE_`, elle n'est jamais incluse dans le bundle. |

En production, définissez ces deux variables dans les réglages du site Netlify.

## Comment la clé JCDecaux reste privée

Le front appelle `/api/jcdecaux/vls/v3/...` :

- en développement, le proxy de `vite.config.js` ajoute la clé ;
- en production, la fonction `netlify/functions/jcdecaux.mjs` l'ajoute, n'autorise que les routes `contracts` et `stations`, et met les réponses en cache 30 secondes.

## Scripts

- `npm run dev` : serveur de développement
- `npm run build` : build de production dans `dist/`
- `npm run lint` : ESLint
- `npm run preview` : aperçu du build (sans la fonction Netlify ; utilisez `netlify dev` pour la tester en local)

## Crédits

Conception et développement : [Patrick Namegni](https://patrktech.com). Données : API JCDecaux. Fond de carte : Mapbox.
