'use strict';
// Le gestionnaire de la réserve (décision de Samuel, 11 déc.) : derrière le rideau de la trattoria, quelqu'un à embaucher
// qui refait les stocks chaque matin, conseille, négocie et range. Trois candidats, chacun avec sa force et sa faiblesse.

const GESTIONNAIRES = {
  firmin: {
    nom: 'Firmin', titre: 'Le vieux comptable des Halles', salaire: 18, place: 60, remise: .1,
    force: 'Connaît tout le monde aux Halles : il négocie dur et achète gros les jours d’arrivage.',
    faiblesse: 'Grincheux et cher. Le lundi, il fait la grasse matinée : pas de courses.',
    erreur: 0, marche: true, absent: j => dateDuJour(j).getDay() === 1,
    mots: ['Giuseppe m’a fait un prix. On se connaît depuis 1938.', 'Aux Halles, on ne se laisse pas voler.', 'J’ai pris un peu plus : c’était donné.'],
  },
  paolo: {
    nom: 'Paolo', titre: 'Le petit frère de Giulia', salaire: 9, place: 20, remise: 0,
    force: 'Ne coûte presque rien, plein d’entrain ; Giulia est contente de le voir travailler avec Marco.',
    faiblesse: 'Pas d’expérience : il se trompe dans les quantités, surtout au début. Il apprend avec les jours.',
    erreur: .45, marche: false, apprend: true,
    mots: ['J’ai tout noté ! Enfin, presque tout.', 'Giuseppe m’a donné un bonbon.', 'Giulia dit que je dois être sérieux.'],
  },
  odette: {
    nom: 'Odette', titre: 'La jeune femme de l’école de commerce', salaire: 16, place: 40, remise: .05,
    force: 'Rigoureuse : elle prévoit au plus juste, avec la pizza à la mode et le temps qu’il fera. Jamais de rupture.',
    faiblesse: 'Raide avec l’équipe, et elle refuse toute marchandise sans facture.',
    erreur: 0, marche: true, prevoit: true,
    mots: ['Tout est dans le cahier, monsieur Marco.', 'J’ai prévu la pluie : il viendra du monde.', 'Pas de facture, pas de marchandise.'],
  },
};
const gestionnaire = () => S.gestionnaire ? GESTIONNAIRES[S.gestionnaire.qui] : null;
const placeReserve = () => PLACE_RESERVE + (gestionnaire()?.place || 0);
const remiseGestionnaire = () => gestionnaire()?.remise || 0;
const reserveTrattoria = () => RESTAURANT === 'trattoria';   // la réserve est derrière le rideau de la trattoria

function engageGestionnaire(qui) {
  S.gestionnaire = { qui, depuis: S.jour || 1, jours: 0 };
  sauve();
  annonce(`${GESTIONNAIRES[qui].nom} s’installe dans la réserve, derrière le rideau. Il fera les courses demain matin.`.replace('Il fera', qui === 'firmin' || qui === 'paolo' ? 'Il fera' : 'Elle fera'));
}
function congedieGestionnaire() { delete S.gestionnaire; sauve(); }

// Ce qu'il faut avoir en réserve ce matin : la consommation d'hier, un peu plus, et (s'il prévoit) la mode et la météo
function besoinsDuMatin(g) {
  const hier = S.hier || {}, mode = modeDuJour(), marche = marcheDuJour();
  const facteur = g.prevoit ? affluence() * 1.15 : 1.3;
  return Object.fromEntries(Object.keys(INGREDIENTS).map(k => {
    let vise = Math.max((hier[k] || 0) * facteur, ['farine', 'sauce', 'mozzarella'].includes(k) ? 30 : 10);
    if (g.prevoit && mode?.etat === 'vogue' && COMPOSITION[mode.k]?.[k]) vise *= 1.4;
    if (g.marche && marche?.k === k) vise *= marche.coef < 1 ? 1.8 : .7;   // il achète gros pendant l'arrivage, juste ce qu'il faut pendant la pénurie
    if (g.erreur) {
      const e = g.erreur * (g.apprend ? Math.max(.25, 1 - (S.gestionnaire.jours || 0) / 20) : 1);
      vise *= 1 + (Math.random() * 2 - 1) * e;
    }
    const manque = Math.max(0, Math.min(vise, placeReserve()) - stockDe(k));
    return [k, Math.round(manque / 10) * 10];
  }).filter(([, n]) => n > 0));
}

// Le matin : il fait les courses lui-même, au meilleur lot, sans toucher à l'argent des salaires du soir
function coursesDuGestionnaire() {
  const g = gestionnaire(); if (!g || !reserveTrattoria()) return null;
  S.gestionnaire.jours = (S.gestionnaire.jours || 0) + 1;
  if (g.absent?.(S.jour)) return `${g.nom} n’est pas venu ce matin. Pas de courses aujourd’hui.`;
  const garde = salairesDuSoir() + (S.loyerRetard || 0);
  let depense = 0; const pris = [];
  for (const [k, n] of Object.entries(besoinsDuMatin(g))) {
    const lot = { n, remise: Math.min(.35, lotPour(n).remise + remiseGestionnaire()) };
    const prix = prixLot(k, lot, S.gamme, false);
    if (S.argent - prix < garde) continue;
    S.argent -= prix; depense += prix; range(k, n, S.gamme); pris.push(`${INGREDIENTS[k].nom.toLowerCase()} ${n}`);
    journee().courses = arrondiF((journee().courses || 0) + prix);
  }
  sauve();
  if (!pris.length) return `${g.nom} : « Rien à acheter, ou pas de quoi. On garde l’argent des salaires. »`;
  return `${g.nom} a fait les courses : ${pris.join(', ')} · − ${francs(arrondiF(depense))}. « ${replique(g.mots)} »`;
}

// Le conseil du jour (carnet › Réserve)
function conseilGestionnaire() {
  const g = gestionnaire(); if (!g) return null;
  const l = [], mk = marcheDuJour(), mo = modeDuJour();
  if (mk) l.push(mk.coef > 1 ? `${INGREDIENTS[mk.k].nom} : pénurie, j’en prends le moins possible.` : `${INGREDIENTS[mk.k].nom} : arrivage, c’est le moment d’en prendre.`);
  if (mo?.etat === 'vogue') l.push(`La ${RECETTES[mo.k].nom} est à la mode : ${S.carte?.[mo.k] ? 'gardez-la à la carte.' : 'mettez-la à la carte !'}`);
  const bas = Object.keys(INGREDIENTS).filter(k => stockDe(k) < 15);
  if (bas.length) l.push(`Bientôt plus de ${bas.map(k => INGREDIENTS[k].nom.toLowerCase()).join(', ')}.`);
  if (!l.length) l.push('Tout est en ordre.');
  return `${g.nom} : « ${l.join(' ')} »`;
}

// Carnet › Réserve : engager, ou lire le conseil
function rendGestionnaire(liste) {
  if (!reserveTrattoria()) return;
  const g = gestionnaire();
  if (g) {
    const d = articleGestion(liste, `${g.nom} · ${g.titre}`, `${conseilGestionnaire()} Salaire : ${francs(g.salaire)} par soir. Réserve : ${placeReserve()} portions par ingrédient.`);
    d.append(boutonCarnet('Le congédier', () => { congedieGestionnaire(); rendCarnet(); }));
    return;
  }
  if (!systeme('gestionnaire')) return;   // les candidats viennent au chapitre 3 (js/paliers.js)
  articleGestion(liste, 'La réserve, derrière le rideau', 'Un gestionnaire referait les stocks chaque matin, te conseillerait et négocierait chez Giuseppe. Trois candidats se présentent :');
  for (const [qui, c] of Object.entries(GESTIONNAIRES)) {
    const d = articleGestion(liste, `${c.nom} · ${c.titre}`, `+ ${c.force} − ${c.faiblesse} Salaire : ${francs(c.salaire)} par soir.`);
    d.append(boutonCarnet('L’engager', () => { engageGestionnaire(qui); rendCarnet(); }));
  }
}
