'use strict';
// Géométrie, obstacles et chemins (A*)
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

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
    !COMPTOIRS_LILAS.some(o => o.x0 < e.x1 && o.x1 > e.x0 && o.y0 < e.y1 && o.y1 > e.y0);
}
function regleStation(k, { x, y }) {
  Object.assign(ATELIER[k], { x, y });
  POSTES[k] = (k === 'annexe' ? [0] : [-28, 38]).map(dx => ({ x: x + dx, y: y + 15, dir: 4 }));
  ZONES[k].r = [{ x0: x - 93, x1: x + 96, y0: y + 5, y1: y + 50 }];
  if (RESTAURANT === 'trattoria' && k === 'plan') { Object.assign(REMISE_COMMIS, { x: x - 60, y: y + 18 }); Object.assign(RETRAIT_CUISINE, { x: x + 60, y: y + 18 }); }
  if (RESTAURANT === 'trattoria') {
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
  // Cuisine agrandie (retour de Samuel, 13 déc.) : le mur s'ouvre, mais la planche du passe-plat reste un meuble qu'on contourne.
  if (RESTAURANT !== 'trattoria' && a_('cuisine2')) { const { x, y, largeur, profondeur } = COMPTOIR_PASSE; o.push({ x0: x - largeur / 2, x1: x + largeur / 2, y0: y - profondeur + 10, y1: y + 14 }); }
  if (RESTAURANT === 'trattoria') {
    o.push(...COMPTOIRS_LILAS);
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
function vue(a, b, evite) {   // evite : {x, y, r} un disque à ne pas traverser (employé coincé, js/equipe.js)
  if (evite) {   // le segment passe-t-il dans le disque ? (extrémités exclues : on peut en sortir / y arriver)
    const dx = b.x - a.x, dy = b.y - a.y, l2 = dx * dx + dy * dy;
    if (l2 > 1) {
      const t = Math.max(.08, Math.min(.92, ((evite.x - a.x) * dx + (evite.y - a.y) * dy) / l2));
      if (Math.hypot(a.x + dx * t - evite.x, a.y + dy * t - evite.y) < evite.r) return false;
    }
  }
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
function trajet(a, b, strict = false, evite = null) {
  if (vue(a, b, evite)) return [{ x: b.x, y: b.y }];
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
      if (evite && n !== ei && n !== si && Math.hypot(ni * G + G / 2 - evite.x, nj * G + G / 2 - evite.y) < evite.r) continue;
      if (di && dj && (!GRILLE[cj * GW + ni] || !GRILLE[nj * GW + ci])) continue;
      const ng = g[c] + (di && dj ? 1.414 : 1); if (ng < g[n]) { g[n] = ng; from[n] = c; tas.push([ng + h(n), n]); }
    }
  }
  if (from[ei] < 0 && si !== ei) return strict ? null : [{ x: b.x, y: b.y }];
  const pts = []; for (let k = ei; k !== si && k >= 0; k = from[k]) pts.push({ x: (k % GW) * G + G / 2, y: (k / GW | 0) * G + G / 2 });
  pts.reverse();
  const lis = []; let cur = { x: a.x, y: a.y }, k = 0;   // lissage : on saute les points visibles en ligne droite
  while (k < pts.length) { let j = pts.length - 1; while (j > k && !vue(cur, pts[j], evite)) j--; lis.push(pts[j]); cur = pts[j]; k = j + 1; }
  lis.push({ x: b.x, y: b.y });
  return lis;
}
