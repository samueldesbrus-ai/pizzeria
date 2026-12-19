'use strict';
// La rue de face : la rue A peinte de face, La Fornace = la trattoria de Marco (l'ancienne vue de dessus reste avec ?rue-dessus).
// Par le bout gauche de la rue A (le Café des Acacias), Marco tourne le coin et arrive dans la rue des Lilas (le boui-boui), la caméra pivote d'un quart de tour.
// Au bout droit, l'épicerie fait l'angle avec la rue B, pas encore dessinée : Marco s'y arrête.
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.
//
// Un seul monde : la rue et la salle partagent les coordonnées de la trattoria (le seuil de la porte = SEUIL_RUE).
// La façade est la même dehors et dedans : le rez-de-chaussée de La Fornace remplace la façade verte peinte au bas de la salle.
// Quand Marco passe la porte, la caméra bascule : les étages se replient vers le sol et dévoilent la salle vue de dessus,
// sans coupure, Marco toujours à l'image.

const RUE_FACE = !P.has('rue-dessus');
const TRANCHE = { l: 1672, h: 941, sol: 800, rdc: 470 };   // sol : pied de la façade ; rdc : haut du rez-de-chaussée (dans l'image)
const RUE_A = ['Café des Acacias', 'Épicerie italienne', 'Garage vélos', 'La Fornace', 'Bistrot du marché', 'Épicerie'];
const FORNACE = 3, CALAGE = 235;                   // la salle commence à 235 px dans la tranche : sa porte (x 470) tombe sur celle de La Fornace
const origineTranche = i => (i - FORNACE) * TRANCHE.l - CALAGE;
const RUE_X = [origineTranche(0) + 60, origineTranche(RUE_A.length) - 60];
const ETIRE = 1.8;                                 // le trottoir (et la chaussée) sous le pied des façades, étiré en profondeur : de la place pour marcher
const imgY = y => SEUIL_RUE + (y - TRANCHE.sol) * (y > TRANCHE.sol ? ETIRE : 1);  // ordonnée dans l'image → ordonnée du monde
function dessineTranche(im, sx, sw, dx, dw) {      // une bande verticale de tranche : la façade telle quelle, le sol étiré
  cx.drawImage(im, sx, 0, sw, TRANCHE.sol, dx, imgY(0), dw, TRANCHE.sol);
  cx.drawImage(im, sx, TRANCHE.sol, sw, TRANCHE.h - TRANCHE.sol, dx, SEUIL_RUE, dw, imgY(TRANCHE.h) - SEUIL_RUE);
}
const BANDE_Y1 = imgY(922);                        // bord de la chaussée
const HAUT_RDC = imgY(TRANCHE.rdc);
let bascule = 1;                                   // 0 = rue vue de face, 1 = salle vue de dessus
const passantsFace = [
  ['marin', -4300, 905, 70], ['concierge', -2600, 840, -48], ['pois', -900, 880, 62], ['bouquiniste', 1650, 850, -55],
  ['moustachu', 3050, 912, 44], ['rousse', -3500, 870, 58], ['photographe', -50, 900, -66], ['maman', 4000, 845, -50],
].map(([nom, x, y, v]) => ({ nom, x, y: imgY(y), v, pas: 0, pause: 0 }));

// Les six tranches sont décodées d'avance (ImageBitmap) : sans cela, la première image de la rue A figeait l'écran un quart de seconde au coin de rue.
// La tranche de l'angle (rue-a6) a sa plaque repeinte « Rue du Temple » avant d'être décodée (js/commercants.js).
const decodeTranche = n => {
  if (!(IMG[n] instanceof HTMLImageElement)) return;
  const im = n === 'rue-a' + RUE_A.length && typeof repeintPlaque === 'function' ? repeintPlaque(IMG[n]) : IMG[n];
  if (im !== IMG[n]) IMG[n] = im;
  if (window.createImageBitmap) createImageBitmap(im).then(b => { IMG[n] = b; }, () => {});
};
const chargeRueA = () => {
  RUE_A.forEach((_, i) => { const n = 'rue-a' + (i + 1); if (!IMG[n]) charge(n).then(() => { decodeTranche(n);
    // composer la façade Fornace d'avance, au repos : sinon le premier virage au coin fige une image
    if (typeof S !== 'undefined' && IMG['trattoria-olive'] && RUE_A.every((_, k) => IMG['rue-a' + (k + 1)]))
      (window.requestIdleCallback || setTimeout)(() => { try { unifieFacade(); } catch (e) {} });
  }); });
  if (!IMG['fornace-porte-close']) charge('fornace-porte-close').then(() => decodeTranche('fornace-porte-close'));   // la même tranche, porte fermée (19 déc.)
  if (!IMG['angle-lilas']) charge('angle-lilas').then(() => decodeTranche('angle-lilas'));   // l'angle droit des Lilas, décodé d'avance (19 déc.)
  if (typeof PORTRAITS_RUE_A !== 'undefined') PORTRAITS_RUE_A.forEach(n => IMG[n] || charge(n));   // les commerçants de la rue A
};
if (RUE_FACE && (RESTAURANT === 'trattoria' || quartierDebloque(sauveLue(CLE_MAISON)))) chargeRueA();
const rueAPrete = () => RUE_A.every((_, i) => IMG['rue-a' + (i + 1)]);
const rueFaceActive = () => RUE_FACE && RESTAURANT === 'trattoria' && RUE_A.every((_, i) => IMG['rue-a' + (i + 1)]) && !!IMG['trattoria-olive'];

const ORIGINAUX = {};
let nomPeint = null;
function unifieFacade() {
  // Le nom de la trattoria est peint sur le store de La Fornace ; la salle reçoit ce rez-de-chaussée à la place de sa façade verte.
  // Avant le bail, la tranche « porte close » remplace la tranche ouverte (19 déc.) ; le décor de salle choisi
  // (terracotta/faïence, js/fornace.js) sert de fond à la place de l'olive.
  const nom = S.enseigne?.nom || nomRestaurant();
  const etape = typeof etapeFornace === 'function' ? etapeFornace() : 'ouverte';
  const ferme = (etape === 'fermee' || etape === 'visite') && IMG['fornace-porte-close'];
  const decor = (typeof decorFornaceActif !== 'undefined' && decorFornaceActif) || 'trattoria-olive';
  if (decor !== 'trattoria-olive' && !IMG[decor]) { charge(decor); return; }
  const clePeinte = nom + '|' + (ferme ? 'ferme' : 'ouvert') + '|' + decor;
  if (clePeinte === nomPeint) return;
  nomPeint = clePeinte;
  const cle = 'rue-a' + (FORNACE + 1);
  ORIGINAUX.tranche ||= IMG[cle]; ORIGINAUX.olive ||= IMG['trattoria-olive'];
  const t = document.createElement('canvas'); t.width = TRANCHE.l; t.height = TRANCHE.h;
  const gt = t.getContext('2d');
  gt.drawImage(ferme ? IMG['fornace-porte-close'] : ORIGINAUX.tranche, 0, 0, TRANCHE.l, TRANCHE.h);
  const x0 = 1052, x1 = 1382, y0 = 518, y1 = 578;   // l'inscription « La Fornace » et ses lauriers, sur la toile rouge
  const bords = gt.getImageData(x0, y0, x1 - x0, y1 - y0).data, l = x1 - x0;
  for (let y = 0; y < y1 - y0; y++) {
    const a = (y * l) * 4, b = (y * l + l - 1) * 4;
    const deg = gt.createLinearGradient(x0, 0, x1, 0);
    deg.addColorStop(0, `rgb(${bords[a]},${bords[a + 1]},${bords[a + 2]})`); deg.addColorStop(1, `rgb(${bords[b]},${bords[b + 1]},${bords[b + 2]})`);
    gt.fillStyle = deg; gt.fillRect(x0 + 1, y0 + y, l - 2, 1);
  }
  gt.font = 'italic bold 44px Georgia, serif'; gt.textAlign = 'center'; gt.textBaseline = 'middle';
  gt.fillStyle = 'rgba(70,20,15,.45)'; gt.fillText(nom, (x0 + x1) / 2 + 2, 547, x1 - x0 - 24);
  gt.fillStyle = '#f3dfb4'; gt.fillText(nom, (x0 + x1) / 2, 545, x1 - x0 - 24);
  IMG[cle] = t;
  // le rez-de-chaussée en deux calques : la maçonnerie, et ce qu'on voit à travers les vitres depuis la rue
  const rdc = TRANCHE.sol - TRANCHE.rdc, calque = () => { const k = document.createElement('canvas'); k.width = LARGEUR_TRATTORIA; k.height = rdc; return k; };
  const mur = calque(), vue = calque(), gm = mur.getContext('2d'), gv = vue.getContext('2d');
  gm.drawImage(t, CALAGE, TRANCHE.rdc, LARGEUR_TRATTORIA, rdc, 0, 0, LARGEUR_TRATTORIA, rdc);
  gv.drawImage(mur, 0, 0);
  gm.globalCompositeOperation = 'destination-out'; vitres(gm); gm.fill();
  gv.globalCompositeOperation = 'destination-in'; vitres(gv); gv.fill();
  RDC.mur = mur; RDC.vue = vue;
  // le calque de devant : la maçonnerie, l'embrasure de la porte dégagée, un voile de verre sur les vitres
  const avant = calque(), ga = avant.getContext('2d');
  ga.drawImage(mur, 0, 0);
  ga.clearRect(PORTE_Z.x0 - 10, 0, PORTE_Z.x1 - PORTE_Z.x0 + 20, rdc);
  ga.save(); fenetres(ga); ga.clip();
  ga.fillStyle = 'rgba(214,232,238,.18)'; ga.fillRect(0, 0, LARGEUR_TRATTORIA, rdc);
  ga.fillStyle = 'rgba(255,255,255,.14)';
  for (const [x, l] of [[40, 34], [92, 12], [790, 46], [866, 16], [1020, 40], [1100, 14]]) {   // reflets en biais
    ga.beginPath(); ga.moveTo(x, rdc); ga.lineTo(x + l, rdc); ga.lineTo(x + l + 150, 0); ga.lineTo(x + 150, 0); ga.closePath(); ga.fill();
  }
  ga.restore();
  RDC.avant = avant;
  // la salle : son sol continue sous les vitres, un léger reflet, puis la maçonnerie de La Fornace
  const fond = decor === 'trattoria-olive' ? ORIGINAUX.olive : IMG[decor], c = document.createElement('canvas');
  c.width = fond.width; c.height = fond.height;
  const g = c.getContext('2d');
  g.drawImage(fond, 0, 0);
  g.save(); g.translate(0, HAUT_RDC); vitres(g); g.clip();
  g.drawImage(fond, 0, 362 - HAUT_RDC);           // le carrelage pris 362 plus haut dans la salle, sans la frise du bas
  g.restore();
  g.drawImage(mur, 0, HAUT_RDC);
  IMG['trattoria-olive'] = c;
}
const RDC = {};
function fenetres(g) {   // les vitres du rez-de-chaussée de La Fornace (coordonnées dans le rez-de-chaussée)
  g.beginPath();
  g.rect(32, 58, 84, 148); g.rect(124, 58, 84, 148);                    // la fenêtre à rideaux, de part et d'autre du meneau
  g.rect(752, 108, 460, 154);                                           // la vitrine du four
}
function vitres(g) {    // les vitres et l'ouverture de la porte
  fenetres(g);
  g.moveTo(433, 322); g.lineTo(433, 112); g.arc(473.5, 112, 40.5, Math.PI, 0); g.lineTo(514, 322); g.closePath();
}

function bougeRueFace(dx, dy) {
  if (heros.y < SEUIL_RUE) { bouge(heros, dx, dy); return; }
  if ((dx < 0 && heros.x + dx < RUE_X[0]) || (dy < -Math.abs(dx) && heros.x < COINS.trattoria.pied.x + 150)) { auCoin('pizzeria'); return; }   // la rue de côté, derrière le Café des Acacias : la rue des Lilas
  const y = heros.y + dy;
  const dansPorte = heros.x >= PORTE_Z.x0 && heros.x <= PORTE_Z.x1;
  if (y < SEUIL_RUE) { if (dansPorte && heros.y >= SEUIL_RUE && !porteFornace()) return; if (dansPorte && libre(heros.x, y)) heros.y = y; return; }   // La Fornace pas encore à Marco (js/fornace.js)
  const x = heros.x + dx;
  if (dx > 0 && x > FIN_RUE_A) marcoAuBoutDroit();                    // la barrière de travaux, à l'angle de la rue B
  let yy = y;   // on longe librement la façade, marche de la porte comprise
  if (!contreLampadaire(x, heros.y)) heros.x = borne(x, RUE_X[0], FIN_RUE_A);
  else if (dx && Math.abs(dy) < Math.abs(dx)) {          // contre un réverbère : on glisse autour, du côté le plus proche
    const l = lampadaires().find(l => Math.abs(x - l.x) < 20);
    yy = heros.y + (heros.y > l.y - 3 ? 1 : -1) * Math.max(4, Math.abs(dx));
  }
  // Hors de la porte, Marco reste un peu en avant du pied des façades, au niveau du pied des pots, vélos et scooters peints
  // (retour de Samuel, 13 déc. : « j'ai l'impression de voler devant les pots de fleurs ») ; en sortant de la porte, il y descend en douceur.
  const haut = heros.x >= PORTE_Z.x0 && heros.x <= PORTE_Z.x1 ? SEUIL_RUE : Math.min(SEUIL_RUE + MARGE_FACADE, Math.max(SEUIL_RUE, heros.y + 6));
  if (!contreLampadaire(heros.x, yy)) heros.y = borne(yy, haut, BANDE_Y1 + 14);
}
const MARGE_FACADE = 30;
// Les badauds : des passants qui ralentissent devant La Fornace, lisent l'ardoise ou regardent la vitrine, puis passent leur chemin.
// Pour l'ambiance seulement : ce ne sont pas des clients, ils ne comptent nulle part.
let badauds = [], prochainBadaud = 12;
function majBadauds(dt) {
  for (const b of badauds) if (suit(b, R.vClient * .9, dt)) b.fini = true;
  badauds = badauds.filter(b => !b.fini);
  if ((prochainBadaud -= dt) > 0) return;
  prochainBadaud = 22 + Math.random() * 20;
  if (!restaurantOuvert() || nuitDehors() || badauds.length) return;
  const presents = personnagesPresents(), noms = PERSOS_CLIENTS.filter(n => IMG[n] && !COUPLE[n] && !presents.has(n));
  if (!noms.length) return;
  const gauche = Math.random() < .5, arret = pointLecture(gauche);
  if (!arret) return;
  const b = { nom: noms[Math.floor(Math.random() * noms.length)], x: horsVueRueA(gauche), y: VOIE_FACE, dir: gauche ? 2 : 6, pas: 0, etat: 'badaud' };
  const bord = bordTrottoirFace(gauche, VOIE_FACE), autre = bordTrottoirFace(!gauche, VOIE_FACE);
  const aller = trajet(bord, arret, true), retour = trajet(arret, autre, true);
  if (!aller || !retour) return;
  b.chemin = [bord, ...aller, arret, ...retour, { x: horsVueRueA(!gauche), y: VOIE_FACE }];
  badauds.push(b);
}
function majRueFace(dt) {
  majBadauds(dt);
  if (typeof majCommercants === 'function') majCommercants(dt);
  const cible = heros.y < SEUIL_RUE ? 1 : 0;
  if (cible > bascule) bascule = Math.min(1, bascule + dt / .9);
  else if (cible < bascule) bascule = Math.max(0, bascule - dt / .9);
  for (const p of passantsFace) {
    if (p.pause > 0) { p.pause -= dt; continue; }
    p.x += p.v * dt; avancePas(p, Math.abs(p.v) * dt);
    if (p.x < RUE_X[0] + 40 || p.x > RUE_X[1] - 40) { p.v = -p.v; p.pause = 1 + Math.random() * 3; }
  }
}

function dessineRueFace(temps) {
  unifieFacade();
  const e = bascule * bascule * (3 - 2 * bascule);
  // les deux cadrages : la rue de face (toute la hauteur de la façade) et la salle vue de dessus (comme d'habitude)
  const hFace = TRANCHE.h + 60, lFace = hFace * vw / vh;   // le haut des toits passe sous les compteurs, le trottoir est entier
  const xFace = borne((pose && !pose.enseigne ? pose : heros).x, RUE_X[0] - 60 + lFace / 2, RUE_X[1] + 60 - lFace / 2), yFace = imgY(TRANCHE.h) - hFace / 2;
  const zSalle = zoomNormal * facteurVue, lwS = vw / zSalle, lhS = vh / zSalle, ls = LARGEUR_TRATTORIA;
  const xSalle = lwS > ls ? ls / 2 : borne(heros.x, lwS / 2, ls - lwS / 2);
  const ySalle = lhS > imgY(TRANCHE.h) ? imgY(TRANCHE.h) - lhS / 2 : borne(heros.y - lhS * .55, 0, imgY(TRANCHE.h) - lhS) + lhS / 2;
  const h = Math.exp(Math.log(hFace) * (1 - e) + Math.log(lhS) * e);
  zoom = vh / h;
  const lw = vw / zoom, lh = h;
  const centreX = xFace + (xSalle - xFace) * e, centreY = yFace + (ySalle - yFace) * e;
  cam.x = centreX - lw / 2; cam.y = centreY - lh / 2;
  cadragePassage();
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#2b1a10'; cx.fillRect(0, 0, cv.width, cv.height);
  const k = zoom * dpr;
  cx.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k);

  // 1. la rue : les tranches voisines entières ; pour La Fornace, seulement les bords et le trottoir
  const haut = imgY(0);
  RUE_A.forEach((_, i) => {
    const x = origineTranche(i), im = IMG['rue-a' + (i + 1)];
    if (x + TRANCHE.l < cam.x || x > cam.x + lw) return;
    if (i !== FORNACE) { dessineTranche(im, 0, TRANCHE.l, x, TRANCHE.l + 1); return; }
    dessineTranche(im, 0, CALAGE, x, CALAGE);
    const fin = CALAGE + LARGEUR_TRATTORIA;
    dessineTranche(im, fin, TRANCHE.l - fin, fin + x, TRANCHE.l - fin + 1);
    cx.drawImage(im, CALAGE, TRANCHE.sol, LARGEUR_TRATTORIA, TRANCHE.h - TRANCHE.sol, 0, SEUIL_RUE, LARGEUR_TRATTORIA, imgY(TRANCHE.h) - SEUIL_RUE);
  });
  devanturesRueADeNuit(cx);   // la nuit, les voisins ont baissé leur rideau de fer
  // 2. la salle, dès que la façade commence à se replier ; et toujours ce qu'on a posé sur le trottoir (jardinières, ardoises,
  // terrasse, l'équipe qui y sert, l'objet qu'on place) : avant le 13 déc., rien de tout cela ne se voyait de la rue
  cx.save(); cx.beginPath(); cx.rect(0, 0, LARGEUR_TRATTORIA, e > 0 ? SEUIL_RUE : 0); cx.clip();
  calqueSalle(temps, lh, true, true);
  cx.restore();
  const trottoir = calqueSalle.trottoir || []; calqueSalle.trottoir = null;
  // 3. la façade de La Fornace : le rez-de-chaussée reste (c'est celui de la salle), les étages se replient vers lui
  if (e < 1) {
    const im = IMG['rue-a' + (FORNACE + 1)];
    cx.drawImage(RDC.mur, 0, HAUT_RDC);
    cx.globalAlpha = 1 - e; cx.drawImage(RDC.vue, 0, HAUT_RDC); cx.globalAlpha = 1;   // l'intérieur peint s'efface, la salle apparaît derrière la vitre
    devantureFornace(cx, e);   // pas encore ouverte : vitres au blanc d'Espagne, affichette (js/fornace.js)
    const hEtages = TRANCHE.rdc * (1 - e);
    if (hEtages > .5) {
      cx.drawImage(im, CALAGE, 0, LARGEUR_TRATTORIA, TRANCHE.rdc, 0, HAUT_RDC - hEtages, LARGEUR_TRATTORIA, hEtages);
      const ombreRepli = cx.createLinearGradient(0, HAUT_RDC - hEtages, 0, HAUT_RDC);   // le pli : les étages s'assombrissent en basculant
      ombreRepli.addColorStop(0, `rgba(30,18,10,${.55 * e})`); ombreRepli.addColorStop(1, `rgba(30,18,10,${.15 * e})`);
      cx.fillStyle = ombreRepli; cx.fillRect(0, HAUT_RDC - hEtages, LARGEUR_TRATTORIA, hEtages);
    }
  }
  solNeige(cam.x, cam.x + lw, cam.y + lh);   // l'hiver : le trottoir blanchi (js/saisons.js)
  // 4. tout ce qui est sur le trottoir, Marco compris ; et Marco par-dessus la façade tant qu'elle n'est pas repliée
  const figures = passantsFace.filter((p, i) => p.x > cam.x - 100 && p.x < cam.x + lw + 100 && (!nuitDehors() || i === 1)).map(p => ({ y: p.y, f() {   // la nuit : seule la concierge rentre chez elle
    ombre(p.x, p.y, 21); perso(p.nom, p.x, p.y, p.pause > 0 ? 0 : p.v > 0 ? 2 : 6, p.pause > 0 ? 0 : PAS[Math.floor(p.pas * 8) % 4]);
  } }));
  for (const c of clients) if (c.y >= SEUIL_RUE) figures.push({ y: c.y, f: () => dessineClientDebout(c) });
  for (const b of badauds) figures.push({ y: b.y, f: () => dessineClientDebout(b) });
  if (acheteurEpicerie?.y >= SEUIL_RUE) figures.push({ y: acheteurEpicerie.y, f: () => dessineAcheteur(acheteurEpicerie) });
  if (heros.y >= SEUIL_RUE) figures.push({ y: heros.y, f: () => dessineActeur(heros, temps) });
  figures.push({ y: BARRIERE.y, f: () => dessineBarriere(temps) });
  figures.push(...trottoir);
  if (typeof figuresCommercants === 'function') figuresCommercants(figures);   // Raymond, Carmela, Lulu, Germaine, Saïd (js/commercants.js)
  figuresFornace(figures, temps, true);   // Madame Lefèvre devant la porte, le temps de la visite (js/fornace.js)
  figuresDecor(figures);
  figures.sort((a, b) => a.y - b.y);
  figuresDeNuit(() => figures.forEach(o => o.f()));
  if (heros.y < SEUIL_RUE && e < 1 && !pose) dessineActeur(heros, temps);   // en posant un objet dehors, Marco reste dans la salle (il flottait sur l'enseigne)
  // 5. devant la porte, dans la rue : la flèche pour entrer
  if (e < .05 && Math.abs(heros.x - PORTE.x) < 110 && peutEntrerFornace()) {
    const bx = PORTE.x, by = imgY(600) - Math.sin(temps / 200) * 8;
    cx.fillStyle = '#f2b632'; cx.strokeStyle = '#4a2a18'; cx.lineWidth = 4;
    cx.beginPath(); cx.moveTo(bx, by - 34); cx.lineTo(bx - 24, by); cx.lineTo(bx - 10, by); cx.lineTo(bx - 10, by + 28); cx.lineTo(bx + 10, by + 28); cx.lineTo(bx + 10, by); cx.lineTo(bx + 24, by); cx.closePath(); cx.fill(); cx.stroke();
  }
}

// Au bout droit, la rue B (rue du Temple) viendra par l'angle de l'épicerie ; en attendant, une barrière de travaux (choix de Samuel, 11 déc.).
const BARRIERE = { x: RUE_X[1] - 80, y: SEUIL_RUE + 34, l: 150 };   // x : milieu ; y : pied (au fond du trottoir : les passants de la rue A passent devant)
const FIN_RUE_A = BARRIERE.x - BARRIERE.l / 2 - 26;                  // Marco s'arrête devant
function marcoAuBoutDroit() {   // une bulle à la fois
  if (bullesEquipe.some(b => b.qui === heros)) return;
  const l = ['Rue du Temple, en travaux… Une autre fois.', 'Des travaux ! Mes fourneaux m’attendent de toute façon.', 'Ils refont la rue du Temple. Demi-tour, Marco.'];
  bullesEquipe.push({ qui: heros, texte: l[Math.floor(Math.random() * l.length)], t: 0, duree: 2.6 });
}

function dessineBarriere(temps) {   // deux tréteaux, deux planches à bandes rouges et blanches, le panneau et la lanterne
  const { x, y, l } = BARRIERE, g = cx, x0 = x - l / 2, trait = '#3a2416';
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
  g.fillStyle = 'rgba(30,18,10,.28)'; g.beginPath(); g.ellipse(x, y + 2, l / 2 + 10, 9, 0, 0, Math.PI * 2); g.fill();
  for (const px of [x0 + 18, x0 + l - 18]) {          // les tréteaux (pieds en A)
    g.strokeStyle = trait; g.lineWidth = 9; g.beginPath(); g.moveTo(px - 16, y); g.lineTo(px, y - 74); g.lineTo(px + 16, y); g.stroke();
    g.strokeStyle = '#8a5a34'; g.lineWidth = 5; g.stroke();
  }
  const planche = (py, h) => {
    g.save(); g.beginPath(); g.roundRect(x0, py, l, h, 3); g.clip();
    g.fillStyle = '#f4ead6'; g.fillRect(x0, py, l, h);
    g.fillStyle = '#c8362a';
    for (let k = -1; k * 30 < l + 30; k += 2) { g.beginPath(); g.moveTo(x0 + k * 30, py + h); g.lineTo(x0 + k * 30 + 30, py + h); g.lineTo(x0 + k * 30 + 30 + h, py); g.lineTo(x0 + k * 30 + h, py); g.closePath(); g.fill(); }
    g.restore();
    g.strokeStyle = trait; g.lineWidth = 3; g.beginPath(); g.roundRect(x0, py, l, h, 3); g.stroke();
  };
  planche(y - 82, 20); planche(y - 46, 16);
  // le panneau, sur un piquet au milieu
  g.strokeStyle = trait; g.lineWidth = 7; g.beginPath(); g.moveTo(x, y - 82); g.lineTo(x, y - 118); g.stroke();
  const pw = 140, ph = 62, py = y - 178;
  g.fillStyle = '#f7f1e3'; g.strokeStyle = '#c8362a'; g.lineWidth = 6; g.beginPath(); g.roundRect(x - pw / 2, py, pw, ph, 6); g.fill(); g.stroke();
  g.strokeStyle = trait; g.lineWidth = 2.5; g.beginPath(); g.roundRect(x - pw / 2 - 3, py - 3, pw + 6, ph + 6, 8); g.stroke();
  g.fillStyle = '#26324f'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = 'bold 17px Georgia, serif'; g.fillText('RUE DU TEMPLE', x, py + 20, pw - 14);
  g.fillStyle = '#c8362a'; g.font = 'bold 21px Georgia, serif'; g.fillText('TRAVAUX', x, py + 44, pw - 14);
  // la lanterne rouge, sur le tréteau de droite ; elle clignote doucement la nuit
  const lx = x0 + l - 18, ly = y - 96, allume = nuitDehors() ? .6 + .4 * Math.sin(temps / 260) : .35;
  g.fillStyle = trait; g.fillRect(lx - 9, ly - 4, 18, 22);
  g.fillStyle = `rgba(225,60,40,${.55 + .45 * allume})`; g.fillRect(lx - 6, ly, 12, 14);
  g.fillStyle = trait; g.beginPath(); g.moveTo(lx - 11, ly - 4); g.lineTo(lx, ly - 12); g.lineTo(lx + 11, ly - 4); g.closePath(); g.fill();
  if (nuitDehors()) {
    const d = g.createRadialGradient(lx, ly + 7, 0, lx, ly + 7, 46);
    d.addColorStop(0, `rgba(255,80,50,${.35 * allume})`); d.addColorStop(1, 'rgba(255,80,50,0)');
    g.fillStyle = d; g.fillRect(lx - 46, ly - 39, 92, 92);
  }
  g.restore();
}

// ---------------- le coin de rue ----------------
// Au bout de chaque rue, une rue de côté s'enfonce dans le décor : au bout gauche de la rue des Acacias, derrière le Café, c'est la rue des Lilas ;
// au bout droit de la rue des Lilas, c'est la rue des Acacias (en attendant son image, la rue de côté peinte sur la tranche du Café, retournée).
// Tourner le coin (demande de Samuel, 11 déc.) : Marco va au bout, monte dans la rue de côté, de dos, de plus en plus petit, la caméra s'approche ;
// puis on le retrouve au fond de la rue de côté de l'autre rue, de face, qui revient vers nous pendant que la caméra recule. Même taille de personnages des deux côtés.
const COIN_LILAS = DEVANTURES.trattoria - 40;        // dans la rue des Lilas, la dernière façade (au-delà : l'angle)
// Le chemin passe à gauche du réverbère du coin (pied à x 153-188, y 780 dans l'image) : avant le 17 déc., il le traversait
// (retour de Samuel : « il fonce dans le lampadaire puis il ressort du lampadaire »).
const RUELLE = { x0: 0, x1: 200, fuite: { x: 190, y: 668 }, pied: { x: 72, y: 838 } };   // la rue de côté sur la tranche du Café (coordonnées de l'image)
const ANGLE_LILAS = { x: DEVANTURES.trattoria, l: 1422, h: 801 };   // tranche angle-lilas (1672x941) à l'échelle des boutiques des Lilas, après Giuseppe
const COINS = {   // pour chaque rue : où Marco se place au coin (pied), le point de fuite de la rue de côté (fuite), et son ordonnée « d'horizon »
  trattoria: { pied: { x: origineTranche(0) + RUELLE.pied.x, y: imgY(RUELLE.pied.y) }, fuite: { x: origineTranche(0) + RUELLE.fuite.x, y: imgY(RUELLE.fuite.y) } },
  // au bout des Lilas : la porte d'angle de la brasserie, puis la rue de côté peinte à droite de la tranche
  pizzeria: { pied: { x: ANGLE_LILAS.x + 1234, y: SEUIL_RUE + 110 }, fuite: { x: ANGLE_LILAS.x + 1362, y: SEUIL_RUE - 190 } },
};
const FIN_LILAS = COINS.pizzeria.pied.x + 10;        // Marco ne va pas plus loin à droite dans la rue des Lilas
// Il ne rapetisse plus jusqu'à n'être qu'un point (« il disparaît en tout petit, ça fait bizarre ») : il s'arrête aux deux cinquièmes
// de sa taille, et un fondu plus long enchaîne avec l'autre rue, où il repart de la même taille.
const T_RUELLE = 1.1, T_FONDU = .6, LOIN = .42, ZOOM_RUELLE = 1.6;
let virage = null, marcoCache = false;
function dessineAngleLilas() {   // au bout droit de la rue des Lilas : la brasserie d'angle et sa rue de côté (19 déc., a/angle-lilas)
  const im = IMG['angle-lilas'];
  if (!im) {   // en attendant le chargement : l'ancienne ruelle retournée
    const cafe = IMG['rue-a1'], x0 = COIN_LILAS + 40, l = RUELLE.x1 - RUELLE.x0;
    if (!cafe) return;
    cx.save(); cx.translate(x0 + l, 0); cx.scale(-1, 1);
    cx.drawImage(cafe, RUELLE.x0, 0, l, TRANCHE.sol, 0, SEUIL_RUE - TRANCHE.sol, l, TRANCHE.sol);
    cx.restore();
    return;
  }
  // pied de façade aligné sur celui des Lilas : la tranche est posée pour que son trottoir rejoigne le pavage
  cx.drawImage(im, ANGLE_LILAS.x, SEUIL_RUE - 681, ANGLE_LILAS.l, ANGLE_LILAS.h);
  const ombre = cx.createLinearGradient(ANGLE_LILAS.x, 0, ANGLE_LILAS.x + 40, 0);   // l'arête de la façade de Giuseppe
  ombre.addColorStop(0, 'rgba(30,18,10,.30)'); ombre.addColorStop(1, 'rgba(30,18,10,0)');
  cx.fillStyle = ombre; cx.fillRect(ANGLE_LILAS.x, SEUIL_RUE - 681, 40, ANGLE_LILAS.h);
}
function auCoin(vers) {   // Marco prend la rue de côté ; vers = le restaurant de l'autre rue
  if (virage || (vers === 'trattoria' && !rueAPrete())) return false;
  const ici = COINS[RESTAURANT === 'trattoria' ? 'trattoria' : 'pizzeria'];
  virage = { vers, phase: 'va', t: 0, coin: ici, vue: null, depart: { x: heros.x, y: heros.y } };
  bullesEquipe = bullesEquipe.filter(b => b.qui !== heros);   // ce que Marco disait reste dans l'autre rue
  return true;
}
const tourneCoin = vers => auCoin(vers);   // ancien nom (tests)
function vueRuelle(coin, u) {   // u : 0 au coin, 1 au fond de la rue de côté ; la place de Marco (décalage dessiné) et sa taille
  const p = coin.pied, f = coin.fuite, horizon = f.y - 10;
  const fin = horizon + LOIN * (p.y - horizon);                  // on s'arrête quand il est tout petit
  const y = p.y + (fin - p.y) * u, x = p.x + (f.x - p.x) * (p.y - y) / (p.y - f.y);
  return { dx: x - p.x, dy: y - p.y, s: (y - horizon) / (p.y - horizon) };
}
function majPassage(dt) {
  const v = virage; v.t += dt;
  heros.bouge = true; heros.poste = null;
  if (v.phase === 'va') {   // il marche jusqu'au coin, sur le trottoir
    const p = v.coin.pied, d = Math.hypot(p.x - heros.x, p.y - heros.y), pas = R.vHeros * dt;
    if (d > pas) { heros.x += (p.x - heros.x) / d * pas; heros.y += (p.y - heros.y) / d * pas; heros.dir = dirDe(p.x - heros.x, p.y - heros.y); avancePas(heros, pas, 'marco'); return; }
    Object.assign(heros, { x: p.x, y: p.y }); Object.assign(v, { phase: 'monte', t: 0 });
  }
  if (v.phase === 'monte' || v.phase === 'descend') {
    const u = Math.min(1, v.t / T_RUELLE), w = v.phase === 'monte' ? u : 1 - u;
    v.vue = vueRuelle(v.coin, w);
    heros.dir = v.phase === 'monte' ? 4 : 0;                       // de dos en s'enfonçant, de face en revenant
    avancePas(heros, R.vHeros * dt * v.vue.s, 'marco');
    v.zoom = 1 + (ZOOM_RUELLE - 1) * (v.phase === 'monte' ? u * u : (1 - u) * (1 - u));
    if (u < 1) return;
    if (v.phase === 'descend') { virage = null; return; }
    // au fond de la rue de côté : on passe dans l'autre rue, Marco au fond de sa rue de côté à elle
    v.photo = photoEcran();
    if (v.vers === 'trattoria') { entreRestaurant('trattoria', DEVANTURES.trattoria + PORTE.x); bascule = 0; }
    else entreRestaurant('pizzeria', COIN_LILAS);
    const la = COINS[v.vers === 'trattoria' ? 'trattoria' : 'pizzeria'];
    Object.assign(heros, { x: la.pied.x, y: la.pied.y, dir: 0 });
    Object.assign(v, { phase: 'descend', t: 0, coin: la, vue: vueRuelle(la, 1), fondu: 1 });
  }
}
function photoEcran() { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); return c; }
function cadragePassage() {   // la caméra s'approche du fond de la rue de côté (appelé une fois zoom et cam calculés)
  const v = virage;
  if (!v?.zoom || v.zoom <= 1.001) return;
  const f = v.coin.fuite, sx = (f.x - cam.x) * zoom, sy = (f.y - cam.y) * zoom;   // où est le fond de la ruelle à l'écran
  const a = (v.zoom - 1) / (ZOOM_RUELLE - 1), tx = sx + (vw / 2 - sx) * a * .6, ty = sy + (vh * .45 - sy) * a * .6;
  zoom *= v.zoom; cam.x = f.x - tx / zoom; cam.y = f.y - ty / zoom;
}
function dessineVirage(temps) {   // le court fondu d'une ruelle à l'autre, au moment où Marco n'est plus qu'un point
  const v = virage;
  if (!v?.photo) return;
  v.fondu = Math.max(0, 1 - v.t / T_FONDU);
  if (v.fondu <= 0) { v.photo = null; return; }
  cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalAlpha = v.fondu; cx.drawImage(v.photo, 0, 0); cx.restore();
}
function marcoDansRuelle(dessine) {   // Marco dessiné à sa place dans la rue de côté : décalé et réduit autour de ses pieds
  const v = virage?.vue;
  if (!v) return dessine();
  cx.save(); cx.translate(heros.x + v.dx, heros.y + v.dy); cx.scale(v.s, v.s); cx.translate(-heros.x, -heros.y);
  dessine();
  cx.restore();
}
