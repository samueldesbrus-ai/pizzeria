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
let enCourse = null, derniereAlerteVide = -1e9, boutique = null, creditAccepte = false;

function reserve() {
  S.reserve ||= Object.fromEntries(Object.entries(COLIS_MAMMA).map(([k, n]) => [k, { maison: n, italie: 0 }]));
  S.gamme ||= 'maison';
  S.credit ||= { du: 0, fois: 0 };
  return S.reserve;
}
const stockDe = k => { const r = reserve()[k]; return r.maison + r.italie; };
const faisable = rec => Object.entries(COMPOSITION[rec] || {}).every(([k, n]) => stockDe(k) >= n);
const carteServie = () => carteActive().filter(faisable);
const coutMatiere = rec => arrondiF(Object.entries(COMPOSITION[rec] || {}).reduce((s, [k, n]) => s + INGREDIENTS[k].prix * coefMarche(k) * n, 0));
const bonusQualite = c => c.qualite ? arrondiF(.5 * c.qualite) : 0;   // tout importé d'Italie : jusqu'à 50 centimes de pourboire en plus

function consomme(rec) {   // à la commande ; rend la part d'ingrédients importés d'Italie (0 à 1)
  const avant = carteServie();
  let total = 0, italie = 0;
  const j = journee();
  for (const [k, n] of Object.entries(COMPOSITION[rec] || {})) {
    const r = reserve()[k], deItalie = Math.min(n, r.italie);
    r.italie -= deItalie; r.maison -= n - deItalie;
    total += n; italie += deItalie;
    j.conso[k] = (j.conso[k] || 0) + n; noteConso(k, n);
  }
  const rayees = avant.filter(k => !faisable(k));
  if (rayees.length) {
    if (typeof signaleRuptureRue === 'function') signaleRuptureRue();   // Saïd propose son dépannage
    const manque = Object.keys(INGREDIENTS).filter(k => rayees.some(r => (COMPOSITION[r][k] || 0) > stockDe(k)));
    annonce(`Plus de ${manque.map(k => INGREDIENTS[k].nom.toLowerCase()).join(', ')} : ${rayees.map(r => RECETTES[r].nom).join(', ')} rayée${rayees.length > 1 ? 's' : ''} de l’ardoise.`);
  }
  return total ? italie / total : 0;
}
function rend(rec) { for (const [k, n] of Object.entries(COMPOSITION[rec] || {})) reserve()[k].maison += n; }
function signaleReserveVide() {
  if (performance.now() - derniereAlerteVide < 30000) return;
  derniereAlerteVide = performance.now();
  annonce('La réserve est vide : plus aucune pizza possible. Va chez l’épicier, ou envoie quelqu’un (Carnet › Réserve).');
}

const enUrgence = () => S.vus.encaisse && restaurantOuvert();
const remiseActive = lot => S.credit?.du > 0 ? 0 : lot.remise;   // pas de remise tant qu'on doit de l'argent à l'épicier
function prixLot(k, lot, gamme = S.gamme, urgence = false) {
  return arrondiF(INGREDIENTS[k].prix * coefMarche(k) * coefGamme(k, gamme) * lot.n * (1 - (urgence ? 0 : remiseActive(lot))) * (urgence ? MAJORATION_URGENCE : 1));
}
const coefGamme = (k, gamme) => typeof coefGammeRue === 'function' ? coefGammeRue(k, gamme) : GAMMES[gamme].coef;   // la mozzarella de Carmela (js/commercants.js)
const creditPossible = () => (S.credit?.fois || 0) < CREDITS_MAX && !(typeof mozzaCarmela === 'function' && mozzaCarmela());   // Giuseppe ne fait plus crédit à qui achète chez la Sicilienne
function paie(prix) {   // comptant, ou sur l'ardoise si l'épicier a accepté de faire crédit pendant cette visite
  if (S.argent >= prix) { S.argent -= prix; journee().courses += prix; return true; }
  if (!creditAccepte) return false;
  S.credit.du = arrondiF(S.credit.du + prix * (1 + INTERET_CREDIT));
  annonce(`${francs(prix)} sur l’ardoise de l’épicier. À rendre avec 10 % de plus.`);
  return true;
}
function accepteCredit() {   // Giuseppe accepte de faire crédit pour cette visite : une des deux fois
  if (!creditPossible()) return false;
  creditAccepte = true; S.credit.fois++; sauve();
  return true;
}
function range(k, n, gamme) { reserve()[k][gamme] += n; }
function acheteIngredient(k, lot, gamme = S.gamme) {   // en personne, chez l'épicier : prix normal, lots négociés
  if (stockDe(k) + lot.n > placeReserve()) return false;
  if (!paie(prixLot(k, lot, gamme, false))) return false;
  range(k, lot.n, gamme); son('caisse', .25); sauve();
  return true;
}
function courseUrgence(k, gamme = S.gamme) {
  if (S.urgence) return false;
  if (!paie(prixLot(k, LOTS[0], gamme, true))) return false;
  const qui = equipe.find(e => metier(e) === 'commis' && !e.tient) || equipe.find(e => metier(e) === 'serveuse' && !e.tient) || equipe.find(e => !e.tient && !e.fin);
  S.urgence = { k, n: LOTS[0].n, gamme, reste: qui ? DUREE_COURSE : DUREE_LIVREUR, qui: qui?.nom || null };
  if (qui) {   // il sort par la porte (on le voit partir), son poste reste vide
    enCourse = qui; equipe = equipe.filter(e => e !== qui); qui.poste = null; qui.travail = null;
    const c = { nom: qui.nom, x: qui.x, y: qui.y, dir: 4, pas: 0, etat: 'sort', t: 0, attente: 0, employe: true }; sortie(c); clients.push(c);
  }
  annonce(qui ? `${NOM_AFF[qui.nom] || qui.nom} file chez l’épicier : ${INGREDIENTS[k].nom.toLowerCase()} en urgence. Son poste reste vide.`
    : `Le livreur de l’épicier apportera ${INGREDIENTS[k].nom.toLowerCase()} dans un moment.`);
  son('clochette', .3); sauve();
  return true;
}
function majReserve(dt) {
  depannagePietro();   // chapitre 1 : Pietro dépanne tout seul (js/paliers.js)
  const u = S.urgence;
  if (!u) return;
  u.reste -= dt;
  if (u.reste > 0) return;
  range(u.k, u.n, u.gamme);
  if (enCourse && !equipe.some(e => e.nom === enCourse.nom)) revientDeCourse(enCourse);   // déjà revenu par une embauche : pas de doublon
  annonce(`${INGREDIENTS[u.k].nom} livrée${enCourse ? ' : ' + (NOM_AFF[enCourse.nom] || enCourse.nom) + ' reprend son poste' : ''}.`);
  enCourse = null; S.urgence = null; sauve();
}
// Retour de course (retour de Samuel, 13 déc. : le commis restait coincé à la porte) : il repasse la porte depuis le trottoir
// et repart vers son poste ; son ancien but (cibleK) est oublié, sinon son chemin n'était jamais recalculé.
function revientDeCourse(a) {
  const dehors = { x: PORTE.x, y: SEUIL_RUE + 30 };
  Object.assign(a, { x: dehors.x, y: dehors.y, chemin: null, cibleK: null, butService: null, retraitPate: null, poste: null, travail: null, pause: 0, tient: null, dir: 4 });
  clients = clients.filter(c => !(c.employe && c.nom === a.nom));   // pas encore tout à fait sorti : pas de sosie
  equipe.push(a);
}
function besoinsCommeHier() {   // de quoi refaire la consommation d'hier (au moins 30 portions des bases), par lots de 10
  const hier = S.hier || {};
  return Object.fromEntries(Object.keys(INGREDIENTS).map(k => {
    const vise = Math.max(hier[k] || 0, ['farine', 'sauce', 'mozzarella'].includes(k) ? 30 : 10);
    const manque = Math.max(0, Math.min(vise, placeReserve()) - stockDe(k));
    return [k, Math.ceil(manque / 10) * 10];
  }).filter(([, n]) => n > 0));
}
const lotPour = n => n >= 100 ? LOTS[2] : n >= 50 ? LOTS[1] : LOTS[0];
const prixCommeHier = () => arrondiF(Object.entries(besoinsCommeHier()).reduce((s, [k, n]) => s + prixLot(k, { n, remise: lotPour(n).remise }, S.gamme, false), 0));
function commeHier() {
  const prix = prixCommeHier();
  if (!prix || !paie(prix)) return false;
  for (const [k, n] of Object.entries(besoinsCommeHier())) range(k, n, S.gamme);
  son('caisse', .3); sauve();
  return true;
}

// Les achats se font en personne (décision de Samuel) : Giuseppe et sa charrette dans la rue,
// ou Pietro, son garçon, qui passe au restaurant pendant le temps libre tant que la rue n'est pas ouverte.
const PIETRO = { x: 600, y: 1470 };
const pietroPresent = () => !quartierPret() && !trattoriaFermee() && S.vus.encaisse && !!momentDuJour() && !momentDuJour().ouvert && !soir;
const marchandProche = () => pietroPresent() && dist(heros, PIETRO) < 150 ? 'Pietro' : null;
charge('livreur');
function ouvreBoutique(nom) {
  boutique = nom; creditAccepte = false; ongletCarnet = 'reserve';
  ouvreCarnet();
}
function quitteBoutique() { boutique = null; creditAccepte = false; carnetEl.querySelector('#titre-carnet').textContent = 'Carnet du patron'; }

function ligneStock(liste, k) {
  const r = reserve()[k], n = stockDe(k), ing = INGREDIENTS[k];
  return articleGestion(liste, ing.nom, `${n} portion${n > 1 ? 's' : ''}${r.italie ? ` (dont ${r.italie} d’Italie)` : ''} · ${francs(ing.prix * GAMMES[S.gamme].coef)} la portion`);
}
function rendBoutique(liste) {   // chez l'épicier : on voit la caisse baisser à chaque achat
  reserve();
  carnetEl.querySelector('#titre-carnet').textContent = boutique === 'Pietro' ? 'Pietro, le garçon de l’épicier' : 'Chez Giuseppe, épicier';
  const tete = articleGestion(liste, `Dans ta caisse : ${francs(Math.floor(S.argent * 20) / 20)}`,
    (salairesDuSoir() ? `Garde ${francs(salairesDuSoir())} pour les salaires de ce soir. ` : '') + (reserveAuto() ? '' : 'Les gros lots se négocient.'));
  tete.classList.add('sous-carnet');
  if (reserveAuto()) { rendPietroAuto(liste); return; }   // chapitre 1 : rien à choisir (js/paliers.js)
  if (boutique !== 'Pietro') for (const n of nouvellesGiuseppe()) articleGestion(liste, 'Giuseppe', `« ${n} »`).classList.add('sous-carnet');
  if (systeme('gamme')) for (const [g, gm] of Object.entries(GAMMES)) {
    const b = boutonCarnet(gm.nom + (g === 'italie' ? ' · +60 %' : ''), () => { S.gamme = g; sauve(); rendCarnet(); });
    b.setAttribute('aria-pressed', String(S.gamme === g)); tete.append(b);
  }
  const ardoise = articleGestion(liste, 'L’ardoise', creditAccepte ? `${boutique} te fait crédit aujourd’hui : ce qui dépasse ta caisse va sur l’ardoise (+10 %). Tu lui dois ${francs(S.credit.du)}.`
    : S.credit.du > 0 ? `Tu lui dois ${francs(S.credit.du)} (crédit ${S.credit.fois}/${CREDITS_MAX}). Remboursé le soir. Pas de remise tant que l’ardoise court.`
    : 'Rien sur l’ardoise.');
  if (!creditAccepte) ardoise.append(boutonCarnet(creditPossible() ? `Demander crédit (${S.credit.fois}/${CREDITS_MAX})` : 'Plus de crédit possible', () => {
    CARTES.credit = { sur: boutique, titre: 'Mettre sur l’ardoise ?', texte: `${boutique === 'Pietro' ? 'Pietro demandera à Giuseppe. ' : ''}Ce que tu achètes au-delà de ta caisse ira sur l’ardoise, à rendre avec 10 % de plus. C’est la fois ${S.credit.fois + 1} sur ${CREDITS_MAX}, et les remises s’arrêtent tant que tu dois.` };
    carte('credit', [{ txt: 'Oui, à crédit', act: () => { accepteCredit(); rendCarnet(); } }, { txt: 'Non merci', act: () => rendCarnet() }], true);
  }, !creditPossible()));
  const prix = prixCommeHier(), d = articleGestion(liste, 'Compléter comme hier', prix ? Object.entries(besoinsCommeHier()).map(([k, n]) => `${INGREDIENTS[k].nom} ${n}`).join(' · ') : 'La réserve est déjà pleine pour une journée comme hier.');
  d.append(boutonCarnet(prix ? (S.argent >= prix || creditAccepte ? `Commander · ${francs(prix)}` : `Il manque ${francs(prix - S.argent)}`) : 'Rien à commander',
    () => { if (commeHier()) rendCarnet(); }, !prix || (S.argent < prix && !creditAccepte)));
  for (const k of Object.keys(INGREDIENTS)) {
    const d = ligneStock(liste, k), n = stockDe(k);
    for (const lot of LOTS) {
      const prix = prixLot(k, lot), remise = remiseActive(lot), manque = S.argent < prix;
      d.append(boutonCarnet(`+${lot.n} · ${francs(prix)}${remise ? ` (−${lot.remise * 100} %)` : ''}${manque && creditAccepte ? ' sur l’ardoise' : ''}`,
        () => { if (acheteIngredient(k, lot)) rendCarnet(); }, n + lot.n > placeReserve() || (manque && !creditAccepte)));
    }
  }
}
function rendReserve(liste) {   // le carnet : on consulte la réserve ; en plein service, on envoie quelqu'un en urgence
  reserve();
  rendGestionnaire(liste);
  const urgence = enUrgence() && systeme('courses');
  articleGestion(liste, urgence ? 'En plein service' : 'Les courses se font chez l’épicier',
    urgence ? `Il manque quelque chose ? Envoie quelqu’un : 10 portions à +30 %, sans remise. ${S.urgence ? 'Une course est déjà partie.' : 'Son poste reste vide le temps d’y aller.'}`
      : reserveAuto() ? 'Pietro, le garçon de l’épicier, refait ta réserve chaque matin et chaque après-midi, et dépanne en plein service.' : quartierPret() ? 'Va voir Giuseppe et sa charrette, dans la rue, près de la Trattoria.' : 'Pietro, le garçon de l’épicier, passe au restaurant le matin et l’après-midi.');
  if (S.credit.du > 0) articleGestion(liste, 'Ardoise chez l’épicier', `Tu lui dois ${francs(S.credit.du)}. Remboursé le soir, au bilan.`);
  for (const k of Object.keys(INGREDIENTS)) {
    const d = ligneStock(liste, k);
    if (!urgence) continue;
    const prix = prixLot(k, LOTS[0], S.gamme, true);
    d.append(boutonCarnet(S.argent >= prix ? `Urgence · +10 · ${francs(prix)}` : `Urgence · il manque ${francs(prix - S.argent)}`,
      () => { if (courseUrgence(k)) rendCarnet(); }, !!S.urgence || S.argent < prix || stockDe(k) + 10 > placeReserve()));
  }
}

function pilReserve() {   // le pilote automatique (tests) refait ses courses
  if (S.urgence || reserveAuto()) return;
  const bas = Object.keys(INGREDIENTS).find(k => stockDe(k) < 12);
  if (!bas) return;
  if (enUrgence()) courseUrgence(bas, 'maison'); else acheteIngredient(bas, LOTS[1], "maison");
}
