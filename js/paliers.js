'use strict';
// Les systèmes arrivent un par un, au fil des chapitres (décision de Samuel, 11 déc. : « débloquer les systèmes progressivement »).
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.
// Chapitre 1 : la réserve se fait toute seule (Pietro livre « comme hier » le matin et l'après-midi, et dépanne en service).
// Chapitre 2 : les courses à la main (lots, crédit, urgence), puis les prix réglables.
// Chapitre 3 : la gamme importée, la pizza à la mode, les arrivages et pénuries, le gestionnaire de réserve.
// Au plus un nouveau système par matin, chacun avec sa carte. Un système ouvert le reste, même après une rechute.

const SYSTEMES = [
  { id: 'courses', chapitre: 2 },
  { id: 'prix', chapitre: 2 },
  { id: 'gamme', chapitre: 3 },
  { id: 'mode', chapitre: 3 },
  { id: 'marche', chapitre: 3 },
  { id: 'gestionnaire', chapitre: 3 },
];
Object.assign(CARTES, {
  sys_courses: { sur: 'Chapitre 2 · Nouveau', titre: 'Tes courses, toi-même', perso: 'marco',
    texte: 'Pietro te passe la main. Chez Giuseppe, ou auprès de Pietro près de la porte : les gros lots coûtent moins, « Compléter comme hier » refait tout d’un coup, et l’ardoise dépanne. En plein service : Carnet › Réserve.' },
  sys_prix: { sur: 'Chapitre 2 · Nouveau', titre: 'Tes prix', perso: 'marco',
    texte: 'Le prix de chaque pizza est à toi maintenant : Carnet › Carte, boutons « − 50 c » et « + 50 c ». Le prix de départ est celui du quartier, et on ne s’en écarte pas beaucoup : la Margherita à 3 F se vend entre 2,50 F et 3,50 F. Plus cher, chaque pizza rapporte plus, mais il vient moins de monde et on la choisit moins. Moins cher, la salle se remplit, mais chaque pizza rapporte moins.' },
  sys_gamme: { sur: 'Chapitre 3 · Nouveau', titre: 'Importé d’Italie', perso: 'marco',
    texte: 'Giuseppe propose maintenant ses produits d’Italie, 60 % plus chers. Une pizza faite avec eux rapporte jusqu’à 50 centimes de pourboire en plus.' },
  sys_mode: { sur: 'Chapitre 3 · Nouveau', titre: 'La pizza à la mode', perso: 'marco',
    texte: 'Chaque semaine, une pizza fait parler tout Paris du mercredi au vendredi : à la carte, elle attire trois fois plus et fait venir du monde. Ensuite, on s’en lasse deux jours. Giuseppe et les clients te diront laquelle.' },
  sys_marche: { sur: 'Chapitre 3 · Nouveau', titre: 'Arrivages et pénuries', perso: 'marco',
    texte: 'Le prix d’un ingrédient bouge parfois pendant trois jours : un gros arrivage le fait baisser, une pénurie le fait monter. Giuseppe l’annonce à sa boutique : c’est le moment d’acheter gros, ou d’attendre.' },
  sys_gestionnaire: { sur: 'Chapitre 3 · Nouveau', titre: 'Quelqu’un pour la réserve', perso: 'marco',
    texte: 'Derrière le rideau de la trattoria, un bureau attend un gestionnaire. Il fera les courses chaque matin à ta place. Trois candidats se présentent : à toi de choisir.' },
});

function systemesOuverts() {
  if (!S.systemes) {   // anciennes parties : tout ce que leur chapitre a déjà ouvert, sans carte
    const ch = S.chapitre || 1;
    S.systemes = Object.fromEntries(SYSTEMES.filter(s => s.chapitre <= ch && (S.jour || 1) > 1).map(s => [s.id, S.jour || 1]));
  }
  return S.systemes;
}
// ?tout ouvre tout ; les sauvegardes d'essai (?essai-quartier) aussi, sauf avec ?paliers
const systeme = id => P.has('tout') || (ESSAI_QUARTIER && !P.has('paliers')) || !!systemesOuverts()[id];
const reserveAuto = () => !systeme('courses');

// Le matin : au plus un système nouveau, dans l'ordre, si le chapitre est atteint (appelé par nouveauJour)
function systemeDuMatin() {
  const ouverts = systemesOuverts(), ch = S.chapitre || 1;
  const s = SYSTEMES.find(x => x.chapitre <= ch && !ouverts[x.id]);
  if (!s) return;
  ouverts[s.id] = S.jour || 1;
  sauve();
  carte('sys_' + s.id);
}

// ---------------- chapitre 1 : Pietro fait la réserve ----------------
// Il refait la réserve « comme hier » au début du temps libre (matin et après-midi), avec ce que la caisse peut payer,
// et dépanne en plein service : quand un ingrédient tombe bas, il en apporte 20 portions au prix normal (60 s).
const LIVRAISON_PIETRO = 20, SEUIL_PIETRO = 6;
function livraisonPietro() {   // les deux maisons, s'il y en a deux : la boutique d'ici d'abord
  if (!reserveAuto() || !S.vus.encaisse) return '';
  const ici = livraisonIci(), autre = autreRestaurant();
  let la = '';
  if (autre) { la = chezMaison(autre, livraisonIci); sauveAutre(autre); }
  sauve();
  return [ici, la && (autre.id === 'trattoria' ? 'À la trattoria · ' : 'Au boui-boui · ') + la].filter(Boolean).join(' ');
}
function livraisonIci() {
  const pris = [];
  let total = 0;
  for (const [k, n] of Object.entries(besoinsCommeHier())) {
    let q = n;
    while (q > 0 && prixLot(k, { n: q, remise: lotPour(q).remise }, 'maison') > S.argent) q -= 10;
    if (q <= 0) continue;
    const prix = prixLot(k, { n: q, remise: lotPour(q).remise }, 'maison');
    S.argent -= prix; journee().courses = arrondiF((journee().courses || 0) + prix); total += prix;
    range(k, q, 'maison'); pris.push(`${INGREDIENTS[k].nom.toLowerCase()} ${q}`);
  }
  if (!pris.length) return '';
  return `Pietro a refait la réserve (${pris.join(', ')}) : ${francs(arrondiF(total))}.`;
}
function depannagePietro() {   // appelé à chaque image pendant le service (majReserve)
  if (!reserveAuto() || S.urgence || !enUrgence()) return;
  const k = Object.keys(INGREDIENTS).find(k => stockDe(k) < SEUIL_PIETRO && carteActive().some(r => COMPOSITION[r]?.[k]));
  if (!k) return;
  const prix = prixLot(k, { n: LIVRAISON_PIETRO, remise: 0 }, 'maison');
  if (S.argent < prix) return;
  S.argent -= prix; journee().courses = arrondiF((journee().courses || 0) + prix);
  S.urgence = { k, n: LIVRAISON_PIETRO, gamme: 'maison', reste: DUREE_LIVREUR, qui: null };
  annonce(`Il reste peu de ${INGREDIENTS[k].nom.toLowerCase()} : Pietro court en chercher (${francs(prix)}).`);
  sauve();
}
function rendPietroAuto(liste) {   // la boutique, au chapitre 1 : rien à choisir
  const n = Object.keys(INGREDIENTS).map(k => `${INGREDIENTS[k].nom} ${stockDe(k)}`).join(' · ');
  articleGestion(liste, boutique === 'Pietro' ? 'Pietro s’occupe de tout' : 'Giuseppe s’occupe de tout',
    `Pietro refait ta réserve chaque matin et chaque après-midi, comme la veille, et paie avec ta caisse. En plein service, il court chercher ce qui manque. Plus tard, tu feras tes courses toi-même. En réserve : ${n}.`);
}
