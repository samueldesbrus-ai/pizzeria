'use strict';
// Ellipses de saison (décision de Samuel, 11 déc.) : à chaque nouvelle partie de l'histoire, une carte « Septembre 1964 »
// et le calendrier saute à la saison suivante.
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.
//
// État commun aux deux maisons : S.saison = { partie, decalage, depuis, aOuvrir } (dans COMMUNS).
//  - S.jour reste le nombre de jours joués (loyers, météo, mode, Nino, lettres comptent en jours joués) ;
//    seule la date affichée avance : dateDuJour() ajoute S.saison.decalage (js/paroles.js).
//  - Le saut se fait par semaines entières : les jeudis, les dimanches et les samedis de loyer restent à leur place.
//  - Une partie s'ouvre le matin (nouveauJour), une seule par matin, au moins JOURS_PAR_PARTIE jours après la précédente.
//    Une ancienne partie qui a déjà avancé dans l'histoire saute d'un coup à la partie atteinte (une seule carte).
//  - Pour ouvrir une partie depuis l'histoire (js/suite.js) : ouvrePartie(n). Lire où on en est : partieHistoire().

const JOURS_PAR_PARTIE = 5;   // une partie dure au moins 5 jours joués avant l'ellipse suivante
const PARTIES = [
  null,
  { nom: 'Le boui-boui', quand: () => true },
  { nom: 'La Fornace', mois: 6, jour: 1, quand: () => typeof fornaceOuverte === 'function' && fornaceOuverte(),
    texte: 'Quelques semaines ont passé. Les deux fours tournent, rue des Lilas et rue des Acacias. Au comptoir, on ne parle plus que du Tour de France, qui finit à Paris le 14 juillet, et Raymond prépare son bal.' },
  { nom: 'Le triporteur', mois: 8, jour: 1, quand: () => typeof saisonFinie === 'function' ? saisonFinie() : (S.chapitre || 1) >= 3,   // après la carte « Fin de la première saison » (js/suite.js)
    texte: 'L’été a passé. Paris est rentré de vacances, les écoliers ont repris le chemin de l’école et les clients ont la peau dorée. Dans la rue, les vélos de livraison filent entre les voitures.' },
  { nom: 'L’épicerie', mois: 9, jour: 1, quand: () => (S.chapitre || 1) >= 4,
    texte: 'Les feuilles tombent sur les trottoirs et les marrons chauds se vendent au coin de la rue. Au café, on attend les Jeux de Tokyo à la télévision. Giuseppe, lui, parle de plus en plus souvent de sa retraite.' },
  { nom: 'Les Grands Boulevards', mois: 11, jour: 1, quand: () => (S.chapitre || 1) >= 5,
    texte: 'Il fait nuit à cinq heures. Les guirlandes s’allument d’un réverbère à l’autre et, sur les Grands Boulevards, les théâtres affichent complet. Marco se surprend à regarder les enseignes.' },
];
const NUMERO_PARTIE = ['', 'Première', 'Deuxième', 'Troisième', 'Quatrième', 'Cinquième'];

function saison() {
  if (!S.saison) {
    // une partie d'essai (?essai-quartier, ?tout) se place sans carte là où elle en est, sauf avec ?saisons
    const essai = (typeof ESSAI_QUARTIER !== 'undefined' && ESSAI_QUARTIER || P.has('tout')) && !P.has('saisons');
    S.saison = { partie: essai ? partieAtteinte(1) : 1, decalage: 0, depuis: S.jour || 1 };
  }
  return S.saison;
}
const partieHistoire = () => saison().partie;
const decalageCalendrier = () => (typeof S !== 'undefined' && S && S.saison && S.saison.decalage) || 0;

// La plus haute partie atteinte, de proche en proche (une partie ne s'ouvre qu'après la précédente)
function partieAtteinte(depuis = saison().partie) {
  let n = depuis;
  while (PARTIES[n + 1] && PARTIES[n + 1].quand()) n++;
  return n;
}
function ouvrePartie(n) {   // appelé par l'histoire : l'ellipse se joue le matin suivant
  const s = saison();
  if (n > s.partie && PARTIES[n]) { s.aOuvrir = Math.max(s.aOuvrir || 0, n); sauve(); }
}

// Le premier jour à la date visée ou après, en restant sur le même jour de la semaine : un saut de semaines entières
function sautVers(mois, jour) {
  const ici = dateDuJour(S.jour || 1), cible = new Date(1964, mois, jour);
  const jours = Math.round((cible - ici) / 864e5);
  return jours > 0 ? Math.ceil(jours / 7) * 7 : 0;
}

// Le matin (js/journee.js, nouveauJour) : ouvre la partie suivante si elle est atteinte
function matinSaison() {
  const s = saison();
  if ((S.jour || 1) - (s.depuis || 1) < JOURS_PAR_PARTIE && !s.aOuvrir && s.partie > 1) return '';
  const n = Math.max(s.aOuvrir || 0, partieAtteinte());
  delete s.aOuvrir;
  if (n <= s.partie) return '';
  const p = PARTIES[n];
  s.decalage = (s.decalage || 0) + sautVers(p.mois, p.jour);
  s.partie = n; s.depuis = S.jour || 1;
  partageSaison();
  const d = dateDuJour();
  CARTES.saison = { sur: `${NUMERO_PARTIE[n] || n + 'e'} partie · ${p.nom}`, titre: `${MOIS[d.getMonth()][0].toUpperCase()}${MOIS[d.getMonth()].slice(1)} ${d.getFullYear()}`,
    texte: p.texte, classe: 'ellipse' };
  carte('saison', undefined, true);
  return '';
}
function partageSaison() {   // l'autre maison garde la même date
  const a = typeof autreRestaurant === 'function' && autreRestaurant();
  if (a) { a.s.saison = { ...S.saison }; sauveAutre(a); }
  sauve();
}

// ---------------- la neige (décembre à février, retour de Samuel du 13 déc.) ----------------
// Un jour de neige (meteoDuJour, js/paroles.js) se voit toute la journée dehors : flocons sur l'écran quand Marco est dans la rue,
// trottoir et pavés blanchis. Sans image : tout est dessiné ici. Les guirlandes d'ampoules de Noël sont dans js/decor.js.
const jourDeNeige = () => typeof meteoDuJour === 'function' && meteoDuJour() === 'neige';
const FLOCONS = Array.from({ length: 110 }, (_, i) => {
  const h = n => Math.abs(Math.sin((i + 1) * n) * 43758.5453) % 1;
  return { x: h(12.99), y: h(78.23), r: 1.4 + h(37.71) * 2.6, v: .035 + h(5.13) * .05, a: h(93.9) * 6.28 };
});
function solNeige(x0, x1, bas) {   // en coordonnées du monde, après le décor de la rue et avant les personnages
  if (!jourDeNeige()) return;
  const y0 = SEUIL_RUE + 6, g = cx.createLinearGradient(0, y0, 0, bas);
  g.addColorStop(0, 'rgba(246,248,252,.72)'); g.addColorStop(.22, 'rgba(240,244,250,.5)'); g.addColorStop(1, 'rgba(232,238,248,.48)');
  cx.save(); cx.fillStyle = g; cx.fillRect(x0, y0, x1 - x0, bas - y0);
  cx.fillStyle = 'rgba(255,255,255,.35)';   // des congères le long des façades
  for (let x = Math.floor(x0 / 90) * 90; x < x1; x += 90) {
    const k = Math.abs(Math.sin(x * .0137) * 1000) % 1;
    cx.beginPath(); cx.ellipse(x + 45, y0 + 6, 40 + k * 30, 7 + k * 5, 0, 0, Math.PI * 2); cx.fill();
  }
  cx.restore();
}
function dessineNeige(ms) {   // en coordonnées d'écran, comme la pluie
  if (!jourDeNeige() || dansPiece) return;
  const rueFace = typeof rueFaceActive === 'function' && rueFaceActive();
  const dehors = rueFace ? 1 - bascule : typeof quartierPret === 'function' && quartierPret() && heros.y >= SEUIL_RUE ? 1 : 0;
  const seuil = (SEUIL_RUE - cam.y) * zoom, debut = dehors > .5 ? 0 : seuil;   // dans la salle : seulement sur le trottoir, en bas
  if (debut >= vh) return;
  const t = ms / 1000;
  cx.save(); cx.beginPath(); cx.rect(0, Math.max(0, debut), vw, vh); cx.clip();
  cx.fillStyle = 'rgba(255,255,255,.88)';
  for (const f of FLOCONS) {
    const y = ((f.y + t * f.v) % 1) * (vh + 20) - 10, x = ((f.x + Math.sin(t * .8 + f.a) * .012) % 1 + 1) % 1 * vw;
    cx.beginPath(); cx.arc(x, y, f.r, 0, Math.PI * 2); cx.fill();
  }
  cx.restore();
}
