// Logos des compagnies, par contrat JCDecaux. Une compagnie sans logo propre
// reçoit le logo générique « Cyclocity by JCDecaux ».
import bicike from '../assets/logos/bicike.png'
import bysykkel from '../assets/logos/bysykkel.png'
import citycycle from '../assets/logos/citycycle.png'
import cristlib from '../assets/logos/cristlib.png'
import cyclic from '../assets/logos/cyclic.png'
import cyclocity from '../assets/logos/cyclocity.png'
import cyclocityToyama from '../assets/logos/cyclocity_toyama.png'
import cyclocityVilnius from '../assets/logos/cyclocity_vilnius.png'
import dublinbikes from '../assets/logos/dublinbikes.png'
import levelo from '../assets/logos/levelo.png'
import libiavelo from '../assets/logos/libiavelo.png'
import lundahoj from '../assets/logos/lundahoj.png'
import naolib from '../assets/logos/naolib.png'
import sevici from '../assets/logos/sevici.png'
import tusbic from '../assets/logos/tusbic.png'
import velostan from '../assets/logos/velOstan.png'
import velam from '../assets/logos/velam.png'
import velo2 from '../assets/logos/velo2.png'
import velocite from '../assets/logos/velocite.png'
import veloh from '../assets/logos/veloh.png'
import velotoulouse from '../assets/logos/veloo.png'
import velov from '../assets/logos/velov.png'
import villo from '../assets/logos/villo.png'

export const DEFAULT_LOGO = cyclocity

const LOGOS = {
  amiens: velam,
  besancon: velocite,
  brisbane: citycycle,
  bruxelles: villo,
  'cergy-pontoise': velo2,
  creteil: cristlib,
  dublin: dublinbikes,
  lillestrom: bysykkel,
  ljubljana: bicike,
  lund: lundahoj,
  luxembourg: veloh,
  lyon: velov,
  marseille: levelo,
  mulhouse: velocite,
  namur: libiavelo,
  nancy: velostan,
  nantes: naolib,
  rouen: cyclic,
  santander: tusbic,
  seville: sevici,
  toulouse: velotoulouse,
  toyama: cyclocityToyama,
  vilnius: cyclocityVilnius,
}

export const companyLogo = (name) => LOGOS[name] ?? DEFAULT_LOGO
