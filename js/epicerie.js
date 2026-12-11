'use strict';
// Épicerie de la Trattoria
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

/* ---------------- épicerie de la Trattoria ---------------- */
const PRODUITS_EPICERIE = {
  huile: { nom: 'Huile d’olive', lot: 5, vente: 3 },
  pates: { nom: 'Pâtes sèches', lot: 3, vente: 1.5 },
  bocaux: { nom: 'Conserves et olives', lot: 4, vente: 2.5 },
};
const COMPTOIR_EPICERIE = { x: 1130, y: 1382 };
const ACHAT_EPICERIE = { x: 1006, y: 1388 };
const ACCES_EPICERIE = { x0: 974, x1: 1070, y0: 1348, y1: 1430 };
const MOBILIER_EPICERIE = [
  { x0: 1191, x1: 1314, y0: 1192, y1: 1264 },
  { x0: 1078, x1: 1189, y0: 1329, y1: 1385 },
];
let acheteurEpicerie = null, attenteEpicerie = 3;

function emplacementEpicerieLibre() {
  const encombrement = [...MOBILIER_EPICERIE, ACCES_EPICERIE];
  if ([...S.meubles, ...S.chantiers].some(m => encombrement.some(o => chevauche(o, empreinte(m), 10)))) return false;
  const obstaclesAvant = OBST, grilleAvant = GRILLE;
  OBST = [...OBST, ...MOBILIER_EPICERIE];
  grille();
  try {
    return !!trajet({ x: PORTE.x, y: SEUIL_RUE + 6 }, ACHAT_EPICERIE, true);
  } finally { OBST = obstaclesAvant; GRILLE = grilleAvant; }
}
function rendEpicerie(liste) {
  const etat = S.epicerie;
  if (!etat?.ouverte) {
    const connu = histoireMarco().scene !== 'huile';
    const libre = emplacementEpicerieLibre();
    const detail = !connu ? 'Le rayon se débloque après la première visite de Nino.' :
      !libre ? 'Dégage le coin droit près de la vitrine.' : 'Étagères, balance et trois produits en rayon.';
    const d = articleGestion(liste, 'Coin épicerie', detail);
    d.append(boutonCarnet('Installer · 15 F', () => {
      if (S.argent < 15 || S.epicerie?.ouverte) return;
      S.argent -= 15;
      S.epicerie = { ouverte: true, stock: { huile: 3, pates: 3, bocaux: 3 }, panier: null };
      rebatir(); sauve(); rendCarnet();
    }, !connu || !libre || S.argent < 15));
    return;
  }
  for (const [id, produit] of Object.entries(PRODUITS_EPICERIE)) {
    const d = articleGestion(liste, produit.nom, `${etat.stock[id]} en rayon · vente ${francs(produit.vente)}`);
    d.parentElement.prepend(vignette('ep-' + id));
    d.append(boutonCarnet(`+3 en rayon · ${francs(produit.lot)}`, () => {
      if (S.argent < produit.lot || etat.stock[id] > 9) return;
      S.argent -= produit.lot; etat.stock[id] += 3;
      sauve(); rendCarnet();
    }, S.argent < produit.lot || etat.stock[id] > 9));
  }
  const tous = Object.keys(PRODUITS_EPICERIE);
  const disponiblePanier = id => etat.stock[id] >
    Number(acheteurEpicerie?.etat !== 'sort' && acheteurEpicerie?.produit === id && !acheteurEpicerie.panier);
  const detail = etat.panier ? 'Panier prêt. Le client vient le retirer au comptoir.' :
    'Réserve une unité de chaque produit. Encaisse 8 F lors du retrait.';
  const ligne = articleGestion(liste, 'Panier à emporter', detail);
  ligne.parentElement.prepend(vignette('ep-sac'));
  ligne.append(boutonCarnet('Préparer le panier', () => {
    if (etat.panier || !tous.every(disponiblePanier)) return;
    for (const id of tous) etat.stock[id]--;
    etat.panier = true; sauve(); rendCarnet();
  }, !!etat.panier || !tous.every(disponiblePanier)));
}

function majEpicerie(dt) {
  if (RESTAURANT !== 'trattoria' || !S.epicerie?.ouverte) return;
  const etat = S.epicerie;
  if (!acheteurEpicerie) {
    attenteEpicerie -= dt;
    if (attenteEpicerie > 0) return;
    attenteEpicerie = 8;
    const enRayon = Object.keys(PRODUITS_EPICERIE).filter(id => etat.stock[id] > 0);
    if (!etat.panier && !enRayon.length) return;
    const seuil = { x: PORTE.x, y: SEUIL_RUE + 6 };
    const chemin = trajet(seuil, ACHAT_EPICERIE, true);
    if (!chemin) return;
    const face = rueFaceActive(), c = acteur('touriste', bordDeRue(false), face ? VOIE_FACE : VOIE_CLIENTS);
    const dehors = face ? arriveeRueA(c, seuil, false) : [{ x: PORTE.x, y: VOIE_CLIENTS }, seuil];   // rue A : par le trottoir
    if (!dehors) return;
    acheteurEpicerie = Object.assign(c, {
      etat: 'entre', panier: !!etat.panier, produit: enRayon[Math.floor(Math.random() * enRayon.length)],
      chemin: [...dehors, ...chemin],
    });
    return;
  }
  const c = acheteurEpicerie;
  if (c.etat === 'entre' && suit(c, R.vClient, dt)) {
    c.etat = 'attend'; c.dir = 2;
  }
  if (c.etat === 'sort' && suit(c, R.vClient, dt)) acheteurEpicerie = null;
}
function aServirEpicerie() {
  const c = acheteurEpicerie;
  return RESTAURANT === 'trattoria' && c?.etat === 'attend' && dist(heros, c) < 120;
}
function servirEpicerie() {
  if (!aServirEpicerie()) return;
  const c = acheteurEpicerie;
  const etat = S.epicerie;
  let prix = 0;
  if (c.panier && etat.panier) {
    etat.panier = null; prix = 8;
  } else if (c.produit && etat.stock[c.produit] > 0) {
    etat.stock[c.produit]--; prix = PRODUITS_EPICERIE[c.produit].vente;
  }
  S.argent += prix;
  if (prix) {
    son('caisse', .4);
    effets.push({ type: 'texte', txt: '+' + francs(prix), x: c.x, y: c.y - 145, t: 0 });
  }
  c.etat = 'sort'; c.sac = !!prix;
  c.chemin = rueFaceActive() ? departRueA({ x: c.x, y: c.y }) : [...trajet(c, { x: PORTE.x, y: VOIE_CLIENTS }), { x: bordDeRue(false), y: VOIE_CLIENTS }];
  sauve();
}
function dessineAcheteur(c) {
  dessineClientDebout(c);
  if (c.sac) obj('ep-sac', c.x + 23, c.y - 33, 39);
  if (c.etat === 'attend') texte(c.panier ? 'Retrait' : 'Épicerie', c.x, c.y - 150, 21);
}
function dessineEpicerie(layers, jointure) {
  const etat = S.epicerie;
  const stock = Object.values(etat.stock).reduce((a, b) => a + b, 0);
  layers.push({ y: 1264, f: () => {
    obj(stock >= 9 ? 'ep-rayon-plein' : 'ep-rayon-vide', 1250, 1264, 130);
    if (stock > 0 && stock < 9) {
      ['huile', 'pates', 'bocaux'].forEach((id, i) => {
        if (etat.stock[id]) obj('ep-' + id, 1218 + i * 31, 1207, 29);
      });
    }
  } });
  layers.push({ y: COMPTOIR_EPICERIE.y, f: () => {
    obj('ep-balance', COMPTOIR_EPICERIE.x, COMPTOIR_EPICERIE.y, 135);
    if (etat.panier) obj('ep-sac', COMPTOIR_EPICERIE.x + 43, COMPTOIR_EPICERIE.y - 74, 34);
  } });
  if (acheteurEpicerie && (!jointure || acheteurEpicerie.y < SEUIL_RUE)) {
    layers.push({ y: acheteurEpicerie.y, f: () => dessineAcheteur(acheteurEpicerie) });
  }
}
