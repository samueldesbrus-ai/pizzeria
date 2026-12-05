// Pizzeria del Spaghetti de la Mamma Mia Calzone — premier prototype
// Monde : le décor fait 1080 × 1920 unités. Chaque personnage est dessiné par ses pieds (x, y).
// Lire CAHIER.md avant de modifier.

const W = 1080, H = 1920;
const P = new URLSearchParams(location.search);
const VITESSE = +(P.get('vitesse') || 1);          // accéléré pour les tests
const PILOTE = P.has('pilote');                     // joueur automatique (protocole de vérification)
const CLE = 'pizzeria.sauve';
if (P.has('neuf')) try { localStorage.removeItem(CLE); } catch (e) {}

/* ---------------- réglages du jeu ---------------- */
const R = {
  vHeros: 330, vGiulia: 400, vClient: 170,
  portHeros: 3, portGiulia: 1,
  cuisson: 5, stockFour: 4,
  prix: 8, pourboireMax: 3,
  patience: 35, repas: 5,
  arriveeMin: 4, arriveeMax: 7,
  distraction: .18,
};
const PERSOS_CLIENTS = ['ouvrier', 'dame', 'etudiant', 'monsieur', 'jeunehomme', 'jeunefemme', 'mamie'];
const HAUT = { marco: 150, giulia: 135, ouvrier: 145.5, dame: 139.5, etudiant: 142.5, monsieur: 142.5, jeunehomme: 145.5, jeunefemme: 138, mamie: 129 };

/* ---------------- plan de la pizzeria ---------------- */
const CUISINE = { x0: 70, x1: 1010, y0: 150, y1: 485 };
const PASSE = { x0: 478, x1: 598, y0: 470, y1: 630 };        // porte entre cuisine et salle
const SALLE = { x0: 105, x1: 975, y0: 625, y1: 1550 };
const ENTREE = { x0: 470, x1: 610, y0: 1540, y1: 1820 };      // porte de la rue (clients seulement)
const PORTE_C = { x: 538, y: 560 };
const ALLEE = 555;

const TABLES = [
  { id: 't1', x: 330, y: 1000 }, { id: 't2', x: 780, y: 1000 },
  { id: 't3', x: 330, y: 1320 }, { id: 't4', x: 780, y: 1320 },
];
for (const t of TABLES) t.places = [
  { table: t, x: t.x - 62, y: t.y - 28, cote: 0, client: null },   // chaise de gauche, regarde à droite
  { table: t, x: t.x + 62, y: t.y - 28, cote: 1, client: null },   // chaise de droite, regarde à gauche
];
const FOURS = [{ id: 'f1', x: 250, y: 400 }, { id: 'f2', x: 560, y: 400 }];
for (const f of FOURS) Object.assign(f, { stock: 1, t: 0 });
const DECOR = [{ img: 'plan', x: 850, y: 400 }, { img: 'comptoir', x: 230, y: 760 }];

// cases au sol, dans l'ordre ; les deux prochaines sont visibles
const CASES = [
  { id: 't2', x: 780, y: 975, cout: 20, nom: 'Table' },
  { id: 'giulia', x: 690, y: 760, cout: 45, nom: 'Serveuse' },
  { id: 'f2', x: 560, y: 380, cout: 80, nom: 'Four' },
  { id: 't3', x: 330, y: 1295, cout: 110, nom: 'Table' },
  { id: 't4', x: 780, y: 1295, cout: 150, nom: 'Table' },
];

/* ---------------- état et sauvegarde ---------------- */
const S = { argent: 0, faits: [], payes: {}, vus: {} };
try { Object.assign(S, JSON.parse(localStorage.getItem(CLE)) || {}); } catch (e) {}
if (P.has('atelier')) S.argent += 500;
const fait = id => S.faits.includes(id);
function sauve() { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch (e) {} }
setInterval(sauve, 3000);
addEventListener('visibilitychange', () => document.hidden && sauve());
addEventListener('pagehide', sauve);

/* ---------------- images ---------------- */
const IMG = {}; let META;
const charge = n => new Promise(ok => { const i = new Image(); i.onload = () => { IMG[n] = i; ok(); }; i.onerror = ok; i.src = `a/${n}.webp`; });

/* ---------------- sons (Web Audio : boucles sans couture) ---------------- */
const SONS_LISTE = ['piece', 'bourse', 'construit', 'niveau', 'carte', 'decouverte', 'clochette', 'porte', 'ding', 'caisse', 'petrir', 'brule', 'salle-calme', 'salle-pleine'];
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
function boucleSon(n, vol) {   // fixe le volume visé d'une ambiance, avec un fondu doux
  if (!AC || !BUF[n]) return;
  let b = BOUCLES[n];
  if (!b) {
    const s = AC.createBufferSource(), g = AC.createGain(); s.buffer = BUF[n]; s.loop = true; g.gain.value = 0;
    s.connect(g).connect(AC.destination); s.start(0, Math.random() * BUF[n].duration); b = BOUCLES[n] = { g };
  }
  b.g.gain.setTargetAtTime(vol, AC.currentTime, 1.5);
}
addEventListener('visibilitychange', () => { if (!AC) return; document.hidden ? AC.suspend() : AC.resume(); });
let tAmbiance = 0;
function ambiance(dt) {   // le brouhaha suit le remplissage de la salle
  tAmbiance -= dt; if (tAmbiance > 0) return; tAmbiance = .5;
  const places = TABLES.filter(t => t.id === 't1' || fait(t.id)).length * 2;
  const r = Math.min(1, clients.filter(c => c.etat !== 'paye' && c.etat !== 'fache').length / Math.max(2, places));
  boucleSon('salle-calme', .10 + .45 * Math.min(1, r * 2));
  boucleSon('salle-pleine', .6 * Math.pow(Math.max(0, (r - .35) / .65), 1.2));
}

/* ---------------- toile et caméra ---------------- */
const cv = document.getElementById('jeu'), cx = cv.getContext('2d');
let dpr = 1, vw = 0, vh = 0, zoom = 1;
const cam = { x: 0, y: 0 };
function taille() {
  dpr = Math.min(devicePixelRatio || 1, 2.5); vw = innerWidth; vh = innerHeight;
  cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  // portrait : on voit 700 unités de large ; paysage : 1150 de haut
  zoom = vw / vh < .8 ? vw / 700 : vh / 1150;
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
const zone = p => p.y < 520 ? 'cuisine' : 'salle';
function obstacles() {
  const o = [];
  for (const t of TABLES) if (fait(t.id) || t.id === 't1') o.push({ x0: t.x - 105, x1: t.x + 105, y0: t.y - 62, y1: t.y + 2 });
  for (const f of FOURS) if (f.id === 'f1' || fait(f.id)) o.push({ x0: f.x - 88, x1: f.x + 88, y0: f.y - 70, y1: f.y + 2 });
  for (const d of DECOR) o.push({ x0: d.x - 92, x1: d.x + 92, y0: d.y - 62, y1: d.y + 2 });
  return o;
}
let OBST = [];
function libre(x, y) {
  if (!(dans(CUISINE, x, y) || dans(PASSE, x, y) || dans(SALLE, x, y))) return false;
  for (const o of OBST) if (dans(o, x, y)) return false;
  return true;
}
function bouge(a, dx, dy) {
  if (libre(a.x + dx, a.y)) a.x += dx;
  if (libre(a.x, a.y + dy)) a.y += dy;
}
function degage(a) {  // si un nouvel objet apparaît sous un personnage, on le pousse dehors
  if (libre(a.x, a.y)) return;
  for (let r = 10; r < 300; r += 10) for (let k = 0; k < 16; k++) {
    const x = a.x + Math.cos(k * Math.PI / 8) * r, y = a.y + Math.sin(k * Math.PI / 8) * r;
    if (libre(x, y)) { a.x = x; a.y = y; return; }
  }
}
// trajet par points de passage : allée centrale de la salle, porte de la cuisine
function trajet(a, b) {
  const pts = [], za = zone(a), zb = zone(b);
  if (za === 'salle' && zb === 'salle') { pts.push({ x: ALLEE, y: a.y }, { x: ALLEE, y: b.y }); }
  else if (za === 'salle') { pts.push({ x: ALLEE, y: a.y }, { x: ALLEE, y: 650 }, { x: PORTE_C.x, y: 600 }, { x: PORTE_C.x, y: 470 }, { x: b.x, y: 470 }); }
  else if (zb === 'salle') { pts.push({ x: a.x, y: 470 }, { x: PORTE_C.x, y: 470 }, { x: PORTE_C.x, y: 620 }, { x: ALLEE, y: 650 }, { x: ALLEE, y: b.y }); }
  pts.push({ x: b.x, y: b.y });
  return pts;
}
// direction (0 = bas … ligne de la planche) d'après un déplacement
const dirDe = (dx, dy) => ((2 - Math.round(Math.atan2(dy, dx) / (Math.PI / 4))) % 8 + 8) % 8;

/* ---------------- acteurs ---------------- */
const heros = { nom: 'marco', x: 540, y: 720, dir: 0, pas: 0, porte: 0, bouge: false };
let giulia = null;
let clients = [], billets = [], effets = [], prisPizza = 0;
let prochaineArrivee = 1.2;

function servirPoint(pl) { return { x: pl.x + (pl.cote ? 40 : -40), y: pl.table.y + 52 }; }

function nouveauClient() {
  const places = TABLES.filter(t => t.id === 't1' || fait(t.id)).flatMap(t => t.places).filter(p => !p.client);
  if (!places.length) return;
  const dispo = PERSOS_CLIENTS.filter(n => IMG[n]); if (!dispo.length) return;
  const pl = places[Math.floor(Math.random() * places.length)];
  const c = { nom: dispo[Math.floor(Math.random() * dispo.length)], x: 540 + (Math.random() * 30 - 15), y: 1800, dir: 4, pas: 0,
    place: pl, etat: 'entre', t: 0, patience: R.patience };
  pl.client = c;
  const t = pl.table, bas = t.y + 62;
  c.chemin = [{ x: 540, y: 1520 }, { x: ALLEE, y: bas }, { x: pl.x, y: bas }, { x: pl.x, y: pl.y }];
  clients.push(c);
  son('porte', .3); setTimeout(() => son('clochette', .3), 250);
}
function sortie(c) {
  const t = c.place.table, bas = t.y + 62;
  c.chemin = [{ x: c.place.x, y: bas }, { x: ALLEE, y: bas }, { x: 540, y: 1520 }, { x: 540, y: 1850 }];
  c.place.client = null; c.place = null;
}
function marche(a, cible, v, dt) {  // avance vers un point ; renvoie true une fois arrivé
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

/* ---------------- cases au sol ---------------- */
function casesVisibles() { return CASES.filter(c => !fait(c.id)).slice(0, 2); }
function debloque(c) {
  S.faits.push(c.id); delete S.payes[c.id]; OBST = obstacles(); degage(heros); giulia && degage(giulia);
  son('construit', .7); effets.push({ type: 'eclat', x: c.x, y: c.y, t: 0 });
  if (c.id === 'giulia') { creerGiulia(c.x, c.y + 20); carte('giulia'); }
  if (c.id === 't2') carte('table');
  sauve();
}
function creerGiulia(x, y) { giulia = { nom: 'giulia', x, y, dir: 0, pas: 0, porte: 0, etat: 'attend', t: 0, bouge: false, chemin: null }; }

/* ---------------- cartes pédagogiques (une seule fois chacune) ---------------- */
const CARTES = {
  intro: { sur: 'Paris, 1964', titre: 'Pizzeria del Spaghetti de la Mamma Mia Calzone',
    texte: 'Marco arrive de Naples avec la recette de sa mamma et trois sous en poche. Une petite salle, un four, une table : à lui de faire tourner la maison !', perso: 'marco' },
  table: { sur: 'Bien joué', titre: 'Les cases au sol',
    texte: 'Chaque case dorée est un achat : reste dessus et ton argent s’y vide. Table, four, employé… les suivantes apparaissent au fur et à mesure.' },
  giulia: { sur: 'Nouvelle recrue', titre: 'Giulia, serveuse',
    texte: 'Rapide comme une Vespa, mais un peu tête en l’air : il lui arrive de s’arrêter en chemin. Elle porte une pizza à la fois et sert toute seule. Toi, ramasse l’argent et investis !', perso: 'giulia' },
  fache: { sur: 'Oh là là', titre: 'Un client est parti',
    texte: 'Il a trop attendu sa pizza. Rien de grave : tu perds seulement sa commande. Plus de fours et une serveuse, et ça n’arrivera plus.' },
  fin: { sur: 'Bravo', titre: 'La pizzeria tourne !',
    texte: 'Quatre tables, deux fours, une serveuse : tout Paris parle de toi. La suite arrive bientôt : un deuxième établissement, dans un autre quartier.' },
};
const carteEl = document.getElementById('carte'); let enPause = false; const fileCartes = [];
function carte(id) {
  if (S.vus[id]) return; S.vus[id] = 1; sauve();
  fileCartes.push(id); if (!enPause) montreCarte();
}
function montreCarte() {
  const id = fileCartes.shift(); if (!id) { enPause = false; return; }
  const c = CARTES[id]; enPause = true;
  carteEl.querySelector('.sur').textContent = c.sur; carteEl.querySelector('h2').textContent = c.titre;
  carteEl.querySelector('p').textContent = c.texte;
  const pc = carteEl.querySelector('canvas'); pc.style.display = c.perso && IMG[c.perso] ? 'block' : 'none';
  if (c.perso && IMG[c.perso]) {
    const g = pc.getContext('2d'), m = META.persos[c.perso]; g.clearRect(0, 0, pc.width, pc.height);
    const s = Math.min(pc.width / m.w, pc.height / m.h); g.drawImage(IMG[c.perso], 0, 0, m.w, m.h, (pc.width - m.w * s) / 2, pc.height - m.h * s, m.w * s, m.h * s);
  }
  carteEl.classList.add('ouverte'); son('carte', .4);
  if (PILOTE) setTimeout(fermeCarte, 50);
}
function fermeCarte() { carteEl.classList.remove('ouverte'); initSon(); montreCarte(); }
carteEl.querySelector('button').addEventListener('click', fermeCarte);

/* ---------------- objectif et flèche ---------------- */
const objEl = document.getElementById('objectif'), indEl = document.getElementById('indice');
let cibleFleche = null;
function objectif() {
  const prochaine = casesVisibles()[0];
  const attend = clients.filter(c => c.etat === 'attend');
  let txt = '', cible = null;
  if (!S.vus.servi) {
    if (heros.porte === 0) { txt = 'Prends les pizzas au four'; cible = { x: FOURS[0].x, y: FOURS[0].y + 40 }; }
    else if (attend[0]) { txt = 'Porte la pizza au client qui attend'; cible = attend[0]; }
    else txt = 'Un client arrive…';
  } else if (!S.vus.ramasse && billets[0]) { txt = 'Ramasse l’argent laissé sur la table'; cible = billets[0]; }
  else if (prochaine) {
    txt = `Prochain achat : ${prochaine.nom.toLowerCase()} (${prochaine.cout} F)`;
    if (S.argent >= Math.min(prochaine.cout, 10) && !fait('t2')) { txt = 'Tiens-toi sur la case dorée pour acheter une table'; cible = prochaine; }
  } else txt = 'La pizzeria est complète. La suite arrive bientôt !';
  if (objEl.textContent !== txt) objEl.textContent = txt;
  cibleFleche = cible;
}

/* ---------------- boucle ---------------- */
let somme = -1; const sommeEl = document.getElementById('somme'), argentEl = document.getElementById('argent');
function gagne(n, x, y) {
  S.argent += n; son('piece', .55); effets.push({ type: 'texte', txt: `+${n} F`, x, y: y - 40, t: 0 });
  argentEl.classList.add('bump'); setTimeout(() => argentEl.classList.remove('bump'), 140);
}

function maj(dt) {
  lireEntree();
  if (PILOTE) pilote();
  // héros
  heros.bouge = false;
  if (IN.x || IN.y) {
    const v = R.vHeros * dt; bouge(heros, IN.x * v, IN.y * v); heros.dir = dirDe(IN.x, IN.y); heros.pas += dt; heros.bouge = true;
    if (!S.vus.bouge) { S.vus.bouge = 1; indEl.style.opacity = 0; }
  }
  // fours
  for (const f of FOURS) {
    if (!(f.id === 'f1' || fait(f.id))) continue;
    if (f.stock < R.stockFour) { f.t += dt; if (f.t >= R.cuisson) { f.t = 0; f.stock++; son('ding', .18); } } else f.t = 0;
  }
  // prendre au four
  prisPizza -= dt;
  for (const f of FOURS) {
    if (!(f.id === 'f1' || fait(f.id))) continue;
    if (Math.hypot(heros.x - f.x, heros.y - (f.y + 45)) < 95 && f.stock > 0 && heros.porte < R.portHeros && prisPizza <= 0) {
      f.stock--; heros.porte++; prisPizza = .18; son('decouverte', .25);
    }
  }
  // servir
  for (const c of clients) {
    if (c.etat !== 'attend' || heros.porte <= 0) continue;
    const sp = servirPoint(c.place);
    if (Math.hypot(heros.x - c.x, heros.y - c.y) < 115 || Math.hypot(heros.x - sp.x, heros.y - sp.y) < 70) { heros.porte--; sert(c); }
  }
  // ramasser
  for (const b of billets) if (Math.hypot(heros.x - b.x, heros.y - b.y) < 80) { b.pris = true; gagne(b.n, b.x, b.y); S.vus.ramasse = 1; }
  billets = billets.filter(b => !b.pris);
  // cases au sol
  for (const c of casesVisibles()) {
    if (Math.hypot(heros.x - c.x, (heros.y - c.y) * 1.4) > 95 || S.argent <= 0) { c.tic = 0; continue; }
    const deja = S.payes[c.id] || 0, debit = Math.max(c.cout / 1.6, 12) * dt;
    const n = Math.min(S.argent, c.cout - deja, debit);
    S.argent -= n; S.payes[c.id] = deja + n;
    c.tic = (c.tic || 0) + dt; if (c.tic > .12) { c.tic = 0; son('bourse', .25); }
    if (S.payes[c.id] >= c.cout - 1e-6) debloque(c);
  }
  // clients
  prochaineArrivee -= dt;
  if (prochaineArrivee <= 0) { nouveauClient(); prochaineArrivee = R.arriveeMin + Math.random() * (R.arriveeMax - R.arriveeMin); }
  for (const c of clients) {
    c.t += dt;
    if (c.etat === 'entre') { if (suit(c, R.vClient, dt)) { c.etat = 'attend'; c.t = 0; c.dir = c.place.cote ? 6 : 2; } }
    else if (c.etat === 'attend') { c.patience -= dt; if (c.patience <= 0) { c.etat = 'fache'; sortie(c); carte('fache'); } }
    else if (c.etat === 'mange') { if (c.t > R.repas) paye(c); }
    else if (c.etat === 'paye' || c.etat === 'fache') { if (suit(c, R.vClient * 1.1, dt)) c.fini = true; }
  }
  clients = clients.filter(c => !c.fini);
  // Giulia
  if (giulia) ia_giulia(dt);
  ambiance(dt);
  // effets
  for (const e of effets) e.t += dt;
  effets = effets.filter(e => e.t < 1.2);
  if (S.faits.length === CASES.length) carte('fin');
  if (S.argent !== somme) { somme = S.argent; sommeEl.textContent = `${Math.floor(S.argent)} F`; }
  objectif();
}
function sert(c) {
  c.etat = 'mange'; c.t = 0; S.vus.servi = 1;
  effets.push({ type: 'eclat', x: c.x, y: c.y - 60, t: 0, petit: 1 });
}
function paye(c) {
  const pb = Math.round(R.pourboireMax * Math.max(0, c.patience) / R.patience);
  const t = c.place.table;
  billets.push({ x: c.place.x + (c.place.cote ? 34 : -34), y: t.y + 40, n: R.prix + pb });
  c.etat = 'paye'; sortie(c);
}
function ia_giulia(dt) {
  const g = giulia; g.t += dt;
  const attend = () => clients.filter(c => c.etat === 'attend' && !c.reserve);
  if (g.etat === 'distraite') { g.bouge = false; if (g.t > 1.6) { g.etat = g.apres; g.t = 0; } return; }
  if (g.etat === 'attend') {
    g.bouge = false;
    const c = attend()[0], f = FOURS.filter(f => (f.id === 'f1' || fait(f.id)) && f.stock > 0)[0];
    if (c && (g.porte > 0 || f)) {
      if (g.porte > 0) { c.reserve = g; g.client = c; g.etat = 'sert'; g.chemin = trajet(g, servirPoint(c.place)); }
      else { g.four = f; g.etat = 'four'; g.chemin = trajet(g, { x: f.x + 20, y: f.y + 50 }); }
      if (Math.random() < R.distraction) { g.apres = g.etat; g.etat = 'distraite'; g.t = 0; }
    }
    return;
  }
  if (g.etat === 'four') {
    if (suit(g, R.vGiulia, dt)) {
      if (g.four.stock > 0) { g.four.stock--; g.porte = 1; g.etat = 'attend'; }
      else if (g.t > 8) g.etat = 'attend';
    }
    return;
  }
  if (g.etat === 'sert') {
    const c = g.client;
    if (!c || c.etat !== 'attend') { if (c) c.reserve = null; g.client = null; g.etat = 'attend'; g.chemin = null; return; }
    if (suit(g, R.vGiulia, dt)) { g.porte = 0; c.reserve = null; sert(c); g.client = null; g.etat = 'retour'; g.chemin = trajet(g, { x: 690, y: 790 }); }
    return;
  }
  if (g.etat === 'retour') {
    if (attend().length) { g.etat = 'attend'; g.chemin = null; return; }
    if (suit(g, R.vGiulia * .7, dt)) g.etat = 'attend';
  }
}

/* ---------------- joueur automatique (vérification) ---------------- */
let pil = { chemin: null, but: null };
function pilote() {
  const allume = FOURS.filter(f => f.id === 'f1' || fait(f.id));
  let but = null;
  const b = billets[0];
  const c = clients.find(c => c.etat === 'attend' && !c.reserve);
  const k = casesVisibles()[0];
  if (b) but = { x: b.x, y: b.y + 20 };
  else if (k && S.argent >= k.cout - (S.payes[k.id] || 0)) but = { x: k.x, y: k.y + 8 };
  else if (heros.porte > 0 && c) but = { ...servirPoint(c.place) };
  else { const f = allume.sort((a, b) => b.stock - a.stock)[0]; but = { x: f.x, y: f.y + 55 }; }
  but.k = Math.round(but.x) + ',' + Math.round(but.y);
  if (!pil.but || pil.but.k !== but.k) { pil.but = but; pil.chemin = trajet(heros, but); }
  IN.x = IN.y = 0;
  while (pil.chemin.length) {
    const p = pil.chemin[0], dx = p.x - heros.x, dy = p.y - heros.y, d = Math.hypot(dx, dy);
    if (d < 12) { pil.chemin.shift(); continue; }
    IN.x = dx / d; IN.y = dy / d; break;
  }
}

/* ---------------- dessin ---------------- */
function obj(n, x, y, l, alpha = 1) {  // objet posé par le bas-centre, largeur l dans le monde
  const i = IMG[n]; if (!i) return; const h = l * i.height / i.width;
  cx.globalAlpha = alpha; cx.drawImage(i, x - l / 2, y - h, l, h); cx.globalAlpha = 1;
}
function perso(a, ligne, col) {
  const m = META.persos[a.nom], i = IMG[a.nom]; if (!i) return;
  const s = 1 / m.d;
  cx.drawImage(i, col * m.w, ligne * m.h, m.w, m.h, a.x - m.ax * s, a.y - m.ay * s, m.w * s, m.h * s);
}
const PAS = [1, 2, 3, 2];
function cadre(a) { return a.bouge ? PAS[Math.floor(a.pas * 8) % 4] : 0; }
function ombre(x, y, r) { cx.fillStyle = 'rgba(40,20,10,.22)'; cx.beginPath(); cx.ellipse(x, y - 2, r, r * .38, 0, 0, Math.PI * 2); cx.fill(); }
function bulle(x, y, frac) {
  cx.fillStyle = '#fffaf0'; cx.strokeStyle = '#4a2a18'; cx.lineWidth = 3;
  cx.beginPath(); cx.arc(x, y, 26, 0, Math.PI * 2); cx.fill(); cx.stroke();
  cx.beginPath(); cx.moveTo(x - 6, y + 23); cx.lineTo(x, y + 36); cx.lineTo(x + 6, y + 23); cx.fill();
  obj('pizza', x, y + 16, 36);
  if (frac !== undefined) {
    cx.strokeStyle = frac > .5 ? '#3f6b35' : frac > .25 ? '#d89a2a' : '#b8362a'; cx.lineWidth = 5;
    cx.beginPath(); cx.arc(x, y, 31, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac); cx.stroke();
  }
}
function texte(t, x, y, taille = 26, couleur = '#4a2a18', contour = '#fbf1de') {
  cx.font = `bold ${taille}px Georgia, serif`; cx.textAlign = 'center'; cx.lineJoin = 'round';
  cx.lineWidth = 6; cx.strokeStyle = contour; cx.strokeText(t, x, y); cx.fillStyle = couleur; cx.fillText(t, x, y);
}

function dessine(temps) {
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#2b1a10'; cx.fillRect(0, 0, cv.width, cv.height);
  const k = zoom * dpr, lw = vw / zoom, lh = vh / zoom;
  cam.x = Math.max(Math.min(heros.x - lw / 2, W - lw), 0); cam.y = Math.max(Math.min(heros.y - lh * .55, H - lh), 0);
  if (lw > W) cam.x = (W - lw) / 2; if (lh > H) cam.y = (H - lh) / 2;
  cx.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k);
  if (IMG.fond) cx.drawImage(IMG.fond, 0, 0, W, H);
  // au sol : cases et billets
  for (const c of casesVisibles()) {
    const paye = S.payes[c.id] || 0, pres = Math.hypot(heros.x - c.x, (heros.y - c.y) * 1.4) < 95;
    obj('case', c.x, c.y + 40, 170, pres ? 1 : .85);
    texte(c.nom, c.x, c.y - 22, 24);
    texte(`${Math.ceil(c.cout - paye)} F`, c.x, c.y + 8, 28, paye > 0 ? '#3f6b35' : '#b8362a');
  }
  for (const b of billets) obj('billets', b.x, b.y + 12, 62 + Math.min(20, b.n));
  // tout ce qui est debout, trié par les pieds
  const L = [];
  for (const t of TABLES) if (t.id === 't1' || fait(t.id)) {
    L.push({ y: t.y, f: () => obj('table', t.x, t.y, 215) });
    for (const pl of t.places) if (pl.client && pl.client.etat === 'mange') L.push({ y: t.y + 2, f: () => obj('pizza', (pl.x + t.x) / 2, t.y - 92, 44) });
  }
  for (const f of FOURS) if (f.id === 'f1' || fait(f.id)) L.push({ y: f.y, f: () => {
    obj(f.stock < R.stockFour ? 'four-allume' : 'four', f.x, f.y, 185);
    for (let i = 0; i < f.stock; i++) obj('pizza', f.x + 104, f.y + 6 - i * 9, 46);
    if (f.stock < R.stockFour) { cx.fillStyle = 'rgba(74,42,24,.5)'; cx.fillRect(f.x - 40, f.y + 12, 80, 8); cx.fillStyle = '#f0a33a'; cx.fillRect(f.x - 40, f.y + 12, 80 * f.t / R.cuisson, 8); }
  } });
  for (const d of DECOR) L.push({ y: d.y, f: () => obj(d.img, d.x, d.y, d.img === 'plan' ? 184 : 190) });
  for (const c of clients) {
    const assis = c.etat === 'attend' || c.etat === 'mange';
    if (assis) L.push({ y: c.place.table.y + 1, f: () => {
      perso({ nom: c.nom, x: c.place.x, y: c.place.y }, 8, c.etat === 'mange' ? 2 : c.place.cote);
      if (c.etat === 'attend') bulle(c.place.x, c.place.y - 150, c.patience / R.patience);
    } });
    else L.push({ y: c.y, f: () => { ombre(c.x, c.y, 26); perso(c, c.dir, cadre(c)); if (c.etat === 'fache') texte('Hmpf !', c.x, c.y - 165, 24, '#b8362a'); } });
  }
  const heroD = a => () => {
    ombre(a.x, a.y, 30);
    perso(a, a.dir, (a.porte > 0 ? 4 : 0) + cadre(a));
    if (a.porte > 1) texte(`×${a.porte}`, a.x + 46, a.y - 120, 26, '#b8362a');
    if (a.etat === 'distraite') texte('?', a.x + 30, a.y - 150, 40, '#b8362a');
  };
  L.push({ y: heros.y, f: heroD(heros) });
  if (giulia) L.push({ y: giulia.y, f: heroD(giulia) });
  L.sort((a, b) => a.y - b.y); for (const o of L) o.f();
  // flèche vers l'objectif
  if (cibleFleche) {
    const t = temps / 1000, bx = cibleFleche.x, by = cibleFleche.y - 175 - Math.sin(t * 5) * 10;
    cx.fillStyle = '#f2b632'; cx.strokeStyle = '#4a2a18'; cx.lineWidth = 4;
    cx.beginPath(); cx.moveTo(bx, by + 34); cx.lineTo(bx - 24, by); cx.lineTo(bx - 10, by); cx.lineTo(bx - 10, by - 28);
    cx.lineTo(bx + 10, by - 28); cx.lineTo(bx + 10, by); cx.lineTo(bx + 24, by); cx.closePath(); cx.fill(); cx.stroke();
  }
  // effets
  for (const e of effets) {
    const a = 1 - e.t / 1.2;
    if (e.type === 'texte') { cx.globalAlpha = a; texte(e.txt, e.x, e.y - e.t * 60, 30, '#3f6b35'); cx.globalAlpha = 1; }
    if (e.type === 'eclat') {
      cx.globalAlpha = a; cx.strokeStyle = '#f2b632'; cx.lineWidth = e.petit ? 4 : 7;
      const r = (e.petit ? 30 : 60) + e.t * (e.petit ? 60 : 140);
      for (let i = 0; i < 10; i++) { const an = i * Math.PI / 5; cx.beginPath(); cx.moveTo(e.x + Math.cos(an) * r * .6, e.y + Math.sin(an) * r * .6); cx.lineTo(e.x + Math.cos(an) * r, e.y + Math.sin(an) * r); cx.stroke(); }
      cx.globalAlpha = 1;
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
  await Promise.all(['fond', 'marco', 'giulia', 'four', 'four-allume', 'plan', 'comptoir', 'table', 'pizza', 'billets', 'case'].map(charge));
  document.getElementById('charge').remove();
  OBST = obstacles();
  if (fait('giulia')) { const c = CASES.find(c => c.id === 'giulia'); creerGiulia(c.x, c.y + 20); }
  if (S.vus.bouge) indEl.style.opacity = 0;
  carte('intro');
  requestAnimationFrame(boucle);
  Promise.all(PERSOS_CLIENTS.map(charge));   // les clients arrivent dès que leurs images sont là
})();

// pour les tests
window.JEU = { get audio() { return AC && { etat: AC.state, sons: Object.keys(BUF).length, boucles: Object.keys(BOUCLES) }; }, get pil() { return pil; }, IN, S, heros, get clients() { return clients; }, get billets() { return billets; }, get giulia() { return giulia; }, FOURS, get fps() { return fps; } };
