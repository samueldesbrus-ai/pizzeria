'use strict';
// Chez Giuseppe : l'épicerie italienne de la rue des Lilas, où l'on entre pour faire les courses.
// Une pièce à part, vue de dessus comme les salles : Marco passe la porte vitrée (en bas), Giuseppe l'attend derrière son comptoir.
// Ses coordonnées sont décalées très bas (GIUSEPPE.y0), loin des salles : rien du restaurant ne réagit à Marco tant qu'il est dans la boutique.
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

const GIUSEPPE = {
  y0: 3000, k: 1080 / 1024,                       // la peinture (1024 × 1536 px) mise à la largeur d'une salle
  sol: { x0: 176, x1: 916, y0: 530, y1: 1168 },   // le carrelage (monde, sans le décalage)
  porte: { x0: 482, x1: 572, y1: 1496 },          // l'ouverture de la porte, jusqu'au trottoir
  comptoir: [322, 472],                           // le comptoir (y dans la peinture) : il repasse devant Giuseppe
  devanture: [1118, 1432], ouverture: [452, 548, 1215],   // la devanture (y dans la peinture), et l'ouverture de la porte qui reste dégagée
  epicier: { x: 601, y: 401 },                    // Giuseppe, les jambes derrière le comptoir
};
let chezGiuseppe = null;     // { retour: { x, y }, t } quand Marco est dans la boutique
let fondu = 0;               // le court fondu au noir en passant la porte

const giuseppeOuvert = () => !nuitDehors() && !(typeof soir !== 'undefined' && soir);
function entreChezGiuseppe() {
  if (chezGiuseppe || !IMG['epicerie-giuseppe']) return false;
  chezGiuseppe = { retour: { x: heros.x, y: heros.y }, t: 0, parole: null };
  const { porte, y0 } = GIUSEPPE;
  Object.assign(heros, { x: (porte.x0 + porte.x1) / 2, y: y0 + porte.y1 - 30, dir: 4, poste: null, travail: null });
  fondu = 1; son('clochette', .3);
  const voisin = COMMERCES.find(c => c.boutique);
  const mot = (typeof bonjourVoisin === 'function' && bonjourVoisin(voisin)) || ['', 'Marco ! Entre, entre. Tout est arrivé de Naples ce matin.'];
  chezGiuseppe.parole = { texte: mot[1], t: 0 };
  return true;
}
function sortDeChezGiuseppe() {
  if (!chezGiuseppe) return;
  Object.assign(heros, chezGiuseppe.retour, { dir: 0 });
  chezGiuseppe = null; fondu = 1; son('clochette', .2);
}
const auComptoir = () => !!chezGiuseppe && heros.y - GIUSEPPE.y0 < GIUSEPPE.sol.y0 + 120 && heros.x > 260 && heros.x < 930;

function bougeChezGiuseppe(dx, dy) {
  const { sol, porte, y0 } = GIUSEPPE, dedans = (x, y) => {
    const ly = y - y0;
    if (x >= sol.x0 && x <= sol.x1 && ly >= sol.y0 && ly <= sol.y1) return true;
    return x >= porte.x0 && x <= porte.x1 && ly > sol.y1 - 4 && ly <= porte.y1;   // le passage de la porte
  };
  if (dedans(heros.x + dx, heros.y)) heros.x += dx;
  if (dedans(heros.x, heros.y + dy)) heros.y += dy;
  else if (dy > 0 && heros.y - y0 > porte.y1 - 40) sortDeChezGiuseppe();   // on redescend par la porte : on ressort dans la rue
}

function majChezGiuseppe(dt) {
  if (fondu > 0) fondu = Math.max(0, fondu - dt / .45);
  if (!chezGiuseppe) return;
  if (!giuseppeOuvert()) { sortDeChezGiuseppe(); annonce('Giuseppe baisse son rideau : à demain, Marco !'); return; }
  chezGiuseppe.t += dt;
  const p = chezGiuseppe.parole, visible = cam.y < GIUSEPPE.y0 + GIUSEPPE.epicier.y - 150;   // il parle quand on le voit
  if (p && visible && (p.t += dt) > 4.5) chezGiuseppe.parole = null;
}

function dessineChezGiuseppe(temps) {
  const im = IMG['epicerie-giuseppe'], { k, y0, comptoir, devanture, ouverture, epicier } = GIUSEPPE;
  const L = im.width * k, Ht = im.height * k;
  zoom = zoomNormal * facteurVue;
  const z = zoom * dpr, lw = vw / zoom, lh = vh / zoom;
  cam.x = lw >= L ? (L - lw) / 2 : borne(heros.x - lw / 2, 0, L - lw);
  cam.y = y0 + (lh >= Ht ? (Ht - lh) / 2 : borne(heros.y - y0 - lh * .55, 0, Ht - lh));
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#2b1a10'; cx.fillRect(0, 0, cv.width, cv.height);
  cx.setTransform(z, 0, 0, z, -cam.x * z, -cam.y * z);
  cx.drawImage(im, 0, y0, L, Ht);
  // Giuseppe derrière son comptoir, puis le comptoir repeint par-dessus ses jambes
  ombre(epicier.x, y0 + epicier.y, 20);
  perso('moustachu', epicier.x, y0 + epicier.y, 0, 0);
  cx.drawImage(im, 0, comptoir[0], im.width, comptoir[1] - comptoir[0], 0, y0 + comptoir[0] * k, L, (comptoir[1] - comptoir[0]) * k);
  if (auComptoir()) texte('Giuseppe · l’épicerie', epicier.x, y0 + epicier.y - 172, 19, '#4a2a18');
  dessineActeur(heros, temps);
  // la devanture repasse devant Marco quand il franchit la porte (seule l'ouverture reste dégagée)
  cx.save(); cx.beginPath();
  cx.rect(0, y0 + devanture[0] * k, L, (devanture[1] - devanture[0]) * k);
  cx.rect(ouverture[0] * k, y0 + devanture[0] * k, (ouverture[1] - ouverture[0]) * k, (devanture[1] - devanture[0]) * k);   // on passe la porte sans disparaître sous le store
  cx.clip('evenodd');
  cx.drawImage(im, 0, y0, L, Ht);
  cx.restore();
}
function paroleChezGiuseppe() {   // la bulle de Giuseppe (dans la surcouche, à l'échelle de l'écran)
  const p = chezGiuseppe?.parole;
  return p && cam.y < GIUSEPPE.y0 + GIUSEPPE.epicier.y - 150 ? { phrase: p.texte, x: GIUSEPPE.epicier.x, y: GIUSEPPE.y0 + GIUSEPPE.epicier.y - 160 } : null;
}
function dessineFondu() {
  if (fondu <= 0) return;
  cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.fillStyle = `rgba(20,12,6,${fondu})`; cx.fillRect(0, 0, cv.width, cv.height);
  cx.restore();
}
