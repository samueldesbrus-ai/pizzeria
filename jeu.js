// Pizzeria del Spaghetti de la Mamma Mia Calzone — v3 : boui-boui, carnet du patron, carte des pizzas
// Monde : le décor fait 1080 × 1920 unités. Chaque personnage est dessiné par ses pieds (x, y).
// Lire CAHIER.md avant de modifier.

const W = 1080, H = 1920;
const P = new URLSearchParams(location.search);
const VITESSE = +(P.get('vitesse') || 1);
const PILOTE = P.has('pilote');
// trois parties possibles : la 1re garde l'ancienne clé de sauvegarde
const cleDe = n => n === 1 ? 'pizzeria.v3' : 'pizzeria.v3.' + n;
let PARTIE = 1; try { PARTIE = Math.min(3, Math.max(1, +localStorage.getItem('pizzeria.partie') || 1)); } catch (e) {}
const CLE = cleDe(PARTIE);
if (P.has('neuf')) try { localStorage.removeItem(CLE); } catch (e) {}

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
  inspecteur: ['bianca'], livreur: ['marinara', 'capricciosa'],
};
// qui entre par hasard : les plus fréquents d'abord ; les autres n'arrivent que par un événement
const FREQ = { ouvrier: 1, dame: 1, etudiant: 1, monsieur: 1, jeunehomme: 1, jeunefemme: 1, mamie: 1, facteur: .7, supporter: .6, peintre: .6,
  chanteuse: .5, religieuse: .5, agent: .5, marie: .35, vedette: .15 };
const PERSOS_CLIENTS = Object.keys(FREQ);
const COUPLE = { marie: 'mariee' };

/* ---------------- plan ---------------- */
const CUISINE = { x0: 105, x1: 530, y0: 410, y1: 495 };
const PASSE = { x0: 318, x1: 388, y0: 470, y1: 640 };
const SALLE1 = { x0: 118, x1: 522, y0: 625, y1: 1520 };
const SALLE2 = { x0: 118, x1: 975, y0: 625, y1: 1520 };
const COIN2 = { x0: 560, x1: 975, y0: 420, y1: 640 };
const PORTE_Z = { x0: 435, x1: 505, y0: 1500, y1: 1840 };
const TROTTOIR = { x0: 15, x1: 1065, y0: 1838, y1: 1905 };
const PORTE = { x: 470, y: 1810 };
const FOUR = { x: 190, y: 400, dedans: [], passe: [] };
const PLAN = { x: 420, y: 400, stock: [], prog: 0, recette: null };
const ANNEXE = { x: 640, y: 414, prog: 0, recette: null };
const PREPARATION = { plan: PLAN, annexe: ANNEXE };
const CAISSE = { x: 300, y: 772 };
const FILE = [];
const slotFile = i => i < 6 ? { x: 300, y: 845 + i * 66 } : { x: 225, y: 845 + (i - 6) * 66 };
const VOIE_FILE = { x0: 190, x1: 350, y0: 790, y1: 1260 };   // couloir de la file d'attente : on n'y pose rien
// postes : endroits précis où l'on se cale pour travailler
const POSTES = {
  plan: [{ x: 392, y: 414, dir: 4 }, { x: 462, y: 414, dir: 4 }],
  four: [{ x: 162, y: 414, dir: 4 }, { x: 232, y: 414, dir: 4 }],
  annexe: [{ x: 640, y: 432, dir: 4 }],
  caisse: [{ x: 300, y: 702, dir: 0 }],
  passe: [{ x: 353, y: 660, dir: 4 }, { x: 397, y: 660, dir: 4 }],   // côté salle du passe-plat : on y prend les pizzas prêtes
};
const ZONE_CAISSE = { x0: 195, x1: 405, y0: 678, y1: 745 };   // n'importe où derrière le comptoir, on encaisse
// zones d'action de Marco : il y travaille dès qu'il y entre (prendre, poser, enfourner, sortir) ; pétrir et encaisser demandent de s'arrêter
// zones de contact : on agit dès qu'on touche le meuble, de n'importe quel côté accessible, même en poussant le joystick contre lui
const ZONES = {
  plan: { dir: 4, r: [{ x0: 326, x1: 516, y0: 404, y1: 452 }] },
  four: { dir: 4, r: [{ x0: 104, x1: 284, y0: 404, y1: 452 }] },
  annexe: { dir: 4, r: [{ x0: 560, x1: 720, y0: 420, y1: 470 }] },
  passe: { dir: 4, r: [{ x0: 268, x1: 438, y0: 440, y1: 500 }, { x0: 296, x1: 412, y0: 612, y1: 690 }] },   // la planche : côté cuisine et côté salle
  caisse: { dir: 0, r: [{ x0: 196, x1: 404, y0: 676, y1: 820 }] },
};
const zoneActive = k => k !== 'annexe' || a_('cuisine2');
const dansZone = (k, a) => zoneActive(k) && ZONES[k].r.some(z => dans(z, a.x, a.y));
// plusieurs zones se touchent (plan, planche, caisse) : on choisit selon ce que Marco a dans les mains
function zoneDe(a) {
  const zs = Object.keys(ZONES).filter(k => dansZone(k, a)); if (!zs.length) return null;
  const t = a.tient, attend = clients.filter(c => c.etat === 'attend' && !c.reserve);
  const veut = k => zs.includes(k);
  if (t && t.k === 'pizza') return veut('passe') && aUneServeuse() ? 'passe' : veut('caisse') ? 'caisse' : zs[0];
  if (t && t.k === 'pate') return veut('four') ? 'four' : veut('caisse') ? 'caisse' : zs[0];
  if (veut('caisse') && FILE[0] && FILE[0].etat === 'file') return 'caisse';
  if (veut('four') && FOUR.dedans.some(p => p.t >= RECETTES[p.r].four)) return 'four';
  if (veut('passe') && FOUR.passe.some(p => attend.some(c => c.commande === p.r))) return 'passe';
  return ['plan', 'four', 'caisse', 'passe', 'annexe'].find(veut);
}
// passages étroits : on guide Marco vers le milieu de l'ouverture pour qu'il ne bute pas sur les bords
const PASSAGES = [{ x: 353, y0: 440, y1: 660, demi: 30 }, { x: 470, y0: 1470, y1: 1850, demi: 30 }];
const COMPTOIR_PASSE = { x: 353, y: 482 };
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
  const sx = fond.width / W, sy = fond.height / H;
  g.drawImage(fond, m.x0 * sx, m.y0 * sy, c.width * sx, c.height * sy, 0, 0, c.width, c.height);
  g.clearRect(m.trou.x0 - m.x0, m.trou.y0 - m.y0, m.trou.x1 - m.trou.x0, m.trou.y1 - m.trou.y0);
  for (const z of m.sol_libre || []) g.clearRect(z.x0 - m.x0, z.y0 - m.y0, z.x1 - z.x0, z.y1 - z.y0);   // le sol devant le mur reste derrière les gens
  return (MUR_CACHE[k] = c);
}   // le plateau en bois du passe-plat
// Les quatre premiers indices sont ceux des sauvegardes existantes.
const CROCHETS = [
  { x: 215, y: 600, avant: true }, { x: 470, y: 598, avant: true },
  { x: 760, y: 395, ext: true }, { x: 900, y: 395, ext: true },
  { x: 290, y: 268 }, { x: 462, y: 249 },
  { x: 660, y: 272, ext: true }, { x: 810, y: 272, ext: true }, { x: 953, y: 272, ext: true },
];

/* ---------------- le carnet du patron ---------------- */
const CATS = [['meubles', 'Mobilier'], ['equipe', 'Personnel'], ['materiel', 'Matériel'], ['deco', 'Déco'], ['carte', 'Carte'], ['travaux', 'Travaux']];
const nb = t => S.meubles.filter(m => m.type === t).length + S.chantiers.filter(c => c.type === t).length;
const CATALOGUE = [
  { id: 'table', cat: 'meubles', nom: 'Table en formica', desc: 'Deux tabourets. Plus de places, plus de clients… et plus de travail.', prix: () => 15 + 20 * (nb('table') - 1), place: 'sol', img: 'n1-table' },
  { id: 'plante', cat: 'deco', nom: 'Plante verte', desc: 'Un peu de vie dans la salle. Réputation +0,25.', prix: () => 40, place: 'sol', img: 'plante', rep: .25, max: 3 },
  { id: 'drapeau', cat: 'deco', nom: 'Petit drapeau', desc: 'Le tricolore du pays. Réputation +0,1.', prix: () => 20, place: 'sol', img: 'drapeau', rep: .1, max: 2 },
  { id: 'ardoise', cat: 'deco', nom: 'Ardoise sur le trottoir', desc: 'Attire les passants : les clients arrivent plus souvent.', prix: () => 15, place: 'rue', img: 'ardoise', max: 2 },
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
  { id: 'four4', cat: 'materiel', nom: 'Grand four', desc: 'Quatre pizzas à la fois pour les services les plus chargés.', prix: () => 360, requis: 'four2', cuisine: true, max: 1, img: 'n4-four' },
  { id: 'caisse2', cat: 'materiel', nom: 'Comptoir avec caisse à touches', desc: 'Un comptoir neuf qui réduit le temps d’encaissement de 25 %.', prix: () => 140, travaux: 1, max: 1, img: 'comptoir' },
  { id: 'cloison', cat: 'travaux', nom: 'Agrandir et rénover la salle', desc: 'Réunis la salle et la boutique voisine. Sol et devanture rénovés, mobilier conservé à sa place.', prix: () => 180, max: 1, img: 'fond-n1b' },
  { id: 'cuisine2', cat: 'travaux', nom: 'Agrandir la cuisine', desc: 'Ouvre un deuxième poste de préparation dans l’ancienne boutique. Marco ou un deuxième commis peut y pétrir.', prix: () => 260, travaux: 1, max: 1, img: 'n3-plan' },
];

/* ---------------- état et sauvegarde ---------------- */
const S = { argent: 0, vus: {}, meubles: [{ type: 'table', x: 380, y: 1060 }], chantiers: [], achats: {}, murs: {}, pizzaiolo: null, recettes: { margherita: 1 }, carte: { margherita: 1 } };
try { Object.assign(S, JSON.parse(localStorage.getItem(CLE)) || {}); } catch (e) {}
if (P.has('atelier')) S.argent += 500;
const a_ = id => !!S.achats[id];
let sansSauvegarde = false;
function sauve() { if (sansSauvegarde) return; S.date = Date.now(); try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) {} }
setInterval(sauve, 3000);
addEventListener('pagehide', sauve);
function reputation() {
  let r = 1 + (a_('cloison') ? .25 : 0);
  for (const it of CATALOGUE) if (it.rep) r += it.rep * (it.place === 'mur' ? (a_(it.id) ? 1 : 0) : S.meubles.filter(m => m.type === it.id).length);
  return Math.max(.5, r + (S.bonusRep || 0) + repTemp.v);
}
const capFour = () => a_('four4') ? 4 : a_('four2') ? 2 : 1;
const tEncaissement = a => role(a).encaisser * (a_('caisse2') ? .75 : 1);
const carteActive = () => Object.keys(RECETTES).filter(k => S.recettes[k] && S.carte[k]);

/* ---------------- images ---------------- */
const IMG = {}; let META;
const charge = n => new Promise(ok => { if (IMG[n]) return ok(); const i = new Image(); i.onload = () => { IMG[n] = i; ok(); }; i.onerror = ok; i.src = `a/${n}.webp`; });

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
let dpr = 1, vw = 0, vh = 0, zoom = 1; const cam = { x: 0, y: 0 };
function taille() { dpr = Math.min(devicePixelRatio || 1, 2.5); vw = innerWidth; vh = innerHeight; cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); zoom = vw / vh < .8 ? vw / 640 : vh / 1150; }
addEventListener('resize', taille); taille();
const IN = { x: 0, y: 0 }; const doigt = { id: null, ox: 0, oy: 0, x: 0, y: 0, lx: 0, ly: 0 }; const touches = {};
cv.addEventListener('pointerdown', e => {
  initSon(); if (doigt.id !== null) return;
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
  if (pose) { pose.x += (e.clientX - doigt.lx) / zoom; pose.y += (e.clientY - doigt.ly) / zoom; }
  doigt.x = doigt.lx = e.clientX; doigt.y = doigt.ly = e.clientY;
});
const lache = e => { if (e.pointerId === doigt.id) doigt.id = null; };
cv.addEventListener('pointerup', lache); cv.addEventListener('pointercancel', lache);
addEventListener('keydown', e => { touches[e.key.toLowerCase()] = 1; initSon(); });
addEventListener('keyup', e => { touches[e.key.toLowerCase()] = 0; });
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
const TAILLE_OBJ = { table: [92, 105], plante: [40, 30], drapeau: [22, 18], ardoise: [34, 16] };
let OBST = [];
function obstacles() {
  const o = [{ x0: FOUR.x - 80, x1: FOUR.x + 80, y0: FOUR.y - 70, y1: FOUR.y + 4 }, { x0: PLAN.x - 82, x1: PLAN.x + 82, y0: PLAN.y - 70, y1: PLAN.y + 4 },
    { x0: CAISSE.x - 58, x1: CAISSE.x + 58, y0: CAISSE.y - 50, y1: CAISSE.y + 2 }];
  if (a_('cuisine2')) o.push({ x0: ANNEXE.x - 78, x1: ANNEXE.x + 78, y0: ANNEXE.y - 62, y1: ANNEXE.y + 2 });
  for (const m of S.meubles) { const [lx, ly] = TAILLE_OBJ[m.type] || [30, 20]; o.push({ x0: m.x - lx, x1: m.x + lx, y0: m.y - ly, y1: m.y + 4 }); }
  return o;
}
function dansLieux(x, y) {
  const salle = a_('cloison') ? (dans(SALLE2, x, y) || dans(COIN2, x, y)) : dans(SALLE1, x, y);
  return dans(CUISINE, x, y) || dans(PASSE, x, y) || salle || dans(PORTE_Z, x, y) || dans(TROTTOIR, x, y);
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
const G = 20, GW = Math.ceil(W / G), GH = Math.ceil(H / G); let GRILLE = null;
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
function vue(a, b) { const n = Math.ceil(dist(a, b) / 8); for (let k = 1; k < n; k++) { const i = Math.floor((a.x + (b.x - a.x) * k / n) / G), j = Math.floor((a.y + (b.y - a.y) * k / n) / G); if (!GRILLE[j * GW + i]) return false; } return true; }
function trajet(a, b) {
  const s = caseLibre(a), e = caseLibre(b); if (!s || !e) return [{ x: b.x, y: b.y }];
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
  if (from[ei] < 0 && si !== ei) return [{ x: b.x, y: b.y }];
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
const heros = acteur('marco', 300, 760);
let equipe = [], clients = [], effets = [], TABLES = [];
let prochaineArrivee = 2;
const embauche = (nom, x = 470, y = 1480) => { const a = acteur(nom, x, y); equipe.push(a); return a; };
function majTables() {
  const anc = TABLES; TABLES = S.meubles.filter(m => m.type === 'table').map(m => {
    const t = anc.find(t => t.m === m) || { m, x: m.x, y: m.y };
    if (!t.places) t.places = [{ table: t, x: m.x - 39, y: m.y - 4, cote: 0, client: null }, { table: t, x: m.x + 36, y: m.y - 4, cote: 1, client: null }];
    return t;
  });
}
function rebatir() { OBST = obstacles(); grille(); majTables(); degage(heros); for (const a of equipe) degage(a); }

// recettes dans le circuit : pâtes sur le plan, en main, au four, sur la passe
function enCircuit(k) {
  let n = PLAN.stock.filter(r => r === k).length + FOUR.dedans.filter(p => p.r === k).length + FOUR.passe.filter(p => p.r === k).length + (PLAN.recette === k ? 1 : 0) + (ANNEXE.recette === k ? 1 : 0);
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

function nouveauClient() {
  const places = TABLES.flatMap(t => t.places).filter(p => !p.client);
  const carte = carteActive(); if (!places.length || !carte.length) return;
  const dispo = PERSOS_CLIENTS.filter(n => IMG[n] && (!COUPLE[n] || TABLES.some(t => t.places.every(p => !p.client)))); if (!dispo.length) return;
  let rr = Math.random() * dispo.reduce((a, n) => a + FREQ[n], 0), nom = dispo[0];
  for (const n of dispo) { rr -= FREQ[n]; if (rr <= 0) { nom = n; break; } }
  if (EVT && EVT.id === 'touristes' && EVT.t < EVT.dur) nom = Math.random() < .5 ? 'touriste' : 'anglaise';
  if (EVT && EVT.id === 'critique' && !EVT.client && EVT.t > 8) nom = 'critique';
  const poids = carte.map(k => (GOUTS[nom].includes(k) ? 3 : RECETTES[k].secret ? 2 : 1) * (RECETTES[k].rep && reputation() < RECETTES[k].rep ? .3 : 1));
  let r = Math.random() * poids.reduce((a, b) => a + b, 0), commande = carte[0];
  for (let i = 0; i < carte.length; i++) { r -= poids[i]; if (r <= 0) { commande = carte[i]; break; } }
  const libres = TABLES.filter(t => t.places.every(p => !p.client));
  const pl = COUPLE[nom] ? libres[Math.floor(Math.random() * libres.length)].places[0] : places[Math.floor(Math.random() * places.length)];
  const gauche = Math.random() < .5, x0 = gauche ? -40 : W + 40;
  const c = { nom, x: x0, y: 1872, dir: gauche ? 2 : 6, pas: 0, place: pl, etat: 'entre', t: 0, attente: 0, commande };
  pl.client = c; c.chemin = [{ x: PORTE.x, y: 1872 }, ...trajet({ x: PORTE.x, y: 1872 }, { x: pl.x, y: pl.y + 40 }), { x: pl.x, y: pl.y }];
  marqueClient(c); clients.push(c);
  if (COUPLE[nom]) {   // les jeunes mariés arrivent ensemble, main dans la main
    const p2 = pl.table.places[1], d = { ...c, nom: COUPLE[nom], x: x0 + (gauche ? -60 : 60), place: p2, commande: Math.random() < .5 ? commande : carte[Math.floor(Math.random() * carte.length)] };
    p2.client = d; d.chemin = [{ x: PORTE.x, y: 1872 }, ...trajet({ x: PORTE.x, y: 1872 }, { x: p2.x, y: p2.y + 40 }), { x: p2.x, y: p2.y }]; clients.push(d);
    effets.push({ type: 'texte', txt: 'Vive les mariés !', x: PORTE.x, y: 1700, t: 0 });
  }
}
function versCaisse(c) {
  const pl = c.place; c.etat = 'vers_caisse'; c.t = 0; FILE.push(c);
  const s = slotFile(FILE.length - 1); c.chemin = [{ x: pl.x, y: pl.y + 40 }, ...trajet({ x: pl.x, y: pl.y + 40 }, s)];
  pl.client = null; c.place = null;
}
function sortie(c) {
  const dep = c.place ? { x: c.place.x, y: c.place.y + 40 } : { x: c.x, y: c.y };
  const cote = Math.random() < .5 ? -60 : W + 60;
  c.chemin = [dep, ...trajet(dep, { x: PORTE.x, y: 1872 }), { x: cote, y: 1880 }];
  if (c.place) { c.place.client = null; c.place = null; }
  libereCommande(c);
  const i = FILE.indexOf(c); if (i >= 0) { FILE.splice(i, 1); FILE.forEach((d, k) => { if (d.etat === 'file' || d.etat === 'vers_caisse') { d.chemin = trajet(d, slotFile(k)); d.etat = 'vers_caisse'; } }); }
}
function marche(a, cible, v, dt) {
  const dx = cible.x - a.x, dy = cible.y - a.y, d = Math.hypot(dx, dy), pas = v * dt;
  if (d <= pas) { a.x = cible.x; a.y = cible.y; return true; }
  a.x += dx / d * pas; a.y += dy / d * pas; a.dir = dirDe(dx, dy); a.pas += dt; a.bouge = true; return false;
}
function suit(a, v, dt) { a.bouge = false; while (a.chemin && a.chemin.length) { if (!marche(a, a.chemin[0], v, dt)) return false; a.chemin.shift(); } return true; }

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
    const prend = p === 'plan' && PLAN.stock.length && (r.prendPate || (a === heros && (!S.pizzaiolo || PLAN.stock.length >= capPlan())));
    if (prend) { a.tient = { k: 'pate', r: PLAN.stock.shift() }; marque('pate'); }
    else if (r.petrit && PLAN.stock.length < capPlan() && !(a === heros && heros.bouge && !heros.bute)) {
      if (!station.recette) station.recette = prochaineRecette() || (a === heros ? carteActive()[0] : null);
      if (!station.recette) return;
      a.travail = 'petrit'; quiPetrit++;
      station.prog += dt / (RECETTES[station.recette].pate * r.petrir);
      if (station.prog >= 1) { station.prog = 0; PLAN.stock.push(station.recette); station.recette = null; marque('petri'); }
    }
  }
  if (p === 'four') {
    const pret = FOUR.dedans.findIndex(q => q.t >= RECETTES[q.r].four);
    if (a.tient && a.tient.k === 'pate') {
      // four plein avec une pizza prête : elle part sur la passe et la nouvelle entre
      if (FOUR.dedans.length >= capFour() && pret >= 0 && FOUR.passe.length < R.passe) FOUR.passe.push({ r: FOUR.dedans.splice(pret, 1)[0].r, t: 0 });
      if (FOUR.dedans.length < capFour()) {
        FOUR.dedans.push({ t: 0, r: a.tient.r }); a.tient = null; a.travail = 'enfourne'; a.tTravail = 0; son('decouverte', .25); marque('enfourne'); carte('four');
        return;
      }
    }
    if (!a.tient && r.sort) {
      const c = metier(a) === 'serveuse' ? commandePour(a, k => FOUR.dedans.some(q => q.r === k && q.t >= RECETTES[k].four)) : null;
      const i = metier(a) === 'serveuse' ? FOUR.dedans.findIndex(q => q.r === c?.commande && q.t >= RECETTES[q.r].four) : pret;
      if (i >= 0) {
        const q = FOUR.dedans.splice(i, 1)[0];
        if (r.prendPate && FOUR.passe.length < R.passe) FOUR.passe.push({ r: q.r, t: 0 });
        else {
          a.tient = { k: 'pizza', r: q.r };
          if (c) reserveCommande(c, a);
          marque('sortie');
        }
      }
    }
    if (a.tient && a.tient.k === 'pizza' && (r.prendPate || (a.nom === 'marco' && aUneServeuse())) && FOUR.passe.length < R.passe) { FOUR.passe.push({ r: a.tient.r, t: 0 }); a.tient = null; son('piece', .2); }
  }
  if (p === 'passe' && a === heros && a.tient && a.tient.k === 'pizza' && aUneServeuse() && FOUR.passe.length < R.passe) { FOUR.passe.push({ r: a.tient.r, t: 0 }); a.tient = null; son('piece', .2); }
  if (p === 'four' || p === 'passe') {
    if (!a.tient && r.sert && FOUR.passe.length) {   // prendre sur la passe une pizza qu'un client attend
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
function servir(a) {   // on sert depuis n'importe quel côté de la table
  if (!a.tient || a.tient.k !== 'pizza' || !role(a).sert) return;
  for (const c of a.client ? [a.client] : clients) {
    if (c.etat !== 'attend' || c.commande !== a.tient.r || (c.reserve && c.reserve !== a)) continue;
    if (dist(a, { x: c.place.table.x, y: c.place.table.y - 50 }) < 165) { a.tient = null; sert(c, a); return; }
  }
}
const marque = e => { if (!S.vus[e]) { S.vus[e] = 1; sauve(); } };
function sert(c, a) { c.servi = a && a.nom; c.etat = 'mange'; c.t = 0; libereCommande(c); marque('servi'); effets.push({ type: 'eclat', x: c.x, y: c.y - 60, t: 0, petit: 1 }); }
function paye(c) {
  if (c.sansSou) return payeSansSou(c);
  const rec = RECETTES[c.commande], gout = GOUTS[c.nom].includes(c.commande) ? 2 : 0;
  const n = Math.round(rec.prix + gout + R.pourboireMax * Math.max(0, 1 - c.attente / R.patienceTable) * reputation() + MOD.pourboire + (c.touriste ? 4 : 0) + (c.servi === 'lucia' ? 2 : 0) + (equipe.some(e => e.nom === 'josette') ? 1 : 0));
  bilanClient(c, false);
  S.argent += n; son('caisse', .45);
  effets.push({ type: 'texte', txt: `+${n} F`, x: CAISSE.x, y: CAISSE.y - 140, t: 0 });
  argentEl.classList.add('bump'); setTimeout(() => argentEl.classList.remove('bump'), 140);
  CAISSE.par = null; c.etat = 'sort'; sortie(c);
  if (!S.vus.encaisse) { marque('encaisse'); setTimeout(() => carte('carnet'), 600); }
}

/* ---------------- chantiers : ce qu'on a posé et qu'on paie en restant dessus ---------------- */
function finChantier(ch) {
  S.chantiers = S.chantiers.filter(c => c !== ch);
  S.meubles.push({ type: ch.type, x: ch.x, y: ch.y }); rebatir();
  son('construit', .7); effets.push({ type: 'eclat', x: ch.x, y: ch.y - 40, t: 0 });
  const it = CATALOGUE.find(i => i.id === ch.type); if (it.rep) carte('deco'); if (it.id === 'ardoise') carte('ardoise');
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
  cloison: { sur: 'Travaux', titre: 'La boutique voisine est à toi', texte: 'La salle s’étend à droite. Les travaux ont aussi refait le sol et la devanture. Tes meubles et ta déco sont à leur place.' },
  cuisine2: { sur: 'Travaux', titre: 'Un deuxième poste de préparation', texte: 'Retrouve le nouveau plan de travail au fond de la salle agrandie. Les pâtes rejoignent le stock de la cuisine. Tu peux y travailler avec Marco ou embaucher le commis restant.' },
  brule: { sur: 'Oh non', titre: 'Pizza brûlée', texte: 'Elle est restée trop longtemps dans le four. On en refait une. Un pizzaiolo t’éviterait ça.' },
  fache: { sur: 'Oh là là', titre: 'Un client est parti', texte: 'Il a trop attendu. Tu perds seulement sa commande.' },
};
const carteEl = document.getElementById('carte'); let enPause = false; const fileCartes = [];
function carte(id, choix, force) { if (S.vus['c_' + id] && !force) return; S.vus['c_' + id] = 1; sauve(); fileCartes.push({ id, choix }); if (!carteEl.classList.contains('ouverte')) montreCarte(); }
function dessinePerso(pc, nom) {
  const g = pc.getContext('2d'), m = META.persos[nom]; g.clearRect(0, 0, pc.width, pc.height); if (!m || !IMG[nom]) return;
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
  boutons.classList.toggle('choix', !!f.choix); carteEl.classList.add('ouverte'); majPause(); son('carte', .4);
  if (PILOTE) setTimeout(() => boutons.querySelector('button').click(), 50);
}
function fermeCarte() { carteEl.classList.remove('ouverte'); initSon(); montreCarte(); }

/* ---------------- carnet du patron ---------------- */
const carnetEl = document.getElementById('carnet'), btnCarnet = document.getElementById('btn-carnet');
let carnetOuvert = false, ongletCarnet = 'meubles';
btnCarnet.onclick = () => { if (!pose) { initSon(); ouvreCarnet(); } };
carnetEl.querySelector('.fermer').onclick = () => fermeCarnet();
carnetEl.querySelector('.parties-btn').onclick = () => { sauve(); location.replace(location.pathname); };
function ouvreCarnet() { carnetOuvert = true; majPause(); carnetEl.classList.add('ouvert'); rendCarnet(); son('carte', .3); btnCarnet.classList.remove('appel'); }
function fermeCarnet() { carnetOuvert = false; carnetEl.classList.remove('ouvert'); majPause(); }
function crochetsLibres(id) {
  const pris = Object.entries(S.murs).filter(([cle]) => cle !== id).map(([, i]) => i);
  return CROCHETS.flatMap((c, i) => !pris.includes(i) && (!c.ext || a_('cloison')) ? [i] : []);
}
function etatAchat(it) {   // [prix, raison du refus ou '']
  const prix = it.prix();
  const deja = it.place === 'sol' || it.place === 'rue' ? nb(it.id) : (a_(it.id) ? 1 : 0);
  if (it.max && deja >= it.max) return [prix, 'Déjà acquis'];
  if (it.travaux && !a_('cloison')) return [prix, 'Après les travaux'];
  if (it.cuisine && !a_('cuisine2')) return [prix, 'Après l’extension cuisine'];
  if (it.requis && !a_(it.requis)) return [prix, 'Requiert ' + CATALOGUE.find(i => i.id === it.requis).nom];
  if (it.place === 'mur' && !crochetsLibres(it.id).length) return [prix, 'Plus de place au mur'];
  if (it.place !== 'sol' && it.place !== 'rue' && S.argent < prix) return [prix, `Il manque ${Math.ceil(prix - S.argent)} F`];
  return [prix, ''];
}
function vignette(src) {
  const c = document.createElement('canvas'); c.width = 90; c.height = 90; const g = c.getContext('2d');
  if (META.persos[src]) dessinePerso(c, src);
  else charge(src).then(() => { const i = IMG[src]; if (!i) return; const s = Math.min(86 / i.width, 86 / i.height); g.drawImage(i, (90 - i.width * s) / 2, (90 - i.height * s) / 2, i.width * s, i.height * s); });
  return c;
}
function rendCarnet() {
  const tabs = carnetEl.querySelector('.onglets'), liste = carnetEl.querySelector('.liste');
  tabs.innerHTML = ''; for (const [k, n] of CATS) { const b = document.createElement('button'); b.textContent = n; b.className = k === ongletCarnet ? 'actif' : ''; b.onclick = () => { ongletCarnet = k; rendCarnet(); }; tabs.appendChild(b); }
  liste.innerHTML = '';
  carnetEl.querySelector('.solde').textContent = `${Math.floor(S.argent)} F · ★ ${reputation().toFixed(2).replace('.', ',')}`;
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
  for (const it of CATALOGUE.filter(i => i.cat === ongletCarnet)) {
    const [prix, refus] = etatAchat(it);
    const deplace = it.place === 'mur' && a_(it.id);
    const d = document.createElement('div'); d.className = 'article';
    const src = it.img || { pizzaiolo: 'enzo', giulia: 'giulia', toni: 'toni', albert: 'albert' }[it.id];
    if (src) d.appendChild(vignette(src));
    const t = document.createElement('div'); t.className = 'txt'; t.innerHTML = `<b>${it.nom}</b>${deplace ? '' : ' — ' + prix + ' F'}<br><small>${it.desc}</small>`; d.appendChild(t);
    const b = document.createElement('button');
    b.textContent = deplace ? 'Déplacer' : refus || (it.place ? 'Placer' : 'Acheter'); b.disabled = !!refus && !deplace;
    b.onclick = () => achete(it); d.appendChild(b); liste.appendChild(d);
  }
}
function achete(it, ou) {
  const [prix, refus] = etatAchat(it);
  if (it.place === 'mur' && (a_(it.id) || !refus)) { fermeCarnet(); commencePose(it, ou); return; }
  if (refus) return;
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
  if (it.id === 'cuisine2') { rebatir(); son('construit', .7); fermeCarnet(); carte('cuisine2'); }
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
function commencePose(it, ou) {
  pose = { it, x: ou ? ou.x : heros.x, y: ou ? ou.y : Math.min(heros.y + 160, 1480) };
  const mur = it.place === 'mur';
  poseEl.classList.toggle('mur', mur);
  if (mur) {
    pose.crochets = crochetsLibres(it.id);
    choisitCrochet(Math.max(0, pose.crochets.indexOf(S.murs[it.id])));
    if (PILOTE) { valideePose(); return; }
  } else poseEl.querySelector('.pose-texte').textContent = 'Fais glisser pour placer';
  if (it.place === 'rue' && !ou) pose.y = 1885;
  poseEl.classList.add('ouverte'); majPause();
  if (ou) { if (poseValide()) valideePose(); else { pose = null; poseEl.classList.remove('ouverte'); majPause(); } }
}
function poseValide() {
  if (!pose) return false; const { it, x, y } = pose;
  if (it.place === 'mur') return crochetsLibres(it.id).includes(pose.crochets[pose.index]) && (a_(it.id) || S.argent >= it.prix());
  const [lx, ly] = TAILLE_OBJ[it.id] || [30, 20];
  if (it.place === 'rue') { if (!(y > 1855 && y < 1915 && x > 50 && x < 1030) || Math.abs(x - PORTE.x) < 100) return false; }
  else {
    for (const [px, py] of [[x - lx, y - ly], [x + lx, y - ly], [x - lx, y], [x + lx, y]]) { const s = a_('cloison') ? (dans(SALLE2, px, py) || dans(COIN2, px, py)) : dans(SALLE1, px, py); if (!s) return false; }
    if (x + lx > VOIE_FILE.x0 && x - lx < VOIE_FILE.x1 && y > VOIE_FILE.y0 && y - ly < VOIE_FILE.y1) return false;
    if (Math.abs(x - 353) < lx + 50 && y - ly < 730) return false;   // devant le passe-plat
    if (Math.abs(x - PORTE.x) < lx + 40 && y > 1390) return false;  // devant la porte
    if (y - ly < 830 && x - lx < 370) return false;                 // autour de la caisse
  }
  for (const m of [...S.meubles, ...S.chantiers]) { const [mx, my] = TAILLE_OBJ[m.type] || [30, 20]; if (Math.abs(m.x - x) < mx + lx + 30 && Math.abs(m.y - y) < Math.max(my, ly) + 60) return false; }
  return true;
}
function valideePose() {
  if (!poseValide()) return;
  const { it, x, y } = pose;
  const mur = it.place === 'mur', nouveau = !a_(it.id);
  if (mur) {
    if (nouveau) { S.argent -= it.prix(); S.achats[it.id] = 1; }
    S.murs[it.id] = pose.crochets[pose.index];
    son('construit', .6);
  } else S.chantiers.push({ type: it.id, x: Math.round(x), y: Math.round(y), cout: it.prix(), paye: 0 });
  pose = null; poseEl.classList.remove('ouverte'); majPause(); sauve();
  if (mur && nouveau) carte('deco');
}
poseEl.querySelector('.ok').onclick = valideePose;
poseEl.querySelector('.precedent').onclick = () => choisitCrochet(pose.index - 1);
poseEl.querySelector('.suivant').onclick = () => choisitCrochet(pose.index + 1);
poseEl.querySelector('.annule').onclick = () => { pose = null; poseEl.classList.remove('ouverte'); majPause(); };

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
  const r = reputation().toFixed(2).replace('.', ',').replace(/0$/, ''); if (repEl.textContent !== r) repEl.textContent = r;
}

/* ---------------- employés ---------------- */
function va(a, but, dt) { const k = Math.round(but.x) + ',' + Math.round(but.y); if (a.cibleK !== k) { a.cibleK = k; a.chemin = trajet(a, but); } return suit(a, role(a).v, dt); }
function ia(a, dt) {
  const r = role(a); a.t += dt;
  if (a.pause > 0) { a.pause -= dt; a.bouge = false; a.distrait = true; return; } a.distrait = false;
  if (a.travail === 'enfourne') { a.bouge = false; return; }
  let but = null, poste = null;
  if (a.nom === 'enzo' || a.nom === 'rosa') {
    const pret = FOUR.dedans.some(q => q.t >= RECETTES[q.r].four);
    poste = !a.tient && !pret && FOUR.dedans.length < capFour() && PLAN.stock.length ? 'plan' : 'four';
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
          a.butService = [{ x: t.x, y: t.y + 45 }, { x: t.x, y: t.y - 120 }, { x: t.x - 113, y: t.y - 5 }, { x: t.x + 113, y: t.y - 5 }]
            .filter(p => libre(p.x, p.y, 8)).sort((p, q) => dist(a, p) - dist(a, q))[0] || { x: t.x, y: t.y + 35 };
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
      else if (!S.pizzaiolo && commandePour(a, k => FOUR.dedans.some(q => q.r === k && q.t >= RECETTES[k].four))) poste = 'four';
      else if (!caissier && FILE[0]?.etat === 'file' && (!CAISSE.par || CAISSE.par === a) && heros.poste !== 'caisse') poste = 'caisse';
      else but = { x: 470 + 62 * CANDIDATS.serveuse.indexOf(a.nom), y: a_('cloison') ? 770 : 785 };
    }
  }
  if (poste) but = posteLibre(poste, a);
  const arrive = va(a, but, dt);
  a.poste = arrive && poste ? poste : null; if (a.poste) a.dir = POSTES[poste][0].dir;
  if (!arrive && a.bouge && r.distrait && Math.random() < r.distrait * dt * .25) a.pause = 1.6;
}

/* ---------------- joueur automatique (vérification) ---------------- */
let pil = { chemin: [], k: '' }, pilIdx = 0;
const PLAN_PIL = [['table', { x: 410, y: 1380 }], ['affiche'], ['pizzaiolo'], ['marinara'], ['four2'], ['ardoise', { x: 720, y: 1885 }], ['giulia'], ['photo'], ['toni'],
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
let porteOuverte = 0, tAmb = 0;
function glisseVersPoste(z, dt) {
  if (!PREPARATION[z] && z !== 'four') return;
  const sp = POSTES[z].filter(q => !occupe(q, heros)).sort((a, b) => dist(heros, a) - dist(heros, b))[0]; if (!sp) return;
  const d = dist(heros, sp); if (d > 1 && d < 90) { const k = Math.min(1, 420 * dt / d); heros.x += (sp.x - heros.x) * k; heros.y += (sp.y - heros.y) * k; }
}
function maj(dt) {
  lireEntree();
  if (PILOTE) pilote();
  // Marco : déplacement ; quand on lâche le joystick près d'un poste, il s'y cale
  heros.bouge = false;
  heros.bute = false;
  if (IN.x || IN.y) {
    const v = R.vHeros * dt, y0 = heros.y, x0 = heros.x; bouge(heros, IN.x * v, IN.y * v);
    for (const pa of PASSAGES) {   // couloir : on glisse vers le milieu de l'ouverture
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
    heros.dir = dirDe(IN.x, IN.y); heros.pas += dt; heros.bouge = true; heros.poste = zoneDe(heros);
    if (heros.bute && heros.poste) { heros.dir = ZONES[heros.poste].dir; glisseVersPoste(heros.poste, dt); }
    if (!S.vus.bouge) { S.vus.bouge = 1; indEl.style.opacity = 0; }
  } else {
    // arrêté dans une zone : il se tourne vers son meuble et se cale là où les mains tombent juste
    const z = zoneDe(heros); heros.poste = z;
    if (z) { heros.dir = ZONES[z].dir; glisseVersPoste(z, dt); }
  }
  quiPetrit = 0;
  travaille(heros, dt); servir(heros);
  for (const a of equipe) { ia(a, dt); travaille(a, dt); servir(a); }
  boucleSon('petrir', quiPetrit ? .4 : 0);
  for (const q of FOUR.dedans) { const av = q.t; q.t += dt; const f = RECETTES[q.r].four; if (av < f && q.t >= f) son('ding', .35); }
  for (const p of FOUR.passe) p.t += dt;
  const froides = FOUR.passe.filter(p => p.t > 45);
  if (froides.length) { FOUR.passe = FOUR.passe.filter(p => p.t <= 45); effets.push({ type: 'texte', txt: 'Froide, jetée', x: COMPTOIR_PASSE.x, y: COMPTOIR_PASSE.y - 40, t: 0, rouge: 1 }); }
  const brulees = FOUR.dedans.filter(q => q.t >= RECETTES[q.r].four + R.brule);
  if (brulees.length) { FOUR.dedans = FOUR.dedans.filter(q => !brulees.includes(q)); son('brule', .5); effets.push({ type: 'fumee', x: FOUR.x, y: FOUR.y - 150, t: 0 }); carte('brule'); }
  prochaineArrivee -= dt;
  if (prochaineArrivee <= 0) {
    nouveauClient();
    const ard = S.meubles.filter(m => m.type === 'ardoise').length;
    prochaineArrivee = R.arrivee / (reputation() * MOD.arrivee * (1 + .1 * (carteActive().length - 1)) * (1 + .2 * ard * MOD.ardoise)) * (.75 + Math.random() * .5);
  }
  for (const c of clients) {
    c.t += dt;
    if (c.etat === 'entre') { if (suit(c, R.vClient, dt)) { c.etat = 'attend'; c.t = 0; } }
    else if (c.etat === 'attend') { c.attente += dt / (MOD.patience * (equipe.some(e => e.nom === 'paulette') ? 1.2 : 1)); if (c.attente > R.patienceTable) { c.etat = 'fache'; sortie(c); carte('fache'); bilanClient(c, true); } }
    else if (c.etat === 'mange') { if (c.t > R.repas) versCaisse(c); }
    else if (c.etat === 'vers_caisse') { if (suit(c, R.vClient, dt)) { c.etat = 'file'; c.tf = c.tf || 0; c.dir = 4; } }
    else if (c.etat === 'file') { c.tf += dt; if (c.tf > R.patienceFile * (FILE[0] === c ? 1.6 : 1)) { c.etat = 'fache'; sortie(c); carte('fache'); bilanClient(c, true); } }
    else if (c.etat === 'sort' || c.etat === 'fache') { if (suit(c, R.vClient * 1.1, dt)) c.fini = true; }
  }
  clients = clients.filter(c => !c.fini);
  majEvt(dt);
  for (const a of equipe) if (a.fin !== undefined && (a.fin -= dt) <= 0) { equipe = equipe.filter(b => b !== a); const c = { nom: a.nom, x: a.x, y: a.y, dir: 4, pas: 0, etat: 'sort', t: 0, attente: 0 }; sortie(c); clients.push(c); }
  // la porte s'ouvre quand quelqu'un passe
  const pres = [...clients, heros, ...equipe, ...(chat ? [chat] : []), ...(musicien ? [musicien] : [])].some(c => Math.abs(c.x - PORTE.x) < 80 && c.y > 1480 && c.y < 1860);
  if (pres && porteOuverte === 0) { son('porte', .22); setTimeout(() => son('clochette', .28), 150); }
  porteOuverte = Math.max(0, Math.min(1, porteOuverte + (pres ? dt * 5 : -dt * 3)));
  // chantiers : on paie en restant immobile dessus
  for (const ch of [...S.chantiers]) {
    if (heros.bouge || Math.hypot(heros.x - ch.x, (heros.y - ch.y) * 1.4) > 80 || S.argent <= 0) { ch.tic = 0; continue; }
    const n = Math.min(S.argent, ch.cout - ch.paye, Math.max(ch.cout / 1.5, 12) * dt); S.argent -= n; ch.paye += n;
    ch.tic = (ch.tic || 0) + dt; if (ch.tic > .12) { ch.tic = 0; son('bourse', .2); }
    if (ch.paye >= ch.cout - 1e-6) finChantier(ch);
  }
  tAmb -= dt; if (tAmb <= 0) { tAmb = .5; const r = Math.min(1, clients.filter(c => c.etat !== 'sort' && c.etat !== 'fache').length / Math.max(2, TABLES.length * 2));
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
    debut(e) { e.dur = 60; chat = { x: W + 40, y: 1885, etat: 'entre', t: 0, pas: 0, vole: null }; chat.chemin = [{ x: PORTE.x, y: 1885 }, ...trajet({ x: PORTE.x, y: 1872 }, { x: 353, y: 662 })]; annonce('Un chat de gouttière s’est faufilé… surveille la passe !'); },
    fin() { chat = null; } },
  accordeon: { poids: 1, ok: () => true,
    debut(e) { e.dur = 999; musicien = { x: -40, y: 1880, etat: 'arrive', t: 0, pas: 0, dir: 2 }; } ,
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
function majEvt(dt) {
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
function bilanClient(c, fache) {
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
    c.chemin = [...trajet(c, { x: PORTE.x, y: 1860 }), { x: W + 60, y: 1885 }];
  }
  const fini = (() => { c.bouge = false; while (c.chemin && c.chemin.length) { if (!marche(c, c.chemin[0], vit, dt)) return false; c.chemin.shift(); } return true; })();
  if (c.etat === 'entre' && fini) { c.etat = 'guette'; c.t = 0; }
  else if (c.etat === 'guette') {
    if (FOUR.passe.length && c.t > 4) {
      c.vole = FOUR.passe.pop().r; c.etat = 'vole'; effets.push({ type: 'texte', txt: 'Le chat a volé une pizza !', x: c.x, y: c.y - 120, t: 0, rouge: 1 });
      c.chemin = [...trajet(c, { x: PORTE.x, y: 1860 }), { x: -60, y: 1885 }];
    } else if (c.t > 20) { c.etat = 'fuit'; c.chemin = [...trajet(c, { x: PORTE.x, y: 1860 }), { x: W + 60, y: 1885 }]; }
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
  else if (m.etat === 'joue' && m.t > 90) { m.etat = 'part'; MOD.patience = 1; MOD.pourboire = 0; musique(false); m.chemin = [...trajet(m, { x: PORTE.x, y: 1860 }), { x: -60, y: 1885 }]; }
  else if (m.etat === 'boude' && m.t > 20) { m.etat = 'part'; MOD.patience = 1; musique(false); m.chemin = [{ x: -60, y: 1885 }]; }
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
  cx.fillStyle = `rgba(40,60,90,${.26 * e})`; cx.fillRect(0, 0, vw, vh);
  cx.strokeStyle = `rgba(215,228,248,${.7 * e})`; cx.lineWidth = 2; cx.beginPath();
  const t = ms / 1000;
  for (let i = 0; i < 130; i++) { const x = ((i * 97.3 + t * 140) % (vw + 60)) - 30, y = ((i * 211.7 + t * 900) % (vh + 40)) - 20; cx.moveTo(x, y); cx.lineTo(x - 5, y + 18); }
  cx.stroke();
}

/* ---------------- dessin ---------------- */
function obj(n, x, y, l, alpha = 1) { const i = IMG[n]; if (!i) return; if (!l) l = META.objets[n].l; const h = l * i.height / i.width; cx.globalAlpha = alpha; cx.drawImage(i, x - l / 2, y - h, l, h); cx.globalAlpha = 1; }
// client assis vu de dos : le haut de sa pose de marche « haut », la taille fondue sur le tabouret
const DOS = {}, DOS_FR = .68;
function dos(nom) {
  if (DOS[nom]) return DOS[nom];
  const m = META.persos[nom], i = IMG[nom]; if (!i || !m || !i.complete) return null;
  const h = Math.round(m.h * DOS_FR), c = document.createElement('canvas'); c.width = m.w; c.height = h;
  const g = c.getContext('2d'); g.drawImage(i, 0, 4 * m.h, m.w, h, 0, 0, m.w, h);
  g.globalCompositeOperation = 'destination-out';
  const d = g.createLinearGradient(0, h - 12, 0, h); d.addColorStop(0, 'rgba(0,0,0,0)'); d.addColorStop(1, 'rgba(0,0,0,1)');
  g.fillStyle = d; g.fillRect(0, h - 12, m.w, 12);
  return (DOS[nom] = c);
}
function assisDos(c, ms) {
  const t = ms / 1000;
  const pl = c.place, m = META.persos[c.nom], img = dos(c.nom); if (!img) return;
  const s = 1 / m.d, mange = c.etat === 'mange';
  const hoche = mange ? Math.max(0, Math.sin(t * 5 + pl.x)) * 3 : Math.sin(t * 1.3 + pl.x) * .8;
  const assise = pl.table.y - 80;
  cx.drawImage(img, pl.x - m.ax * s, assise - img.height * s + hoche, img.width * s, img.height * s);
}
function perso(nom, x, y, ligne, col) { const m = META.persos[nom], i = IMG[nom]; if (!i || !m) return; const s = 1 / m.d; cx.drawImage(i, col * m.w, ligne * m.h, m.w, m.h, x - m.ax * s, y - m.ay * s, m.w * s, m.h * s); }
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
function dessineActeur(a, temps) {
  const auPlan = a.travail === 'petrit' && (a.nom === 'marco' || metier(a) === 'commis') && IMG[a.nom + '-travail'];
  ombre(a.x, a.y - (auPlan ? PETRIR_DY : 0), 30);
  const tr = a.travail, f4 = Math.floor(temps / 160) % 4, tv = IMG[a.nom + '-travail'];
  if (tr === 'petrit' && auPlan) { const y = a.y - PETRIR_DY; perso(a.nom + '-travail', a.x, y, 0, f4); const station = PREPARATION[a.poste]; if (station) { anneau(a.x + 62, y - 130, station.prog, '#f2b632'); if (station.recette) pizzaIcone(cx, a.x + 62, y - 130, 12, station.recette); } }
  else if (tr === 'enfourne' && tv && ['marco', 'enzo', 'rosa'].includes(a.nom)) perso(a.nom + '-travail', a.x, a.y, a.nom === 'marco' ? 1 : 0, Math.min(3, Math.floor(a.tTravail / R.enfourner * 4)));
  else if (tr === 'encaisse' && tv && (a.nom === 'marco' || metier(a) === 'caissier')) { perso(a.nom + '-travail', a.x, a.y, a.nom === 'marco' ? 2 : 0, f4); if (FILE[0]) anneau(a.x, a.y - 185, FILE[0].t / tEncaissement(a), '#3f6b35'); }
  else {
    const plateau = a.tient && a.tient.k === 'pizza' && META.persos[a.nom].cols >= 8 && (a.nom === 'marco' || metier(a) === 'serveuse');
    perso(a.nom, a.x, a.y, a.dir, (plateau ? 4 : 0) + cadre(a));
    if (a.tient) pizzaIcone(cx, a.x + (plateau ? 0 : 26), a.y - (plateau ? 178 : 72), plateau ? 15 : 22, a.tient.r, a.tient.k === 'pate');
    if (tr === 'encaisse' && FILE[0]) anneau(a.x, a.y - 185, FILE[0].t / tEncaissement(a), '#3f6b35');
  }
  if (a.distrait) texte('?', a.x + 30, a.y - 160, 40, '#b8362a');
}
const NOM_AFF = { enzo: 'Enzo', rosa: 'Rosa', giulia: 'Giulia', toni: 'Toni', albert: 'Albert', lucia: 'Lucia', paulette: 'Paulette', momo: 'Momo', josette: 'Josette' };
const NOM_ITEM = { table: 'Table', plante: 'Plante', drapeau: 'Drapeau', ardoise: 'Ardoise' };

function dessineDeco(id, i, alpha = 1) {
  const crochet = CROCHETS[i], it = CATALOGUE.find(x => x.id === id);
  if (!crochet || !it || !META.objets[it.img]) return;
  const largeur = i < 4 ? META.objets[it.img].l : Math.min(115, META.objets[it.img].l);
  obj(it.img, crochet.x, crochet.y, largeur, alpha);
}

function dessine(temps) {
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#2b1a10'; cx.fillRect(0, 0, cv.width, cv.height);
  const k = zoom * dpr, lw = vw / zoom, lh = vh / zoom, centre = pose || heros;
  cam.x = Math.max(Math.min(centre.x - lw / 2, W - lw), 0); cam.y = Math.max(Math.min(centre.y - lh * .55, H - lh), 0);
  if (lw > W) cam.x = (W - lw) / 2; if (lh > H) cam.y = (H - lh) / 2;
  cx.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k);
  const fond = a_('cloison') && IMG['fond-n1b'] ? IMG['fond-n1b'] : IMG['fond-n1']; if (fond) cx.drawImage(fond, 0, 0, W, H);
  for (const [id, i] of Object.entries(S.murs)) {
    if (!CROCHETS[i]?.avant && !(pose?.it.id === id)) dessineDeco(id, i);
  }
  for (const [nom, zz] of Object.entries(ZONES)) for (const z of zz.r) {   // les tapis pointillés : là où Marco travaille
    if (!zoneActive(nom)) continue;
    if (nom === 'caisse' && equipe.some(e => e.poste === 'caisse') && heros.poste !== 'caisse') continue;
    const on = heros.poste === nom;
    cx.save(); cx.globalAlpha = on ? .85 : .3 + .1 * Math.sin(temps / 300); cx.strokeStyle = '#f2b632'; cx.lineWidth = 4; cx.setLineDash([10, 7]);
    cx.beginPath(); cx.roundRect(z.x0 + 6, z.y0 + 4, z.x1 - z.x0 - 12, z.y1 - z.y0 - 8, 16); cx.stroke(); cx.restore();
  }
  for (const ch of S.chantiers) {
    const pres = Math.hypot(heros.x - ch.x, (heros.y - ch.y) * 1.4) < 80;
    obj('case', ch.x, ch.y + 40, 170, pres ? 1 : .85);
    texte(NOM_ITEM[ch.type] || ch.type, ch.x, ch.y - 22, 24); texte(`${Math.ceil(ch.cout - ch.paye)} F`, ch.x, ch.y + 8, 28, ch.paye > 0 ? '#3f6b35' : '#b8362a');
    if (!pres || heros.bouge) texte(pres ? 'Arrête-toi pour payer' : 'Arrête-toi dessus', ch.x, ch.y + 34, 17, '#4a2a18');
  }
  const L = [];
  const cleFond = fond === IMG['fond-n1b'] ? 'b' : 'a';
  if (fond) for (const m of MURS_AVANT) L.push({ y: m.sol, f: () => {
    if (m.nom === 'facade' && porteOuverte > .05 && a_('cloison')) { cx.globalAlpha = porteOuverte * .85; cx.fillStyle = '#2a1d14'; cx.fillRect(m.trou.x0, m.trou.y0, m.trou.x1 - m.trou.x0, 1815 - m.trou.y0); cx.globalAlpha = 1; }
    cx.drawImage(murAvant(m, fond, cleFond), m.x0, m.y0);
    if (m.nom === 'cuisine') {   // ce qui est accroché au mur de la cuisine, puis les pizzas posées sur le passe-plat
      for (const [id, i] of Object.entries(S.murs)) {
        if (CROCHETS[i]?.avant && !(pose?.it.id === id)) dessineDeco(id, i);
      }
      FOUR.passe.forEach((pz, i) => { const n = FOUR.passe.length; pizzaPosee(COMPTOIR_PASSE.x + (i - (n - 1) / 2) * (n > 3 ? 30 : 36), COMPTOIR_PASSE.y - 2, 17, pz.r, pz.t > 30); });
    }
  } });
  L.push({ y: FOUR.y, f: () => {
    const fumee = FOUR.dedans.some(q => q.t > RECETTES[q.r].four + R.brule * .55);
    const allume = FOUR.dedans.length > 0;
    const sprite = a_('four4') ? 'n4-four' : a_('four2') ? (allume ? 'four-allume' : 'four')
      : fumee ? 'n1-four-fumee' : allume ? 'n1-four-allume' : 'n1-four';
    obj(sprite, FOUR.x, FOUR.y, a_('four2') ? 180 : undefined);
    FOUR.dedans.forEach((q, i) => {
      const grand = capFour() === 4;
      const f = RECETTES[q.r].four, bx = FOUR.x - (grand ? 65 : 40) + (grand ? i % 2 * 80 : 0);
      const by = FOUR.y + 14 + (grand ? Math.floor(i / 2) : i) * 14, w = grand ? 56 : 90;
      cx.fillStyle = 'rgba(74,42,24,.55)'; cx.fillRect(bx, by, w, 9);
      if (q.t < f) { cx.fillStyle = '#f0a33a'; cx.fillRect(bx, by, w * q.t / f, 9); }
      else { const u = (q.t - f) / R.brule, cl = u > .5 && Math.floor(temps / 150) % 2; cx.fillStyle = cl ? '#fff' : u > .5 ? '#b8362a' : '#3f9b35'; cx.fillRect(bx, by, w * (1 - u), 9); }
      pizzaIcone(cx, bx - 14, by + 4, 10, q.r);
    });
    const pret = FOUR.dedans.find(q => q.t >= RECETTES[q.r].four); if (pret) bulle(FOUR.x, FOUR.y - 224, undefined, pret.r);
  } });
  if (a_('cuisine2')) L.push({ y: ANNEXE.y, f: () => obj('n3-plan', ANNEXE.x, ANNEXE.y, 160) });
  L.push({ y: PLAN.y, f: () => {
    obj(PLAN.stock.length ? 'n1-plan-garnie' : PLAN.prog > 0 ? 'n1-plan-pate' : 'n1-plan', PLAN.x, PLAN.y);
    const espacement = PLAN.stock.length > 3 ? 23 : 34;
    PLAN.stock.forEach((r, i) => { cx.save(); cx.translate(PLAN.x - 42 + i * espacement, PLAN.y - 122); cx.scale(1, .62); pizzaIcone(cx, 0, 0, 15, r, 1); cx.restore(); });
  } });
  L.push({ y: CAISSE.y, f: () => obj(a_('caisse2') ? 'comptoir' : 'n1-caisse', CAISSE.x, CAISSE.y, a_('caisse2') ? 148 : undefined) });
  L.push({ y: 430, f: () => obj('sac-farine', 515, 432) });
  for (const m of S.meubles) {
    if (m.type === 'table') { L.push({ y: m.y - 60, f: () => obj('n1-table', m.x, m.y) }); continue; }
    L.push({ y: m.y, f: () => { obj(m.type, m.x, m.y); if (m.type === 'ardoise') { texte('PIZZE', m.x, m.y - 72, 15, '#fbf1de', '#2f3a33'); texte('dès 8 F', m.x, m.y - 54, 13, '#fbf1de', '#2f3a33'); } } });
  }
  for (const t of TABLES) for (const pl of t.places) if (pl.client && pl.client.etat === 'mange') L.push({ y: t.y - 59, f: () => pizzaPosee(t.x + (pl.cote ? 66 : -66), t.y - 128, 18, pl.client.commande) });
  if (porteOuverte > .05 && !a_('cloison')) L.push({ y: 1560, f: () => {   // sans son linteau : celui de la façade, plus haut, sert de linteau
    const ouv = porteOuverte > .6; cx.save(); cx.beginPath(); cx.rect(0, ouv ? 1641 : 1600, W, 400); cx.clip();
    obj(ouv ? 'porte-ouverte' : 'porte-entrouverte', PORTE.x, PORTE.y, 150); cx.restore();
  } });
  for (const c of clients) {
    const assis = c.etat === 'attend' || c.etat === 'mange';
    if (assis) L.push({ y: c.place.table.y - 50, f: () => { assisDos(c, temps); if (c.critique && c.etat === 'attend' && Math.sin(temps / 700) > .7) texte('✎', c.place.x + 34, c.place.table.y - 150, 26, '#4a2a18'); if (c.etat === 'attend') bulle(c.place.x, c.place.table.y - 200, 1 - c.attente / R.patienceTable, c.commande); } });
    else L.push({ y: c.y, f: () => { ombre(c.x, c.y, 26); perso(c.nom, c.x, c.y, c.dir, cadre(c)); if (c.etat === 'fache') texte('Hmpf !', c.x, c.y - 165, 24, '#b8362a'); if (c.etat === 'file') bulle(c.x, c.y - 165, 1 - c.tf / (R.patienceFile * 1.6), null, 'F'); } });
  }
  if (chat) L.push({ y: chat.y, f: () => dessineChat(chat, temps) });
  if (musicien) L.push({ y: musicien.y, f: () => dessineMusicien(musicien) });
  L.push({ y: heros.y, f: () => dessineActeur(heros, temps) });
  for (const a of equipe) L.push({ y: a.y, f: () => { dessineActeur(a, temps); texte(a.label || NOM_AFF[a.nom] || '', a.x, a.y + 26, 18, '#fbf1de', '#4a2a18'); } });
  L.sort((a, b) => a.y - b.y); for (const o of L) o.f();
  if (pose?.it.place === 'mur') {
    pose.crochets.forEach((k, i) => {
      const c = CROCHETS[k];
      const selection = i === pose.index;
      texte(String(i + 1), c.x, c.y + 18, selection ? 26 : 20, selection ? '#f2b632' : '#fbf1de', '#4a2a18');
    });
    dessineDeco(pose.it.id, pose.crochets[pose.index], .92);
    poseEl.querySelector('.ok').disabled = !poseValide();
  } else if (pose) {   // l'objet suit le doigt, vert si on peut le poser
    const ok = poseValide(), it = pose.it, [lx, ly] = TAILLE_OBJ[it.id] || [30, 20];
    if (it.place !== 'rue') { cx.fillStyle = 'rgba(80,50,20,.15)'; cx.fillRect(VOIE_FILE.x0, VOIE_FILE.y0, VOIE_FILE.x1 - VOIE_FILE.x0, VOIE_FILE.y1 - VOIE_FILE.y0); }
    obj(it.img, pose.x, pose.y, META.objets[it.img].l, .75);
    cx.strokeStyle = ok ? '#3f9b35' : '#b8362a'; cx.lineWidth = 5; cx.setLineDash([12, 8]); cx.strokeRect(pose.x - lx, pose.y - ly - 60, lx * 2, ly + 64); cx.setLineDash([]);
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
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  dessinePluie(temps);
  if (doigt.id !== null && !pose) {
    cx.fillStyle = 'rgba(251,241,222,.25)'; cx.strokeStyle = 'rgba(74,42,24,.5)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(doigt.ox, doigt.oy, 55, 0, Math.PI * 2); cx.fill(); cx.stroke();
    cx.fillStyle = 'rgba(251,241,222,.85)'; cx.beginPath(); cx.arc(doigt.ox + IN.x * 55, doigt.oy + IN.y * 55, 24, 0, Math.PI * 2); cx.fill(); cx.stroke();
  }
}

/* ---------------- démarrage ---------------- */
let avant = 0, fps = 60;
function boucle(t) {
  const brut = Math.min(.05, (t - avant) / 1000 || 0); avant = t; if (brut > 0) fps = fps * .95 + .05 / brut;
  if (!enPause) { const pas = brut * VITESSE, n = Math.ceil(VITESSE); for (let i = 0; i < n; i++) maj(pas / n); }
  dessine(t); requestAnimationFrame(boucle);
}
(async () => {
  META = await (await fetch('a/sprites.json')).json();
  await Promise.all(['fond-n1', 'marco', 'marco-travail', 'n1-four', 'n1-four-allume', 'n1-four-fumee', 'n1-plan', 'n1-plan-pate', 'n1-plan-garnie',
    'n1-caisse', 'n1-table', 'pizza-brulee', 'case', 'sac-farine', 'porte-entrouverte', 'porte-ouverte'].map(charge));
  document.getElementById('charge').remove();
  rebatir();
  for (const id of Object.keys(POSTE_EMB)) if (a_(id) && recrue(id)) engage(id, recrue(id));
  if (S.pizzaiolo) embauche(S.pizzaiolo, POSTES.four[1].x, POSTES.four[1].y);
  if (S.vus.bouge) indEl.style.opacity = 0;
  if (!S.vus.encaisse) btnCarnet.classList.add('cache');
  const demarre = () => {
    carte('intro');
    if (P.get('evt') && EVENEMENTS[P.get('evt')]) { S.vus.encaisse = 1; prochainEvt = 3; dernierEvt = ''; forceEvt = P.get('evt'); }
    requestAnimationFrame(boucle);
  };
  // page d'accueil : le titre, l'illustration, un bouton (qui débloque aussi le son sur téléphone)
  const acc = document.getElementById('accueil');
  if (PILOTE || P.get('evt') || P.has('direct')) demarre();
  else {
    rendParties(acc, () => { acc.classList.add('cache'); initSon(); son('clochette', .5); demarre(); });
    acc.classList.remove('cache');
  }
  Promise.all([...PERSOS_CLIENTS, 'giulia', 'enzo', 'rosa', 'toni', 'albert', 'enzo-travail', 'rosa-travail', 'toni-travail', 'albert-travail',
    'affiche', 'photo', 'plante', 'drapeau', 'ardoise', 'guirlande', 'tableau', 'four', 'four-allume', 'n4-four', 'comptoir', 'n3-plan', 'fond-n1b',
    'assiette', 'pate-crue', 'froide', 'brulee', 'lucia', 'paulette', 'momo', 'josette', 'momo-travail', 'josette-travail', 'touriste', 'anglaise', 'critique', 'mariee', 'chat', 'accordeoniste',
    ...Object.keys(RECETTES).map(k => 'p-' + k).filter(n => META.objets[n])].map(charge));
  setInterval(() => { if (S.vus.encaisse && btnCarnet.classList.contains('cache')) { btnCarnet.classList.remove('cache'); btnCarnet.classList.add('appel'); } }, 500);
})();

/* ---------------- les parties (page d'accueil) ---------------- */
function resumePartie(n) {
  let d = null; try { d = JSON.parse(localStorage.getItem(cleDe(n))); } catch (e) {}
  if (!d || !d.vus || !d.vus.c_intro) return null;
  const a = d.achats || {}, equipe = (d.pizzaiolo ? 1 : 0) + Object.keys(POSTE_EMB).filter(k => a[k]).length;
  const lieu = a.cloison ? 'Boui-boui agrandi' : 'Boui-boui';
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
        try { localStorage.removeItem(cleDe(n)); } catch (e) {}
        if (n === PARTIE) location.replace(location.pathname); else rendParties(acc, joue);
      };
      d.appendChild(x);
    }
    liste.appendChild(d);
  }
}
const versAccueil = () => location.replace(location.pathname);

window.JEU = { pizzaIcone, achete, CATALOGUE, get dbg() { return { enPause, pose: !!pose, carnetOuvert, carte: carteEl.classList.contains("ouverte"), pil: pil.chemin.slice(0, 3), pilIdx, IN }; }, get audio() { return AC && { etat: AC.state, sons: Object.keys(BUF).length }; }, S, heros, FOUR, PLAN, FILE,
  get clients() { return clients; }, get equipe() { return equipe; }, get fps() { return fps; }, get tables() { return TABLES.length; }, get evt() { return EVT && { id: EVT.id, t: Math.round(EVT.t), chat: chat && chat.etat, mus: musicien && musicien.etat }; }, lance: lanceEvt, MOD };
