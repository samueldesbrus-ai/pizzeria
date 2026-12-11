'use strict';
// Images et sons
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

/* ---------------- images ---------------- */
const IMG = {}; let META, ASSIS, PARISIENS = {}, ATLAS_CABARET = null;
const IMAGES_A_NETTOYER = new Set([
  'assis', 'clients-paris', 'cabaret', 'n1-table', 'bb-table-ronde', 't-table4', 't-terrasse',
  'bb-table-ronde-plateau', 't-table4-plateau', 't-table4-dossier', 't-terrasse-plateau',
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
const passantsDetoures = new Set(['facteur', 'livreur', 'mamie', 'touriste', 'agent',   // fonds déjà transparents : pas de nettoyage du blanc
  'raymond', 'carmela', 'lulu', 'germaine', 'said', 'simone', 'gaston', 'szwarc', 'aubry', 'firmin', 'paolo', 'odette',   // lot 5
  'yvette', 'mireille', 'conchita', 'ginette', 'nanard', 'vito', 'henri', 'gennaro', 'mado', 'aldo']);   // lot 6 (js/candidats.js)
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
