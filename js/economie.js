'use strict';
// Économie de fond (décisions de Samuel, 11 décembre) : affluence selon le jour et la météo, prix réglables autour du prix conseillé,
// loyer du samedi, pizza à la mode et prix des ingrédients qui bougent, chapitres discrets de l'ascension de Marco, faillite en deux temps.

// ---------------- affluence ----------------
const AFFLUENCE_JOUR = { 0: 1.1, 1: .8, 2: .9, 3: 1, 4: 1, 5: 1.15, 6: 1.3 };   // dimanche … samedi
const AFFLUENCE_METEO = { soleil: 1, chaleur: .85, gris: 1, pluie: 1.15 };      // la pluie fait entrer les passants
function affluence() {
  return AFFLUENCE_JOUR[dateDuJour().getDay()] * AFFLUENCE_METEO[meteoDuJour()] * effetPrix() * (modeServie() ? 1.1 : 1);
}

// ---------------- prix réglables ----------------
// Le prix conseillé est celui de 1964 ; le joueur le règle par 50 centimes, à 20 % au plus de part et d'autre.
const PAS_PRIX = .5;
const ecartMax = k => Math.max(1, Math.floor(RECETTES[k].prix * .2 / PAS_PRIX + 1e-9));
const prixDe = k => RECETTES[k].prix + PAS_PRIX * Math.max(-ecartMax(k), Math.min(ecartMax(k), S.prix?.[k] || 0));
function changePrix(k, sens) {
  S.prix ||= {}; S.prix[k] = Math.max(-ecartMax(k), Math.min(ecartMax(k), (S.prix[k] || 0) + sens));
  if (!S.prix[k]) delete S.prix[k];
  sauve();
}
// cher : moins de monde ; bon marché : plus de monde (sur la moyenne de la carte)
function effetPrix() {
  const carte = typeof carteActive === 'function' ? carteActive() : [];
  if (!carte.length) return 1;
  const r = carte.reduce((s, k) => s + prixDe(k) / RECETTES[k].prix, 0) / carte.length;
  return Math.max(.7, Math.min(1.3, 1 - 1.5 * (r - 1)));
}
const attraitPrix = k => (RECETTES[k].prix / prixDe(k)) ** 3;   // une pizza plus chère qu'ailleurs se choisit moins

// ---------------- la mode et les prix qui bougent ----------------
const hache = n => Math.abs(Math.sin(n * 91.345 + 7.77) * 15731.743) % 1;
// Pizza à la mode : dans chaque semaine, trois jours de vogue (du mercredi au vendredi), puis deux jours où elle lasse.
function modeDuJour(j = S.jour || 1) {
  if (j < 3) return null;
  const connues = Object.keys(S.recettes || {}).filter(k => RECETTES[k] && !RECETTES[k].secret);
  if (connues.length < 2) return null;
  const semaine = Math.floor((j - 1) / 7), d = (j - 1) % 7;
  const k = connues[Math.floor(hache(semaine + 3) * connues.length)];
  return d >= 2 && d <= 4 ? { k, etat: 'vogue' } : d >= 5 ? { k, etat: 'lasse' } : null;
}
const modeServie = () => { const m = modeDuJour(); return m?.etat === 'vogue' && (S.carte?.[m.k]) && (typeof faisable !== 'function' || faisable(m.k)); };
function attraitMode(k) { const m = modeDuJour(); return !m || m.k !== k ? 1 : m.etat === 'vogue' ? 3 : .7; }
// Arrivage ou pénurie : tous les cinq jours, un ingrédient change de prix pendant trois jours.
function marcheDuJour(j = S.jour || 1) {
  const cycle = Math.floor((j - 1) / 5), d = (j - 1) % 5;
  if (j < 4 || d > 2) return null;
  const ks = Object.keys(INGREDIENTS), k = ks[Math.floor(hache(cycle * 7 + 1) * ks.length)];
  return { k, coef: hache(cycle * 11 + 5) < .55 ? 1.35 : .75 };
}
const coefMarche = k => { const m = marcheDuJour(); return m && m.k === k ? m.coef : 1; };

// Ce que Giuseppe en dit (boutique, rue) et ce qu'en disent les clients
function nouvellesGiuseppe() {
  const l = [], mk = marcheDuJour(), mo = modeDuJour();
  if (mk) l.push(mk.coef > 1 ? `${INGREDIENTS[mk.k].nom} : c’est la pénurie, je dois la vendre plus cher.` : `${INGREDIENTS[mk.k].nom} : gros arrivage, je te la fais moins cher !`);
  if (mo?.etat === 'vogue') l.push(`Tout le monde me demande de quoi faire la ${RECETTES[mo.k].nom}. C’est la mode !`);
  return l;
}
function motsModeClient() {
  const m = modeDuJour(); if (!m) return null;
  const nom = RECETTES[m.k].nom;
  if (m.etat === 'lasse') return [`Encore de la ${nom} ? On en a mangé partout.`, `La ${nom}, c’est passé de mode.`];
  return S.carte?.[m.k] ? [`Vous faites la ${nom} ? Tout le monde en parle !`, `On m’a dit de goûter votre ${nom}.`]
    : [`Pas de ${nom} ? C’est pourtant la mode !`, `Tout Paris mange de la ${nom}, sauf ici.`];
}

// ---------------- loyer du samedi ----------------
// Madame Lefèvre, la propriétaire, passe le samedi soir. Faute d'argent, elle patiente une semaine : le samedi suivant, c'est le double.
// Si on ne peut toujours pas payer : faillite.
const LOYER = { pizzeria: 12, trattoria: 50 };
const samedisPasses = j => Math.floor((j + 1) / 7);   // le jour 6 est le premier samedi (lundi 1er juin 1964)
// Les deux restaurants paient leur loyer au même bilan, sur la caisse unique : s = la sauvegarde du restaurant, id = lequel,
// nom = « de la Trattoria des Lilas » quand ce n'est pas celui où se trouve Marco.
function loyerDuSoir(dispo, s = S, id = RESTAURANT, nom = '') {
  const lignes = []; let paye = 0;
  const jour = S.jour || 1;
  if (s.loyerSamedis === undefined) s.loyerSamedis = samedisPasses(jour) - (dateDuJour().getDay() === 6 ? 1 : 0);
  const n = samedisPasses(jour) - s.loyerSamedis;
  if (n <= 0 && !s.loyerRetard) return { lignes, paye, faillite: false };
  const semaine = LOYER[id] * Math.max(0, n), du = semaine + (s.loyerRetard || 0);
  s.loyerSamedis = samedisPasses(jour);
  if (n <= 0) return { lignes, paye, faillite: false };   // le retard attend le samedi suivant
  const L = `Loyer${nom ? ' ' + nom : ''}`;
  if (dispo >= du) {
    paye = du; s.loyerRetard = 0;
    lignes.push(`${L} : − ${francs(du)} · Madame Lefèvre, la propriétaire, passe le chercher${du > semaine ? ' (avec le retard de la semaine dernière)' : ''}.`);
    return { lignes, paye, faillite: false };
  }
  if (!s.loyerRetard) {
    s.loyerRetard = du;
    lignes.push(`${L} : ${francs(du)} dus. Madame Lefèvre patiente une semaine : « Samedi prochain, ce sera le double, mon petit. »`);
    return { lignes, paye, faillite: false };
  }
  lignes.push(`${L} : ${francs(du)} dus, et rien pour les payer. Madame Lefèvre ne patientera pas une semaine de plus.`);
  return { lignes, paye, faillite: true };
}

// ---------------- faillite : rechute, puis fin ----------------
// Première faillite : l'huissier saisit les meubles, l'équipe s'en va, les dettes sont effacées ; Marco repart de presque rien.
// Deuxième : fin de la partie (épilogue), on recommence.
function faillite() {
  S.faillites = (S.faillites || 0) + 1;
  if (S.faillites >= 2) {
    CARTES.faillite = { sur: 'Paris, un matin gris', titre: 'Le rideau reste baissé', perso: 'marco',
      texte: 'Une deuxième fois, il n’y a plus rien à vendre. Marco rend les clés à Madame Lefèvre et prend le train pour Naples. Sur le quai, Giulia ne dit rien ; elle lui glisse une enveloppe dans la poche. Il ne l’ouvrira qu’après Lyon.' };
    carte('faillite', [{ txt: 'Recommencer', act: () => { try { localStorage.removeItem(cleRestaurant('pizzeria')); localStorage.removeItem(cleRestaurant('trattoria')); localStorage.removeItem(CLE_MAISON + '.caisse'); } catch (e) {} location.reload(); } }], true);
    return;
  }
  // rechute
  const garde = S.meubles.filter(m => m.type === 'table').slice(0, 1);
  S.meubles = [...S.meubles.filter(m => m.type !== 'table' && !itemMeuble(m)?.prix), ...garde];
  for (const k of ['giulia', 'toni', 'albert', 'pizzaiolo', 'serveuse2', 'serveuse3', 'commis2', 'lino']) delete S.achats[k];
  S.pizzaiolo = null; S.equipe = {}; equipe = [];
  S.loyerRetard = 0; S.credit = { du: 0, fois: CREDITS_MAX }; S.impayes = 0; S.argent = Math.max(S.argent, 20);
  const autre = autreRestaurant(); if (autre) { autre.s.loyerRetard = 0; autre.s.impayes = 0; sauveAutre(autre); }   // les dettes de l'autre restaurant aussi
  S.chapitre = 1; S.serieGains = 0; S.serieSalaires = 0;
  CARTES.rechute = { sur: 'Le lendemain', titre: 'L’huissier est passé', perso: 'marco',
    texte: 'Les tables sont parties sur une charrette, sauf une. Rosa, Toni, Albert ont trouvé ailleurs. Giulia est partie la dernière ; elle a laissé son tablier plié sur le comptoir. Marco rallume le four. Il reste la farine, et l’envie. Personne ne lui fera plus crédit, mais il ne doit plus rien à personne.' };
  rebatir(); sauve();
  carte('rechute');
}

// ---------------- chapitres discrets ----------------
// L'ascension de Marco : on ne montre pas de liste d'objectifs ; une phrase, le soir, dit qu'il est passé à autre chose.
const CHAPITRES = [
  { nom: 'Vivre de son travail', fin: () => (S.serieGains || 0) >= 3,
    mot: 'Trois soirs de suite, la caisse a fini plus lourde que le matin. Marco ne compte plus chaque pièce. Il se surprend à regarder la salle comme une maison.' },
  { nom: 'Faire marcher la boutique', fin: () => reputation() >= 2.2 && (S.servisTotal || 0) >= 80,
    mot: 'On vient de loin, maintenant, pour sa pâte. Marco pense à ceux qui travaillent avec lui. Giulia rit d’un client ; il voudrait que ce rire reste dans la maison.' },
  { nom: 'Faire vivre ses amis', fin: () => equipe.length >= 3 && (S.serieSalaires || 0) >= 5,
    mot: 'Cinq soirs que tout le monde est payé à l’heure. Toni s’est acheté une montre. Marco pense à la Mamma, à ce qu’il laissera un jour. Et à qui il le laissera.' },
  { nom: 'L’héritage', fin: () => !!sauveLue(cleRestaurant('trattoria')).vus?.encaisse && S.argent >= 600,
    mot: 'Deux maisons, et de quoi voir venir. Dans le quartier, on dit « chez Marco » comme on dit « la boulangerie ». Il ne reste qu’une chose qu’il n’ose pas demander.' },
  { nom: 'Devenir incontournable', fin: () => false, mot: '' },
];
function chapitreDuSoir(gain, tousPayes) {
  S.serieGains = gain > 0 ? (S.serieGains || 0) + 1 : 0;
  S.serieSalaires = tousPayes && equipe.length ? (S.serieSalaires || 0) + 1 : 0;
  const i = (S.chapitre || 1) - 1, ch = CHAPITRES[i];
  if (ch && i < CHAPITRES.length - 1 && ch.fin()) { S.chapitre = i + 2; return ch.mot; }
  return null;
}
