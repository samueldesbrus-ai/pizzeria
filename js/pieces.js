'use strict';
// Les pièces à part : chez Giuseppe (l'épicerie de la rue des Lilas) et la réserve derrière le rideau de la trattoria.
// Chaque pièce est une peinture vue de dessus, une porte en bas : Marco y entre, quelqu'un l'y attend, une action près du comptoir ou du bureau.
// Les coordonnées sont décalées très bas (Y_PIECE), loin des salles : rien du restaurant ne réagit à Marco tant qu'il y est.
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

const Y_PIECE = 3000, K_PIECE = 1080 / 1024;   // les peintures font 1024 × 1536 px, mises à la largeur d'une salle
const PIECES = {
  giuseppe: {
    img: 'epicerie-giuseppe', lieu: 'Chez Giuseppe <small>Épicerie italienne</small>',
    // Le carrelage va jusque derrière la devanture (retour de Samuel, 13 déc. : on ne pouvait pas passer derrière le mur du bas) :
    // Marco s'y cache jusqu'aux épaules. Monde : sol, et le passage de la porte.
    sol: { x0: 176, x1: 916, y0: 530, y1: 1245 }, porte: { x0: 482, x1: 572, y1: 1496 },
    // La devanture repasse devant Marco, sauf l'ouverture de la porte, sous le linteau (store et enseigne restent devant lui).
    devant: [1118, 1432], ouverture: [452, 548, 1218],   // (y, puis x0, x1, haut de l'ouverture, dans la peinture)
    comptoir: [322, 472],                          // le comptoir repasse devant les jambes de Giuseppe
    pnj: () => ({ nom: IMG.giuseppe ? 'giuseppe' : 'moustachu', x: giuseppeComptoir.x, y: 401, dir: giuseppeComptoir.dir, col: giuseppeComptoir.bouge ? cadre(giuseppeComptoir) : 0, titre: 'Giuseppe · l’épicerie' }),   // Giuseppe arpente derrière son comptoir (19 déc.)
    ouverte: () => !nuitDehors() && !(typeof soir !== 'undefined' && soir),
    fermee: 'Giuseppe baisse son rideau : à demain, Marco !',
    action: { txt: () => 'Faire les courses · Giuseppe', ici: (x, y) => y < 650 && x > 260 && x < 930, fait: () => ouvreBoutique('Giuseppe') },
    accueil: () => (typeof bonjourVoisin === 'function' && bonjourVoisin(COMMERCES.find(c => c.boutique)))?.[1] || 'Marco ! Entre, entre. Tout est arrivé de Naples ce matin.',
  },
  reserve: {
    img: 'reserve-trattoria', lieu: 'La réserve <small>Derrière le rideau</small>',
    sol: { x0: 185, x1: 928, y0: 443, y1: 1270 }, porte: { x0: 430, x1: 655, y1: 1340 },   // jusque derrière la cloison du bas
    bloque: [{ x0: 752, x1: 990, y0: 0, y1: 530 }],   // le bureau et sa chaise
    devant: [1148, 1478], ouverture: null,            // le rideau repasse devant Marco quand il sort
    pnj: () => {   // le gestionnaire, debout près du bureau, avec son portrait (planches/l5) ; sinon une silhouette de passage
      const g = typeof gestionnaire === 'function' && gestionnaire(), qui = S.gestionnaire?.qui;
      return g ? { nom: IMG[qui] ? qui : { firmin: 'professeur', paolo: 'etudiant', odette: 'secretaire' }[qui] || 'monsieur', x: 905, y: 560, titre: g.nom + ' · la réserve' } : null;
    },
    action: { txt: () => typeof gestionnaire === 'function' && gestionnaire() ? 'Les comptes de la réserve' : typeof systeme === 'function' && systeme('gestionnaire') ? 'Engager un gestionnaire' : 'La réserve', ici: (x, y) => x > 640 && y < 720, fait: () => { ongletCarnet = 'reserve'; ouvreCarnet(); } },
    accueil: () => typeof gestionnaire === 'function' && gestionnaire() && typeof conseilGestionnaire === 'function' ? conseilGestionnaire() : null,
  },
};
const giuseppeComptoir = { nom: 'giuseppe', x: 601, pas: 0, dir: 0, sens: 1, pause: 0, bouge: false };
let dansPiece = null;   // { id, retour: { x, y }, parole } quand Marco est dans une pièce
let fondu = 0;          // le court fondu au noir en passant une porte

const pieceActuelle = () => dansPiece && PIECES[dansPiece.id];
function entrePiece(id, retour = { x: heros.x, y: heros.y }) {
  const p = PIECES[id];
  if (dansPiece || !IMG[p.img] || (p.ouverte && !p.ouverte())) return false;
  const texte = p.accueil?.();
  dansPiece = { id, retour, parole: texte ? { texte, t: 0 } : null };
  Object.assign(heros, { x: (p.porte.x0 + p.porte.x1) / 2, y: Y_PIECE + p.porte.y1 - 34, dir: 4, poste: null, travail: null });
  fondu = 1; son('clochette', .3);
  return true;
}
function sortDePiece() {
  if (!dansPiece) return;
  Object.assign(heros, dansPiece.retour, { dir: 0 });
  dansPiece = null; fondu = 1; son('clochette', .2);
}
const actionPiece = () => { const p = pieceActuelle(); return p && p.action.ici(heros.x, heros.y - Y_PIECE) ? p.action : null; };

function bougeDansPiece(dx, dy) {
  const { sol, porte, bloque = [] } = pieceActuelle(), dedans = (x, y) => {
    const ly = y - Y_PIECE;
    if (bloque.some(b => x >= b.x0 && x <= b.x1 && ly >= b.y0 && ly <= b.y1)) return false;
    if (x >= sol.x0 && x <= sol.x1 && ly >= sol.y0 && ly <= sol.y1) return true;
    return x >= porte.x0 && x <= porte.x1 && ly > sol.y1 - 4 && ly <= porte.y1;   // le passage de la porte
  };
  if (dedans(heros.x + dx, heros.y)) heros.x += dx;
  if (dedans(heros.x, heros.y + dy)) heros.y += dy;
  else if (dy > 0 && heros.y - Y_PIECE > porte.y1 - 40) sortDePiece();   // on redescend par la porte : on ressort
}

function majPieces(dt) {
  if (fondu > 0) fondu = Math.max(0, fondu - dt / .45);
  const p = pieceActuelle();
  if (!p) return;
  if (p.ouverte && !p.ouverte()) { sortDePiece(); annonce(p.fermee); return; }
  if (dansPiece.id === 'giuseppe') {   // il va et vient derrière le comptoir, s'arrête face à Marco quand il approche
    const g = giuseppeComptoir;
    if (Math.abs(heros.x - g.x) < 190 && heros.y - Y_PIECE < 760) { g.bouge = false; g.dir = dirDe(heros.x - g.x, Math.max(heros.y - Y_PIECE - 401, 18)); }
    else if (g.pause > 0) { g.pause -= dt; g.bouge = false; }
    else {
      g.x += g.sens * 52 * dt; avancePas(g, 52 * dt); g.dir = g.sens > 0 ? 2 : 6; g.bouge = true;
      if (g.x < 520 || g.x > 690) { g.x = Math.max(520, Math.min(690, g.x)); g.sens *= -1; g.pause = 1.4 + Math.random() * 2; g.dir = 0; }
    }
  }
  const parole = dansPiece.parole, pnj = p.pnj();
  if (parole && pnj && cam.y < Y_PIECE + pnj.y - 150 && (parole.t += dt) > 4.5) dansPiece.parole = null;   // on parle quand on se voit
}

function dessinePiece(temps) {
  const p = pieceActuelle(), im = IMG[p.img], k = K_PIECE, y0 = Y_PIECE, pnj = p.pnj();
  const L = im.width * k, Ht = im.height * k;
  zoom = zoomNormal * facteurVue;
  const z = zoom * dpr, lw = vw / zoom, lh = vh / zoom;
  cam.x = lw >= L ? (L - lw) / 2 : borne(heros.x - lw / 2, 0, L - lw);
  cam.y = y0 + (lh >= Ht ? (Ht - lh) / 2 : borne(heros.y - y0 - lh * .55, 0, Ht - lh));
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.fillStyle = '#2b1a10'; cx.fillRect(0, 0, cv.width, cv.height);
  cx.setTransform(z, 0, 0, z, -cam.x * z, -cam.y * z);
  cx.drawImage(im, 0, y0, L, Ht);
  if (pnj) {   // celui qui attend Marco (derrière le comptoir s'il y en a un : on le repeint par-dessus ses jambes)
    ombre(pnj.x, y0 + pnj.y, 20); perso(pnj.nom, pnj.x, y0 + pnj.y, pnj.dir || 0, pnj.col || 0);
    if (p.comptoir) { const [a, b] = p.comptoir; cx.drawImage(im, 0, a, im.width, b - a, 0, y0 + a * k, L, (b - a) * k); }
    if (actionPiece()) texte(pnj.titre, pnj.x, y0 + pnj.y - 172, 19, '#4a2a18');
  }
  dessineActeur(heros, temps);
  // le mur de devant repasse devant Marco quand il franchit la porte (l'ouverture d'une porte vitrée reste dégagée)
  cx.save(); cx.beginPath();
  cx.rect(0, y0 + p.devant[0] * k, L, (p.devant[1] - p.devant[0]) * k);
  if (p.ouverture) { const [a, b, haut = p.devant[0]] = p.ouverture; cx.rect(a * k, y0 + haut * k, (b - a) * k, (p.devant[1] - haut) * k); }
  cx.clip('evenodd');
  cx.drawImage(im, 0, y0, L, Ht);
  cx.restore();
}
function parolePiece() {   // la bulle de celui qui attend Marco (dans la surcouche)
  const p = pieceActuelle(), parole = dansPiece?.parole, pnj = p?.pnj();
  return parole && pnj && cam.y < Y_PIECE + pnj.y - 150 ? { phrase: parole.texte, x: pnj.x, y: Y_PIECE + pnj.y - 160 } : null;
}
function dessineFondu() {
  if (fondu <= 0) return;
  cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.fillStyle = `rgba(20,12,6,${fondu})`; cx.fillRect(0, 0, cv.width, cv.height);
  cx.restore();
}
