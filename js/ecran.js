'use strict';
// Toile, caméra, entrées (doigt, clavier)
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

/* ---------------- toile, caméra, entrées ---------------- */
const cv = document.getElementById('jeu'), cx = cv.getContext('2d');
const actionQuartier = document.getElementById('quartier-action');
const zoomQuartier = document.getElementById('quartier-zoom');
let rueActive = false, chargementRue, quartier, planLarge = false, planSalle = false, facteurVue = 1;   // par défaut la caméra suit Marco ; le bouton « Vue d’ensemble » montre toute la salle ou la rue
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
  Object.assign(doigt, { t0: performance.now(), id: e.pointerId, ox: e.clientX, oy: e.clientY, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY });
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
  // un toucher bref, sans glisser : la fiche de l'employé touché (js/fiche.js)
  if (!pose && e.type === 'pointerup' && Math.hypot(e.clientX - doigt.ox, e.clientY - doigt.oy) < 8 && performance.now() - doigt.t0 < 350) toucheMonde(e.clientX, e.clientY);
  doigt.id = null;
};
cv.addEventListener('pointerup', lache); cv.addEventListener('pointercancel', lache);
addEventListener('keydown', e => { touches[e.key.toLowerCase()] = 1; initSon(); });
addEventListener('keyup', e => { touches[e.key.toLowerCase()] = 0; });
addEventListener('blur', () => { for (const k in touches) touches[k] = 0; doigt.id = null; });   // l'onglet perd la main : Marco ne file plus tout seul
addEventListener('keydown', e => { if (e.key.toLowerCase() === 'p' && !e.repeat && typeof basculePause === 'function') basculePause(); });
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
  if (x || y) allerA = null;   // le joystick reprend la main sur un meuble touché (js/toucher.js)
  else if (allerA) guideMarco();
}
