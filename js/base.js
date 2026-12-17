'use strict';
// Réglages, plan des lieux, catalogue du carnet, état et sauvegarde
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

const W = 1080, H_FOND = 1920, H = 2710;
// Les paramètres d'essai (?neuf, ?tout, ?atelier…) ne marchent qu'en local (tests) ou sur un téléphone passé en mode essai :
// un lien partagé avec ?neuf n'efface plus la partie de celui qui l'ouvre (repris de la branche de Muse, 17 déc.).
// Mode essai sur le jeu en ligne : ouvrir une fois le jeu avec ?essai et confirmer (reste sur ce téléphone ; ?essai=non l'enlève).
const MODE_DEV = (() => {
  if (['localhost', '127.0.0.1', ''].includes(location.hostname)) return true;
  try {
    const q = new URLSearchParams(location.search);
    if (q.get('essai') === 'non') localStorage.removeItem('pizzeria.dev');
    else if (q.has('essai') && localStorage.getItem('pizzeria.dev') !== '1' && confirm('Passer ce téléphone en mode essai ? Les liens d’essai (?neuf, ?tout…) pourront alors modifier ou effacer la partie.')) localStorage.setItem('pizzeria.dev', '1');
    return localStorage.getItem('pizzeria.dev') === '1';
  } catch (e) { return false; }
})();
const P = MODE_DEV ? new URLSearchParams(location.search) : new URLSearchParams(location.search.includes('direct') ? 'direct' : '');
const VITESSE = Math.min(8, Math.max(.0001, +(P.get('vitesse') || 1) || 1));
const PILOTE = P.has('pilote');
// trois parties possibles : la 1re garde l'ancienne clé de sauvegarde
const cleDe = n => n === 1 ? 'pizzeria.v3' : 'pizzeria.v3.' + n;
let PARTIE = 1; try { PARTIE = Math.min(3, Math.max(1, +localStorage.getItem('pizzeria.partie') || 1)); } catch (e) {}
const ESSAI_QUARTIER = P.has('essai-quartier');
const CLE_MAISON = ESSAI_QUARTIER ? (P.has('jeudi') ? 'pizzeria.essai-jeudi' : P.has('epicerie') ? 'pizzeria.essai-epicerie' : P.has('olive') ? 'pizzeria.essai-olive' : 'pizzeria.essai-lilas') : cleDe(PARTIE);
/* Sauvegarde contrôlée (repris de la branche de Muse, 17 déc.) : chaque clé est une enveloppe {v: 2, savedAt, checksum, data}.
   L'ancien format (l'objet seul) se lit toujours. Avant chaque écriture, la version précédente saine passe en copie « .bak ».
   Une sauvegarde abîmée n'est jamais remise à zéro en silence : elle est mise de côté (« .corrompu-<date> ») et la copie reprend. */
function sommeControle(txt) { let h = 0x811c9dc5; for (let i = 0; i < txt.length; i++) { h ^= txt.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; } return h.toString(36); }
function deballeSauve(brut) {
  const d = JSON.parse(brut);
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('format');
  if (d.v === 2 && d.data && typeof d.data === 'object' && 'checksum' in d) {
    if (sommeControle(JSON.stringify(d.data)) !== d.checksum) throw new Error('checksum');
    return d.data;
  }
  return d;   // ancien format
}
const emballeSauve = data => JSON.stringify({ v: 2, savedAt: Date.now(), checksum: sommeControle(JSON.stringify(data)), data });
let sauvegardeReparee = false;   // une copie de secours a repris : on le dit au joueur (js/demarrage.js)
function sauveLue(cle) {
  let brut = null; try { brut = localStorage.getItem(cle); } catch (e) {}
  if (brut == null) return {};
  try { return deballeSauve(brut); } catch (e) {
    try {
      localStorage.setItem(cle + '.corrompu-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-'), brut);
      const bak = localStorage.getItem(cle + '.bak');
      if (bak != null) { const d = deballeSauve(bak); localStorage.setItem(cle, bak); sauvegardeReparee = true; return d; }
    } catch (e2) {}
    return {};
  }
}
function ecritSauve(cle, data) {
  const avant = localStorage.getItem(cle);
  if (avant != null) { try { deballeSauve(avant); localStorage.setItem(cle + '.bak', avant); } catch (e) {} }
  localStorage.setItem(cle, emballeSauve(data));
}
function quartierDebloque(d) {
  return !!d.quartierDebloque;   // la rue des Lilas s'ouvre par l'histoire (Madame Rose frappe à la porte le deuxième matin, js/journee.js)
}
// le boui-boui vendu (js/personnel.js) : la partie reprend à la trattoria
let RESTAURANT = sauveLue(CLE_MAISON + '.caisse').bouibouiVendu || P.get('restaurant') === 'trattoria' && (ESSAI_QUARTIER || quartierDebloque(sauveLue(CLE_MAISON))) ? 'trattoria' : 'pizzeria';
// Ce que les deux restaurants ont en commun, en plus de la caisse (js/maisons.js) : l'ardoise de Giuseppe, l'ascension de Marco, les faillites
// … et les changements de maison prévus pour demain matin, la vente du boui-boui (js/personnel.js)
const COMMUNS = ['credit', 'chapitre', 'serieGains', 'serieSalaires', 'faillites', 'servisTotal', 'mutations', 'bouibouiVendu', 'rue', 'nouveauxCandidats', 'repreneur', 'systemes', 'fornace', 'fil', 'suite', 'saison'];
const cleRestaurant = id => id === 'trattoria' ? CLE_MAISON + '.trattoria' : CLE_MAISON;
if (P.has('neuf')) try { localStorage.removeItem(cleRestaurant(RESTAURANT)); localStorage.removeItem(CLE_MAISON + '.caisse'); } catch {}
const largeurSalle = (id = RESTAURANT) => id === 'trattoria' ? LARGEUR_TRATTORIA : W;
const nomRestaurant = () => RESTAURANT === 'trattoria' ? 'La Fornace' : 'Mamma Mia Calzone';

/* ---------------- réglages ---------------- */
// L'argent du jeu est en francs de 1964 (décision de Samuel, 10 déc.) : Margherita à 3 F, une journée de SMIG parisien ≈ 15 F.
const francs = v => { const c = Math.round(v * 100) / 100; return (Number.isInteger(c) ? String(c) : c.toFixed(2).replace('.', ',')) + '\u00a0F'; };   // espace insécable : « 6 F » ne se coupe pas
const arrondiF = v => Math.round(v * 20) / 20;   // aux 5 centimes
const F64 = v => v ? Math.max(.5, Math.round(v / 3 * 2) / 2) : 0;   // anciens montants du jeu → francs de 1964 (÷ 3, à 50 centimes)
const R = {
  vHeros: 320, vClient: 165, brule: 7, encaisser: 1.2, enfourner: .3,
  pourboireMax: 1, patienceTable: 65, patienceFile: 35, repas: 6, arrivee: 15, stockPlan: 3, passe: 4,
};
// la carte des pizzas : prix, temps de pâte, temps de four, clientèle
const RECETTES = {
  margherita: { nom: 'Margherita', prix: 3, pate: 3, four: 6, cout: 0, desc: 'Tomate, mozzarella, basilic. La reine.' },
  marinara: { nom: 'Marinara', prix: 2.5, pate: 2.2, four: 5, cout: 20, desc: 'Tomate, ail, origan. Vite faite, pas chère : les ouvriers adorent.' },
  napoletana: { nom: 'Napoletana', prix: 3.5, pate: 3.2, four: 6, cout: 40, desc: 'Anchois et olives noires. Le goût du pays.' },
  diavola: { nom: 'Diavola', prix: 4, pate: 3, four: 6, cout: 60, desc: 'Salami piquant. Les jeunes en raffolent.' },
  quattro: { nom: 'Quattro formaggi', prix: 4.5, pate: 3.5, four: 7, cout: 90, desc: 'Quatre fromages. Attire la clientèle chic.', rep: 1.5 },
  montanara: { nom: 'Montanara', prix: 4.2, pate: 3, four: 4, cout: 0, secret: 1, desc: 'Frite, puis dorée au four. La recette de nonna.' },
  nerano: { nom: 'Nerano', prix: 4.5, pate: 3.2, four: 6, cout: 0, secret: 1, desc: 'Courgettes frites et provolone. Le secret de l’oncle Gennaro.' },
  scarpariello: { nom: 'Scarpariello', prix: 4, pate: 2.8, four: 5, cout: 0, secret: 1, desc: 'Tomates cerises et pecorino : la pizza des cordonniers.' },
  mamma: { nom: 'La Mamma Mia', prix: 5.5, pate: 4, four: 7, cout: 0, secret: 1, desc: 'En forme de cœur. La recette de la Mamma, faite avec amour.' },
  bianca: { nom: 'Bianca', prix: 3.2, pate: 2.6, four: 5, cout: 30, desc: 'Sans tomate : huile d’olive, romarin, fleur de sel.' },
  funghi: { nom: 'Funghi', prix: 3.5, pate: 3, four: 6, cout: 50, desc: 'Champignons de Paris. Les Parisiens s’y retrouvent.' },
  ortolana: { nom: 'Ortolana', prix: 4, pate: 3.4, four: 6, cout: 80, desc: 'Légumes grillés du marché. Les dames de la rive gauche adorent.' },
  capricciosa: { nom: 'Capricciosa', prix: 4.5, pate: 3.8, four: 7, cout: 110, desc: 'Jambon, champignons, artichauts, olives : un peu de tout.', rep: 1.3 },
  prosciutto: { nom: 'Prosciutto', prix: 5, pate: 3.2, four: 6, cout: 140, desc: 'Jambon cru et roquette posés à la sortie du four. Chic.', travaux: 1 },
  calzone: { nom: 'Calzone', prix: 5, pate: 4.2, four: 9, cout: 120, desc: 'Pliée en chausson. Longue à cuire, chère, copieuse.', travaux: 1 },
};for (const r of Object.values(RECETTES)) r.cout = F64(r.cout);   // prix pour apprendre la recette

const GOUTS = {   // recettes préférées de chaque client
  ouvrier: ['marinara', 'margherita', 'diavola'], dame: ['quattro', 'napoletana'], etudiant: ['margherita', 'marinara'],
  monsieur: ['napoletana', 'calzone'], jeunehomme: ['diavola', 'calzone'], jeunefemme: ['margherita', 'quattro'], mamie: ['marinara', 'napoletana'],
  religieuse: ['margherita', 'bianca'], agent: ['diavola', 'calzone'], peintre: ['ortolana', 'marinara'], chanteuse: ['quattro', 'prosciutto'],
  marie: ['margherita', 'mamma'], mariee: ['margherita', 'mamma'], supporter: ['diavola', 'calzone'], facteur: ['funghi', 'margherita'],
  vedette: ['prosciutto', 'quattro'], touriste: ['margherita', 'calzone'], anglaise: ['margherita', 'funghi'], critique: ['napoletana', 'capricciosa'],
  magicien: ['margherita', 'funghi'],
  inspecteur: ['bianca'], livreur: ['marinara', 'capricciosa'],
  employe: ['margherita', 'napoletana'], fleuriste: ['ortolana', 'margherita'], yeye: ['diavola', 'margherita'],
  mecanicien: ['marinara', 'calzone'], pianiste: ['funghi', 'quattro'], antiquaire: ['bianca', 'capricciosa'],
  artiste: ['margherita', 'ortolana'], monsieurEcharpe: ['napoletana', 'marinara'],
  cycliste: ['diavola', 'marinara'], infirmiere: ['margherita', 'bianca'],
};
// qui entre par hasard : les plus fréquents d'abord ; les autres n'arrivent que par un événement
const FREQ = { ouvrier: 1, dame: 1, etudiant: 1, monsieur: 1, jeunehomme: 1, jeunefemme: 1, mamie: 1, facteur: .7, supporter: .6, peintre: .6,
  chanteuse: .5, religieuse: .5, agent: .5, marie: .35, vedette: .15 };
// lot 4 : vingt habitants du quartier (planches/l4) — goûts et fréquence
Object.assign(GOUTS, {
  marin: ['marinara', 'napoletana'], jazzman: ['diavola', 'quattro'], photographe: ['margherita', 'capricciosa'], secretaire: ['margherita', 'funghi'],
  postier: ['funghi', 'calzone'], vendeuse: ['margherita', 'ortolana'], professeur: ['quattro', 'napoletana'], hippie: ['ortolana', 'bianca'],
  glacier: ['margherita', 'marinara'], lyceenne: ['margherita', 'diavola'], poete: ['bianca', 'marinara'], elegante: ['prosciutto', 'quattro'],
  ramoneur: ['calzone', 'diavola'], bourgeoise: ['prosciutto', 'capricciosa'], disquaire: ['diavola', 'funghi'], rocker: ['diavola', 'calzone'],
  bouquiniste: ['napoletana', 'quattro'], couturiere: ['ortolana', 'margherita'], concierge: ['marinara', 'calzone'], maman: ['margherita', 'funghi'],
  pois: ['margherita', 'diavola'], moustachu: ['calzone', 'quattro'], rousse: ['ortolana', 'napoletana'],
});
Object.assign(FREQ, { marin: .5, jazzman: .45, photographe: .5, secretaire: .6, postier: .55, vendeuse: .6, professeur: .5, hippie: .4,
  glacier: .5, lyceenne: .55, poete: .45, elegante: .4, ramoneur: .45, bourgeoise: .45, disquaire: .5, rocker: .5, bouquiniste: .5,
  couturiere: .55, concierge: .55, maman: .6, pois: .5, moustachu: .5, rousse: .5 });
const FREQ_PARISIENS = { employe: .65, fleuriste: .65, yeye: .7, mecanicien: .65, pianiste: .45, antiquaire: .5,
  artiste: .65, monsieurEcharpe: .65, cycliste: .6, infirmiere: .6 };
const PERSOS_CLIENTS = Object.keys(FREQ);
const COUPLE = { marie: 'mariee' };

/* ---------------- plan ---------------- */
const CUISINE = { x0: 105, x1: 530, y0: 410, y1: 495 };
const PASSE = { x0: 318, x1: 388, y0: 470, y1: 640 };
const SALLE1 = { x0: 118, x1: 522, y0: 625, y1: 1520 };
const SALLE2 = { x0: 118, x1: 975, y0: 625, y1: 1520 };
const COIN2 = { x0: 560, x1: 975, y0: 420, y1: 640 };
const PORTE_Z = { x0: 435, x1: 505, y0: 1500, y1: 1844 };
const RUE = { x0: 15, x1: 1065, y0: 1838, y1: 2690 };
const TROTTOIR = { x0: 25, x1: 1055, y0: 1850, y1: 2180 };
const VERS_RUE = { x: 470, y: 1890 };
const CORRIDOR_RUE = { x0: 407, x1: 535, y0: 1500, y1: 2150 };
const PORTE = { x: 470, y: 1810 };
const FOUR = { x: 190, y: 400, dedans: [], passe: [] };
const PLAN = { x: 420, y: 400, stock: [], prog: 0, recette: null };
const ANNEXE = { x: 640, y: 400, stock: [], prog: 0, recette: null };
const FOUR_ANNEXE = { x: 865, y: 400, dedans: [] };
const FOURS = { four: FOUR, fourAnnexe: FOUR_ANNEXE };
const ATELIER = { plan: PLAN, annexe: ANNEXE, ...FOURS };
const SALLE_LILAS = { x0: 110, x1: 1340, y0: 522, y1: 1520 };
const CUISINE_LILAS = { x0: 819, x1: 1320, y0: 522, y1: 978 };
const CUISINE_OUVERTE = { x0: 105, x1: 975, y0: 395, y1: 640 };
const stationsActives = () => Object.keys(ATELIER).filter(zoneActive);
const foursActifs = () => Object.keys(FOURS).filter(zoneActive);
const capacite = k => k === 'fourAnnexe' ? 2 : capFour();
const PLAN_TRATTORIA = { plan: { x: 995, y: 732 }, four: { x: 1179, y: 617 }, annexe: { x: 1020, y: 610 }, fourAnnexe: { x: 1230, y: 743 } };
const RIDEAU_PATE = { x: 249, y: 519 };
// Les pâtons se posent sur le plan de travail de la Trattoria : le commis dépose à gauche, on les reprend à droite (suivent le plan s'il est déplacé)
const REMISE_COMMIS = { x: 935, y: 750 };
const RETRAIT_CUISINE = { x: 1055, y: 750 };
const PASSE_LILAS = { x: 1110, y: 922, largeur: 252 };
const meubleLilas = ({ x, y, largeur }) => ({ x0: x - largeur / 2, x1: x + largeur / 2, y0: y - largeur * .29, y1: y });
const COMPTOIRS_LILAS = [meubleLilas(PASSE_LILAS)];
const PREPARATION = { plan: PLAN, annexe: ANNEXE };
const CAISSE = { x: 300, y: 772 };
const FILE = [];
function slotFile(i) {
  if (RESTAURANT === 'trattoria') {
    const y = CAISSE.y + 69 + (i % 4) * 62;
    const x = CAISSE.x + Math.floor(i / 4) * 68;
    return { x, y };
  }
  const x = CAISSE.x + (i < 6 ? 0 : -75), y = CAISSE.y + 73 + (i % 6) * 66;
  return [x, x - 62, x - 112, x + 64].map(px => ({ x: px, y })).find(p => libre(p.x, p.y, 8)) || { x: 160, y };
}
const VOIE_FILE = { x0: 272, x1: 324, y0: 796, y1: 946 };   // couloir de la file d'attente : on n'y pose rien
// postes : endroits précis où l'on se cale pour travailler
const POSTES = {
  plan: [{ x: 392, y: 414, dir: 4 }, { x: 462, y: 414, dir: 4 }],
  four: [{ x: 162, y: 414, dir: 4 }, { x: 232, y: 414, dir: 4 }],
  annexe: [{ x: 640, y: 432, dir: 4 }],
  fourAnnexe: [],
  caisse: [{ x: 300, y: 702, dir: 0 }],
  passe: [{ x: 156, y: 644, dir: 4 }, { x: 219, y: 644, dir: 4 }],   // côté salle du passe-plat : on y prend les pizzas prêtes
};
// zones d'action de Marco : il y travaille dès qu'il y entre (prendre, poser, enfourner, sortir) ; pétrir et encaisser demandent de s'arrêter
// zones de contact : on agit dès qu'on touche le meuble, de n'importe quel côté accessible, même en poussant le joystick contre lui
const ZONES = {
  plan: { dir: 4, r: [{ x0: 326, x1: 516, y0: 404, y1: 452 }] },
  four: { dir: 4, r: [{ x0: 104, x1: 284, y0: 404, y1: 452 }] },
  annexe: { dir: 4, r: [{ x0: 560, x1: 720, y0: 420, y1: 470 }] },
  fourAnnexe: { dir: 4, r: [] },
  passe: { dir: 4, r: [{ x0: 111, x1: 288, y0: 449, y1: 495 }, { x0: 116, x1: 272, y0: 621, y1: 670 }] },   // la planche : côté cuisine et côté salle
  caisse: { dir: 0, r: [{ x0: 196, x1: 404, y0: 676, y1: 820 }] },
};
const zoneActive = k => k === 'fourAnnexe' ? a_('fourAnnexe') : k !== 'annexe' || a_('cuisine2');
const dansZone = (k, a) => zoneActive(k) && ZONES[k].r.some(z => dans(z, a.x, a.y));
// plusieurs zones se touchent (plan, planche, caisse) : on choisit selon ce que Marco a dans les mains
function zoneDe(a) {
  const zs = Object.keys(ZONES).filter(k => dansZone(k, a)); if (!zs.length) return null;
  const t = a.tient, attend = clients.filter(c => c.etat === 'attend' && !c.reserve);
  const veut = k => zs.includes(k);
  if (t && t.k === 'pizza') return veut('passe') && aUneServeuse() ? 'passe' : veut('caisse') ? 'caisse' : zs[0];
  if (t && t.k === 'pate') return foursActifs().find(veut) || (veut('caisse') ? 'caisse' : zs[0]);
  if (veut('caisse') && FILE[0] && FILE[0].etat === 'file') return 'caisse';
  const pret = foursActifs().find(k => veut(k) && FOURS[k].dedans.some(p => p.t >= RECETTES[p.r].four));
  if (pret) return pret;
  if (veut('passe') && FOUR.passe.some(p => attend.some(c => c.commande === p.r))) return 'passe';
  return ['plan', 'four', 'caisse', 'passe', 'annexe', 'fourAnnexe'].find(veut);
}
// passages étroits : on guide Marco vers le milieu de l'ouverture pour qu'il ne bute pas sur les bords
const PASSAGES = [{ x: 353, y0: 440, y1: 660, demi: 30 }, { x: 470, y0: 1470, y1: 1850, demi: 30 }];
const COMPTOIR_PASSE = { x: 194, y: 522, largeur: 180, profondeur: 49 };
function regleComptoir() {
  const olive = RESTAURANT === 'trattoria';
  const { x, y, largeur } = olive ? PASSE_LILAS : { x: 194, y: 522, largeur: 180 };
  Object.assign(CAISSE, olive ? { x: 238, y: 1193, l: 76 } : { x: 300, y: 772, l: 58 });
  Object.assign(VOIE_FILE, { x0: CAISSE.x - 28, x1: CAISSE.x + 24, y0: CAISSE.y + 24, y1: CAISSE.y + 174 });
  POSTES.caisse = [{ x: CAISSE.x, y: CAISSE.y - 70, dir: 0 }];
  ZONES.caisse.r = [{ x0: CAISSE.x - 104, x1: CAISSE.x + 104, y0: CAISSE.y - 96, y1: CAISSE.y + 48 }];
  Object.assign(COMPTOIR_PASSE, { x, y: olive ? y - 90 : y, largeur });
  POSTES.passe = olive ? [{ x: x - 43, y: y + 22, dir: 4 }, { x: x + 43, y: y + 22, dir: 4 }] : [{ x: 156, y: 644, dir: 4 }, { x: 219, y: 644, dir: 4 }];
  ZONES.passe.r = olive ? [
    { x0: x - 126, x1: x + 126, y0: y + 1, y1: y + 48 },
    { x0: x - 126, x1: x + 126, y0: y - 108, y1: y - 74 },
  ]
    : [{ x0: 111, x1: 288, y0: 449, y1: 495 }, { x0: 116, x1: 272, y0: 621, y1: 670 }];
}
// murs qu'on traverse : on redessine le mur (pris dans le décor) devant les personnages qui sont derrière, en laissant l'ouverture
// vide ; on passe ainsi sous le linteau. sol = ligne du pied du mur (clé de tri).
const MURS_AVANT = [
  { nom: 'cuisine', x0: 100, x1: 545, y0: 464, y1: 615, sol: 615, trou: { x0: 309, x1: 399, y0: 503, y1: 615 },
    sol_libre: [{ x0: 100, x1: 272, y0: 464, y1: 497 }, { x0: 433, x1: 545, y0: 464, y1: 497 }] },
  { nom: 'facade', x0: 0, x1: 1080, y0: 1526, y1: 1842, sol: 1842, trou: { x0: 401, x1: 527, y0: 1591, y1: 1842 } },
];
const MUR_CACHE = {};
function carreauxFacade(cle) {   // les vitres de la façade, en x (gauche, droite) et en y (haut, bas)
  return {
    carreaux: cle === 'olive' ? [[98,214],[242,356],[586,790],[837,1036],[1080,1278]]
      : [[78,164],[178,260],[272,352], ...(cle === 'a' ? [] : [[596,717],[735,864],[882,1002]])],
    haut: cle === 'olive' ? 1658 : 1605, bas: cle === 'olive' ? 1756 : 1722,
  };
}
function murAvant(m, fond, cle) {
  const k = m.nom + cle; if (MUR_CACHE[k]) return MUR_CACHE[k];
  const c = document.createElement('canvas'); c.width = m.x1 - m.x0; c.height = m.y1 - m.y0; const g = c.getContext('2d');
  const sx = fond.width / largeurSalle(), sy = fond.height / H_FOND;
  g.drawImage(fond, m.x0 * sx, m.y0 * sy, c.width * sx, c.height * sy, 0, 0, c.width, c.height);
  g.clearRect(m.trou.x0 - m.x0, m.trou.y0 - m.y0, m.trou.x1 - m.trou.x0, m.trou.y1 - m.trou.y0);
  for (const z of m.sol_libre || []) g.clearRect(z.x0 - m.x0, z.y0 - m.y0, z.x1 - z.x0, z.y1 - z.y0);   // le sol devant le mur reste derrière les gens
  if (m.nom === 'facade') {
    // Le décor de fond porte déjà les reflets. Le deuxième passage voile les acteurs
    // derrière les carreaux, tout en gardant les montants et le soubassement opaques.
    const { carreaux, haut, bas } = carreauxFacade(cle);
    g.save();
    g.globalCompositeOperation = 'destination-out';
    g.fillStyle = 'rgba(0,0,0,.70)';
    for (const [gauche, droite] of carreaux) g.fillRect(gauche - m.x0, haut - m.y0, droite - gauche, bas - haut);
    g.restore();
  }
  return (MUR_CACHE[k] = c);
}   // le plateau en bois du passe-plat
// Les quatre premiers indices sont ceux des sauvegardes existantes.
const CROCHETS = [
  { x: 215, y: 600, avant: true, retire: true }, { x: 470, y: 598, avant: true },   // le 0 est sous la planche du passe-plat : plus proposé
  { x: 760, y: 395, ext: true }, { x: 900, y: 395, ext: true },
  { x: 290, y: 268 }, { x: 462, y: 249 },
  { x: 660, y: 272, ext: true }, { x: 810, y: 272, ext: true }, { x: 953, y: 272, ext: true },
  { x: 115, y: 1780, facade: true }, { x: 310, y: 1780, facade: true },
  { x: 630, y: 1780, facade: true, ext: true }, { x: 945, y: 1780, facade: true, ext: true },
  { x: 72, y: 740, lateral: { cote: 'gauche', profondeur: 799, hauteur: 98 } },
  { x: 72, y: 1255, lateral: { cote: 'gauche', profondeur: 1314, hauteur: 98 } },
  { x: 1014, y: 825, ext: true, lateral: { cote: 'droite', profondeur: 884, hauteur: 98 } },
  { x: 1014, y: 1215, ext: true, lateral: { cote: 'droite', profondeur: 1274, hauteur: 98 } },
];

/* ---------------- le carnet du patron ---------------- */
const CATS = [['meubles', 'Mobilier'], ['equipe', 'Personnel'], ['materiel', 'Matériel'], ['deco', 'Déco'], ['carte', 'Carte'], ['travaux', 'Travaux'], ['devanture', 'Devanture']];
const nb = t => S.meubles.filter(m => m.type === t).length + S.chantiers.filter(c => c.type === t).length;
const MODELES_TABLE = {
  formica: { nom: 'Table en formica', img: 'n1-table', largeur: 190, lx: 87, ly: 98, places: [   // tabourets : rien ne dépasse du plateau du tabouret sous les hanches
    { dx: -37, dy: -74, vue: 'dos', plat: [-48, -139], chaise: [30, 28, -12, 9] },
    { dx: 36, dy: -74, vue: 'dos', miroir: true, plat: [47, -139], chaise: [30, 28, -12, 9] },
  ] },
  bistrot: { nom: 'Table ronde de bistrot', img: 'bb-table-ronde', largeur: 187, lx: 82, ly: 72, places: [{ dx: -62, dy: -48, vue: 'profil', plat: [-17, -83] }, { dx: 61, dy: -48, vue: 'profil', miroir: true, plat: [17, -83] }], prix: 55 },
  trattoria: { nom: 'Table de trattoria', img: 't-table4', largeur: 206, lx: 101, ly: 178, places: [
    { dx: 0, dy: -177, vue: 'face', arriere: true, plat: [33, -154] },
    { dx: -73, dy: -88, vue: 'profil', plat: [-43, -120] },
    { dx: 73, dy: -88, vue: 'profil', miroir: true, plat: [43, -120] },
    { dx: 0, dy: -44, vue: 'dos', plat: [2, -105], chaise: [31, 27, -26, 15] },   // chaise : demi-largeurs du dossier en haut et à l'assise, sous les épaules et sous la paille (par rapport à la place)
  ], prix: 95 },
  lilas2: { nom: 'Petite table des Lilas', img: 'petite-table-lilas', largeur: 145, lx: 83, ly: 90, places: [
    { dx: -37, dy: -35, vue: 'dos', plat: [-38, -88], chaise: [27, 24, -62, -20] },   // chaise-lilas-dos : montants du dossier, rien sous la paille
    { dx: 38, dy: -35, vue: 'dos', miroir: true, plat: [38, -88], chaise: [27, 24, -62, -20] },
  ], prix: 60 },
  terrasse: { nom: 'Table de terrasse', img: 't-terrasse', largeur: 215, lx: 88, ly: 67, places: [{ dx: -68, dy: -51, vue: 'profil', plat: [-27, -77] }, { dx: 13, dy: -51, vue: 'profil', miroir: true, plat: [-3, -77] }], prix: 70, rue: true },
};
const modeleTable = m => MODELES_TABLE[m.modele] || MODELES_TABLE.formica;
const ENSEIGNES = {
  email: { nom: 'Émail crème', fond: '#efe0b8', bord: '#70452a', texte: '#79352c' },
  bistrot: { nom: 'Vert bistrot', fond: '#30463b', bord: '#bf9a52', texte: '#fff2cd' },
  lettres: { nom: 'Rouge et or', fond: '#732f28', bord: '#d3a762', texte: '#fff1cb' },
};
const CATALOGUE = [
  { id: 'table', cat: 'meubles', nom: 'Table en formica', desc: 'Deux places.', prix: () => F64(15 + 12 * Math.max(0, nb('table') - 1)), place: 'sol', img: 'n1-table' },
  ...Object.entries(MODELES_TABLE).filter(([id]) => id !== 'formica').map(([id, m]) => ({
    id: 'table-' + id, type: 'table', modele: id, cat: m.rue ? 'devanture' : 'meubles', nom: m.nom, img: m.img,
    desc: m.rue ? 'Deux places sous le parasol. À poser sur le trottoir.' : `${m.places.length} places dans la salle.`,
    prix: () => F64(m.prix), place: m.rue ? 'rue' : 'sol', trattoria: id === 'lilas2', requis: m.rue ? 'terrasse' : id === 'trattoria' ? 'renovation' : null,
  })),
  { id: 'plante', cat: 'deco', nom: 'Plante verte', desc: 'Un peu de vie dans la salle. Réputation +0,25.', prix: () => F64(40), place: 'sol', img: 'plante', rep: .25, max: 3 },
  { id: 'drapeau', cat: 'deco', nom: 'Petit drapeau', desc: 'Le tricolore du pays. Réputation +0,1.', prix: () => F64(20), place: 'sol', img: 'drapeau', rep: .1, max: 2 },
  { id: 'ardoise', cat: 'devanture', nom: 'Ardoise sur pied', desc: 'Place-la sur le trottoir pour attirer les passants.', prix: () => F64(15), place: 'rue', img: 'ardoise', max: 2 },
  { id: 'ardoise-mur', cat: 'devanture', nom: 'Ardoise à accrocher', desc: 'Même effet, accrochée à la devanture.', prix: () => F64(15), place: 'mur', facade: true, img: 'ardoise', max: 1 },
  { id: 'jardiniere', cat: 'devanture', nom: 'Jardinière fleurie', desc: 'Décore le trottoir. Réputation +0,15.', prix: () => F64(30), place: 'rue', img: 't-jardiniere', rep: .15, max: 4 },
  { id: 'banc', cat: 'devanture', nom: 'Banc en bois', desc: 'Un banc pour habiller la devanture.', prix: () => F64(30), place: 'rue', img: 'bb-banc', max: 3 },
  { id: 'affiche', cat: 'deco', nom: 'Affiche Vespa', desc: 'Accrochée au mur. Réputation +0,25.', prix: () => F64(10), place: 'mur', img: 'affiche', rep: .25, max: 1 },
  { id: 'photo', cat: 'deco', nom: 'Photo de famille', desc: 'La mamma veille sur la maison. Réputation +0,15.', prix: () => F64(25), place: 'mur', img: 'photo', rep: .15, max: 1 },
  { id: 'guirlande', cat: 'deco', nom: 'Guirlande d’ampoules', desc: 'L’ambiance des soirs d’été. Réputation +0,3.', prix: () => F64(50), place: 'mur', img: 'guirlande', rep: .3, max: 1, travaux: 1 },
  { id: 'tableau', cat: 'deco', nom: 'Tableau de la Renaissance', desc: 'Une vraie croûte de maître. Réputation +0,6.', prix: () => F64(120), place: 'mur', img: 'tableau', rep: .6, max: 1, travaux: 1 },
  { id: 'pizzaiolo', cat: 'equipe', nom: 'Pizzaiolo', desc: 'Tient le four : enfourne et pose les pizzas cuites sur la passe. Tu choisis entre deux candidats.', prix: () => F64(55), max: 1 },
  { id: 'giulia', cat: 'equipe', nom: 'Une serveuse', desc: 'Sert les clients, encaisse quand elle a le temps. Trois candidates.', prix: () => F64(80), max: 1 },
  { id: 'toni', cat: 'equipe', nom: 'Un commis', desc: 'Pétrit la pâte toute la journée. Deux candidats.', prix: () => F64(100), max: 1 },
  { id: 'albert', cat: 'equipe', nom: 'Une caisse', desc: 'Tient la caisse : tu deviens patron. Deux candidats.', prix: () => F64(160), max: 1 },
  { id: 'serveuse2', cat: 'equipe', nom: 'Deuxième serveuse', desc: 'Une collègue pour répartir les commandes.', prix: () => F64(180), requis: 'giulia', travaux: 1, max: 1, img: 'lucia' },
  { id: 'serveuse3', cat: 'equipe', nom: 'Troisième serveuse', desc: 'Une équipe complète pour le coup de feu.', prix: () => F64(320), requis: 'serveuse2', cuisine: true, max: 1, img: 'paulette' },
  { id: 'commis2', cat: 'equipe', nom: 'Deuxième commis', desc: 'Pétrit en parallèle dans l’extension de la cuisine.', prix: () => F64(220), requis: 'toni', cuisine: true, max: 1, img: 'momo' },
  { id: 'four2', cat: 'materiel', nom: 'Four agrandi', desc: 'Deux pizzas à la fois dans un nouveau four en briques.', prix: () => F64(60), max: 1, img: 'four' },
  { id: 'fourAnnexe', cat: 'materiel', nom: 'Second four', desc: 'Un four indépendant de deux places. Il peut être déplacé dans la cuisine.', prix: () => F64(230), cuisine: true, max: 1, img: 'four' },
  { id: 'lino', cat: 'equipe', nom: 'Lino, deuxième pizzaiolo', desc: 'Rapide au second four. Parfois distrait par les formes dans la pâte.', prix: () => F64(245), requis: 'fourAnnexe', cuisine: true, max: 1, img: 'lino' },
  { id: 'four4', cat: 'materiel', nom: 'Grand four', desc: 'Quatre pizzas à la fois pour les services les plus chargés.', prix: () => F64(360), requis: 'four2', cuisine: true, max: 1, img: 'n4-four' },
  { id: 'caisse2', cat: 'materiel', nom: 'Comptoir avec caisse à touches', desc: 'Un comptoir neuf qui réduit le temps d’encaissement de 25 %.', prix: () => F64(140), travaux: 1, max: 1, img: 'comptoir' },
  { id: 'cloison', cat: 'travaux', nom: 'Ouvrir le mur', desc: 'Ouvre la boutique voisine en conservant la salle et son mobilier.', prix: () => F64(180), max: 1, img: 'fond-n1b' },
  { id: 'renovation', cat: 'travaux', nom: 'Rénover la salle', desc: 'Refais le sol, les lambris et la devanture. La cuisine reçoit un abat-jour blanc.', prix: () => F64(175), travaux: 1, max: 1, img: 'fond-n1b' },
  { id: 'terrasse', cat: 'travaux', nom: 'Ouvrir une terrasse', desc: 'Permet d’installer et de servir des tables sur le trottoir.', prix: () => F64(190), requis: 'renovation', max: 1, img: 't-terrasse' },
  { id: 'cuisine2', cat: 'travaux', nom: 'Agrandir la cuisine', desc: 'Ouvre la cuisine, renouvelle le plan principal et installe un second plan. Réorganise les postes depuis Matériel.', prix: () => F64(260), travaux: 1, max: 1, img: 'n3-plan' },
];

/* ---------------- état et sauvegarde ---------------- */
const mobilierLilas = () => [
  { type: 'table', x: 711, y: 1291, modele: 'trattoria' },
  { type: 'table', x: 263, y: 842, modele: 'lilas2' },
  { type: 'table', x: 403, y: 1049, modele: 'lilas2' },
];
function ancienMobilierLilas(meubles) {
  const prem = meubles.map(m => [m.modele, m.x, m.y].join('/')).sort().join(';');
  return prem === 'lilas2/389/998;lilas2/391/1405;tablee/684/1255'
    || prem === 'bistrot/225/1070;bistrot/225/1425;tablee/530/1255'
    || prem === 'bistrot/670/1420;trattoria/660/1080';
}
function initialiseSauvegarde(id) {
  const d = sauveLue(cleRestaurant(id));
  const ancienFranc = !!d.vus && !d.francs1964;
  const s = { argent: 0, francs1964: 1, vus: {}, meubles: [{ type: 'table', x: 380, y: 1060 }], chantiers: [], achats: {}, murs: {}, pizzaiolo: null, recettes: { margherita: 1 }, carte: { margherita: 1 } };
  if (!d.vus && (ESSAI_QUARTIER || id === 'trattoria')) {
    Object.assign(s, {
      argent: ESSAI_QUARTIER && id === 'pizzeria' ? 400 : ESSAI_QUARTIER ? 80 : 0, versionTravaux: 1, quartierDebloque: true,   // la trattoria s'achète (js/fornace.js) : pas d'argent offert
      vus: { c_intro: 1, c_carnet: 1, c_four: 1, bouge: 1, encaisse: 1, petri: 1, pate: 1, enfourne: 1, sortie: 1, servi: 1 },
      achats: { cloison: 1, renovation: 1, ...(id === 'pizzeria' ? { pizzaiolo: 1, giulia: 1 } : {}) },
      pizzaiolo: id === 'pizzeria' ? 'rosa' : null,
      meubles: [{ type: 'table', x: 660, y: 1080, modele: 'trattoria' }, { type: 'table', x: 670, y: 1420, modele: 'bistrot' }],
      recettes: { margherita: 1, marinara: 1 }, carte: { margherita: 1, marinara: 1 },
    });
    if (id === 'trattoria') {
      s.meubles = mobilierLilas();
      if (ESSAI_QUARTIER) s.achats.toni = 1;   // sinon, on embauche après l'inauguration (js/fornace.js)
      if (ESSAI_QUARTIER && P.has('olive')) {
        s.achats.pizzaiolo = 1; s.achats.giulia = 1; s.pizzaiolo = 'rosa';
      }
    }
  }
  Object.assign(s, d);
  if (!Number.isFinite(s.argent)) s.argent = 0;   // une valeur aberrante ne doit pas casser la partie
  if (id === 'trattoria') {
    s.quartierDebloque = true;
    const origine = sauveLue(CLE_MAISON);
    if (origine.achats?.four4 && !s.heritageFour) {
      s.achats.four4 = 1;
      s.heritageFour = true;
    }
    if (s.versionLilasLarge !== 2) {
      if (ancienMobilierLilas(s.meubles)) s.meubles = mobilierLilas();
      s.versionLilasLarge = 2;
    }
    if (s.cuisinePlan) {
      for (const [k, p] of Object.entries(s.cuisinePlan)) {
        const ancienPlan = k === 'plan' && p?.x === 1031 && p?.y === 732;
        if (ancienPlan || !p || !stationLilasAuSol(p)) delete s.cuisinePlan[k];
      }
    }
  }
  // Garder les coordonnées et le prix payé dans les parties déjà aménagées.
  for (const m of [...s.meubles, ...s.chantiers]) {
    if (m.type === 'table' && m.modele === 'tablee') m.modele = 'trattoria';
  }
  // Crochet retiré (sous la planche du passe-plat) : on réaccroche la déco au premier crochet libre du même côté.
  for (const [id, i] of Object.entries(s.murs || {})) if (CROCHETS[i]?.retire) {
    const pris = Object.values(s.murs);
    const libre = CROCHETS.findIndex((c, k) => !c.retire && !c.facade && !c.ext && !pris.includes(k));
    if (libre >= 0) s.murs[id] = libre; else delete s.murs[id];
  }
  if (!s.versionTravaux && s.achats.cloison) s.achats.renovation = 1;
  s.versionTravaux = 1;
  if (ancienFranc) {   // partie commencée avant le passage aux francs de 1964 : tout est divisé par 3
    s.argent = Math.round(s.argent / 3 * 100) / 100;
    for (const m of [...s.meubles, ...s.chantiers]) { if (m.cout) m.cout /= 3; if (m.paye) m.paye /= 3; }
    if (s.coutArdoiseMur) s.coutArdoiseMur /= 3;
    if (s.journee) { s.journee.argentDebut /= 3; s.journee.recettes /= 3; }
    s.francs1964 = 1;
  }
  // les réverbères sont maintenant ceux de la ville, tout le long des rues : ceux qu'on avait achetés sont remboursés
  if (s.caisseUnique) { const c = sauveLue(CLE_MAISON + '.caisse'); if (typeof c.argent === 'number') s.argent = c.argent; for (const k of COMMUNS) if (c[k] !== undefined) s[k] = c[k]; }   // une seule caisse (et une seule ardoise, un seul parcours)
  const achetes = s.meubles.filter(m => m.type === 'reverbere');
  if (achetes.length) { s.meubles = s.meubles.filter(m => m.type !== 'reverbere'); s.argent += achetes.length * F64(45); }
  return s;
}
let S = initialiseSauvegarde(RESTAURANT);
const DERNIERE_VISITE = S.date || 0;   // pour les gains pendant l'absence (js/envie.js)
if (P.has('atelier')) S.argent += 170;
const a_ = id => !!S.achats[id];
let sansSauvegarde = false;
function sauve() {
  if (sansSauvegarde) return; if (quartierDebloque(S)) S.quartierDebloque = true; S.date = Date.now();
  try {
    ecritSauve(cleRestaurant(RESTAURANT), S);
    if (S.caisseUnique) ecritSauve(CLE_MAISON + '.caisse', { argent: S.argent, ...Object.fromEntries(COMMUNS.map(k => [k, S[k]])) });   // la caisse de Marco, commune aux deux restaurants
  } catch (e) {}
}
setInterval(sauve, 3000);
addEventListener('pagehide', sauve);
// La même partie ouverte dans deux onglets : le plus ancien arrête de sauvegarder au lieu d'écraser l'autre en silence.
addEventListener('storage', e => {
  if (e.key !== cleRestaurant(RESTAURANT) || !e.newValue || sansSauvegarde) return;
  sansSauvegarde = true;
  if (typeof annonce === 'function') annonce('Cette partie est ouverte ailleurs : cet onglet ne sauvegarde plus, pour ne rien écraser.');
});
function reputation() {
  let r = 1 + (a_('cloison') ? .25 : 0);
  for (const it of CATALOGUE) if (it.rep) r += it.rep * (it.place === 'mur' ? (a_(it.id) ? 1 : 0) : S.meubles.filter(m => m.type === it.id).length);
  return Math.max(.5, r + (typeof repEquipe === 'function' ? repEquipe() : 0) + (S.bonusRep || 0) + (S.noteAccueil || 0) + repTemp.v + (typeof fleursFraiches === 'function' && fleursFraiches() ? BOUQUETS_ROSE.rep : 0));
}
const capaciteAchetee = s => s.achats.four4 ? 4 : s.achats.four2 ? 2 : 1;
const minimumFour = () => RESTAURANT === 'trattoria' || a_('cuisine2') || a_('renovation') ? 2 : 1;
const capFour = () => Math.max(minimumFour(), capaciteAchetee(S));
const tEncaissement = a => role(a).encaisser * (a_('caisse2') ? .75 : 1);
const carteActive = () => Object.keys(RECETTES).filter(k => S.recettes[k] && S.carte[k]);
