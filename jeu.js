// Pizzeria del Spaghetti de la Mamma Mia Calzone — boucle v2 : le boui-boui
// Monde : le décor fait 1080 × 1920 unités. Chaque personnage est dessiné par ses pieds (x, y).
// Lire CAHIER.md avant de modifier.

const W = 1080, H = 1920;
const P = new URLSearchParams(location.search);
const VITESSE = +(P.get('vitesse') || 1);          // accéléré pour les tests
const PILOTE = P.has('pilote');                     // joueur automatique (protocole de vérification)
const CLE = 'pizzeria.v2';
if (P.has('neuf')) try { localStorage.removeItem(CLE); } catch (e) {}

/* ---------------- réglages ---------------- */
const R = {
  vHeros: 320, vClient: 165,
  petrir: 3, cuisson: 6, brule: 7,          // secondes ; une pizza prête brûle au bout de « brule » secondes
  encaisser: 1.2, enfourner: .5,
  prix: 10, pourboireMax: 3,
  patienceTable: 60, patienceFile: 35, repas: 6,
  arrivee: 15,                              // secondes entre deux clients, divisé par la réputation
  stockPlan: 3, passe: 4,
};
const PERSOS_CLIENTS = ['ouvrier', 'dame', 'etudiant', 'monsieur', 'jeunehomme', 'jeunefemme', 'mamie'];

/* ---------------- plan du boui-boui ---------------- */
const CUISINE = { x0: 105, x1: 530, y0: 410, y1: 495 };   // bande praticable devant le four et le plan
const PASSE = { x0: 318, x1: 388, y0: 470, y1: 640 };      // passe-plat entre cuisine et salle
const SALLE1 = { x0: 118, x1: 522, y0: 625, y1: 1520 };    // salle d'origine
const SALLE2 = { x0: 118, x1: 975, y0: 625, y1: 1520 };    // après l'agrandissement
const COIN2 = { x0: 560, x1: 975, y0: 420, y1: 640 };      // le haut de l'ancienne boutique voisine
const PORTE = { x: 470, y: 1810 };
const ZONE = { four: { x: 190, y: 458 }, plan: { x: 420, y: 458 }, caisse: { x: 272, y: 712 } };
const FOUR = { x: 190, y: 400, dedans: [], passe: 0 };
const PLAN = { x: 420, y: 400, stock: 0, prog: 0 };
const CAISSE = { x: 178, y: 718 };
const FILE = [];                                             // clients qui attendent pour payer
const slotFile = i => ({ x: 178 - (i > 8 ? 60 : 0), y: 805 + (i > 8 ? i - 9 : i) * 68 });   // deuxième colonne si la file est longue

const TABLES = [
  { id: 't1', x: 360, y: 1030 }, { id: 't2', x: 360, y: 1340 },
  { id: 't3', x: 760, y: 1030 }, { id: 't4', x: 760, y: 1340 }, { id: 't5', x: 760, y: 740 },
];
for (const t of TABLES) t.places = [
  { table: t, x: t.x - 40, y: t.y - 22, cote: 0, client: null },   // tabouret de gauche, regarde à droite
  { table: t, x: t.x + 42, y: t.y - 22, cote: 1, client: null },   // tabouret de droite, regarde à gauche
];

// achats sur cases au sol, dans l'ordre ; les deux prochains sont visibles
const A1 = { x: 200, y: 1460 }, A2 = { x: 330, y: 1470 };
const CASES = [
  { id: 't2', x: 360, y: 1310, cout: 15, nom: 'Table' },
  { id: 'affiche', ...A1, cout: 10, nom: 'Affiche', deco: 1 },
  { id: 'pizzaiolo', ...A2, cout: 55, nom: 'Pizzaiolo' },
  { id: 'four2', ...A1, cout: 60, nom: 'Four ×2' },
  { id: 'giulia', ...A2, cout: 80, nom: 'Serveuse' },
  { id: 'photo', ...A1, cout: 25, nom: 'Photo', deco: 1 },
  { id: 'toni', ...A2, cout: 100, nom: 'Commis' },
  { id: 'cloison', x: 500, y: 1180, cout: 180, nom: 'Agrandir' },
  { id: 't3', x: 760, y: 1000, cout: 110, nom: 'Table' },
  { id: 'plante', x: 930, y: 1460, cout: 40, nom: 'Plante', deco: 1 },
  { id: 't4', x: 760, y: 1310, cout: 140, nom: 'Table' },
  { id: 'albert', ...A2, cout: 160, nom: 'Caissier' },
  { id: 't5', x: 760, y: 715, cout: 180, nom: 'Table' },
];
const DECO = {
  affiche: { img: 'affiche', x: 215, y: 600, l: 95, mur: 1 },
  photo: { img: 'photo', x: 470, y: 598, l: 72, mur: 1 },
  plante: { img: 'plante', x: 930, y: 1500, l: 95 },
};

/* ---------------- état et sauvegarde ---------------- */
const S = { argent: 0, faits: [], payes: {}, vus: {}, pizzaiolo: null };
try { Object.assign(S, JSON.parse(localStorage.getItem(CLE)) || {}); } catch (e) {}
if (P.has('atelier')) S.argent += 500;
const fait = id => S.faits.includes(id);
function sauve() { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) {} }
setInterval(sauve, 3000);
addEventListener('pagehide', sauve);
const reputation = () => 1 + CASES.filter(c => c.deco && fait(c.id)).length * .25 + (fait('cloison') ? .25 : 0);
const capFour = () => fait('four2') ? 2 : 1;

/* ---------------- images ---------------- */
const IMG = {}; let META;
const charge = n => new Promise(ok => { const i = new Image(); i.onload = () => { IMG[n] = i; ok(); }; i.onerror = ok; i.src = `a/${n}.webp`; });

/* ---------------- sons (Web Audio : boucles sans couture) ---------------- */
const SONS_LISTE = ['construit', 'niveau', 'carte', 'decouverte', 'bourse', 'clochette', 'porte', 'ding', 'caisse', 'petrir', 'brule', 'salle-calme', 'salle-pleine'];
let AC = null; const BUF = {}, BOUCLES = {};
function initSon() {   // l'audio ne démarre qu'après un premier geste (règle des navigateurs)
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
  if (!b) {
    const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = BUF[n]; s.loop = true; g.gain.value = 0;
    s.connect(g).connect(AC.destination); s.start(0, Math.random() * BUF[n].duration); b = BOUCLES[n] = { g };
  }
  b.g.gain.setTargetAtTime(vol, AC.currentTime, n === 'petrir' ? .15 : 1.5);
}
addEventListener('visibilitychange', () => { if (document.hidden) sauve(); if (!AC) return; document.hidden ? AC.suspend() : AC.resume(); });

/* ---------------- toile et caméra ---------------- */
const cv = document.getElementById('jeu'), cx = cv.getContext('2d');
let dpr = 1, vw = 0, vh = 0, zoom = 1;
const cam = { x: 0, y: 0 };
function taille() {
  dpr = Math.min(devicePixelRatio || 1, 2.5); vw = innerWidth; vh = innerHeight;
  cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  zoom = vw / vh < .8 ? vw / 640 : vh / 1150;   // portrait : 640 unités de large ; paysage : 1150 de haut
}
addEventListener('resize', taille); taille();

/* ---------------- entrées : doigt et clavier ---------------- */
const IN = { x: 0, y: 0 }; const doigt = { id: null, ox: 0, oy: 0, x: 0, y: 0 }; const touches = {};
cv.addEventListener('pointerdown', e => {
  initSon(); if (doigt.id !== null) return;
  Object.assign(doigt, { id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY });
  cv.setPointerCapture(e.pointerId);
});
cv.addEventListener('pointermove', e => { if (e.pointerId === doigt.id) { doigt.x = e.clientX; doigt.y = e.clientY; } });
const lache = e => { if (e.pointerId === doigt.id) doigt.id = null; };
cv.addEventListener('pointerup', lache); cv.addEventListener('pointercancel', lache);
addEventListener('keydown', e => { touches[e.key.toLowerCase()] = 1; initSon(); });
addEventListener('keyup', e => { touches[e.key.toLowerCase()] = 0; });
function lireEntree() {
  let x = 0, y = 0;
  if (doigt.id !== null) {
    const dx = doigt.x - doigt.ox, dy = doigt.y - doigt.oy, d = Math.hypot(dx, dy), r = 55;
    if (d > 6) { const k = Math.min(1, d / r) / d; x = dx * k; y = dy * k; }
  }
  const t = touches;
  if (t.arrowleft || t.q || t.a) x -= 1; if (t.arrowright || t.d) x += 1;
  if (t.arrowup || t.z || t.w) y -= 1; if (t.arrowdown || t.s) y += 1;
  const n = Math.hypot(x, y); if (n > 1) { x /= n; y /= n; }
  IN.x = x; IN.y = y;
}

/* ---------------- géométrie ---------------- */
const dans = (r, x, y) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1;
const tablesOuvertes = () => TABLES.filter(t => t.id === 't1' || fait(t.id));
const allee = () => fait('cloison') ? 560 : 485;
let OBST = [];
function obstacles() {
  const o = [{ x0: FOUR.x - 80, x1: FOUR.x + 80, y0: FOUR.y - 70, y1: FOUR.y + 4 }, { x0: PLAN.x - 82, x1: PLAN.x + 82, y0: PLAN.y - 70, y1: PLAN.y + 4 },
    { x0: CAISSE.x - 58, x1: CAISSE.x + 58, y0: CAISSE.y - 55, y1: CAISSE.y + 2 }];
  for (const t of tablesOuvertes()) o.push({ x0: t.x - 92, x1: t.x + 92, y0: t.y - 105, y1: t.y + 4 });
  if (fait('plante')) o.push({ x0: DECO.plante.x - 40, x1: DECO.plante.x + 40, y0: DECO.plante.y - 30, y1: DECO.plante.y + 2 });
  return o;
}
function libre(x, y) {
  const salle = fait('cloison') ? (dans(SALLE2, x, y) || dans(COIN2, x, y)) : dans(SALLE1, x, y);
  if (!(dans(CUISINE, x, y) || dans(PASSE, x, y) || salle)) return false;
  for (const o of OBST) if (dans(o, x, y)) return false;
  return true;
}
function bouge(a, dx, dy) { if (libre(a.x + dx, a.y)) a.x += dx; if (libre(a.x, a.y + dy)) a.y += dy; }
function degage(a) {
  if (libre(a.x, a.y)) return;
  for (let r = 10; r < 300; r += 10) for (let k = 0; k < 16; k++) {
    const x = a.x + Math.cos(k * Math.PI / 8) * r, y = a.y + Math.sin(k * Math.PI / 8) * r;
    if (libre(x, y)) { a.x = x; a.y = y; return; }
  }
}
const zoneDe = p => p.y < 520 ? 'cuisine' : 'salle';
function trajet(a, b) {   // points de passage : allée centrale, passe-plat
  if (dans(PASSE, a.x, a.y) && !dans(PASSE, b.x, b.y)) {   // depuis le passe-plat : on en sort d'abord par le bon côté
    const s = b.y < 520 ? { x: 353, y: 462 } : { x: 353, y: 650 };
    return [{ x: 353, y: a.y }, s, ...trajet(s, b)];
  }
  const pts = [], za = zoneDe(a), zb = zoneDe(b), X = allee();
  const pres = (p, q) => Math.abs(p.y - q.y) < 160 && p.y < 800 && q.y < 800;   // haut de salle : pas besoin de l'allée
  if (za === 'salle' && zb === 'salle') { if (!pres(a, b)) pts.push({ x: X, y: a.y }, { x: X, y: b.y }); }
  else if (za === 'salle') { pts.push({ x: X, y: a.y }, { x: X, y: 660 }, { x: 353, y: 650 }, { x: 353, y: 470 }, { x: b.x, y: 470 }); }
  else if (zb === 'salle') { pts.push({ x: a.x, y: 470 }, { x: 353, y: 470 }, { x: 353, y: 650 }); if (!pres({ y: 650 }, b)) pts.push({ x: X, y: 660 }, { x: X, y: b.y }); }
  else pts.push({ x: a.x, y: 462 }, { x: b.x, y: 462 });
  pts.push({ x: b.x, y: b.y });
  return pts;
}
const dirDe = (dx, dy) => ((2 - Math.round(Math.atan2(dy, dx) / (Math.PI / 4))) % 8 + 8) % 8;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

/* ---------------- acteurs ---------------- */
// rôle → ce que l'acteur sait faire
const ROLES = {
  marco: { petrit: 1, enfourne: 1, sort: 1, sert: 1, encaisse: 1, passe: 1, v: R.vHeros, petrir: R.petrir, encaisser: R.encaisser },
  enzo: { enfourne: 1, sort: 1, prendPate: 1, v: 330, distrait: .2 },
  rosa: { enfourne: 1, sort: 1, prendPate: 1, v: 260, distrait: 0 },
  giulia: { sert: 1, passe: 1, sort: 1, encaisse: 1, v: 390, encaisser: 1.4, distrait: .15 },
  toni: { petrit: 1, v: 260, petrir: 4.2 },
  albert: { encaisse: 1, v: 230, encaisser: .9 },
};
const heros = acteur('marco', 353, 700);
let equipe = [];
let clients = [], effets = [];
let prochaineArrivee = 2;

function acteur(nom, x, y) { return { nom, x, y, dir: 0, pas: 0, tient: null, bouge: false, chemin: null, travail: null, tTravail: 0, cible: null, t: 0, pause: 0 }; }
function embauche(nom, x, y) { const a = acteur(nom, x, y); equipe.push(a); return a; }

function servirPoint(pl) { return { x: pl.x + (pl.cote ? 30 : -30), y: pl.table.y + 46 }; }

function nouveauClient() {
  const places = tablesOuvertes().flatMap(t => t.places).filter(p => !p.client);
  if (!places.length) return;
  const dispo = PERSOS_CLIENTS.filter(n => IMG[n]); if (!dispo.length) return;
  const pl = places[Math.floor(Math.random() * places.length)];
  const c = { nom: dispo[Math.floor(Math.random() * dispo.length)], x: PORTE.x + (Math.random() * 20 - 10), y: 1860, dir: 4, pas: 0,
    place: pl, etat: 'entre', t: 0, attente: 0 };
  pl.client = c;
  const bas = pl.table.y + 46, X = allee();
  c.chemin = [{ x: PORTE.x, y: 1500 }, { x: X, y: bas }, { x: pl.x, y: bas }, { x: pl.x, y: pl.y }];
  clients.push(c);
}
function versCaisse(c) {
  const pl = c.place, bas = pl.table.y + 46;
  c.etat = 'vers_caisse'; c.t = 0; FILE.push(c);
  const s = slotFile(FILE.length - 1);
  c.chemin = [{ x: pl.x, y: bas }, { x: 178, y: bas }, { x: s.x, y: s.y }];
  pl.client = null; c.place = null;
}
function sortie(c, depuisTable) {
  const X = allee();
  if (depuisTable && c.place) { const bas = c.place.table.y + 46; c.chemin = [{ x: c.place.x, y: bas }, { x: X, y: bas }, { x: PORTE.x, y: 1500 }, { x: PORTE.x, y: 1880 }]; c.place.client = null; c.place = null; }
  else c.chemin = [{ x: c.x + 40, y: c.y + 10 }, { x: X, y: c.y + 10 }, { x: X, y: 1480 }, { x: PORTE.x, y: 1500 }, { x: PORTE.x, y: 1880 }];
  const i = FILE.indexOf(c); if (i >= 0) { FILE.splice(i, 1); FILE.forEach((d, k) => { if (d.etat === 'file' || d.etat === 'vers_caisse') { d.chemin = [slotFile(k)]; d.etat = 'vers_caisse'; } }); }
}
function marche(a, cible, v, dt) {
  const dx = cible.x - a.x, dy = cible.y - a.y, d = Math.hypot(dx, dy), pas = v * dt;
  if (d <= pas) { a.x = cible.x; a.y = cible.y; return true; }
  a.x += dx / d * pas; a.y += dy / d * pas; a.dir = dirDe(dx, dy); a.pas += dt; a.bouge = true;
  return false;
}
function suit(a, v, dt) {
  a.bouge = false;
  while (a.chemin && a.chemin.length) { if (!marche(a, a.chemin[0], v, dt)) return false; a.chemin.shift(); }
  return true;
}

/* ---------------- postes : ce qui se passe quand quelqu'un s'y tient ---------------- */
let quiPetrit = 0;
function postes(a, dt) {
  const r = ROLES[a.nom];
  if (a.travail === 'enfourne') { a.tTravail += dt; if (a.tTravail > R.enfourner) a.travail = null; return; }
  // plan de travail
  if (dist(a, ZONE.plan) < 62 && !a.tient) {
    if (PLAN.stock > 0 && (r.prendPate || (r.enfourne && a.nom === 'marco'))) { PLAN.stock--; a.tient = 'pate'; marque('pate'); }
    else if (r.petrit && PLAN.stock < R.stockPlan && !a.bouge) {
      a.travail = 'petrit'; quiPetrit++;
      PLAN.prog += dt / r.petrir;
      if (PLAN.prog >= 1) { PLAN.prog = 0; PLAN.stock++; marque('petri'); }
      return;
    }
  }
  // four
  if (dist(a, ZONE.four) < 66) {
    if (a.tient === 'pate' && FOUR.dedans.length < capFour()) {
      FOUR.dedans.push({ t: 0 }); a.tient = null; a.travail = 'enfourne'; a.tTravail = 0; son('decouverte', .25); marque('enfourne');
      if (!S.vus.four) carte('four');
      return;
    }
    const pret = FOUR.dedans.findIndex(p => p.t >= R.cuisson);
    if (!a.tient && pret >= 0 && r.sort) { FOUR.dedans.splice(pret, 1); a.tient = 'pizza'; marque('sortie'); }
    if (a.tient === 'pizza' && (a.nom === 'enzo' || a.nom === 'rosa') && FOUR.passe < R.passe) { FOUR.passe++; a.tient = null; }
    if (!a.tient && FOUR.passe > 0 && r.passe && clients.some(c => c.etat === 'attend' && (!c.reserve || c.reserve === a))) { FOUR.passe--; a.tient = 'pizza'; }
  }
  // servir
  if (a.tient === 'pizza' && r.sert) {
    for (const c of clients) {
      if (c.etat !== 'attend' || (c.reserve && c.reserve !== a)) continue;
      if (dist(a, c) < 105 || dist(a, servirPoint(c.place)) < 60) { a.tient = null; sert(c); break; }
    }
  }
  // caisse
  if (r.encaisse && dist(a, ZONE.caisse) < 55 && !a.bouge && FILE[0] && FILE[0].etat === 'file' && (!CAISSE.par || CAISSE.par === a)) {
    CAISSE.par = a; a.travail = 'encaisse'; a.dir = 0;
    FILE[0].t += dt;
    if (FILE[0].t >= r.encaisser) paye(FILE[0]);
    return;
  }
  if (CAISSE.par === a) CAISSE.par = null;
  if (a.travail !== 'enfourne') a.travail = null;
}
function marque(etape) { if (!S.vus[etape]) { S.vus[etape] = 1; sauve(); } }
function sert(c) {
  c.etat = 'mange'; c.t = 0; c.reserve = null; marque('servi');
  effets.push({ type: 'eclat', x: c.x, y: c.y - 60, t: 0, petit: 1 });
}
function paye(c) {
  const pb = Math.round(R.pourboireMax * Math.max(0, 1 - c.attente / R.patienceTable) * reputation());
  const n = R.prix + pb; S.argent += n; son('caisse', .45); marque('encaisse');
  effets.push({ type: 'texte', txt: `+${n} F`, x: CAISSE.x, y: CAISSE.y - 120, t: 0 });
  argentEl.classList.add('bump'); setTimeout(() => argentEl.classList.remove('bump'), 140);
  CAISSE.par = null; c.etat = 'sort'; sortie(c, false);
}

/* ---------------- cases au sol ---------------- */
function casesVisibles() { return CASES.filter(c => !fait(c.id)).slice(0, 2); }
function debloque(c) {
  S.faits.push(c.id); delete S.payes[c.id];
  if (c.id === 'cloison') { charge('fond-n1b'); carte('cloison'); }
  OBST = obstacles(); degage(heros); for (const a of equipe) degage(a);
  son('construit', .7); effets.push({ type: 'eclat', x: c.x, y: c.y, t: 0 });
  if (c.deco) carte('deco');
  if (c.id === 't2') carte('cases');
  if (c.id === 'pizzaiolo') choixPizzaiolo();
  if (c.id === 'giulia') { embauche('giulia', c.x, c.y); son('niveau', .5); carte('giulia'); }
  if (c.id === 'toni') { embauche('toni', c.x, c.y); son('niveau', .5); carte('toni'); }
  if (c.id === 'albert') { embauche('albert', c.x, c.y); son('niveau', .5); carte('albert'); }
  if (c.id === 'four2') carte('four2');
  sauve();
}
function choixPizzaiolo() {
  son('niveau', .5);
  carte('pizzaiolo', [
    { txt: 'Enzo', perso: 'enzo', act: () => { S.pizzaiolo = 'enzo'; embauche('enzo', A2.x, A2.y); sauve(); } },
    { txt: 'Rosa', perso: 'rosa', act: () => { S.pizzaiolo = 'rosa'; embauche('rosa', A2.x, A2.y); sauve(); } },
  ], true);
}

/* ---------------- cartes pédagogiques (une fois chacune) ---------------- */
const CARTES = {
  intro: { sur: 'Paris, 1964', titre: 'Pizzeria del Spaghetti de la Mamma Mia Calzone', perso: 'marco',
    texte: 'Marco arrive de Naples avec la recette de sa mamma et trois sous. Son boui-boui : une planche, un vieux four, une table. Il fait tout lui-même : pâte, four, service, caisse.' },
  four: { sur: 'Attention', titre: 'Le four', texte: 'La pizza cuit toute seule… mais une fois prête, sors-la vite : au bout de quelques secondes elle brûle et elle est perdue.' },
  cases: { sur: 'Bien joué', titre: 'Les cases au sol', texte: 'Chaque case dorée est un achat : arrête-toi dessus et ton argent s’y vide. Matériel, déco, employés… les suivantes apparaissent au fur et à mesure.' },
  deco: { sur: 'Déco', titre: 'La réputation monte', texte: 'Un boui-boui plus accueillant attire plus de clients, et ils laissent de meilleurs pourboires.' },
  pizzaiolo: { sur: 'Embauche', titre: 'Choisis ton pizzaiolo', texte: 'Il tiendra le four : il enfourne les pâtes que tu prépares et pose les pizzas cuites sur la passe, à côté du four. Enzo est rapide mais tête en l’air. Rosa est plus lente mais ne laisse jamais rien brûler.' },
  giulia: { sur: 'Embauche', titre: 'Giulia, serveuse', perso: 'giulia', texte: 'Rapide comme une Vespa, un peu distraite. Elle sert les clients et passe à la caisse quand elle a le temps.' },
  toni: { sur: 'Embauche', titre: 'Toni, commis', perso: 'toni', texte: 'Le petit nouveau pétrit la pâte toute la journée. Un peu lent, mais il ne s’arrête jamais.' },
  albert: { sur: 'Embauche', titre: 'Monsieur Albert, caissier', perso: 'albert', texte: 'Il tient la caisse, rend la monnaie plus vite que son ombre. Toi, tu deviens enfin le patron : tu peux encore donner un coup de main pendant les coups de feu.' },
  four2: { sur: 'Matériel', titre: 'Un four plus grand', texte: 'Deux pizzas à la fois. Attention, ça fait deux pizzas à surveiller !' },
  cloison: { sur: 'Travaux', titre: 'La boutique voisine est à toi', texte: 'La cloison est tombée : la salle double de surface. Il reste à la meubler.' },
  brule: { sur: 'Oh non', titre: 'Pizza brûlée', texte: 'Elle est restée trop longtemps dans le four. Pas grave : on en refait une. Un pizzaiolo t’éviterait ça.' },
  fache: { sur: 'Oh là là', titre: 'Un client est parti', texte: 'Il a trop attendu. Tu perds seulement sa commande ; un coup de main en cuisine ou à la caisse, et ça n’arrivera plus.' },
  fin: { sur: 'Bravo', titre: 'Le boui-boui tourne !', texte: 'Cinq tables, une équipe, une réputation. La suite arrive bientôt : déménager dans une vraie trattoria.' },
};
const carteEl = document.getElementById('carte'); let enPause = false; const fileCartes = [];
function carte(id, choix, force) {
  if (S.vus['c_' + id] && !force) return; S.vus['c_' + id] = 1; sauve();
  fileCartes.push({ id, choix }); if (!enPause) montreCarte();
}
function dessinePerso(pc, nom) {
  const g = pc.getContext('2d'), m = META.persos[nom]; g.clearRect(0, 0, pc.width, pc.height);
  if (!m || !IMG[nom]) return;
  const s = Math.min(pc.width / m.w, pc.height / m.h); g.drawImage(IMG[nom], 0, 0, m.w, m.h, (pc.width - m.w * s) / 2, pc.height - m.h * s, m.w * s, m.h * s);
}
function montreCarte() {
  const f = fileCartes.shift(); if (!f) { enPause = false; return; }
  const c = CARTES[f.id]; enPause = true;
  carteEl.querySelector('.sur').textContent = c.sur; carteEl.querySelector('h2').textContent = c.titre;
  carteEl.querySelector('p').textContent = c.texte;
  const pc = carteEl.querySelector('canvas'); pc.style.display = c.perso ? 'block' : 'none'; if (c.perso) dessinePerso(pc, c.perso);
  const boutons = carteEl.querySelector('.boutons'); boutons.innerHTML = '';
  for (const o of f.choix || [{ txt: 'C’est parti !' }]) {
    const b = document.createElement('button');
    if (o.perso) { const p = document.createElement('canvas'); p.width = 150; p.height = 180; dessinePerso(p, o.perso); b.appendChild(p); }
    b.appendChild(document.createTextNode(o.txt));
    b.onclick = () => { o.act && o.act(); fermeCarte(); }; boutons.appendChild(b);
  }
  boutons.classList.toggle('choix', !!f.choix);
  carteEl.classList.add('ouverte'); son('carte', .4);
  if (PILOTE) setTimeout(() => boutons.querySelector('button').click(), 50);
}
function fermeCarte() { carteEl.classList.remove('ouverte'); initSon(); montreCarte(); }

/* ---------------- objectif et flèche ---------------- */
const objEl = document.getElementById('objectif'), indEl = document.getElementById('indice'), repEl = document.getElementById('rep');
let cibleFleche = null;
function objectif() {
  let txt = '', cible = null;
  const attend = clients.find(c => c.etat === 'attend');
  if (!S.vus.petri) { txt = 'Pétris la pâte : reste au plan de travail'; cible = { x: PLAN.x, y: PLAN.y - 20 }; }
  else if (!S.vus.enfourne) { txt = heros.tient === 'pate' ? 'Mets la pizza au four' : 'Prends la pâte sur le plan'; cible = heros.tient === 'pate' ? { x: FOUR.x, y: FOUR.y - 30 } : { x: PLAN.x, y: PLAN.y - 20 }; }
  else if (!S.vus.sortie) { txt = 'Sors la pizza du four dès qu’elle est prête'; cible = { x: FOUR.x, y: FOUR.y - 30 }; }
  else if (!S.vus.servi) { txt = 'Porte la pizza au client'; cible = attend || null; }
  else if (!S.vus.encaisse) { txt = FILE[0] ? 'Encaisse le client : va derrière la caisse' : 'Le client finit sa pizza…'; cible = FILE[0] ? { x: ZONE.caisse.x, y: ZONE.caisse.y + 20 } : null; }
  else {
    const k = casesVisibles()[0];
    txt = k ? `Prochain achat : ${k.nom.toLowerCase()} (${k.cout} F)` : 'Le boui-boui est complet. La trattoria arrive bientôt !';
    if (k && !fait('t2') && S.argent >= 10) { txt = 'Arrête-toi sur la case dorée pour acheter une table'; cible = k; }
  }
  if (objEl.textContent !== txt) objEl.textContent = txt;
  cibleFleche = cible;
  const r = reputation().toFixed(2).replace('.', ',').replace(/0$/, '');
  if (repEl.textContent !== r) repEl.textContent = r;
}

/* ---------------- intelligence des employés ---------------- */
function va(a, but, dt) {   // se rend à un point en suivant les points de passage
  const k = Math.round(but.x) + ',' + Math.round(but.y);
  if (a.cibleK !== k) { a.cibleK = k; a.chemin = trajet(a, but); }
  return suit(a, ROLES[a.nom].v, dt);
}
function ia(a, dt) {
  const r = ROLES[a.nom]; a.t += dt;
  if (a.pause > 0) { a.pause -= dt; a.bouge = false; a.distrait = true; return; } a.distrait = false;
  if (a.travail === 'enfourne') { a.bouge = false; return; }
  const attend = clients.filter(c => c.etat === 'attend');
  let but = null;
  if (a.nom === 'enzo' || a.nom === 'rosa') {
    const pret = FOUR.dedans.some(p => p.t >= R.cuisson);
    if (a.tient === 'pizza' || pret || a.tient === 'pate') but = ZONE.four;
    else if (FOUR.dedans.length < capFour() && PLAN.stock > 0) but = ZONE.plan;
    else but = { x: ZONE.four.x + 40, y: ZONE.four.y };
  } else if (a.nom === 'toni') but = ZONE.plan;
  else if (a.nom === 'albert') but = ZONE.caisse;
  else if (a.nom === 'giulia') {
    let c = a.client && a.client.etat === 'attend' ? a.client : null;
    if (!c) { c = attend.find(x => !x.reserve); if (a.client) a.client.reserve = null; a.client = c; if (c) c.reserve = a; }
    const pizzaDispo = FOUR.passe > 0 || FOUR.dedans.some(p => p.t >= R.cuisson);
    const albert = equipe.some(e => e.nom === 'albert');
    if (a.tient === 'pizza' && c) but = servirPoint(c.place);
    else if (!a.tient && c && pizzaDispo) but = ZONE.four;
    else if (!albert && FILE[0] && (!CAISSE.par || CAISSE.par === a) && !(dist(heros, ZONE.caisse) < 55)) but = ZONE.caisse;
    else but = { x: allee(), y: 760 };
  }
  const arrive = va(a, but, dt);
  if (!arrive && a.bouge && r.distrait && Math.random() < r.distrait * dt * .25) a.pause = 1.6;   // s'arrête en chemin
  if (arrive && (a.nom === 'enzo' || a.nom === 'rosa' || a.nom === 'toni')) a.dir = 4;
}

/* ---------------- joueur automatique (vérification) ---------------- */
let pil = { chemin: null, k: '' };
function pilote() {
  const attend = clients.filter(c => c.etat === 'attend');
  const pret = FOUR.dedans.some(p => p.t >= R.cuisson);
  const caissier = equipe.some(e => e.nom === 'albert' || e.nom === 'giulia');
  const k = casesVisibles()[0];
  let but;
  if (FILE[0] && FILE[0].etat === 'file' && !caissier) but = ZONE.caisse;
  else if (heros.tient === 'pizza' && attend[0]) but = servirPoint(attend[0].place);
  else if (heros.tient === 'pate') but = ZONE.four;
  else if (!heros.tient && (pret || (FOUR.passe > 0 && attend.length))) but = ZONE.four;
  else if (k && S.argent >= k.cout - (S.payes[k.id] || 0)) but = { x: k.x, y: k.y + 6 };
  else if (!heros.tient && FOUR.dedans.length < capFour() && !S.pizzaiolo) but = ZONE.plan;
  else if (S.pizzaiolo && !equipe.some(e => e.nom === 'toni') && PLAN.stock < 2) but = ZONE.plan;
  else but = { x: allee(), y: 760 };
  const key = Math.round(but.x) + ',' + Math.round(but.y);
  if (pil.k !== key) { pil.k = key; pil.chemin = trajet(heros, but); }
  IN.x = IN.y = 0;
  while (pil.chemin.length) {
    const p = pil.chemin[0], dx = p.x - heros.x, dy = p.y - heros.y, d = Math.hypot(dx, dy);
    if (d < 10) { pil.chemin.shift(); continue; }
    IN.x = dx / d; IN.y = dy / d; break;
  }
}

/* ---------------- boucle de jeu ---------------- */
let somme = -1; const sommeEl = document.getElementById('somme'), argentEl = document.getElementById('argent');
let porteOuverte = 0;
function maj(dt) {
  lireEntree();
  if (PILOTE) pilote();
  // Marco
  heros.bouge = false;
  if ((IN.x || IN.y) && heros.travail !== 'enfourne') {
    const v = R.vHeros * dt; bouge(heros, IN.x * v, IN.y * v); heros.dir = dirDe(IN.x, IN.y); heros.pas += dt; heros.bouge = true;
    if (!S.vus.bouge) { S.vus.bouge = 1; indEl.style.opacity = 0; }
  }
  quiPetrit = 0;
  postes(heros, dt);
  for (const a of equipe) { ia(a, dt); postes(a, dt); }
  boucleSon('petrir', quiPetrit ? .4 : 0);
  // four : cuisson, ding, brûlure
  for (const p of FOUR.dedans) {
    const avant = p.t; p.t += dt;
    if (avant < R.cuisson && p.t >= R.cuisson) son('ding', .35);
  }
  const brulees = FOUR.dedans.filter(p => p.t >= R.cuisson + R.brule);
  if (brulees.length) {
    FOUR.dedans = FOUR.dedans.filter(p => p.t < R.cuisson + R.brule);
    son('brule', .5); effets.push({ type: 'fumee', x: FOUR.x, y: FOUR.y - 150, t: 0 }); carte('brule');
  }
  // clients
  prochaineArrivee -= dt;
  if (prochaineArrivee <= 0) { nouveauClient(); prochaineArrivee = R.arrivee / reputation() * (.75 + Math.random() * .5); }
  for (const c of clients) {
    c.t += dt;
    if (c.etat === 'entre') { if (suit(c, R.vClient, dt)) { c.etat = 'attend'; c.t = 0; } }
    else if (c.etat === 'attend') { c.attente += dt; if (c.attente > R.patienceTable) { c.etat = 'fache'; if (c.reserve) c.reserve.client = null; sortie(c, true); carte('fache'); } }
    else if (c.etat === 'mange') { if (c.t > R.repas) versCaisse(c); }
    else if (c.etat === 'vers_caisse') { if (suit(c, R.vClient, dt)) { c.etat = 'file'; c.t = 0; c.tf = 0; c.dir = 4; } }
    else if (c.etat === 'file') { c.tf = (c.tf || 0) + dt; if (c.tf > R.patienceFile && FILE[0] !== c || c.tf > R.patienceFile * 1.6) { c.etat = 'fache'; sortie(c, false); carte('fache'); } }
    else if (c.etat === 'sort' || c.etat === 'fache') { if (suit(c, R.vClient * 1.1, dt)) c.fini = true; }
  }
  clients = clients.filter(c => !c.fini);
  // porte d'entrée : s'ouvre quand quelqu'un passe
  const pres = clients.some(c => Math.abs(c.x - PORTE.x) < 90 && c.y > 1470 && c.y < 1850);
  if (pres && !porteOuverte) { son('porte', .25); setTimeout(() => son('clochette', .3), 150); }
  porteOuverte = Math.max(0, Math.min(1, porteOuverte + (pres ? dt * 5 : -dt * 3)));
  // cases au sol : on paie en restant immobile dessus
  for (const c of casesVisibles()) {
    if (heros.bouge || Math.hypot(heros.x - c.x, (heros.y - c.y) * 1.4) > 85 || S.argent <= 0) { c.tic = 0; continue; }
    const deja = S.payes[c.id] || 0, debit = Math.max(c.cout / 1.5, 12) * dt;
    const n = Math.min(S.argent, c.cout - deja, debit);
    S.argent -= n; S.payes[c.id] = deja + n;
    c.tic = (c.tic || 0) + dt; if (c.tic > .12) { c.tic = 0; son('bourse', .2); }
    if (S.payes[c.id] >= c.cout - 1e-6) debloque(c);
  }
  ambiance(dt);
  for (const e of effets) e.t += dt;
  effets = effets.filter(e => e.t < (e.type === 'fumee' ? 2.5 : 1.2));
  if (S.faits.length === CASES.length) carte('fin');
  if (S.argent !== somme) { somme = S.argent; sommeEl.textContent = `${Math.floor(S.argent)} F`; }
  objectif();
}
let tAmb = 0;
function ambiance(dt) {
  tAmb -= dt; if (tAmb > 0) return; tAmb = .5;
  const places = tablesOuvertes().length * 2;
  const r = Math.min(1, clients.filter(c => c.etat !== 'sort' && c.etat !== 'fache').length / Math.max(2, places));
  boucleSon('salle-calme', .08 + .45 * Math.min(1, r * 2));
  boucleSon('salle-pleine', .6 * Math.pow(Math.max(0, (r - .35) / .65), 1.2));
}

/* ---------------- dessin ---------------- */
function obj(n, x, y, l, alpha = 1) {
  const i = IMG[n]; if (!i) return; if (!l) l = META.objets[n].l; const h = l * i.height / i.width;
  cx.globalAlpha = alpha; cx.drawImage(i, x - l / 2, y - h, l, h); cx.globalAlpha = 1;
}
function perso(nom, x, y, ligne, col) {
  const m = META.persos[nom], i = IMG[nom]; if (!i || !m) return;
  const s = 1 / m.d;
  cx.drawImage(i, col * m.w, ligne * m.h, m.w, m.h, x - m.ax * s, y - m.ay * s, m.w * s, m.h * s);
}
const PAS = [1, 2, 3, 2];
const cadre = a => a.bouge ? PAS[Math.floor(a.pas * 8) % 4] : 0;
function ombre(x, y, r) { cx.fillStyle = 'rgba(40,20,10,.22)'; cx.beginPath(); cx.ellipse(x, y - 2, r, r * .38, 0, 0, Math.PI * 2); cx.fill(); }
function anneau(x, y, frac, coul) {
  cx.lineWidth = 9; cx.strokeStyle = 'rgba(40,20,10,.35)'; cx.beginPath(); cx.arc(x, y, 22, 0, Math.PI * 2); cx.stroke();
  cx.strokeStyle = coul; cx.beginPath(); cx.arc(x, y, 22, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, frac)); cx.stroke();
}
function bulle(x, y, frac, icone) {
  cx.fillStyle = '#fffaf0'; cx.strokeStyle = '#4a2a18'; cx.lineWidth = 3;
  cx.beginPath(); cx.arc(x, y, 26, 0, Math.PI * 2); cx.fill(); cx.stroke();
  cx.beginPath(); cx.moveTo(x - 6, y + 23); cx.lineTo(x, y + 36); cx.lineTo(x + 6, y + 23); cx.fill();
  if (icone === 'pizza') obj('pizza', x, y + 16, 36); else texte(icone, x, y + 10, 26, '#3f6b35');
  if (frac !== undefined) {
    cx.strokeStyle = frac > .5 ? '#3f6b35' : frac > .25 ? '#d89a2a' : '#b8362a'; cx.lineWidth = 5;
    cx.beginPath(); cx.arc(x, y, 31, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); cx.stroke();
  }
}
function texte(t, x, y, taille = 26, couleur = '#4a2a18', contour = '#fbf1de') {
  cx.font = `bold ${taille}px Georgia, serif`; cx.textAlign = 'center'; cx.lineJoin = 'round';
  cx.lineWidth = 6; cx.strokeStyle = contour; cx.strokeText(t, x, y); cx.fillStyle = couleur; cx.fillText(t, x, y);
}
// un acteur : marche, porte, ou travaille à son poste
function dessineActeur(a, temps) {
  ombre(a.x, a.y, 30);
  const tr = a.travail, f4 = Math.floor(temps / 160) % 4;
  if (tr === 'petrit' && IMG[a.nom + '-travail'] && (a.nom === 'marco' || a.nom === 'toni')) {
    perso(a.nom + '-travail', a.x, a.y, a.nom === 'marco' ? 0 : 0, f4);
    anneau(a.x, a.y - 175, PLAN.prog, '#f2b632');
  } else if (tr === 'enfourne' && IMG[a.nom + '-travail'] && a.nom !== 'toni' && a.nom !== 'albert') {
    perso(a.nom + '-travail', a.x, a.y, a.nom === 'marco' ? 1 : 0, Math.min(3, Math.floor(a.tTravail / R.enfourner * 4)));
  } else if (tr === 'encaisse' && IMG[a.nom + '-travail'] && (a.nom === 'marco' || a.nom === 'albert')) {
    perso(a.nom + '-travail', a.x, a.y, a.nom === 'marco' ? 2 : 0, f4);
    if (FILE[0]) anneau(a.x, a.y - 175, FILE[0].t / ROLES[a.nom].encaisser, '#3f6b35');
  } else {
    const avecPlateau = a.tient === 'pizza' && (a.nom === 'marco' || a.nom === 'giulia');
    perso(a.nom, a.x, a.y, a.dir, (avecPlateau ? 4 : 0) + cadre(a));
    if (a.tient === 'pate') obj('n1-plan-garnie', a.x + 6, a.y - 62, 70);
    if (a.tient === 'pizza' && !avecPlateau) obj('pizza', a.x + 24, a.y - 70, 46);
    if (tr === 'encaisse' && FILE[0]) anneau(a.x, a.y - 175, FILE[0].t / ROLES[a.nom].encaisser, '#3f6b35');
  }
  if (a.distrait) texte('?', a.x + 30, a.y - 160, 40, '#b8362a');
}
const NOM_AFF = { enzo: 'Enzo', rosa: 'Rosa', giulia: 'Giulia', toni: 'Toni', albert: 'Albert' };

function dessine(temps) {
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#2b1a10'; cx.fillRect(0, 0, cv.width, cv.height);
  const k = zoom * dpr, lw = vw / zoom, lh = vh / zoom;
  cam.x = Math.max(Math.min(heros.x - lw / 2, W - lw), 0); cam.y = Math.max(Math.min(heros.y - lh * .55, H - lh), 0);
  if (lw > W) cam.x = (W - lw) / 2; if (lh > H) cam.y = (H - lh) / 2;
  cx.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k);
  const fond = fait('cloison') && IMG['fond-n1b'] ? IMG['fond-n1b'] : IMG['fond-n1'];
  if (fond) cx.drawImage(fond, 0, 0, W, H);
  // déco murale
  for (const [id, d] of Object.entries(DECO)) if (fait(id) && d.mur) obj(d.img, d.x, d.y, d.l);
  // au sol : cases
  for (const c of casesVisibles()) {
    const paye = S.payes[c.id] || 0, pres = Math.hypot(heros.x - c.x, (heros.y - c.y) * 1.4) < 85;
    obj('case', c.x, c.y + 40, 170, pres ? 1 : .85);
    texte(c.nom, c.x, c.y - 22, 24);
    texte(`${Math.ceil(c.cout - paye)} F`, c.x, c.y + 8, 28, paye > 0 ? '#3f6b35' : '#b8362a');
  }
  const L = [];
  // four, plan, caisse, tables
  L.push({ y: FOUR.y, f: () => {
    const fumee = FOUR.dedans.some(p => p.t > R.cuisson + R.brule * .55);
    obj(fumee ? 'n1-four-fumee' : FOUR.dedans.length ? 'n1-four-allume' : 'n1-four', FOUR.x, FOUR.y);
    FOUR.dedans.forEach((p, i) => {
      const bx = FOUR.x - 45, by = FOUR.y + 14 + i * 12, w = 90;
      cx.fillStyle = 'rgba(74,42,24,.55)'; cx.fillRect(bx, by, w, 9);
      if (p.t < R.cuisson) { cx.fillStyle = '#f0a33a'; cx.fillRect(bx, by, w * p.t / R.cuisson, 9); }
      else { const u = (p.t - R.cuisson) / R.brule, clign = u > .5 && Math.floor(temps / 150) % 2; cx.fillStyle = clign ? '#fff' : u > .5 ? '#b8362a' : '#3f9b35'; cx.fillRect(bx, by, w * (1 - u), 9); }
    });
    if (FOUR.dedans.some(p => p.t >= R.cuisson)) bulle(FOUR.x, FOUR.y - 200, undefined, 'pizza');
    for (let i = 0; i < FOUR.passe; i++) obj('pizza', FOUR.x + 95, FOUR.y + 8 - i * 9, 44);
  } });
  L.push({ y: PLAN.y, f: () => {
    obj(PLAN.stock > 0 ? 'n1-plan-garnie' : PLAN.prog > 0 ? 'n1-plan-pate' : 'n1-plan', PLAN.x, PLAN.y);
    if (PLAN.stock > 1) texte(`×${PLAN.stock}`, PLAN.x + 70, PLAN.y - 95, 26, '#b8362a');
  } });
  L.push({ y: CAISSE.y, f: () => obj('n1-caisse', CAISSE.x, CAISSE.y) });
  L.push({ y: 430, f: () => obj('sac-farine', 515, 432) });
  if (fait('plante')) L.push({ y: DECO.plante.y, f: () => obj('plante', DECO.plante.x, DECO.plante.y, DECO.plante.l) });
  for (const t of tablesOuvertes()) {
    L.push({ y: t.y - 60, f: () => obj('n1-table', t.x, t.y) });
    for (const pl of t.places) if (pl.client && pl.client.etat === 'mange') L.push({ y: t.y - 59, f: () => obj('pizza', (pl.x + t.x) / 2, t.y - 118, 40) });
  }
  // porte d'entrée qui s'ouvre
  if (porteOuverte > .05 && !fait('cloison')) L.push({ y: 1560, f: () => obj(porteOuverte > .6 ? 'porte-ouverte' : 'porte-entrouverte', PORTE.x, PORTE.y, 150) });
  // clients
  for (const c of clients) {
    const assis = c.etat === 'attend' || c.etat === 'mange';
    if (assis) L.push({ y: c.place.table.y - 50, f: () => {
      perso(c.nom, c.place.x, c.place.y, 8, c.etat === 'mange' ? 2 : c.place.cote);
      if (c.etat === 'attend') bulle(c.place.x, c.place.y - 150, 1 - c.attente / R.patienceTable, 'pizza');
    } });
    else L.push({ y: c.y, f: () => {
      ombre(c.x, c.y, 26); perso(c.nom, c.x, c.y, c.dir, cadre(c));
      if (c.etat === 'fache') texte('Hmpf !', c.x, c.y - 165, 24, '#b8362a');
      if (c.etat === 'file') bulle(c.x, c.y - 165, 1 - c.tf / (R.patienceFile * 1.6), 'F');
    } });
  }
  L.push({ y: heros.y, f: () => dessineActeur(heros, temps) });
  for (const a of equipe) L.push({ y: a.y, f: () => { dessineActeur(a, temps); texte(NOM_AFF[a.nom] || '', a.x, a.y + 26, 18, '#fbf1de', '#4a2a18'); } });
  L.sort((a, b) => a.y - b.y); for (const o of L) o.f();
  // flèche vers l'objectif
  if (cibleFleche) {
    const t = temps / 1000, bx = cibleFleche.x, by = cibleFleche.y - 175 - Math.sin(t * 5) * 10;
    cx.fillStyle = '#f2b632'; cx.strokeStyle = '#4a2a18'; cx.lineWidth = 4;
    cx.beginPath(); cx.moveTo(bx, by + 34); cx.lineTo(bx - 24, by); cx.lineTo(bx - 10, by); cx.lineTo(bx - 10, by - 28);
    cx.lineTo(bx + 10, by - 28); cx.lineTo(bx + 10, by); cx.lineTo(bx + 24, by); cx.closePath(); cx.fill(); cx.stroke();
  }
  for (const e of effets) {
    const a = 1 - e.t / 1.2;
    if (e.type === 'texte') { cx.globalAlpha = Math.max(0, a); texte(e.txt, e.x, e.y - e.t * 60, 30, '#3f6b35'); cx.globalAlpha = 1; }
    if (e.type === 'eclat') {
      cx.globalAlpha = Math.max(0, a); cx.strokeStyle = '#f2b632'; cx.lineWidth = e.petit ? 4 : 7;
      const r = (e.petit ? 30 : 60) + e.t * (e.petit ? 60 : 140);
      for (let i = 0; i < 10; i++) { const an = i * Math.PI / 5; cx.beginPath(); cx.moveTo(e.x + Math.cos(an) * r * .6, e.y + Math.sin(an) * r * .6); cx.lineTo(e.x + Math.cos(an) * r, e.y + Math.sin(an) * r); cx.stroke(); }
      cx.globalAlpha = 1;
    }
    if (e.type === 'fumee') {
      for (let i = 0; i < 6; i++) {
        const u = e.t / 2.5, r = 20 + u * 60 + i * 6;
        cx.fillStyle = `rgba(50,45,40,${.45 * (1 - u)})`;
        cx.beginPath(); cx.arc(e.x + Math.sin(i * 2 + e.t * 2) * 30, e.y - u * 120 - i * 14, r, 0, Math.PI * 2); cx.fill();
      }
      if (e.t < 1.5) { cx.globalAlpha = 1 - e.t / 1.5; obj('pizza-brulee', e.x + 80, e.y + 120, 50); texte('Brûlée !', e.x, e.y - 40, 30, '#b8362a'); cx.globalAlpha = 1; }
    }
  }
  // joystick
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (doigt.id !== null) {
    cx.fillStyle = 'rgba(251,241,222,.25)'; cx.strokeStyle = 'rgba(74,42,24,.5)'; cx.lineWidth = 2;
    cx.beginPath(); cx.arc(doigt.ox, doigt.oy, 55, 0, Math.PI * 2); cx.fill(); cx.stroke();
    cx.fillStyle = 'rgba(251,241,222,.85)'; cx.beginPath(); cx.arc(doigt.ox + IN.x * 55, doigt.oy + IN.y * 55, 24, 0, Math.PI * 2); cx.fill(); cx.stroke();
  }
}

/* ---------------- démarrage ---------------- */
let avant = 0, fps = 60;
function boucle(t) {
  const brut = Math.min(.05, (t - avant) / 1000 || 0); avant = t;
  if (brut > 0) fps = fps * .95 + .05 / brut;
  if (!enPause) { const pas = brut * VITESSE, n = Math.ceil(VITESSE); for (let i = 0; i < n; i++) maj(pas / n); }
  dessine(t);
  requestAnimationFrame(boucle);
}
(async () => {
  META = await (await fetch('a/sprites.json')).json();
  await Promise.all(['fond-n1', 'marco', 'marco-travail', 'n1-four', 'n1-four-allume', 'n1-four-fumee', 'n1-plan', 'n1-plan-pate', 'n1-plan-garnie',
    'n1-caisse', 'n1-table', 'pizza', 'pizza-brulee', 'case', 'sac-farine', 'porte-entrouverte', 'porte-ouverte'].map(charge));
  document.getElementById('charge').remove();
  OBST = obstacles();
  for (const [id, x, y] of [['giulia', A2.x, A2.y], ['toni', ZONE.plan.x, ZONE.plan.y], ['albert', ZONE.caisse.x, ZONE.caisse.y]]) if (fait(id)) embauche(id, x, y);
  if (S.pizzaiolo) embauche(S.pizzaiolo, ZONE.four.x + 40, ZONE.four.y);
  if (S.vus.bouge) indEl.style.opacity = 0;
  carte('intro');
  requestAnimationFrame(boucle);
  // le reste arrive pendant qu'on joue
  Promise.all([...PERSOS_CLIENTS, 'giulia', 'enzo', 'rosa', 'toni', 'albert', 'enzo-travail', 'rosa-travail', 'toni-travail', 'albert-travail',
    'affiche', 'photo', 'plante', 'fond-n1b'].map(charge));
})();

// pour les tests
window.JEU = { get audio() { return AC && { etat: AC.state, sons: Object.keys(BUF).length }; }, S, heros, FOUR, PLAN, FILE,
  get clients() { return clients; }, get equipe() { return equipe; }, get fps() { return fps; } };
