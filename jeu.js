// Pizzeria del Spaghetti de la Mamma Mia Calzone — v3 : boui-boui, carnet du patron, carte des pizzas
// Monde : les décors font 1080 ou 1420 × 1920 unités. Chaque personnage est dessiné par ses pieds (x, y).
// Lire CAHIER.md avant de modifier.

import { creerQuartier, DEVANTURES, LARGEUR_TRATTORIA, LARGEUR_QUARTIER, SEUIL_RUE } from './quartier.js?v=grande-salle-lilas';

const W = 1080, H_FOND = 1920, H = 2710;
const P = new URLSearchParams(location.search);
const VITESSE = +(P.get('vitesse') || 1);
const PILOTE = P.has('pilote');
// trois parties possibles : la 1re garde l'ancienne clé de sauvegarde
const cleDe = n => n === 1 ? 'pizzeria.v3' : 'pizzeria.v3.' + n;
let PARTIE = 1; try { PARTIE = Math.min(3, Math.max(1, +localStorage.getItem('pizzeria.partie') || 1)); } catch (e) {}
const ESSAI_QUARTIER = P.has('essai-quartier');
const CLE_MAISON = ESSAI_QUARTIER ? (P.has('jeudi') ? 'pizzeria.essai-jeudi' : P.has('epicerie') ? 'pizzeria.essai-epicerie' : P.has('olive') ? 'pizzeria.essai-olive' : 'pizzeria.essai-lilas') : cleDe(PARTIE);
function sauveLue(cle) {
  try { return JSON.parse(localStorage.getItem(cle)) || {}; } catch { return {}; }
}
function quartierDebloque(d) {
  return !!(d.quartierDebloque || (d.achats?.renovation && d.meubles?.some(m => m.type === 'table' && m.modele === 'trattoria')));
}
let RESTAURANT = P.get('restaurant') === 'trattoria' && (ESSAI_QUARTIER || quartierDebloque(sauveLue(CLE_MAISON))) ? 'trattoria' : 'pizzeria';
const cleRestaurant = id => id === 'trattoria' ? CLE_MAISON + '.trattoria' : CLE_MAISON;
if (P.has('neuf')) try { localStorage.removeItem(cleRestaurant(RESTAURANT)); } catch {}
const largeurSalle = (id = RESTAURANT) => id === 'trattoria' ? LARGEUR_TRATTORIA : W;
const nomRestaurant = () => RESTAURANT === 'trattoria' ? 'La Trattoria des Lilas' : 'Mamma Mia Calzone';

/* ---------------- réglages ---------------- */
const R = {
  vHeros: 320, vClient: 165, brule: 7, encaisser: 1.2, enfourner: .3,
  pourboireMax: 3, patienceTable: 65, patienceFile: 35, repas: 6, arrivee: 15, stockPlan: 3, passe: 4,
};
// la carte des pizzas : prix, temps de pâte, temps de four, clientèle
const RECETTES = {
  margherita: { nom: 'Margherita', prix: 10, pate: 3, four: 6, cout: 0, desc: 'Tomate, mozzarella, basilic. La reine.' },
  marinara: { nom: 'Marinara', prix: 8, pate: 2.2, four: 5, cout: 20, desc: 'Tomate, ail, origan. Vite faite, pas chère : les ouvriers adorent.' },
  napoletana: { nom: 'Napoletana', prix: 12, pate: 3.2, four: 6, cout: 40, desc: 'Anchois et olives noires. Le goût du pays.' },
  diavola: { nom: 'Diavola', prix: 13, pate: 3, four: 6, cout: 60, desc: 'Salami piquant. Les jeunes en raffolent.' },
  quattro: { nom: 'Quattro formaggi', prix: 15, pate: 3.5, four: 7, cout: 90, desc: 'Quatre fromages. Attire la clientèle chic.', rep: 1.5 },
  montanara: { nom: 'Montanara', prix: 14, pate: 3, four: 4, cout: 0, secret: 1, desc: 'Frite, puis dorée au four. La recette de nonna.' },
  nerano: { nom: 'Nerano', prix: 15, pate: 3.2, four: 6, cout: 0, secret: 1, desc: 'Courgettes frites et provolone. Le secret de l’oncle Gennaro.' },
  scarpariello: { nom: 'Scarpariello', prix: 13, pate: 2.8, four: 5, cout: 0, secret: 1, desc: 'Tomates cerises et pecorino : la pizza des cordonniers.' },
  mamma: { nom: 'La Mamma Mia', prix: 18, pate: 4, four: 7, cout: 0, secret: 1, desc: 'En forme de cœur. La recette de la Mamma, faite avec amour.' },
  bianca: { nom: 'Bianca', prix: 11, pate: 2.6, four: 5, cout: 30, desc: 'Sans tomate : huile d’olive, romarin, fleur de sel.' },
  funghi: { nom: 'Funghi', prix: 12, pate: 3, four: 6, cout: 50, desc: 'Champignons de Paris. Les Parisiens s’y retrouvent.' },
  ortolana: { nom: 'Ortolana', prix: 14, pate: 3.4, four: 6, cout: 80, desc: 'Légumes grillés du marché. Les dames de la rive gauche adorent.' },
  capricciosa: { nom: 'Capricciosa', prix: 15, pate: 3.8, four: 7, cout: 110, desc: 'Jambon, champignons, artichauts, olives : un peu de tout.', rep: 1.3 },
  prosciutto: { nom: 'Prosciutto', prix: 16, pate: 3.2, four: 6, cout: 140, desc: 'Jambon cru et roquette posés à la sortie du four. Chic.', travaux: 1 },
  calzone: { nom: 'Calzone', prix: 16, pate: 4.2, four: 9, cout: 120, desc: 'Pliée en chausson. Longue à cuire, chère, copieuse.', travaux: 1 },
};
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
const ANNEXE = { x: 640, y: 400, prog: 0, recette: null };
const FOUR_ANNEXE = { x: 865, y: 400, dedans: [] };
const FOURS = { four: FOUR, fourAnnexe: FOUR_ANNEXE };
const ATELIER = { plan: PLAN, annexe: ANNEXE, ...FOURS };
const SALLE_LILAS = { x0: 110, x1: 1340, y0: 522, y1: 1520 };
const CUISINE_LILAS = { x0: 819, x1: 1320, y0: 522, y1: 978 };
const CUISINE_OUVERTE = { x0: 105, x1: 975, y0: 395, y1: 640 };
const stationsActives = () => Object.keys(ATELIER).filter(zoneActive);
const foursActifs = () => Object.keys(FOURS).filter(zoneActive);
const capacite = k => k === 'fourAnnexe' ? 2 : capFour();
const PLAN_TRATTORIA = { plan: { x: 1031, y: 732 }, four: { x: 1179, y: 617 }, annexe: { x: 1020, y: 610 }, fourAnnexe: { x: 1230, y: 743 } };
const RIDEAU_PATE = { x: 249, y: 519 };
const DEPOT_PATE = { x: 874, y: 729 };
const REMISE_COMMIS = { x: 797, y: 752 };
const RETRAIT_CUISINE = { x: 947, y: 768 };
const RETOUR_LILAS = {
  x: 1048, y: 978, largeur: 444, hauteur: 424,
  obstacles: [
    { x0: 826, x1: 925, y0: 554, y1: 903 },
    { x0: 833, x1: 1267, y0: 812, y1: 902 },
    { x0: 842, x1: 1267, y0: 903, y1: 945 },
    { x0: 863, x1: 1267, y0: 946, y1: 978 },
  ],
};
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
const ZONE_CAISSE = { x0: 195, x1: 405, y0: 678, y1: 745 };   // n'importe où derrière le comptoir, on encaisse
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
  const x = olive ? 1101 : 194, y = olive ? 844 : 522;
  Object.assign(CAISSE, olive ? { x: 238, y: 1193, l: 76 } : { x: 300, y: 772, l: 58 });
  Object.assign(VOIE_FILE, { x0: CAISSE.x - 28, x1: CAISSE.x + 24, y0: CAISSE.y + 24, y1: CAISSE.y + 174 });
  POSTES.caisse = [{ x: CAISSE.x, y: CAISSE.y - 70, dir: 0 }];
  ZONES.caisse.r = [{ x0: CAISSE.x - 104, x1: CAISSE.x + 104, y0: CAISSE.y - 96, y1: CAISSE.y + 48 }];
  Object.assign(COMPTOIR_PASSE, { x, y, largeur: olive ? 246 : 180 });
  POSTES.passe = olive ? [{ x: 1075, y: 1004, dir: 4 }, { x: 1180, y: 1004, dir: 4 }] : [{ x: 156, y: 644, dir: 4 }, { x: 219, y: 644, dir: 4 }];
  ZONES.passe.r = olive ? [{ x0: 1000, x1: 1245, y0: 981, y1: 1030 }, { x0: 1000, x1: 1245, y0: 782, y1: 811 }]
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
    const carreaux = cle === 'olive'
      ? [[98,214],[242,356],[586,790],[837,1036],[1080,1278]]
      : [[78,164],[178,260],[272,352], ...(cle === 'a' ? [] : [[596,717],[735,864],[882,1002]])];
    const haut = cle === 'olive' ? 1658 : 1605;
    const bas = cle === 'olive' ? 1756 : 1722;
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
  { x: 215, y: 600, avant: true }, { x: 470, y: 598, avant: true },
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
  formica: { nom: 'Table en formica', img: 'n1-table', largeur: 190, lx: 87, ly: 98, places: [{ dx: -37, dy: -74, vue: 'dos', plat: [-48, -139] }, { dx: 36, dy: -74, vue: 'dos', miroir: true, plat: [47, -139] }] },
  bistrot: { nom: 'Table ronde de bistrot', img: 'bb-table-ronde', largeur: 187, lx: 82, ly: 72, places: [{ dx: -62, dy: -48, vue: 'profil', plat: [-17, -83] }, { dx: 61, dy: -48, vue: 'profil', miroir: true, plat: [17, -83] }], prix: 55 },
  trattoria: { nom: 'Table de trattoria', img: 't-table4', largeur: 206, lx: 101, ly: 178, places: [
    { dx: 0, dy: -177, vue: 'face', arriere: true, plat: [33, -154] },
    { dx: -73, dy: -88, vue: 'profil', plat: [-43, -120] },
    { dx: 73, dy: -88, vue: 'profil', miroir: true, plat: [43, -120] },
    { dx: 0, dy: -44, vue: 'dos', plat: [2, -105] },
  ], prix: 95 },
  lilas2: { nom: 'Petite table des Lilas', img: 'petite-table-lilas', largeur: 145, lx: 83, ly: 90, places: [
    { dx: -37, dy: -35, vue: 'dos', plat: [-38, -88] },
    { dx: 38, dy: -35, vue: 'dos', miroir: true, plat: [38, -88] },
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
  { id: 'table', cat: 'meubles', nom: 'Table en formica', desc: 'Deux places.', prix: () => 15 + 12 * Math.max(0, nb('table') - 1), place: 'sol', img: 'n1-table' },
  ...Object.entries(MODELES_TABLE).filter(([id]) => id !== 'formica').map(([id, m]) => ({
    id: 'table-' + id, type: 'table', modele: id, cat: m.rue ? 'devanture' : 'meubles', nom: m.nom, img: m.img,
    desc: m.rue ? 'Deux places sous le parasol. À poser sur le trottoir.' : `${m.places.length} places dans la salle.`,
    prix: () => m.prix, place: m.rue ? 'rue' : 'sol', trattoria: id === 'lilas2', requis: m.rue ? 'terrasse' : id === 'trattoria' ? 'renovation' : null,
  })),
  { id: 'plante', cat: 'deco', nom: 'Plante verte', desc: 'Un peu de vie dans la salle. Réputation +0,25.', prix: () => 40, place: 'sol', img: 'plante', rep: .25, max: 3 },
  { id: 'drapeau', cat: 'deco', nom: 'Petit drapeau', desc: 'Le tricolore du pays. Réputation +0,1.', prix: () => 20, place: 'sol', img: 'drapeau', rep: .1, max: 2 },
  { id: 'ardoise', cat: 'devanture', nom: 'Ardoise sur pied', desc: 'Place-la sur le trottoir pour attirer les passants.', prix: () => 15, place: 'rue', img: 'ardoise', max: 2 },
  { id: 'ardoise-mur', cat: 'devanture', nom: 'Ardoise à accrocher', desc: 'Même effet, accrochée à la devanture.', prix: () => 15, place: 'mur', facade: true, img: 'ardoise', max: 1 },
  { id: 'jardiniere', cat: 'devanture', nom: 'Jardinière fleurie', desc: 'Décore le trottoir. Réputation +0,15.', prix: () => 30, place: 'rue', img: 't-jardiniere', rep: .15, max: 4 },
  { id: 'reverbere', cat: 'devanture', nom: 'Réverbère', desc: 'Une lumière chaude sur le trottoir.', prix: () => 45, place: 'rue', img: 'reverbere', max: 3 },
  { id: 'banc', cat: 'devanture', nom: 'Banc en bois', desc: 'Un banc pour habiller la devanture.', prix: () => 30, place: 'rue', img: 'bb-banc', max: 3 },
  { id: 'affiche', cat: 'deco', nom: 'Affiche Vespa', desc: 'Accrochée au mur. Réputation +0,25.', prix: () => 10, place: 'mur', img: 'affiche', rep: .25, max: 1 },
  { id: 'photo', cat: 'deco', nom: 'Photo de famille', desc: 'La mamma veille sur la maison. Réputation +0,15.', prix: () => 25, place: 'mur', img: 'photo', rep: .15, max: 1 },
  { id: 'guirlande', cat: 'deco', nom: 'Guirlande d’ampoules', desc: 'L’ambiance des soirs d’été. Réputation +0,3.', prix: () => 50, place: 'mur', img: 'guirlande', rep: .3, max: 1, travaux: 1 },
  { id: 'tableau', cat: 'deco', nom: 'Tableau de la Renaissance', desc: 'Une vraie croûte de maître. Réputation +0,6.', prix: () => 120, place: 'mur', img: 'tableau', rep: .6, max: 1, travaux: 1 },
  { id: 'pizzaiolo', cat: 'equipe', nom: 'Pizzaiolo', desc: 'Tient le four : enfourne et pose les pizzas cuites sur la passe. Tu choisis entre deux candidats.', prix: () => 55, max: 1 },
  { id: 'giulia', cat: 'equipe', nom: 'Une serveuse', desc: 'Sert les clients, encaisse quand elle a le temps. Trois candidates.', prix: () => 80, max: 1 },
  { id: 'toni', cat: 'equipe', nom: 'Un commis', desc: 'Pétrit la pâte toute la journée. Deux candidats.', prix: () => 100, max: 1 },
  { id: 'albert', cat: 'equipe', nom: 'Une caisse', desc: 'Tient la caisse : tu deviens patron. Deux candidats.', prix: () => 160, max: 1 },
  { id: 'serveuse2', cat: 'equipe', nom: 'Deuxième serveuse', desc: 'Une collègue pour répartir les commandes.', prix: () => 180, requis: 'giulia', travaux: 1, max: 1, img: 'lucia' },
  { id: 'serveuse3', cat: 'equipe', nom: 'Troisième serveuse', desc: 'Une équipe complète pour le coup de feu.', prix: () => 320, requis: 'serveuse2', cuisine: true, max: 1, img: 'paulette' },
  { id: 'commis2', cat: 'equipe', nom: 'Deuxième commis', desc: 'Pétrit en parallèle dans l’extension de la cuisine.', prix: () => 220, requis: 'toni', cuisine: true, max: 1, img: 'momo' },
  { id: 'four2', cat: 'materiel', nom: 'Four agrandi', desc: 'Deux pizzas à la fois dans un nouveau four en briques.', prix: () => 60, max: 1, img: 'four' },
  { id: 'fourAnnexe', cat: 'materiel', nom: 'Second four', desc: 'Un four indépendant de deux places. Il peut être déplacé dans la cuisine.', prix: () => 230, cuisine: true, max: 1, img: 'four' },
  { id: 'lino', cat: 'equipe', nom: 'Lino, deuxième pizzaiolo', desc: 'Rapide au second four. Parfois distrait par les formes dans la pâte.', prix: () => 245, requis: 'fourAnnexe', cuisine: true, max: 1, img: 'lino' },
  { id: 'four4', cat: 'materiel', nom: 'Grand four', desc: 'Quatre pizzas à la fois pour les services les plus chargés.', prix: () => 360, requis: 'four2', cuisine: true, max: 1, img: 'n4-four' },
  { id: 'caisse2', cat: 'materiel', nom: 'Comptoir avec caisse à touches', desc: 'Un comptoir neuf qui réduit le temps d’encaissement de 25 %.', prix: () => 140, travaux: 1, max: 1, img: 'comptoir' },
  { id: 'cloison', cat: 'travaux', nom: 'Ouvrir le mur', desc: 'Ouvre la boutique voisine en conservant la salle et son mobilier.', prix: () => 180, max: 1, img: 'fond-n1b' },
  { id: 'renovation', cat: 'travaux', nom: 'Rénover la salle', desc: 'Refais le sol, les lambris et la devanture. La cuisine reçoit un abat-jour blanc.', prix: () => 175, travaux: 1, max: 1, img: 'fond-n1b' },
  { id: 'terrasse', cat: 'travaux', nom: 'Ouvrir une terrasse', desc: 'Permet d’installer et de servir des tables sur le trottoir.', prix: () => 190, requis: 'renovation', max: 1, img: 't-terrasse' },
  { id: 'cuisine2', cat: 'travaux', nom: 'Agrandir la cuisine', desc: 'Ouvre la cuisine, renouvelle le plan principal et installe un second plan. Réorganise les postes depuis Matériel.', prix: () => 260, travaux: 1, max: 1, img: 'n3-plan' },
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
  const s = { argent: 0, vus: {}, meubles: [{ type: 'table', x: 380, y: 1060 }], chantiers: [], achats: {}, murs: {}, pizzaiolo: null, recettes: { margherita: 1 }, carte: { margherita: 1 } };
  if (!d.vus && (ESSAI_QUARTIER || id === 'trattoria')) {
    Object.assign(s, {
      argent: ESSAI_QUARTIER && id === 'pizzeria' ? 1200 : 240, versionTravaux: 1, quartierDebloque: true,
      vus: { c_intro: 1, c_carnet: 1, c_four: 1, bouge: 1, encaisse: 1, petri: 1, pate: 1, enfourne: 1, sortie: 1, servi: 1 },
      achats: { cloison: 1, renovation: 1, ...(id === 'pizzeria' ? { pizzaiolo: 1, giulia: 1 } : {}) },
      pizzaiolo: id === 'pizzeria' ? 'rosa' : null,
      meubles: [{ type: 'table', x: 660, y: 1080, modele: 'trattoria' }, { type: 'table', x: 670, y: 1420, modele: 'bistrot' }],
      recettes: { margherita: 1, marinara: 1 }, carte: { margherita: 1, marinara: 1 },
    });
    if (id === 'trattoria') {
      s.meubles = mobilierLilas();
      s.achats.toni = 1;
      if (ESSAI_QUARTIER && P.has('olive')) {
        s.achats.pizzaiolo = 1; s.achats.giulia = 1; s.pizzaiolo = 'rosa';
      }
    }
  }
  Object.assign(s, d);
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
        if (!stationLilasAuSol(p)) delete s.cuisinePlan[k];
      }
    }
  }
  // Garder les coordonnées et le prix payé dans les parties déjà aménagées.
  for (const m of [...s.meubles, ...s.chantiers]) {
    if (m.type === 'table' && m.modele === 'tablee') m.modele = 'trattoria';
  }
  if (!s.versionTravaux && s.achats.cloison) s.achats.renovation = 1;
  s.versionTravaux = 1;
  return s;
}
let S = initialiseSauvegarde(RESTAURANT);
if (P.has('atelier')) S.argent += 500;
const a_ = id => !!S.achats[id];
let sansSauvegarde = false;
function sauve() { if (sansSauvegarde) return; if (quartierDebloque(S)) S.quartierDebloque = true; S.date = Date.now(); try { localStorage.setItem(cleRestaurant(RESTAURANT), JSON.stringify(S)); } catch (e) {} }
setInterval(sauve, 3000);
addEventListener('pagehide', sauve);
function reputation() {
  let r = 1 + (a_('cloison') ? .25 : 0);
  for (const it of CATALOGUE) if (it.rep) r += it.rep * (it.place === 'mur' ? (a_(it.id) ? 1 : 0) : S.meubles.filter(m => m.type === it.id).length);
  return Math.max(.5, r + (S.bonusRep || 0) + (S.noteAccueil || 0) + repTemp.v);
}
const capaciteAchetee = s => s.achats.four4 ? 4 : s.achats.four2 ? 2 : 1;
const minimumFour = () => RESTAURANT === 'trattoria' || a_('cuisine2') || a_('renovation') ? 2 : 1;
const capFour = () => Math.max(minimumFour(), capaciteAchetee(S));
const tEncaissement = a => role(a).encaisser * (a_('caisse2') ? .75 : 1);
const carteActive = () => Object.keys(RECETTES).filter(k => S.recettes[k] && S.carte[k]);

/* ---------------- images ---------------- */
const IMG = {}; let META, ASSIS, PARISIENS = {}, ATLAS_CABARET = null;
const IMAGES_A_NETTOYER = new Set([
  'assis', 'clients-paris', 'cabaret', 'n1-table', 'bb-table-ronde', 't-table4', 't-terrasse',
  ...CATALOGUE.filter(it => it.place && !['mur', 'cuisine'].includes(it.place)).map(it => it.img),
]);
function nettoieAlpha(img) {
  const toile = document.createElement('canvas'); toile.width = img.width; toile.height = img.height;
  const g = toile.getContext('2d', { willReadFrequently: true }), w = toile.width, h = toile.height;
  g.drawImage(img, 0, 0);
  const donnees = g.getImageData(0, 0, w, h), px = donnees.data, blancs = new Uint8Array(w * h);
  for (let i = 0, j = 0; i < px.length; i += 4, j++) {
    const bas = Math.min(px[i], px[i + 1], px[i + 2]), haut = Math.max(px[i], px[i + 1], px[i + 2]);
    // Blanchiment du contour hérité du fond et blancs quasi purs restés entre deux membres.
    if (px[i + 3] && px[i + 3] < 250 && bas > 216 && haut - bas < 25) px[i + 3] = Math.round(px[i + 3] * (255 - bas) / 39);
    if (px[i + 3] > 45 && bas > 247 && haut - bas <= 9) blancs[j] = 1;
  }
  for (let i = 0; i < blancs.length; i++) {
    if (!blancs[i]) continue;
    blancs[i] = 0;
    const zone = [i];
    let blancPur = 0;
    for (let j = 0; j < zone.length; j++) {
      const q = zone[j], x = q % w;
      if (Math.min(px[q * 4], px[q * 4 + 1], px[q * 4 + 2]) >= 252) blancPur++;
      for (const voisin of [x > 0 ? q - 1 : -1, x < w - 1 ? q + 1 : -1, q - w, q + w]) {
        if (blancs[voisin]) { blancs[voisin] = 0; zone.push(voisin); }
      }
    }
    if (zone.length >= 5 && blancPur >= zone.length * .55) for (const q of zone) px[q * 4 + 3] = 0;
  }
  g.putImageData(donnees, 0, 0);
  return toile;
}
const passantsDetoures = new Set(['facteur', 'livreur', 'mamie', 'touriste', 'agent']);
const chargementsImages = {};
const charge = n => chargementsImages[n] ||= new Promise(ok => {
  const i = new Image();
  i.onload = () => {
    IMG[n] = !passantsDetoures.has(n) && (META?.persos[n] || IMAGES_A_NETTOYER.has(n)) ? nettoieAlpha(i) : i;
    ok();
  };
  i.onerror = ok;
  i.src = `a/${n}.webp`;
});

/* ---------------- sons ---------------- */
const SONS_LISTE = ['construit', 'niveau', 'carte', 'decouverte', 'bourse', 'clochette', 'porte', 'ding', 'caisse', 'petrir', 'brule', 'salle-calme', 'salle-pleine'];
let AC = null; const BUF = {}, BOUCLES = {};
function initSon() {
  if (AC) { if (AC.state === 'suspended') AC.resume(); return; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  for (const n of SONS_LISTE) fetch(`s/${n}.mp3`).then(r => r.arrayBuffer()).then(b => AC.decodeAudioData(b)).then(d => { BUF[n] = d; }).catch(() => {});
}
function son(n, vol = .6) {
  if (!AC || !BUF[n] || AC.state !== 'running') return;
  const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = BUF[n]; g.gain.value = vol; s.connect(g).connect(AC.destination); s.start();
}
function boucleSon(n, vol) {
  if (!AC || !BUF[n]) return;
  let b = BOUCLES[n];
  if (!b) { const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = BUF[n]; s.loop = true; g.gain.value = 0; s.connect(g).connect(AC.destination); s.start(0, Math.random() * BUF[n].duration); b = BOUCLES[n] = { g }; }
  b.g.gain.setTargetAtTime(vol, AC.currentTime, n === 'petrir' ? .15 : 1.5);
}
addEventListener('visibilitychange', () => { if (document.hidden) sauve(); if (!AC) return; document.hidden ? AC.suspend() : AC.resume(); });

/* ---------------- toile, caméra, entrées ---------------- */
const cv = document.getElementById('jeu'), cx = cv.getContext('2d');
const actionQuartier = document.getElementById('quartier-action');
const zoomQuartier = document.getElementById('quartier-zoom');
let rueActive = false, chargementRue, quartier, planLarge = true, planSalle = true, facteurVue = 1;
let dpr = 1, vw = 0, vh = 0, zoom = 1, zoomNormal = 1; const cam = { x: 0, y: 0 };
function taille() { dpr = Math.min(devicePixelRatio || 1, 2.5); vw = innerWidth; vh = innerHeight; cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); zoomNormal = vw / vh < .8 ? vw / 640 : vh / 1150; zoom = zoomNormal * facteurVue; }
addEventListener('resize', taille); taille();
const IN = { x: 0, y: 0 }; const doigt = { id: null, ox: 0, oy: 0, x: 0, y: 0, lx: 0, ly: 0 }; const touches = {};
cv.addEventListener('pointerdown', e => {
  initSon(); if (doigt.id !== null) return;
  if (pose?.enseigne) return;
  if (pose?.it.place === 'mur') {
    const x = e.clientX / zoom + cam.x, y = e.clientY / zoom + cam.y;
    const i = pose.crochets.findIndex(k => {
      const c = CROCHETS[k];
      return Math.abs(x - c.x) < 60 && y > c.y - 115 && y < c.y + 24;
    });
    if (i !== -1) choisitCrochet(i);
    return;
  }
  Object.assign(doigt, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY });
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove', e => {
  if (e.pointerId !== doigt.id) return;
  if (pose) {
    pose.x = Math.min(largeurSalle(), Math.max(0, pose.x + (e.clientX - doigt.lx) / zoom));
    pose.y = Math.min(H, Math.max(0, pose.y + (e.clientY - doigt.ly) / zoom));
  }
  doigt.x = doigt.lx = e.clientX; doigt.y = doigt.ly = e.clientY;
});
const lache = e => {
  if (e.pointerId !== doigt.id) return;
  if (pose && e.type === 'pointerup' && Math.hypot(e.clientX - doigt.ox, e.clientY - doigt.oy) < 7) {
    pose.x = cam.x + e.clientX / zoom; pose.y = cam.y + e.clientY / zoom;
  }
  doigt.id = null;
};
cv.addEventListener('pointerup', lache); cv.addEventListener('pointercancel', lache);
addEventListener('keydown', e => { touches[e.key.toLowerCase()] = 1; initSon(); });
addEventListener('keyup', e => { touches[e.key.toLowerCase()] = 0; });
addEventListener('keydown', e => {
  if (e.key.toLowerCase() === 'e' && !e.repeat && !actionQuartier.hidden) actionQuartier.click();
  if (e.key.toLowerCase() === 'v' && !e.repeat && !zoomQuartier.hidden) zoomQuartier.click();
});
function lireEntree() {
  let x = 0, y = 0;
  if (doigt.id !== null && !pose) { const dx = doigt.x - doigt.ox, dy = doigt.y - doigt.oy, d = Math.hypot(dx, dy); if (d > 6) { const k = Math.min(1, d / 55) / d; x = dx * k; y = dy * k; } }
  const t = touches;
  if (t.arrowleft || t.q || t.a) x -= 1; if (t.arrowright || t.d) x += 1; if (t.arrowup || t.z || t.w) y -= 1; if (t.arrowdown || t.s) y += 1;
  const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; }
  IN.x = x; IN.y = y;
}

/* ---------------- géométrie et chemins ---------------- */
const dans = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const dirDe = (dx, dy) => ((2 - Math.round(Math.atan2(dy, dx) / (Math.PI / 4))) % 8 + 8) % 8;
const TAILLE_OBJ = { plante: [36, 27], drapeau: [20, 17], ardoise: [34, 18],
  jardiniere: [49, 24], reverbere: [24, 19], banc: [81, 26] };
function empreinte(m) {
  const { x, y } = m;
  const { lx, ly } = m.type === 'table' ? modeleTable(m) : {};
  const [largeur, profondeur] = lx ? [lx, ly] : m.type === 'station' ? [82, 70] : TAILLE_OBJ[m.type] || [30, 20];
  return { x0: x - largeur, x1: x + largeur, y0: y - profondeur, y1: y + 4 };
}
const chevauche = (a, b, marge = 0) => a.x0 < b.x1 + marge && a.x1 > b.x0 - marge && a.y0 < b.y1 + marge && a.y1 > b.y0 - marge;
const dansSalle = (x, y) => RESTAURANT === 'trattoria' ? dans(SALLE_LILAS, x, y) : a_('cloison') ? dans(SALLE2, x, y) || dans(COIN2, x, y) : dans(SALLE1, x, y);
const emplacementStation = (k, p = ATELIER[k]) => ({ x: p.x, y: p.y, type: 'station', station: k });
function stationLilasAuSol({ x, y }) {
  // Les anciens emplacements sur le mur ne sont plus valides.
  const e = { x0: x - 82, x1: x + 82, y0: y - 70, y1: y + 4 };
  return x >= 970 && x <= 1245 && y >= 592 && y <= 775 &&
    !RETOUR_LILAS.obstacles.some(o => o.x0 < e.x1 && o.x1 > e.x0 && o.y0 < e.y1 && o.y1 > e.y0);
}
function regleStation(k, { x, y }) {
  Object.assign(ATELIER[k], { x, y });
  POSTES[k] = (k === 'annexe' ? [0] : [-28, 38]).map(dx => ({ x: x + dx, y: y + 15, dir: 4 }));
  ZONES[k].r = [{ x0: x - 93, x1: x + 96, y0: y + 5, y1: y + 50 }];
  if (RESTAURANT === 'trattoria' && PREPARATION[k]) {
    ZONES[k].r.push(
      { x0: x - 128, x1: x - 83, y0: y - 70, y1: y + 12 },
      { x0: x + 83, x1: x + 128, y0: y - 70, y1: y + 12 },
      { x0: x - 82, x1: x + 82, y0: y - 112, y1: y - 71 }
    );
  }
}
let OBST = [];
function obstacles(meubles = S.meubles) {
  const l = CAISSE.l || 58;
  const o = [{ x0: CAISSE.x - l, x1: CAISSE.x + l, y0: CAISSE.y - 50, y1: CAISSE.y + 2 }];
  for (const k of stationsActives()) o.push(empreinte(emplacementStation(k)));
  if (RESTAURANT === 'trattoria') {
    o.push(...RETOUR_LILAS.obstacles);
    if (S.epicerie?.ouverte) o.push(...MOBILIER_EPICERIE);
  }
  for (const m of meubles) o.push(empreinte(m));
  return o;
}
function dansLieux(x, y) {
  const lilas = RESTAURANT === 'trattoria';
  const surRue = x >= RUE.x0 && x <= largeurSalle() - 15 && y >= SEUIL_RUE && y <= RUE.y1;
  return (!lilas && (dans(a_('cuisine2') ? CUISINE_OUVERTE : CUISINE, x, y) || dans(PASSE, x, y)))
    || dansSalle(x, y) || (y >= 1515 && y <= 1798 &&
      x >= (lilas ? SALLE_LILAS.x0 : SALLE1.x0) && x <= (lilas ? SALLE_LILAS.x1 : a_('cloison') ? SALLE2.x1 : SALLE1.x1))
    || dans(PORTE_Z, x, y) || surRue;
}
function libre(x, y, marge = 0) {
  if (!dansLieux(x, y)) return false;
  for (const o of OBST) if (x >= o.x0 - marge && x <= o.x1 + marge && y >= o.y0 - marge && y <= o.y1 + marge) return false;
  return true;
}
function bouge(a, dx, dy) { if (libre(a.x + dx, a.y)) a.x += dx; if (libre(a.x, a.y + dy)) a.y += dy; }
function degage(a) {   // un objet vient d'apparaître sous quelqu'un : on le pousse sur une case dégagée
  if (libre(a.x, a.y, 12)) return;
  for (let r = 10; r < 300; r += 10) for (let k = 0; k < 16; k++) { const x = a.x + Math.cos(k * Math.PI / 8) * r, y = a.y + Math.sin(k * Math.PI / 8) * r; if (libre(x, y, 12)) { a.x = x; a.y = y; return; } }
}
// grille de cheminement (A*) : les meubles se posent n'importe où, les personnages les contournent
const G = 20, GW = Math.ceil(LARGEUR_TRATTORIA / G), GH = Math.ceil(H / G); let GRILLE = null;
function grille() { GRILLE = new Uint8Array(GW * GH); for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) GRILLE[j * GW + i] = libre(i * G + G / 2, j * G + G / 2, 8) ? 1 : 0; }
function caseLibre(p) {
  const i = Math.floor(p.x / G), j = Math.floor(p.y / G);
  if (i >= 0 && j >= 0 && i < GW && j < GH && GRILLE[j * GW + i]) return [i, j];
  let best = null, bd = 1e9;
  for (let dj = -8; dj <= 8; dj++) for (let di = -8; di <= 8; di++) {
    const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= GW || b >= GH || !GRILLE[b * GW + a]) continue;
    const d = di * di + dj * dj; if (d < bd) { bd = d; best = [a, b]; }
  }
  return best;
}
function vue(a, b) {
  let x = Math.floor(a.x / G), y = Math.floor(a.y / G);
  const finX = Math.floor(b.x / G), finY = Math.floor(b.y / G);
  const libreCase = (i, j) => i >= 0 && i < GW && j >= 0 && j < GH && GRILLE[j * GW + i];
  if (!libreCase(x, y) || !libreCase(finX, finY)) return false;
  const dx = b.x - a.x, dy = b.y - a.y, sx = Math.sign(dx), sy = Math.sign(dy);
  const deltaX = dx ? G / Math.abs(dx) : Infinity;
  const deltaY = dy ? G / Math.abs(dy) : Infinity;
  let prochainX = dx ? ((x + (sx > 0 ? 1 : 0)) * G - a.x) / dx : Infinity;
  let prochainY = dy ? ((y + (sy > 0 ? 1 : 0)) * G - a.y) / dy : Infinity;
  while (x !== finX || y !== finY) {
    const tx = x === finX ? Infinity : prochainX;
    const ty = y === finY ? Infinity : prochainY;
    if (Math.abs(tx - ty) < 1e-10) {
      // Ne pas couper un coin entre deux cases bloquées.
      if (!libreCase(x + sx, y) || !libreCase(x, y + sy)) return false;
      x += sx; y += sy; prochainX += deltaX; prochainY += deltaY;
    } else if (tx < ty) {
      x += sx; prochainX += deltaX;
    } else {
      y += sy; prochainY += deltaY;
    }
    if (!libreCase(x, y)) return false;
  }
  return true;
}
function trajet(a, b, strict = false) {
  if (vue(a, b)) return [{ x: b.x, y: b.y }];
  const s = caseLibre(a), e = caseLibre(b); if (!s || !e) return strict ? null : [{ x: b.x, y: b.y }];
  const N = GW * GH, g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), ferme = new Uint8Array(N);
  const si = s[1] * GW + s[0], ei = e[1] * GW + e[0]; g[si] = 0;
  const tas = [[0, si]], h = k => Math.hypot(k % GW - e[0], (k / GW | 0) - e[1]);
  while (tas.length) {
    let m = 0; for (let k = 1; k < tas.length; k++) if (tas[k][0] < tas[m][0]) m = k;
    const c = tas.splice(m, 1)[0][1]; if (ferme[c]) continue; ferme[c] = 1; if (c === ei) break;
    const ci = c % GW, cj = c / GW | 0;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue; const ni = ci + di, nj = cj + dj; if (ni < 0 || nj < 0 || ni >= GW || nj >= GH) continue;
      const n = nj * GW + ni; if (!GRILLE[n] || ferme[n]) continue;
      if (di && dj && (!GRILLE[cj * GW + ni] || !GRILLE[nj * GW + ci])) continue;
      const ng = g[c] + (di && dj ? 1.414 : 1); if (ng < g[n]) { g[n] = ng; from[n] = c; tas.push([ng + h(n), n]); }
    }
  }
  if (from[ei] < 0 && si !== ei) return strict ? null : [{ x: b.x, y: b.y }];
  const pts = []; for (let k = ei; k !== si && k >= 0; k = from[k]) pts.push({ x: (k % GW) * G + G / 2, y: (k / GW | 0) * G + G / 2 });
  pts.reverse();
  const lis = []; let cur = { x: a.x, y: a.y }, k = 0;   // lissage : on saute les points visibles en ligne droite
  while (k < pts.length) { let j = pts.length - 1; while (j > k && !vue(cur, pts[j])) j--; lis.push(pts[j]); cur = pts[j]; k = j + 1; }
  lis.push({ x: b.x, y: b.y });
  return lis;
}

/* ---------------- acteurs ---------------- */
const ROLES = {
  marco: { petrit: 1, enfourne: 1, sort: 1, sert: 1, encaisse: 1, v: R.vHeros, petrir: 1, encaisser: R.encaisser },
  lino: { enfourne: 1, sort: 1, prendPate: 1, v: 300, distrait: .55 },
  enzo: { enfourne: 1, sort: 1, prendPate: 1, v: 330, distrait: .2 },
  rosa: { enfourne: 1, sort: 1, prendPate: 1, v: 260 },
  giulia: { sert: 1, sort: 1, encaisse: 1, v: 390, encaisser: 1.4, distrait: .15 },
  toni: { petrit: 1, v: 260, petrir: 1.4 },
  albert: { encaisse: 1, v: 230, encaisser: .9 },
  lucia: { sert: 1, sort: 1, encaisse: 1, v: 300, encaisser: 1.2, charme: 1 },
  paulette: { sert: 1, sort: 1, encaisse: 1, v: 350, encaisser: .9, distrait: .1, gouaille: 1 },
  momo: { petrit: 1, v: 300, petrir: 1.05, distrait: .18 },
  josette: { encaisse: 1, v: 200, encaisser: 1.15, arrondit: 1 },
};
const METIER = { giulia: 'serveuse', lucia: 'serveuse', paulette: 'serveuse', toni: 'commis', momo: 'commis', albert: 'caissier', josette: 'caissier' };
const metier = a => METIER[a.nom];
const aUneServeuse = () => equipe.some(e => metier(e) === 'serveuse');
const POSTE_EMB = { giulia: 'serveuse', toni: 'commis', albert: 'caissier', serveuse2: 'serveuse', serveuse3: 'serveuse', commis2: 'commis' };   // l'article du carnet → le métier
const CANDIDATS = { serveuse: ['giulia', 'lucia', 'paulette'], commis: ['toni', 'momo'], caissier: ['albert', 'josette'] };
const role = a => a.role || ROLES[a.nom];
const recrue = id => S.equipe?.[id] || (['giulia', 'toni', 'albert'].includes(id) ? S.equipe?.[POSTE_EMB[id]] || id : null);
const candidatsDisponibles = id => CANDIDATS[POSTE_EMB[id]].filter(n => !equipe.some(a => a.nom === n));
function engage(id, nom) {
  const a = embauche(nom);
  if (id === 'commis2') a.preparation = 'annexe';
}
const acteur = (nom, x, y) => ({ nom, x, y, dir: 0, pas: 0, tient: null, bouge: false, chemin: null, travail: null, tTravail: 0, poste: null, pause: 0, t: 0 });
const heros = ESSAI_QUARTIER && P.has('promenade') ? acteur('marco', 982, 1898) : ESSAI_QUARTIER && P.has('olive') && RESTAURANT === 'trattoria' ? acteur('marco', 990, 1170) : P.has('entree') ? acteur('marco', 470, 1445) : acteur('marco', 300, 760);
let equipe = [], clients = [], effets = [], TABLES = [];
let prochaineArrivee = 2, pauseGroupe = 0, pauseMagicien = 24;
let heureService = Number.isFinite(S.heureService) ? S.heureService : 11 * 60 + 35;
const enServiceRepas = () => (heureService >= 705 && heureService < 855) || (heureService >= 1110 && heureService < 1320);
const rythmeRepas = () => !S.vus.encaisse || S.sansRythme ? 1 : enServiceRepas() ? 1.18 : .82;
const VOIE_CLIENTS = 2148;
const COTE_RUE = 160; // hors cadre, sprite compris
function bordDeRue(gauche, marge = 0) {
  if (!quartierPret()) return gauche ? -60 - marge : largeurSalle() + 60 + marge;
  const offset = DEVANTURES[RESTAURANT];
  return (gauche ? -COTE_RUE - marge : LARGEUR_QUARTIER + COTE_RUE + marge) - offset;
}
const versBordProche = () => RESTAURANT === 'pizzeria';
const SALUTATIONS_PREMIERS_CLIENTS = 3;
const SALUTATIONS = ['Bonjour, patron !', 'Bien le bonjour, Marco !', 'Buongiorno, Marco !', 'Bonjour, monsieur !',
  'Bonjour, je peux m’asseoir ici ?', 'Salut, Marco !', 'Bonjour chez vous !', 'Un petit bonjour, patron !'];
const MOTS_MARCO = ['Bonjour, bienvenue chez moi !', 'Installez-vous, je suis à vous.', 'Bonjour, prenez vos aises !',
  'Bienvenue ! Je m’occupe de vous.', 'Buongiorno ! Faites comme chez vous.'];
const MOTS_SALLE = ['Ça sent bon en entrant !', 'On est bien ici.', 'J’aime bien ce petit coin.',
  'Ça réchauffe, le feu du four.', 'On est mieux ici que dehors !', 'Quel plaisir de s’asseoir.'];
const QUESTIONS_SERVICE = ['Tout va bien à cette table ?', 'Est-ce qu’il vous manque quelque chose ?',
  'Je m’occupe de vous. Ça va jusque-là ?', 'Vous êtes bien installés ?'];
const REPONSES_SERVICE = ['Oui, merci de passer !', 'Ça va très bien, merci.', 'Je suis bien installé ici.', 'Merci, je peux patienter.'];
const QUESTIONS_PIZZA = ['Alors, elle vous plaît ?', 'Tout se passe bien ?', 'C’est bon ? La pâte vous plaît ?',
  'La cuisson vous convient ?', 'Alors, qu’en dites-vous ?'];
const REPONSES_PIZZA = ['Oui, c’est très bon !', 'La pâte est bien croustillante.', 'J’aime beaucoup la sauce.',
  'Elle est parfaite comme ça.', 'J’en reprendrai volontiers.', 'Ça valait la peine d’attendre !'];
const MOTS_CUISSON = ['Voilà votre pizza. Bon appétit !', 'Et voilà, tout juste sortie du four !', 'Bon appétit, régalez-vous !'];
const derniereReplique = new Map();
let conversation = null, clientSalue = null, tempsConversation = 0, prochaineSalutation = 0;
const embauche = (nom, x = 464, y = 1465) => { const a = acteur(nom, x, y); degage(a); equipe.push(a); return a; };
function majTables() {
  const anciennes = TABLES;
  TABLES = S.meubles.filter(m => m.type === 'table').map(m => {
    const t = anciennes.find(t => t.m === m);
    if (t && t.x === m.x && t.y === m.y && t.modele === m.modele) return t;
    const table = { m, x: m.x, y: m.y, modele: m.modele };
    const modele = modeleTable(m);
    table.places = modele.places.map(siege => ({
      table, siege, x: m.x + siege.dx, y: m.y + siege.dy, client: null,
    }));
    return table;
  });
}
function rebatir() {
  regleComptoir();
  if (RESTAURANT === 'trattoria' || a_('cuisine2')) {
    for (const k of stationsActives()) regleStation(k, S.cuisinePlan?.[k] || (RESTAURANT === 'trattoria' ? PLAN_TRATTORIA[k] : ATELIER[k]));
  }
  for (const meuble of S.meubles) {
    if (!enService(meuble)) meuble.modele = modeleMinimum(meuble);
  }
  OBST = obstacles(); grille(); majTables();
  degage(heros);
  for (const a of equipe) { degage(a); a.cibleK = null; a.butService = null; a.retraitPate = null; }
  for (const c of clients) {
    if (c.etat === 'entre' && c.place) {
      if (!dansLieux(c.x, c.y)) c.chemin = entreeClient(c) || c.chemin;
      else {
        const chemin = cheminTable(c, c.place.table);
        if (chemin) c.chemin = [...chemin, { x: c.place.x, y: c.place.y }];
      }
    } else if (c.etat === 'vers_caisse') c.chemin = trajet(c, slotFile(FILE.indexOf(c)));
  }
}

// recettes dans le circuit : pâtes sur le plan, en main, au four, sur la passe
function enCircuit(k) {
  let n = PLAN.stock.filter(r => r === k).length + foursActifs().reduce((n, poste) => n + FOURS[poste].dedans.filter(p => p.r === k).length, 0) + FOUR.passe.filter(p => p.r === k).length + (PLAN.recette === k ? 1 : 0) + (ANNEXE.recette === k ? 1 : 0);
  for (const a of [heros, ...equipe]) if (a.tient && a.tient.r === k) n++;
  return n;
}
function manque() { const att = {}; for (const c of clients) if (c.etat === 'entre' || c.etat === 'attend') att[c.commande] = (att[c.commande] || 0) + 1; return Object.keys(att).some(k => att[k] > enCircuit(k)); }
function prochaineRecette() {   // la pâte qu'on prépare : la commande qui manque le plus
  const att = {}; for (const c of clients) if (c.etat === 'entre' || c.etat === 'attend') att[c.commande] = (att[c.commande] || 0) + 1;
  const manquePour = k => att[k] > enCircuit(k);
  const urgente = commandePour(null, manquePour);
  return urgente?.commande || Object.keys(att).find(manquePour);
}

function approchesTable(t) {
  const { x, y } = t, { lx, ly } = modeleTable(t.m || t);
  return [
    { x, y: y + 34 }, { x, y: y - ly - 24 },
    { x: x - lx - 23, y: y - ly / 2 }, { x: x + lx + 23, y: y - ly / 2 },
  ].filter(p => libre(p.x, p.y, 8));
}
function cheminTable(depart, t) {
  const points = approchesTable(t).sort((a, b) => dist(depart, a) - dist(depart, b));
  for (const p of points) {
    const chemin = trajet(depart, p, true);
    if (chemin) return chemin;
  }
  return null;
}
function entreeClient(c) {
  const rueContinue = quartierPret();
  const trottoir = { x: PORTE.x, y: VOIE_CLIENTS };
  const entree = rueContinue
    ? { x: PORTE.x, y: SEUIL_RUE + 6 }
    : { x: c.x < 0 ? 30 : largeurSalle() - 30, y: 2210 };
  const chemin = cheminTable(entree, c.place.table);
  const approche = rueContinue ? trajet(trottoir, entree, true) : [];
  if (!chemin || !approche) return null;
  const dehors = rueContinue ? [trottoir, ...approche] : [entree];
  return [...dehors, ...chemin, { x: c.place.x, y: c.place.y }];
}
function commandeClient(nom, carte) {
  const poids = carte.map(k => (GOUTS[nom].includes(k) ? 3 : RECETTES[k].secret ? 2 : 1) * (RECETTES[k].rep && reputation() < RECETTES[k].rep ? .3 : 1));
  let r = Math.random() * poids.reduce((a, b) => a + b, 0);
  return carte.find((_, i) => (r -= poids[i]) <= 0) || carte[0];
}
function arrivee(nom, place, gauche, commande, rang = 0) {
  const x = bordDeRue(gauche, rang * 60);
  const c = { nom, x, y: quartierPret() ? VOIE_CLIENTS : 2210, dir: gauche ? 2 : 6, pas: 0, place, etat: 'entre', t: 0, attente: 0, commande };
  c.chemin = entreeClient(c);
  return c.chemin ? c : null;
}
function installeClient(c) {
  c.place.client = c;
  marqueClient(c);
  clients.push(c);
}
function arriveeGroupe(dispo, carte, gauche) {
  const t = TABLES.find(table => table !== tableDuJeudi() && table.places.length >= 4 && table.places.every(p => !p.client));
  if (!t) return false;
  const noms = dispo.filter(n => !COUPLE[n]);
  if (!noms.length) return false;
  const groupe = t.places.map((p, i) => {
    const ix = Math.floor(Math.random() * noms.length), nom = noms[ix];
    if (noms.length > 1) noms.splice(ix, 1);
    return arrivee(nom, p, gauche, commandeClient(nom, carte), i);
  });
  if (groupe.some(c => !c)) return false;
  groupe.forEach(installeClient);
  pauseGroupe = 65;
  effets.push({ type: 'texte', txt: groupe.length === 6 ? 'Une table pour six !' : 'Une table pour quatre !', x: PORTE.x, y: 1700, t: 0 });
  return true;
}
function nouveauClient() {
  const places = TABLES.flatMap(placesJeudi);
  const carte = carteActive(); if (!places.length || !carte.length) return;
  const dispo = PERSOS_CLIENTS.filter(n => IMG[n] && (!COUPLE[n] || TABLES.some(t => placesJeudi(t).length === t.places.length)));
  if (IMG['clients-paris']) dispo.push(...Object.keys(FREQ_PARISIENS).filter(n => PARISIENS[n]));
  if (!dispo.length) return;
  const gauche = quartierPret() ? versBordProche() : Math.random() < .5;
  if (!EVT && pauseGroupe <= 0 && (P.has('groupe') || Math.random() < (S.vus.encaisse && enServiceRepas() ? .22 : .12)) && arriveeGroupe(dispo, carte, gauche)) return;
  const frequence = n => FREQ[n] || FREQ_PARISIENS[n];
  let rr = Math.random() * dispo.reduce((a, n) => a + frequence(n), 0), nom = dispo[0];
  for (const n of dispo) { rr -= frequence(n); if (rr <= 0) { nom = n; break; } }
  if (EVT && EVT.id === 'touristes' && EVT.t < EVT.dur) nom = Math.random() < .5 ? 'touriste' : 'anglaise';
  if (EVT && EVT.id === 'critique' && !EVT.client && EVT.t > 8) nom = 'critique';
  if (!EVT && PARISIENS.magicien && pauseMagicien <= 0 && (P.has('magicien') || S.vus.encaisse && Math.random() < .085)) nom = 'magicien';
  const libres = TABLES.filter(t => placesJeudi(t).length === t.places.length);
  const pl = COUPLE[nom] ? libres[Math.floor(Math.random() * libres.length)].places[0] : places[Math.floor(Math.random() * places.length)];
  const c = arrivee(nom, pl, gauche, commandeClient(nom, carte));
  if (!c) return;
  installeClient(c);
  if (nom === 'magicien') pauseMagicien = 105;
  if (COUPLE[nom]) {
    const second = COUPLE[nom], partenaire = arrivee(second, pl.table.places[1], gauche,
      Math.random() < .5 ? c.commande : commandeClient(second, carte), 1);
    if (partenaire) installeClient(partenaire);
    effets.push({ type: 'texte', txt: 'Vive les mariés !', x: PORTE.x, y: 1700, t: 0 });
  }
}
function versCaisse(c) {
  const pl = c.place; c.etat = 'vers_caisse'; c.t = 0; FILE.push(c);
  const s = slotFile(FILE.length - 1), acces = cheminTable(s, pl.table);
  const dep = acces?.at(-1) || { x: pl.x, y: pl.y + 38 };
  c.chemin = [dep, ...trajet(dep, s)];
  pl.client = null; c.place = null;
}
function sortie(c) {
  const gauche = quartierPret() ? versBordProche() : Math.random() < .5;
  const cote = bordDeRue(gauche);
  const sortieRue = quartierPret()
    ? { x: PORTE.x, y: VOIE_CLIENTS }
    : { x: gauche ? 30 : largeurSalle() - 30, y: 2210 };
  const dep = c.place ? cheminTable(sortieRue, c.place.table)?.at(-1) || { x: c.place.x, y: c.place.y + 38 } : { x: c.x, y: c.y };
  c.chemin = [dep, ...trajet(dep, sortieRue), { x: cote, y: sortieRue.y }];
  if (c.place) { c.place.client = null; c.place = null; }
  libereCommande(c);
  const i = FILE.indexOf(c); if (i >= 0) { FILE.splice(i, 1); FILE.forEach((d, k) => { if (d.etat === 'file' || d.etat === 'vers_caisse') { d.chemin = trajet(d, slotFile(k)); d.etat = 'vers_caisse'; } }); }
}
function marche(a, cible, v, dt) {
  const dx = cible.x - a.x, dy = cible.y - a.y, d = Math.hypot(dx, dy);
  if (!d) return true;
  const pas = Math.min(d, v * dt);
  if (pas > 0) {
    a.x += dx / d * pas; a.y += dy / d * pas; a.dir = dirDe(dx, dy);
    a.pas = (a.pas || 0) + pas / v; a.bouge = true;
  }
  if (pas < d) return false;
  a.x = cible.x; a.y = cible.y;
  return true;
}
function suit(a, v, dt, accepte = () => true) {
  a.bouge = false;
  let restant = dt;
  while (a.chemin?.length && accepte(a.chemin[0])) {
    const cible = a.chemin[0], duree = dist(a, cible) / v;
    if (!marche(a, cible, v, restant)) return false;
    a.chemin.shift();
    restant = Math.max(0, restant - duree);
  }
  return !a.chemin?.length;
}

function replique(choix) {
  const disponibles = choix.filter(texte => texte !== derniereReplique.get(choix));
  const texte = disponibles[Math.floor(Math.random() * disponibles.length)];
  derniereReplique.set(choix, texte);
  return texte;
}

function parleTable(client, marco, choix, reponses) {
  conversation = { client, marco, texte: replique(choix), reponses, reste: reponses ? 1.9 : 2.45 };
}

function majAccueil(dt) {
  if (conversation && (!conversation.client.place || dist(heros, conversation.client.place) > 250)) conversation = null;
  if (conversation && (conversation.reste -= dt) <= 0) {
    const { client, reponses } = conversation;
    if (reponses) parleTable(client, false, reponses);
    else conversation = null;
  }
  prochaineSalutation -= dt;
  let proche = null, distance = 154;
  for (const c of clients) {
    if ((c.etat !== 'attend' && c.etat !== 'mange') || !c.place) continue;
    const d = dist(heros, c.place);
    if (d < distance) { proche = c; distance = d; }
  }
  const disponible = proche && !heros.bouge && !heros.poste && !heros.tient;
  if (!disponible || proche !== clientSalue) {
    clientSalue = disponible ? proche : null;
    tempsConversation = 0;
  }
  if (disponible && !proche.accueilli && (tempsConversation += dt) >= 2.5) {
    proche.accueilli = true;
    if (proche.etat === 'mange' && proche.goute) {
      if (!conversation) parleTable(proche, false, REPONSES_SERVICE);
    } else {
      const mange = proche.etat === 'mange';
      if (mange) proche.goute = true;
      parleTable(proche, true, mange ? QUESTIONS_PIZZA : QUESTIONS_SERVICE, mange ? REPONSES_PIZZA : REPONSES_SERVICE);
    }
    prochaineSalutation = 8;
    return;
  }
  if (!proche || conversation) return;
  if (proche.etat === 'mange' && proche.t >= 1 && proche.t <= R.repas - 2 && !proche.goute && !heros.bouge) {
    proche.goute = true;
    parleTable(proche, true, QUESTIONS_PIZZA, REPONSES_PIZZA);
  } else if (proche.etat === 'attend' && prochaineSalutation <= 0) {
    if (Math.random() < .18) parleTable(proche, false, MOTS_SALLE);
    else if (!proche.salue && ((S.clientsAccueillis || 0) <= 2 || Math.random() < .55)) parleTable(proche, true, MOTS_MARCO);
    else parleTable(proche, false, SALUTATIONS);
    proche.salue = true;
    prochaineSalutation = 8 + Math.random() * 7;
  }
}

/* ---------------- postes ---------------- */
let quiPetrit = 0;
const capPlan = () => R.stockPlan + (a_('cuisine2') ? 2 : 0);
function commandePour(a, disponible) {
  let choix = null;
  for (const c of clients) {
    if (c.etat !== 'attend' || (c.reserve && c.reserve !== a) || !disponible(c.commande)) continue;
    if (!choix || c.attente > choix.attente) choix = c;
  }
  return choix;
}
function libereCommande(c) {
  if (c.reserve) { c.reserve.client = null; c.reserve.butService = null; }
  c.reserve = null;
}
function reserveCommande(c, a) {
  if (a.client && a.client !== c) libereCommande(a.client);
  c.reserve = a;
  a.client = c;
}
const occupe = (sp, a) => [heros, ...equipe].some(b => b !== a && dist(b, sp) < 24);
function posteLibre(nom, a) { return POSTES[nom].find(sp => !occupe(sp, a)) || POSTES[nom][0]; }
function travaille(a, dt) {
  const r = role(a);
  if (a.travail === 'enfourne') { a.tTravail += dt; if (a.tTravail > R.enfourner) a.travail = null; return; }
  a.travail = null;
  const p = a.poste;
  if (PREPARATION[p] && !a.tient) {
    const station = PREPARATION[p];
    const prend = PLAN.stock.length && (r.prendPate || (a === heros && RESTAURANT !== 'trattoria' && (!S.pizzaiolo || PLAN.stock.length >= capPlan())));
    if (prend) { a.tient = { k: 'pate', r: PLAN.stock.shift() }; marque('pate'); }
    else if (r.petrit && PLAN.stock.length < capPlan() && !(a === heros && (RESTAURANT === 'trattoria' ? IN.x || IN.y : heros.bouge && !heros.bute))) {
      if (!station.recette) station.recette = prochaineRecette() || (a === heros ? carteActive()[0] : null);
      if (!station.recette) return;
      a.travail = 'petrit'; quiPetrit++;
      station.prog += dt / (RECETTES[station.recette].pate * r.petrir);
      if (station.prog >= 1) {
        const recette = station.recette;
        station.prog = 0; station.recette = null;
        PLAN.stock.push(recette);
        marque('petri');
      }
    }
  }
  if (FOURS[p]) {
    const four = FOURS[p];
    const pret = four.dedans.findIndex(q => q.t >= RECETTES[q.r].four);
    if (a.tient && a.tient.k === 'pate') {
      // four plein avec une pizza prête : elle part sur la passe et la nouvelle entre
      if (four.dedans.length >= capacite(p) && pret >= 0 && FOUR.passe.length < R.passe) FOUR.passe.push({ r: four.dedans.splice(pret, 1)[0].r, t: 0 });
      if (four.dedans.length < capacite(p)) {
        four.dedans.push({ t: 0, r: a.tient.r }); a.tient = null; a.travail = 'enfourne'; a.tTravail = 0; son('decouverte', .25); marque('enfourne'); carte('four');
        return;
      }
    }
    if (!a.tient && r.sort) {
      const c = metier(a) === 'serveuse' ? commandePour(a, k => four.dedans.some(q => q.r === k && q.t >= RECETTES[k].four)) : null;
      const demande = a === heros && RESTAURANT === 'trattoria'
        ? commandePour(null, k => four.dedans.some(q => q.r === k && q.t >= RECETTES[k].four)) : null;
      const i = c || demande ? four.dedans.findIndex(q => q.r === (c || demande).commande && q.t >= RECETTES[q.r].four)
        : metier(a) === 'serveuse' ? -1 : pret;
      if (i >= 0) {
        const q = four.dedans.splice(i, 1)[0];
        if (r.prendPate && FOUR.passe.length < R.passe) FOUR.passe.push({ r: q.r, t: 0 });
        else {
          a.tient = { k: 'pizza', r: q.r };
          if (c) reserveCommande(c, a);
          marque('sortie');
        }
      }
    }
    if (a.tient && a.tient.k === 'pizza' && (r.prendPate || (a.nom === 'marco' && RESTAURANT !== 'trattoria' && aUneServeuse())) && FOUR.passe.length < R.passe) { FOUR.passe.push({ r: a.tient.r, t: 0 }); a.tient = null; son('piece', .2); }
  }
  if (RESTAURANT !== 'trattoria' && p === 'passe' && a === heros && a.tient && a.tient.k === 'pizza' && aUneServeuse() && FOUR.passe.length < R.passe) { FOUR.passe.push({ r: a.tient.r, t: 0 }); a.tient = null; son('piece', .2); }
  if (FOURS[p] || p === 'passe') {
    if (!a.tient && r.sert && FOUR.passe.length && !(RESTAURANT === 'trattoria' && a === heros)) {   // prendre sur la passe une pizza qu'un client attend
      const c = commandePour(a, k => FOUR.passe.some(p => p.r === k));
      if (c) {
        const i = FOUR.passe.findIndex(p => p.r === c.commande);
        a.tient = { k: 'pizza', r: FOUR.passe.splice(i, 1)[0].r };
        if (a !== heros) reserveCommande(c, a);
      }
    }
  }
  if (p === 'caisse' && r.encaisse && FILE[0] && FILE[0].etat === 'file' && (!CAISSE.par || CAISSE.par === a) && !(a === heros && heros.bouge && !heros.bute)) {
    CAISSE.par = a; a.travail = 'encaisse'; FILE[0].t += dt; if (FILE[0].t >= tEncaissement(a)) paye(FILE[0]); return;
  }
  if (CAISSE.par === a) CAISSE.par = null;
}
function distanceTable(a, t) {
  const e = empreinte(t.m);
  return Math.hypot(Math.max(e.x0 - a.x, 0, a.x - e.x1), Math.max(e.y0 - a.y, 0, a.y - e.y1));
}
function clientAServir(a) {
  if (a.tient?.k !== 'pizza' || !role(a).sert) return null;
  let choix = null, distance = Infinity;
  for (const c of a.client ? [a.client] : clients) {
    if (c.etat !== 'attend' || c.commande !== a.tient.r || (a !== heros && c.reserve && c.reserve !== a)) continue;
    const t = c.place.table;
    const atteint = RESTAURANT === 'trattoria' ? distanceTable(a, t) <= 64 &&
      !RETOUR_LILAS.obstacles.some(o => {
        const cible = empreinte(t.m);
        const x = Math.max(cible.x0, Math.min(cible.x1, a.x));
        const y = Math.max(cible.y0, Math.min(cible.y1, a.y));
        return [.25, .5, .75].some(f => dans(o, a.x + (x - a.x) * f, a.y + (y - a.y) * f));
      }) : dist(a, { x: t.x, y: t.y - 50 }) < 165;
    const d = dist(a, c.place);
    if (atteint && d < distance) { choix = c; distance = d; }
  }
  return choix;
}
function servir(a) {
  const c = clientAServir(a);
  if (!c) return false;
  a.tient = null; sert(c, a); return true;
}
function actionCuisine() {
  if (RESTAURANT !== 'trattoria' || heros.y >= SEUIL_RUE || enPause) return null;
  if (heros.tient?.k === 'pizza') {
    if (clientAServir(heros)) return { texte: 'Servir · ' + RECETTES[heros.tient.r].nom, faire: () => servir(heros) };
    if (dansZone('passe', heros) && FOUR.passe.length < R.passe) return { texte: 'Déposer la pizza', faire() {
      FOUR.passe.push({ r: heros.tient.r, t: 0 }); heros.tient = null;
    } };
    return null;
  }
  if (heros.tient) return null;
  if (dansZone('passe', heros) && FOUR.passe.length) {
    const demande = commandePour(null, k => FOUR.passe.some(p => p.r === k));
    const i = demande ? FOUR.passe.findIndex(p => p.r === demande.commande) : 0;
    return { texte: 'Prendre · ' + RECETTES[FOUR.passe[i].r].nom, faire() {
      heros.tient = { k: 'pizza', r: FOUR.passe.splice(i, 1)[0].r };
    } };
  }
  const presPreparation = Object.keys(PREPARATION).some(k => dansZone(k, heros));
  if (PLAN.stock.length && (presPreparation || [REMISE_COMMIS, RETRAIT_CUISINE].some(p => dist(heros, p) < 46))) {
    const demande = commandePour(null, k => PLAN.stock.includes(k));
    const i = PLAN.stock.indexOf(demande?.commande);
    const index = Math.max(0, i);
    return { texte: 'Prendre un pâton · ' + RECETTES[PLAN.stock[index]].nom, faire() {
      heros.tient = { k: 'pate', r: PLAN.stock.splice(index, 1)[0] }; marque('pate');
    } };
  }
  return null;
}
const marque = e => { if (!S.vus[e]) { S.vus[e] = 1; sauve(); } };
function sert(c, a) {
  c.servi = a?.nom; c.etat = 'mange'; c.t = 0;
  libereCommande(c); marque('servi');
  if (a === heros && (!conversation || conversation.client === c)) parleTable(c, true, MOTS_CUISSON);
  effets.push({ type: 'eclat', x: c.x, y: c.y - 60, t: 0, petit: 1 });
}
function paye(c) {
  if (c.sansSou) { noteClient(c, false); return payeSansSou(c); }
  const rec = RECETTES[c.commande], gout = GOUTS[c.nom].includes(c.commande) ? 2 : 0;
  const n = Math.round(rec.prix + gout + R.pourboireMax * Math.max(0, 1 - c.attente / R.patienceTable) * reputation() + MOD.pourboire + (c.accueilli ? 2 : 0) + (c.touriste ? 4 : 0) + (c.servi === 'lucia' ? 2 : 0) + (equipe.some(e => e.nom === 'josette') ? 1 : 0));
  bilanClient(c, false);
  S.argent += n; son('caisse', .45);
  if (RESTAURANT === 'trattoria') {
    const histoire = histoireMarco();
    histoire.repas++;
    if (histoire.quai?.phase === 'termine' && histoire.quai.couvertsRestants > 0) histoire.quai.couvertsRestants--;
    if (histoire.commandes > 0) {
      histoire.commandes--;
      S.argent += 2;
      effets.push({ type: 'texte', txt: '+2 F · épicerie', x: CAISSE.x + 45, y: CAISSE.y - 175, t: 0 });
    }
    sauve();
  }
  effets.push({ type: 'texte', txt: `+${n} F`, x: CAISSE.x, y: CAISSE.y - 140, t: 0 });
  argentEl.classList.add('bump'); setTimeout(() => argentEl.classList.remove('bump'), 140);
  CAISSE.par = null; c.etat = 'sort'; sortie(c);
  if (!S.vus.encaisse) {
    marque('encaisse');
    btnCarnet.classList.remove('cache');
    setTimeout(() => carte('carnet'), 600);
  }
}

/* ---------------- chantiers : ce qu'on a posé et qu'on paie en restant dessus ---------------- */
function modeleMinimum(m) {
  if (m.type !== 'table' || (m.modele && m.modele !== 'formica')) return m.modele;
  if (RESTAURANT === 'trattoria') return 'lilas2';
  if (a_('renovation')) return 'bistrot';
  return m.modele;
}

function finChantier(ch) {
  S.chantiers = S.chantiers.filter(c => c !== ch);
  S.meubles.push({ type: ch.type, modele: modeleMinimum({ type: ch.type, modele: ch.modele }), x: ch.x, y: ch.y, cout: ch.cout }); rebatir();
  son('construit', .7); effets.push({ type: 'eclat', x: ch.x, y: ch.y - 40, t: 0 });
  const it = itemMeuble(ch); if (it?.rep) carte('deco'); if (it?.id === 'ardoise') carte('ardoise');
  sauve();
}

/* ---------------- cartes pédagogiques (une fois chacune) ---------------- */
const CARTES = {
  intro: { sur: 'Paris, 1964', titre: 'Pizzeria del Spaghetti de la Mamma Mia Calzone', perso: 'marco',
    texte: 'Marco arrive de Naples avec la recette de sa mamma et trois sous. Son boui-boui : une planche, un vieux four, une table. Il fait tout lui-même : pâte, four, service, caisse.' },
  four: { sur: 'Attention', titre: 'Le four', texte: 'Une fois prête, sors vite la pizza : quelques secondes de trop et elle brûle. Si tu enfournes une nouvelle pâte, la pizza prête part sur la planche du passe-plat. Pas besoin de t’arrêter : il suffit de toucher le four, le plan ou la planche en passant.' },
  carnet: { sur: 'Ta maison, tes choix', titre: 'Le carnet du patron', texte: 'Tout ce que tu peux acheter est dans le carnet, en bas à droite : tables, déco, personnel, matériel, pizzas, travaux. Ce que tu poses devient une case dorée : arrête-toi dessus pour payer.' },
  deco: { sur: 'Déco', titre: 'La réputation monte', texte: 'Une salle accueillante attire plus de clients, qui laissent de meilleurs pourboires.' },
  ardoise: { sur: 'Dehors', titre: 'L’ardoise attire les passants', texte: 'Les clients arrivent plus souvent. Tu peux sortir sur le trottoir par la porte.' },
  pizzaiolo: { sur: 'Embauche', titre: 'Choisis ton pizzaiolo', texte: 'Il tient le four : il enfourne tes pâtes et pose les pizzas cuites sur la passe. Enzo est rapide mais tête en l’air ; Rosa est plus lente mais ne laisse rien brûler.' },
  serveuse: { sur: 'Embauche', titre: 'Choisis une serveuse', texte: 'Elle prend les pizzas sur la passe, sert et encaisse quand elle a le temps. Giulia file comme une Vespa mais rêvasse ; Lucia est lente et élégante, ses clients laissent plus ; Paulette fait rire toute la salle, qui patiente mieux.' },
  commis: { sur: 'Embauche', titre: 'Choisis ton commis', texte: 'Il pétrit la pâte toute la journée. Toni est lent mais sérieux ; Momo est rapide mais blague avec tout le monde.' },
  caissier: { sur: 'Embauche', titre: 'Choisis ta caisse', texte: 'Te voilà patron ! Monsieur Albert encaisse vite ; Madame Josette est lente mais arrondit toujours à son avantage (+1 F par client).' },
  recette: { sur: 'Nouvelle pizza', titre: 'La carte s’allonge', texte: 'Chaque client a ses pizzas préférées : plus ta carte lui plaît, plus il revient et laisse de pourboire. Mais chaque recette a son temps de pâte et de four. Tu peux retirer une pizza de la carte quand tu veux.' },
  cloison: { sur: 'Travaux', titre: 'La boutique voisine est à toi', texte: 'Le mur est ouvert. Tu peux meubler la pièce à droite et rénover la salle plus tard dans le carnet.' },
  cuisine2: { sur: 'Travaux', titre: 'La cuisine s’ouvre', texte: 'Les deux plans de travail partagent le stock de pâte. Dans Matériel, tu peux déplacer chaque poste et installer un second four.' },
  brule: { sur: 'Oh non', titre: 'Pizza brûlée', texte: 'Elle est restée trop longtemps dans le four. On en refait une. Un pizzaiolo t’éviterait ça.' },
  fache: { sur: 'Oh là là', titre: 'Un client est parti', texte: 'Il a trop attendu. Tu perds seulement sa commande.' },
};
const carteEl = document.getElementById('carte'); let enPause = false; const fileCartes = [];
function carte(id, choix, force) { if (S.vus['c_' + id] && !force) return; S.vus['c_' + id] = 1; sauve(); fileCartes.push({ id, choix }); if (!carteEl.classList.contains('ouverte')) montreCarte(); }
function dessinePerso(pc, nom) {
  const g = pc.getContext('2d'), m = META.persos[nom]; g.clearRect(0, 0, pc.width, pc.height);
  if (PARISIENS[nom]) {
    const [x, y, w, h] = PARISIENS[nom].debout.face;
    const s = Math.min(pc.width / w, pc.height / h);
    g.drawImage(IMG[PARISIENS[nom].img || 'clients-paris'], x, y, w, h, (pc.width - w * s) / 2, pc.height - h * s, w * s, h * s);
    return;
  }
  if (!m || !IMG[nom]) return;
  const s = Math.min(pc.width / m.w, pc.height / m.h); g.drawImage(IMG[nom], 0, 0, m.w, m.h, (pc.width - m.w * s) / 2, pc.height - m.h * s, m.w * s, m.h * s);
}
function majPause() { enPause = carteEl.classList.contains('ouverte') || carnetOuvert || !!pose; }
function montreCarte() {
  const f = fileCartes.shift(); if (!f) { majPause(); return; }
  const c = CARTES[f.id];
  carteEl.querySelector('.sur').textContent = c.sur; carteEl.querySelector('h2').textContent = c.titre; carteEl.querySelector('p').textContent = c.texte;
  const pc = carteEl.querySelector('canvas'); pc.style.display = c.perso ? 'block' : 'none'; if (c.perso) dessinePerso(pc, c.perso);
  const boutons = carteEl.querySelector('.boutons'); boutons.innerHTML = '';
  for (const o of f.choix || [{ txt: 'C’est parti !' }]) {
    const b = document.createElement('button');
    if (o.perso) { const p = document.createElement('canvas'); p.width = 150; p.height = 180; dessinePerso(p, o.perso); b.appendChild(p); }
    b.appendChild(document.createTextNode(o.txt)); b.onclick = () => { o.act && o.act(); fermeCarte(); }; boutons.appendChild(b);
  }
  boutons.classList.toggle('choix', !!f.choix); carteEl.classList.add('ouverte');
  boutons.querySelector('button')?.focus({ preventScroll: true });
  majPause(); son('carte', .4);
  if (PILOTE) setTimeout(() => boutons.querySelector('button').click(), 50);
}
function fermeCarte() { carteEl.classList.remove('ouverte'); initSon(); montreCarte(); }

/* ---------------- carnet du patron ---------------- */
const carnetEl = document.getElementById('carnet'), btnCarnet = document.getElementById('btn-carnet');
let carnetOuvert = false, ongletCarnet = 'meubles';
btnCarnet.onclick = () => { if (!pose) { initSon(); ouvreCarnet(); } };
function quitteCarnet() {
  fermeCarnet();
  btnCarnet.focus({ preventScroll: true });
}
carnetEl.querySelector('.fermer').onclick = quitteCarnet;
carnetEl.querySelector('.retour-jeu').onclick = quitteCarnet;
carnetEl.addEventListener('click', e => { if (e.target === carnetEl) quitteCarnet(); });
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !carnetOuvert || carteEl.classList.contains('ouverte')) return;
  e.preventDefault();
  quitteCarnet();
});
carnetEl.querySelector('.parties-btn').onclick = () => { sauve(); location.replace(location.pathname); };
function ouvreCarnet() { carnetOuvert = true; majPause(); carnetEl.classList.add('ouvert'); rendCarnet(); son('carte', .3); btnCarnet.classList.remove('appel'); }
function fermeCarnet() { carnetOuvert = false; carnetEl.classList.remove('ouvert'); majPause(); }
function crochetsLibres(id) {
  const dehors = !!CATALOGUE.find(it => it.id === id)?.facade;
  const pris = Object.entries(S.murs).filter(([cle]) => cle !== id).map(([, i]) => i);
  return CROCHETS.flatMap((c, i) => !pris.includes(i) && !!c.facade === dehors && (!c.ext || a_('cloison')) ? [i] : []);
}
function etatAchat(it) {   // [prix, raison du refus ou '']
  const prix = it.prix();
  const deja = it.place === 'sol' || it.place === 'rue' ? nb(it.id) : (a_(it.id) ? 1 : 0);
  if (it.max && deja >= it.max) return [prix, 'Déjà acquis'];
  if (it.travaux && !a_('cloison')) return [prix, 'Après les travaux'];
  if (it.trattoria && RESTAURANT !== 'trattoria') return [prix, 'À la Trattoria des Lilas'];
  if (it.id === 'lino' && !S.pizzaiolo) return [prix, 'Engage d’abord un pizzaiolo'];
  if (it.cuisine && !a_('cuisine2')) return [prix, 'Après l’extension cuisine'];
  if (it.requis && !a_(it.requis)) return [prix, 'Requiert ' + CATALOGUE.find(i => i.id === it.requis).nom];
  if (it.place === 'mur' && !crochetsLibres(it.id).length) return [prix, 'Plus de place au mur'];
  if (it.place !== 'sol' && it.place !== 'rue' && S.argent < prix) return [prix, `Il manque ${Math.ceil(prix - S.argent)} F`];
  return [prix, ''];
}
function vignette(src) {
  const c = document.createElement('canvas'); c.width = 90; c.height = 90; const g = c.getContext('2d');
  if (META.persos[src] || PARISIENS[src]) dessinePerso(c, src);
  else charge(src).then(() => { const i = IMG[src]; if (!i) return; const s = Math.min(86 / i.width, 86 / i.height); g.drawImage(i, (90 - i.width * s) / 2, (90 - i.height * s) / 2, i.width * s, i.height * s); });
  return c;
}
function rendCarnet() {
  const tabs = carnetEl.querySelector('.onglets'), liste = carnetEl.querySelector('.liste');
  const defilement = tabs.scrollLeft;
  const categories = RESTAURANT === 'trattoria' ? [...CATS, ['epicerie', 'Épicerie']] : CATS;
  const groupes = [
    ['Matériel', ['materiel', 'meubles', 'deco']],
    ['Travaux', ['travaux', 'devanture']],
    ['Affaires', ['epicerie', 'equipe', 'carte']],
  ];
  if (!categories.some(([id]) => id === ongletCarnet)) ongletCarnet = 'materiel';
  const section = groupes.find(([, ids]) => ids.includes(ongletCarnet));
  tabs.replaceChildren(...groupes.map(([nom, ids]) => {
    const b = boutonCarnet(nom, () => {
      if (!ids.includes(ongletCarnet)) ongletCarnet = ids.find(id => categories.some(([k]) => k === id));
      rendCarnet();
    });
    if (section[1] === ids) b.classList.add('actif');
    return b;
  }));
  tabs.scrollLeft = defilement;
  liste.innerHTML = '';
  const sousMenu = document.createElement('div');
  sousMenu.className = 'actions-meuble sous-carnet';
  for (const [id, nom] of categories.filter(([id]) => section[1].includes(id))) {
    const b = boutonCarnet(nom, () => { ongletCarnet = id; rendCarnet(); });
    b.setAttribute('aria-pressed', String(id === ongletCarnet));
    sousMenu.append(b);
  }
  liste.append(sousMenu);
  carnetEl.querySelector('.solde').textContent = `${Math.floor(S.argent)} F · ★ ${reputation().toFixed(2).replace('.', ',')}`;
  if (ongletCarnet === 'epicerie') { rendEpicerie(liste); return; }
  if (ongletCarnet === 'carte') {
    for (const [k, rec] of Object.entries(RECETTES)) {
      if (rec.secret && !S.recettes[k]) continue;
      const d = document.createElement('div'); d.className = 'article';
      const ic = document.createElement('canvas'); ic.width = 90; ic.height = 90; pizzaIcone(ic.getContext('2d'), 45, 45, 38, k); d.appendChild(ic);
      const t = document.createElement('div'); t.className = 'txt';
      t.innerHTML = `<b>${rec.nom}</b> — ${rec.prix} F<br><small>${rec.desc}<br>Pâte ${String(rec.pate).replace('.', ',')} s · four ${rec.four} s</small>`; d.appendChild(t);
      const b = document.createElement('button');
      if (!S.recettes[k]) {
        const bloque = rec.travaux && !a_('cloison') ? 'Après les travaux' : rec.rep && reputation() < rec.rep ? `★ ${String(rec.rep).replace('.', ',')} requise` : S.argent < rec.cout ? `${rec.cout} F` : '';
        b.textContent = bloque || `Apprendre · ${rec.cout} F`; b.disabled = !!bloque;
        b.onclick = () => { S.argent -= rec.cout; S.recettes[k] = 1; S.carte[k] = 1; son('niveau', .4); sauve(); rendCarnet(); fermeCarnet(); carte('recette'); };
      } else {
        const actif = !!S.carte[k]; b.textContent = actif ? 'À la carte' : 'Retirée'; b.className = actif ? 'on' : 'off';
        b.onclick = () => { if (actif && carteActive().length <= 1) return; S.carte[k] = actif ? 0 : 1; sauve(); rendCarnet(); };
      }
      d.appendChild(b); liste.appendChild(d);
    }
    const n = secretsTrouves(); if (n < SECRETS.length) { const d = document.createElement('div'); d.className = 'article secret'; d.innerHTML = `<div class="txt"><b>Recettes secrètes de la Mamma · ${n}/${SECRETS.length}</b><br><small>Elles arrivent par lettre de Naples, quand la Mamma y pense.</small></div>`; liste.appendChild(d); }
    return;
  }
  rendGestion(liste);
  for (const it of CATALOGUE.filter(i => i.cat === ongletCarnet && !['four2', 'four4'].includes(i.id) && !(i.id === 'table' && modeleMinimum({type:'table'})) && (!i.trattoria || RESTAURANT === 'trattoria'))) {
    const [prix, refus] = etatAchat(it);
    const deplace = it.place === 'mur' && a_(it.id);
    const d = document.createElement('div'); d.className = 'article';
    const src = (RESTAURANT === 'trattoria' && { four2: 'four-lilas', four4: 'four-lilas', fourAnnexe: 'four-lilas', caisse2: 'caisse-lilas', cuisine2: 'plan-lilas' }[it.id]) || it.img || { pizzaiolo: 'enzo', giulia: 'giulia', toni: 'toni', albert: 'albert' }[it.id];
    if (src) d.appendChild(vignette(src));
    const t = document.createElement('div'); t.className = 'txt'; t.innerHTML = `<b>${it.nom}</b>${deplace ? '' : ' — ' + prix + ' F'}<br><small>${it.desc}</small>`; d.appendChild(t);
    const b = document.createElement('button');
    b.textContent = deplace ? 'Déplacer' : refus || (it.place ? 'Placer' : 'Acheter'); b.disabled = !!refus && !deplace;
    b.onclick = () => achete(it);
    if (deplace) {
      const actions = document.createElement('div'); actions.className = 'actions-meuble';
      actions.appendChild(b); d.classList.add('deco-installee'); d.appendChild(actions);
      if (it.id === 'ardoise-mur') actions.appendChild(boutonCarnet('Poser au sol', () => {
        fermeCarnet();
        commencePose(CATALOGUE.find(i => i.id === 'ardoise'));
        pose.depuisMur = true;
      }, nb('ardoise') >= 2));
      const reprise = Math.floor((it.id === 'ardoise-mur' ? S.coutArdoiseMur ?? prix : prix) / 2);
      actions.appendChild(boutonCarnet('Revendre', () => confirmerVente(it.nom, reprise, () => {
        delete S.murs[it.id]; delete S.achats[it.id];
        if (it.id === 'ardoise-mur') delete S.coutArdoiseMur;
      })));
    } else d.appendChild(b);
    liste.appendChild(d);
  }
}
function boutonCarnet(txt, action, indisponible = false) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = txt; b.onclick = action; b.disabled = indisponible;
  return b;
}
const itemMeuble = m => CATALOGUE.find(it => it.id === (m.type === 'table' && m.modele && m.modele !== 'formica' ? 'table-' + m.modele : m.type));
const enService = m => TABLES.some(t => t.m === m && t.places.some(p => p.client));
function confirmerVente(nom, valeur, applique) {
  const id = 'vente';
  CARTES[id] = { sur: 'Carnet', titre: 'Confirmer la revente', texte: `${nom} · reprise ${valeur} F.` };
  fermeCarnet();
  carte(id, [
    { txt: 'Garder', act: ouvreCarnet },
    { txt: `Revendre · ${valeur} F`, act: () => { applique(); S.argent += valeur; rebatir(); sauve(); ouvreCarnet(); } }
  ], true);
}
function rendGestion(liste) {
  if (ongletCarnet === 'devanture') rendEnseigne(liste);
  if (ongletCarnet === 'travaux') {
    articleGestion(liste, 'Rue des Lilas', quartierDebloque(S) ? 'Quartier ouvert. Longe le trottoir pour rejoindre les commerçants.' : 'Rénove la salle et pose une table de trattoria pour ouvrir le quartier.');
    const heure = articleGestion(liste, 'Rythme des repas', S.sansRythme ? 'Arrivées régulières à toute heure.' : 'Un peu plus animé vers midi et le soir.');
    heure.appendChild(boutonCarnet(S.sansRythme ? 'Activer' : 'Désactiver', () => { S.sansRythme = !S.sansRythme; sauve(); rendCarnet(); }));
  }
  if (ongletCarnet === 'materiel' && a_('cuisine2')) {
    const noms = { plan: 'Plan de pétrissage principal', annexe: 'Second plan de pétrissage', four: 'Four principal', fourAnnexe: 'Second four' };
    for (const k of stationsActives()) {
      const img = RESTAURANT === 'trattoria'
        ? (FOURS[k] ? 'four-lilas' : 'plan-lilas')
        : (FOURS[k] ? (capacite(k) === 4 ? 'n4-four' : capacite(k) === 2 ? 'four' : 'n1-four') : 'n3-plan');
      const actions = articleGestion(liste, noms[k], 'Installé dans la cuisine');
      actions.appendChild(boutonCarnet('Déplacer', () => {
        fermeCarnet();
        commencePose({ place: 'cuisine', station: k, type: 'station', img }, null, emplacementStation(k));
      }));
    }
  }
  if (ongletCarnet === 'materiel') {
    const places = capFour();
    const d = articleGestion(liste, 'Four principal', `${places} pizza${places > 1 ? 's' : ''} par fournée`);
    if (places < 4) {
      const id = places === 1 ? 'four2' : 'four4';
      const it = CATALOGUE.find(item => item.id === id);
      const prix = it.prix();
      d.appendChild(boutonCarnet(`Améliorer · ${places === 1 ? 2 : 4} places · ${prix} F`, () => {
        if (S.argent < prix || capFour() !== places) return;
        S.argent -= prix; S.achats[id] = 1; sauve(); rendCarnet(); son('construit', .6);
      }, S.argent < prix));
    }
  }
  for (const m of S.meubles) {
    const it = itemMeuble(m);
    if (!it || it.cat !== ongletCarnet) continue;
    const occupé = enService(m);
    const derniereTable = m.type === 'table' && !modeleTable(m).rue &&
      !S.meubles.some(autre => autre !== m && autre.type === 'table' && !modeleTable(autre).rue);
    const detail = occupé ? 'Table occupée' : derniereTable ? 'Dernière table de la salle' : 'Installé';
    const d = articleGestion(liste, it.nom, detail);
    d.appendChild(boutonCarnet('Déplacer', () => { fermeCarnet(); commencePose(it, null, m); }, occupé));
    if (m.type === 'ardoise' && !a_('ardoise-mur') && crochetsLibres('ardoise-mur').length) {
      d.appendChild(boutonCarnet('Accrocher', () => {
        fermeCarnet(); commencePose(CATALOGUE.find(i => i.id === 'ardoise-mur'), null, m);
      }));
    }
    const suite = m.type === 'table' && !modeleTable(m).rue ? (['bistrot', 'lilas2'].includes(m.modele) ? 'trattoria' : !m.modele || m.modele === 'formica' ? 'bistrot' : null) : null;
    if (suite) {
      const cible = CATALOGUE.find(i => i.id === 'table-' + suite);
      d.appendChild(boutonCarnet(`Améliorer · ${cible.prix()} F`, () => {
        fermeCarnet(); commencePose(cible, null, m);
      }, occupé || !!etatAchat(cible)[1] || S.argent < cible.prix()));
    }
    const valeur = Math.floor((m.cout ?? (m.type === 'table' && m.x === 380 && m.y === 1060 ? 0 : m.type === 'table' ? 15 : it.prix())) / 2);
    d.appendChild(boutonCarnet('Revendre', () => confirmerVente(it.nom, valeur, () => {
      S.meubles.splice(S.meubles.indexOf(m), 1);
    }), occupé || derniereTable));
  }
}
function articleGestion(liste, nom, detail) {
  const d = document.createElement('div'); d.className = 'article gestion';
  const t = document.createElement('div'); t.className = 'txt';
  const titre = document.createElement('b'); titre.textContent = nom; t.append(titre, document.createElement('br'));
  const desc = document.createElement('small'); desc.textContent = detail; t.append(desc);
  const actions = document.createElement('div'); actions.className = 'actions-meuble';
  d.append(t, actions); liste.appendChild(d);
  return actions;
}
function rendEnseigne(liste) {
  const form = document.createElement('form'); form.className = 'article enseigne';
  const label = document.createElement('label'); label.textContent = 'Nom de la pizzeria';
  const nom = document.createElement('input'); nom.type = 'text'; nom.maxLength = 36; nom.required = true;
  nom.value = S.enseigne?.nom || nomRestaurant(); label.appendChild(nom);
  const style = document.createElement('select'); style.setAttribute('aria-label', 'Style du panneau');
  for (const [id, e] of Object.entries(ENSEIGNES)) style.add(new Option(e.nom, id));
  style.value = S.enseigne?.style || 'email';
  const b = document.createElement('button'); b.textContent = 'Poser l’enseigne';
  form.append(label, style, b); liste.appendChild(form);
  form.onsubmit = e => {
    e.preventDefault();
    if (!nom.value.trim()) return;
    S.enseigne = { nom: nom.value.trim(), style: style.value };
    sauve(); fermeCarnet(); apercuDevanture();
  };
}
function achete(it, ou) {
  const [prix, refus] = etatAchat(it);
  if (it.place === 'mur' && (a_(it.id) || !refus)) { fermeCarnet(); commencePose(it, ou); return; }
  if (refus) return;
  if (it.id === 'fourAnnexe') {
    fermeCarnet();
    commencePose({ ...it, place: 'cuisine', station: 'fourAnnexe', type: 'station', img: RESTAURANT === 'trattoria' ? 'four-lilas' : it.img, installation: true }, null, emplacementStation('fourAnnexe'));
    return;
  }
  if (it.place) { fermeCarnet(); commencePose(it, ou); return; }
  if (POSTE_EMB[it.id]) {
    const m = POSTE_EMB[it.id], candidats = candidatsDisponibles(it.id);
    if (!candidats.length) return;
    fermeCarnet(); son('niveau', .5);
    carte(m, candidats.map(n => ({ txt: `${NOM_AFF[n]} · ${prix} F`, perso: n, act: () => {
      S.argent -= prix; S.achats[it.id] = 1;
      S.equipe = S.equipe || {}; S.equipe[it.id] = n;
      engage(it.id, n); sauve();
    } })), true);
    return;
  }
  if (it.id === 'pizzaiolo') {
    fermeCarnet(); son('niveau', .5);
    carte('pizzaiolo', ['enzo', 'rosa'].map(n => ({ txt: `${NOM_AFF[n]} · ${prix} F`, perso: n, act: () => {
      S.argent -= prix; S.achats.pizzaiolo = 1; S.pizzaiolo = n;
      embauche(n); sauve();
    } })), true);
    return;
  }
  S.argent -= prix; S.achats[it.id] = 1;
  if (it.cat === 'materiel') son('construit', .6);
  if (it.id === 'lino') embauche('lino', POSTES.fourAnnexe[0].x, POSTES.fourAnnexe[0].y);
  if (it.id === 'cuisine2') { rebatir(); son('construit', .7); fermeCarnet(); carte('cuisine2'); }
  if (it.id === 'renovation') rebatir();
  if (it.id === 'renovation' || it.id === 'terrasse') son('construit', .7);
  if (it.id === 'cloison') { charge('fond-n1b'); rebatir(); son('construit', .7); fermeCarnet(); carte('cloison'); }
  sauve(); if (carnetOuvert) rendCarnet();
}

/* ---------------- pose libre des meubles ---------------- */
let pose = null;
const poseEl = document.getElementById('pose');
function choisitCrochet(index) {
  const count = pose.crochets.length;
  pose.index = (index + count) % count;
  const { x, y } = CROCHETS[pose.crochets[pose.index]];
  Object.assign(pose, { x, y });
  poseEl.querySelector('.pose-texte').textContent = `Place ${pose.index + 1} / ${count}`;
}
function apercuDevanture() {
  pose = { enseigne: true, x: 470, y: 1700 };
  poseEl.classList.add('ouverte', 'apercu'); poseEl.classList.remove('mur');
  poseEl.querySelector('.pose-texte').textContent = 'Ton enseigne';
  poseEl.querySelector('.annule').textContent = 'Retour au jeu';
  majPause();
}
function fermePose() {
  pose = null; poseEl.classList.remove('ouverte', 'apercu'); majPause();
  poseEl.querySelector('.annule').textContent = 'Annuler';
}
function commencePose(it, ou, meuble = null) {
  const modele = it.modele || (it.type === 'table' || it.id === 'table' ? 'formica' : undefined);
  const type = it.type || it.id;
  pose = { it, meuble, type, modele, station: it.station, x: ou?.x ?? meuble?.x ?? heros.x, y: ou?.y ?? meuble?.y ?? Math.min(heros.y + 160, 1490) };
  const mur = it.place === 'mur';
  poseEl.classList.toggle('mur', mur);
  if (mur) {
    pose.crochets = crochetsLibres(it.id);
    choisitCrochet(Math.max(0, pose.crochets.indexOf(S.murs[it.id])));
    if (PILOTE) { valideePose(); return; }
  } else {
    const agranditTable = meuble?.type === 'table' && (meuble.modele || 'formica') !== modele;
    const placeProposee = agranditTable && suggerePlaceTable();
    poseEl.querySelector('.pose-texte').textContent = placeProposee ? 'Place proposée pour la nouvelle table' : 'Fais glisser pour placer';
  }
  if (it.place === 'rue' && !ou && !meuble) {
    pose.x = heros.y > RUE.y0 ? heros.x : modele === 'terrasse' ? 735 : 630;
    pose.y = Math.max(modele === 'terrasse' ? 1965 : 1885, Math.min(heros.y, 2125));
  }
  poseEl.classList.add('ouverte'); majPause();
  if (ou) { if (poseValide()) valideePose(); if (pose) fermePose(); }
}
function postesAccessibles(depart) {
  const atteint = p => libre(p.x, p.y, 8) && !!trajet(depart, p, true);
  const indispensables = RESTAURANT === 'trattoria'
    ? ['passe', ...stationsActives()]
    : ['passe', 'plan', ...(a_('cuisine2') ? ['annexe'] : [])];
  if (!atteint(VERS_RUE) || !indispensables.every(k => POSTES[k].some(atteint))) return false;
  return RESTAURANT !== 'trattoria' || [REMISE_COMMIS, RETRAIT_CUISINE, { x: RIDEAU_PATE.x, y: RIDEAU_PATE.y + 14 }].every(atteint);
}
function placementAccessible(candidat, meuble) {
  const meubles = [...S.meubles.filter(m => m !== meuble), ...S.chantiers, candidat];
  const avantObstacles = OBST, avantGrille = GRILLE;
  OBST = obstacles(meubles); grille();
  try {
    const depart = POSTES.caisse[0];
    const accessibles = postesAccessibles(depart);
    return accessibles && meubles.filter(m => m.type === 'table').every(m =>
      approchesTable(m).some(p => trajet(depart, p, true)));
  } finally { OBST = avantObstacles; GRILLE = avantGrille; }
}
function poseValide() {
  if (!pose || pose.enseigne) return false;
  const { it, x, y, meuble } = pose;
  if (it.place === 'mur') return crochetsLibres(it.id).includes(pose.crochets[pose.index]) && (a_(it.id) || meuble?.type === 'ardoise' || S.argent >= it.prix());
  if (it.station) {
    const e = empreinte(pose);
    return (RESTAURANT === 'trattoria' ? stationLilasAuSol(pose) : e.x0 >= 108 && e.x1 <= W - 108 && y >= 397 && y <= 583) &&
      (!it.installation || !a_('fourAnnexe') && S.argent >= it.prix()) &&
      !chevauche(e, { x0: 104, x1: 286, y0: 472, y1: 529 }, 8) &&
      !stationsActives().some(k => k !== it.station && chevauche(e, empreinte(emplacementStation(k)), 14)) &&
      ![...S.meubles, ...S.chantiers].some(m => chevauche(e, empreinte(m), 12));
  }
  if (meuble && (enService(meuble) || (!S.meubles.includes(meuble)))) return false;
  if (meuble && (meuble.modele || 'formica') !== (pose.modele || 'formica') && S.argent < it.prix()) return false;
  const e = empreinte(pose);
  const coins = [[e.x0, e.y0], [e.x1, e.y0], [e.x0, e.y1], [e.x1, e.y1]];
  if (it.place === 'rue') {
    if (e.y1 > 2108 || !coins.every(([px, py]) => px >= TROTTOIR.x0 && px <= largeurSalle() - 25 && py >= TROTTOIR.y0 && py <= TROTTOIR.y1) || chevauche(e, CORRIDOR_RUE, 8)) return false;
  } else {
    if (!coins.every(([px, py]) => dansSalle(px, py)) || chevauche(e, CORRIDOR_RUE, 8)) return false;
    const lilas = RESTAURANT === 'trattoria';
    const contactCaisse = { x0: CAISSE.x - 80, x1: CAISSE.x + 80, y0: CAISSE.y - 94, y1: CAISSE.y + 14 };
    if (chevauche(e, VOIE_FILE, 5) || chevauche(e, contactCaisse, 8)
      || (lilas ? chevauche(e, CUISINE_LILAS, 10) || [REMISE_COMMIS, RETRAIT_CUISINE].some(p => dans(e, p.x, p.y)) || RETOUR_LILAS.obstacles.some(o => chevauche(e, o, 22)) : chevauche(e, { x0: 115, x1: 407, y0: 621, y1: 676 }, 8))
      || (a_('cuisine2') && (e.y0 < 630 || stationsActives().some(k => chevauche(e, empreinte(emplacementStation(k)), 14))))) return false;
  }
  if (RESTAURANT === 'trattoria' && S.epicerie?.ouverte &&
    [...MOBILIER_EPICERIE, ACCES_EPICERIE].some(o => chevauche(e, o, 12))) return false;
  return ![...S.meubles, ...S.chantiers].some(m => m !== meuble && chevauche(e, empreinte(m), 12));
}
function suggerePlaceTable() {
  const { x, y, meuble } = pose;
  const accessible = () => poseValide() && placementAccessible(pose, meuble);
  if (accessible()) return false;
  for (let rayon = 20; rayon <= 160; rayon += 20) {
    for (let i = 0; i < 8; i++) {
      const angle = Math.PI / 2 + i * Math.PI / 4;
      pose.x = Math.round(x + rayon * Math.cos(angle));
      pose.y = Math.round(y + rayon * Math.sin(angle));
      if (accessible()) return true;
    }
  }
  Object.assign(pose, { x, y });
  return false;
}
function valideePose() {
  if (!poseValide()) return;
  const { it, x, y, meuble, modele, type } = pose;
  const mur = it.place === 'mur', nouveau = !a_(it.id);
  if (it.station) {
    const k = it.station, avant = emplacementStation(k);
    if (it.installation) S.achats[k] = 1;
    regleStation(k, { x: Math.round(x), y: Math.round(y) });
    const avantObstacles = OBST, avantGrille = GRILLE;
    OBST = obstacles(); grille();
    const depart = POSTES.caisse[0];
    const accessible = postesAccessibles(depart);
    OBST = avantObstacles; GRILLE = avantGrille;
    if (!accessible) {
      if (it.installation) delete S.achats[k];
      regleStation(k, avant);
      poseEl.querySelector('.pose-texte').textContent = 'Dégage l’accès aux postes';
      return;
    }
    if (it.installation) S.argent -= it.prix();
    S.cuisinePlan = { ...S.cuisinePlan, [k]: { x: ATELIER[k].x, y: ATELIER[k].y } };
    rebatir(); fermePose(); sauve(); son('construit', .6);
    return;
  }
  if (mur) {
    if (nouveau) {
      S.achats[it.id] = 1;
      if (meuble?.type === 'ardoise') {
        S.coutArdoiseMur = meuble.cout ?? it.prix();
        S.meubles.splice(S.meubles.indexOf(meuble), 1); rebatir();
      } else {
        S.argent -= it.prix();
        if (it.id === 'ardoise-mur') S.coutArdoiseMur = it.prix();
      }
    }
    S.murs[it.id] = pose.crochets[pose.index];
    son('construit', .6);
  } else {
    const candidat = { type, modele, x: Math.round(x), y: Math.round(y) };
    if (!placementAccessible(candidat, meuble)) {
      poseEl.querySelector('.pose-texte').textContent = 'Dégage un passage';
      return;
    }
    if (meuble) {
      const prix = (meuble.modele || 'formica') !== (modele || 'formica') ? it.prix() : 0;
      const cout = meuble.cout ?? (meuble.type === 'table' && meuble.x === 380 && meuble.y === 1060 ? 0 : meuble.type === 'table' ? 15 : it.prix());
      S.argent -= prix;
      Object.assign(meuble, candidat, { cout: cout + prix });
      rebatir(); son('construit', .6);
    } else if (pose.depuisMur) {
      S.meubles.push({ ...candidat, cout: S.coutArdoiseMur ?? it.prix() });
      delete S.murs['ardoise-mur']; delete S.achats['ardoise-mur']; delete S.coutArdoiseMur;
      rebatir(); son('construit', .6);
    } else S.chantiers.push({ ...candidat, cout: it.prix(), paye: 0 });
  }
  fermePose(); sauve();
  if (mur && nouveau) carte(it.id === 'ardoise-mur' ? 'ardoise' : 'deco');
}
poseEl.querySelector('.ok').onclick = valideePose;
poseEl.querySelector('.precedent').onclick = () => choisitCrochet(pose.index - 1);
poseEl.querySelector('.suivant').onclick = () => choisitCrochet(pose.index + 1);
poseEl.querySelector('.annule').onclick = fermePose;

/* ---------------- guidage : seulement le premier service ---------------- */
const objEl = document.getElementById('objectif'), indEl = document.getElementById('indice'), repEl = document.getElementById('rep');
let cibleFleche = null;
function objectif() {
  let txt = '', cible = null;
  const attend = clients.find(c => c.etat === 'attend');
  const pp = POSTES.plan[0], pf = POSTES.four[0];
  if (!S.vus.petri) { txt = 'Pétris la pâte : arrête-toi devant le plan de travail'; cible = { x: pp.x, y: pp.y - 40 }; }
  else if (!S.vus.enfourne) { txt = heros.tient ? 'Mets la pizza au four : arrête-toi devant' : 'Prends la pâte sur le plan'; cible = heros.tient ? { x: pf.x, y: pf.y - 40 } : { x: pp.x, y: pp.y - 40 }; }
  else if (!S.vus.sortie) { txt = 'Sors la pizza du four dès qu’elle est prête'; cible = { x: pf.x, y: pf.y - 40 }; }
  else if (!S.vus.servi) { txt = 'Porte la pizza à la table du client'; cible = attend ? { x: attend.place.table.x, y: attend.place.table.y - 90 } : null; }
  else if (!S.vus.encaisse) { txt = FILE[0] ? 'Encaisse : passe derrière la caisse' : 'Le client finit sa pizza…'; cible = FILE[0] ? { x: POSTES.caisse[0].x, y: POSTES.caisse[0].y } : null; }
  if (objEl.textContent !== txt) objEl.textContent = txt;
  cibleFleche = cible;
  const minute = Math.floor(heureService), h = String(Math.floor(minute / 60)).padStart(2, '0');
  const horloge = h + ':' + String(minute % 60).padStart(2, '0');
  const afficheHeure = document.getElementById('horloge');
  if (afficheHeure.textContent !== horloge) afficheHeure.textContent = horloge;
  afficheHeure.classList.toggle('service', !S.sansRythme && enServiceRepas());
  const r = reputation().toFixed(2).replace('.', ',').replace(/0$/, ''); if (repEl.textContent !== r) repEl.textContent = r;
}

/* ---------------- employés ---------------- */
function va(a, but, dt) {
  if (!libre(but.x, but.y)) {
    const c = caseLibre(but);
    if (!c) return false;
    but = { x: (c[0] + .5) * G, y: (c[1] + .5) * G };
  }
  const k = Math.round(but.x) + ',' + Math.round(but.y);
  if (a.cibleK !== k) {
    a.cibleK = k;
    a.chemin = trajet(a, but, true);
  }
  if (!a.chemin) { a.bouge = false; return false; }
  return suit(a, role(a).v, dt);
}
function ia(a, dt) {
  const r = role(a); a.t += dt;
  if (a.pause > 0) { a.pause -= dt; a.bouge = false; a.distrait = true; return; } a.distrait = false;
  if (a.travail === 'enfourne') { a.bouge = false; return; }
  if (RESTAURANT === 'trattoria' && metier(a) === 'commis') {
    const seuil = { x: RIDEAU_PATE.x, y: RIDEAU_PATE.y + 14 };
    a.poste = null;
    if (a.tient?.k === 'pate') {
      const depot = libre(REMISE_COMMIS.x, REMISE_COMMIS.y, 8) ? REMISE_COMMIS : RETRAIT_CUISINE;
      if (va(a, depot, dt) && PLAN.stock.length < capPlan()) {
        PLAN.stock.push(a.tient.r);
        a.tient = null;
      }
    } else if (va(a, seuil, dt) && PLAN.stock.length < capPlan()) {
      // Le pétrissage des commis se déroule en coulisse. Le plan de Marco reste dans la cuisine.
      const recette = a.recetteCoulisse ||= prochaineRecette();
      if (!recette) return;
      a.petrissageCoulisse = (a.petrissageCoulisse || 0) + dt / (RECETTES[recette].pate * r.petrir);
      if (a.petrissageCoulisse >= 1) {
        a.tient = { k: 'pate', r: recette };
        a.petrissageCoulisse = 0;
        a.recetteCoulisse = null;
      }
    }
    return;
  }
  let but = null, poste = null;
  if (r.prendPate) {
    const k = a.nom === 'lino' ? 'fourAnnexe' : 'four';
    const four = FOURS[k], pret = four.dedans.some(q => q.t >= RECETTES[q.r].four);
    if (!a.tient && !pret && four.dedans.length < capacite(k) && PLAN.stock.length) {
      if (RESTAURANT === 'trattoria') {
        a.retraitPate ||= libre(RETRAIT_CUISINE.x, RETRAIT_CUISINE.y, 8) && trajet(a, RETRAIT_CUISINE, true)
          ? RETRAIT_CUISINE : REMISE_COMMIS;
        if (va(a, a.retraitPate, dt) && PLAN.stock.length) {
          a.tient = { k: 'pate', r: PLAN.stock.shift() };
          a.retraitPate = null;
        }
        a.poste = null;
        return;
      }
      poste = a.nom === 'lino' ? 'annexe' : 'plan';
    } else poste = k;
  } else if (metier(a) === 'commis' || (a.role && a.role.aide)) poste = a.preparation || 'plan';
  else if (metier(a) === 'caissier') poste = 'caisse';
  else if (metier(a) === 'serveuse') {
    const caissier = equipe.some(e => metier(e) === 'caissier');
    if (a.tient?.k === 'pizza') {
      const c = a.client || commandePour(a, k => k === a.tient.r);
      if (c) {
        reserveCommande(c, a);
        const t = c.place.table;
        if (!a.butService) {
          a.butService = cheminTable(a, c.place.table)?.at(-1) || { x: t.x, y: t.y + 34 };
        }
        but = a.butService;
      } else {
        // La commande est partie. On libère les mains immédiatement pour le prochain service.
        if (clients.some(c => c.etat === 'entre' && c.commande === a.tient.r) && FOUR.passe.length < R.passe) FOUR.passe.push({ r: a.tient.r, t: 0 });
        a.tient = null;
      }
    }
    if (!but) {
      if (commandePour(a, k => FOUR.passe.some(p => p.r === k))) poste = 'passe';
      else poste = foursActifs().find(k => !(k === 'four' ? S.pizzaiolo : a_('lino')) && commandePour(a, rec => FOURS[k].dedans.some(q => q.r === rec && q.t >= RECETTES[rec].four)));
      if (!poste && !caissier && FILE[0]?.etat === 'file' && (!CAISSE.par || CAISSE.par === a) && heros.poste !== 'caisse') poste = 'caisse';
      else if (!poste) but = { x: 458 + (a_('cloison') ? 73 * CANDIDATS.serveuse.indexOf(a.nom) : 0), y: 770 + (a_('cloison') ? 0 : 42 * CANDIDATS.serveuse.indexOf(a.nom)) };
    }
  }
  if (poste) but = posteLibre(poste, a);
  const arrive = va(a, but, dt);
  a.poste = arrive && poste ? poste : null; if (a.poste) a.dir = POSTES[poste][0].dir;
  if (!arrive && a.bouge && r.distrait && Math.random() < r.distrait * dt * .25) {
    a.pause = 1.6;
    if (a.nom === 'lino') effets.push({ type: 'texte', txt: ['Une pâte en forme de lune !', 'Où ai-je posé ma toque ?', 'Trois pincées de fantaisie !'][Math.floor(Math.random() * 3)], x: a.x, y: a.y - 160, t: 0 });
  }
}

/* ---------------- joueur automatique (vérification) ---------------- */
let pil = { chemin: [], k: '' }, pilIdx = 0;
const PLAN_PIL = [['table', { x: 410, y: 1380 }], ['affiche'], ['pizzaiolo'], ['marinara'], ['four2'], ['ardoise', { x: 720, y: 1900 }], ['giulia'], ['photo'], ['toni'],
  ['cloison'], ['table', { x: 760, y: 1080 }], ['plante', { x: 940, y: 1490 }], ['albert'], ['table', { x: 700, y: 1330 }], ['napoletana'], ['serveuse2'], ['caisse2'], ['cuisine2'], ['commis2'], ['serveuse3'], ['four4']];
function pilAchat() {
  if (pilIdx >= PLAN_PIL.length || S.chantiers.length || pose || carteEl.classList.contains('ouverte')) return;
  const [id, ou] = PLAN_PIL[pilIdx];
  if (RECETTES[id]) { if (S.argent >= RECETTES[id].cout) { S.argent -= RECETTES[id].cout; S.recettes[id] = 1; S.carte[id] = 1; pilIdx++; } return; }
  const it = CATALOGUE.find(i => i.id === id); const [, refus] = etatAchat(it);
  if (refus && refus.startsWith('Il manque')) return; if (refus) { pilIdx++; return; }
  achete(it, ou); pilIdx++;
}
function pilote() {
  pilAchat();
  const attend = clients.filter(c => c.etat === 'attend');
  const pret = FOUR.dedans.some(q => q.t >= RECETTES[q.r].four);
  const caissier = equipe.some(e => metier(e) === 'caissier');
  const ch = S.chantiers[0];
  let but;
  if (FILE[0] && FILE[0].etat === 'file' && !caissier) but = POSTES.caisse[0];
  else if (heros.tient && heros.tient.k === 'pizza') { const c = attend.find(c => c.commande === heros.tient.r); but = c ? { x: c.place.table.x, y: c.place.table.y + 60 } : { x: 470, y: 780 }; }
  else if (heros.tient) but = posteLibre('four', heros);
  else if (FOUR.passe.some(p => attend.some(c => c.commande === p.r && !c.reserve))) but = posteLibre('passe', heros);
  else if (pret && !S.pizzaiolo) but = posteLibre('four', heros);
  else if (ch && S.argent > 0) but = { x: ch.x, y: ch.y + 10 };
  else if ((manque() || PLAN.prog > 0) && (!S.pizzaiolo || PLAN.stock.length < 2)) but = posteLibre('plan', heros);
  else but = { x: 470, y: 780 };
  const key = Math.round(but.x) + ',' + Math.round(but.y);
  pil.bloque = heros.bouge || !pil.chemin.length ? 0 : (pil.bloque || 0) + 1;
  if (pil.k !== key || pil.bloque > 30) { pil.k = key; pil.chemin = trajet(heros, but); pil.bloque = 0; }
  IN.x = IN.y = 0;
  while (pil.chemin.length) { const p = pil.chemin[0], dx = p.x - heros.x, dy = p.y - heros.y, d = Math.hypot(dx, dy); if (d < 8) { pil.chemin.shift(); continue; } IN.x = dx / d; IN.y = dy / d; break; }
}

/* ---------------- boucle de jeu ---------------- */
let somme = -1; const sommeEl = document.getElementById('somme'), argentEl = document.getElementById('argent');
let porteOuverte = 0, maintienPorte = 0, tAmb = 0;
function majPorte(dt) {
  const passage = [...clients, heros, ...equipe, chat, musicien]
    .some(c => c && Math.abs(c.x - PORTE.x) < 70 && c.y >= 1460 && c.y <= 1900);
  if (passage && porteOuverte === 0) { son('porte', .22); setTimeout(() => son('clochette', .28), 150); }
  maintienPorte = passage ? .35 : Math.max(0, maintienPorte - dt);
  porteOuverte = Math.max(0, Math.min(1, porteOuverte + (maintienPorte > 0 ? dt / .26 : -dt / .38)));
}
function glisseVersPoste(z, dt) {
  if (!PREPARATION[z] && !FOURS[z]) return;
  const sp = POSTES[z].filter(q => !occupe(q, heros)).sort((a, b) => dist(heros, a) - dist(heros, b))[0]; if (!sp) return;
  if (RESTAURANT === 'trattoria' && PREPARATION[z] && heros.y <= PREPARATION[z].y + 4) {
    const station = PREPARATION[z];
    heros.dir = dirDe(station.x - heros.x, station.y - 33 - heros.y);
    return;
  }
  const d = dist(heros, sp); if (d > 1 && d < 90) { const k = Math.min(1, 420 * dt / d); bouge(heros, (sp.x - heros.x) * k, (sp.y - heros.y) * k); }
}
function contournePlanCuisine(v) {
  // Un appui vertical prolongé longe le plan bloquant du côté praticable.
  if (RESTAURANT !== 'trattoria' || IN.y > -.65 || Math.abs(IN.x) > .28) return;
  for (const k of Object.keys(PREPARATION).filter(zoneActive)) {
    const plan = empreinte(emplacementStation(k));
    if (heros.x < plan.x0 || heros.x > plan.x1 || heros.y <= plan.y1 || heros.y > plan.y1 + 16) continue;
    const cotes = [plan.x0 - 10, plan.x1 + 10].sort((a, b) => Math.abs(a - heros.x) - Math.abs(b - heros.x));
    for (const x of cotes) {
      // Vérifier le dégagement latéral avant d’y engager Marco.
      const distance = Math.abs(x - heros.x);
      const points = Math.max(1, Math.ceil(distance / 6));
      const traverse = Array.from({ length: points }, (_, i) => heros.x + (x - heros.x) * (i + 1) / points);
      if (!libre(x, plan.y1 - 20) || !traverse.every(px => libre(px, heros.y))) continue;
      bouge(heros, Math.sign(x - heros.x) * Math.min(v, distance), 0);
      return;
    }
  }
}
function maj(dt) {
  lireEntree();
  if (PILOTE) pilote();
  // Marco : déplacement ; quand on lâche le joystick près d'un poste, il s'y cale
  heros.bouge = false;
  heros.bute = false;
  if (IN.x || IN.y) {
    const v = R.vHeros * dt, y0 = heros.y, x0 = heros.x; bougeMarco(IN.x * v, IN.y * v);
    for (const pa of PASSAGES) {   // couloir : on glisse vers le milieu de l'ouverture
      if (RESTAURANT === 'trattoria' && pa.x !== PORTE.x) continue;
      if (pa.x === PORTE.x && Math.abs(heros.x - pa.x) > 48) continue;
      const ecart = pa.x - heros.x, proche = Math.abs(ecart) < pa.demi + 90 && heros.y > pa.y0 - 50 && heros.y < pa.y1 + 50;
      const versPassage = (IN.y > 0 && heros.y < pa.y1) || (IN.y < 0 && heros.y > pa.y0 + 30);
      if (proche && versPassage && Math.abs(IN.y) > .35 && Math.abs(ecart) > 2) {
        const bloque = Math.abs(heros.y - y0) < v * Math.abs(IN.y) * .5;
        const nx = heros.x + Math.sign(ecart) * Math.min(Math.abs(ecart), v * (bloque ? 1 : .45));
        if (libre(nx, heros.y)) heros.x = nx;
        if (bloque && libre(heros.x, heros.y + IN.y * v)) heros.y += IN.y * v;
      }
    }
    heros.bute = Math.hypot(heros.x - x0, heros.y - y0) < v * Math.hypot(IN.x, IN.y) * .4;   // il pousse contre un meuble
    if (heros.bute) contournePlanCuisine(v * .85);
    const dx = heros.x - x0, dy = heros.y - y0;
    heros.dir = dx || dy ? dirDe(dx, dy) : dirDe(IN.x, IN.y);
    heros.bouge = RESTAURANT === 'trattoria' ? !!(dx || dy) : true;
    if (heros.bouge) heros.pas += dt;
    heros.poste = zoneDe(heros);
    if (RESTAURANT !== 'trattoria' && heros.bute && heros.poste) {
      heros.dir = ZONES[heros.poste].dir; glisseVersPoste(heros.poste, dt);
    }
    if (!S.vus.bouge) { S.vus.bouge = 1; indEl.style.opacity = 0; }
  } else {
    // arrêté dans une zone : il se tourne vers son meuble et se cale là où les mains tombent juste
    const z = zoneDe(heros); heros.poste = z;
    if (z) { heros.dir = ZONES[z].dir; glisseVersPoste(z, dt); }
  }
  quiPetrit = 0;
  travaille(heros, dt);
  if (RESTAURANT !== 'trattoria') servir(heros);
  else if (PILOTE) actionCuisine()?.faire();
  for (const a of equipe) { ia(a, dt); travaille(a, dt); servir(a); }
  majAccueil(dt);
  boucleSon('petrir', quiPetrit ? .4 : 0);
  for (const k of foursActifs()) for (const q of FOURS[k].dedans) { const av = q.t; q.t += dt; const f = RECETTES[q.r].four; if (av < f && q.t >= f) son('ding', .35); }
  for (const p of FOUR.passe) p.t += dt;
  const froides = FOUR.passe.filter(p => p.t > 45);
  if (froides.length) { FOUR.passe = FOUR.passe.filter(p => p.t <= 45); effets.push({ type: 'texte', txt: 'Froide, jetée', x: COMPTOIR_PASSE.x, y: COMPTOIR_PASSE.y - 40, t: 0, rouge: 1 }); }
  for (const k of foursActifs()) {
    const four = FOURS[k], pizzas = four.dedans.filter(q => q.t < RECETTES[q.r].four + R.brule);
    if (pizzas.length === four.dedans.length) continue;
    four.dedans = pizzas; son('brule', .5);
    effets.push({ type: 'fumee', x: four.x, y: four.y - 150, t: 0 }); carte('brule');
  }
  if (S.vus.encaisse) heureService = (heureService + dt * 4.5) % 1440;
  S.heureService = heureService;
  pauseGroupe -= dt; pauseMagicien -= dt;
  if (P.has('magicien') && !S.vus.magicienEssai && !clients.some(c => c.nom === 'magicien')) pauseMagicien = 0;
  prochaineArrivee -= dt;
  if (prochaineArrivee <= 0) {
    nouveauClient();
    const ard = nb('ardoise') - S.chantiers.filter(m => m.type === 'ardoise').length + (a_('ardoise-mur') ? 1 : 0);
    prochaineArrivee = R.arrivee / (reputation() * rythmeRepas() * MOD.arrivee * (1 + .1 * (carteActive().length - 1)) * (1 + .2 * ard * MOD.ardoise)) * (.75 + Math.random() * .5);
  }
  for (const c of clients) {
    c.t += dt;
    if (c.etat === 'entre') {
      if (suit(c, R.vClient, dt)) {
        c.etat = 'attend'; c.t = 0;
        if ((S.clientsAccueillis || 0) < SALUTATIONS_PREMIERS_CLIENTS) {
          S.clientsAccueillis = (S.clientsAccueillis || 0) + 1;
          sauve();
        }
      }
    }
    else if (c.etat === 'attend') { c.attente += dt * (c.accueilli ? .8 : 1) / (MOD.patience * (equipe.some(e => e.nom === 'paulette') ? 1.2 : 1)); if (c.attente > R.patienceTable) { c.etat = 'fache'; sortie(c); carte('fache'); bilanClient(c, true); } }
    else if (c.etat === 'mange') {
      if (c.nom === 'magicien' && c.t >= 1.8 && !c.tourMagie) {
        c.tourMagie = Math.random() < .5 ? 'lapin' : 'disparue';
        const { table, siege } = c.place, [dx, dy] = siege.plat;
        effets.push({ type: 'eclat', x: table.x + dx, y: table.y + dy - 7, t: 0 });
        if (P.has('magicien')) S.vus.magicienEssai = 1;
      }
      if (c.t > R.repas + (c.tourMagie ? 2.4 : 0)) versCaisse(c);
    }
    else if (c.etat === 'vers_caisse') { if (suit(c, R.vClient, dt)) { c.etat = 'file'; c.tf = c.tf || 0; c.dir = 4; } }
    else if (c.etat === 'file') { c.tf += dt; if (c.tf > R.patienceFile * (FILE[0] === c ? 1.6 : 1)) { c.etat = 'fache'; sortie(c); carte('fache'); bilanClient(c, true); } }
    else if (c.etat === 'sort' || c.etat === 'fache') { if (suit(c, R.vClient * 1.1, dt)) c.fini = true; }
  }
  clients = clients.filter(c => !c.fini);
  if (S.meubles.some(m => modeleMinimum(m) !== m.modele && !enService(m))) rebatir();
  majEpicerie(dt);
  majEvt(dt);
  for (const a of equipe) if (a.fin !== undefined && (a.fin -= dt) <= 0) { equipe = equipe.filter(b => b !== a); const c = { nom: a.nom, x: a.x, y: a.y, dir: 4, pas: 0, etat: 'sort', t: 0, attente: 0 }; sortie(c); clients.push(c); }
  majPorte(dt);
  // chantiers : on paie en restant immobile dessus
  for (const ch of [...S.chantiers]) {
    if (heros.bouge || Math.hypot(heros.x - ch.x, (heros.y - ch.y) * 1.4) > 80 || S.argent <= 0) { ch.tic = 0; continue; }
    const n = Math.min(S.argent, ch.cout - ch.paye, Math.max(ch.cout / 1.5, 12) * dt); S.argent -= n; ch.paye += n;
    ch.tic = (ch.tic || 0) + dt; if (ch.tic > .12) { ch.tic = 0; son('bourse', .2); }
    if (ch.paye >= ch.cout - 1e-6) finChantier(ch);
  }
  tAmb -= dt; if (tAmb <= 0) { tAmb = .5; const r = Math.min(1, clients.filter(c => c.etat !== 'sort' && c.etat !== 'fache').length / Math.max(2, TABLES.reduce((n, t) => n + t.places.length, 0)));
    boucleSon('salle-calme', .08 + .45 * Math.min(1, r * 2)); boucleSon('salle-pleine', .6 * Math.pow(Math.max(0, (r - .35) / .65), 1.2)); }
  for (const e of effets) e.t += dt; effets = effets.filter(e => e.t < (e.type === 'fumee' ? 2.5 : 1.2));
  if (S.argent !== somme) { somme = S.argent; sommeEl.textContent = `${Math.floor(S.argent)} F`; }
  objectif();
}


/* ---------------- événements aléatoires : pour que la journée ne se ressemble jamais ---------------- */
// MOD : effets en cours (arrivées, patience, pourboire, ardoise), recalculés par l'événement actif
const MOD = { arrivee: 1, patience: 1, pourboire: 0, ardoise: 1 };
let forceEvt = null, EVT = null, prochainEvt = 100, dernierEvt = '', repTemp = { v: 0, t: 0 }, chat = null, musicien = null;
const SECRETS = ['montanara', 'nerano', 'scarpariello', 'mamma'];
const secretsTrouves = () => SECRETS.filter(k => S.recettes[k]).length;
const bandeauEl = document.getElementById('bandeau'); let tBandeau = null;
function annonce(txt) {
  bandeauEl.textContent = txt; bandeauEl.classList.add('vu'); son('carte', .35);
  clearTimeout(tBandeau); tBandeau = setTimeout(() => bandeauEl.classList.remove('vu'), 4800);
}
const EVENEMENTS = {
  critique: { poids: 1, ok: () => TABLES.length >= 1,
    debut(e) { e.dur = 240; annonce('Rumeur : un critique gastronomique mange incognito dans le quartier…'); } },
  touristes: { poids: 1, ok: () => true,
    debut(e) { e.dur = 40; e.vagues = 0; prochaineArrivee = .5; annonce('Un car de touristes s’arrête devant ta pizzeria !'); } },
  chat: { poids: 1.2, ok: () => true,
    debut(e) { e.dur = 60; chat = { x: bordDeRue(quartierPret() && versBordProche()), y: 1885, etat: 'entre', t: 0, pas: 0, vole: null }; chat.chemin = [{ x: PORTE.x, y: 1885 }, ...trajet({ x: PORTE.x, y: 1872 }, { x: 353, y: 662 })]; annonce('Un chat de gouttière s’est faufilé… surveille la passe !'); },
    fin() { chat = null; } },
  accordeon: { poids: 1, ok: () => true,
    debut(e) { e.dur = 999; musicien = { x: bordDeRue(!quartierPret() || versBordProche()), y: 1880, etat: 'arrive', t: 0, pas: 0, dir: 2 }; } ,
    fin() { musicien = null; arreteMusique(); } },
  pluie: { poids: 1, ok: () => true,
    debut(e) { e.dur = 70; MOD.arrivee = 1.7; MOD.ardoise = 0; pluieSon(true); annonce('Averse sur Paris ! Les passants viennent s’abriter chez toi.'); },
    fin() { MOD.arrivee = 1; MOD.ardoise = 1; pluieSon(false); } },
  sanssou: { poids: 1, ok: () => clients.some(c => c.etat === 'attend' || c.etat === 'mange'),
    debut(e) { e.dur = 120; const c = clients.find(c => c.etat === 'mange') || clients.find(c => c.etat === 'attend'); c.sansSou = true; e.client = c; } },
  lettre: { poids: .8, ok: () => secretsTrouves() < SECRETS.length,
    debut(e) { e.dur = 1; lettreDeNaples(); } },
};
function lanceEvt(id) {
  if (EVT) finEvt();
  EVT = { id, t: 0, dur: 60 }; dernierEvt = id; EVENEMENTS[id].debut(EVT);
}
function finEvt() { const f = EVENEMENTS[EVT.id].fin; if (f) f(EVT); EVT = null; prochainEvt = 100 + Math.random() * 110; }
/* ---------------- épicerie de la Trattoria ---------------- */
const PRODUITS_EPICERIE = {
  huile: { nom: 'Huile d’olive', lot: 15, vente: 9 },
  pates: { nom: 'Pâtes sèches', lot: 9, vente: 5 },
  bocaux: { nom: 'Conserves et olives', lot: 12, vente: 7 },
};
const COMPTOIR_EPICERIE = { x: 1130, y: 1382 };
const ACHAT_EPICERIE = { x: 1006, y: 1388 };
const ACCES_EPICERIE = { x0: 974, x1: 1070, y0: 1348, y1: 1430 };
const MOBILIER_EPICERIE = [
  { x0: 1191, x1: 1314, y0: 1192, y1: 1264 },
  { x0: 1078, x1: 1189, y0: 1329, y1: 1385 },
];
let acheteurEpicerie = null, attenteEpicerie = 3;

function emplacementEpicerieLibre() {
  const encombrement = [...MOBILIER_EPICERIE, ACCES_EPICERIE];
  if ([...S.meubles, ...S.chantiers].some(m => encombrement.some(o => chevauche(o, empreinte(m), 10)))) return false;
  const obstaclesAvant = OBST, grilleAvant = GRILLE;
  OBST = [...OBST, ...MOBILIER_EPICERIE];
  grille();
  try {
    return !!trajet({ x: PORTE.x, y: SEUIL_RUE + 6 }, ACHAT_EPICERIE, true);
  } finally { OBST = obstaclesAvant; GRILLE = grilleAvant; }
}
function rendEpicerie(liste) {
  const etat = S.epicerie;
  if (!etat?.ouverte) {
    const connu = histoireMarco().scene !== 'huile';
    const libre = emplacementEpicerieLibre();
    const detail = !connu ? 'Le rayon se débloque après la première visite de Nino.' :
      !libre ? 'Dégage le coin droit près de la vitrine.' : 'Étagères, balance et trois produits en rayon.';
    const d = articleGestion(liste, 'Coin épicerie', detail);
    d.append(boutonCarnet('Installer · 45 F', () => {
      if (S.argent < 45 || S.epicerie?.ouverte) return;
      S.argent -= 45;
      S.epicerie = { ouverte: true, stock: { huile: 3, pates: 3, bocaux: 3 }, panier: null };
      rebatir(); sauve(); rendCarnet();
    }, !connu || !libre || S.argent < 45));
    return;
  }
  for (const [id, produit] of Object.entries(PRODUITS_EPICERIE)) {
    const d = articleGestion(liste, produit.nom, `${etat.stock[id]} en rayon · vente ${produit.vente} F`);
    d.parentElement.prepend(vignette('ep-' + id));
    d.append(boutonCarnet(`+3 en rayon · ${produit.lot} F`, () => {
      if (S.argent < produit.lot || etat.stock[id] > 9) return;
      S.argent -= produit.lot; etat.stock[id] += 3;
      sauve(); rendCarnet();
    }, S.argent < produit.lot || etat.stock[id] > 9));
  }
  const tous = Object.keys(PRODUITS_EPICERIE);
  const disponiblePanier = id => etat.stock[id] >
    Number(acheteurEpicerie?.etat !== 'sort' && acheteurEpicerie?.produit === id && !acheteurEpicerie.panier);
  const detail = etat.panier ? 'Panier prêt. Le client vient le retirer au comptoir.' :
    'Réserve une unité de chaque produit. Encaisse 24 F lors du retrait.';
  const ligne = articleGestion(liste, 'Panier à emporter', detail);
  ligne.parentElement.prepend(vignette('ep-sac'));
  ligne.append(boutonCarnet('Préparer le panier', () => {
    if (etat.panier || !tous.every(disponiblePanier)) return;
    for (const id of tous) etat.stock[id]--;
    etat.panier = true; sauve(); rendCarnet();
  }, !!etat.panier || !tous.every(disponiblePanier)));
}

function majEpicerie(dt) {
  if (RESTAURANT !== 'trattoria' || !S.epicerie?.ouverte) return;
  const etat = S.epicerie;
  if (!acheteurEpicerie) {
    attenteEpicerie -= dt;
    if (attenteEpicerie > 0) return;
    attenteEpicerie = 8;
    const enRayon = Object.keys(PRODUITS_EPICERIE).filter(id => etat.stock[id] > 0);
    if (!etat.panier && !enRayon.length) return;
    const seuil = { x: PORTE.x, y: SEUIL_RUE + 6 };
    const chemin = trajet(seuil, ACHAT_EPICERIE, true);
    if (!chemin) return;
    const c = acteur('touriste', bordDeRue(false), VOIE_CLIENTS);
    acheteurEpicerie = Object.assign(c, {
      etat: 'entre', panier: !!etat.panier, produit: enRayon[Math.floor(Math.random() * enRayon.length)],
      chemin: [{ x: PORTE.x, y: VOIE_CLIENTS }, seuil, ...chemin],
    });
    return;
  }
  const c = acheteurEpicerie;
  if (c.etat === 'entre' && suit(c, R.vClient, dt)) {
    c.etat = 'attend'; c.dir = 2;
  }
  if (c.etat === 'sort' && suit(c, R.vClient, dt)) acheteurEpicerie = null;
}
function aServirEpicerie() {
  const c = acheteurEpicerie;
  return RESTAURANT === 'trattoria' && c?.etat === 'attend' && dist(heros, c) < 120;
}
function servirEpicerie() {
  if (!aServirEpicerie()) return;
  const c = acheteurEpicerie;
  const etat = S.epicerie;
  let prix = 0;
  if (c.panier && etat.panier) {
    etat.panier = null; prix = 24;
  } else if (c.produit && etat.stock[c.produit] > 0) {
    etat.stock[c.produit]--; prix = PRODUITS_EPICERIE[c.produit].vente;
  }
  S.argent += prix;
  if (prix) {
    son('caisse', .4);
    effets.push({ type: 'texte', txt: `+${prix} F`, x: c.x, y: c.y - 145, t: 0 });
  }
  c.etat = 'sort'; c.sac = !!prix;
  c.chemin = [...trajet(c, { x: PORTE.x, y: VOIE_CLIENTS }), { x: bordDeRue(false), y: VOIE_CLIENTS }];
  sauve();
}
function dessineAcheteur(c) {
  dessineClientDebout(c);
  if (c.sac) obj('ep-sac', c.x + 23, c.y - 33, 39);
  if (c.etat === 'attend') texte(c.panier ? 'Retrait' : 'Épicerie', c.x, c.y - 150, 21);
}
function dessineEpicerie(layers, jointure) {
  const etat = S.epicerie;
  const stock = Object.values(etat.stock).reduce((a, b) => a + b, 0);
  layers.push({ y: 1264, f: () => {
    obj(stock >= 9 ? 'ep-rayon-plein' : 'ep-rayon-vide', 1250, 1264, 130);
    if (stock > 0 && stock < 9) {
      ['huile', 'pates', 'bocaux'].forEach((id, i) => {
        if (etat.stock[id]) obj('ep-' + id, 1218 + i * 31, 1207, 29);
      });
    }
  } });
  layers.push({ y: COMPTOIR_EPICERIE.y, f: () => {
    obj('ep-balance', COMPTOIR_EPICERIE.x, COMPTOIR_EPICERIE.y, 135);
    if (etat.panier) obj('ep-sac', COMPTOIR_EPICERIE.x + 43, COMPTOIR_EPICERIE.y - 74, 34);
  } });
  if (acheteurEpicerie && (!jointure || acheteurEpicerie.y < SEUIL_RUE)) {
    layers.push({ y: acheteurEpicerie.y, f: () => dessineAcheteur(acheteurEpicerie) });
  }
}

// Acte III : une visite se débloque après plusieurs encaissements dans la Trattoria.
function histoireMarco() {
  return S.histoireMarco ||= { scene: 'huile', repas: 0, prochain: 5, commandes: 0 };
}
function visiteMarco() {
  if (RESTAURANT !== 'trattoria' || enPause || heros.y >= SEUIL_RUE || auQuai()) return;
  const h = histoireMarco();
  if (h.scene === 'fin' || h.repas < h.prochain) return;
  const suite = (scene, delai = 5) => {
    h.scene = scene; h.prochain = h.repas + delai; sauve();
  };
  const scene = h.scene;
  const scenes = {
    huile: ['Le colis de Gênes', 'Un voyageur pose deux bouteilles sur le comptoir. « Marco Bellini ? On disait que tu étais parti à Lyon. » Marco se fige, puis reconnaît Nino, son ancien voisin. Nino propose de vendre son huile et ses pâtes aux habitués.', [
      ['Prendre le dépôt-vente', () => { suite('facture'); }],
      ['L’inviter seulement à déjeuner', () => suite('lettre')],
    ]],
    facture: ['Une caisse de trop', 'Nino revient après le service. Cette fois, la caisse ne porte aucun nom. « Tu peux me la garder une nuit ? Comme autrefois. » Marco reconnaît le sceau de la famille qui lui avait fait quitter Gênes.', [
      ['Exiger une facture', () => suite('lettre')],
      ['Garder la caisse · 18 F', () => { S.argent += 18; suite('dette'); }],
    ]],
    dette: ['Le couvert du fond', 'Un homme au pardessus réclame la place du fond. « Le patron a apprécié ton petit service. Il aimerait reprendre ses habitudes du jeudi. » Nino baisse les yeux. Marco comprend enfin qui l’a retrouvé.', [
      ['Rendre l’avance disponible et refuser', () => { const reprise = Math.min(18, S.argent); S.argent -= reprise; h.issue = 'rupture'; suite('rupture', 3); }],
      ['Accepter la table du jeudi', () => { h.issue = 'pacte'; suite('pacte', 3); }],
    ]],
    lettre: ['Une lettre de sa sœur', 'Entre deux tickets, Marco déplie une lettre. Sa sœur lui écrit que les hommes qui le cherchaient à Gênes ont demandé son adresse. Il confie enfin à Nino pourquoi il avait pris le train de nuit. Les prochaines livraisons auront toutes une facture.', [
      ['Ouvrir le rayon aux habitués', () => { h.issue = 'epicerie'; suite('fin'); }],
    ]],
    rupture: ['Le jeudi ordinaire', 'Jeudi, le pardessus passe devant la vitre. Marco soutient son regard. L’homme poursuit sa route. À la table du fond, une famille se partage la dernière pizza.', [
      ['Reprendre le service', () => suite('fin')],
    ]],
    pacte: ['La nappe blanche', 'Jeudi soir, trois hommes laissent vingt francs sous une assiette intacte. Giulia demande pourquoi Marco a tiré le rideau. Il range les billets et remet la table pour le prochain service.', [
      ['Ramasser les 20 F', () => { S.argent += 20; suite('fin'); }],
    ]],
  };
  const [titre, texte, options] = scenes[scene];
  CARTES.passeMarco = { sur: 'Acte III · Les affaires de famille', titre, texte, perso: 'marco' };
  carte('passeMarco', options.map(([txt, act]) => ({ txt, act })), true);
}

/* ---------------- le jeudi au fond ---------------- */
const QUAI = {
  largeur: 620, hauteur: 830,
  entree: { x: 309, y: 765 },
  caisse: { x: 200, y: 441 },
  contact: { x: 449, y: 575 },
  obstacles: [
    { x0: 441, x1: 591, y0: 340, y1: 489 },
    { x0: 508, x1: 592, y0: 515, y1: 681 },
  ],
};
const phasesAuQuai = ['chercher', 'parler', 'retour'];
const jeudi = () => RESTAURANT === 'trattoria' ? S.histoireMarco?.quai : null;
const auQuai = () => phasesAuQuai.includes(jeudi()?.phase);
const imagesQuai = ['chapitre-quai', 'quai-caisse', 'quai-caisse-ouverte', 'quai-registre', 'quai-nino', 'quai-pardessus', 'quai-pardessus-assis'];
const noteJeudi = document.getElementById('mission-jeudi');
let rondeQuai = 0, expositionQuai = 0;

function ouvreJeudiSiDisponible() {
  if (RESTAURANT !== 'trattoria') return;
  const h = S.histoireMarco;
  if (h?.scene !== 'fin' || h.issue !== 'pacte' || h.quai) return;
  h.quai = { phase: 'table', dossiers: 0, vu: false };
  sauve();
}
function tableDuJeudi() {
  const mission = jeudi();
  const reserve = mission?.phase === 'table' || mission?.phase === 'depart' ||
    (mission?.issue === 'pacte' && mission.couvertsRestants > 0);
  if (!reserve || TABLES.length < 2) return null;
  const petites = TABLES.filter(t => t.places.length === 2);
  return (petites.length ? petites : TABLES).reduce((a, b) => a.y < b.y ? a : b);
}
function placesJeudi(t) {
  return t === tableDuJeudi() ? [] : t.places.filter(p => !p.client);
}
function carteJeudi(titre, texte, choix) {
  CARTES.jeudi = { sur: 'Les affaires de famille · Le jeudi au fond', titre, texte };
  carte('jeudi', choix, true);
}
function decritJeudi() {
  const mission = jeudi();
  if (!mission || (mission.phase === 'termine' && !mission.couvertsRestants)) return '';
  const instructions = {
    table: 'Jeudi soir · Rejoins le couvert du fond.',
    depart: 'Emprunte la porte pour rejoindre le quai.',
    chercher: mission.vu ? 'Le gardien t’a reconnu. Examine la caisse.' : 'Examine la caisse. Évite la lumière du gardien si tu veux passer sans être reconnu.',
    parler: 'Parle à l’homme au pardessus.',
    retour: 'Retourne à la Trattoria par le bas du hangar.',
    termine: 'Table réservée · ' + (mission.couvertsRestants || 0) + ' encaissements avant sa réouverture.',
  };
  return instructions[mission.phase];
}
function interactionJeudi() {
  const mission = jeudi();
  if (enPause || !mission) return '';
  if (mission.phase === 'table') {
    const t = tableDuJeudi();
    return dist(heros, t || CAISSE) < 225 ? 'Parler à Nino' : '';
  }
  if (mission.phase === 'depart') {
    return Math.abs(heros.x - PORTE.x) < 110 && heros.y > 1510 && heros.y < 1950 && IMG['chapitre-quai'] ? 'Aller au quai' : '';
  }
  if (!auQuai()) return '';
  if (mission.phase === 'chercher' && dist(mission, QUAI.caisse) < 65) return 'Examiner la caisse';
  if (mission.phase === 'parler' && dist(mission, QUAI.contact) < 70) return 'Parler au client';
  if (dist(mission, QUAI.entree) < 70) return mission.phase === 'retour' ? 'Rentrer à la Trattoria' : 'Revenir plus tard';
  return '';
}
function agitJeudi(action) {
  const mission = jeudi();
  const phase = mission.phase;
  if (phase === 'table') {
    carteJeudi('Le couvert du fond', 'Nino pose le ticket sous une assiette intacte. « Une dernière caisse au quai. Il veut te parler là-bas. »', [
      { txt: 'Écouter ce qu’il a à dire', act() { mission.phase = 'depart'; sauve(); } },
      { txt: 'Reprendre le service', act() {} },
    ]);
  } else if (phase === 'depart') {
    Object.assign(mission, QUAI.entree, { phase: mission.dossiers ? 'parler' : 'chercher' });
    rondeQuai = expositionQuai = 0; sauve();
  } else if (action === 'Revenir plus tard') {
    mission.phase = 'depart'; sauve();
  } else if (phase === 'chercher') {
    carteJeudi('La caisse porte un nom', 'Sous les bouteilles, Marco reconnaît le nom de l’employé accusé à sa place. Il prend le feuillet qui porte sa propre signature.', [
      { txt: 'Garder le feuillet', act() { mission.dossiers = 1; mission.phase = 'parler'; sauve(); } },
    ]);
  } else if (phase === 'parler') {
    carteJeudi('La prochaine livraison', mission.vu
      ? '« Le gardien t’a reconnu. Tout le quai saura que tu étais là. » Si Marco accepte, la table reste réservée pendant trois encaissements.'
      : '« On demande juste que tu laisses la table libre. » Si Marco accepte, la table reste réservée pendant trois encaissements.',
    [
      { txt: 'Rompre l’accord', act() { mission.issue = 'rupture'; mission.phase = 'retour'; sauve(); } },
      { txt: `Garder l’accord · ${mission.vu ? 12 : 24} F`, act() {
        mission.issue = 'pacte'; mission.phase = 'retour';
        mission.couvertsRestants = 3; S.argent += mission.vu ? 12 : 24; sauve();
      } },
    ]);
  } else {
    mission.phase = 'termine';
    histoireMarco().issue = mission.issue;
    Object.assign(heros, { x: PORTE.x, y: 1460, bouge: false, poste: null });
    degage(heros);
    sauve();
    carteJeudi('Retour aux Lilas', mission.issue === 'rupture'
      ? 'Marco montre le feuillet à Giulia. Elle retire le carton « réservé » et rapproche deux chaises pour les prochains clients.'
      : 'Giulia recompte la caisse et met le carton sur la table. Pendant les trois prochains encaissements, ce couvert reste réservé.', undefined);
  }
}
function gardienQuai() {
  return { x: 260 + Math.sin(rondeQuai * 1.6) * 114, y: 514 };
}
function marcheAuQuai(dt) {
  const p = jeudi(), garde = gardienQuai();
  lireEntree();
  rondeQuai += dt;
  const libreQuai = (x, y) => x >= 53 && x <= 568 && y >= 367 && y <= 783 &&
    !QUAI.obstacles.some(o => dans(o, x, y));
  const x = p.x + IN.x * 149 * dt, y = p.y + IN.y * 149 * dt;
  if (libreQuai(x, p.y)) p.x = x;
  if (libreQuai(p.x, y)) p.y = y;
  if (IN.x || IN.y) { p.dir = dirDe(IN.x, IN.y); p.pas = (p.pas || 0) + dt; }
  if (p.phase !== 'chercher' || p.vu) return;
  expositionQuai = Math.hypot((p.x - garde.x) / 65, (p.y - garde.y) / 34) < 1 ? expositionQuai + dt : Math.max(0, expositionQuai - dt * 2);
  if (expositionQuai >= .65) { p.vu = true; sauve(); }
}
function dessineQuai() {
  const p = jeudi(), garde = gardienQuai();
  const echelle = Math.min(vw / QUAI.largeur, vh / QUAI.hauteur) * dpr;
  const x = (cv.width - QUAI.largeur * echelle) / 2, y = (cv.height - QUAI.hauteur * echelle) / 2;
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#171d22'; cx.fillRect(0, 0, cv.width, cv.height);
  cx.setTransform(echelle, 0, 0, echelle, x, y);
  if (IMG['chapitre-quai']) cx.drawImage(IMG['chapitre-quai'], 0, 0, QUAI.largeur, QUAI.hauteur);
  if (p.phase === 'chercher') {
    cx.beginPath(); cx.ellipse(garde.x, garde.y, 65, 34, 0, 0, Math.PI * 2);
    cx.fillStyle = expositionQuai > .15 ? '#de762355' : '#f7cb7044'; cx.fill();
  }
  const objets = [
    { y: QUAI.caisse.y, dessin: () => obj(p.dossiers ? 'quai-caisse-ouverte' : 'quai-caisse', QUAI.caisse.x, QUAI.caisse.y, 73) },
    { y: QUAI.contact.y, dessin: () => obj('quai-pardessus', QUAI.contact.x, QUAI.contact.y, 43) },
    { y: garde.y, dessin: () => perso('agent', garde.x, garde.y, Math.cos(rondeQuai * 1.6) > 0 ? 2 : 6, cadre({ pas: rondeQuai, bouge: true }), .54) },
    { y: p.y, dessin: () => perso('marco', p.x, p.y, p.dir || 0, cadre({ pas: p.pas || 0, bouge: !!(IN.x || IN.y) }), .54) },
  ];
  if (p.dossiers) objets.push({ y: 440, dessin: () => obj('quai-registre', 232, 427, 26) });
  for (const o of objets.sort((a, b) => a.y - b.y)) o.dessin();
}

function majEvt(dt) {
  ouvreJeudiSiDisponible();
  visiteMarco();
  if (enPause) return;
  if (repTemp.t > 0) { repTemp.t -= dt; if (repTemp.t <= 0) repTemp.v = 0; }
  if (!S.vus.encaisse) return;
  if (!EVT) {
    prochainEvt -= dt; if (prochainEvt > 0) return;
    if (forceEvt) { if (EVENEMENTS[forceEvt].ok()) { const f = forceEvt; forceEvt = null; return lanceEvt(f); } prochainEvt = 2; return; }
    const ids = Object.keys(EVENEMENTS).filter(k => k !== dernierEvt && EVENEMENTS[k].ok());
    let r = Math.random() * ids.reduce((s, k) => s + EVENEMENTS[k].poids, 0);
    for (const k of ids) { r -= EVENEMENTS[k].poids; if (r <= 0) { lanceEvt(k); break; } }
    return;
  }
  const e = EVT; e.t += dt;
  if (e.id === 'touristes') {
    if (prochaineArrivee > 2.5) prochaineArrivee = 1.2 + Math.random() * 1.5;
    for (const c of clients) if (c.touriste && c.etat !== 'sort' && Math.random() < dt * .25) effets.push({ type: 'flash', x: c.x || 0, y: (c.place ? c.place.table.y - 150 : c.y - 120), t: 0 });
  }
  if (e.id === 'chat' && chat) majChat(dt);
  if (e.id === 'accordeon' && musicien) majMusicien(dt);
  if (e.id === 'critique' && e.client && e.client.fini) { e.dur = 0; }
  if (e.id === 'accordeon' && !musicien && e.t > 1) e.dur = 0;
  if (e.t >= e.dur && !(e.id === 'chat' && chat && chat.etat !== 'parti') && !(e.id === 'accordeon' && musicien)) finEvt();
  else if (e.t >= e.dur + 30) finEvt();
}
// un client qui arrive pendant l'événement
function marqueClient(c) {
  if (!EVT) return;
  if (EVT.id === 'touristes' && EVT.t < EVT.dur) { c.touriste = true; const k = carteActive().includes('margherita') ? 'margherita' : carteActive()[0]; c.commande = k; }
  if (EVT.id === 'critique' && !EVT.client && EVT.t > 8) { c.critique = true; EVT.client = c; }
}
// le moment où le client paie (ou part fâché)
function noteClient(c, fache) {
  const attente = c.attente / R.patienceTable + (c.tf || 0) / (2 * R.patienceFile);
  const avis = fache ? -.45 : Math.max(-.25, .16 + (c.accueilli ? .29 : 0) - .55 * attente);
  S.noteAccueil = (S.noteAccueil || 0) * .8 + avis * .2;
}
function bilanClient(c, fache) {
  noteClient(c, fache);
  if (c.critique) {
    if (fache) { repTemp = { v: -.3, t: 180 }; CARTES.critique = { sur: 'Le Petit Parisien', titre: '« À fuir. »', perso: c.nom, texte: `C’était lui, le critique ! Il est reparti sans manger. L’article fait du bruit : moins de monde pendant quelque temps.` }; }
    else if (c.attente < 25) { S.bonusRep = (S.bonusRep || 0) + .2; CARTES.critique = { sur: 'Le Petit Parisien', titre: `« La meilleure ${RECETTES[c.commande].nom.toLowerCase()} de la rive gauche »`, perso: c.nom, texte: 'C’était lui, le critique ! Servi vite et bien : l’article fait venir tout Paris. Réputation +0,2 pour de bon.' }; son('niveau', .5); }
    else CARTES.critique = { sur: 'Le Petit Parisien', titre: '« Correct, sans plus. »', perso: c.nom, texte: 'C’était lui, le critique ! Il a trouvé l’attente longue. Pas de quoi s’affoler… la prochaine fois, peut-être.' };
    carte('critique', null, true);
  }
}
function payeSansSou(c) {
  CAISSE.par = null; const i = FILE.indexOf(c); if (i >= 0) FILE.splice(i, 1); FILE.forEach((d, k) => { d.chemin = trajet(d, slotFile(k)); d.etat = 'vers_caisse'; });
  CARTES.sanssou = { sur: 'Embarras', titre: 'Il n’a pas un sou', perso: c.nom, texte: 'Il fouille ses poches, rougit… vides. « Je peux faire la plonge, patron ? »' };
  carte('sanssou', [
    { txt: 'La plonge !', act: () => { clients = clients.filter(x => x !== c); const a = embauche(c.nom, c.x, c.y); a.role = { petrit: 1, v: 210, petrir: 1.3, aide: 1 }; a.label = 'Plonge'; a.fin = 30; annonce('Il pétrit la pâte pour payer sa pizza.'); } },
    { txt: 'Laisse filer', act: () => { c.etat = 'sort'; sortie(c); S.bonusRep = (S.bonusRep || 0) + .05; annonce('Tout le quartier parle de ta générosité. ★ +0,05'); } }], true);
  if (EVT && EVT.id === 'sanssou') EVT.dur = 0;
}
function lettreDeNaples() {
  const k = SECRETS.find(s => !S.recettes[s]), rec = RECETTES[k], n = secretsTrouves() + 1;
  const mots = { montanara: 'Tu manges assez ? Ton cousin dit que les Parisiens n’ont jamais goûté une pizza frite. Voilà la Montanara de nonna.',
    nerano: 'L’oncle Gennaro t’envoie sa recette aux courgettes frites. Ne la donne à personne, surtout pas aux Romains.',
    scarpariello: 'La pizza des cordonniers du quartier, tomates cerises et pecorino. Simple et forte, comme ton père.',
    mamma: 'Mon fils, voilà ma recette à moi. Mets-y ton cœur, sinon ça ne marche pas. Ta Mamma qui t’embrasse.' };
  CARTES.lettre = { sur: `Lettre de Naples · secret ${n}/${SECRETS.length}`, titre: rec.nom, texte: `« ${mots[k]} » La recette entre à la carte, et les connaisseurs vont la réclamer.` };
  carte('lettre', [{ txt: 'Grazie, Mamma !', act: () => {
    S.recettes[k] = 1; S.carte[k] = 1; son('niveau', .5);
    if (secretsTrouves() === SECRETS.length) { S.bonusRep = (S.bonusRep || 0) + .25; setTimeout(() => { CARTES.secrets = { sur: 'Collection complète', titre: 'Les secrets de la Mamma', texte: 'Les quatre recettes de la famille sont à ta carte. Ta pizzeria a maintenant une âme : réputation +0,25.' }; carte('secrets'); }, 400); }
    sauve(); } }], true);
}

// le chat : il file vers la passe ; s'il y trouve une pizza, il la vole. Approche-toi pour le chasser.
function majChat(dt) {
  const c = chat; c.t += dt;
  const vit = c.etat === 'fuit' || c.etat === 'vole' ? 300 : 190;
  if (c.etat !== 'fuit' && c.etat !== 'vole' && c.etat !== 'parti' && dist(heros, c) < 85) {
    c.etat = 'fuit'; effets.push({ type: 'texte', txt: 'Pssht !', x: heros.x, y: heros.y - 190, t: 0 }); son('bourse', .15);
    c.chemin = [...trajet(c, { x: PORTE.x, y: 1860 }), { x: bordDeRue(quartierPret() && versBordProche()), y: 1885 }];
  }
  const fini = (() => { c.bouge = false; while (c.chemin && c.chemin.length) { if (!marche(c, c.chemin[0], vit, dt)) return false; c.chemin.shift(); } return true; })();
  if (c.etat === 'entre' && fini) { c.etat = 'guette'; c.t = 0; }
  else if (c.etat === 'guette') {
    if (FOUR.passe.length && c.t > 4) {
      c.vole = FOUR.passe.pop().r; c.etat = 'vole'; effets.push({ type: 'texte', txt: 'Le chat a volé une pizza !', x: c.x, y: c.y - 120, t: 0, rouge: 1 });
      c.chemin = [...trajet(c, { x: PORTE.x, y: 1860 }), { x: bordDeRue(!quartierPret() || versBordProche()), y: 1885 }];
    } else if (c.t > 20) { c.etat = 'fuit'; c.chemin = [...trajet(c, { x: PORTE.x, y: 1860 }), { x: bordDeRue(quartierPret() && versBordProche()), y: 1885 }]; }
  } else if ((c.etat === 'fuit' || c.etat === 'vole') && fini) c.etat = 'parti';
}
function persoMiroir(nom, x, y, ligne, col) { cx.save(); cx.translate(x, y); cx.scale(-1, 1); perso(nom, 0, 0, ligne, col); cx.restore(); }
function dessineChat(c, ms) {
  if (IMG.chat) {
    const f = Math.floor(ms / 110) % 4;
    ombre(c.x, c.y, 16);
    if (c.etat === 'guette') perso('chat', c.x, c.y, 8, Math.min(3, Math.floor(c.t / 1.2)) );
    else if (c.vole) { const g = c.dir >= 5 && c.dir <= 7; (g ? persoMiroir : perso)('chat', c.x, c.y, 9, f); }
    else perso('chat', c.x, c.y, c.dir || 0, c.bouge ? 1 + f % 3 : 0);
    if (c.etat === 'guette' && Math.sin(ms / 500) > .6) texte('Miaou', c.x, c.y - 70, 20, '#4a2a18');
    return;
  }
  const t = ms / 1000, assis = c.etat === 'guette', d = c.dir === undefined ? 1 : (c.dir >= 1 && c.dir <= 3 ? 1 : c.dir >= 5 && c.dir <= 7 ? -1 : 1);
  cx.save(); cx.translate(c.x, c.y); cx.scale(d * .8, .8);
  ombre(0, 0, 26);
  const col = '#d9822b', fonce = '#9a4f17', jambe = c.bouge ? Math.sin(t * 22) * 6 : 0;
  cx.strokeStyle = '#4a2a18'; cx.lineWidth = 3; cx.lineJoin = 'round';
  // queue
  cx.beginPath(); cx.moveTo(-22, assis ? -12 : -26); cx.quadraticCurveTo(-46, assis ? -8 : -50 + Math.sin(t * 4) * 6, -38, assis ? -34 : -62); cx.lineWidth = 9; cx.strokeStyle = '#4a2a18'; cx.stroke(); cx.lineWidth = 5; cx.strokeStyle = col; cx.stroke();
  cx.lineWidth = 3; cx.strokeStyle = '#4a2a18'; cx.fillStyle = col;
  if (!assis) for (const [px, s] of [[-14, 1], [14, -1]]) { cx.beginPath(); cx.rect(px - 4 + jambe * s, -16, 8, 16); cx.fill(); cx.stroke(); }
  // corps
  cx.beginPath(); assis ? cx.ellipse(-4, -22, 20, 22, 0, 0, Math.PI * 2) : cx.ellipse(0, -28, 28, 15, 0, 0, Math.PI * 2); cx.fill(); cx.stroke();
  cx.strokeStyle = fonce; for (let i = -1; i <= 1; i++) { cx.beginPath(); cx.moveTo(i * 9 - 3, assis ? -40 : -42); cx.lineTo(i * 9 + 1, assis ? -30 : -32); cx.stroke(); }
  // tête
  const hx = assis ? 6 : 24, hy = assis ? -50 : -40;
  cx.strokeStyle = '#4a2a18'; cx.fillStyle = col;
  cx.beginPath(); cx.moveTo(hx - 13, hy - 6); cx.lineTo(hx - 10, hy - 24); cx.lineTo(hx - 1, hy - 12); cx.lineTo(hx + 6, hy - 24); cx.lineTo(hx + 12, hy - 6); cx.closePath(); cx.fill(); cx.stroke();
  cx.beginPath(); cx.arc(hx, hy, 14, 0, Math.PI * 2); cx.fill(); cx.stroke();
  cx.fillStyle = '#2a1a10'; cx.beginPath(); cx.arc(hx + 2, hy - 2, 2.4, 0, Math.PI * 2); cx.arc(hx + 9, hy - 2, 2.4, 0, Math.PI * 2); cx.fill();
  cx.fillStyle = '#e88a8a'; cx.beginPath(); cx.arc(hx + 7, hy + 4, 2, 0, Math.PI * 2); cx.fill();
  if (c.vole) pizzaIcone(cx, hx + 16, hy + 8, 11, c.vole);
  cx.restore();
  if (assis && Math.sin(t * 2) > .6) texte('Miaou', c.x, c.y - 90, 20, '#4a2a18');
}

// l'accordéoniste : il joue sur le trottoir ; offre-lui une part et il joue pour ta salle
function majMusicien(dt) {
  const m = musicien; m.t += dt;
  const v = 150;
  if (m.etat === 'arrive') { if (marche(m, { x: 610, y: 1880 }, v, dt)) { m.etat = 'joue_dehors'; m.t = 0; m.dir = 0; musique(true);
    CARTES.accordeon = { sur: 'Sur le trottoir', titre: 'L’accordéoniste', perso: 'accordeoniste', texte: 'Un accordéoniste s’installe devant ta porte et attaque une tarentelle. « Une petite part pour l’artiste, patron ? »' };
    carte('accordeon', [
      { txt: 'Une part (5 F)', act: () => { S.argent = Math.max(0, S.argent - 5); m.etat = 'entre'; m.chemin = [{ x: PORTE.x, y: 1872 }, ...trajet({ x: PORTE.x, y: 1872 }, { x: 175, y: 1380 })]; annonce('Il joue pour ta salle : les clients patientent et donnent plus.'); } },
      { txt: 'Pas aujourd’hui', act: () => { m.etat = 'boude'; m.t = 0; musique(false); musique(true, true); MOD.patience = .9; annonce('Il boude… et joue faux exprès.'); } }], true); } }
  else if (m.etat === 'entre') { m.bouge = false; while (m.chemin && m.chemin.length) { if (!marche(m, m.chemin[0], v, dt)) break; m.chemin.shift(); } if (!m.chemin.length) { m.etat = 'joue'; m.t = 0; m.dir = 0; MOD.patience = 1.5; MOD.pourboire = 1; } }
  else if (m.etat === 'joue' && m.t > 90) { m.etat = 'part'; MOD.patience = 1; MOD.pourboire = 0; musique(false); m.chemin = [...trajet(m, { x: PORTE.x, y: 1860 }), { x: bordDeRue(!quartierPret() || versBordProche()), y: 1885 }]; }
  else if (m.etat === 'boude' && m.t > 20) { m.etat = 'part'; MOD.patience = 1; musique(false); m.chemin = [{ x: bordDeRue(!quartierPret() || versBordProche()), y: 1885 }]; }
  else if (m.etat === 'part') { m.bouge = false; while (m.chemin && m.chemin.length) { if (!marche(m, m.chemin[0], v, dt)) break; m.chemin.shift(); } if (!m.chemin.length) { musicien = null; MOD.patience = 1; MOD.pourboire = 0; } }
  if (m.etat === 'joue' || m.etat === 'joue_dehors' || m.etat === 'boude') { m.bouge = false; if (Math.random() < dt * 2.5) effets.push({ type: 'note', x: m.x + (Math.random() - .5) * 60, y: m.y - 150, t: 0, triste: m.etat === 'boude' }); }
}
function dessineMusicien(m) {
  if (IMG.accordeoniste) {
    ombre(m.x, m.y, 26);
    const joue = m.etat === 'joue' || m.etat === 'joue_dehors' || m.etat === 'boude';
    if (joue) perso('accordeoniste', m.x, m.y, 8, Math.floor(performance.now() / (m.etat === 'boude' ? 420 : 190)) % 4);
    else perso('accordeoniste', m.x, m.y, m.dir, m.bouge ? cadre(m) : 0);
    if (m.etat === 'boude') texte('Hmpf…', m.x, m.y - 175, 20, '#6b4a2b');
    return;
  }
  ombre(m.x, m.y, 26); perso('monsieur', m.x, m.y, m.dir, m.bouge ? cadre(m) : 0);
  if (m.dir === 0 || m.etat.startsWith('joue') || m.etat === 'boude') {   // l'accordéon, en attendant sa planche
    const s = Math.sin(performance.now() / (m.etat === 'boude' ? 400 : 160)) * 7;
    cx.fillStyle = '#c8342a'; cx.strokeStyle = '#4a2a18'; cx.lineWidth = 3;
    cx.fillRect(m.x - 34 - s / 2, m.y - 92, 22, 36); cx.strokeRect(m.x - 34 - s / 2, m.y - 92, 22, 36);
    cx.fillRect(m.x + 12 + s / 2, m.y - 92, 22, 36); cx.strokeRect(m.x + 12 + s / 2, m.y - 92, 22, 36);
    cx.fillStyle = '#f6ecd6'; cx.fillRect(m.x - 12 - s / 2, m.y - 88, 24 + s, 28); cx.strokeRect(m.x - 12 - s / 2, m.y - 88, 24 + s, 28);
    cx.strokeStyle = '#8a6a4a'; for (let i = 1; i < 4; i++) { const x = m.x - 12 - s / 2 + i * (24 + s) / 4; cx.beginPath(); cx.moveTo(x, m.y - 88); cx.lineTo(x, m.y - 60); cx.stroke(); }
  }
  if (m.etat === 'boude') texte('Hmpf…', m.x, m.y - 175, 20, '#6b4a2b');
}

// musique de l'accordéon : synthèse Web Audio (deux scies désaccordées, trémolo), une tarentelle en boucle
let MUS = null;
function musique(on, faux) {
  if (!on) { if (MUS) { MUS.stop = true; MUS.g.gain.setTargetAtTime(0, AC.currentTime, .3); } MUS = null; return; }
  if (!AC || MUS) return;
  const g = AC.createGain(); g.gain.value = 0; g.connect(AC.destination); g.gain.setTargetAtTime(faux ? .05 : .07, AC.currentTime, .4);
  const filtre = AC.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 2200; filtre.connect(g);
  MUS = { g, stop: false };
  const air = faux ? [57, 56, 57, 0, 55, 54, 55, 0, 52, 51, 52, 0, 50, 0, 48, 0]
    : [69, 71, 72, 69, 76, 0, 76, 74, 72, 74, 76, 72, 71, 0, 67, 0, 69, 71, 72, 69, 77, 0, 77, 76, 74, 72, 71, 74, 72, 0, 69, 0];
  const basse = faux ? [45, 0, 0, 0] : [45, 52, 40, 52];
  const noire = faux ? .38 : .155; let i = 0, t0 = AC.currentTime + .1; const mus = MUS;
  const note = (n, t, d, v) => { if (!n) return; const f = 440 * Math.pow(2, (n - 69) / 12) * (faux ? 1 + (Math.random() - .5) * .03 : 1);
    for (const det of [-4, 4]) { const o = AC.createOscillator(), e = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .02); e.gain.setValueAtTime(v, t + d * .8); e.gain.linearRampToValueAtTime(0, t + d);
      o.connect(e); e.connect(filtre); o.start(t); o.stop(t + d + .05); } };
  (function prog() {
    if (mus.stop) return;
    while (t0 < AC.currentTime + .5) { note(air[i % air.length], t0, noire * .95, .5); if (i % 2 === 0) note(basse[(i / 2) % basse.length], t0, noire * .9, .35); t0 += noire; i++; }
    setTimeout(prog, 150);
  })();
}
// pluie : bruit blanc filtré
let PLUIE = null;
function pluieSon(on) {
  if (!AC) return;
  if (!on) { if (PLUIE) { const p = PLUIE; p.g.gain.setTargetAtTime(0, AC.currentTime, .8); setTimeout(() => p.s.stop(), 4000); PLUIE = null; } return; }
  const n = AC.sampleRate * 2, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = AC.createBufferSource(); s.buffer = b; s.loop = true;
  const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = .6;
  const g = AC.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(.09, AC.currentTime, 1.2);
  s.connect(f); f.connect(g); g.connect(AC.destination); s.start(); PLUIE = { s, g };
}
function dessinePluie(ms) {   // en coordonnées d'écran
  const e = EVT && EVT.id === 'pluie' ? Math.min(1, EVT.t / 3, (EVT.dur - EVT.t) / 3) : 0; if (e <= 0) return;
  const seuil = (SEUIL_RUE - cam.y) * zoom;
  const debut = seuil - 135 * zoom, fin = seuil + 15 * zoom;
  if (debut >= vh) return;
  const voile = (r, g, b, opacite) => {
    const degradé = cx.createLinearGradient(0, debut, 0, fin);
    degradé.addColorStop(0, `rgba(${r},${g},${b},0)`);
    degradé.addColorStop(1, `rgba(${r},${g},${b},${opacite * e})`);
    return degradé;
  };
  cx.save();
  cx.fillStyle = voile(40, 60, 90, .26);
  cx.fillRect(0, Math.max(0, debut), vw, vh - Math.max(0, debut));
  cx.strokeStyle = voile(215, 228, 248, .7);
  cx.lineWidth = 2; cx.beginPath();
  const t = ms / 1000;
  for (let i = 0; i < 130; i++) { const x = ((i * 97.3 + t * 140) % (vw + 60)) - 30, y = ((i * 211.7 + t * 900) % (vh + 40)) - 20; cx.moveTo(x, y); cx.lineTo(x - 5, y + 18); }
  cx.stroke(); cx.restore();
}

/* ---------------- dessin ---------------- */
function obj(n, x, y, l, alpha = 1) { const i = IMG[n]; if (!i) return; if (!l) l = META.objets[n].l; const h = l * i.height / i.width; cx.globalAlpha = alpha; cx.drawImage(i, x - l / 2, y - h, l, h); cx.globalAlpha = 1; }
function dessineClientAssis(c, ms) {
  const { siege, x, y } = c.place;
  const parisien = PARISIENS[c.nom];
  if (parisien) {
    dessineParisien(parisien.assis[siege.vue], x, y, siege.miroir, 0, parisien.img && IMG[parisien.img]);
    return;
  }
  const vues = ASSIS[c.nom];
  if (!vues || !IMG.assis) return;
  const images = vues[siege.vue] || vues.dos;
  const mange = c.etat === 'mange';
  const [sx, sy, w, h, ax, ay] = images[mange && Math.floor(ms / 740 + x * .02) % 3 !== 0 ? 1 : 0];
  cx.save();
  cx.translate(x, y);
  if (siege.miroir) cx.scale(-1, 1);
  cx.drawImage(IMG.assis, sx, sy, w, h, -ax, -ay, w, h);
  cx.restore();
}
function coucheTable(t, modele, points) {
  const img = IMG[modele.img];
  if (!img) return;
  const e = modele.largeur / img.width, x = t.x - modele.largeur / 2, y = t.y - img.height * e;
  cx.beginPath();
  points.forEach(([px, py], i) => { if (i) cx.lineTo(x + px * e, y + py * e); else cx.moveTo(x + px * e, y + py * e); });
  cx.closePath();
  cx.clip();
}
const DOSSIER_TRATTORIA = [[139,273],[147,263],[158,262],[170,264],[185,258],[214,257],[240,264],[246,261],
  [258,266],[263,279],[258,310],[252,349],[256,398],[254,414],[240,419],[230,412],[226,381],
  [174,381],[170,407],[160,417],[146,416],[140,410],[145,377],[144,335]];
const NAPPE_TRATTORIA = [[94,96],[128,93],[157,95],[178,82],[219,84],[241,94],[292,94],[307,110],
  [323,185],[322,223],[318,275],[306,292],[268,291],[259,273],[242,265],[150,265],[139,287],[82,295],[75,274],[80,210]];
const DESSUS_TABLE = {
  formica: [[10,73],[35,14],[267,11],[291,74]],
  bistrot: [[166,128],[187,81],[237,64],[310,60],[376,75],[400,118],[380,157],[330,170],[217,169],[179,148]],
  trattoria: [[99,99],[296,100],[317,221],[82,221]],
  terrasse: [[120,266],[142,243],[223,232],[260,237],[280,254],[282,282],[246,299],[167,302],[135,285]],
};
function redessineMeuble(t, modele, contour) {
  cx.save();
  coucheTable(t, modele, contour);
  obj(modele.img, t.x, t.y, modele.largeur);
  cx.restore();
}

function dessineParisien([sx, sy, w, h, ax, ay], x, y, miroir = false, pas = 0, img = IMG['clients-paris']) {
  cx.save();
  cx.translate(x, y - pas);
  if (miroir) cx.scale(-1, 1);
  cx.drawImage(img, sx, sy, w, h, -ax, -ay, w, h);
  cx.restore();
}
function perso(nom, x, y, ligne, col, echelle = 1) {
  const parisien = PARISIENS[nom];
  if (parisien) {
    const profil = ligne !== 0 && ligne !== 4;
    const pose = profil ? (col === 2 ? 'pas2' : 'pas1') : (ligne === 4 ? 'dos' : 'face');
    dessineParisien(parisien.debout[pose], x, y, ligne > 4, col && !profil ? 2 : 0, parisien.img && IMG[parisien.img]);
    return;
  }
  const m = META.persos[nom], i = IMG[nom];
  if (!i || !m) return;
  const s = echelle / m.d;
  cx.drawImage(i, col * m.w, ligne * m.h, m.w, m.h, x - m.ax * s, y - m.ay * s, m.w * s, m.h * s);
}
const clientEnMagie = () => clients.find(c => c.etat === 'mange' && c.tourMagie && c.t < 7.5 && dist(heros, c.place) < 510);
function bulleDialogue(phrase, px, py) {
  const x = (px - cam.x) * zoom, y = (py - cam.y) * zoom;
  if (x < 0 || x > vw || y > vh) return;
  cx.save();
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx.font = 'bold 15px Georgia, serif';
  const largeur = cx.measureText(phrase).width + 25;
  const gauche = Math.max(8, Math.min(x - largeur / 2, vw - largeur - 8));
  const haut = Math.max(62, y - 35), pointe = Math.max(gauche + 10, Math.min(x, gauche + largeur - 10));
  cx.fillStyle = '#fbf1de'; cx.strokeStyle = '#6b3e22'; cx.lineWidth = 2; cx.lineJoin = 'round';
  cx.beginPath(); cx.roundRect(gauche, haut, largeur, 30, 8); cx.fill(); cx.stroke();
  cx.beginPath(); cx.moveTo(pointe - 6, haut + 29); cx.lineTo(pointe, haut + 37); cx.lineTo(pointe + 6, haut + 29); cx.fill(); cx.stroke();
  cx.fillStyle = '#4a2a18'; cx.textAlign = 'center';
  cx.fillText(phrase, gauche + largeur / 2, haut + 20);
  cx.restore();
}
const PAS = [1, 2, 3, 2];
const cadre = a => a.bouge ? PAS[Math.floor(a.pas * 8) % 4] : 0;
function ombre(x, y, r) { cx.fillStyle = 'rgba(40,20,10,.22)'; cx.beginPath(); cx.ellipse(x, y - 2, r, r * .38, 0, 0, Math.PI * 2); cx.fill(); }
function anneau(x, y, frac, coul) {
  cx.lineWidth = 9; cx.strokeStyle = 'rgba(40,20,10,.35)'; cx.beginPath(); cx.arc(x, y, 22, 0, Math.PI * 2); cx.stroke();
  cx.strokeStyle = coul; cx.beginPath(); cx.arc(x, y, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, frac)); cx.stroke();
}
function texte(t, x, y, taille = 26, couleur = '#4a2a18', contour = '#fbf1de') { cx.font = `bold ${taille}px Georgia, serif`; cx.textAlign = 'center'; cx.lineJoin = 'round'; cx.lineWidth = 6; cx.strokeStyle = contour; cx.strokeText(t, x, y); cx.fillStyle = couleur; cx.fillText(t, x, y); }
// pizzas dessinées (en attendant des icônes) : chaque recette se reconnaît d'un coup d'œil
function pizzaIcone(g, x, y, r, k, cru) {
  const im = cru ? (k !== 'calzone' && k !== 'mamma' && IMG['pate-crue']) : IMG['p-' + k];
  if (im) { const s = 2.1 * r / Math.max(im.width, im.height); g.drawImage(im, x - im.width * s / 2, y - im.height * s / 2, im.width * s, im.height * s); if (cru) garnitureCrue(g, x, y, r, k); return; }
  g.save(); g.translate(x, y);
  if (k === 'mamma') {   // en cœur
    const coeur = rr => { g.beginPath(); g.moveTo(0, rr * .9); g.bezierCurveTo(-rr * 1.3, rr * .1, -rr * .8, -rr * 1, 0, -rr * .45); g.bezierCurveTo(rr * .8, -rr * 1, rr * 1.3, rr * .1, 0, rr * .9); g.closePath(); };
    g.fillStyle = cru ? '#f2dcae' : '#e0a957'; g.strokeStyle = '#7a4a22'; g.lineWidth = r * .08; coeur(r); g.fill(); g.stroke();
    g.fillStyle = '#c8342a'; coeur(r * .78); g.fill();
    g.fillStyle = '#fbf6e6'; for (const [px, py] of [[-.3, -.25], [.3, -.25], [0, .2], [-.15, .05], [.15, .05]]) { g.beginPath(); g.arc(px * r, py * r, r * .12, 0, Math.PI * 2); g.fill(); }
    g.fillStyle = '#3f8a35'; for (const [px, py] of [[0, -.1], [-.35, .0], [.35, .0]]) { g.beginPath(); g.ellipse(px * r, py * r, r * .08, r * .05, .6, 0, Math.PI * 2); g.fill(); }
    if (cru) { g.fillStyle = 'rgba(255,255,255,.28)'; coeur(r); g.fill(); } g.restore(); return; }
  if (k === 'calzone') { g.fillStyle = cru ? '#f2dcae' : '#dfa45a'; g.strokeStyle = '#7a4a22'; g.lineWidth = r * .08; g.beginPath(); g.arc(0, r * .15, r * .9, Math.PI, 0); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = cru ? '#e8cfa0' : '#c98a42'; for (let i = -3; i <= 3; i++) { g.beginPath(); g.arc(i * r * .25, r * .15, r * .07, 0, Math.PI * 2); g.fill(); } g.restore(); return; }
  if (cru) { g.fillStyle = '#efd8a8'; g.strokeStyle = '#b8915e'; g.lineWidth = r * .06; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); g.stroke(); }
  else { g.fillStyle = '#e0a957'; g.strokeStyle = '#7a4a22'; g.lineWidth = r * .08; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#6b3a1a'; for (let i = 0; i < 9; i++) { const a = i * .7 + .3; g.globalAlpha = .55; g.beginPath(); g.arc(Math.cos(a) * r * .89, Math.sin(a) * r * .89, r * (.05 + (i % 3) * .02), 0, Math.PI * 2); g.fill(); } g.globalAlpha = 1; }
  g.fillStyle = k === 'quattro' ? '#f6e7b8' : cru ? '#e0533f' : '#c8342a'; g.beginPath(); g.arc(0, 0, r * (cru ? .66 : .78), 0, Math.PI * 2); g.fill();
  const pts = n => Array.from({ length: n }, (_, i) => [Math.cos(i * 2.4 + 1) * r * (.25 + .4 * ((i * 37) % 10) / 10), Math.sin(i * 2.4 + 1) * r * (.25 + .4 * ((i * 53) % 10) / 10)]);
  const rond = (c, rr, n) => { g.fillStyle = c; for (const [px, py] of pts(n)) { g.beginPath(); g.arc(px, py, rr, 0, Math.PI * 2); g.fill(); } };
  if (k === 'margherita') { rond('#fbf6e6', r * .17, 5); rond('#3f8a35', r * .07, 4); }
  if (k === 'marinara') { rond('#f3eed8', r * .06, 8); rond('#5c7a30', r * .04, 10); }
  if (k === 'napoletana') { rond('#fbf6e6', r * .14, 4); g.strokeStyle = '#7b5a48'; g.lineWidth = r * .07; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(Math.cos(i * 1.6) * r * .5, Math.sin(i * 1.6) * r * .5); g.lineTo(Math.cos(i * 1.6) * r * .2, Math.sin(i * 1.6 + .3) * r * .2); g.stroke(); } rond('#1d1a18', r * .07, 5); }
  if (k === 'diavola') { rond('#8e1f1a', r * .16, 6); rond('#f0d08a', r * .05, 5); }
  if (k === 'quattro') { const C = ['#fff3cc', '#f2d27a', '#e8e0c8', '#d8b860']; for (let i = 0; i < 4; i++) { g.fillStyle = C[i]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * .74, i * Math.PI / 2, (i + 1) * Math.PI / 2); g.fill(); } rond('#7aa0d0', r * .04, 4); }
  if (k === 'montanara') { g.fillStyle = 'rgba(255,220,140,.35)'; g.beginPath(); g.arc(0, 0, r * .9, 0, Math.PI * 2); g.fill(); rond('#f4eed6', r * .1, 7); rond('#3f8a35', r * .06, 3); }
  if (k === 'nerano') { g.fillStyle = '#f2e6bf'; g.beginPath(); g.arc(0, 0, r * (cru ? .66 : .78), 0, Math.PI * 2); g.fill(); for (const [px, py] of pts(6)) { g.fillStyle = '#7fa64a'; g.beginPath(); g.arc(px, py, r * .14, 0, Math.PI * 2); g.fill(); g.fillStyle = '#d9e8a8'; g.beginPath(); g.arc(px, py, r * .08, 0, Math.PI * 2); g.fill(); } }
  if (k === 'scarpariello') { rond('#e8443a', r * .12, 7); rond('#f6efd8', r * .05, 8); }
  if (cru) { g.fillStyle = 'rgba(255,255,255,.85)'; for (let i = 0; i < 14; i++) { const a = i * 2.1, d = r * (.74 + (i % 3) * .08); g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, r * .035, 0, Math.PI * 2); g.fill(); } }
  g.restore();
}
// garniture crue posée sur la pâte (avant le four) : morceaux nets, cernés comme le reste des dessins
function garnitureCrue(g, x, y, r, k) {
  g.save(); g.translate(x, y);
  const R = r * .8, trait = '#4a2a18';
  const P = (n, dec = 0) => Array.from({ length: n }, (_, i) => { const a = i * 2.39996 + dec, d = R * Math.sqrt(.06 + .9 * (((i * 7 + 3) % 10) / 10)); return [Math.cos(a) * d, Math.sin(a) * d]; });
  const base = c => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, r * .8, 0, Math.PI * 2); g.fill(); };
  const morceau = (c, t, n, dec, forme) => { for (const [px, py] of P(n, dec)) { g.fillStyle = c; g.strokeStyle = trait; g.lineWidth = Math.max(.6, r * .025); g.beginPath();
    if (forme === 'carre') g.roundRect(px - t, py - t * .8, t * 2, t * 1.6, t * .4); else if (forme === 'lamelle') g.ellipse(px, py, t * 1.4, t * .45, px, 0, Math.PI * 2); else g.arc(px, py, t, 0, Math.PI * 2);
    g.fill(); g.stroke(); } };
  const feuille = (n, dec) => { for (const [px, py] of P(n, dec)) { g.fillStyle = '#3f8a35'; g.strokeStyle = trait; g.lineWidth = Math.max(.6, r * .025); g.beginPath(); g.ellipse(px, py, r * .17, r * .09, px + py, 0, Math.PI * 2); g.fill(); g.stroke(); } };
  const brins = (c, n, dec) => { g.strokeStyle = c; g.lineWidth = Math.max(.8, r * .055); g.lineCap = 'round'; for (const [px, py] of P(n, dec)) { g.beginPath(); g.moveTo(px - r * .13, py - r * .05); g.lineTo(px + r * .13, py + r * .05); g.stroke(); } };
  const moz = (n, dec = 0) => morceau('#fbf8ee', r * .15, n, dec, 'carre');
  if (k === 'margherita') { moz(6); feuille(3, 1); }
  else if (k === 'marinara') { morceau('#f4efdc', r * 0.096, 7, 0, 'lamelle'); brins('#5c7a30', 8, 2); }
  else if (k === 'napoletana') { moz(4); morceau('#7b5a48', r * 0.123, 4, 1, 'lamelle'); morceau('#1d1a18', r * 0.079, 5, 2); }
  else if (k === 'diavola') { morceau('#b0302a', r * 0.175, 6, 0); moz(3, 3); }
  else if (k === 'quattro') { base('#f3e6c3'); moz(3); morceau('#f2d27a', r * 0.140, 3, 1, 'carre'); morceau('#e3ddc8', r * 0.123, 3, 2, 'carre'); morceau('#dfe6ee', r * 0.123, 2, 3, 'carre'); }
  else if (k === 'bianca') { base('#f1e3bd'); brins('#3f6b35', 9, 0); morceau('#fffef8', r * 0.052, 6, 2); }
  else if (k === 'funghi') { moz(3); morceau('#d9c3a0', r * 0.158, 6, 1, 'lamelle'); }
  else if (k === 'ortolana') { morceau('#6f9a3e', r * 0.149, 4, 0); morceau('#d8402e', r * 0.123, 3, 1, 'lamelle'); morceau('#5b3a6e', r * 0.140, 3, 2); }
  else if (k === 'capricciosa') { moz(2); morceau('#e8a3a0', r * 0.149, 3, 1, 'carre'); morceau('#d9c3a0', r * 0.140, 3, 2, 'lamelle'); morceau('#8aa05a', r * 0.123, 2, 3); morceau('#1d1a18', r * 0.070, 3, 4); }
  else if (k === 'prosciutto') { moz(6); }
  else if (k === 'montanara') { morceau('#f5ecd0', r * 0.123, 5, 0, 'carre'); feuille(1, 2); }
  else if (k === 'nerano') { base('#f1e3bd'); morceau('#8fb35a', r * 0.175, 6, 0); morceau('#f6eed2', r * 0.088, 4, 2, 'carre'); }
  else if (k === 'scarpariello') { morceau('#e8443a', r * 0.149, 7, 0); morceau('#fbf6e6', r * 0.052, 6, 1); }
  else moz(5);
  g.restore();
}
function pizzaPosee(x, y, r, k, froide) {
  cx.fillStyle = 'rgba(40,20,10,.28)'; cx.beginPath(); cx.ellipse(x + 2, y + r * .5, r * 1.05, r * .5, 0, 0, Math.PI * 2); cx.fill();
  cx.save(); cx.translate(x, y); cx.scale(1, .62);
  const im = froide && IMG.froide;
  if (im) { const s = 2.1 * r / Math.max(im.width, im.height); cx.drawImage(im, -im.width * s / 2, -im.height * s / 2, im.width * s, im.height * s); }
  else pizzaIcone(cx, 0, 0, r, k);
  cx.restore();
}
function bulle(x, y, frac, k, texteBulle) {
  cx.fillStyle = '#fffaf0'; cx.strokeStyle = '#4a2a18'; cx.lineWidth = 3;
  cx.beginPath(); cx.arc(x, y, 28, 0, Math.PI * 2); cx.fill(); cx.stroke(); cx.beginPath(); cx.moveTo(x - 6, y + 25); cx.lineTo(x, y + 38); cx.lineTo(x + 6, y + 25); cx.fill();
  if (k) pizzaIcone(cx, x, y, 20, k); else texte(texteBulle, x, y + 10, 26, '#3f6b35');
  if (frac !== undefined) { cx.strokeStyle = frac > .5 ? '#3f6b35' : frac > .25 ? '#d89a2a' : '#b8362a'; cx.lineWidth = 5; cx.beginPath(); cx.arc(x, y, 33, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.max(0, frac)); cx.stroke(); }
}
function marquePoste(sp, actif, t) {   // empreinte au sol : on voit où se placer
  cx.save(); cx.globalAlpha = actif ? .95 : .4 + .15 * Math.sin(t / 300);
  cx.strokeStyle = '#f2b632'; cx.lineWidth = 4; cx.setLineDash([10, 7]);
  cx.beginPath(); cx.ellipse(sp.x, sp.y - 4, 34, 13, 0, 0, Math.PI * 2); cx.stroke(); cx.restore();
}
const PETRIR_DY = 0;   // les postes du plan sont collés à la table : les mains tombent sur le plateau
function dessinePaton(x, y, largeur) {
  const im = IMG['pate-crue'];
  if (im) {
    cx.drawImage(im, x - largeur / 2, y - largeur * .29, largeur, largeur * .58);
  } else {
    cx.beginPath(); cx.ellipse(x, y, largeur / 2, largeur * .29, 0, 0, Math.PI * 2);
    cx.fillStyle = '#f1dab0'; cx.fill();
  }
}
function dessineActeur(a, temps) {
  const horsFace = RESTAURANT === 'trattoria' && PREPARATION[a.poste] && a.y <= PREPARATION[a.poste].y + 4;
  const auPlan = !horsFace && a.travail === 'petrit' && (a.nom === 'marco' || metier(a) === 'commis') && IMG[a.nom + '-travail'];
  ombre(a.x, a.y - (auPlan ? PETRIR_DY : 0), 30);
  const tr = a.travail, f4 = Math.floor(temps / 160) % 4, tv = IMG[a.nom + '-travail'];
  if (tr === 'petrit' && auPlan) { const y = a.y - PETRIR_DY; perso(a.nom + '-travail', a.x, y, 0, f4); const station = PREPARATION[a.poste]; if (station) { anneau(a.x + 62, y - 130, station.prog, '#f2b632'); if (station.recette) pizzaIcone(cx, a.x + 62, y - 130, 12, station.recette); } }
  else if (tr === 'enfourne' && tv && ['marco', 'enzo', 'rosa'].includes(a.nom)) perso(a.nom + '-travail', a.x, a.y, a.nom === 'marco' ? 1 : 0, Math.min(3, Math.floor(a.tTravail / R.enfourner * 4)));
  else if (tr === 'encaisse' && tv && (a.nom === 'marco' || metier(a) === 'caissier')) { perso(a.nom + '-travail', a.x, a.y, a.nom === 'marco' ? 2 : 0, f4); if (FILE[0]) anneau(a.x, a.y - 185, FILE[0].t / tEncaissement(a), '#3f6b35'); }
  else {
    const plateau = a.tient && a.tient.k === 'pizza' && META.persos[a.nom]?.cols >= 8 && (a.nom === 'marco' || metier(a) === 'serveuse');
    perso(a.nom, a.x, a.y, a.dir, (plateau ? 4 : 0) + cadre(a));
    if (RESTAURANT === 'trattoria' && a.tient?.k === 'pate' && metier(a) === 'commis') dessinePaton(a.x + (a.dir > 4 ? -15 : 15), a.y - 72, 39);
    else if (a.tient) pizzaIcone(cx, a.x + (plateau ? 0 : 26), a.y - (plateau ? 178 : 72), plateau ? 15 : 22, a.tient.r, a.tient.k === 'pate');
    if (tr === 'encaisse' && FILE[0]) anneau(a.x, a.y - 185, FILE[0].t / tEncaissement(a), '#3f6b35');
  }
  if (horsFace && tr === 'petrit') {
    const station = PREPARATION[a.poste];
    anneau(a.x, a.y - 142, station.prog, '#f2b632');
  }
  if (a.distrait) texte('?', a.x + 30, a.y - 160, 40, '#b8362a');
}
const NOM_AFF = { lino: 'Lino', enzo: 'Enzo', rosa: 'Rosa', giulia: 'Giulia', toni: 'Toni', albert: 'Albert', lucia: 'Lucia', paulette: 'Paulette', momo: 'Momo', josette: 'Josette' };
let fondOuvert;
function decorInterieur() {
  const ancien = IMG['fond-n1'], neuf = IMG['fond-n1b'];
  if (RESTAURANT === 'trattoria' && IMG['trattoria-olive']) return IMG['trattoria-olive'];
  if (!a_('cloison') || !neuf) return ancien;
  if (a_('renovation') || !ancien) return neuf;
  if (!fondOuvert) {
    const c = document.createElement('canvas'); c.width = W; c.height = H_FOND;
    const g = c.getContext('2d');
    g.drawImage(neuf, 0, 0, W, H_FOND);
    g.fillStyle = 'rgba(126,85,42,.22)'; g.fillRect(541, 95, 490, 1430);
    const sx = ancien.width / W, sy = ancien.height / H_FOND;
    g.drawImage(ancien, 0, 0, 527 * sx, 1525 * sy, 0, 0, 527, 1525);
    for (let x = 527; x < 547; x += 2) {
      g.globalAlpha = (547 - x) / 20;
      g.drawImage(ancien, x * sx, 0, 2 * sx, 1525 * sy, x, 0, 2, 1525);
    }
    g.globalAlpha = 1;
    fondOuvert = c;
  }
  return fondOuvert;
}
// Les coordonnées d'un mur latéral sont sa profondeur au sol et la hauteur au-dessus du sol.
const MURS_LATERAUX = {
  gauche: { pied: 108, biais: -.34, joint: 614, fin: 1517 },
  droite: { pied: 977, biais: .34, joint: 614, fin: 1517 },
};
const HAUTEUR_PROJETEE = .62;
function pointSurMur(m, profondeur, hauteur) {
  return { x: m.pied + hauteur * m.biais, y: profondeur - hauteur * HAUTEUR_PROJETEE };
}
function placeSurMur(g, m, profondeur, hauteur) {
  const p = pointSurMur(m, profondeur, hauteur);
  // L'axe horizontal de l'objet suit la profondeur. L'autre descend le long du mur.
  g.transform(0, 1, -m.biais, HAUTEUR_PROJETEE, p.x, p.y);
}
function surfaceMur(g, mur, debut, fin, bas, haut) {
  g.beginPath();
  const sommets = [[debut, haut], [fin, haut], [fin, bas], [debut, bas]];
  sommets.forEach(([p, h], i) => {
    const v = pointSurMur(mur, p, h);
    if (i === 0) g.moveTo(v.x, v.y); else g.lineTo(v.x, v.y);
  });
  g.closePath();
}
const CACHE_SALLE = new WeakMap();
function salleAvecMurs(fond) {
  const ouverte = a_('cuisine2');
  const variantes = CACHE_SALLE.get(fond) || {};
  const id = RESTAURANT + Number(ouverte) + Number(a_('renovation'));
  if (variantes[id]) return variantes[id];
  const c = document.createElement('canvas'); c.width = largeurSalle(); c.height = H_FOND;
  const g = c.getContext('2d');
  g.drawImage(fond, 0, 0, c.width, H_FOND);
  if (fond === IMG['trattoria-olive']) { variantes[id] = c; CACHE_SALLE.set(fond, variantes); return c; }
  const renove = a_('renovation');
  repeintMur(g, fond, MURS_LATERAUX.gauche, renove);
  if (a_('cloison')) repeintMur(g, fond, MURS_LATERAUX.droite, renove);
  fenetreDeParis(g);
  if (RESTAURANT === 'trattoria' && IMG['sol-lilas']) {
    g.drawImage(IMG['sol-lilas'], 110, 622, 867, 898);
  }
  if (ouverte) {
    // Raccorde les carreaux à l’ancien mur bas sans recouvrir le sol d’origine.
    const raccord = document.createElement('canvas'); raccord.width = 520; raccord.height = 197;
    const rg = raccord.getContext('2d');
    rg.drawImage(fond, 566, 441, 434, 197, 0, 0, 520, 197);
    rg.globalCompositeOperation = 'destination-in';
    const lisiere = rg.createLinearGradient(0, 0, 0, 197);
    lisiere.addColorStop(0, 'transparent'); lisiere.addColorStop(.11, '#000');
    lisiere.addColorStop(.9, '#000'); lisiere.addColorStop(1, 'transparent');
    rg.fillStyle = lisiere; rg.fillRect(0, 0, 520, 197);
    g.save();
    g.beginPath(); g.moveTo(98, 441); g.lineTo(566, 441); g.lineTo(566, 638);
    g.lineTo(120, 638); g.lineTo(98, 524); g.closePath(); g.clip();
    g.drawImage(raccord, 98, 441);
    g.restore();
    g.drawImage(fond, 505, 318, 24, 171, 530, 318, 22, 171);
  }
  variantes[id] = c; CACHE_SALLE.set(fond, variantes);
  return c;
}
function repeintMur(g, fond, mur, renove) {
  const gauche = mur.biais < 0;
  const x = gauche ? 23 : 977, largeur = gauche ? 87 : 80;
  const sx = fond.width / W, sy = fond.height / H_FOND;
  g.save();
  // On reprend la matière d'une zone intacte du même mur pour effacer les anciens raccords.
  g.beginPath(); g.rect(x, mur.joint - 8, largeur, mur.fin - mur.joint + 8); g.clip();
  const m = g.createLinearGradient(x, 0, x + largeur, 0);
  m.addColorStop(0, renove ? '#bcb09a' : '#a58759');
  m.addColorStop(.55, renove ? '#ddd0b6' : '#c1a477');
  m.addColorStop(1, renove ? '#b9a991' : '#9d8059');
  g.fillStyle = m; g.fillRect(x, mur.joint - 8, largeur, mur.fin - mur.joint + 8);
  for (let y = mur.joint - 8; y < mur.fin; y += 137) {
    g.save();
    if (Math.round((y - mur.joint + 8) / 137) % 2) { g.translate(0, 2 * y + 137); g.scale(1, -1); }
    g.globalAlpha = .68;
    g.drawImage(fond, (gauche ? 34 : 986) * sx, 647 * sy, 62 * sx, 97 * sy, x, y, largeur, 138);
    g.restore();
  }

  const hauteur = 88;
  const debut = mur.joint, fin = mur.fin;
  g.save();
  placeSurMur(g, mur, debut, hauteur);
  const longueur = fin - debut + hauteur * HAUTEUR_PROJETEE;
  const teinte = g.createLinearGradient(0, 0, 0, hauteur);
  teinte.addColorStop(0, renove ? '#a2a27a' : '#888265');
  teinte.addColorStop(.26, renove ? '#73805e' : '#655e44');
  teinte.addColorStop(1, renove ? '#687153' : '#514d37');
  g.fillStyle = teinte; g.fillRect(0, 0, longueur, hauteur);
  const largeurLame = 22;
  for (let p = 0, i = 0; p < longueur; p += largeurLame, i++) {
    g.fillStyle = i % 3 === 1 ? 'rgba(255,244,198,.095)' : 'rgba(36,30,18,.09)';
    g.fillRect(p, 8, largeurLame - 1, hauteur - 13);
    g.fillStyle = 'rgba(45,40,25,.33)'; g.fillRect(p, 8, 1.5, hauteur - 13);
    g.fillStyle = 'rgba(255,242,199,.065)'; g.fillRect(p + 5, 14, 1, hauteur - 24);
  }
  g.fillStyle = renove ? '#737a58' : '#6b6045'; g.fillRect(0, 0, longueur, 8);
  g.fillStyle = renove ? '#aaa382' : '#a09067'; g.fillRect(0, 0, longueur, 2.5);
  g.fillStyle = 'rgba(43,35,19,.35)'; g.fillRect(0, hauteur - 5, longueur, 5);
  g.restore();

  // Le pied du mur se fond sur deux pixels dans le sol d'origine.
  g.fillStyle = 'rgba(49,33,16,.21)'; g.fillRect(gauche ? mur.pied - 1 : mur.pied, debut, 2, fin - debut);
  g.restore();
}
function fenetreDeParis(g) {
  const mur = MURS_LATERAUX.gauche, debut = 924, fin = 1153, bas = 104, haut = 229;
  const proche = pointSurMur(mur, fin, bas), loin = pointSurMur(mur, debut, haut);
  g.save();
  surfaceMur(g, mur, debut - 7, fin + 9, bas - 8, haut + 7);
  g.fillStyle = 'rgba(48,33,21,.34)'; g.fill();
  surfaceMur(g, mur, debut, fin, bas, haut); g.clip();
  const ciel = g.createLinearGradient(0, loin.y, 0, proche.y);
  ciel.addColorStop(0, '#d6dfe0'); ciel.addColorStop(1, '#d3b797');
  g.fillStyle = ciel; g.fillRect(loin.x - 1, loin.y - 1, proche.x - loin.x + 2, proche.y - loin.y + 2);
  // La ville conserve ses verticales : seul le cadre est projeté sur le mur.
  if (IMG.accueil) g.drawImage(IMG.accueil, 865, 691, 168, 302, loin.x - 4, loin.y + 23, proche.x - loin.x + 8, proche.y - loin.y - 40);
  g.fillStyle = 'rgba(241,222,177,.13)'; g.fillRect(loin.x, loin.y, proche.x - loin.x, proche.y - loin.y);
  g.restore();

  g.save();
  placeSurMur(g, mur, debut, haut);
  const largeur = fin - debut, hauteur = haut - bas;
  g.shadowColor = 'rgba(43,33,20,.25)'; g.shadowOffsetX = 1.2; g.shadowOffsetY = 2;
  g.strokeStyle = '#665537'; g.lineWidth = 8; g.strokeRect(0, 0, largeur, hauteur);
  g.beginPath(); g.moveTo(largeur * .49, 0); g.lineTo(largeur * .49, hauteur);
  g.moveTo(0, hauteur * .49); g.lineTo(largeur, hauteur * .49); g.stroke();
  g.shadowColor = 'transparent';
  g.strokeStyle = '#a08a60'; g.lineWidth = 2; g.strokeRect(1, 1, largeur - 2, hauteur - 2);
  g.fillStyle = '#85704b'; g.fillRect(-6, hauteur - 2, largeur + 12, 9);
  g.restore();
}
const rueCache = new WeakMap();
function paveRue(fond) {
  const cache = rueCache.get(fond);
  if (cache) return cache;
  {
    const c = document.createElement('canvas'); c.width = W; c.height = H - H_FOND;
    const g = c.getContext('2d');
    const sy = fond.height / H_FOND;
    const pave = (y, h) => {
      const rang = 51;
      g.save(); g.beginPath(); g.rect(0, y, W, h); g.clip();
      for (let dy = 0, i = 0; dy < h; dy += rang, i++) {
        const d = (i * 73 + 23) % 157, x = d * fond.width / W;
        g.drawImage(fond, x, 1871 * sy, fond.width - x, 49 * sy, 0, y + dy, W - d, rang);
        g.drawImage(fond, 0, 1871 * sy, x, 49 * sy, W - d, y + dy, d, rang);
        if (i % 2) { g.fillStyle = 'rgba(177,145,98,.12)'; g.fillRect(0, y + dy, W, rang); }
      }
      g.restore();
    };
    pave(0, 258);
    const chaussée = g.createLinearGradient(0, 252, 0, 595);
    chaussée.addColorStop(0, '#5d5547'); chaussée.addColorStop(.47, '#746b5c'); chaussée.addColorStop(1, '#625a4c');
    g.fillStyle = chaussée; g.fillRect(0, 252, W, 349);
    for (let i = 0; i < 4400; i++) {
      const x = (i * 43.51) % W, y = 260 + (i * 67.97) % 333;
      g.fillStyle = i % 2 ? 'rgba(236,215,173,.075)' : 'rgba(42,32,25,.1)';
      g.fillRect(x, y, 1 + (i % 3), 1.4);
    }
    g.fillStyle = '#b09a76'; g.fillRect(0, 248, W, 11); g.fillRect(0, 590, W, 12);
    g.fillStyle = '#958163'; g.fillRect(0, 245, W, 4); g.fillRect(0, 602, W, 3);
    for (let x = 12; x < W; x += 85) { g.fillRect(x, 249, 3, 10); g.fillRect(x, 592, 3, 10); }
    g.fillStyle = 'rgba(240,219,179,.37)';
    for (let y = 275; y < 570; y += 43) g.fillRect(746, y, 133, 18);
    pave(604, 186);
    rueCache.set(fond, c);
    return c;
  }
}
function dessineRueContinue() {
  const fond = IMG['fond-n1b'] || IMG['fond-n1'];
  const pavage = paveRue(fond);
  cx.save();
  cx.beginPath(); cx.rect(0, SEUIL_RUE, LARGEUR_QUARTIER, H - SEUIL_RUE); cx.clip();
  // Le même pavage passe sous les deux seuils et sous tous les commerces.
  for (let x = 0; x < LARGEUR_QUARTIER; x += W) {
    cx.drawImage(fond, 0, 1871, fond.width, 49, x, SEUIL_RUE, W, H_FOND - SEUIL_RUE);
    cx.drawImage(pavage, x, H_FOND);
  }
  cx.restore();
}
function dessineAbatJour() {
  const x = 334, y = 191;
  const clair = cx.createLinearGradient(x - 40, 0, x + 40, 0);
  clair.addColorStop(0, '#bdb3a0'); clair.addColorStop(.4, '#fffaf0'); clair.addColorStop(1, '#d7cdb9');
  cx.fillStyle = '#735642'; cx.fillRect(x - 3, y - 64, 6, 53);
  cx.beginPath();
  cx.moveTo(x - 14, y - 25); cx.quadraticCurveTo(x, y - 31, x + 14, y - 25);
  cx.lineTo(x + 42, y + 22); cx.ellipse(x, y + 22, 42, 9, 0, 0, Math.PI);
  cx.closePath(); cx.fillStyle = clair; cx.fill(); cx.strokeStyle = '#8c7d66'; cx.lineWidth = 2; cx.stroke();
  cx.fillStyle = '#fff7de'; cx.beginPath(); cx.ellipse(x, y + 22, 40, 7, 0, 0, Math.PI * 2); cx.fill();
}
function dessineEnseigne() {
  const e = ENSEIGNES[S.enseigne?.style] || ENSEIGNES.email;
  const nom = S.enseigne?.nom || nomRestaurant();
  if (RESTAURANT === 'trattoria' && IMG['trattoria-olive']) {
    cx.font = 'bold 29px Georgia, serif'; cx.textAlign = 'center';
    cx.fillStyle = '#374331'; cx.fillText(nom, 710, 1588, 880);
    return;
  }
  const x = 300, y = 1541, l = RESTAURANT === 'trattoria' ? 560 : a_('cloison') ? 398 : 333, h = 63;
  cx.fillStyle = 'rgba(40,23,11,.33)'; cx.beginPath(); cx.roundRect(x - l / 2 + 3, y + 7, l, h, 5); cx.fill();
  cx.fillStyle = e.fond; cx.strokeStyle = e.bord; cx.lineWidth = 5;
  cx.beginPath(); cx.roundRect(x - l / 2, y, l, h, 5); cx.fill(); cx.stroke();
  cx.strokeStyle = e.bord; cx.lineWidth = 1.1; cx.strokeRect(x - l / 2 + 8, y + 7, l - 16, h - 14);
  cx.fillStyle = e.texte; cx.font = 'bold 12px Georgia, serif'; cx.textAlign = 'center'; cx.fillText('P I Z Z E R I A', x, y + 22);
  cx.font = 'bold 26px Georgia, serif'; cx.fillText(nom, x, y + 49, l - 37);
}
function dessineArdoise(x, y, fixee = false, alpha = 1) {
  if (!fixee) {
    cx.strokeStyle = '#68482d'; cx.lineWidth = 6; cx.beginPath();
    cx.moveTo(x - 35, y); cx.lineTo(x - 28, y - 52);
    cx.moveTo(x + 35, y); cx.lineTo(x + 28, y - 52); cx.stroke();
    y -= 18;
  }
  obj('ardoise', x, y, 104, alpha);
  texte('PIZZE', x, y - 46, 16, '#fbf1de', '#2f3a33');
  texte('dès 8 F', x, y - 27, 14, '#fbf1de', '#2f3a33');
}
function dessinePasse() {
  const { x, y, largeur, profondeur } = COMPTOIR_PASSE;
  const l = largeur / 2;
  cx.fillStyle = 'rgba(28,16,6,.26)'; cx.fillRect(x - l + 5, y + 9, largeur, 13);
  cx.fillStyle = '#543521'; cx.fillRect(x - l + 16, y + 8, 13, 43); cx.fillRect(x + l - 30, y + 8, 13, 43);
  const bois = cx.createLinearGradient(0, y - profondeur, 0, y + 11);
  bois.addColorStop(0, '#bd935b'); bois.addColorStop(.72, '#9d6d3e'); bois.addColorStop(.73, '#7b4d2b'); bois.addColorStop(1, '#634027');
  cx.fillStyle = bois; cx.strokeStyle = '#56351c'; cx.lineWidth = 3;
  cx.beginPath(); cx.moveTo(x - l + 15, y - profondeur); cx.lineTo(x + l - 15, y - profondeur);
  cx.lineTo(x + l, y - 4); cx.lineTo(x + l, y + 10); cx.lineTo(x - l, y + 10); cx.lineTo(x - l, y - 4); cx.closePath(); cx.fill(); cx.stroke();
  cx.strokeStyle = '#b98952'; cx.lineWidth = 2.2; cx.beginPath(); cx.moveTo(x - l + 6, y - 7); cx.lineTo(x + l - 6, y - 7); cx.stroke();
  peintPizzasSurPasse();
}
function dessineRetourLilas(principale) {
  const img = IMG['retour-lilas'];
  if (!img) return;
  const { x, y, largeur, hauteur, obstacles } = RETOUR_LILAS;
  const interieur = obstacles[1];
  cx.save();
  // La silhouette reste lisible lorsqu’elle passe dans la projection du plateau.
  if (principale && heros.x > obstacles[0].x1 && heros.x < interieur.x1 &&
      heros.y > interieur.y0 - 105 && heros.y < interieur.y0) {
    cx.globalAlpha = .67;
  }
  cx.drawImage(img, x - largeur / 2, y - hauteur, largeur, hauteur);
  cx.restore();
}
function profondeurActeur(a) {
  if (RESTAURANT === 'trattoria' && a.x < 826 && a.y >= 554 && a.y < RETOUR_LILAS.y) {
    return RETOUR_LILAS.y + (a.y - 553) / 1000;
  }
  return a.y;
}
function peintPizzasSurPasse() {
  const { x, y } = COMPTOIR_PASSE;
  const n = FOUR.passe.length;
  FOUR.passe.forEach((pz, i) => {
    const px = x + (i - (n - 1) / 2) * (n === 4 ? 41 : 49);
    const py = y - 24 - (n === 4 && i % 2 ? 6 : 0);
    cx.fillStyle = '#ecdfc7'; cx.strokeStyle = '#ad9375'; cx.lineWidth = 1.2;
    cx.beginPath(); cx.ellipse(px, py, 23, 15, 0, 0, Math.PI * 2); cx.fill(); cx.stroke();
    pizzaPosee(px, py - 1, n === 4 ? 18 : 20, pz.r, pz.t > 30);
  });
}

function dessineDeco(id, i, alpha = 1) {
  const crochet = CROCHETS[i], it = CATALOGUE.find(x => x.id === id);
  if (!crochet || !it || !META.objets[it.img]) return;
  if (it.id === 'ardoise-mur') { dessineArdoise(crochet.x, crochet.y, true, alpha); return; }
  const largeur = i < 4 ? META.objets[it.img].l : Math.min(115, META.objets[it.img].l);
  if (crochet.avant && a_('cuisine2')) {
    obj(it.img, i === 0 ? 305 : 535, 268, Math.min(largeur, 100), alpha);
    return;
  }
  if (crochet.lateral && IMG[it.img]) {
    const { cote, profondeur, hauteur } = crochet.lateral;
    const im = IMG[it.img];
    const l = Math.min(largeur, 114), h = Math.min(l * im.height / im.width, 142);
    cx.save();
    // Remonter le cadre depuis son crochet sans modifier le format de la planche source.
    placeSurMur(cx, MURS_LATERAUX[cote], profondeur - l / 2, hauteur + h);
    cx.globalAlpha = alpha;
    cx.drawImage(im, 0, 0, l, h);
    cx.restore();
    return;
  }
  obj(it.img, crochet.x, crochet.y, largeur, alpha);
}

// Le battant est pris dans le décor courant pour garder le bois et le vitrage de chaque façade.
const BATTANT = { x: 401, y: 1591, l: 126, h: 224 };
function dessineSeuil() {
  const { x, y, l, h } = BATTANT;
  const porte = IMG['porte-ouverte'];
  cx.fillStyle = '#403327'; cx.fillRect(x, y, l, h);
  if (porte) cx.drawImage(porte, 92, 63, 107, 218, x, y, l, h);
}
function dessineBattant(fond) {
  const { x, y, l, h } = BATTANT;
  const sx = fond.width / W, sy = fond.height / H_FOND;
  const p = porteOuverte * porteOuverte * (3 - 2 * porteOuverte);
  const angle = p * 1.42, largeur = Math.cos(angle), recul = Math.sin(angle) * 28;
  cx.save();
  cx.beginPath(); cx.rect(x, y, l, h); cx.clip();
  cx.transform(largeur, -recul / l, 0, 1, x, y);
  cx.drawImage(fond, x * sx, y * sy, l * sx, h * sy, 0, 0, l, h);
  cx.fillStyle = `rgba(35,25,15,${p * .22})`; cx.fillRect(0, 0, l, h);
  cx.strokeStyle = `rgba(40,29,19,${p * .68})`; cx.lineWidth = 2 + p * 5;
  cx.beginPath(); cx.moveTo(l - 2, 0); cx.lineTo(l - 2, h); cx.stroke();
  cx.restore();
}

function dessineClientDebout(c) {
  ombre(c.x, c.y, 26);
  perso(c.nom, c.x, c.y, c.dir, cadre(c));
  if (c.etat === 'fache') texte('Hmpf !', c.x, c.y - 165, 24, '#b8362a');
  if (c.etat === 'file') bulle(c.x, c.y - 165, 1 - c.tf / (R.patienceFile * 1.6), null, 'F');
}

function calqueSalle(temps, lh, principale, jointure) {
  const fond = decorInterieur();
  if (fond) {
    const salle = salleAvecMurs(fond);
    if (jointure) cx.drawImage(salle, 0, 0, salle.width, SEUIL_RUE, 0, 0, salle.width, SEUIL_RUE);
    else {
      cx.drawImage(salle, 0, 0);
      if (cam.y + lh > H_FOND) cx.drawImage(paveRue(fond), 0, H_FOND);
    }
    if (a_('renovation') && RESTAURANT !== 'trattoria') dessineAbatJour();
    if (fond !== IMG['trattoria-olive'] && porteOuverte > 0 && cam.y + lh > BATTANT.y) dessineSeuil();
  }
  for (const [id, i] of Object.entries(S.murs)) {
    if (!CROCHETS[i]?.avant && !CROCHETS[i]?.facade && !(pose?.it?.id === id)) dessineDeco(id, i);
  }
  if (principale) for (const [nom, zz] of Object.entries(ZONES)) for (const z of zz.r) {   // les tapis pointillés : là où Marco travaille
    if (!zoneActive(nom)) continue;
    if (nom === 'caisse' && equipe.some(e => e.poste === 'caisse') && heros.poste !== 'caisse') continue;
    const on = heros.poste === nom;
    cx.save(); cx.globalAlpha = on ? .85 : .3 + .1 * Math.sin(temps / 300); cx.strokeStyle = '#f2b632'; cx.lineWidth = 4; cx.setLineDash([10, 7]);
    cx.beginPath(); cx.roundRect(z.x0 + 6, z.y0 + 4, z.x1 - z.x0 - 12, z.y1 - z.y0 - 8, 16); cx.stroke(); cx.restore();
  }
  if (principale && RESTAURANT === 'trattoria' && PLAN.stock.length && !heros.tient) {
    const p = heros.x < DEPOT_PATE.x ? REMISE_COMMIS : RETRAIT_CUISINE;
    if (dist(heros, p) < 220) texte('Pâtons', p.x, p.y + 18, 19);
  }
  for (const ch of S.chantiers) {
    const pres = Math.hypot(heros.x - ch.x, (heros.y - ch.y) * 1.4) < 80;
    obj('case', ch.x, ch.y + 40, 170, pres ? 1 : .85);
    texte(itemMeuble(ch)?.nom || ch.type, ch.x, ch.y - 22, 24); texte(`${Math.ceil(ch.cout - ch.paye)} F`, ch.x, ch.y + 8, 28, ch.paye > 0 ? '#3f6b35' : '#b8362a');
    if (!pres || heros.bouge) texte(pres ? 'Arrête-toi pour payer' : 'Arrête-toi dessus', ch.x, ch.y + 34, 17, '#4a2a18');
  }
  const L = [];
  const cleFond = fond === IMG['trattoria-olive'] ? 'olive' : fond === fondOuvert ? 'ouvert' : fond === IMG['fond-n1b'] ? 'b' : 'a';
  const murs = fond === IMG['trattoria-olive']
    ? [{ ...MURS_AVANT[1], x1: largeurSalle(), trou: { x0: 397, x1: 569, y0: 1651, y1: 1842 } }] : MURS_AVANT;
  if (fond) for (const m of murs) if (m.nom !== 'cuisine' || RESTAURANT !== 'trattoria') L.push({ y: m.sol, f: () => {
    if (fond !== IMG['trattoria-olive'] && m.nom === 'facade' && porteOuverte > 0 && cam.y + lh > BATTANT.y) dessineBattant(fond);
    if (m.nom !== 'cuisine' || !a_('cuisine2')) cx.drawImage(murAvant(m, fond, cleFond), m.x0, m.y0);
    if (m.nom === 'facade') {
      dessineEnseigne();
      for (const [id, i] of Object.entries(S.murs)) {
        if (CROCHETS[i]?.facade && pose?.it?.id !== id) dessineDeco(id, i);
      }
    }
    if (m.nom === 'cuisine') {
      for (const [id, i] of Object.entries(S.murs)) {
        if (CROCHETS[i]?.avant && !(pose?.it?.id === id)) dessineDeco(id, i);
      }
      dessinePasse();
    }
  } });
  const reserve = tableDuJeudi();
  if (reserve) {
    L.push({ y: reserve.y + 3, f: () => {
      if (jeudi().phase === 'table') {
        obj('quai-nino', reserve.x - 100, reserve.y - 36, 61);
        if (!enService(reserve.m)) obj('quai-pardessus-assis', reserve.x + 71, reserve.y - 10, 78);
      }
      texte('Réservé', reserve.x, reserve.y - 123, 21);
    } });
  }
  if (RESTAURANT === 'trattoria' && S.epicerie?.ouverte) dessineEpicerie(L, jointure);
  if (RESTAURANT === 'trattoria') {
    L.push({ y: RETOUR_LILAS.y, f: () => {
      dessineRetourLilas(principale);
      peintPizzasSurPasse();
    } });
    L.push({ y: RETOUR_LILAS.y + .001, f: () => {
      for (let i = 0; i < PLAN.stock.length; i++) {
        dessinePaton(DEPOT_PATE.x + (i % 2 ? 17 : -16), DEPOT_PATE.y - Math.floor(i / 2) * 29, 23);
      }
    } });
  }
  for (const k of foursActifs()) {
    if (pose?.station === k) continue;
    const four = FOURS[k];
    L.push({ y: four.y, f: () => {
    const fumee = four.dedans.some(q => q.t > RECETTES[q.r].four + R.brule * .55);
    const allume = four.dedans.length > 0;
    const sprite = capacite(k) === 4 ? 'n4-four' : capacite(k) === 2 ? (allume ? 'four-allume' : 'four')
      : fumee ? 'n1-four-fumee' : allume ? 'n1-four-allume' : 'n1-four';
    if (RESTAURANT === 'trattoria') obj(allume ? 'four-lilas-chaud' : 'four-lilas', four.x, four.y, capacite(k) === 4 ? 232 : 196);
    else obj(sprite, four.x, four.y, capacite(k) > 1 ? 180 : undefined);
    four.dedans.forEach((q, i) => {
      const grand = capacite(k) === 4;
      const f = RECETTES[q.r].four, bx = four.x - (grand ? 65 : 40) + (grand ? i % 2 * 80 : 0);
      const by = four.y + 14 + (grand ? Math.floor(i / 2) : i) * 14, w = grand ? 56 : 90;
      cx.fillStyle = 'rgba(74,42,24,.55)'; cx.fillRect(bx, by, w, 9);
      if (q.t < f) { cx.fillStyle = '#f0a33a'; cx.fillRect(bx, by, w * q.t / f, 9); }
      else { const u = (q.t - f) / R.brule, cl = u > .5 && Math.floor(temps / 150) % 2; cx.fillStyle = cl ? '#fff' : u > .5 ? '#b8362a' : '#3f9b35'; cx.fillRect(bx, by, w * (1 - u), 9); }
      pizzaIcone(cx, bx - 14, by + 4, 10, q.r);
    });
    const pret = four.dedans.find(q => q.t >= RECETTES[q.r].four); if (pret) bulle(four.x, four.y - 224, undefined, pret.r);
  } });
  }
  if (a_('cuisine2') && pose?.station !== 'annexe') L.push({ y: ANNEXE.y, f: () => obj(RESTAURANT === 'trattoria' ? 'plan-lilas' : 'n3-plan', ANNEXE.x, ANNEXE.y, 160) });
  if (pose?.station !== 'plan') L.push({ y: PLAN.y, f: () => {
    obj(RESTAURANT === 'trattoria' ? 'plan-lilas' : a_('cuisine2') ? 'n3-plan' : PLAN.stock.length ? 'n1-plan-garnie' : PLAN.prog > 0 ? 'n1-plan-pate' : 'n1-plan', PLAN.x, PLAN.y, RESTAURANT === 'trattoria' ? 152 : a_('cuisine2') ? 160 : undefined);
    if (RESTAURANT === 'trattoria') return;
    const espacement = PLAN.stock.length > 3 ? 23 : 34;
    PLAN.stock.forEach((r, i) => { cx.save(); cx.translate(PLAN.x - 42 + i * espacement, PLAN.y - 122); cx.scale(1, .62); pizzaIcone(cx, 0, 0, 15, r, 1); cx.restore(); });
  } });
  L.push({ y: CAISSE.y, f: () => {
    if (RESTAURANT === 'trattoria') obj('caisse-lilas', CAISSE.x, CAISSE.y, 152);
    else {
      const modernisee = a_('caisse2') || a_('renovation');
      obj(modernisee ? 'comptoir' : 'n1-caisse', CAISSE.x, CAISSE.y, modernisee ? 136 : undefined);
    }
  } });
  if (RESTAURANT !== 'trattoria') L.push({ y: PLAN.y + 29, f: () => obj('sac-farine', PLAN.x + (a_('cuisine2') ? 55 : 71), PLAN.y + 29, 48) });
  for (const m of S.meubles) {
    if (pose?.meuble === m) continue;
    if (m.type === 'table') {
      const modele = modeleTable(m);
      L.push({ y: m.y - 60, f: () => obj(modele.img, m.x, m.y, modele.largeur) });
      continue;
    }
    L.push({ y: m.y, f: () => m.type === 'ardoise' ? dessineArdoise(m.x, m.y) : obj(itemMeuble(m)?.img || m.type, m.x, m.y) });
  }
  for (const t of TABLES) {
    const modele = modeleTable(t.m);
    if (t.modele === 'lilas2') for (const { x, y, siege } of t.places) L.push({ y: y + 42, f: () => {
      cx.save();
      cx.translate(x, y); cx.scale(siege.miroir ? -1 : 1, 1);
      obj('chaise-lilas-dos', 0, 23, 54);
      cx.restore();
    } });
    if (t.modele === 'trattoria' && t.places[0].client && ['attend', 'mange'].includes(t.places[0].client.etat)) {
      L.push({ y: t.y - 59.4, f: () => redessineMeuble(t, modele, NAPPE_TRATTORIA) });
    }
    for (const pl of t.places) {
      if (pl.client?.etat !== 'mange') continue;
      const [x, y] = pl.siege.plat;
      L.push({ y: pl.client.tourMagie === 'lapin' ? t.y + 2 : t.y - 59, f: () => {
        if (pl.client.tourMagie === 'lapin') {
          const dx = modele.places.length === 4 ? 44 : x;
          dessineParisien(ATLAS_CABARET.lapin, t.x + dx, t.y + y + 10, false, 0, IMG.cabaret);
        }
        else if (!pl.client.tourMagie && IMG[modele.img]) {
          cx.save();
          if (t.modele !== 'lilas2') coucheTable(t, modele, DESSUS_TABLE[t.modele] || DESSUS_TABLE.formica);
          pizzaPosee(t.x + x, t.y + y, modele.places.length >= 4 ? 14 : 17, pl.client.commande);
          cx.restore();
        }
      } });
    }
    if (t.modele === 'trattoria') L.push({ y: t.y + 1, f: () => redessineMeuble(t, modele, DOSSIER_TRATTORIA) });
  }
  for (const c of clients) {
    const assis = c.etat === 'attend' || c.etat === 'mange';
    if (assis) {
      const pl = c.place;
      L.push({ y: pl.siege.arriere ? pl.table.y - 59.8 : Math.min(pl.table.y, pl.y + 32), f: () => dessineClientAssis(c, temps) });
      if (c.etat === 'attend') L.push({ y: pl.table.y + 3, f: () => {
        if (c.critique && Math.sin(temps / 700) > .7) texte('✎', pl.x + 32, pl.y - 27, 24, '#4a2a18');
        bulle(pl.x, pl.y - 116, 1 - c.attente / R.patienceTable, c.commande);
      } });
    }
    else if (!jointure || c.y < SEUIL_RUE) L.push({ y: profondeurActeur(c), f: () => dessineClientDebout(c) });
  }
  if (chat && (!jointure || chat.y < SEUIL_RUE)) L.push({ y: chat.y, f: () => dessineChat(chat, temps) });
  if (musicien && (!jointure || musicien.y < SEUIL_RUE)) L.push({ y: musicien.y, f: () => dessineMusicien(musicien) });
  if (principale && (!jointure || heros.y < SEUIL_RUE)) L.push({ y: profondeurActeur(heros), f: () => dessineActeur(heros, temps) });
  for (const a of equipe) L.push({ y: profondeurActeur(a), f: () => {
    if (RESTAURANT === 'trattoria' && metier(a) === 'commis') {
      const passage = Math.hypot(a.x - RIDEAU_PATE.x, a.y - RIDEAU_PATE.y - 14);
      if (passage < 52) {
        if (passage < 2) return;
        cx.save(); cx.beginPath(); cx.rect(0, a.y - 150 * passage / 52, LARGEUR_TRATTORIA, H); cx.clip();
        dessineActeur(a, temps); cx.restore();
        return;
      }
    }
    dessineActeur(a, temps); texte(a.label || NOM_AFF[a.nom] || '', a.x, a.y + 26, 18, '#fbf1de', '#4a2a18'); } });
  L.sort((a, b) => a.y - b.y); for (const o of L) o.f();
  if (!principale) return;
  if (pose?.it?.place === 'mur') {
    pose.crochets.forEach((k, i) => {
      const c = CROCHETS[k];
      const selection = i === pose.index;
      texte(String(i + 1), c.x, c.y + 18, selection ? 26 : 20, selection ? '#f2b632' : '#fbf1de', '#4a2a18');
    });
    dessineDeco(pose.it.id, pose.crochets[pose.index], .92);
    poseEl.querySelector('.ok').disabled = !poseValide();
  } else if (pose?.it) {
    const ok = poseValide(), it = pose.it, e = empreinte(pose);
    if (it.place !== 'rue') { cx.fillStyle = 'rgba(80,50,20,.15)'; cx.fillRect(VOIE_FILE.x0, VOIE_FILE.y0, VOIE_FILE.x1 - VOIE_FILE.x0, VOIE_FILE.y1 - VOIE_FILE.y0); }
    obj(it.img, pose.x, pose.y, pose.type === 'table' ? modeleTable(pose).largeur : pose.station ? (FOURS[pose.station] ? 180 : 160) : undefined, .75);
    cx.strokeStyle = ok ? '#3f9b35' : '#b8362a'; cx.lineWidth = 5; cx.setLineDash([12, 8]);
    cx.strokeRect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0); cx.setLineDash([]);
    poseEl.querySelector('.ok').disabled = !ok;
  }
  if (cibleFleche) {
    const t = temps / 1000, bx = cibleFleche.x, by = cibleFleche.y - 175 - Math.sin(t * 5) * 10;
    cx.fillStyle = '#f2b632'; cx.strokeStyle = '#4a2a18'; cx.lineWidth = 4;
    cx.beginPath(); cx.moveTo(bx, by + 34); cx.lineTo(bx - 24, by); cx.lineTo(bx - 10, by); cx.lineTo(bx - 10, by - 28); cx.lineTo(bx + 10, by - 28); cx.lineTo(bx + 10, by); cx.lineTo(bx + 24, by); cx.closePath(); cx.fill(); cx.stroke();
  }
  for (const e of effets) {
    const a = 1 - e.t / 1.2;
    if (e.type === 'texte') { cx.globalAlpha = Math.max(0, a); texte(e.txt, e.x, e.y - e.t * 60, e.rouge ? 22 : 30, e.rouge ? '#b8362a' : '#3f6b35'); cx.globalAlpha = 1; }
    if (e.type === 'eclat') { cx.globalAlpha = Math.max(0, a); cx.strokeStyle = '#f2b632'; cx.lineWidth = e.petit ? 4 : 7; const r = (e.petit ? 30 : 60) + e.t * (e.petit ? 60 : 140);
      for (let i = 0; i < 10; i++) { const an = i * Math.PI / 5; cx.beginPath(); cx.moveTo(e.x + Math.cos(an) * r * .6, e.y + Math.sin(an) * r * .6); cx.lineTo(e.x + Math.cos(an) * r, e.y + Math.sin(an) * r); cx.stroke(); } cx.globalAlpha = 1; }
    if (e.type === 'flash') { cx.globalAlpha = Math.max(0, 1 - e.t * 3); cx.fillStyle = '#fffbe8'; cx.beginPath(); cx.arc(e.x, e.y, 26 + e.t * 60, 0, Math.PI * 2); cx.fill(); cx.globalAlpha = Math.max(0, a); if (e.t < .6) texte('Clic !', e.x, e.y - 40, 20, '#4a2a18'); cx.globalAlpha = 1; }
    if (e.type === 'note') { cx.globalAlpha = Math.max(0, a); texte(e.triste ? '♭' : '♪', e.x + Math.sin(e.t * 6) * 10, e.y - e.t * 70, 30, e.triste ? '#5a6a8a' : '#b8362a'); cx.globalAlpha = 1; }
    if (e.type === 'fumee') {
      for (let i = 0; i < 6; i++) { const u = e.t / 2.5, r = 20 + u * 60 + i * 6; cx.fillStyle = `rgba(50,45,40,${.45 * (1 - u)})`; cx.beginPath(); cx.arc(e.x + Math.sin(i * 2 + e.t * 2) * 30, e.y - u * 120 - i * 14, r, 0, Math.PI * 2); cx.fill(); }
      if (e.t < 1.5) { cx.globalAlpha = 1 - e.t / 1.5; obj(IMG.brulee ? 'brulee' : 'pizza-brulee', e.x + 80, e.y + 120, 50); texte('Brûlée !', e.x, e.y - 40, 30, '#b8362a'); cx.globalAlpha = 1; }
    }
  }
}

function dessine(temps) {
  const jointure = quartierPret(), offset = jointure ? DEVANTURES[RESTAURANT] : 0;
  zoom = zoomNormal * facteurVue;
  const k = zoom * dpr, lw = vw / zoom, lh = vh / zoom, centre = pose || heros;
  const limite = jointure ? LARGEUR_QUARTIER : largeurSalle();
  const vueSalle = RESTAURANT === 'trattoria' && planSalle && vw / vh < .8 && !pose;
  const rue = vueSalle ? Math.max(0, Math.min(1, (heros.y - 1470) / 370)) : 1;
  const cxSalle = largeurSalle() / 2;
  const milieu = cxSalle + (centre.x - cxSalle) * rue;
  const mondeX = lw > limite ? (limite - lw) / 2 : Math.max(0, Math.min(milieu + offset - lw / 2, limite - lw));
  cam.x = mondeX - offset;
  const haut = vueSalle ? (centre.y - lh * .55) * rue : centre.y - lh * .55;
  cam.y = lh > H ? (vueSalle ? 0 : (H - lh) / 2) : Math.max(0, Math.min(haut, H - lh));
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#2b1a10'; cx.fillRect(0, 0, cv.width, cv.height);
  cx.setTransform(k, 0, 0, k, -mondeX * k, -cam.y * k);
  if (jointure) {
    if (cam.y + lh > SEUIL_RUE) dessineRueContinue();
    if (mondeX + lw > W && mondeX < DEVANTURES.trattoria) quartier.immeubles();
    for (const [id, origine] of Object.entries(DEVANTURES)) {
      const l = largeurSalle(id);
      if (origine + l < mondeX || origine > mondeX + lw) continue;
      cx.save();
      cx.translate(origine, 0);
      // Les murs et le trottoir se rejoignent sur le bord du lot.
      cx.beginPath(); cx.rect(0, 0, l, H); cx.clip();
      if (id === RESTAURANT) calqueSalle(temps, lh, true, true);
      else dessineSalleVoisine(id, temps, lh);
      cx.restore();
    }
    const p = positionRue();
    const figures = quartier.figurants(p, mondeX, mondeX + lw);
    ajouteFiguresRestaurants(figures, temps, mondeX, mondeX + lw);
    if (p.y >= SEUIL_RUE) figures.push({ y: p.y, f: () => {
      cx.save(); cx.translate(offset, 0); dessineActeur(heros, temps); cx.restore();
    } });
    figures.sort((a, b) => a.y - b.y).forEach(o => o.f());
  } else calqueSalle(temps, lh, true, false);

  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (['table', 'depart'].includes(jeudi()?.phase)) {
    const table = tableDuJeudi() || CAISSE;
    const x = (table.x - cam.x) * zoom, y = (table.y - 85 - cam.y) * zoom;
    const soir = cx.createRadialGradient(x, y, 35 * zoom, x, y, 660 * zoom);
    soir.addColorStop(0, 'rgba(255,195,104,.09)');
    soir.addColorStop(.45, 'rgba(39,44,74,.02)');
    soir.addColorStop(1, 'rgba(29,38,66,.23)');
    cx.fillStyle = soir;
    cx.fillRect(0, 0, vw, vh);
  }
  dessinePluie(temps);
  const paroleRue = jointure && heros.y >= SEUIL_RUE ? quartier.parole(positionRue()) : null;
  if (paroleRue) bulleDialogue(paroleRue.phrase, paroleRue.x - offset, paroleRue.y);
  else if (clientEnMagie()) {
    const c = clientEnMagie(), p = c.place;
    const phrase = c.tourMagie === 'lapin' ? (c.t < 4.8 ? 'Pourquoi m’avez-vous servi un lapin ?!' : 'Et sans sauce, en plus !')
      : (c.t < 4.8 ? 'Où est passée ma pizza ? Elle a disparu !' : 'Marco, fouillez votre chapeau !');
    bulleDialogue(phrase, p.x, p.y - 143);
  }
  else if (conversation?.client.place) {
    const { client, texte, marco } = conversation;
    if (marco) bulleDialogue(texte, heros.x, heros.y - 156);
    else bulleDialogue(texte, client.place.x, client.place.y - (client.etat === 'attend' ? 155 : 109));
  }
  if (doigt.id !== null && !pose) {
    cx.fillStyle = 'rgba(251,241,222,.25)'; cx.strokeStyle = 'rgba(74,42,24,.5)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(doigt.ox, doigt.oy, 55, 0, Math.PI * 2); cx.fill(); cx.stroke();
    cx.fillStyle = 'rgba(251,241,222,.85)'; cx.beginPath(); cx.arc(doigt.ox + IN.x * 55, doigt.oy + IN.y * 55, 24, 0, Math.PI * 2); cx.fill(); cx.stroke();
  }
}

/* ---------------- deux salles sur le même plan de rue ---------------- */
const sallesEnMemoire = new Map();
const basesPostes = Object.fromEntries(Object.keys(ATELIER).map(k => [k, {
  poste: POSTES[k], zone: ZONES[k].r, x: ATELIER[k].x, y: ATELIER[k].y,
}]));
const quartierPret = () => quartierDebloque(S) && !!IMG['rue-lilas'];
const positionRue = () => ({ x: DEVANTURES[RESTAURANT] + heros.x, y: heros.y });
const idSousPosition = x => Object.keys(DEVANTURES).find(id => x >= DEVANTURES[id] && x <= DEVANTURES[id] + largeurSalle(id));
const demandeQuartier = () => chargementRue ||= Promise.all(
  [...imagesQuai, 'ep-rayon-vide', 'ep-rayon-plein', 'ep-balance', 'ep-huile', 'ep-pates', 'ep-bocaux', 'ep-sac', 'rue-lilas', 'sol-lilas', 'trattoria-olive', 'table-lilas', 'chaise-lilas', 'comptoir-lilas', 'retour-lilas', 'caisse-lilas', 'four-lilas', 'four-lilas-chaud', 'plan-lilas', 'petite-table-lilas', 'chaise-lilas-dos', 'balcons-lilas', 'chien', 'pigeon', 'livreur', 'touriste', 'dame', 'ouvrier', 'mamie', 'agent', 'facteur', 'jeunefemme', 'monsieur', 'fond-n1b'].map(charge)
);

function salleEnMemoire(id) {
  if (!sallesEnMemoire.has(id)) {
    const s = initialiseSauvegarde(id);
    const stations = Object.fromEntries(Object.entries(basesPostes).map(([k, b]) => [k, {
      x: b.x, y: b.y, ...(FOURS[k] ? { dedans: [] } : { prog: 0, recette: null }), ...(k === 'four' ? { passe: [] } : k === 'plan' ? { stock: [] } : {}),
    }]));
    sallesEnMemoire.set(id, { s, stations, postes: {}, zones: {}, equipe: [], clients: [], effets: [], tables: [], file: [],
      caisse: null, delais: [2, 0, 24, 0, 100, 0, 0, 0], heure: s.heureService ?? 695, evts: [null, '', null, { v: 0, t: 0 }, null, null],
      mod: { arrivee: 1, patience: 1, pourboire: 0, ardoise: 1 }, discussions: [null, null], initialise: false });
  }
  return sallesEnMemoire.get(id);
}

function captureSalle() {
  const keys = Object.keys(ATELIER);
  return { s: S, stations: Object.fromEntries(keys.map(k => [k, { ...ATELIER[k] }])),
    postes: Object.fromEntries(keys.map(k => [k, POSTES[k]])), zones: Object.fromEntries(keys.map(k => [k, ZONES[k].r])),
    equipe, clients, effets, tables: TABLES, file: FILE.slice(), caisse: CAISSE.par,
    heure: heureService, initialise: true, mod: { ...MOD },
    delais: [prochaineArrivee, pauseGroupe, pauseMagicien, prochaineSalutation, prochainEvt, maintienPorte, porteOuverte, tempsConversation],
    evts: [EVT, dernierEvt, forceEvt, repTemp, chat, musicien], discussions: [conversation, clientSalue] };
}

function restaureSalle(id, salle) {
  RESTAURANT = id; S = salle.s; regleComptoir();
  equipe = salle.equipe; clients = salle.clients; effets = salle.effets; TABLES = salle.tables;
  FILE.splice(0, FILE.length, ...salle.file); CAISSE.par = salle.caisse;
  for (const [k, station] of Object.entries(salle.stations)) {
    Object.assign(ATELIER[k], station);
    POSTES[k] = salle.postes[k] || basesPostes[k].poste;
    ZONES[k].r = salle.zones[k] || basesPostes[k].zone;
    if (!salle.initialise && (id === 'trattoria' || a_('cuisine2')) && zoneActive(k)) regleStation(k, S.cuisinePlan?.[k] || (id === 'trattoria' ? PLAN_TRATTORIA[k] : station));
  }
  heureService = salle.heure;
  [prochaineArrivee, pauseGroupe, pauseMagicien, prochaineSalutation, prochainEvt, maintienPorte, porteOuverte, tempsConversation] = salle.delais;
  [EVT, dernierEvt, forceEvt, repTemp, chat, musicien] = salle.evts;
  [conversation, clientSalue] = salle.discussions;
  Object.assign(MOD, salle.mod);
}

function preparePersonnel() {
  for (const id of Object.keys(POSTE_EMB)) if (a_(id) && recrue(id)) engage(id, recrue(id));
  if (S.pizzaiolo) embauche(S.pizzaiolo, POSTES.four[1].x, POSTES.four[1].y);
  if (a_('lino')) embauche('lino', POSTES.fourAnnexe[0].x, POSTES.fourAnnexe[0].y);
}

function entreRestaurant(id, x) {
  sauve();
  if (CAISSE.par === heros) CAISSE.par = null;
  sallesEnMemoire.set(RESTAURANT, captureSalle());
  pluieSon(false); musique(false);
  const salle = salleEnMemoire(id);
  restaureSalle(id, salle);
  Object.assign(heros, { x: x - DEVANTURES[id], poste: null, travail: null, tTravail: 0 });
  rebatir();
  if (!salle.initialise) preparePersonnel();
  maintienPorte = .35;
  porteOuverte = 1;
  cibleFleche = null;
  document.getElementById('bandeau').textContent = '';
  if (EVT?.id === 'pluie') pluieSon(true);
  if (musicien?.etat === 'joue') musique(true, false);
  sauve(); son('clochette', .25);
}

function traverseTrottoir(x, y) {
  if (x < 18 || x > LARGEUR_QUARTIER - 18 || y < SEUIL_RUE || y > H - 20) return false;
  const id = idSousPosition(x);
  if (!id) return true;
  const local = x - DEVANTURES[id];
  const meubles = id === RESTAURANT ? S.meubles : salleEnMemoire(id).s.meubles;
  return !meubles.some(m => {
    const r = empreinte(m);
    return local >= r.x0 && local <= r.x1 && y >= r.y0 && y <= r.y1;
  });
}

function bougeMarco(dx, dy) {
  if (!quartierPret() || heros.y < SEUIL_RUE) { bouge(heros, dx, dy); return; }
  let x = positionRue().x;
  if (traverseTrottoir(x + dx, heros.y)) { x += dx; heros.x += dx; }
  const y = heros.y + dy;
  if (traverseTrottoir(x, y)) { heros.y = y; return; }
  if (y >= SEUIL_RUE) return;
  const id = idSousPosition(x);
  const local = id ? x - DEVANTURES[id] : -1;
  if (local < PORTE_Z.x0 || local > PORTE_Z.x1) return;
  if (id !== RESTAURANT) entreRestaurant(id, x);
  if (libre(heros.x, y)) heros.y = y;
}

function dessineSalleVoisine(id, temps, lh) {
  const ici = RESTAURANT, avant = captureSalle(), salle = salleEnMemoire(id);
  restaureSalle(id, salle);
  try {
    if (!salle.initialise && !TABLES.length) { majTables(); salle.tables = TABLES; }
    const x = DEVANTURES[ici] + heros.x - DEVANTURES[id];
    if (Math.abs(x - PORTE.x) < 70 && heros.y >= SEUIL_RUE && heros.y < SEUIL_RUE + 64) {
      porteOuverte = Math.max(porteOuverte, (SEUIL_RUE + 64 - heros.y) / 64);
    }
    calqueSalle(temps, lh, false, true);
  } finally { restaureSalle(ici, avant); }
}

function ajouteFiguresRestaurants(figures, temps, xmin, xmax) {
  // Les acteurs du trottoir sont triés ensemble, à l’extérieur du masque de chaque façade.
  for (const [id, origine] of Object.entries(DEVANTURES)) {
    const salle = id === RESTAURANT ? null : sallesEnMemoire.get(id);
    const ajoute = (acteur, dessine) => {
      if (!acteur || acteur.y < SEUIL_RUE || origine + acteur.x < xmin - COTE_RUE || origine + acteur.x > xmax + COTE_RUE) return;
      figures.push({ y: acteur.y, f() {
        cx.save(); cx.translate(origine, 0); dessine(acteur); cx.restore();
      } });
    };
    for (const c of id === RESTAURANT ? clients : salle?.clients || []) ajoute(c, dessineClientDebout);
    if (id === 'trattoria') ajoute(acheteurEpicerie, dessineAcheteur);
    ajoute(id === RESTAURANT ? chat : salle?.evts[4], c => dessineChat(c, temps));
    ajoute(id === RESTAURANT ? musicien : salle?.evts[5], dessineMusicien);
  }
}

function majClientsRueVoisine(dt) {
  for (const [id, salle] of sallesEnMemoire) {
    if (id === RESTAURANT) continue;
    for (const c of salle.clients) {
      if (c.y < SEUIL_RUE) continue;
      if (c.etat === 'sort' || c.etat === 'fache') {
        if (suit(c, R.vClient * 1.1, dt)) c.fini = true;
      } else if (c.etat === 'entre') {
        // La marche sur le trottoir continue. Le service reprend quand Marco rentre.
        suit(c, R.vClient, dt, p => p.y >= SEUIL_RUE);
      }
    }
    salle.clients = salle.clients.filter(c => !c.fini);
  }
}

function synchroniseQuartier() {
  const mission = decritJeudi();
  if (noteJeudi.textContent !== mission) noteJeudi.textContent = mission;
  noteJeudi.hidden = !mission || enPause;
  const action = interactionJeudi();
  document.body.classList.toggle('au-quai', auQuai());
  if (auQuai()) {
    rueActive = false;
    document.body.classList.remove('dans-quartier');
    zoomQuartier.hidden = true;
    actionQuartier.hidden = !action;
    if (action) actionQuartier.textContent = action;
    return;
  }
  const large = quartierPret();
  rueActive = large && heros.y >= SEUIL_RUE;
  document.body.classList.toggle('dans-quartier', rueActive);
  const cuisine = actionCuisine();
  const service = !enPause && aServirEpicerie();
  const cible = rueActive && !enPause ? quartier.cible(positionRue()) : null;
  actionQuartier.hidden = !cible && !service && !action && !cuisine;
  if (action) actionQuartier.textContent = action;
  if (cuisine && !action && !service) actionQuartier.textContent = cuisine.texte;
  if (service && !action) actionQuartier.textContent = acheteurEpicerie.panier ? 'Remettre le panier' : 'Vendre · ' + PRODUITS_EPICERIE[acheteurEpicerie.produit].nom;
  const zoomSalle = RESTAURANT === 'trattoria' && vw / vh < .8;
  zoomQuartier.hidden = (!rueActive && !zoomSalle) || enPause;
  const eloigne = rueActive ? planLarge : planSalle;
  const texteZoom = eloigne ? 'Rapprocher' : 'Dézoomer';
  if (zoomQuartier.textContent !== texteZoom) zoomQuartier.textContent = texteZoom;
  zoomQuartier.setAttribute('aria-pressed', String(eloigne));
  if (cible && !action) {
    const txt = 'Saluer · ' + cible.nom;
    if (actionQuartier.textContent !== txt) actionQuartier.textContent = txt;
  }
}
zoomQuartier.onclick = () => {
  if (rueActive) planLarge = !planLarge;
  else if (RESTAURANT === 'trattoria') planSalle = !planSalle;
};
actionQuartier.onclick = () => {
  if (enPause) return;
  initSon();
  const action = interactionJeudi();
  if (action) agitJeudi(action);
  else if (aServirEpicerie()) servirEpicerie();
  else if (RESTAURANT === 'trattoria' && !rueActive) actionCuisine()?.faire();
  else if (rueActive) quartier.action(positionRue());
};

/* ---------------- démarrage ---------------- */
let avant = 0, fps = 60;
function boucle(t) {
  const brut = Math.min(.05, (t - avant) / 1000 || 0); avant = t; if (brut > 0) fps = fps * .95 + .05 / brut;
  if (auQuai()) {
    if (!enPause) marcheAuQuai(brut);
    dessineQuai(); synchroniseQuartier(); requestAnimationFrame(boucle);
    return;
  }
  if (quartierDebloque(S) && !chargementRue) demandeQuartier();
  if (!enPause) {
    const pas = brut * VITESSE, n = Math.ceil(VITESSE);
    for (let i = 0; i < n && !enPause && !auQuai(); i++) maj(pas / n);
    if (quartierPret()) {
      quartier.maj(brut, positionRue());
      majClientsRueVoisine(brut * VITESSE);
    }
  }
  const large = quartierPret() && planLarge && !pose ? Math.max(0, Math.min(1, (heros.y - 1570) / 270)) : 0;
  const vueSurRue = Math.min(1, Math.max(0, (heros.y - 1470) / 370));
  const cadreSalle = 640 / LARGEUR_TRATTORIA;
  const salleLarge = RESTAURANT === 'trattoria' && planSalle && vw / vh < .8 && !pose ? cadreSalle + (1 - cadreSalle) * vueSurRue : 1;
  facteurVue += (salleLarge * (1 - .30 * large) - facteurVue) * (1 - Math.exp(-9 * brut));
  dessine(t);
  synchroniseQuartier();
  requestAnimationFrame(boucle);
}
(async () => {
  [META, ASSIS] = await Promise.all(['a/sprites.json', 'a/assis.json'].map(async url => (await fetch(url)).json()));
  Promise.all([charge('cabaret'), fetch('a/cabaret.json').then(r => r.json())])
    .then(([, cabaret]) => {
      if (IMG.cabaret) { ATLAS_CABARET = cabaret; Object.assign(PARISIENS, cabaret.persos); }
    }).catch(() => {});
  await Promise.all(['fond-n1', 'accueil', 'assis', 'marco', 'marco-travail', 'n1-four', 'n1-four-allume', 'n1-four-fumee', 'four', 'four-allume', 'n4-four', 'n1-plan', 'n1-plan-pate', 'n1-plan-garnie',
    'n1-caisse', 'n1-table', 'pizza-brulee', 'case', 'sac-farine', 'porte-ouverte'].map(charge));
  quartier = creerQuartier({ cx, img: IMG, perso, cadre, ombre, dirDe });
  if (quartierDebloque(S)) await demandeQuartier();
  if (RESTAURANT === 'trattoria' && P.has('epicerie') && ESSAI_QUARTIER && !S.epicerie) {
    histoireMarco().scene = 'facture';
    S.epicerie = { ouverte: true, stock: {huile: 3, pates: 3, bocaux: 3}, panier: null };
    sauve();
  }
  if (RESTAURANT === 'trattoria' && ESSAI_QUARTIER && P.has('jeudi') && !S.histoireMarco) {
    Object.assign(histoireMarco(), {scene:'fin', issue:'pacte'});
    heureService = 20 * 60;
    ouvreJeudiSiDisponible();
  }
  document.getElementById('charge').remove();
  rebatir();
  preparePersonnel();
  if (S.vus.bouge) indEl.style.opacity = 0;
  btnCarnet.classList.toggle('cache', !S.vus.encaisse);
  const demarre = () => {
    carte('intro');
    if (P.get('evt') && EVENEMENTS[P.get('evt')]) {
      S.vus.encaisse = 1; btnCarnet.classList.remove('cache');
      prochainEvt = 3; dernierEvt = ''; forceEvt = P.get('evt');
    }
    requestAnimationFrame(boucle);
  };
  // page d'accueil : le titre, l'illustration, un bouton (qui débloque aussi le son sur téléphone)
  const acc = document.getElementById('accueil');
  if (PILOTE || P.get('evt') || P.has('direct')) demarre();
  else {
    rendParties(acc, () => { acc.classList.add('cache'); initSon(); son('clochette', .5); demarre(); });
    acc.classList.remove('cache');
  }
  Promise.all([charge('clients-paris'), fetch('a/clients-paris.json').then(r => r.json())])
    .then(([, paris]) => { if (IMG['clients-paris']) Object.assign(PARISIENS, paris); }).catch(() => {});
  Promise.all([...PERSOS_CLIENTS, 'giulia', 'enzo', 'rosa', 'toni', 'albert', 'enzo-travail', 'rosa-travail', 'toni-travail', 'albert-travail',
    'affiche', 'photo', 'plante', 'drapeau', 'ardoise', 'guirlande', 'tableau', 'comptoir', 'n3-plan', 'fond-n1b',
    'bb-table-ronde', 't-table4', 't-terrasse', 't-jardiniere', 'reverbere', 'bb-banc',
    'assiette', 'pate-crue', 'froide', 'brulee', 'lucia', 'paulette', 'momo', 'josette', 'momo-travail', 'josette-travail', 'touriste', 'anglaise', 'critique', 'mariee', 'chat', 'accordeoniste',
    ...Object.keys(RECETTES).map(k => 'p-' + k).filter(n => META.objets[n])].map(charge));
})();

/* ---------------- les parties (page d'accueil) ---------------- */
function resumePartie(n) {
  let d = null; try { d = JSON.parse(localStorage.getItem(cleDe(n))); } catch (e) {}
  if (!d || !d.vus || !d.vus.c_intro) return null;
  const a = d.achats || {}, equipe = (d.pizzaiolo ? 1 : 0) + Object.keys(POSTE_EMB).filter(k => a[k]).length;
  const lieu = a.renovation ? 'Salle rénovée' : a.cloison ? 'Boui-boui agrandi' : 'Boui-boui';
  const quand = d.date ? new Date(d.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '';
  return `${lieu} · ${Math.floor(d.argent || 0)} F · ${equipe ? equipe + (equipe > 1 ? ' employés' : ' employé') : 'Marco seul'} · ${Object.keys(d.recettes || {}).length} pizza${Object.keys(d.recettes || {}).length > 1 ? 's' : ''}${quand ? ' · ' + quand : ''}`;
}
function rendParties(acc, joue) {
  const liste = acc.querySelector('.parties'); liste.innerHTML = '';
  for (let n = 1; n <= 3; n++) {
    const r = resumePartie(n), d = document.createElement('div'); d.className = 'partie' + (r ? '' : ' vide');
    d.innerHTML = `<div class="txt"><b>Pizzeria n° ${n}</b><small>${r || 'Emplacement libre'}</small></div>`;
    const b = document.createElement('button'); b.className = 'jouer'; b.textContent = r ? 'Continuer' : 'Nouvelle partie';
    b.onclick = () => {
      try { localStorage.setItem('pizzeria.partie', n); } catch (e) {}
      if (n === PARTIE) joue(); else location.replace(location.pathname + '?direct');   // autre partie : on recharge le jeu dessus
    };
    d.appendChild(b);
    if (r) {
      const x = document.createElement('button'); x.className = 'effacer'; x.textContent = '×'; x.setAttribute('aria-label', 'Effacer cette partie');
      x.onclick = () => {
        if (!x.classList.contains('sur')) { x.classList.add('sur'); x.textContent = 'Effacer ?'; setTimeout(() => { x.classList.remove('sur'); x.textContent = '×'; }, 3000); return; }
        if (n === PARTIE) sansSauvegarde = true;   // sinon la sauvegarde automatique (pagehide) la remet aussitôt
        try { localStorage.removeItem(cleDe(n)); localStorage.removeItem(cleDe(n) + '.trattoria'); } catch (e) {}
        if (n === PARTIE) location.replace(location.pathname); else rendParties(acc, joue);
      };
      d.appendChild(x);
    }
    liste.appendChild(d);
  }
}
const versAccueil = () => location.replace(location.pathname);

window.JEU = { pizzaIcone, achete, CATALOGUE, get dbg() { return { enPause, pose: !!pose, carnetOuvert, carte: carteEl.classList.contains("ouverte"), pil: pil.chemin.slice(0, 3), pilIdx, IN }; }, get audio() { return AC && { etat: AC.state, sons: Object.keys(BUF).length }; }, heros, FOUR, PLAN, FILE,
  get rue() { return rueActive; }, get RESTAURANT() { return RESTAURANT; }, get S() { return S; }, get clients() { return clients; }, get equipe() { return equipe; }, get fps() { return fps; }, get tables() { return TABLES.length; }, get evt() { return EVT && { id: EVT.id, t: Math.round(EVT.t), chat: chat && chat.etat, mus: musicien && musicien.etat }; }, lance: lanceEvt, MOD };
