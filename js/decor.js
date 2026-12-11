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
  const debut = jointure ? 0 : ori, fin = jointure ? (RUE_FACE ? COIN_LILAS : LARGEUR_QUARTIER) : ori + largeurSalle();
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
// Les ampoules de la guirlande, en fraction de l'image (pour les allumer la nuit)
const AMPOULES = [[.075, .47], [.183, .68], [.308, .79], [.446, .89], [.581, .89], [.714, .79], [.825, .65], [.928, .46]];

// Ce qui se dessine avec les passants (trié par y) : les réverbères, et entre eux la décoration de saison
function figuresDecor(figures) {
  const lampes = lampadaires(), deco = decorDeSaison(), im = deco && IMG[deco];
  for (const [i, l] of lampes.entries()) figures.push({ y: l.y, f() {
    obj('reverbere', l.x, l.y);
    const suiv = lampes[i + 1];
    if (!im || !suiv) return;
    const portee = suiv.x - l.x - 24, n = Math.max(1, Math.round(portee / (deco === 'fanions' ? 190 : 280)));
    const w = portee / n, h = w * im.height / im.width, haut = l.y - LANTERNE + 22;
    for (let k = 0; k < n; k++) cx.drawImage(im, l.x + 12 + k * w, haut, w, h);
  } });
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
  for (let i = 0; i + 1 < lampes.length; i++) {
    const a = lampes[i], portee = lampes[i + 1].x - a.x - 24, n = Math.max(1, Math.round(portee / 280)), w = portee / n, h = w * im.height / im.width;
    for (let j = 0; j < n; j++) for (const [fx, fy] of AMPOULES) {
      const x = X(a.x + 12 + j * w + fx * w), y = Y(a.y - LANTERNE + 22 + fy * h), r = 16 * k, d = g.createRadialGradient(x, y, 0, x, y, r);
      d.addColorStop(0, `rgba(255,214,140,${.55 * force})`); d.addColorStop(1, 'rgba(255,214,140,0)');
      g.fillStyle = d; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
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
