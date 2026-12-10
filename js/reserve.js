'use strict';
// La réserve : ingrédients, gammes, lots, courses d'urgence, ruptures et crédit de l'épicier.
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.
// Décisions de Samuel (10 déc.) : stock sans péremption ; deux gammes qui changent prix et qualité ; les gros lots se négocient ;
// courses d'urgence pendant le service, plus chères, et quelqu'un quitte son poste ; crédit de l'épicier deux fois, avec intérêts.

const INGREDIENTS = {   // prix d'une portion, en francs de 1964, gamme « de la maison »
  farine: { nom: 'Farine', prix: .15 },
  sauce: { nom: 'Sauce tomate', prix: .15 },
  mozzarella: { nom: 'Mozzarella', prix: .4 },
  charcuterie: { nom: 'Charcuterie', prix: .6 },
  legumes: { nom: 'Légumes et herbes', prix: .25 },
  olives: { nom: 'Olives et anchois', prix: .25 },
};
const COMPOSITION = {   // portions par pizza ; la matière vaut 15 à 40 % du prix de vente
  margherita: { farine: 1, sauce: 1, mozzarella: 1 },
  marinara: { farine: 1, sauce: 1, legumes: 1 },
  napoletana: { farine: 1, sauce: 1, mozzarella: 1, olives: 1 },
  diavola: { farine: 1, sauce: 1, mozzarella: 1, charcuterie: 1 },
  quattro: { farine: 1, mozzarella: 3 },
  montanara: { farine: 1, sauce: 1, mozzarella: 1, legumes: 1 },
  nerano: { farine: 1, mozzarella: 1, legumes: 2 },
  scarpariello: { farine: 1, mozzarella: 1, legumes: 1 },
  mamma: { farine: 1, sauce: 1, mozzarella: 2, legumes: 1, charcuterie: 1 },
  bianca: { farine: 1, legumes: 1 },
  funghi: { farine: 1, sauce: 1, mozzarella: 1, legumes: 1 },
  ortolana: { farine: 1, sauce: 1, mozzarella: 1, legumes: 2 },
  capricciosa: { farine: 1, sauce: 1, mozzarella: 1, charcuterie: 1, legumes: 1, olives: 1 },
  prosciutto: { farine: 1, sauce: 1, mozzarella: 1, charcuterie: 1, legumes: 1 },
  calzone: { farine: 2, sauce: 1, mozzarella: 1, charcuterie: 1 },
};
const GAMMES = { maison: { nom: 'De la maison', coef: 1 }, italie: { nom: 'Importé d’Italie', coef: 1.6 } };
const LOTS = [{ n: 10, remise: 0 }, { n: 50, remise: .1 }, { n: 100, remise: .2 }];
const PLACE_RESERVE = 150;      // portions par ingrédient
const MAJORATION_URGENCE = 1.3; // prix non négociés
const COLIS_MAMMA = { farine: 50, sauce: 50, mozzarella: 50, charcuterie: 25, legumes: 25, olives: 25 };
const DUREE_COURSE = 45, DUREE_LIVREUR = 60;   // secondes de service : un employé envoyé en course, ou le livreur de l'épicier
const INTERET_CREDIT = .1, CREDITS_MAX = 2;
let enCourse = null, derniereAlerteVide = -1e9;

function reserve() {
  S.reserve ||= Object.fromEntries(Object.entries(COLIS_MAMMA).map(([k, n]) => [k, { maison: n, italie: 0 }]));
  S.gamme ||= 'maison';
  S.credit ||= { du: 0, fois: 0 };
  return S.reserve;
}
const stockDe = k => { const r = reserve()[k]; return r.maison + r.italie; };
const faisable = rec => Object.entries(COMPOSITION[rec] || {}).every(([k, n]) => stockDe(k) >= n);
const carteServie = () => carteActive().filter(faisable);
const coutMatiere = rec => arrondiF(Object.entries(COMPOSITION[rec] || {}).reduce((s, [k, n]) => s + INGREDIENTS[k].prix * n, 0));
const bonusQualite = c => c.qualite ? arrondiF(.5 * c.qualite) : 0;   // tout importé d'Italie : jusqu'à 50 centimes de pourboire en plus

function consomme(rec) {   // à la commande ; rend la part d'ingrédients importés d'Italie (0 à 1)
  const avant = carteServie();
  let total = 0, italie = 0;
  const j = journee();
  for (const [k, n] of Object.entries(COMPOSITION[rec] || {})) {
    const r = reserve()[k], deItalie = Math.min(n, r.italie);
    r.italie -= deItalie; r.maison -= n - deItalie;
    total += n; italie += deItalie;
    j.conso[k] = (j.conso[k] || 0) + n;
  }
  const rayees = avant.filter(k => !faisable(k));
  if (rayees.length) {
    const manque = Object.keys(INGREDIENTS).filter(k => rayees.some(r => (COMPOSITION[r][k] || 0) > stockDe(k)));
    annonce(`Plus de ${manque.map(k => INGREDIENTS[k].nom.toLowerCase()).join(', ')} : ${rayees.map(r => RECETTES[r].nom).join(', ')} rayée${rayees.length > 1 ? 's' : ''} de l’ardoise.`);
  }
  return total ? italie / total : 0;
}
function rend(rec) { for (const [k, n] of Object.entries(COMPOSITION[rec] || {})) reserve()[k].maison += n; }
function signaleReserveVide() {
  if (performance.now() - derniereAlerteVide < 30000) return;
  derniereAlerteVide = performance.now();
  annonce('La réserve est vide : plus aucune pizza possible. Carnet › Réserve pour des courses d’urgence.');
}

const enUrgence = () => S.vus.encaisse && restaurantOuvert();
const remiseActive = lot => S.credit?.du > 0 ? 0 : lot.remise;   // pas de remise tant qu'on doit de l'argent à l'épicier
function prixLot(k, lot, gamme = S.gamme, urgence = enUrgence()) {
  return arrondiF(INGREDIENTS[k].prix * GAMMES[gamme].coef * lot.n * (1 - (urgence ? 0 : remiseActive(lot))) * (urgence ? MAJORATION_URGENCE : 1));
}
const creditPossible = () => (S.credit?.fois || 0) < CREDITS_MAX;
function paie(prix) {   // comptant, ou à crédit chez l'épicier ; false si impossible
  if (S.argent >= prix) { S.argent -= prix; journee().courses += prix; return true; }
  if (!creditPossible()) return false;
  S.credit.du = arrondiF(S.credit.du + prix * (1 + INTERET_CREDIT)); S.credit.fois++;
  annonce(`L’épicier met ${francs(prix)} sur l’ardoise (${S.credit.fois}/${CREDITS_MAX}). Il faudra rendre 10 % de plus.`);
  return true;
}
function range(k, n, gamme) { reserve()[k][gamme] += n; }
function acheteIngredient(k, lot, gamme = S.gamme) {
  if (stockDe(k) + lot.n > PLACE_RESERVE) return false;
  if (enUrgence()) return courseUrgence(k, gamme);
  if (!paie(prixLot(k, lot, gamme, false))) return false;
  range(k, lot.n, gamme); son('caisse', .25); sauve();
  return true;
}
function courseUrgence(k, gamme = S.gamme) {
  if (S.urgence) return false;
  if (!paie(prixLot(k, LOTS[0], gamme, true))) return false;
  const qui = equipe.find(e => metier(e) === 'commis' && !e.tient) || equipe.find(e => metier(e) === 'serveuse' && !e.tient) || equipe.find(e => !e.tient && !e.fin);
  S.urgence = { k, n: LOTS[0].n, gamme, reste: qui ? DUREE_COURSE : DUREE_LIVREUR, qui: qui?.nom || null };
  if (qui) { enCourse = qui; equipe = equipe.filter(e => e !== qui); if (qui.poste && POSTES[qui.poste]) qui.poste = null; }
  annonce(qui ? `${NOM_AFF[qui.nom] || qui.nom} file chez l’épicier : ${INGREDIENTS[k].nom.toLowerCase()} en urgence. Son poste reste vide.`
    : `Le livreur de l’épicier apportera ${INGREDIENTS[k].nom.toLowerCase()} dans un moment.`);
  son('clochette', .3); sauve();
  return true;
}
function majReserve(dt) {
  const u = S.urgence;
  if (!u) return;
  u.reste -= dt;
  if (u.reste > 0) return;
  range(u.k, u.n, u.gamme);
  if (enCourse && equipe.some(e => e.nom === enCourse.nom)) enCourse = null;   // déjà revenu (changement de restaurant)
  if (enCourse) { Object.assign(enCourse, { x: PORTE.x, y: SEUIL_RUE - 40, chemin: null, pause: 0 }); equipe.push(enCourse); }
  annonce(`${INGREDIENTS[u.k].nom} livrée${enCourse ? ' : ' + (NOM_AFF[enCourse.nom] || enCourse.nom) + ' reprend son poste' : ''}.`);
  enCourse = null; S.urgence = null; sauve();
}
function besoinsCommeHier() {   // de quoi refaire la consommation d'hier (au moins 30 portions des bases), par lots de 10
  const hier = S.hier || {};
  return Object.fromEntries(Object.keys(INGREDIENTS).map(k => {
    const vise = Math.max(hier[k] || 0, ['farine', 'sauce', 'mozzarella'].includes(k) ? 30 : 10);
    const manque = Math.max(0, Math.min(vise, PLACE_RESERVE) - stockDe(k));
    return [k, Math.ceil(manque / 10) * 10];
  }).filter(([, n]) => n > 0));
}
const lotPour = n => n >= 100 ? LOTS[2] : n >= 50 ? LOTS[1] : LOTS[0];
const prixCommeHier = () => arrondiF(Object.entries(besoinsCommeHier()).reduce((s, [k, n]) => s + prixLot(k, { n, remise: lotPour(n).remise }, S.gamme, false), 0));
function commeHier() {
  if (enUrgence()) return false;
  const prix = prixCommeHier();
  if (!prix || !paie(prix)) return false;
  for (const [k, n] of Object.entries(besoinsCommeHier())) range(k, n, S.gamme);
  son('caisse', .3); sauve();
  return true;
}

function rendReserve(liste) {
  reserve();
  const urgence = enUrgence();
  const tete = articleGestion(liste, urgence ? 'En plein service' : 'Restaurant fermé',
    urgence ? `Une course d’urgence : 10 portions à +30 %, sans remise. ${S.urgence ? 'Une course est déjà partie.' : 'Quelqu’un quitte son poste le temps d’y aller.'}`
      : 'Le garçon de l’épicier livre tout de suite. Les gros lots se négocient.');
  for (const [g, gm] of Object.entries(GAMMES)) {
    const choisie = S.gamme === g;
    const b = boutonCarnet((choisie ? '✓ ' : '') + gm.nom + (g === 'italie' ? ' · +60 %' : ''), () => { S.gamme = g; sauve(); rendCarnet(); });
    b.setAttribute('aria-pressed', String(choisie)); if (!choisie) b.style.opacity = '.55'; tete.append(b);
  }
  if (S.credit.du > 0 || S.credit.fois) {
    articleGestion(liste, 'Ardoise chez l’épicier', `Tu lui dois ${francs(S.credit.du)} (crédit ${S.credit.fois}/${CREDITS_MAX}). Remboursé le soir, au bilan. Pas de remise tant que l’ardoise court.`);
  }
  if (!urgence) {
    const prix = prixCommeHier(), d = articleGestion(liste, 'Compléter comme hier', prix ? Object.entries(besoinsCommeHier()).map(([k, n]) => `${INGREDIENTS[k].nom} ${n}`).join(' · ') : 'La réserve est déjà pleine pour une journée comme hier.');
    d.append(boutonCarnet(prix ? `Commander · ${francs(prix)}` : 'Rien à commander', commeHierEtRend, !prix || (S.argent < prix && !creditPossible())));
  }
  for (const [k, ing] of Object.entries(INGREDIENTS)) {
    const r = reserve()[k], n = stockDe(k);
    const d = articleGestion(liste, ing.nom, `${n} portion${n > 1 ? 's' : ''}${r.italie ? ` (dont ${r.italie} d’Italie)` : ''} · ${francs(ing.prix * GAMMES[S.gamme].coef)} la portion`);
    const lots = urgence ? [LOTS[0]] : LOTS;
    for (const lot of lots) {
      const prix = prixLot(k, lot), plein = n + lot.n > PLACE_RESERVE, remise = !urgence && remiseActive(lot);
      const credit = S.argent < prix;
      d.append(boutonCarnet(`+${lot.n} · ${francs(prix)}${remise ? ` (−${lot.remise * 100} %)` : ''}${credit && creditPossible() ? ' à crédit' : ''}`,
        () => { if (acheteIngredient(k, lot)) rendCarnet(); }, plein || (urgence && !!S.urgence) || (credit && !creditPossible())));
    }
  }
}
function commeHierEtRend() { if (commeHier()) rendCarnet(); }

function pilReserve() {   // le pilote automatique (tests) refait ses courses
  if (S.urgence) return;
  const bas = Object.keys(INGREDIENTS).find(k => stockDe(k) < 12);
  if (!bas) return;
  if (enUrgence()) courseUrgence(bas, 'maison'); else acheteIngredient(bas, LOTS[1], 'maison');
}
