// Métadonnées d'affichage des contrats JCDecaux. La liste des villes vient de l'API ;
// ce fichier fournit le nom de la compagnie (l'API le renvoie avec une casse variable),
// le nom lisible de la ville, le pays et un centre de repli.

export const CITY_META = {
  amiens: { company: "Vélam", label: 'Amiens', country: 'France', center: [2.2957, 49.8942] },
  besancon: { company: "VéloCité", label: 'Besançon', country: 'France', center: [6.0244, 47.238] },
  brisbane: { company: "CityCycle", label: 'Brisbane', country: 'Australie', center: [153.0235, -27.469] },
  bruxelles: { company: "Villo!", label: 'Bruxelles', country: 'Belgique', center: [4.3517, 50.8466] },
  'cergy-pontoise': { company: "VélO2", label: 'Cergy-Pontoise', country: 'France', center: [2.0389, 49.0528] },
  creteil: { company: "Cristolib", label: 'Créteil', country: 'France', center: [2.4531, 48.7771] },
  dublin: { company: "dublinbikes", label: 'Dublin', country: 'Irlande', center: [-6.2603, 53.3498] },
  jcdecauxbike: { company: "JCDecaux Bike", label: 'JCDecaux Bike', country: 'France', center: [1.9454, 48.7996] },
  lillestrom: { company: "Bysykkel", label: 'Lillestrøm', country: 'Norvège', center: [11.0491, 59.9559] },
  ljubljana: { company: "BicikeLJ", label: 'Ljubljana', country: 'Slovénie', center: [14.507, 46.05] },
  lund: { company: "Lundahoj", label: 'Lund', country: 'Suède', center: [13.1929, 55.7029] },
  luxembourg: { company: "vel'OH!", label: 'Luxembourg', country: 'Luxembourg', center: [6.1342, 49.6148] },
  lyon: { company: "Vélo'v", label: 'Lyon', country: 'France', center: [4.832, 45.7578] },
  maribor: { company: "MBajk", label: 'Maribor', country: 'Slovénie', center: [15.6456, 46.5576] },
  marseille: { company: "Le vélo", label: 'Marseille', country: 'France', center: [5.37, 43.2962] },
  mulhouse: { company: "VéloCité", label: 'Mulhouse', country: 'France', center: [7.339, 47.7467] },
  namur: { company: "Li bia velo", label: 'Namur', country: 'Belgique', center: [4.8662, 50.4665] },
  nancy: { company: "vélOstan'lib", label: 'Nancy', country: 'France', center: [6.181, 48.6846] },
  nantes: { company: "Bicloo", label: 'Nantes', country: 'France', center: [-1.5536, 47.2184] },
  rouen: { company: "Cy'clic", label: 'Rouen', country: 'France', center: [1.0993, 49.4405] },
  santander: { company: "Tusbic", label: 'Santander', country: 'Espagne', center: [-3.8044, 43.4623] },
  seville: { company: "Sevici", label: 'Séville', country: 'Espagne', center: [-5.9953, 37.3886] },
  stockholm: { company: "Cyclocity", label: 'Stockholm', country: 'Suède', center: [18.0711, 59.3251] },
  toulouse: { company: "VélôToulouse", label: 'Toulouse', country: 'France', center: [1.4442, 43.6045] },
  toyama: { company: "Cyclocity", label: 'Toyama', country: 'Japon', center: [137.2184, 36.6468] },
  valence: { company: "Valenbisi", label: 'Valence', country: 'Espagne', center: [-0.3763, 39.4697] },
  vilnius: { company: "Cyclocity", label: 'Vilnius', country: 'Lituanie', center: [25.2797, 54.6872] },
}

export const DEFAULT_CITY = 'lyon'

const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1)
export const cityLabel = (name) => CITY_META[name]?.label ?? capitalize(name)

// Nom de la compagnie : valeur locale, sinon le nom commercial de l'API, sinon la ville.
export const companyLabel = (name, apiName) => {
  const api = apiName && apiName.toLowerCase() !== name.toLowerCase() ? apiName : ''
  return CITY_META[name]?.company ?? (api || cityLabel(name))
}
