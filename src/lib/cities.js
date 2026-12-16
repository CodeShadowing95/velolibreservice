// Métadonnées d'affichage des contrats JCDecaux. La liste des villes vient de l'API ;
// ce fichier ne fournit que le nom lisible, le pays et un centre de repli.

export const CITY_META = {
  amiens: { label: 'Amiens', country: 'France', center: [2.2957, 49.8942] },
  besancon: { label: 'Besançon', country: 'France', center: [6.0244, 47.238] },
  brisbane: { label: 'Brisbane', country: 'Australie', center: [153.0235, -27.469] },
  bruxelles: { label: 'Bruxelles', country: 'Belgique', center: [4.3517, 50.8466] },
  'cergy-pontoise': { label: 'Cergy-Pontoise', country: 'France', center: [2.0389, 49.0528] },
  creteil: { label: 'Créteil', country: 'France', center: [2.4531, 48.7771] },
  dublin: { label: 'Dublin', country: 'Irlande', center: [-6.2603, 53.3498] },
  jcdecauxbike: { label: 'JCDecaux Bike', country: 'France', center: [1.9454, 48.7996] },
  lillestrom: { label: 'Lillestrøm', country: 'Norvège', center: [11.0491, 59.9559] },
  ljubljana: { label: 'Ljubljana', country: 'Slovénie', center: [14.507, 46.05] },
  lund: { label: 'Lund', country: 'Suède', center: [13.1929, 55.7029] },
  luxembourg: { label: 'Luxembourg', country: 'Luxembourg', center: [6.1342, 49.6148] },
  lyon: { label: 'Lyon', country: 'France', center: [4.832, 45.7578] },
  maribor: { label: 'Maribor', country: 'Slovénie', center: [15.6456, 46.5576] },
  marseille: { label: 'Marseille', country: 'France', center: [5.37, 43.2962] },
  mulhouse: { label: 'Mulhouse', country: 'France', center: [7.339, 47.7467] },
  namur: { label: 'Namur', country: 'Belgique', center: [4.8662, 50.4665] },
  nancy: { label: 'Nancy', country: 'France', center: [6.181, 48.6846] },
  nantes: { label: 'Nantes', country: 'France', center: [-1.5536, 47.2184] },
  rouen: { label: 'Rouen', country: 'France', center: [1.0993, 49.4405] },
  santander: { label: 'Santander', country: 'Espagne', center: [-3.8044, 43.4623] },
  seville: { label: 'Séville', country: 'Espagne', center: [-5.9953, 37.3886] },
  stockholm: { label: 'Stockholm', country: 'Suède', center: [18.0711, 59.3251] },
  toulouse: { label: 'Toulouse', country: 'France', center: [1.4442, 43.6045] },
  toyama: { label: 'Toyama', country: 'Japon', center: [137.2184, 36.6468] },
  valence: { label: 'Valence', country: 'Espagne', center: [-0.3763, 39.4697] },
  vilnius: { label: 'Vilnius', country: 'Lituanie', center: [25.2797, 54.6872] },
}

export const DEFAULT_CITY = 'lyon'

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1)
export const cityLabel = (name) => CITY_META[name]?.label ?? capitalize(name)
