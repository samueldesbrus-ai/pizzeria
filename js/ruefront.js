'use strict';
// La rue de face (prototype, adresse d'essai ?rue-face) : la rue A peinte de face, La Fornace = la trattoria de Marco.
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.
// Passage rue ↔ salle : coupe franche à la porte ; le battant de la salle s'anime comme avant (porteOuverte).

const RUE_FACE = P.has('rue-face');
const TRANCHE = { l: 1672, h: 941 };
const RUE_A = ['Café des Acacias', 'Épicerie italienne', 'Garage vélos', 'La Fornace', 'Bistrot du marché', 'Épicerie'];
const LONGUEUR_RUE_A = RUE_A.length * TRANCHE.l;
const BANDE_FACE = { y0: 828, y1: 922 };              // là où l'on marche : trottoir et bord de la chaussée
const PORTE_FORNACE = { x: 3 * TRANCHE.l + 705, demi: 60 };
let enFace = false;
const face = { x: PORTE_FORNACE.x, y: BANDE_FACE.y0 + 8, dir: 0, pas: 0, bouge: false };
const passantsFace = [
  ['marin', 900, 905, 70], ['concierge', 2600, 840, -48], ['yeye', 4300, 880, 62], ['bouquiniste', 6900, 850, -55],
  ['moustachu', 8300, 912, 44], ['rousse', 1700, 870, 58], ['photographe', 5200, 900, -66], ['maman', 9300, 845, -50],
].map(([nom, x, y, v]) => ({ nom, x, y, v, pas: 0, pause: 0 }));

if (RUE_FACE) RUE_A.forEach((_, i) => charge('rue-a' + (i + 1)));
const rueFacePrete = () => RUE_FACE && RUE_A.every((_, i) => IMG['rue-a' + (i + 1)]);

function sortEnFace() {   // Marco passe le seuil de la trattoria : on bascule sur la rue
  enFace = true;
  Object.assign(face, { x: PORTE_FORNACE.x, y: BANDE_FACE.y0 + 8, dir: 0, pas: 0, bouge: false });
  Object.assign(heros, { x: PORTE.x, y: SEUIL_RUE + 150, poste: null, travail: null, tTravail: 0 });   // il n'est plus dans la salle
  porteOuverte = 0;
  sauve();
}
function entreParFace() {
  enFace = false;
  if (RESTAURANT !== 'trattoria') entreRestaurant('trattoria', DEVANTURES.trattoria + PORTE.x);
  Object.assign(heros, { x: PORTE.x, y: SEUIL_RUE - 24, dir: 4 });
  porteOuverte = 1; maintienPorte = .35;
  son('clochette', .25);
}
function bougeFace(dx, dy) {
  face.bouge = !!(dx || dy);
  if (!face.bouge) return;
  face.pas += Math.hypot(dx, dy) / R.vHeros;
  face.dir = dirDe(dx, dy);
  const devantPorte = Math.abs(face.x - PORTE_FORNACE.x) < PORTE_FORNACE.demi;
  if (dy < 0 && devantPorte && face.y + dy < BANDE_FACE.y0) { entreParFace(); return; }
  face.x = borne(face.x + dx, 60, LONGUEUR_RUE_A - 60);
  face.y = borne(face.y + dy, BANDE_FACE.y0, BANDE_FACE.y1);
}
function majFace(dt) {
  for (const p of passantsFace) {
    if (p.pause > 0) { p.pause -= dt; continue; }
    p.x += p.v * dt; p.pas += Math.abs(p.v) * dt / 90;
    if (p.x < 80 || p.x > LONGUEUR_RUE_A - 80) { p.v = -p.v; p.pause = 1 + Math.random() * 3; }
  }
}
function dessineFace(temps) {
  const zf = vh / TRANCHE.h, lw = vw / zf;
  const camX = borne(face.x - lw / 2, 0, LONGUEUR_RUE_A - lw);
  cam.x = camX; cam.y = 0; zoom = zf;
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#2b1a10'; cx.fillRect(0, 0, cv.width, cv.height);
  const k = zf * dpr;
  cx.setTransform(k, 0, 0, k, -camX * k, 0);
  RUE_A.forEach((_, i) => {
    const x = i * TRANCHE.l;
    if (x + TRANCHE.l < camX || x > camX + lw) return;
    cx.drawImage(IMG['rue-a' + (i + 1)], x, 0, TRANCHE.l + 1, TRANCHE.h);   // +1 : pas de fil entre deux tranches
  });
  const devantPorte = Math.abs(face.x - PORTE_FORNACE.x) < PORTE_FORNACE.demi * 1.6;
  if (devantPorte) {   // la flèche au-dessus de la porte : on monte pour entrer
    const bx = PORTE_FORNACE.x, by = 600 - Math.sin(temps / 200) * 8;
    cx.fillStyle = '#f2b632'; cx.strokeStyle = '#4a2a18'; cx.lineWidth = 4;
    cx.beginPath(); cx.moveTo(bx, by - 34); cx.lineTo(bx - 24, by); cx.lineTo(bx - 10, by); cx.lineTo(bx - 10, by + 28); cx.lineTo(bx + 10, by + 28); cx.lineTo(bx + 10, by); cx.lineTo(bx + 24, by); cx.closePath(); cx.fill(); cx.stroke();
  }
  const figures = passantsFace.filter(p => p.x > camX - 100 && p.x < camX + lw + 100).map(p => ({ y: p.y, f() {
    ombre(p.x, p.y, 21); perso(p.nom, p.x, p.y, p.pause > 0 ? 0 : p.v > 0 ? 2 : 6, p.pause > 0 ? 0 : PAS[Math.floor(p.pas * 8) % 4]);
  } }));
  figures.push({ y: face.y, f() { ombre(face.x, face.y, 30); perso('marco', face.x, face.y, face.dir, face.bouge ? PAS[Math.floor(face.pas * 8) % 4] : 0); } });
  figures.sort((a, b) => a.y - b.y).forEach(o => o.f());

  // la mini-carte de la rue, en haut
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const mw = Math.min(vw - 24, 520), mh = mw / LONGUEUR_RUE_A * TRANCHE.h, mx = (vw - mw) / 2, my = 58;
  cx.fillStyle = 'rgba(43,26,16,.85)'; cx.fillRect(mx - 4, my - 4, mw + 8, mh + 8);
  RUE_A.forEach((_, i) => cx.drawImage(IMG['rue-a' + (i + 1)], mx + i * mw / RUE_A.length, my, mw / RUE_A.length + .5, mh));
  cx.strokeStyle = '#fae1a3'; cx.lineWidth = 2;
  cx.strokeRect(mx + camX / LONGUEUR_RUE_A * mw, my, lw / LONGUEUR_RUE_A * mw, mh);
  cx.fillStyle = '#b8362a'; cx.beginPath(); cx.arc(mx + face.x / LONGUEUR_RUE_A * mw, my + mh - 3, 4, 0, Math.PI * 2); cx.fill();
  if (doigt.id !== null) {
    cx.fillStyle = 'rgba(251,241,222,.25)'; cx.strokeStyle = 'rgba(74,42,24,.5)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(doigt.ox, doigt.oy, 55, 0, Math.PI * 2); cx.fill(); cx.stroke();
    cx.fillStyle = 'rgba(251,241,222,.85)'; cx.beginPath(); cx.arc(doigt.ox + IN.x * 55, doigt.oy + IN.y * 55, 24, 0, Math.PI * 2); cx.fill(); cx.stroke();
  }
}
