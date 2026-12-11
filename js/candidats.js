'use strict';
// Les nouveaux candidats à l'embauche (doc de l'histoire, « Nouveaux candidats à l'embauche », validé par Samuel le 11 déc.)
// Dix personnes de plus, pour que les deux maisons aient chacune une équipe complète. Elles se présentent le matin
// où Marco a la trattoria (carte « On frappe à la porte ») ; avant, le carnet ne propose que les dix premiers.
// Chiffres « à régler » du doc en attendant l'Économie (tableau ligne 37).
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

const NOUVEAUX = ['yvette', 'mireille', 'conchita', 'ginette', 'nanard', 'vito', 'henri', 'gennaro', 'mado', 'aldo'];
// encaisser et petrir sont des durées (1 = Marco) : « encaisse ×1,5 plus vite » → 1 / 1,5
Object.assign(ROLES, {
  yvette: { sert: 1, sort: 1, encaisse: 1, v: 400, encaisser: 1, maladroite: 1 / 40 },             // une pizza sur 40 tombe et repart au four
  mireille: { sert: 1, sort: 1, encaisse: 1, v: 330, encaisser: 1 / 1.5, pourboire: .9 },           // pourboires −10 %
  conchita: { sert: 1, sort: 1, encaisse: 1, v: 340, encaisser: 1 },                                // jamais distraite
  ginette: { sert: 1, sort: 1, encaisse: 1, v: 230, encaisser: 1 / 1.3, rep: .05 },                // ★ +0,05 pour la maison où elle travaille
  nanard: { petrit: 1, v: 300, petrir: 1 / 1.6, distraitHors: .3 },                                // s'endort sur le sac de farine hors service
  vito: { petrit: 1, v: 200, petrir: 1.1, pourboire: 1.1 },                                         // pâte parfaite : pourboires +10 %
  henri: { encaisse: 1, v: 240, encaisser: 1 / 1.6, distrait: .25, fume: 1 },
  gennaro: { enfourne: 1, sort: 1, prendPate: 1, v: 320, distrait: .25, spectacle: 1.15 },          // la salle attend mieux quand il est au four
  mado: { enfourne: 1, sort: 1, prendPate: 1, v: 310, partA: 22 * 60 },                            // à 22 h, ses enfants l'attendent
  aldo: { enfourne: 1, sort: 1, prendPate: 1, v: 250, distrait: .05 },
});
ROLES.lino.annexe = ROLES.aldo.annexe = 1;   // le second four
Object.assign(METIER, { yvette: 'serveuse', mireille: 'serveuse', conchita: 'serveuse', ginette: 'serveuse', nanard: 'commis', vito: 'commis', henri: 'caissier' });
CANDIDATS.serveuse.push('yvette', 'mireille', 'conchita', 'ginette');
CANDIDATS.commis.push('nanard', 'vito');
CANDIDATS.caissier.push('henri');
CANDIDATS.pizzaiolo = ['enzo', 'rosa', 'gennaro', 'mado'];
CANDIDATS.lino = ['lino', 'aldo'];
const PIZZAIOLOS = [...CANDIDATS.pizzaiolo, ...CANDIDATS.lino];
const secondFour = a => !!role(a)?.annexe;
const candidatOuvert = n => !NOUVEAUX.includes(n) || !!S.nouveauxCandidats;

// ---------------- la carte d'embauche ----------------
// Elle ne liste que les candidats libres, chacun avec sa petite phrase.
const METIERS_EMBAUCHE = {
  pizzaiolo: { titre: 'Choisis ton pizzaiolo', texte: 'Il tient le four : il enfourne tes pâtes et pose les pizzas cuites sur la passe.' },
  serveuse: { titre: 'Choisis une serveuse', texte: 'Elle prend les pizzas sur la passe, sert et encaisse quand elle a le temps.' },
  commis: { titre: 'Choisis ton commis', texte: 'Il pétrit la pâte toute la journée.' },
  caissier: { titre: 'Choisis ta caisse', texte: 'Te voilà patron !' },
};
const SUR_LA_CARTE = {
  enzo: 'Enzo est rapide mais tête en l’air.', rosa: 'Rosa est plus lente mais ne laisse rien brûler.',
  giulia: 'Giulia file comme une Vespa mais rêvasse.', lucia: 'Lucia est lente et élégante, ses clients laissent plus.', paulette: 'Paulette fait rire toute la salle, qui patiente mieux.',
  toni: 'Toni est lent mais sérieux.', momo: 'Momo est rapide mais blague avec tout le monde.',
  albert: 'Monsieur Albert encaisse vite.', josette: 'Madame Josette est lente mais arrondit toujours à son avantage (+25 centimes par client).',
  yvette: 'Yvette porte trois assiettes à la fois, et parfois une de trop.',
  mireille: 'Mireille encaisse au vol, mais elle ne sourit pas pour rien.',
  conchita: 'Conchita ne rêvasse jamais. Elle envoie tout à sa mère.',
  ginette: 'Ginette est lente, mais tout le quartier la suit.',
  nanard: 'Nanard pétrit comme une machine. L’après-midi, il s’endort sur le sac de farine.',
  vito: 'Vito a les mains de Naples et les genoux de son âge.',
  henri: 'Monsieur Henri rend la monnaie plus vite que son ombre. Il sort fumer.',
  gennaro: 'Gennaro fait voler la pâte. La salle regarde, et oublie d’attendre.',
  mado: 'Mado n’a jamais rien brûlé. À 22 h, ses enfants l’attendent.',
  aldo: 'Aldo, c’est Lino sans les rêves : lent, mais toujours là.',
};
function carteEmbauche(m, candidats) {   // le texte de la carte : le métier, puis une phrase par candidat libre
  const c = METIERS_EMBAUCHE[m];
  CARTES[m] = { sur: 'Embauche', titre: c.titre, texte: [c.texte, ...candidats.map(n => SUR_LA_CARTE[n]).filter(Boolean)].join(' ') };
}
// Ce qu'ils disent en arrivant (doc : colonne « Embauché »)
const EMBAUCHE_DIT = {
  yvette: 'Je casse peu, je cours vite. Vous ne regretterez pas, patron.',
  mireille: 'Je ne fais pas de sourires. Je fais des additions.',
  conchita: 'Gracias, señor Marco. Je commence quand ?',
  ginette: 'Je vous préviens : je connais tout le monde, et tout le monde me parle.',
  nanard: 'Ma mère dit merci, patron.',
  vito: 'Ton père enfournait avec la main gauche. Toi aussi.',
  henri: 'Rien ne va plus, faites vos pizzas.',
  gennaro: 'Regarde, Marco : la pâte, elle vole.',
  mado: 'Je ne sais pas ce que c’est, votre pizza. Montrez-moi une fois.',
  aldo: 'Lino a dit que vous étiez correct. Lino ne dit jamais ça.',
};
function ditEnArrivant(nom, texte = EMBAUCHE_DIT[nom], attente = 0) {   // une bulle au-dessus de lui, dès qu'il est dans la salle
  const a = equipe.find(e => e.nom === nom);
  if (a && texte) bullesEquipe.push({ qui: a, texte, t: -attente, duree: 3.4 + attente });
}

// ---------------- leur caractère en jeu ----------------
function facteurPourboire() { let f = 1; for (const a of equipe) if (!a.rentre && role(a)?.pourboire) f *= role(a).pourboire; return f; }
function repEquipe(s = S) {   // Ginette : tout le quartier la suit
  return Object.entries(s.equipe || {}).some(([id, n]) => n === 'ginette' && s.achats?.[id]) ? ROLES.ginette.rep : 0;
}
const spectacleFour = () => equipe.find(a => role(a)?.spectacle && a.poste === 'four') ? ROLES.gennaro.spectacle : 1;
const distraction = r => r.distrait || (r.distraitHors && !restaurantOuvert() ? r.distraitHors : 0);
const MOTS_DISTRAITS = {
  lino: ['Une pâte en forme de lune !', 'Où ai-je posé ma toque ?', 'Trois pincées de fantaisie !'],
  henri: ['Je reviens, je vais voir le temps qu’il fait.', 'Juste une, patron.'],
  nanard: ['Zzz…', 'Je dormais pas, je reposais mes yeux.'],
  gennaro: ['Hop ! La pâte vole !', 'Pardon, elle est tombée. On n’a rien vu.'],
};
function laisseTomber(a, c) {   // Yvette : une pizza sur 40 tombe ; la commande repart au four
  if (!role(a)?.maladroite || Math.random() >= role(a).maladroite) return false;
  a.tient = null; libereCommande(c); son('brule', .3);
  bullesEquipe.push({ qui: a, texte: 'Oups. Celle-là, je la paie.', t: 0, duree: 2.6 });
  effets.push({ type: 'texte', txt: 'Une pizza par terre !', x: a.x, y: a.y - 200, t: 0 });
  return true;
}
// La règle « part à » (Mado à 22 h ; Karim, le neveu de Saïd, à 21 h quand il viendra) : il rentre chez lui par la porte,
// il reste payé le soir. true si la règle décide à la place de l'IA.
function rentreChezSoi(a, dt) {
  const r = role(a);
  if (!r?.partA || heureService < r.partA || heureService > 23 * 60 + 30) return false;
  if (a.rentre) return true;
  if (!a.annonceRentre) {
    a.annonceRentre = 1; a.tient = null; a.travail = null; a.poste = null; a.chemin = null;
    if (a.client) libereCommande(a.client);
    bullesEquipe.push({ qui: a, texte: 'Mes enfants m’attendent. Bonne nuit, patron !', t: 0, duree: 2.8 });
  }
  a.tRentre = (a.tRentre || 0) + dt;   // sans chemin jusqu'à la porte, elle s'éclipse quand même
  if (va(a, { x: PORTE.x, y: SEUIL_RUE + 30 }, dt) || a.tRentre > 6) a.rentre = true;
  return true;
}

// ---------------- l'arrivée des nouveaux : « On frappe à la porte » ----------------
const aLaTrattoria = () => fornaceOuverte() && (RESTAURANT === 'trattoria' || autreRestaurant()?.id === 'trattoria');   // inaugurée (js/fornace.js)
function arriveeCandidats() {   // le matin, dès que Marco a la trattoria
  if (S.nouveauxCandidats || !aLaTrattoria()) return;
  S.nouveauxCandidats = S.jour || 1;
  const autre = autreRestaurant(); if (autre) { partageCommuns(S, autre.s); sauveAutre(autre); }
  sauve();
  CARTES.candidats = { sur: 'Ce matin', titre: 'On frappe à la porte', perso: 'gennaro',
    texte: 'Le bruit court rue des Lilas : le Napolitain ouvre une deuxième maison. Il y a du monde devant la porte, ce matin. Yvette, Mireille, Conchita, Ginette, Nanard, Vito, Monsieur Henri, Gennaro, Mado et Aldo cherchent une place : ils sont dans le carnet, à l’embauche.' };
  carte('candidats', undefined, true);
}

// ---------------- leurs portraits ----------------
// Les vrais portraits viendront de Copilot (planches/l6/<nom>.png → outils/import_l6.py → a/<nom>.webp et a/sprites.json).
// En attendant, chacun emprunte la silhouette d'un habitant ; tant qu'il est là, cet habitant ne vient pas manger
// (personnagesPresents : jamais deux fois la même silhouette au même endroit).
const PROVISOIRES = { yvette: 'sofia', mireille: 'secretaire', conchita: 'pois', ginette: 'mamie', nanard: 'glacier',
  vito: 'moustachu', henri: 'jazzman', gennaro: 'marin', mado: 'maman', aldo: 'ouvrier' };
const portraitsProvisoires = new Set();
function chargeCandidats() {
  return Promise.all(NOUVEAUX.map(async n => {
    if (META.persos[n] && !portraitsProvisoires.has(n)) { await charge(n); if (IMG[n]) return; }
    const base = PROVISOIRES[n];
    await charge(base);
    if (!IMG[base] || !META.persos[base]) return;
    IMG[n] = IMG[base]; META.persos[n] = META.persos[base]; portraitsProvisoires.add(n);
  }));
}
const silhouetteDe = n => portraitsProvisoires.has(n) ? PROVISOIRES[n] : null;

// ---------------- qui est libre ----------------
const pizzaiolosLibres = () => CANDIDATS.pizzaiolo.filter(n => !engagesAilleurs().includes(n) && candidatOuvert(n));
const secondFourLibre = () => CANDIDATS.lino.find(n => !engagesAilleurs().includes(n) && candidatOuvert(n)) || null;   // Aldo quand Lino a son four ailleurs
