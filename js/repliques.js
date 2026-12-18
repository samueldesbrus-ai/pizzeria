'use strict';
// Les répliques accordées à qui parle, et beaucoup plus de répliques (retours de Samuel, 13 déc.) :
// « quand un client ne paie pas, il faut adapter le genre, comme dans tout le jeu », « on veut retrouver les relations
// hommes-femmes de l'époque », « Ma femme va jaser, une fois c'est marrant, pas quinze, surtout quand ce n'est jamais
// la même personne qui le dit », « quand les serveuses parlent de la fenêtre, du fond, il faut que ce soit des zones réelles,
// et des répliques adaptées aux clients : les deux dames, le couple, le vieux du fond ».
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.
//
// Écriture des répliques :
//   « {installé|installée} »  : masculin | féminin, selon qui parle (ou de qui on parle, pour l'équipe : le groupe).
//   « <attend|attendent> »    : singulier | pluriel, selon le groupe dont on parle.
//   « %M » / « %m »           : Monsieur, Madame, Mademoiselle (une jeune femme), avec ou sans majuscule.
//   « [f] », « [h] », « [j] », « [v] », « [a] », « [1] », « [n] », « [c] » en tête : seulement une femme, un homme, un jeune,
//   un vieux, un adulte qui n'est ni jeune ni vieux, quelqu'un seul à table, à plusieurs, un couple. Les lettres se cumulent
//   (« [fv] » : une vieille dame). Sans crochets : tout le monde.

/* ---------------- qui est qui ---------------- */
// [genre, âge (j jeune, a adulte, v vieux), comment l'équipe en parle] — d'après les planches (a/<nom>.webp, a/clients-paris.webp)
const PROFILS = {
  ouvrier: ['h', 'a', 'l’ouvrier en bleu'], dame: ['f', 'a', 'la dame au chapeau vert'], etudiant: ['h', 'j', 'l’étudiant à lunettes'],
  monsieur: ['h', 'v', 'le vieux monsieur à la baguette'], jeunehomme: ['h', 'j', 'le jeune homme'], jeunefemme: ['f', 'j', 'la demoiselle au béret rouge'],
  mamie: ['f', 'v', 'la grand-mère au panier'], religieuse: ['f', 'a', 'la bonne sœur'], agent: ['h', 'a', 'l’agent'],
  peintre: ['h', 'a', 'le peintre'], chanteuse: ['f', 'j', 'la chanteuse'], marie: ['h', 'j', 'le marié'], mariee: ['f', 'j', 'la mariée'],
  supporter: ['h', 'j', 'le supporter'], facteur: ['h', 'a', 'le facteur'], vedette: ['f', 'a', 'la dame aux lunettes noires'],
  touriste: ['h', 'a', 'le touriste'], anglaise: ['f', 'a', 'l’Anglaise'], critique: ['h', 'a', 'le monsieur au carnet'],
  magicien: ['h', 'a', 'le magicien'], inspecteur: ['h', 'a', 'le monsieur en blouse'], livreur: ['h', 'a', 'le livreur'],
  marin: ['h', 'j', 'le marin'], jazzman: ['h', 'a', 'le monsieur au feutre'], photographe: ['h', 'a', 'le photographe'],
  secretaire: ['f', 'j', 'la secrétaire'], postier: ['h', 'a', 'le postier'], vendeuse: ['f', 'j', 'la vendeuse'],
  professeur: ['h', 'v', 'le vieux professeur'], hippie: ['f', 'j', 'la jeune fille aux fleurs'], glacier: ['h', 'a', 'le glacier'],
  lyceenne: ['f', 'j', 'la lycéenne'], poete: ['h', 'a', 'le poète'], elegante: ['f', 'a', 'la dame élégante'],
  ramoneur: ['h', 'a', 'le ramoneur'], bourgeoise: ['f', 'a', 'la dame en rose'], disquaire: ['h', 'a', 'le disquaire'],
  rocker: ['h', 'j', 'le jeune en marinière'], bouquiniste: ['h', 'a', 'le bouquiniste'], couturiere: ['f', 'j', 'la couturière'],
  concierge: ['h', 'v', 'le vieux concierge'], maman: ['f', 'a', 'la maman'], pois: ['f', 'j', 'la demoiselle à pois'],
  moustachu: ['h', 'a', 'le gros monsieur à l’écharpe'], rousse: ['f', 'a', 'la dame à la cape'],
  employe: ['h', 'a', 'le monsieur en costume'], fleuriste: ['f', 'a', 'la fleuriste'], yeye: ['f', 'j', 'la petite yé-yé'],
  mecanicien: ['h', 'a', 'le mécano'], pianiste: ['h', 'v', 'le vieux monsieur en veste prune'], antiquaire: ['f', 'v', 'la vieille dame à lunettes'],
  artiste: ['h', 'j', 'le gamin en marinière'], monsieurEcharpe: ['h', 'a', 'le monsieur à l’écharpe'], cycliste: ['h', 'j', 'le cycliste'],
  infirmiere: ['f', 'a', 'l’infirmière'],
  nino: ['h', 'a', 'Nino'], pardessus: ['h', 'a', 'le monsieur en pardessus'],
};
function profil(qui) {
  const nom = typeof qui === 'string' ? qui : qui?.nom;
  if (PROFILS[nom]) return PROFILS[nom];
  const femme = typeof FEMININ !== 'undefined' && FEMININ.includes(nom);   // l'équipe (js/fiche.js)
  return [femme ? 'f' : 'h', 'a', femme ? 'la cliente' : 'le client'];
}
const estFemme = qui => profil(qui)[0] === 'f';
const accord = (qui, m, f) => estFemme(qui) ? f : m;
// Comment Marco s'adresse à quelqu'un en 1964 : Mademoiselle pour une jeune femme, Madame, Monsieur.
const civilite = qui => { const [g, age] = profil(qui); return g === 'h' ? 'Monsieur' : age === 'j' ? 'Mademoiselle' : 'Madame'; };

/* ---------------- mise en forme d'une liste pour quelqu'un ---------------- */
// ctx : { femme, jeune, vieux, seul, couple, pluriel, civ } ; quand on parle de quelqu'un, `pluriel` vient du groupe.
function contexteDe(qui, table) {
  const [g, age] = profil(qui), voisins = table ? table.places.filter(p => p.client && p.client.etat !== 'entre').length : 1;
  const couple = !!table && voisins === 2 && (() => { const cs = table.places.map(p => p.client).filter(Boolean); return cs.length === 2 && estFemme(cs[0]) !== estFemme(cs[1]); })();
  return { femme: g === 'f', jeune: age === 'j', vieux: age === 'v', seul: voisins <= 1, couple, pluriel: false, civ: civilite(qui) };
}
function convient(tags, x) {
  for (const t of tags) {
    if (t === 'f' && !x.femme || t === 'h' && x.femme || t === 'j' && !x.jeune || t === 'v' && !x.vieux || t === 'a' && (x.jeune || x.vieux)
      || t === '1' && !x.seul || t === 'n' && x.seul || t === 'c' && !x.couple) return false;
  }
  return true;
}
function metEnForme(ligne, x) {
  return ligne.replace(/\{([^|{}]*)\|([^|{}]*)\}/g, (_, m, f) => x.femme ? f : m)
    .replace(/<([^|<>]*)\|([^|<>]*)>/g, (_, s, p) => x.pluriel ? p : s)
    .replace(/%M/g, x.civ || 'Monsieur').replace(/%m/g, (x.civ || 'Monsieur').toLowerCase());
}
// Les listes faites pour une sorte de personne sont gardées : `replique` se souvient ainsi de la dernière dite (js/acteurs.js).
const cachePour = new Map();
function pour(qui, liste, x = contexteDe(qui, qui?.place?.table)) {
  if (!Array.isArray(liste)) return liste;
  const cle = [x.femme, x.jeune, x.vieux, x.seul, x.couple, x.pluriel, x.civ].join();
  let parListe = cachePour.get(liste); if (!parListe) cachePour.set(liste, parListe = new Map());
  let r = parListe.get(cle); if (r) return r;
  r = [];
  for (const brute of liste) {
    if (typeof brute !== 'string') continue;
    const m = /^\[([a-z1-9]+)\]\s*/.exec(brute), tags = m ? m[1].split('') : [];
    if (convient(tags, x)) r.push(metEnForme(m ? brute.slice(m[0].length) : brute, x));
  }
  if (!r.length) r = liste.filter(l => typeof l === 'string' && !l.startsWith('[')).map(l => metEnForme(l, x));
  parListe.set(cle, r);
  return r;
}
// une réplique pour quelqu'un, sans redite (replique, js/acteurs.js)
const repliquePour = (qui, liste, x) => replique(pour(qui, liste, x));

/* ---------------- les clients ---------------- */
const SALUTATIONS = [
  'Bonjour, patron !', 'Bien le bonjour, Marco !', 'Buongiorno, Marco !', 'Bonjour chez vous !', 'Un petit bonjour, patron !',
  'Bonjour, je peux m’asseoir ici ?', 'Salut, Marco !', 'Bonjour ! On m’a dit le plus grand bien de vous.', 'Ah, ça sent le feu de bois !',
  '[h] Bonjour, chef ! Une place pour un affamé ?', '[h] Salut la compagnie !', '[ha] Bonjour, patron. Je n’ai qu’une heure pour déjeuner.',
  '[ha] C’est ici, la pizza dont parle tout le bureau ?', '[hv] Bonjour, jeune homme. On mange bien, chez vous ?',
  '[hv] Bonjour. À mon âge, on ne court plus : je prendrai mon temps.', '[hj] Salut, Marco ! Les copains m’ont envoyé.',
  '[hj] Bonjour ! C’est pas trop cher, j’espère ? Je suis étudiant.', '[f] Bonjour, monsieur Marco.', '[f] Bonjour ! C’est bien ici, la pizzeria ?',
  '[fa] Bonjour. Mon mari m’a dit de venir voir.', '[fa] Bonjour ! Je fais une folie : je déjeune dehors.',
  '[fa] Bonjour. Une table tranquille, s’il vous plaît.', '[fv] Bonjour, mon petit. C’est vous, l’Italien ?',
  '[fv] Bonjour ! Je viens en voisine, vous savez.', '[fj] Bonjour… on m’a dit que c’était romantique, ici.',
  '[fj] Bonjour ! Maman ne sait pas que je suis là.', '[fj] Bonjour, monsieur ! Mes copines m’ont parlé de vous.',
  '[n] Bonjour ! Vous avez de la place pour nous ?', '[c] Bonsoir ! Une table pour deux, en amoureux.',
];
const MOTS_MARCO = [
  'Bonjour, bienvenue chez moi !', 'Installez-vous, je suis à vous.', 'Bonjour, prenez vos aises !', 'Bienvenue ! Je m’occupe de vous.',
  'Buongiorno ! Faites comme chez vous.', 'Bonjour %m ! Asseyez-vous, la pâte est prête.', 'Bienvenue, %m ! Le four est chaud.',
  '%M, bienvenue chez Marco !', 'Bonjour %m, quel plaisir !', '[f] Mes hommages, %m. La meilleure place pour vous.',
  '[fj] Bonjour, %m ! Vous illuminez la salle.', '[fv] Bonjour, %m ! Asseyez-vous, prenez votre temps.',
  '[hv] Bonjour, %m ! Comme chez vous, ici.', '[hj] Salut ! Un grand gaillard comme toi, il lui faut une grande pizza.',
  '[n] Bienvenue à vous ! Je vous apporte la carte… enfin, je vous la dis.', '[c] Bonsoir, les amoureux ! La table près du four, il y fait chaud.',
];
const MOTS_SALLE = [
  'Ça sent bon en entrant !', 'On est bien ici.', 'J’aime bien ce petit coin.', 'Ça réchauffe, le feu du four.',
  'On est mieux ici que dehors !', 'Quel plaisir de s’asseoir.', 'C’est tout simple, mais c’est propre.', 'Ça me rappelle les vacances.',
  'J’entends le four ronfler d’ici.', 'C’est italien, tout ça ? Les nappes aussi ?', '[h] Une bonne odeur de pain, comme chez ma mère.',
  '[ha] Enfin assis. Le patron m’a fait courir toute la matinée.', '[ha] Je mange ici, puis je retourne à l’usine.',
  '[hv] De mon temps, il n’y avait pas de pizza à Paris.', '[hv] Je viens pour le calme. Et pour la pâte.',
  '[hj] C’est le genre d’endroit où on emmène une fille.', '[f] C’est coquet, chez vous.', '[f] Il fait bon, je garde quand même mon gilet.',
  '[fa] Pour une fois que je ne fais pas la cuisine…', '[fa] Je ne dirai pas à mon mari que c’était meilleur que chez nous.',
  '[fv] C’est gentil, ici. On se croirait en vacances.', '[fj] C’est mon premier restaurant toute seule.',
  '[fj] Les filles du bureau vont être jalouses.', '[n] On s’est serrés, mais on est bien.', '[c] C’est intime, ici. J’aime bien.',
];
const QUESTIONS_SERVICE = [
  'Tout va bien à cette table ?', '[1] Est-ce qu’il vous manque quelque chose ?', '[n] Il ne vous manque rien ?',
  'Je m’occupe de vous. Ça va jusque-là ?', '[1] Vous êtes bien {installé|installée}, %m ?', '[n] Vous êtes bien installés ?',
  '[f] Un verre d’eau en attendant, %m ?', '[h] Un petit verre en attendant, %m ?', 'Ça vient, ça vient ! Elle est presque au four.',
  '[c] Tout va bien, les amoureux ?', '[fv] Vous n’avez pas froid, près de la porte ?',
];
const REPONSES_SERVICE = [
  'Oui, merci de passer !', 'Ça va très bien, merci.', '[1] Je suis bien {installé|installée} ici.', '[n] On est très bien, merci.',
  'Merci, je peux patienter.', 'On ne se plaint pas.', 'Tout va bien, prenez votre temps.', '[h] Ça va, patron. Pas de souci.',
  '[f] Vous êtes bien aimable.', '[fv] Vous êtes un amour.', '[fj] Oui, merci… vous êtes gentil.', '[hv] Ça va, ça va. On a le temps.',
  '[c] On est très bien, tous les deux.',
];
const QUESTIONS_PIZZA = [
  'Alors, elle vous plaît ?', 'Tout se passe bien ?', 'C’est bon ? La pâte vous plaît ?', 'La cuisson vous convient ?',
  'Alors, qu’en dites-vous ?', '[1] Alors, %m, verdict ?', '[f] Elle vous plaît, %m ?', '[n] Alors, la tablée, c’est bon ?',
  '[c] Elle vous plaît, à tous les deux ?', 'Pas trop chaude ?', 'Je vous en remets un peu, d’huile pimentée ?',
];
const REPONSES_PIZZA = [
  'Oui, c’est très bon !', 'La pâte est bien croustillante.', 'J’aime beaucoup la sauce.', 'Elle est parfaite comme ça.',
  'J’en reprendrai volontiers.', 'Ça valait la peine d’attendre !', 'Mmm ! Pardon, j’ai la bouche pleine.', 'C’est la meilleure du quartier.',
  'Le bord est un régal.', '[h] Fameux ! Je reviendrai avec les collègues.', '[h] Une merveille. Ma femme ne la fait pas comme ça.',
  '[ha] Ça tient au corps, c’est ce qu’il faut.', '[hv] Elle est tendre. Pour mes dents, c’est parfait.',
  '[hj] Je pourrais en manger trois !', '[hj] Délicieux ! C’est vous qui la faites ?', '[f] Délicieuse. Vous me donnerez la recette ?',
  '[fa] Délicieuse. Je vais devoir faire attention à ma ligne.', '[fa] Mon mari n’en croira pas un mot.',
  '[fv] Comme celle de mon voyage à Rome, en 1928.', '[fj] C’est trop bon ! Je n’en laisserai pas une miette.',
  '[fj] Elle est délicieuse… mais ne le dites pas à ma mère.', '[n] On se la dispute, c’est bon signe.', '[c] On partage, c’est meilleur.',
];
const MOTS_CUISSON = [
  'Voilà votre pizza. Bon appétit !', 'Et voilà, tout juste sortie du four !', 'Bon appétit, régalez-vous !',
  'Attention, c’est chaud !', 'Elle sort du four, %m. Buon appetito !', '[f] Pour %m, la plus belle de la fournée.',
  '[fj] Pour %m, avec un peu plus de basilic.', '[hv] Bien cuite, comme vous l’aimez, %m.', '[n] Et voilà pour la tablée !',
  '[c] Pour les amoureux. Elle est à partager.',
];
const HABITUES = [
  'Comme d’habitude, Marco !', 'Me revoilà, patron !', '[1] Ma table est libre ?', 'Je reviens pour la pâte. Elle m’a manqué.',
  'Je ne vais plus ailleurs, vous savez.', '[ha] Troisième fois cette semaine. Ma femme va jaser.', '[ha] Le patron, c’est un ami maintenant.',
  '[hv] On me garde ma chaise, j’espère ?', '[hj] Les copains se moquent : je ne mange plus que chez vous.',
  '[fa] Troisième fois cette semaine. Mon mari croit que je vais chez le coiffeur.', '[fa] Je reviens, c’est plus fort que moi.',
  '[fv] Vous me reconnaissez ? La petite dame du jeudi.', '[fj] Bonjour, Marco ! Vous vous souvenez de moi ?',
];
const IMPATIENCE = [
  'Elle arrive, ma pizza ?', 'On m’a {oublié|oubliée}, je crois.', 'C’est long, dites donc.', 'Il fait une pizza ou un enfant ?',
  'J’ai le temps de lire tout le journal.', '[h] Je retourne au travail dans dix minutes, patron !', '[h] Dites, l’Italien, on a faim !',
  '[hv] À mon âge, on n’a plus tout le temps.', '[hj] J’ai un rendez-vous, moi !', '[f] Excusez-moi… c’est encore long ?',
  '[fa] Mes enfants sortent de l’école à quatre heures et demie.', '[fv] Je vais finir par m’endormir, mon petit.',
  '[fj] Mon amie va m’attendre au métro.', '[n] On commence à avoir faim, nous.',
];
const SALLE_PLEINE = [
  'Quel monde aujourd’hui !', 'Vous allez devoir agrandir, Marco.', 'Tout le quartier est là !', 'On se croirait au marché.',
  'Il y a plus de monde ici qu’à la messe.', '[h] On ne trouve plus une chaise, chez vous !', '[f] Il y a du monde, je n’ose pas déranger.',
];
const MOTS_METEO_CLIENTS = {
  soleil: ['Belle journée, hein !', 'Quel soleil dehors !', 'On mangerait en terrasse, avec ce temps.', '[f] J’ai sorti ma robe d’été.', '[h] Il fait un temps à aller à la pêche.'],
  chaleur: ['Quelle chaleur ! Vous avez de l’eau fraîche ?', 'On étouffe, dehors.', 'Le goudron colle aux semelles.',],
  gris: ['Paris est tout gris aujourd’hui.', 'Un peu de chaleur, ça fait du bien.', 'Un temps à rester chez soi.', '[h] Le ciel est bas, comme mon moral.'],
  neige: ['Une pizza bien chaude, par ce froid !', 'J’ai de la neige jusque dans les chaussettes.', 'Près du four, c’est le paradis.', '[f] Mes bottines sont trempées.', '[h] J’ai failli me casser la figure sur le trottoir.'],
  pluie: ['Quel temps de chien !', 'Je sèche un peu chez vous.', 'J’ai oublié mon parapluie.', '[f] Ma mise en plis est fichue.', '[h] Je suis {trempé|trempée} jusqu’aux os.'],
};

/* ---------------- deux convives entre eux ----------------
   Selon qui est à table : un couple, deux dames, deux messieurs, deux jeunes, sinon les échanges de tout le monde.
   Chaque échange : [ce que dit le premier, ce que répond le second]. */
const BAVARDAGES = {
  tous: [
    ['Tu as vu le prix du ticket de métro ?', 'Ne m’en parle pas.'], ['On va au cinéma après ?', 'Si ce n’est pas un western.'],
    ['Elle est bonne, hein ?', 'Meilleure qu’à Naples, il paraît.'], ['Tu me passes le sel ?', 'Sur une pizza ? Barbare.'],
    ['On partage le dessert ?', 'Il n’y a pas de dessert.'], ['Tu crois qu’il pleuvra ?', 'Il pleut toujours le dimanche.'],
    ['Tu as vu la télé hier ?', 'On n’a pas encore la télé.'], ['Ça te fait penser à quoi, ce goût ?', 'Au soleil.'],
    ['Tu prends le métro ou le bus ?', 'À pied. Après une pizza pareille…'], ['Tu as lu France-Soir ?', 'Que les gros titres.'],
  ],
  couple: [
    ['C’est moi qui invite.', 'Évidemment, c’est toi qui as le porte-monnaie.'], ['Tu es belle, ce soir.', 'Tu dis ça pour la pizza.'],
    ['Ta mère vient dimanche ?', 'Hélas.'], ['On pourrait se marier en juin.', 'Mange d’abord, on verra.'],
    ['Tu as vu comment il me regarde, le serveur ?', 'Je n’ai rien vu. Mange.'], ['Il est mignon, le patron.', 'Mange, va.'],
    ['On n’est jamais sortis au restaurant, tous les deux.', 'Il faudra recommencer.'], ['Tu me laisses le dernier morceau ?', 'C’est ça, l’amour.'],
    ['Mon patron m’a augmenté.', 'Alors c’est toi qui paies le cinéma.'], ['J’aimerais apprendre à conduire.', 'Une femme au volant… on verra.'],
    ['Je voudrais travailler, moi aussi.', 'Et qui gardera les petits ?'], ['Je veux un compte en banque à mon nom.', 'Il faudra que je signe, tu sais bien.'],
  ],
  dames: [
    ['Ne dis pas à Robert que je suis venue.', 'Ni à Gérard. Motus.'], ['Tu as vu la robe de la voisine ?', 'Trop courte pour son âge.'],
    ['Mon mari dit que la pizza, c’est pour les étudiants.', 'Le mien n’a jamais rien goûté.'], ['On commande pour nous deux ?', 'On n’a besoin de personne.'],
    ['J’ai fait une mise en plis pour rien.', 'Le patron l’a remarquée, va.'], ['Tu sais qu’au bureau, on parle de l’égalité des salaires ?', 'On en reparlera en l’an 2000.'],
    ['Il est bel homme, l’Italien.', 'Chut, il va t’entendre.'], ['Tu as eu ta machine à laver ?', 'Enfin ! Je revis.'],
    ['Ma fille veut porter le pantalon.', 'Il faudra t’y faire, ma pauvre.'],
  ],
  messieurs: [
    ['Anquetil, cette année encore ?', 'Poulidor. Je le sens.'], ['Le patron m’a encore fait rester tard.', 'Le mien aussi. On est des esclaves.'],
    ['Tu crois que ta femme sait qu’on est là ?', 'Elle sait tout, toujours.'], ['Tu as vu la nouvelle DS ?', 'Trop chère pour nous.'],
    ['Encore une, et je rentre.', 'C’est ce que tu dis à chaque fois.'], ['La serveuse est mignonne.', 'Et toi, tu es marié.'],
    ['On fait un tiercé dimanche ?', 'Si ma femme me lâche.'], ['Le Racing a encore perdu.', 'Comme d’habitude.'],
  ],
  jeunes: [
    ['Tu as le dernier Johnny ?', 'Je préfère les Beatles.'], ['Salut les copains, ce soir ?', 'Si mes parents me laissent la radio.'],
    ['On va danser samedi ?', 'Si on a de quoi payer l’entrée.'], ['Mon père veut que je fasse l’armée.', 'Moi, je veux faire chanteur.'],
  ],
};
function bavardagePour(a, b) {
  if (!a || !b) return replique(BAVARDAGES.tous);
  const fa = estFemme(a), fb = estFemme(b), pa = profil(a), pb = profil(b);
  let l = BAVARDAGES.tous;
  if (fa !== fb && Math.random() < .7) l = BAVARDAGES.couple;
  else if (fa && fb && Math.random() < .7) l = BAVARDAGES.dames;
  else if (!fa && !fb && Math.random() < .7) l = BAVARDAGES.messieurs;
  if (pa[1] === 'j' && pb[1] === 'j' && Math.random() < .5) l = BAVARDAGES.jeunes;
  const e = replique(l);
  // l'homme du couple parle le premier quand il invite ou demande en mariage ; sinon dans l'ordre des places
  return e;
}
// quel convive dit la première ligne d'un échange de couple (« C'est moi qui invite » : l'homme)
const PREMIER_HOMME = new Set(['C’est moi qui invite.', 'Tu es belle, ce soir.', 'On pourrait se marier en juin.', 'Mon patron m’a augmenté.', 'Il est mignon, le patron.']);
const PREMIERE_FEMME = new Set(['Ta mère vient dimanche ?', 'Tu as vu comment il me regarde, le serveur ?', 'On n’est jamais sortis au restaurant, tous les deux.',
  'Tu me laisses le dernier morceau ?', 'J’aimerais apprendre à conduire.', 'Je voudrais travailler, moi aussi.', 'Je veux un compte en banque à mon nom.']);

/* ---------------- la salle telle qu'elle est : zones et convives ----------------
   Les zones viennent de la place des tables dans la salle : le fond (loin de la porte), la vitrine (le long de la façade),
   la porte, le mur, le milieu, la terrasse (dehors). Une zone partagée par deux tables occupées se précise (gauche, droite),
   sinon on revient au numéro. */
const salleDeTable = () => RESTAURANT === 'trattoria' ? SALLE_LILAS : a_('cloison') ? SALLE2 : SALLE1;
function zoneTable(t) {
  if (t.y > SEUIL_RUE) return 'en terrasse';
  const R = salleDeTable(), fy = (t.y - R.y0) / (R.y1 - R.y0);
  if (fy < .34) return 'du fond';
  if (fy > .7) return Math.abs(t.x - PORTE.x) < 150 ? 'près de la porte' : 'près de la vitrine';
  if (t.x - R.x0 < 190 || R.x1 - t.x < 190) return 'contre le mur';
  return 'du milieu';
}
function nomTable(t) {   // « la table du fond », « la table près de la vitrine », « la terrasse », sinon « la 2 »
  if (TABLES.length === 1) return t.y > SEUIL_RUE ? 'la table de la terrasse' : 'la table';
  const z = zoneTable(t), memes = TABLES.filter(u => zoneTable(u) === z);
  if (memes.length === 1) return z === 'en terrasse' ? 'la terrasse' : `la table ${z}`;
  if (memes.length === 2) { const g = memes.indexOf(t) === memes.findIndex(u => u.x === Math.min(...memes.map(v => v.x))); return `la table ${z === 'en terrasse' ? 'de la terrasse' : z}, à ${g ? 'gauche' : 'droite'}`; }
  return `la ${numeroTable(t)}`;
}
const convivesDe = t => t.places.map(p => p.client).filter(c => c && c.etat !== 'entre' && c.etat !== 'sort');
// Comment l'équipe parle d'une tablée : « les deux dames du fond », « le couple près de la vitrine », « le vieux monsieur du fond ».
// Renvoie { txt, pluriel, femme } ; `femme` sert à accorder (« installées »).
function groupeTable(t) {
  const cs = convivesDe(t); if (!cs.length) return null;
  const z = TABLES.length > 1 || t.y > SEUIL_RUE ? ' ' + (nomTable(t).startsWith('la table ') ? nomTable(t).slice(9) : zoneTable(t)) : '';
  const f = cs.filter(estFemme).length, n = cs.length, ages = cs.map(c => profil(c)[1]);
  if (n === 1) {
    const [g, age, desc] = profil(cs[0]);
    const court = g === 'f' ? (age === 'v' ? 'la vieille dame' : age === 'j' ? 'la demoiselle' : 'la dame') : (age === 'v' ? 'le vieux monsieur' : age === 'j' ? 'le jeune homme' : 'le monsieur');
    return { txt: (Math.random() < .5 ? desc : court) + z, pluriel: false, femme: g === 'f', seul: true, client: cs[0] };
  }
  if (n === 2) {
    if (cs.some(c => c.nom === 'marie' || c.nom === 'mariee')) return { txt: 'les jeunes mariés' + z, pluriel: true, femme: false, couple: true };
    if (f === 1) return { txt: (ages.every(a => a === 'v') ? 'le vieux couple' : ages.every(a => a === 'j') ? 'les amoureux' : 'le couple') + z, pluriel: ages.every(a => a === 'j'), femme: false, couple: true };
    if (f === 2) return { txt: (ages.every(a => a === 'j') ? 'les deux demoiselles' : ages.some(a => a === 'v') ? 'les deux vieilles dames' : 'les deux dames') + z, pluriel: true, femme: true };
    return { txt: (ages.every(a => a === 'j') ? 'les deux jeunes gens' : 'les deux messieurs') + z, pluriel: true, femme: false };
  }
  return { txt: (f === n ? 'les dames' : f === 0 ? 'les messieurs' : `la tablée de ${n === 3 ? 'trois' : 'quatre'}`) + z, pluriel: f === n || f === 0, femme: f === n };
}
// « à les deux dames » → « aux deux dames », « de le monsieur » → « du monsieur »
const contracte = t => t.replace(/(^|\s)à les /g, '$1aux ').replace(/(^|\s)à le /g, '$1au ').replace(/(^|\s)de les /g, '$1des ').replace(/(^|\s)de le /g, '$1du ');
const majusculeP = t => t ? t[0].toUpperCase() + t.slice(1) : t;
// Les répliques de l'équipe sur une tablée ; « G » : la tablée, « P » : sa pizza.
const SALLE_ATTEND = [
  'G <attend|attendent> <sa|leur> P.', 'G <a|ont> commandé une P.', 'Une P pour G, Marco !', 'G <regarde|regardent> la cuisine avec des yeux ronds.',
  'G <a|ont> faim, ça se voit.', 'Je dis à G que ça arrive.',
];
const SALLE_IMPATIENTE = ['G s’<impatiente|impatientent>, Marco !', 'Vite, G <attend|attendent> depuis longtemps.', 'G <tapote|tapotent> sur la table…',
  'Il faut sortir la P de G, ça urge !'];
const SALLE_MANGE = [
  'G se <régale|régalent>.', 'G <redemande|redemandent> de l’eau.', 'G <trouve|trouvent> la P parfaite.', 'G <veut|veulent> féliciter le cuisinier.',
  'G <a|ont> déjà presque fini.', 'G <dit|disent> que c’est meilleur qu’à Naples. Rien que ça !',
];
// selon qui est à table (les deux dames, le couple, le vieux du fond…)
const SALLE_PAR_GROUPE = {
  couple: ['G se <tient|tiennent> la main sous la table.', 'G <partage|partagent> la même part. C’est mignon.', 'Je ne dérange pas G : ça roucoule.',
    'Monsieur a commandé pour madame, chez G.', 'G <fête|fêtent> quelque chose, je crois.'],
  dames: ['G parlent de leurs maris. Je ne répète rien.', 'G demandent si le basilic fait grossir.', 'G ont gardé leurs chapeaux pour manger.',
    'G se racontent le feuilleton de la radio.', 'G trouvent le patron bel homme. Je dis ça…'],
  messieurs: ['G parlent du Tour de France. Encore.', 'G veulent du vin. Je leur ai dit qu’on n’a que de l’eau et du soda.', 'G refont le monde, et la politique.',
    'G se disputent la note.'],
  vieuxM: ['G veut sa pizza bien cuite, pour ses dents.', 'G me raconte la guerre. La première.', 'G a gardé son chapeau à table, comme avant.',
    'G dit que les jeunes ne savent plus manger.'],
  vieilleF: ['G veut qu’on lui coupe sa pizza.', 'G m’appelle « ma petite ». Ça me plaît.', 'G demande si on a de la tisane. Non.',
    'G laisse toujours dix centimes. C’est gentil.'],
  demoiselle: ['G attend quelqu’un, je crois. Elle regarde la porte.', 'G lit un roman-photo en cachette.', 'G a demandé si c’était convenable, une fille seule ici.'],
  jeuneH: ['G m’a demandé mon prénom. Je ne l’ai pas donné.', 'G mange comme quatre.', 'G compte ses pièces avant de commander.'],
  dame: ['Une dame seule au restaurant, ça fait parler le quartier. Moi, je la sers.', 'G a posé son sac sur la chaise d’à côté.', 'G lit son journal. Une femme qui lit le journal !'],
  monsieur: ['G lit L’Équipe en attendant.', 'G veut voir le patron. Il dit que c’est pour vous féliciter.', 'G a desserré sa cravate.'],
  tablee: ['G fait un de ces boucans !', 'G chante, Marco. À midi !', 'G fête un anniversaire.'],
};
const PAR_PERSO = {
  religieuse: ['La bonne sœur a béni sa pizza avant de la manger.'], agent: ['L’agent mange en vitesse : il est de service.'],
  facteur: ['Le facteur a laissé sa sacoche à l’entrée.'], anglaise: ['L’Anglaise demande du thé. Du thé, Marco !'],
  touriste: ['Le touriste photographie sa pizza.'], peintre: ['Le peintre dessine la salle sur sa serviette.'],
  poete: ['Le poète écrit sur la nappe.'], marin: ['Le marin dit qu’à Naples, il y a mieux. Il ment.'],
  photographe: ['Le photographe veut prendre Marco devant le four.'], lyceenne: ['La lycéenne fait ses devoirs en mangeant.'],
  maman: ['La maman demande un petit bout de pâte pour son gamin.'], concierge: ['Le concierge connaît tout le monde ici. Méfiez-vous.'],
  vedette: ['La dame aux lunettes noires, ce ne serait pas une vedette ?'], ramoneur: ['Le ramoneur a laissé une trace noire sur la chaise.'],
};
// Lignes d'un métier sur la salle (service) : pizzaiolo et commis parlent des commandes, la salle parle des clients.
function motsSalle(metier) {
  const cuisine = metier === 'pizzaiolo' || metier === 'commis', l = [];
  for (const t of TABLES) {
    const g = groupeTable(t); if (!g) continue;
    const cs = convivesDe(t), x = { femme: g.femme, pluriel: g.pluriel, civ: 'Monsieur' };
    const remplace = s => contracte(metEnForme(s, x).replace(/^G\b/, majusculeP(g.txt)).replace(/\bG\b/g, g.txt).replace(/\bP\b/g, RECETTES[cs.find(c => c.etat === 'attend')?.commande || cs[0].commande]?.nom || 'pizza'));
    const attend = cs.filter(c => c.etat === 'attend'), mange = cs.filter(c => c.etat === 'mange');
    if (cuisine) {
      if (attend.length) l.push(...['Une P pour G, ça vient !', 'Elle est pour qui, celle-là ? Ah, pour G.', 'G <a|ont> demandé une P bien cuite.'].map(remplace));
      continue;
    }
    if (attend.length) {
      l.push(...SALLE_ATTEND.map(remplace));
      if (attend.some(c => (c.attente || 0) > R.patienceTable * .5)) l.push(...SALLE_IMPATIENTE.map(remplace));
    }
    if (mange.length) l.push(...SALLE_MANGE.map(remplace));
    const [gen, age] = profil(cs[0]);
    const cle = g.couple ? 'couple' : cs.length >= 3 ? 'tablee' : cs.length === 2 ? (g.femme ? 'dames' : cs.every(c => !estFemme(c)) ? 'messieurs' : null)
      : gen === 'f' ? (age === 'v' ? 'vieilleF' : age === 'j' ? 'demoiselle' : 'dame') : (age === 'v' ? 'vieuxM' : age === 'j' ? 'jeuneH' : 'monsieur');
    if (cle) l.push(...SALLE_PAR_GROUPE[cle].map(remplace), ...SALLE_PAR_GROUPE[cle].map(remplace));   // deux fois : plus souvent que les lignes générales
    for (const c of cs) if (PAR_PERSO[c.nom] && TABLES.length > 1) l.push(...PAR_PERSO[c.nom]);
  }
  if (!cuisine) {
    const libres = TABLES.filter(t => t.places.every(p => !p.client));
    if (TABLES.length && libres.length === TABLES.length) l.push(TABLES.length === 1 ? 'La table est libre. Pourvu qu’il vienne quelqu’un.' : 'Toutes les tables sont libres. On souffle.');
    else if (libres.length && TABLES.length > 1) l.push(`${majusculeP(nomTable(libres[0]))} est libre, je la prépare.`, `Je débarrasse ${nomTable(libres[0])}.`);
    if (typeof FILE !== 'undefined' && FILE.length) l.push(FILE.length > 1 ? `${FILE.length} clients attendent pour payer.` : `${majusculeP(groupeCaisse(FILE[0]))} attend pour payer.`);
  }
  return l;
}
const groupeCaisse = c => { const [g, age] = profil(c); return g === 'f' ? (age === 'v' ? 'la vieille dame' : age === 'j' ? 'la demoiselle' : 'une dame') : (age === 'v' ? 'le vieux monsieur' : age === 'j' ? 'le jeune homme' : 'un monsieur'); };

/* ---------------- l'équipe : beaucoup plus de répliques, accordées à qui parle ---------------- */
// S'ajoutent aux répliques de PAROLES_EQUIPE (js/paroles.js), par métier et par moment.
const PLUS_EQUIPE = {
  pizzaiolo: {
    matin: ['La braise a tenu toute la nuit.', 'J’ai goûté la sauce. Elle est bonne aujourd’hui.', 'Le bois est sec, ça va chauffer.', 'Bonjour ! La farine est arrivée ?',
      '[f] Je suis {prêt|prête}, patron. Le four aussi.', '{Arrivé|Arrivée} avant le boulanger, ce matin !'],
    service: ['Une qui sort, une qui rentre !', 'Attention, la pelle !', 'Elle a de belles bulles, celle-là.', 'Encore une ! Le four ne refroidit pas.',
      'Le four est à point, on envoie !', 'Qui veut la suivante ?'],
    calme: ['Je me suis {brûlé|brûlée}, c’est rien.', '[h] Un four, c’est comme une femme : il faut le comprendre.', 'Je pense à la mer, des fois. Ici, il n’y a que la Seine.',
      'Mon père faisait la pizza sur le port. Sans four, presque.', 'Les Parisiens mangent la croûte en dernier. Bizarre.', '[f] On me dit « pizzaiola », ici. Ça fait rire les clients.'],
  },
  serveuse: {
    matin: ['J’ai plié toutes les serviettes.', 'Les tables sont mises, patron.', 'J’ai lavé les vitres. On voit la rue, maintenant.', 'J’ai mis mes chaussures neuves. Erreur.',
      'Bonjour ! Il y avait déjà quelqu’un devant la porte.', '{Prêt|Prête} pour le coup de feu !'],
    service: ['Je m’en occupe !', 'J’y vais !', 'Pardon, pardon, je passe !', 'Deux minutes et j’arrive !', 'J’ai trois choses en tête, Marco, pas une de plus.',
      '[f] Encore un monsieur qui m’appelle « ma jolie ». Je souris, ça fait des pourboires.', '[f] On me siffle comme un chien, à la table d’à côté. « Mademoiselle ! »'],
    calme: ['Mes pieds ! Je m’assieds deux minutes.', 'Le monsieur au chapeau est encore venu.', 'On respire un peu.', 'J’ai eu vingt centimes de pourboire. Le luxe.',
      '[f] Ma mère voulait que je sois sténodactylo.', '[f] Un client m’a proposé le cinéma. J’ai dit que ma mère m’attendait.', '{Fatigué|Fatiguée}, mais {content|contente}.',
      'Il paraît qu’on va avoir le téléphone dans la rue.'],
  },
  commis: {
    matin: ['J’ai trié les tomates, les moches pour la sauce.', 'J’ai balayé la farine d’hier.', 'Bonjour ! J’ai rapporté du bois.', 'Le boulanger m’a donné un croissant.'],
    service: ['Pâte prête, patron !', 'Je n’ai plus de bras !', 'Elle lève, elle lève…', 'Encore une boule, et une autre !', 'Ça colle aux doigts, ce matin.'],
    calme: ['Mon père dit que je ferai jamais rien. Je fais des pizzas.', 'Si je mets de côté, j’achète une Vespa en juin.', 'Vous m’apprendrez le four, un jour ?',
      'J’ai un cousin à Turin. Il travaille chez Fiat.', 'Je me suis {coupé|coupée} avec le couteau à pain.'],
  },
  caissier: {
    matin: ['J’ai mis la monnaie en rouleaux.', 'Tout est compté, tout est noté.', 'La caisse sent le neuf.'],
    service: ['Merci, bonne journée !', 'Je vous rends la monnaie !', 'Un billet de dix ? Je cherche…', 'Au suivant !'],
    calme: ['À ce train-là, on paie le loyer jeudi.', 'Personne ne laisse de pourboire à la caisse.', 'Les nouveaux francs, on s’y fait.'],
  },
};
// les lignes d'un employé, accordées à son genre (Rosa, Mado : « brûlée »)
const lignesEmploye = (a, liste) => pour(a, liste, { femme: estFemme(a), jeune: false, vieux: false, seul: true, couple: false, pluriel: false, civ: civilite(a) });

/* ---------------- les cartes accordées ---------------- */
// Le client sans le sou (js/evenements.js) : il ou elle, et l'époque (une femme sort rarement avec son propre argent).
function texteSansSou(c) {
  const [g, age] = profil(c);
  if (g === 'f') return {
    titre: 'Elle n’a pas un sou',
    texte: age === 'j' ? 'Elle fouille son sac, rougit… vide. « Papa m’a donné juste de quoi prendre le métro. Je peux faire la plonge, monsieur ? »'
      : age === 'v' ? 'Elle ouvre son porte-monnaie : deux boutons et un ticket de bus. « Mon petit, je peux faire la vaisselle ? »'
        : 'Elle fouille son sac à main, rougit… vide. « C’est mon mari qui tient le porte-monnaie. Je peux faire la plonge ? »',
    plonge: 'Elle pétrit la pâte pour payer sa pizza.', file: 'Elle repart, toute rouge. Tout le quartier parle de ta générosité. ★ +0,05',
  };
  return {
    titre: 'Il n’a pas un sou',
    texte: age === 'j' ? 'Il retourne ses poches : un ticket de cinéma et trois billes. « Je peux faire la plonge, patron ? »'
      : 'Il fouille ses poches, rougit… vides. « Je peux faire la plonge, patron ? »',
    plonge: 'Il pétrit la pâte pour payer sa pizza.', file: 'Tout le quartier parle de ta générosité. ★ +0,05',
  };
}
// Un client parti fâché (la carte d'apprentissage, js/postes.js)
const texteFache = c => estFemme(c)
  ? { titre: 'Une cliente est partie', texte: 'Elle a trop attendu. Tu perds seulement sa commande.' }
  : { titre: 'Un client est parti', texte: 'Il a trop attendu. Tu perds seulement sa commande.' };

/* ---------------- la banque de répliques de Muse (branche proposition-didier, a/repliques.json, 14 déc.) ----------------
   Reprises ici avec leurs conditions traduites (« ne citer que ce qui est vrai ») ; corrigées où Muse se trompait
   de personnage (le concierge est un homme, la petite yé-yé une fille). */
const MUSE_EQUIPE = {"enzo": {"matin": ["Le four chauffe, patron !", "À Naples, on chante en cuisine. Ici, on sue.", "Bonjour ! La pâte a bien levé."], "service": ["Deux Margherita, ça vient !", "Chaud devant !", "Il tire bien, le four, aujourd’hui."], "calme": ["Tu sais pourquoi la pizza est ronde ? Moi non plus.", "Un jour, je chanterai au cabaret.", "La pâte lève, moi je rêve."]}, "rosa": {"matin": ["Mon Marco, tu as dormi ?", "Le four est prêt, comme toujours.", "Bonjour, mon petit."], "service": ["Rien ne brûlera avec moi.", "Doucement, mais sûrement.", "La pâte, ça se respecte."], "calme": ["Tu manges, au moins ?", "Ma mère faisait la pâte à la main, sans balance.", "Assieds-toi deux minutes, va."]}, "lino": {"matin": ["Mon four, je lui parle. Il m’écoute mieux que ma femme.", "Bonjour patron, le four est chaud."], "service": ["Je sors ça quand c’est doré, pas avant.", "Attention, ça dore vite !", "Mon four ne ment jamais."], "calme": ["Laissez-moi mon four, je m’en occupe.", "Un four, ça s’apprivoise."]}, "toni": {"matin": ["Bonjour patron ! J’ai sorti la farine.", "Je suis là, je suis là !"], "service": ["Une pâte, une !", "J’en pétris une autre ?", "Ça va vite, aujourd’hui !"], "calme": ["Patron, c’est vrai que le Vésuve fume encore ?", "Ma mère dit que je sens la pizza, même le dimanche.", "Vous m’apprendrez la Napoletana ?"]}, "albert": {"matin": ["La caisse est juste, au centime.", "Bonjour, patron. Les comptes sont tenus."], "service": ["Ça encaisse, ça encaisse.", "Il me faut de la monnaie, patron."], "calme": ["En 1936, on faisait la queue pour moins que ça.", "Je tiens les comptes comme on tient sa langue.", "Un franc par-ci, un franc par-là…"]}, "lucia": {"matin": ["Bonjour, Marco. La salle est prête.", "Les nappes sont impeccables."], "service": ["Je sers avec le sourire, ça aide.", "Doucement, les assiettes sont chaudes.", "Un client content laisse toujours un peu plus."], "calme": ["On respire, entre deux services.", "Mes chaussures sont neuves, mes pieds s’en plaignent."]}, "paulette": {"matin": ["Bonjour tout le monde !", "Allez, on va les faire rire, ces clients."], "service": ["Et une pizza pour le monsieur qui rit !", "Je cours, mais je ris en courant.", "La salle aime quand on plaisante."], "calme": ["Un petit café, et on repart.", "Rire, ça tient éveillé."]}, "momo": {"matin": ["Bonjour patron, la farine est là."], "service": ["Je pétris, je pétris…", "Encore une pâte, patron ?"], "calme": ["J’ai de la farine plein les manches.", "On souffle un peu ?"]}, "josette": {"matin": ["Bonjour, patron. La monnaie est comptée."], "service": ["Les centimes, ça s’additionne.", "Je rends la monnaie sans me tromper."], "calme": ["Les petits comptes font les grandes amitiés.", "Plus de clients, plus de centimes."]}, "yvette": {"matin": ["Bonjour ! Chez nous, la pizza, on l’appellerait une galette."], "service": ["Je sers, je sers, ne me pressez pas.", "Oups. Celle-là, je la paie."], "calme": ["Une galette à la tomate, voilà ce que c’est.", "Je m’y fais, à votre pâte."]}, "mireille": {"matin": ["Bonjour, patron. À l’heure, comme à la gare."], "service": ["À la gare de Lyon, ils mangeaient debout. Ici, ils traînent.", "Je connais les pressés, je les repère."], "calme": ["Un train de retard, ça s’attend. Une pizza aussi.", "On respire, le quai est calme."]}, "conchita": {"matin": ["Buenos días, patron !", "Bonjour ! Le soleil est avec nous."], "service": ["Je sers en chantant, ça va plus vite.", "¡Vamos, vamos ! Pardon, j’y vais."], "calme": ["Ma mère croit que je travaille chez un comte.", "Le dimanche, j’écris à Badajoz."]}, "ginette": {"matin": ["Bonjour, patron. Le quartier est déjà réveillé, je sais tout."], "service": ["Le monsieur du troisième ? Cocu, mais gentil.", "Je connais tout le monde, moi."], "calme": ["De mon temps, on servait la soupe.", "La concierge voit tout, entend tout."]}, "nanard": {"matin": ["Bonjour patron… je suis réveillé, promis."], "service": ["Je pétris, patron, je pétris.", "Encore une ? Bon, d’accord."], "calme": ["Patron, je peux goûter ? Juste le bord.", "Je dormais pas, je reposais mes yeux."]}, "vito": {"matin": ["Bonjour, Marco. Le four de ton père sentait pareil."], "service": ["Au Pallonetto, la pâte levait deux jours. Ici, ils sont pressés.", "Doucement, la pizza n’aime pas la hâte."], "calme": ["Mes genoux sont restés à Naples.", "C’est beau, ce que tu as fait, petit."]}, "henri": {"matin": ["Bonjour, patron. La caisse m’attend."], "service": ["La caisse, c’est comme la roulette : la maison gagne toujours.", "Je compte, je ne me trompe jamais."], "calme": ["Je reviens, je vais voir le temps qu’il fait.", "Monsieur Henri mise gros, mais prudemment."]}, "gennaro": {"matin": ["Bonjour ! À Capri, les Américaines applaudissaient."], "service": ["Et voilà, servie avec le sourire !", "Pardon, elle est tombée. On n’a rien vu."], "calme": ["Un jour, je retourne à Capri. Ou pas.", "La mer me manque, mais la pizza me retient."]}, "mado": {"matin": ["Bonjour, patron. Les gamins sont à l’école, je suis à vous."], "service": ["Je sers comme à la maison, généreusement.", "Encore une table, et je souffle."], "calme": ["C’est une tarte, au fond. Une tarte qui a voyagé.", "Mes trois gamins, ils ne mangent plus que ça."]}, "aldo": {"matin": ["Bonjour. Le four est à moi, aujourd’hui."], "service": ["Lino rêve, moi je cuis. Chacun son métier.", "Ça dore, ça sort, on enchaîne."], "calme": ["Un four bien tenu, c’est un four content.", "Je ne parle pas beaucoup, je cuis."]}};
const MUSE_CLIENTS = {"ouvrier": ["Une Marinara, patron, et vite fait.", "Après le chantier, ça fait du bien.", "On a une demi-heure pour manger, pas plus.", "La pâte est bonne, ça tient au corps."], "dame": ["Une Quattro, s’il vous plaît, monsieur.", "C’est charmant, chez vous.", "Je prendrai la même que la dernière fois.", "On m’avait dit beaucoup de bien de votre four."], "etudiant": ["Une Margherita, la moins chère possible.", "On partage à deux, on est étudiants.", "Avec un peu de pain, ça fera le repas.", "C’est meilleur qu’au restaurant universitaire."], "monsieur": ["Une Napoletana, comme à Naples, j’espère.", "L’addition, quand vous aurez un moment.", "Je lis mon journal en attendant, prenez votre temps.", "C’est propre, c’est net, j’apprécie."], "mamie": ["Une petite Marinara, mon petit.", "De mon temps, on ne connaissait pas ça.", "Vous me couperez la part en deux ?", "C’est bon, ça me rappelle le marché."], "jeunefemme": ["Une Margherita, s’il vous plaît.", "On m’a recommandé votre adresse.", "C’est joli, ces nappes.", "Je reviendrai avec une amie."], "jeunehomme": ["Une Diavola, bien piquante !", "On sort du cinéma, on a une faim de loup.", "La plus grande que vous ayez.", "Ça sent bon jusque dans la rue."], "facteur": ["Une Funghi, vite, la tournée m’attend.", "Je connais toutes les portes du quartier, la vôtre sent le mieux.", "Entre deux lettres, une part, c’est le bonheur.", "Demain, je repasse à la même heure."], "religieuse": ["Une Margherita, simplement, merci.", "C’est un repas de fête pour nous.", "Dieu vous bénisse, mon enfant, c’est délicieux.", "Nous prierons pour votre commerce."], "touriste": ["Une Margherita, la vraie, comme en Italie !", "On nous a dit : la meilleure de Paris.", "Je peux prendre une photo du four ?", "À la maison, on ne fait pas ça."], "anglaise": ["Une Margherita, please… pardon, s’il vous plaît.", "C’est charmant, very charming.", "On m’avait donné votre adresse à Londres.", "La pâte est… délicieuse, oui."], "employe": ["Le menu du midi, vite, le bureau m’attend.", "Une Napoletana et je repars.", "Ici, au moins, on mange assis.", "Le patron ne sait pas que je suis là."], "secretaire": ["Une Margherita, j’ai une heure, pas plus.", "Entre deux dossiers, ça fait du bien.", "C’est calme, ici, ça change du bureau.", "Je reviendrai avec les collègues."], "vendeuse": ["Une Ortolana, après la boutique.", "Debout toute la journée, assise enfin !", "C’est frais, ça se sent.", "La patronne ne doit pas savoir."], "infirmiere": ["Une Bianca, légère, après la garde.", "On mange à des heures impossibles, nous.", "Ça requinque mieux qu’un café.", "Merci pour le sourire, ça compte."], "yeye": ["Une Diavola, et que ça pique !", "Salut les copains, on mange où ? Ici !", "La guitare attendra, la pizza d’abord.", "C’est le nouveau truc, la pizza."], "supporter": ["Une Diavola avant le match !", "Si on gagne, je reviens fêter ça ici.", "Allez, vite, le coup d’envoi approche.", "Ça, c’est du carburant de supporter."], "peintre": ["Une Ortolana, les couleurs sont belles.", "Votre four, c’est un tableau.", "Je croque en mangeant, si ça ne dérange pas.", "La lumière, ici, est parfaite."], "chanteuse": ["Une Quattro, avant le cabaret.", "Il faut ménager la voix, mais la pizza, si.", "On chante mieux le ventre plein.", "Gardez-moi la table du fond, demain."], "concierge": ["Une Marinara, entre deux escaliers.", "Je sais tout sur tout le monde, ici.", "C’est moi qui envoie les locataires chez vous.", "Une part pour le chat de la cour aussi."], "critique": ["Une Napoletana. La cuisson, surtout, m’intéresse.", "Je note tout, sans en avoir l’air.", "La pâte… intéressante.", "On verra ce que vaut la suite."]};
const MUSE_IMPATIENCE = ["Elle arrive, ma pizza ?", "J’ai le temps de lire tout le journal.", "Ça fait un moment qu’on attend.", "Monsieur, s’il vous plaît, notre commande ?", "La faim n’attend pas, elle.", "On va finir par manger le menu.", "Excusez-moi, c’est pour bientôt ?", "Je commence à regarder l’heure.", "Sans vouloir presser… on attend."];
const MUSE_PRIX = { haut: ["Les prix ont monté, dites donc.", "C’est devenu cher, chez vous.", "À ce prix-là, elle a intérêt à être bonne.", "Mon portefeuille s’en souviendra.", "On paie le quartier, sans doute."], bas: ["À ce prix-là, je reviens demain.", "C’est donné, pour Paris.", "On en a pour son argent, ici.", "Moins cher qu’au bistrot, et meilleur.", "Je vais en parler aux collègues."] };
const MUSE_TABLE = { couple: ["On partage, comme toujours.", "Elle est bonne, hein ?", "Tu me passes le pain, chéri ?", "On reviendra pour notre anniversaire."], famille: ["Les enfants adorent, regardez-les.", "Une part pour chacun, pas de dispute.", "C’est notre sortie du dimanche.", "Papa, je peux regarder le four ?"] };
const MUSE_RESTES = { don1: ["Il en reste une : partagez-la.", "Une dernière, pour l’équipe.", "Coupez-la en parts, elle est pour vous."], donN: ["Il en reste : c’est pour vous, l’équipe.", "Pas de gaspillage chez moi, mangez.", "Vous avez bien travaillé, régalez-vous.", "Une part pour chacun, et on rentre.", "Le four a été généreux, ce soir."], recu1: ["Une part chacun, on partage.", "Merci, patron, même une part, ça compte.", "La dernière est toujours la meilleure."], recuN: ["Merci, patron ! Ça, c’est un patron.", "On mange comme des rois, ce soir.", "Elle est encore chaude, en plus !", "[h] Ma femme ne me croira pas.", "Après un service pareil, ça fait du bien.", "On trinque avec de l’eau, patron ?"] };
// les lignes de Muse qui citent une pizza précise (« Deux Margherita, ça vient ! ») ne sont pas gardées : elles ne seraient pas vraies
for (const m of Object.values(MUSE_EQUIPE)) for (const k in m) m[k] = m[k].filter(l => !Object.values(RECETTES).some(r => l.includes(r.nom)));
// ce qu'un client dit de plus, selon qui il est, sa table, le prix (appelée par motClient, js/paroles.js)
function motsClientPlus(c) {
  const t = c.place?.table, cs = t ? convivesDe(t) : [], k = c.commande;
  if (k && RECETTES[k] && typeof prixDe === 'function') {
    const r = prixDe(k) / RECETTES[k].prix;
    if (r > 1.04 && Math.random() < .5) return MUSE_PRIX.haut;
    if (r < .96 && Math.random() < .5) return MUSE_PRIX.bas;
  }
  if (c.etat === 'mange' && cs.length === 2 && estFemme(cs[0]) !== estFemme(cs[1]) && Math.random() < .4) return MUSE_TABLE.couple;
  if (c.etat === 'mange' && cs.length >= 3 && cs.some(x => x.nom === 'maman') && Math.random() < .5) return MUSE_TABLE.famille;
  if (MUSE_CLIENTS[c.nom] && Math.random() < .45) return MUSE_CLIENTS[c.nom];
  return null;
}
