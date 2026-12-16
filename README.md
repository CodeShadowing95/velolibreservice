# Bikemapper

![Bikemapper : un vélo, une place, en temps réel](public/og.png)

Bikemapper affiche en direct les stations de vélos en libre-service, **compagnie par compagnie** (Vélo'v à Lyon, Villo! à Bruxelles, Sevici à Séville, dublinbikes à Dublin…). On choisit sa compagnie, on voit ses stations sur la carte, et on sait tout de suite où trouver un vélo ou une place libre.

**Démo : https://bikemapper.netlify.app**

[![Tests et build](https://github.com/CodeShadowing95/velolibreservice/actions/workflows/ci.yml/badge.svg)](https://github.com/CodeShadowing95/velolibreservice/actions/workflows/ci.yml)

## Le sujet

Le projet part d'un test technique : afficher sur une carte les stations de vélos de l'API JCDecaux, selon la compagnie choisie. Cette demande est le cœur de l'application :

- l'accueil présente les compagnies avec leur logo, leur ville et leurs chiffres du moment ;
- la carte ne montre que les stations de la compagnie choisie, et on en change à tout moment depuis la barre de badges, la recherche ou le bouton « Changer » ;
- le lien de la page garde la compagnie et la station ouvertes (`?ville=lyon&station=1002`), donc il se partage tel quel.

Le reste est allé plus loin que le sujet, pour répondre à la vraie question de quelqu'un qui cherche un vélo.

## Ce que fait l'application

| | |
| --- | --- |
| **Accueil par compagnie** | Cartes avec logo, nombre de stations, vélos disponibles et vélos électriques. Filtre par compagnie, ville ou pays. |
| **Comparer les compagnies** | Tableau triable : stations, vélos disponibles, part d'électriques, taux de stations vides, remplissage. |
| **Autour de moi** | Ouvre la compagnie et la station la plus proche. Au démarrage, seulement si la géolocalisation a déjà été acceptée : aucune demande surprise. |
| **Carte** | Regroupement des stations, marqueurs qui apparaissent en vague, vol de caméra dont la durée suit la distance, cinq styles de carte. |
| **Fiche station** | Vélos mécaniques et électriques, places libres, itinéraire à pied, partage du lien. |
| **Un vélo ou une place** | La carte se recolore selon ce qu'on cherche, avec un filtre « électriques ». |
| **Plan B** | Quand une station est vide ou presque, la fiche propose la plus proche qui convient. |
| **Trajet A → B** | Station de départ avec un vélo, station d'arrivée avec une place, temps à pied et à vélo, tracé animé. |
| **Pouls de la ville** | Replay animé des dernières 24 heures : départs, arrivées, vélos en circulation. |
| **Mode sombre** | Suit le réglage du système, se change d'un bouton, et le fond de carte suit. |
| **Aperçu de partage** | Image et titre quand le lien est collé sur LinkedIn, WhatsApp ou Slack. |

L'interface est pensée pour le mobile (panneau en tiroir), se pilote au clavier, annonce ses changements aux lecteurs d'écran et respecte `prefers-reduced-motion`.

## Choix techniques

**Vite, React 18, Tailwind CSS, react-map-gl et mapbox-gl**, Lato et Roboto servies localement par Fontsource, fonctions Netlify côté serveur.

- **La clé JCDecaux ne quitte jamais le serveur.** Le navigateur appelle `/api/jcdecaux/...` ; une fonction Netlify ajoute la clé, n'accepte que les routes `contracts` et `stations`, et met les réponses en cache 30 secondes. Voir [plus bas](#comment-la-clé-jcdecaux-reste-privée).
- **Un seul appel pour toutes les compagnies.** Les stations sont chargées une fois, regroupées par contrat, puis rafraîchies chaque minute. Les chiffres de l'accueil et de la comparaison sont calculés à partir de ces mêmes données, sans requête de plus.
- **La logique vit hors des composants.** Recherche, choix des stations d'un trajet, plan B et statistiques sont des fonctions pures dans `src/lib`, donc simples à tester.
- **Les stations sont dessinées par Mapbox, pas par React.** Des centaines de marqueurs passent par une source GeoJSON avec regroupement, ce qui garde la carte fluide sur mobile.
- **Un thème par variables CSS.** Les couleurs Tailwind pointent vers des variables ; le mode sombre ne change que ces variables. Un petit script externe applique le thème avant le premier affichage, sans script en ligne, pour rester compatible avec la politique de sécurité du site.
- **En-têtes de sécurité** dans `netlify.toml` : Content-Security-Policy stricte, pas de script en ligne, géolocalisation limitée au site.

```
src/
  App.jsx            état de l'application et orchestration
  components/        accueil, carte, panneau, fiche station, trajet, pouls
  hooks/             chargement des données, thème
  lib/               recherche, disponibilités, trajet, statistiques, géométrie
netlify/functions/   proxy JCDecaux, collecte et lecture du pouls
tests/               tests unitaires (Vitest)
```

## Tests

```bash
npm test        # 36 tests unitaires
npm run lint
```

Les tests couvrent la recherche (accents, compagnies, limites), le choix des stations d'un trajet, le plan B et les statistiques par compagnie. À chaque pull request, GitHub Actions lance le lint, les tests et le build (`.github/workflows/ci.yml`).

## Lancer le projet

```bash
npm install
cp .env.example .env   # puis renseigner les deux variables
npm run dev
```

| Variable | Où | Rôle |
| --- | --- | --- |
| `VITE_MAPBOX_TOKEN` | navigateur | Jeton public Mapbox (`pk.…`). À restreindre à vos URL dans le tableau de bord Mapbox. |
| `JCDECAUX_API_KEY` | serveur uniquement | Clé de l'API JCDecaux. Sans préfixe `VITE_`, elle n'est jamais incluse dans le code envoyé au navigateur. |

Autres scripts : `npm run build` (build de production dans `dist/`) et `npm run preview` (aperçu du build, sans les fonctions Netlify ; `netlify dev` permet de les tester en local).

## Comment la clé JCDecaux reste privée

Un jeton Mapbox est public par nature : on le protège en le limitant à ses URL. Une clé JCDecaux, elle, donne accès au compte : elle ne doit pas se retrouver dans le navigateur.

- En développement, le proxy de `vite.config.js` ajoute la clé aux appels `/api/jcdecaux`.
- En production, la fonction `netlify/functions/jcdecaux.mjs` fait la même chose.

Dans les deux cas, la clé est lue dans une variable sans préfixe `VITE_`, que Vite n'inclut jamais dans le bundle.

## Déploiement

Le site est déployé sur Netlify, relié à ce dépôt : chaque pull request reçoit une preview, et la branche `main` part en production. Les deux variables se règlent dans les paramètres du site. Pensez à ajouter l'URL de chaque preview aux URL autorisées du jeton Mapbox, sinon le fond de carte ne s'affiche pas.

### Pouls de la ville

La fonction planifiée `pouls-collecte.mjs` relève toutes les 10 minutes le nombre de vélos de chaque station et l'ajoute au fichier du jour dans Netlify Blobs (magasin `pouls`, 8 jours conservés). `pouls.mjs` sert les dernières 24 heures sur `/api/pouls/:ville`. Les fonctions planifiées ne tournent qu'en production : le replay devient disponible environ une heure après une première mise en ligne.

## Crédits

Conception et développement : [Patrick Namegni](https://patrktech.com).
Données : API JCDecaux. Fond de carte : Mapbox. Les logos appartiennent à leurs compagnies respectives.
