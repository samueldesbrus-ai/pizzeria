'use strict';
// Dessin de la scène
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

/* ---------------- dessin ---------------- */
function obj(n, x, y, l, alpha = 1) { const i = IMG[n]; if (!i) { rechargeSiManque(n); return; } if (!l) l = META.objets[n].l; const h = l * i.height / i.width; cx.globalAlpha = alpha; cx.drawImage(i, x - l / 2, y - h, l, h); cx.globalAlpha = 1; }
function dessineClientAssis(c, ms) {
  const { siege, x, y } = c.place;
  const parisien = PARISIENS[c.nom];
  if (parisien) {
    dessineParisien(parisien.assis[siege.vue], x, y, siege.miroir, 0, parisien.img && IMG[parisien.img]);
    return;
  }
  const vues = ASSIS[c.nom];
  if (!vues || !vues[siege.vue]) return assisDepuisMarche(c, ms);   // assis dos seulement : ne pas montrer un dos de profil (19 déc.)
  if (!IMG.assis) return;
  const images = vues[siege.vue];
  const mange = c.etat === 'mange';
  const [sx, sy, w, h, ax, ay] = images[mange && Math.floor(ms / 740 + x * .02) % 3 !== 0 ? 1 : 0];
  cx.save();
  if (siege.chaise) {   // vu de dos face à la table : ses jambes partent sous la nappe, rien ne dépasse de la chaise sous la ligne des épaules
    const [haut, bas, coupe, fond] = siege.chaise;   // au-dessus des épaules, tout ; plus bas, seulement entre les montants du dossier, et rien sous la paille
    cx.beginPath(); cx.moveTo(x - 400, y - 400); cx.lineTo(x + 400, y - 400); cx.lineTo(x + 400, y + coupe);
    cx.lineTo(x + haut, y + coupe); cx.lineTo(x + bas, y + fond); cx.lineTo(x - bas, y + fond); cx.lineTo(x - haut, y + coupe); cx.lineTo(x - 400, y + coupe);
    cx.closePath(); cx.clip();
  }
  cx.translate(x, y);
  if (siege.miroir) cx.scale(-1, 1);
  cx.drawImage(IMG.assis, sx, sy, w, h, -ax, -ay, w, h);
  cx.restore();
}
// Client sans pose assise dessinée (lot 4) : le haut de sa pose debout vue de dos, de face ou de profil selon le siège,
// coupé aux hanches avec la taille fondue sur l'assise. Pour une vraie pose assise, ajouter le client à a/assis.json.
const ASSIS_MARCHE = {};
function assiseMarche(nom, vue) {
  const k = nom + '/' + vue; if (k in ASSIS_MARCHE) return ASSIS_MARCHE[k];
  const m = META.persos[nom], i = IMG[nom]; if (!m || !i || !i.width) return null;
  const ligne = vue === 'dos' ? 4 : vue === 'face' ? 0 : 2;
  const c = document.createElement('canvas'); c.width = m.w; c.height = m.h; const g = c.getContext('2d');
  g.drawImage(i, 0, ligne * m.h, m.w, m.h, 0, 0, m.w, m.h);
  const a = g.getImageData(0, 0, m.w, m.h).data; let haut = 0;
  for (let y = 0; y < m.h && !haut; y++) for (let x = 0; x < m.w; x++) if (a[(y * m.w + x) * 4 + 3] > 60) { haut = y; break; }
  const hanches = Math.round(haut + (m.ay - haut) * .76);   // corps de chibi : la tête fait près de la moitié de la hauteur, les hanches sont aux trois quarts
  // Vu de dos, les cuisses partent vers la table : on garde le bas du corps écrasé (raccourci) au lieu de couper net à la taille,
  // pour que le client repose sur son tabouret au lieu d'y flotter coupé.
  const cuisses = vue === 'dos' ? Math.round((m.ay - hanches) * .3) : 0, fond = vue === 'dos' ? 6 : 16;
  const r = document.createElement('canvas'); r.width = m.w; r.height = hanches + cuisses; const rg = r.getContext('2d');
  rg.drawImage(c, 0, 0, m.w, hanches, 0, 0, m.w, hanches);
  if (cuisses) rg.drawImage(c, 0, hanches, m.w, m.ay - hanches, 0, hanches, m.w, cuisses);
  rg.globalCompositeOperation = 'destination-out';
  const fondu = rg.createLinearGradient(0, r.height - fond, 0, r.height); fondu.addColorStop(0, 'rgba(0,0,0,0)'); fondu.addColorStop(1, '#000');
  rg.fillStyle = fondu; rg.fillRect(0, r.height - fond, m.w, fond);
  return (ASSIS_MARCHE[k] = { img: r, ax: m.ax, d: m.d, cuisses: cuisses / m.d });
}
function assisDepuisMarche(c, ms) {
  const { siege, x, y } = c.place, a = assiseMarche(c.nom, siege.vue); if (!a) return;
  const hoche = c.etat === 'mange' ? Math.max(0, Math.sin(ms / 200 + x)) * 3 : 0;
  cx.save(); cx.translate(x, y + 4 + a.cuisses * .6 + hoche);
  if (siege.miroir) cx.scale(-1, 1);
  cx.drawImage(a.img, -a.ax / a.d, -a.img.height / a.d, a.img.width / a.d, a.img.height / a.d);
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
// Superposition par plans : calques détourés au pixel près (outils/calques_mobilier.py), posés exactement sur l'image de la table.
function calqueTable(t, modele, piece) {
  const n = modele.img + '-' + piece; if (!IMG[n]) return false;
  obj(n, t.x, t.y, modele.largeur); return true;
}
// Le dessus de table repasse sur les jambes d'un client assis de côté : ses genoux passent sous la nappe ou le plateau,
// son buste reste devant. On ne repeint que la moitié de table de son côté, sous la ligne de ses hanches.
function plateauSurGenoux(pl) {
  const t = pl.table, modele = modeleTable(t.m), droite = pl.siege.miroir;
  cx.save(); cx.beginPath();
  cx.rect(droite ? t.x : t.x - 400, pl.y - 18, 400, 400); cx.clip();
  calqueTable(t, modele, 'plateau');
  cx.restore();
}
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
  if (parisien && !(META.persos[nom] && IMG[nom])) {   // planche 8 directions livrée (19 déc.) : elle prime sur l'atlas, l'assis reste à l'atlas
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
// Le haut de l'écran libre pour une bulle : sous les compteurs, l'annonce du jour, le nom du lieu, la mission
// (mesuré à l'écran : sur iPhone l'encoche pousse tout vers le bas ; avant, la bulle de Giuseppe passait dessous).
const HAUTS_OCCUPES = ['#hud .ligne', '#lieu-service', '#objectif', '#bandeau.vu', '#quartier-nom.montre', '#mission-jeudi:not([hidden])'];
function hautLibre() {
  let bas = 62;
  for (const sel of HAUTS_OCCUPES) {
    const el = document.querySelector(sel);
    if (!el || getComputedStyle(el).visibility === 'hidden') continue;
    const r = el.getBoundingClientRect();
    if (r.height && r.top < vh / 3) bas = Math.max(bas, r.bottom + 6);
  }
  return bas;
}
function bulleDialogue(phrase, px, py) {
  const x = (px - cam.x) * zoom, y = (py - cam.y) * zoom;
  if (x < 0 || x > vw || y > vh) return;
  cx.save();
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  cx.font = 'bold 15px Georgia, serif';
  // une réplique trop longue pour l'écran passe sur deux lignes
  const max = Math.min(vw - 16, 300) - 25; let lignes = [phrase];
  if (cx.measureText(phrase).width > max) {
    const mots = phrase.split(' '); let a = '';
    for (const [i, m] of mots.entries()) { const essai = a ? a + ' ' + m : m; if (cx.measureText(essai).width > max && a) { lignes = [a, mots.slice(i).join(' ')]; break; } a = essai; }
  }
  const largeur = Math.max(...lignes.map(l => cx.measureText(l).width)) + 25, hauteur = 12 + 18 * lignes.length;
  const gauche = Math.max(8, Math.min(x - largeur / 2, vw - largeur - 8));
  const haut = Math.max(hautLibre(), y - 5 - hauteur), pointe = Math.max(gauche + 10, Math.min(x, gauche + largeur - 10));
  cx.fillStyle = '#fbf1de'; cx.strokeStyle = '#6b3e22'; cx.lineWidth = 2; cx.lineJoin = 'round';
  cx.beginPath(); cx.roundRect(gauche, haut, largeur, hauteur, 8); cx.fill(); cx.stroke();
  cx.beginPath(); cx.moveTo(pointe - 6, haut + hauteur - 1); cx.lineTo(pointe, haut + hauteur + 7); cx.lineTo(pointe + 6, haut + hauteur - 1); cx.fill(); cx.stroke();
  cx.fillStyle = '#4a2a18'; cx.textAlign = 'center';
  lignes.forEach((l, i) => cx.fillText(l, gauche + largeur / 2, haut + 20 + 18 * i));
  cx.restore();
  bulleDialogue.derniere = { phrase, haut, bas: haut + hauteur };   // pour les tests
}
const PAS = [1, 2, 3, 2];
// Les jambes avancent avec la distance parcourue, pas avec le temps : un cycle complet (4 images, deux pas) couvre deux foulées.
const foulee = nom => (META.persos[nom] || META.persos[String(nom).replace(/-travail$/, '')] || {}).foulee || 55;
function avancePas(a, distance, nom = a.nom) { a.pas = (a.pas || 0) + distance / (4 * foulee(nom)); }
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
  if (a.rentre) return;   // a.rentre : parti chez lui avant la fermeture (js/candidats.js)
  if (a === heros && virage?.vue && !dessineActeur.ruelle) {   // au coin de rue : Marco dans la rue de côté (js/ruefront.js)
    dessineActeur.ruelle = true;
    try { marcoDansRuelle(() => dessineActeur(a, temps)); } finally { dessineActeur.ruelle = false; }
    return;
  }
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
const NOM_AFF = { lino: 'Lino', enzo: 'Enzo', rosa: 'Rosa', giulia: 'Giulia', toni: 'Toni', albert: 'Albert', lucia: 'Lucia', paulette: 'Paulette', momo: 'Momo', josette: 'Josette',
  yvette: 'Yvette', mireille: 'Mireille', conchita: 'Conchita', ginette: 'Ginette', nanard: 'Nanard', vito: 'Vito', henri: 'Henri', gennaro: 'Gennaro', mado: 'Mado', aldo: 'Aldo' };   // js/candidats.js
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
  // Derrière les vitres de la façade, on voit le sol de la salle (pris plus haut dans le décor), sous un léger voile de verre.
  const { carreaux, haut, bas } = carreauxFacade(fond === IMG['fond-n1'] ? 'a' : 'b');
  g.save(); g.beginPath();
  for (const [gauche, droite] of carreaux) g.rect(gauche, haut, droite - gauche, bas - haut);
  g.clip();
  g.drawImage(fond, 0, 255, c.width, H_FOND);
  g.fillStyle = 'rgba(214,232,238,.14)'; g.fillRect(0, haut, c.width, bas - haut);
  g.restore();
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
    if (rueFaceActive()) return;   // l'enseigne est peinte sur le store de la façade unifiée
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
  texte('dès 2,50 F', x, y - 27, 14, '#fbf1de', '#2f3a33');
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
function dessineComptoirLilas(meuble, principale) {
  const { x, y, largeur } = meuble;
  const recouvreMarco = principale && Math.abs(heros.x - x) < largeur / 2 + 25 &&
    heros.y >= y - largeur * .52 && heros.y < y;
  obj('comptoir-lilas', x, y, largeur, recouvreMarco ? .3 : 1);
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

function apercuPose() {   // l'objet qu'on est en train de placer, et son empreinte (verte si la place est bonne)
  if (!pose?.it) return;
  const ok = poseValide(), it = pose.it, e = empreinte(pose);
  if (it.place !== 'rue') { cx.fillStyle = 'rgba(80,50,20,.15)'; cx.fillRect(VOIE_FILE.x0, VOIE_FILE.y0, VOIE_FILE.x1 - VOIE_FILE.x0, VOIE_FILE.y1 - VOIE_FILE.y0); }
  obj(it.img, pose.x, pose.y, pose.type === 'table' ? modeleTable(pose).largeur : pose.station ? (FOURS[pose.station] ? 180 : 160) : undefined, .75);
  cx.strokeStyle = ok ? '#3f9b35' : '#b8362a'; cx.lineWidth = 5; cx.setLineDash([12, 8]);
  cx.strokeRect(e.x0, e.y0, e.x1 - e.x0, e.y1 - e.y0); cx.setLineDash([]);
  poseEl.querySelector('.ok').disabled = !ok;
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
    if (RESTAURANT === 'trattoria') voileFornace();   // pas encore ouverte : la poussière (js/fornace.js)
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
    if (dist(heros, PLAN) < 285) texte('Pâtons', PLAN.x, PLAN.y + 62, 19);
  }
  const L = [];
  for (const ch of S.chantiers) {
    const f = () => {
      const pres = Math.hypot(heros.x - ch.x, (heros.y - ch.y) * 1.4) < 80;
      obj('case', ch.x, ch.y + 40, 170, pres ? 1 : .85);
      texte(itemMeuble(ch)?.nom || ch.type, ch.x, ch.y - 22, 24); texte(francs(Math.ceil((ch.cout - ch.paye) * 2) / 2), ch.x, ch.y + 8, 28, ch.paye > 0 ? '#3f6b35' : '#b8362a');
      if (!pres || heros.bouge) texte(pres ? 'Arrête-toi pour payer' : 'Arrête-toi dessus', ch.x, ch.y + 34, 17, '#4a2a18');
    };
    if (ch.y >= SEUIL_RUE) L.push({ y: SEUIL_RUE, f });   // sur le trottoir : avec la rue (sous les passants, la case est au sol)
    else f();
  }
  const cleFond = fond === IMG['trattoria-olive'] ? 'olive' : fond === fondOuvert ? 'ouvert' : fond === IMG['fond-n1b'] ? 'b' : 'a';
  const murs = fond === IMG['trattoria-olive']
    ? [{ ...MURS_AVANT[1], x1: largeurSalle(), trou: { x0: 397, x1: 569, y0: 1651, y1: 1842 } }] : MURS_AVANT;
  if (fond) for (const m of murs) if (m.nom !== 'cuisine' || RESTAURANT !== 'trattoria') L.push({ y: m.sol, f: () => {
    if (fond !== IMG['trattoria-olive'] && m.nom === 'facade' && porteOuverte > 0 && cam.y + lh > BATTANT.y) dessineBattant(fond);
    // rue de face : seule la maçonnerie de La Fornace repasse devant ceux qui marchent derrière (vitres transparentes, embrasure de porte dégagée)
    if (m.nom === 'facade' && rueFaceActive()) { if (RDC.avant) cx.drawImage(RDC.avant, 0, HAUT_RDC); }
    else if (m.nom !== 'cuisine' || !a_('cuisine2')) cx.drawImage(murAvant(m, fond, cleFond), m.x0, m.y0);
    if (m.nom === 'facade') {
      dessineEnseigne();
      if (RESTAURANT === 'pizzeria' && S.bouibouiVendu) dessineVendu();   // js/personnel.js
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
        if (IMG.nino) { ombre(reserve.x - 96, reserve.y + 2, 20); perso('nino', reserve.x - 96, reserve.y + 2, 0, 0); }   // Nino debout à la table du fond (19 déc. ; le pardessus garde sa pose assise dédiée)
        else obj('quai-nino', reserve.x - 100, reserve.y - 36, 61);
        if (!enService(reserve.m)) obj('quai-pardessus-assis', reserve.x + 71, reserve.y - 10, 78);
      }
      texte('Réservé', reserve.x, reserve.y - 123, 21);
    } });
  }
  const visiteur = visiteurFil();   // le monsieur en pardessus, le matin du jour 3 (js/fil.js)
  if (visiteur) L.push({ y: visiteur.table.y + 4, f: () => obj('quai-pardessus-assis', visiteur.x, visiteur.y, 78) });
  if (RESTAURANT === 'trattoria' && S.epicerie?.ouverte) dessineEpicerie(L, jointure);
  if (RESTAURANT === 'trattoria' && principale) figuresFornace(L, temps);   // Madame Lefèvre, Pujol (js/fornace.js)
  if (RESTAURANT === 'trattoria') {
    L.push({ y: PASSE_LILAS.y, f: () => {
      dessineComptoirLilas(PASSE_LILAS, principale);
      peintPizzasSurPasse();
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
      else { const u = Math.min(1, (q.t - f) / R.brule) /* brûlée : la jauge reste vide au lieu de déborder à gauche */, cl = u > .5 && Math.floor(temps / 150) % 2; cx.fillStyle = cl ? '#fff' : u > .5 ? '#b8362a' : '#3f9b35'; cx.fillRect(bx, by, w * (1 - u), 9); }
      pizzaIcone(cx, bx - 14, by + 4, 10, q.r);
    });
    const pret = four.dedans.find(q => q.t >= RECETTES[q.r].four); if (pret) bulle(four.x, four.y - 224, undefined, pret.r);
  } });
  }
  if (a_('cuisine2') && pose?.station !== 'annexe') L.push({ y: ANNEXE.y, f: () => {
    if (RESTAURANT === 'trattoria' || IMG['n3-plan'] || !IMG['n1-plan']) obj(RESTAURANT === 'trattoria' ? 'plan-lilas' : 'n3-plan', ANNEXE.x, ANNEXE.y, 160);
    else { rechargeSiManque('n3-plan'); obj('n1-plan', ANNEXE.x, ANNEXE.y); }
    const stock = RESTAURANT === 'trattoria' ? [] : ANNEXE.stock || [], espacement = stock.length > 3 ? 23 : 34;
    stock.forEach((r, i) => { cx.save(); cx.translate(ANNEXE.x - 42 + i * espacement, ANNEXE.y - 122); cx.scale(1, .62); pizzaIcone(cx, 0, 0, 15, r, 1); cx.restore(); });
  } });
  if (pose?.station !== 'plan') L.push({ y: PLAN.y, f: () => {
    const planNeuf = a_('cuisine2') && (IMG['n3-plan'] || !IMG['n1-plan']);   // le plan neuf pas encore arrivé : l'ancien en attendant
    if (a_('cuisine2') && !planNeuf) rechargeSiManque('n3-plan');
    obj(RESTAURANT === 'trattoria' ? 'plan-lilas' : planNeuf ? 'n3-plan' : PLAN.prog > 0 ? 'n1-plan-pate' : 'n1-plan', PLAN.x, PLAN.y, RESTAURANT === 'trattoria' ? 152 : planNeuf ? 160 : undefined);
    if (RESTAURANT === 'trattoria') {   // les pâtons du commis attendent sur la planche
      PLAN.stock.forEach((_, i) => dessinePaton(PLAN.x + (i % 3 - 1) * 30, PLAN.y - 122 - Math.floor(i / 3) * 12, 15));
      return;
    }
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
    if (typeof fleursFraiches === 'function' && fleursFraiches() && IMG.bouquet) {   // les fleurs de Madame Rose, au milieu du plateau (derrière les assiettes sur une petite table)
      const pl = modele.places, bx = pl.reduce((a, p) => a + p.plat[0], 0) / pl.length, by = pl.reduce((a, p) => a + p.plat[1], 0) / pl.length + (pl.length <= 2 ? 6 : 0);
      L.push({ y: t.y - 59.5, f: () => obj('bouquet', t.x + bx, t.y + by, 30) });
    }
    if (t.modele === 'lilas2') for (const { x, y, siege } of t.places) L.push({ y: y + 42, f: () => {
      cx.save();
      cx.translate(x, y); cx.scale(siege.miroir ? -1 : 1, 1);
      obj('chaise-lilas-dos', 0, 23, 54);
      cx.restore();
    } });
    if (t.modele === 'trattoria' && t.places[0].client && ['attend', 'mange'].includes(t.places[0].client.etat)) {
      L.push({ y: t.y - 59.4, f: () => calqueTable(t, modele, 'plateau') || redessineMeuble(t, modele, NAPPE_TRATTORIA) });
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
    if (t.modele === 'trattoria') L.push({ y: t.y + 1, f: () => calqueTable(t, modele, 'dossier') || redessineMeuble(t, modele, DOSSIER_TRATTORIA) });
  }
  if (principale && pietroPresent()) L.push({ y: PIETRO.y, f: () => {   // le garçon de l'épicier attend Marco près de la porte
    ombre(PIETRO.x, PIETRO.y, 22); perso('livreur', PIETRO.x, PIETRO.y, 0, 0);
    if (dist(heros, PIETRO) < 260) texte('Pietro · l’épicerie', PIETRO.x, PIETRO.y - 168, 18, '#4a2a18');
  } });
  for (const c of clients) {
    const assis = c.etat === 'attend' || c.etat === 'mange';
    if (assis) {
      const pl = c.place;
      const yAssis = pl.siege.arriere ? pl.table.y - 59.8 : Math.min(pl.table.y, pl.y + 32);
      L.push({ y: yAssis, f: () => dessineClientAssis(c, temps) });
      if (pl.siege.vue === 'profil' && IMG[modeleTable(pl.table.m).img + '-plateau']) L.push({ y: yAssis + .01, f: () => plateauSurGenoux(pl) });
      if (c.etat === 'attend') L.push({ y: pl.table.y + 3, f: () => {
        if (c.critique && Math.sin(temps / 700) > .7) texte('✎', pl.x + 32, pl.y - 27, 24, '#4a2a18');
        bulle(pl.x, pl.y - 116, 1 - c.attente / R.patienceTable, c.commande);
      } });
    }
    else if (!jointure || c.y < SEUIL_RUE) L.push({ y: c.y, f: () => dessineClientDebout(c) });
  }
  if (chat && (!jointure || chat.y < SEUIL_RUE)) L.push({ y: chat.y, f: () => dessineChat(chat, temps) });
  if (musicien && (!jointure || musicien.y < SEUIL_RUE)) L.push({ y: musicien.y, f: () => dessineMusicien(musicien) });
  if (principale && (!jointure || heros.y < SEUIL_RUE)) L.push({ y: heros.y, f: () => dessineActeur(heros, temps) });
  for (const a of equipe) if (!a.rentre) L.push({ y: a.y, f: () => {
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
  if (principale && pose?.it?.place === 'rue') L.push({ y: Math.max(pose.y, SEUIL_RUE + .5), f: apercuPose });
  L.sort((a, b) => a.y - b.y);
  // le trottoir (terrasse, ardoises, passants) : dans la rue des Lilas, il est trié avec ceux du quartier ; sinon, il passe dans le calque de nuit
  const iRue = L.findIndex(o => o.y >= SEUIL_RUE), trottoir = iRue < 0 ? [] : L.splice(iRue);
  for (const o of L) o.f();
  if (principale && jointure) calqueSalle.trottoir = trottoir;
  else if (principale && !rueFaceActive()) {
    if (RESTAURANT === 'pizzeria' || !RUE_FACE) figuresDecor(trottoir);
    trottoir.sort((a, b) => a.y - b.y);
    figuresDeNuit(() => { for (const o of trottoir) o.f(); });
  }
  else for (const o of trottoir) o.f();
  if (!principale) return;
  if (pose?.it?.place === 'mur') {
    pose.crochets.forEach((k, i) => {
      const c = CROCHETS[k];
      const selection = i === pose.index;
      texte(String(i + 1), c.x, c.y + 18, selection ? 26 : 20, selection ? '#f2b632' : '#fbf1de', '#4a2a18');
    });
    dessineDeco(pose.it.id, pose.crochets[pose.index], .92);
    poseEl.querySelector('.ok').disabled = !poseValide();
  } else if (pose?.it && pose.it.place !== 'rue') apercuPose();   // sur le trottoir : trié avec les figures de la rue (devant la façade)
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
  if (dansPiece) dessinePiece(temps);   // chez Giuseppe, ou dans la réserve
  else if (rueFaceActive()) dessineRueFace(temps); else dessineMonde(temps);
  dessineNuit();
  dessineVirage(temps);
  dessineSurcouche(temps);
  dessineFondu();
}
let cadrageDehors = null, tCadrage = 0;
function majCadrageDehors(temps, dehors) {   // 0 = cadrage de la salle, 1 = cadrage de la rue ; glisse en 0,6 s
  const dt = Math.min(.1, Math.max(0, (temps - tCadrage) / 1000)); tCadrage = temps;
  if (cadrageDehors === null || virage?.phase === 'descend') cadrageDehors = dehors ? 1 : 0;   // au chargement et au coin de rue : tout de suite
  else cadrageDehors = dehors ? Math.min(1, cadrageDehors + dt / .6) : Math.max(0, cadrageDehors - dt / .6);
  return cadrageDehors * cadrageDehors * (3 - 2 * cadrageDehors);
}
// Dehors, rue des Lilas : des étages au-dessus du boui-boui, comme chez les voisins (retour de Samuel, 13 déc. : on voyait
// les gens de la salle marcher sur le mur, au-dessus de l'enseigne). Ils se replient vers la façade quand Marco entre,
// comme ceux de La Fornace. Pris dans la peinture de la rue des Lilas : les deux immeubles des bouts, que la rue ne montre pas.
let etagesLilas = 0;
const ETAGES_BB = { haut: 1526 - 432, bas: 1526 };   // haut du rez-de-chaussée du boui-boui : 1526 (MURS_AVANT.facade.y0)
function imageEtagesBouiboui() {
  const fond = IMG['rue-lilas'];
  if (!fond) return null;
  if (imageEtagesBouiboui.c?.fond === fond) return imageEtagesBouiboui.c;
  const k = fond.width / 1810, hs = 287 * k;   // dans la peinture : de la cheminée au-dessus de l'enseigne
  const c = document.createElement('canvas'); c.width = 1080; c.height = ETAGES_BB.bas - ETAGES_BB.haut; c.fond = fond;
  const g = c.getContext('2d');
  const gauche = [0, 306], droite = [1412, 1810], total = gauche[1] - gauche[0] + droite[1] - droite[0];
  const lg = 1080 * (gauche[1] - gauche[0]) / total;
  g.drawImage(fond, gauche[0] * k, 0, (gauche[1] - gauche[0]) * k, hs, 0, 0, lg, c.height);
  g.drawImage(fond, droite[0] * k, 0, (droite[1] - droite[0]) * k, hs, lg, 0, 1080 - lg, c.height);
  const ombre = g.createLinearGradient(0, c.height - 14, 0, c.height);   // le dessous de la corniche
  ombre.addColorStop(0, 'rgba(40,25,15,0)'); ombre.addColorStop(1, 'rgba(40,25,15,.35)');
  g.fillStyle = ombre; g.fillRect(0, c.height - 14, 1080, 14);
  return (imageEtagesBouiboui.c = c);
}
function dessineEtagesBouiboui(f) {
  const im = imageEtagesBouiboui();
  if (!im || f <= .001) return;
  const h = im.height * f, y = ETAGES_BB.bas - h;
  cx.drawImage(im, 0, 0, im.width, im.height, 0, y, im.width, h);
  if (f < 1) {   // le pli : les étages s'assombrissent en basculant
    const pli = cx.createLinearGradient(0, y, 0, ETAGES_BB.bas);
    pli.addColorStop(0, `rgba(30,18,10,${.55 * (1 - f)})`); pli.addColorStop(1, `rgba(30,18,10,${.15 * (1 - f)})`);
    cx.fillStyle = pli; cx.fillRect(0, y, im.width, h);
  }
}
function dessineMonde(temps) {
  const jointure = quartierPret(), offset = jointure ? DEVANTURES[RESTAURANT] : 0;
  // Dans la rue des Lilas, dehors : le même cadrage que la rue des Acacias (mêmes tailles de personnages d'une rue à l'autre)
  const poseRue = pose?.it?.place === 'rue';   // on pose un objet sur le trottoir : on le voit depuis la rue
  const dehors = majCadrageDehors(temps, jointure && RUE_FACE && (poseRue || !pose && heros.y >= SEUIL_RUE));
  etagesLilas = dehors;
  const zRue = vh / (TRANCHE.h + 60) * facteurVue;
  zoom = Math.exp(Math.log(zoomNormal * facteurVue) * (1 - dehors) + Math.log(zRue) * dehors);
  let k = zoom * dpr; const lw = vw / zoom, lh = vh / zoom, centre = pose || heros;
  const limite = jointure ? (RUE_FACE ? LARGEUR_QUARTIER : LARGEUR_QUARTIER) : largeurSalle();   // la rue des Lilas va jusqu'à la brasserie d'angle (19 déc.)
  const vueSalle = RESTAURANT === 'trattoria' && planSalle && vw / vh < .8 && !pose;
  const rue = vueSalle ? Math.max(0, Math.min(1, (heros.y - 1470) / 370)) : 1;
  const cxSalle = largeurSalle() / 2;
  const milieu = cxSalle + (centre.x - cxSalle) * rue;
  let mondeX = lw > limite ? (limite - lw) / 2 : Math.max(0, Math.min(milieu + offset - lw / 2, limite - lw));
  cam.x = mondeX - offset;
  const haut = vueSalle ? (centre.y - lh * .55) * rue : centre.y - lh * .55;
  cam.y = lh > H ? (vueSalle ? 0 : (H - lh) / 2) : Math.max(0, Math.min(haut, H - lh));
  if (dehors > 0) cam.y += (Math.max(SEUIL_RUE - lh * .6, centre.y + 60 - lh) - cam.y) * dehors;   // le pied des façades vers le bas de l'écran, comme rue des Acacias
  if (jointure) { cadragePassage(); k = zoom * dpr; mondeX = cam.x + offset; }   // au coin de rue, la caméra s'approche de la rue de côté
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#2b1a10'; cx.fillRect(0, 0, cv.width, cv.height);
  cx.setTransform(k, 0, 0, k, -mondeX * k, -cam.y * k);
  if (jointure) {
    if (cam.y + lh > SEUIL_RUE) dessineRueContinue();
    if (mondeX + lw > W && mondeX < DEVANTURES.trattoria) quartier.immeubles();
    if (RUE_FACE && mondeX + lw > COIN_LILAS + 40) dessineAngleLilas();   // au bout droit, la rue de côté (js/ruefront.js)
    for (const [id, origine] of Object.entries(DEVANTURES)) {
      const l = largeurSalle(id);
      if (origine + l < mondeX || origine > mondeX + lw) continue;
      cx.save();
      cx.translate(origine, 0);
      // Les murs et le trottoir se rejoignent sur le bord du lot.
      cx.beginPath(); cx.rect(0, 0, l, H); cx.clip();
      if (id === RESTAURANT) calqueSalle(temps, lh, true, true);
      else if (!(RUE_FACE && id === 'trattoria')) dessineSalleVoisine(id, temps, lh);   // la trattoria est dans l'autre rue, derrière l'angle
      if (RUE_FACE && id === 'pizzeria') dessineEtagesBouiboui(id === RESTAURANT ? dehors : 1);
      cx.restore();
    }
    solNeige(mondeX, mondeX + lw, cam.y + lh);   // l'hiver : le trottoir blanchi (js/saisons.js)
    const p = positionRue();
    const figures = quartier.figurants(p, mondeX, mondeX + lw);
    ajouteFiguresRestaurants(figures, temps, mondeX, mondeX + lw);
    if (p.y >= SEUIL_RUE) figures.push({ y: p.y, f: () => {
      cx.save(); cx.translate(offset, 0); dessineActeur(heros, temps); cx.restore();
    } });
    const ici = [...(calqueSalle.trottoir || [])]; calqueSalle.trottoir = null;   // la terrasse de Marco et les réverbères, dans le repère de sa salle
    figuresDecor(ici);
    for (const o of ici) figures.push({ y: o.y, f: () => { cx.save(); cx.translate(offset, 0); o.f(); cx.restore(); } });
    figures.sort((a, b) => a.y - b.y);
    figuresDeNuit(() => figures.forEach(o => o.f()));
  } else calqueSalle(temps, lh, true, false);
}
function dessineSurcouche(temps) {   // ce qui se dessine à l'échelle de l'écran, par-dessus le monde
  const jointure = quartierPret(), offset = jointure ? DEVANTURES[RESTAURANT] : 0;
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (jeudi()?.phase === 'table') {
    const table = tableDuJeudi() || CAISSE;
    const x = (table.x - cam.x) * zoom, y = (table.y - 85 - cam.y) * zoom;
    const soir = cx.createRadialGradient(x, y, 35 * zoom, x, y, 660 * zoom);
    soir.addColorStop(0, 'rgba(255,195,104,.09)');
    soir.addColorStop(.45, 'rgba(39,44,74,.02)');
    soir.addColorStop(1, 'rgba(29,38,66,.23)');
    cx.fillStyle = soir;
    cx.fillRect(0, 0, vw, vh);
  }
  if (dansPiece) { const p = parolePiece(); if (p) bulleDialogue(p.phrase, p.x, p.y); return; }   // dans une pièce : seul celui qui y attend parle
  dessinePluie(temps);
  dessineNeige(temps);   // l'hiver (js/saisons.js)
  if (virage) return;   // au coin de rue, les bulles attendent que la nouvelle rue soit en place
  dessineIndicateursBord(temps);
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
  else if (!paroleRue) { dessineBullesEquipe(); dessineBavardage(); }
  if (doigt.id !== null && !pose) {
    cx.fillStyle = 'rgba(251,241,222,.25)'; cx.strokeStyle = 'rgba(74,42,24,.5)'; cx.lineWidth = 2; cx.beginPath(); cx.arc(doigt.ox, doigt.oy, 55, 0, Math.PI * 2); cx.fill(); cx.stroke();
    cx.fillStyle = 'rgba(251,241,222,.85)'; cx.beginPath(); cx.arc(doigt.ox + IN.x * 55, doigt.oy + IN.y * 55, 24, 0, Math.PI * 2); cx.fill(); cx.stroke();
  }
}

/* Pastilles au bord de l'écran (repris de la branche de Muse, 19 déc.) : ce qui réclame Marco hors du champ.
   Pizza prête au four (rouge et clignotante quand elle commence à brûler), client qui s'impatiente à table, file à la caisse sans caissier.
   Chaque pastille est une forme et une flèche vers la chose, pas seulement une couleur. Rien pendant le guidage, une pause, une pose ou dans la rue. */
function ciblesHorsChamp() {
  if (!REGLAGES.assistance) return [];   // option « Assistance » coupée (19 déc.)
  const cibles = [];
  for (const k of foursActifs()) {
    const q = FOURS[k].dedans.filter(q => q.t >= RECETTES[q.r].four).sort((a, b) => b.t - a.t)[0]; if (!q) continue;
    const brule = q.t - RECETTES[q.r].four > R.brule * .5;
    if (brule || !S.pizzaiolo) cibles.push({ x: FOURS[k].x, y: FOURS[k].y - 120, pizza: q.r, urgent: brule });
  }
  const presse = clients.filter(c => c.etat === 'attend' && c.place && c.attente > R.patienceTable * .65).sort((a, b) => b.attente - a.attente)[0];
  if (presse) cibles.push({ x: presse.place.table.x, y: presse.place.table.y - 90, signe: '!', urgent: presse.attente > R.patienceTable * .85 });
  if (FILE[0]?.etat === 'file' && !CAISSE.par && !equipe.some(e => metier(e) === 'caissier')) cibles.push({ x: CAISSE.x, y: CAISSE.y - 100, signe: 'F' });
  return cibles;
}
let pastillesVues = 0;   // combien de pastilles à la dernière image (tests)
function dessineIndicateursBord(temps) {
  pastillesVues = 0;
  if (enPause || pose || !S.vus.encaisse || heros.y >= SEUIL_RUE || (typeof rueFaceActive === 'function' && rueFaceActive())) return;
  for (const c of ciblesHorsChamp()) {
    const sx = (c.x - cam.x) * zoom, sy = (c.y - cam.y) * zoom;
    if (sx > 20 && sx < vw - 20 && sy > 90 && sy < vh - 20) continue;   // déjà à l'écran
    pastillesVues++;
    const ex = Math.max(28, Math.min(vw - 28, sx)), ey = Math.max(110, Math.min(vh - 130, sy));
    const ang = Math.atan2(sy - ey, sx - ex), rouge = c.urgent && Math.floor(temps / 280) % 2;
    cx.save();
    cx.fillStyle = rouge ? '#b8362a' : '#fbf1de'; cx.strokeStyle = '#4a2a18'; cx.lineWidth = 2;
    cx.beginPath(); cx.moveTo(ex + Math.cos(ang) * 27, ey + Math.sin(ang) * 27);
    cx.lineTo(ex + Math.cos(ang + .5) * 17, ey + Math.sin(ang + .5) * 17); cx.lineTo(ex + Math.cos(ang - .5) * 17, ey + Math.sin(ang - .5) * 17); cx.closePath(); cx.fill(); cx.stroke();
    cx.beginPath(); cx.arc(ex, ey, 18, 0, Math.PI * 2); cx.fill(); cx.stroke();
    if (c.pizza) pizzaIcone(cx, ex, ey, 12, c.pizza);
    else { cx.fillStyle = rouge ? '#fff' : '#4a2a18'; cx.font = 'bold 19px Georgia, serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText(c.signe, ex, ey + 1); }
    cx.restore();
  }
}
