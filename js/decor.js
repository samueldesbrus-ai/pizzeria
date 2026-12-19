'use strict';
// Le décor de la ville : les réverbères de la rue (ceux de la ville, pas à acheter), les décorations de saison
// (fanions tricolores l'été, guirlandes d'ampoules à Noël, tendues de réverbère en réverbère) et les devantures fermées la nuit.
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

const Y_LAMPES = 2150, PAS_LAMPES = 560, PAS_LAMPES_FACE = 700;
const LANTERNE = 195;   // hauteur de la lanterne au-dessus du pied

// Les réverbères visibles dans le repère du restaurant où est Marco (comme heros.x) : [{ x, y }], y = le pied.
function lampadaires() {
  if (rueFaceActive()) {
    const l = [];
    for (let x = RUE_X[0] + 330; x < RUE_X[1] - 40; x += PAS_LAMPES_FACE) l.push({ x, y: BANDE_Y1 - 8 });
    return l;
  }
  const jointure = quartierPret(), ori = DEVANTURES[RESTAURANT] || 0;
  const debut = jointure ? 0 : ori, fin = jointure ? LARGEUR_QUARTIER : ori + largeurSalle();   // réverbères aussi devant la brasserie d'angle
  const l = [];
  for (let x = 240; x < fin - 60; x += PAS_LAMPES) if (x >= debut) l.push({ x: x - ori, y: Y_LAMPES });
  return l;
}
const contreLampadaire = (x, y) => lampadaires().some(l => Math.abs(x - l.x) < 20 && y > l.y - 16 && y < l.y + 10);

// La saison du jour de jeu (le 1er juin 1964 est le jour 1)
function decorDeSaison() {
  const d = dateDuJour(S.jour || 1), m = d.getMonth();
  if (m >= 5 && m <= 7) return 'fanions';
  if (m === 11 || (m === 0 && d.getDate() <= 6)) return 'guirlande';
  return null;
}
// Une seule grande guirlande de réverbère en réverbère (retour de Samuel, 11 déc.) : une corde qui pend, et le long d'elle
// des fanions (l'été) ou des ampoules (à Noël) pris un à un dans l'image de la décoration. Dans l'image : [x, y, l, h].
const PIECES_DECO = {
  fanions: { piece: [146, 90, 108, 119], l: 34, pas: 56, corde: '#c9a066', noeud: [4, 0, 66, 60] },
  guirlande: { piece: [158, 74, 42, 62], l: 17, pas: 46, corde: '#4a3020', noeud: [370, 0, 29, 30] },
};
function guirlandeEntre(a, b, deco) {   // la corde entre deux réverbères et les pièces accrochées : { x0, x1, haut, creux, pieces: [{ x, y }] }
  const p = PIECES_DECO[deco], x0 = a.x + 10, x1 = b.x - 10, haut = a.y - LANTERNE + 4, portee = x1 - x0;
  const creux = Math.min(70, portee * .07), n = Math.max(1, Math.round(portee / p.pas) - 1);
  const pieces = [];
  for (let k = 1; k <= n; k++) { const t = k / (n + 1); pieces.push({ x: x0 + t * portee, y: haut + 4 * creux * t * (1 - t) }); }
  return { x0, x1, haut, creux, pieces };
}
function dessineGuirlande(a, b, deco, im) {
  const p = PIECES_DECO[deco], g = guirlandeEntre(a, b, deco), [sx, sy, sl, sh] = p.piece, h = p.l * sh / sl;
  cx.save();
  for (const [larg, coul] of [[4.5, 'rgba(40,24,12,.8)'], [2.5, p.corde]]) {   // la corde, cernée
    cx.strokeStyle = coul; cx.lineWidth = larg; cx.beginPath(); cx.moveTo(g.x0, g.haut);
    cx.quadraticCurveTo((g.x0 + g.x1) / 2, g.haut + 2 * g.creux, g.x1, g.haut); cx.stroke();
  }
  for (const [i, q] of g.pieces.entries()) {
    const l = deco === 'fanions' && i % 2 ? p.l * .92 : p.l;   // un fanion sur deux un peu plus petit : moins mécanique
    cx.drawImage(im, sx, sy, sl, sh, q.x - l / 2, q.y - 3, l, l * sh / sl);
  }
  const [nx, ny, nl, nh] = p.noeud, tn = deco === 'fanions' ? 26 : 12;   // les nœuds aux deux bouts
  for (const x of [g.x0, g.x1]) cx.drawImage(im, nx, ny, nl, nh, x - tn / 2, g.haut - tn * .45, tn, tn * nh / nl);
  cx.restore();
}

// Ce qui se dessine avec les passants (trié par y) : les réverbères, et entre eux la décoration de saison
function figuresDecor(figures) {
  const lampes = lampadaires(), deco = decorDeSaison(), im = deco && IMG[deco];
  for (const [i, l] of lampes.entries()) {
    figures.push({ y: l.y, f: () => obj('reverbere', l.x, l.y) });
    const suiv = lampes[i + 1];   // la guirlande juste avant les réverbères : ses attaches passent derrière eux
    if (im && suiv) figures.push({ y: l.y - .5, f: () => dessineGuirlande(l, suiv, deco, im) });
  }
}
// La nuit, dans la passe « lumière » : les lanternes et les ampoules de Noël
function lueursDecor(g, X, Y, k, force) {
  const lampes = lampadaires(), deco = decorDeSaison(), im = deco === 'guirlande' && IMG.guirlande;
  for (const l of lampes) {
    const x = X(l.x), y = Y(l.y - LANTERNE), r = 120 * k, d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, `rgba(255,196,110,${.35 * force})`); d.addColorStop(1, 'rgba(255,196,110,0)');
    g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  if (!im) return;
  const p = PIECES_DECO.guirlande, h = p.l * p.piece[3] / p.piece[2];
  for (let i = 0; i + 1 < lampes.length; i++) for (const q of guirlandeEntre(lampes[i], lampes[i + 1], 'guirlande').pieces) {
    const x = X(q.x), y = Y(q.y - 3 + h * .72), r = 16 * k, d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, `rgba(255,214,140,${.55 * force})`); d.addColorStop(1, 'rgba(255,214,140,0)');
    g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

// ---------------- les devantures fermées la nuit ----------------
// Un rideau de fer baissé, dans le repère de la peinture (pas = l'écart entre deux lames)
function rideauDeFer(g, x, y, w, h, pas) {
  const d = g.createLinearGradient(0, y, 0, y + h);
  d.addColorStop(0, '#9a9d9c'); d.addColorStop(1, '#6f7372');
  g.fillStyle = d; g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,.13)'; for (let v = y + pas * .2; v < y + h; v += pas) g.fillRect(x, v, w, pas * .32);
  g.fillStyle = 'rgba(0,0,0,.24)'; for (let v = y + pas * .62; v < y + h; v += pas) g.fillRect(x, v, w, pas * .18);
  g.fillStyle = '#3b4044'; g.fillRect(x, y, w, pas * .9); g.fillRect(x, y + h - pas * 1.3, w, pas * 1.3);
  g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + w / 2 - pas * .6, y + h - pas * 1.1, pas * 1.2, pas * .7);   // la serrure
}
// Les rideaux de fer, coupés autour des pots de fleurs posés devant (ellipses : cx, cy, rx, ry)
function rideauxBaisses(g, rideaux, pas) {
  for (const { r: [x, y, w, h], pots = [] } of rideaux) {
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    if (pots.length) {
      g.beginPath(); g.rect(x - 10, y - 10, w + 20, h + 20);
      for (const [px, py, rx, ry] of pots) { g.moveTo(px + rx, py); g.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2); }
      g.clip('evenodd');
    }
    rideauDeFer(g, x, y, w, h, pas);
    g.restore();
  }
}
const fermeture = () => typeof soir === 'undefined' || !soir ? 0 : Math.max(0, Math.min(1, (nuitK - .35) / .45));

// La rue des Lilas (peinture recadrée, 1115 × 532 px) : trois boutiques, et deux fenêtres où l'on voit quelqu'un
const NUIT_LILAS = {
  rideaux: [
    { r: [52, 345, 288, 131], pots: [[44, 490, 37, 43], [300, 492, 25, 32], [343, 482, 35, 42]] },   // la fleuriste
    { r: [410, 377, 312, 97] },                                                                       // le boulanger
    { r: [803, 352, 261, 124] },                                                                      // la couturière
  ],
  // la nuit, on tire les rideaux : la fenêtre de gauche est recopiée sur celle de droite
  rideauxTires: [[[80, 116, 57, 90], [250, 116]], [[985, 132, 60, 92], [825, 132]]],
  allumees: [[80, 118, 57, 82], [628, 140, 60, 80]],   // deux fenêtres où l'on veille encore
};
// La boutique de l'ancienne couturière devient l'épicerie de Giuseppe (choix de Samuel, 17 déc.) : en attendant la devanture
// dessinée par Copilot (a/devanture-giuseppe), l'enseigne est repeinte et la vitrine montre ses rayons (images de l'intérieur).
const BOUTIQUE_GIUSEPPE = { enseigne: [794, 309, 270, 33], vitrine: [883, 352, 178, 122] };   // dans la peinture recadrée (x − 306)
function devantureGiuseppe(g) {
  return;   // 19 déc. : « ALIMENTARI · GIUSEPPE » est peinte dans a/rue-lilas (retouche rue-lilas-giuseppe) ; le repeint provisoire est retiré
  const { enseigne: [ex, ey, el, eh], vitrine: [vx, vy, vl, vh] } = BOUTIQUE_GIUSEPPE;
  g.save(); g.translate(1080, SEUIL_RUE - 801); g.scale((DEVANTURES.trattoria - 1080) / 1115, 801 / 532);
  const fond = g.createLinearGradient(0, ey, 0, ey + eh);
  fond.addColorStop(0, '#2f5a3c'); fond.addColorStop(1, '#244a31');
  g.fillStyle = fond; g.fillRect(ex, ey, el, eh);
  g.strokeStyle = '#c9a646'; g.lineWidth = 1.5; g.strokeRect(ex + 3, ey + 3, el - 6, eh - 6);
  g.fillStyle = '#f0d27a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 19px Georgia, serif';
  g.fillText('ÉPICERIE · GIUSEPPE', ex + el / 2, ey + eh / 2 + 1, el - 16);
  const rayon = IMG['ep-rayon-plein'], bocaux = IMG['ep-bocaux'];
  if (rayon) {
    g.save(); g.beginPath(); g.rect(vx, vy, vl, vh); g.clip();
    g.fillStyle = '#5a3b22'; g.fillRect(vx, vy, vl, vh);
    const k = vh / rayon.height * 1.05; g.drawImage(rayon, vx - 4, vy, rayon.width * k, rayon.height * k);
    if (bocaux) { const kb = vh * .62 / bocaux.height; g.drawImage(bocaux, vx + vl - bocaux.width * kb + 6, vy + vh - bocaux.height * kb, bocaux.width * kb, bocaux.height * kb); }
    g.fillStyle = 'rgba(255,236,200,.16)'; g.fillRect(vx, vy, vl, vh);   // le reflet de la vitre
    g.restore();
  }
  g.restore();
}
function devantureLilasDeNuit(g, fond) {   // appelé par quartier.immeubles(), après la peinture de la rue (recadrée à partir de x = 306)
  const f = fermeture();
  if (f <= 0) return;
  g.save(); g.translate(1080, SEUIL_RUE - 801); g.scale((DEVANTURES.trattoria - 1080) / 1115, 801 / 532);
  g.globalAlpha = f;
  for (const [[x, y, w, h], [x2, y2]] of NUIT_LILAS.rideauxTires) g.drawImage(fond, 306 + x, y, w, h, x2, y2, w, h);
  rideauxBaisses(g, NUIT_LILAS.rideaux, 4);
  g.restore();
}
// Les fenêtres encore éclairées de la rue des Lilas, dans le repère du restaurant de Marco (pour la passe « lumière »)
function fenetresAllumees() {
  if (!quartierPret() || !IMG['rue-lilas']) return [];
  const sx = (DEVANTURES.trattoria - 1080) / 1115, sy = 801 / 532, ori = DEVANTURES[RESTAURANT];
  return NUIT_LILAS.allumees.map(([x, y, w, h]) => [1080 + x * sx - ori, SEUIL_RUE - 801 + y * sy, w * sx, h * sy]);
}

// La rue A (de face) : les vitrines des commerces voisins de La Fornace (pixels des tranches peintes, 1672 × 941)
const NUIT_RUE_A = [
  [0, [{ r: [405, 575, 296, 131] }, { r: [262, 585, 60, 150] }]],                       // le café des Acacias
  [1, [{ r: [650, 585, 706, 150] }]],                                                    // l'épicerie italienne
  [4, [{ r: [600, 600, 496, 115] }]],                                                    // le bistrot du marché
  [5, [{ r: [1100, 535, 182, 166] }, { r: [1296, 535, 138, 205] }]],                     // l'épicerie du coin
];
function devanturesRueADeNuit(g) {
  const f = fermeture();
  if (f <= 0) return;
  g.save(); g.globalAlpha = f;
  for (const [i, rideaux] of NUIT_RUE_A) {
    g.save(); g.translate(origineTranche(i), imgY(0));
    rideauxBaisses(g, rideaux, 6);
    g.restore();
  }
  g.restore();
}
