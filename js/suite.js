'use strict';
// La suite de l'histoire : Giulia par l'histoire, la bague de la nonna (une dette rachetée par mandats), la fin de la première saison,
// les parties 3 à 5 (le triporteur, l'épicerie de Giuseppe, les Boulevards) et les fins.
// Choix de Samuel, 13 déc. : « lieux existants et cartes » (pas de nouveau lieu ni de nouveau personnage : le gel tient) ;
// la bague devient la dette de la Mamma, la Mamma ne vient à Paris qu'à la vraie fin, Giulia se présente d'elle-même.
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.
//
// État commun aux deux maisons : S.suite (dans COMMUNS). La dette est dans S.fil (fil.dette, fil.mandats).
//   saison : la fin de la première saison est vue (la partie 3 commence)
//   tri : { etape: 'propose'|'achete', de: 'lulu'|'nino', jours, paquets: 'oui'|'non' }   partie 3, le triporteur
//   epi : { etape: 'propose'|'reprise', factures: 'avec'|'sans', rivaux: 'oui'|'non', caisses: 'dit'|'tu', jours }   partie 4
//   bd  : { etape: 'lettre'|'economise'|'reste'|'signe'|'ouvert', associe: 'oui'|'non', jourSigne }   partie 5
//   pere : 'goute'|'froid'   le père de Giulia ; fin : 'table'|'patron'|'petite'
// Chiffres « à régler » par l'Économie : SUITE_PRIX.

const SUITE_PRIX = { dette: 300, triLulu: 120, triNino: 60, livraison: 4.5, paquets: 10, epicerie: 400, epiAvec: 18, epiSans: 28, rivaux: 20,
  bail: 1200, boulevards: 45, partAssocie: 15 };
const suite = () => S.suite ||= {};
const plurielS = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

// ---------------- qui est où ----------------
function sauvesDesMaisons() {   // les deux sauvegardes (ici, et l'autre si elle existe), même si l'autre n'est pas encore ouverte
  const autreId = RESTAURANT === 'trattoria' ? 'pizzeria' : 'trattoria';
  const autre = sallesEnMemoire.has(autreId) ? salleEnMemoire(autreId).s : sauveLue(cleRestaurant(autreId));
  return [S, autre].filter(Boolean);
}
const nomsEngages = () => sauvesDesMaisons().flatMap(s => personnesDe(s).map(p => p.nom));
const giuliaEngagee = () => !suite().giuliaPartie && nomsEngages().includes('giulia');
const giuliaProche = () => giuliaEngagee() && Math.max(...sauvesDesMaisons().map(s => s.giulia?.pas || 0)) >= 5 && suite().epi?.caisses !== 'tu';
const commisPourLivrer = () => nomsEngages().find(n => categorie(n) === 'commis');
const histoireNino = () => S.histoireMarco || sauveLue(cleRestaurant('trattoria')).histoireMarco;
function ouiTotal() {   // les « oui » à Nino : ceux de La Fornace (js/commercants.js) et ceux de la suite
  const s = suite();
  return ouiNino() + [s.tri?.de === 'nino', s.tri?.paquets === 'oui', s.epi?.factures === 'sans', s.epi?.rivaux === 'oui', s.bd?.associe === 'oui'].filter(Boolean).length;
}
const pacteTenu = () => histoireNino()?.issue === 'pacte' || suite().bd?.associe === 'oui';
const detteRestante = () => fil().dette ?? (fil().lettres ? SUITE_PRIX.dette : null);   // null : la Mamma n'en a pas encore parlé
const bagueRachetee = () => fil().dette === 0 || !!suite().mammaVenue;   // mammaVenue : anciennes parties où la Mamma est déjà venue (fin de saison d'avant le 13 déc.)
const saisonFinie = () => !!suite().saison;

// Où en est la suite : 1 boui-boui, 2 La Fornace, 3 triporteur, 4 épicerie, 5 Boulevards. (Les ellipses de saison ont leur propre
// partieHistoire, js/saisons.js ; la fin de saison leur demande la partie 3 par ouvrePartie.)
function partieDeLaSuite() {
  const s = suite();
  if (!fornaceOuverte()) return 1;
  if (!s.saison) return 2;
  if (s.tri?.etape !== 'achete' || (S.chapitre || 1) < 4) return 3;
  if (s.epi?.etape !== 'reprise' || (S.chapitre || 1) < 5) return 4;
  return 5;
}
// Les chapitres attendent l'histoire (js/economie.js, CHAPITRES) : le triporteur avant « L'héritage », l'épicerie avant « Devenir incontournable ».
const suitePrete = n => n === 3 ? suite().tri?.etape === 'achete' && (suite().tri.jours || 0) >= 4
  : n === 4 ? suite().epi?.etape === 'reprise' && (suite().epi.jours || 0) >= 4 : true;

// ---------------- Giulia se présente d'elle-même (jour 2) ----------------
Object.assign(CARTES, {
  suiteGiulia: { sur: 'Le deuxième matin', titre: 'Une jeune femme à la porte', perso: 'giulia',
    texte: 'Elle tient un journal plié à la page des petites annonces. Il n’y a pas d’annonce. « Je m’appelle Giulia. Je passe tous les soirs devant chez vous, ça sent Naples jusqu’au métro. Je sais porter quatre assiettes. » Elle n’attend pas la réponse : elle noue déjà un tablier.' },
  suiteGiuliaPlusTard: { sur: 'Le deuxième matin', titre: '« Je repasserai »', perso: 'giulia',
    texte: 'Elle replie son journal sans se vexer. « Le jour où vous aurez trop de clients, je serai la première sur votre liste. » Elle l’est : dans le Carnet, Giulia est la première des serveuses.' },
});
function giuliaParLHistoire() {
  const s = suite();
  if (s.giulia || RESTAURANT !== 'pizzeria' || (S.jour || 1) < 2 || S.achats?.giulia || nomsEngages().includes('giulia') || ESSAI_QUARTIER) return false;
  s.giulia = 'vue'; sauve();
  carte('suiteGiulia', [
    { txt: 'L’engager · sans frais', perso: 'giulia', act: () => {
      s.giulia = 'engagee'; S.achats.giulia = 1; (S.equipe ||= {}).giulia = 'giulia'; engage('giulia', 'giulia'); ditEnArrivant('giulia'); sauve();
    } },
    { txt: 'Pas encore', act: () => { s.giulia = 'plusTard'; sauve(); carte('suiteGiuliaPlusTard', undefined, true); } },
  ], true);
  return true;
}

// ---------------- la bague de la nonna : les mandats (envoyés de la poste de Mlle Simone, rue du Temple) ----------------
function choixMandats(apres, non) {   // les boutons d'une lettre de Naples, quand il reste quelque chose à racheter
  const reste = detteRestante(), l = [];
  if (!reste) return [{ txt: apres || 'Ranger la lettre' }];
  for (const m of [50, 100]) if (m < reste - 1e-9 && S.argent >= m) l.push({ txt: `Envoyer un mandat · ${francs(m)}`, act: () => envoieMandat(m) });
  // tout le reste d'un coup quand la caisse le permet (parcours du 17 déc. : avec 50 ou 100 F par dimanche, la bague n'était
  // jamais rachetée avant les Boulevards, les dimanches étant pris aussi par la fin de saison et la petite maison)
  if (S.argent >= reste) l.push({ txt: `${reste > 100 ? 'Tout racheter' : 'Le dernier mandat'} · ${francs(reste)}`, act: () => envoieMandat(reste) });
  if (non) l.unshift({ txt: non });   // la première lettre : la promesse d'abord
  else l.push({ txt: l.length ? 'Pas cette semaine' : `Pas de quoi (reste ${francs(reste)})` });
  return l;
}
function envoieMandat(m) {
  const f = fil();
  f.dette = arrondiF(Math.max(0, detteRestante() - m)); f.mandats = (f.mandats || 0) + 1;
  S.argent -= m; const j = journee(); j.mandats = (j.mandats || 0) + m; sauve();
  if (f.dette === 0) {
    CARTES.suiteBague = { sur: 'Poste de la rue du Temple · Le dernier mandat', titre: 'La bague est rachetée', perso: 'marco',
      texte: 'Mlle Simone tamponne le mandat deux fois, « pour porter chance ». Dix jours plus tard, une carte postale de Naples : la Mamma a remis la bague de la nonna à son doigt. Au dos, une seule ligne : « Maintenant, je peux venir. »' };
    carte('suiteBague', [{ txt: 'Viens, Mamma.' }], true);
  } else annonce(`Mlle Simone a tamponné le mandat : ${francs(m)} pour Naples. Il reste ${francs(f.dette)} pour la bague.`);
}

// Les lettres du dimanche (remplacent celles de la version « optimisation ») : la première dit la dette, les suivantes suivent l'histoire.
function lettresDeNaples() {
  const h = histoireNino(), s = suite(), ninoVenu = !!h && h.scene !== 'huile';
  const l = [
    ['La bague de la nonna', '« Mon Marco, je ne t’ai pas tout dit. La bague de ta nonna n’est pas perdue : je l’ai laissée au Mont-de-Piété de la via Toledo pour payer ton billet. Trois cents francs de chez toi, et elle revient dans la famille. Ne te presse pas. Mange. » Marco sait maintenant ce qu’il doit à Naples.', 'Je la rachèterai, Mamma.'],
    ['Le four de ton père', '« Le four de ton père est rallumé. Ce sont eux qui l’ont pris. La nuit, ils n’y cuisent pas du pain. Tu as eu raison de refuser, ce soir-là. Ne reviens pas, mon fils. Pas encore. »'],
    ninoVenu ? ['La mère de Nino', '« La mère de Nino dit qu’il est à Paris, et qu’il a de l’argent. Méfie-toi de lui comme de la mer en mars. Il était gentil, petit. Les gentils, ils les prennent en premier. »']
      : ['Le train de nuit', '« Le prêteur de la via Toledo m’a montré la bague. Il la garde au chaud, il dit. Toi, envoie seulement ce que ta maison peut donner. Et dis-moi si elle a des nappes. »'],
    h?.issue === 'pacte' ? ['« On m’a dit »', '« On m’a dit que tu gardes une table pour eux, le jeudi. Je n’ai pas répondu. Ton père aussi avait commencé par une table. »']
      : h?.issue === 'rupture' || h?.issue === 'epicerie' ? ['« On m’a dit »', '« On m’a dit que tu leur as tenu tête. Je n’ai pas dormi, et puis j’ai ri toute seule dans la cuisine. Ton père aurait fait pareil, s’il avait osé. »']
      : ['Les nappes', '« J’ai rêvé de ta trattoria. Il y avait des nappes blanches, et ta sœur qui riait. Écris-moi la couleur des nappes. »'],
    ['Ta sœur Sofia', '« Sofia a trouvé une place chez une couturière de la via Chiaia. Elle dit qu’elle viendra à Paris avant moi, et qu’elle prendra le train de nuit toute seule. Je lui ai dit non. Elle a dit oui. Tu la connais. »'],
    s.tri?.paquets === 'oui' ? ['Les paquets', '« Ici on raconte que ton triporteur porte autre chose que des pizzas. Je dis que ce n’est pas vrai. Dis-moi que ce n’est pas vrai, Marco. »']
      : ['Le triporteur', '« Un triporteur ! Ton grand-père livrait le pain en charrette, et il chantait. Est-ce que ton livreur chante ? Il faut qu’il chante. »'],
    s.epi?.factures === 'sans' ? ['L’huile', '« La cousine de Nino vend de l’huile à Paris, paraît-il. Chez toi. Sans papiers. Ton père tenait ses factures dans une boîte à biscuits. Achète une boîte à biscuits. »']
      : ['L’épicerie', '« Une épicerie, en plus ! Giuseppe, je l’ai connu : il me volait sur le poids des olives quand on avait vingt ans. Garde sa balance, elle est fausse en ta faveur. »'],
    ['L’hiver', '« Il fait froid, même à Naples. Je tricote un cache-col pour toi et un pour la fille qui te sert, tu sais laquelle. Ne fais pas cette tête, les mères savent. »'],
  ];
  const n = fil().lettres || 0;
  if (n < l.length) return l[n];
  return detteRestante() ? ['Un mot de Naples', `« Rien de neuf, sauf la mer. Le prêteur demande de tes nouvelles. » Il reste ${francs(detteRestante())} pour la bague.`] : null;
}

// ---------------- la fin de la première saison (sans la Mamma) ----------------
function finDePremiereSaison() {   // un dimanche, chapitre 3 atteint et La Fornace ouverte (appelée par matinFil, js/fil.js)
  const s = suite(), h = histoireNino(), f = fil();
  s.saison = S.jour; f.finVue = true; sauve();
  if (typeof ouvrePartie === 'function') ouvrePartie(3);   // l'ellipse « Septembre 1964 » le matin suivant (js/saisons.js)
  const nb = nomsEngages().length;
  const nino = h?.issue === 'pacte' ? 'Le jeudi, une table reste à « eux ». Marco a cessé de se demander si c’était cher.'
    : h?.issue ? 'La table du fond est à tout le monde. Le pardessus ne passe plus que de loin, sur l’autre trottoir.'
    : 'Personne de Naples n’est venu frapper. Il se méfie de ce calme.';
  const giulia = giuliaProche() ? 'Devant La Fornace, Giulia l’attend avec deux cafés. Elle ne dit pas pourquoi elle est venue un dimanche.'
    : giuliaEngagee() ? 'Samedi, Giulia lui a dit « bon dimanche, patron ». Patron. Il n’aime pas ce mot dans sa bouche.'
    : 'Il pense à la fille au journal plié. Elle travaille ailleurs, maintenant.';
  const reste = detteRestante();
  const bague = !reste ? 'Dans sa poche, la carte postale de la Mamma : la bague est à son doigt.'
    : (f.mandats ? `Dans sa poche, le reçu d’un mandat. Il reste ${francs(reste)} à rendre à la via Toledo.` : `La bague de la nonna dort toujours via Toledo. ${francs(reste)}.`);
  CARTES.suiteSaison = { sur: 'Dimanche · Fin de la première saison', titre: 'Ce qui est à lui', perso: 'marco',
    texte: `Les deux rideaux sont baissés. Marco fait le tour du quartier, rue des Lilas puis rue des Acacias, et compte ce qui est à lui : deux fours, une enseigne, ${nb > 1 ? enLettres(nb) + ' personnes qui comptent' : nb ? 'une personne qui compte' : 'personne d’autre pour compter'} sur lui. ${nino} ${giulia} ${bague} En rentrant, Lulu lui fait signe : au fond du garage, sous une bâche, il y a un vieux triporteur.` };
  carte('suiteSaison', [{ txt: 'L’été commence' }], true);
}

// ---------------- partie 3 : le triporteur (été) ----------------
Object.assign(CARTES, {
  suitePaquets: { sur: 'Le triporteur · jeudi', titre: 'Des paquets pour un ami', perso: 'marco',
    texte: 'Nino s’accoude au comptoir. « Ton triporteur va partout, maintenant. Un ami a des petits paquets, pas plus gros qu’une boîte de sucre. Tu les poses avec les pizzas, c’est tout. Dix francs la tournée. »' },
  suitePere: { sur: 'Samedi soir', titre: 'Le Turinois', perso: 'giulia',
    texte: 'Un homme en costume gris s’assied sans regarder la carte. Giulia pâlit : c’est son père. Il méprise les Napolitains, et il le dit assez fort pour la salle. « Une pizza. Qu’on voie ce que ma fille porte toute la journée. »' },
});
function matinTriporteur() {
  const s = suite(), t = s.tri ||= {};
  if (t.etape === 'achete') {
    if (!t.paquets && estJeudi() && (S.jour - t.jour) >= 3 && ninoEstVenu()) {
      carte('suitePaquets', [
        { txt: `Prendre les paquets · ${francs(SUITE_PRIX.paquets)} par jour`, act: () => { t.paquets = 'oui'; sauve(); } },
        { txt: 'Livrer des pizzas, rien d’autre', act: () => { t.paquets = 'non'; sauve(); annonce('Nino sourit : « Comme tu veux. Tu as toujours été comme ça. »'); } },
      ], true);
      return true;
    }
    if (!s.pere && giuliaEngagee() && dateDuJour().getDay() === 6 && (S.jour - t.jour) >= 2) {
      carte('suitePere', [
        { txt: 'Lui faire la meilleure Margherita', act: () => { s.pere = 'goute'; for (const x of sauvesDesMaisons()) if (x.giulia) x.giulia.pas = (x.giulia.pas || 0) + 1; sauve();
          annonce('Il a tout mangé sans un mot, puis laissé un pourboire exact. Dans la cuisine, Giulia rit en essuyant les verres.'); } },
        { txt: 'Le servir comme les autres', act: () => { s.pere = 'froid'; sauve(); annonce('Il a payé et il est parti. Giulia n’a pas parlé de la soirée.'); } },
      ], true);
      return true;
    }
    return false;
  }
  if (t.vu === S.jour || (t.etape === 'propose' && S.argent < SUITE_PRIX.triNino && (S.jour - t.vu) < 3)) return false;
  t.etape = 'propose'; t.vu = S.jour; sauve();
  const qui = commisPourLivrer(), nom = qui ? NOM_AFF[qui] || qui : 'Le commis';
  CARTES.suiteTri = { sur: 'Le triporteur · rue des Acacias', titre: 'Le vieux triporteur de Lulu', perso: 'lulu',
    texte: `${qui ? nom + ' a' : 'Lulu a'} un cousin à Belleville qui livre des pizzas à vélo. Les bureaux de la rue du Temple appellent pour midi. Lulu tire la bâche : un triporteur rouillé mais solide, avec une caisse isotherme. « Cent vingt francs, et je te règle les freins. »` + (qui ? '' : ' Il faudra un commis pour livrer.') };
  const choix = [];
  if (S.argent >= SUITE_PRIX.triLulu) choix.push({ txt: `Celui de Lulu · ${francs(SUITE_PRIX.triLulu)}`, act: () => achatTriporteur('lulu') });
  if (ninoEstVenu() && S.argent >= SUITE_PRIX.triNino) choix.push({ txt: `Un neuf, par Nino · ${francs(SUITE_PRIX.triNino)}`, act: () => achatTriporteur('nino') });
  choix.push({ txt: S.argent >= SUITE_PRIX.triLulu ? 'Plus tard' : `Plus tard (${francs(S.argent)} / ${francs(SUITE_PRIX.triLulu)})` });
  carte('suiteTri', choix, true);
  return true;
}
function achatTriporteur(de) {
  const t = suite().tri; t.etape = 'achete'; t.de = de; t.jour = S.jour; t.jours = 0;
  S.argent -= de === 'nino' ? SUITE_PRIX.triNino : SUITE_PRIX.triLulu; sauve();
  annonce(de === 'nino' ? 'Un triporteur neuf, peint en rouge, sans plaque. Nino a dit qu’il était « tombé d’un camion ». L’agent du carrefour l’a regardé longtemps.'
    : 'Lulu a réglé les freins et repeint « Chez Marco » sur la caisse. Les livraisons commencent demain midi.');
}

// ---------------- partie 4 : l'épicerie de Giuseppe (automne) ----------------
Object.assign(CARTES, {
  suiteRivaux: { sur: 'L’épicerie · jeudi', titre: 'Les autres restaurants', perso: 'marco',
    texte: 'Nino a une liste : Chez Bruno, Le Vésuve, la Taverne de la rue de Turenne. « Tous veulent ta mozzarella. Tu les fournis, et c’est toi qui fixes les prix du quartier. » Des rivaux qui dépendent de Marco.' },
  suiteCaisses: { sur: 'L’épicerie · samedi', titre: 'Les caisses du fond', perso: 'giulia',
    texte: 'Giulia aide à l’épicerie le samedi matin. Elle a ouvert une caisse de Nino : de l’huile, et en dessous, des enveloppes fermées. Elle referme sans un mot et attend que Marco parle.' },
});
function matinEpicerie() {
  const s = suite(), e = s.epi ||= {};
  if (e.etape === 'reprise') {
    if (!e.factures) {
      CARTES.suiteFournisseurs = { sur: 'L’épicerie de Giuseppe', titre: 'Les fournisseurs ne viennent plus', perso: 'marco',
        texte: 'Les grossistes de Giuseppe ne livreront pas « un Napolitain ». Le lendemain, Nino gare une camionnette devant la porte : huile, pâtes, mozzarella de Naples. « Avec factures, je te fais le prix normal. Sans factures sur l’huile, tu gagnes dix francs de plus par jour. Personne ne compte l’huile. »' };
      carte('suiteFournisseurs', [
        { txt: `Avec factures · ${francs(SUITE_PRIX.epiAvec)} par jour`, act: () => { e.factures = 'avec'; sauve(); } },
        { txt: `Sans factures sur l’huile · ${francs(SUITE_PRIX.epiSans)} par jour`, act: () => { e.factures = 'sans'; sauve(); } },
      ], true);
      return true;
    }
    if (!e.rivaux && estJeudi() && (S.jour - e.jour) >= 3) {
      carte('suiteRivaux', [
        { txt: `Fournir les rivaux · ${francs(SUITE_PRIX.rivaux)} par jour`, act: () => { e.rivaux = 'oui'; sauve(); } },
        { txt: 'Garder ses habitués', act: () => { e.rivaux = 'non'; sauve(); annonce('Nino replie sa liste. « Une autre fois. » Il dit toujours ça.'); } },
      ], true);
      return true;
    }
    if (!e.caisses && e.factures === 'sans' && giuliaEngagee() && dateDuJour().getDay() === 6) {
      carte('suiteCaisses', [
        { txt: 'Tout lui dire', act: () => { e.caisses = 'dit'; e.factures = 'avec'; for (const x of sauvesDesMaisons()) if (x.giulia) x.giulia.pas = (x.giulia.pas || 0) + 1; sauve();
          annonce('Giulia a écouté jusqu’au bout : « Alors on arrête. Ensemble. » Le soir même, Marco a rendu les caisses à Nino. L’huile aura une facture.'); } },
        { txt: '« Ce n’est rien »', act: () => { e.caisses = 'tu'; sauve(); annonce('Giulia a hoché la tête. Elle n’a plus ouvert une seule caisse. Elle ne sourit plus tout à fait pareil.'); } },
      ], true);
      return true;
    }
    return false;
  }
  if (e.vu === S.jour || (e.etape === 'propose' && S.argent < SUITE_PRIX.epicerie && (S.jour - e.vu) < 3)) return false;
  e.etape = 'propose'; e.vu = S.jour; sauve();
  CARTES.suiteEpicerie = { sur: 'Rue des Lilas · L’épicerie de Giuseppe', titre: 'Giuseppe raccroche son tablier', perso: 'marco',
    texte: `« Quarante ans derrière le même comptoir. Mon dos dit stop. Je ne veux pas vendre à n’importe qui, et toi, tu connais mes bocaux. » ${francs(SUITE_PRIX.epicerie)}, la balance et le chat compris, et l’ardoise effacée. Un rayon d’huile, de pâtes et de mozzarella pour les habitués du quartier.` };
  carte('suiteEpicerie', [
    ...(S.argent >= SUITE_PRIX.epicerie ? [{ txt: `Reprendre l’épicerie · ${francs(SUITE_PRIX.epicerie)}`, act: repriseEpicerie }] : []),
    { txt: S.argent >= SUITE_PRIX.epicerie ? 'Pas encore' : `Il me faut du temps (${francs(S.argent)} / ${francs(SUITE_PRIX.epicerie)})` },
  ], true);
  return true;
}
function repriseEpicerie() {
  const e = suite().epi; e.etape = 'reprise'; e.jour = S.jour; e.jours = 0;
  S.argent -= SUITE_PRIX.epicerie; if (S.credit) { S.credit.du = 0; S.credit.fois = CREDITS_MAX; }
  sauve();
  annonce('Giuseppe a remis les clés et son tablier. « La balance est fausse de dix grammes. En ta faveur. » Le rayon rouvre demain.');
}

// ---------------- partie 5 : les Grands Boulevards (hiver) ----------------
Object.assign(CARTES, {
  suiteAssocie: { sur: 'Les Boulevards · jeudi', titre: 'Un associé discret', perso: 'marco',
    texte: 'Nino pose une enveloppe épaisse sur la table du fond. « Le bail des Boulevards, payé. Un associé qui ne vient jamais en cuisine. Il demande seulement un couvert le jeudi, et une petite part des soirs. »' },
  suiteReste: { sur: 'Les Boulevards', titre: 'Rester dans le quartier', perso: 'marco',
    texte: 'Marco répond à Monsieur Delorme qu’il est touché, et qu’il reste. Les Boulevards, c’est loin de la rue des Lilas. Ici, on l’appelle par son prénom.' },
});
function matinBoulevards() {
  const s = suite(), b = s.bd ||= {};
  if (b.etape === 'signe' && S.jour > b.jourSigne + 1) { inaugurationBoulevards(); return true; }
  if (b.etape === 'reste' && !s.fin && estDimanche() && S.jour > b.jourReste) { finPetiteMaison(); return true; }
  if (['signe', 'ouvert', 'reste'].includes(b.etape)) return false;
  if (!b.etape) {
    b.etape = 'lettre'; b.vu = S.jour; sauve();
    CARTES.suiteDelorme = { sur: 'Une lettre du boulevard du Temple', titre: 'Monsieur Delorme a faim de Naples', perso: 'marco',
      texte: `Armand Delorme, directeur du théâtre de la Gaîté-Temple, a dîné incognito à La Fornace. Il a une salle à reprendre à côté de son théâtre : un ancien bouillon, des miroirs, quarante couverts. « Les gens du spectacle dînent après minuit, Monsieur Bellini. » Le bail : ${francs(SUITE_PRIX.bail)}.` };
    carte('suiteDelorme', [
      { txt: 'Économiser pour le bail', act: () => { b.etape = 'economise'; sauve(); } },
      { txt: 'Rester dans le quartier', act: () => { b.etape = 'reste'; b.jourReste = S.jour; sauve(); carte('suiteReste', undefined, true); } },
    ], true);
    return true;
  }
  if (!b.associe && estJeudi() && ninoEstVenu()) {
    carte('suiteAssocie', [
      { txt: 'Accepter l’associé', act: () => { b.associe = 'oui'; signeBailBd(0); } },
      { txt: 'Payer le bail soi-même', act: () => { b.associe = 'non'; sauve(); annonce('Nino reprend l’enveloppe sans se vexer. « Il faudra économiser des semaines. » Il a raison.'); } },
    ], true);
    return true;
  }
  if (S.argent >= SUITE_PRIX.bail && b.vu !== S.jour) {
    b.vu = S.jour; sauve();
    CARTES.suiteBail = { sur: 'Boulevard du Temple', titre: 'Signer le bail', perso: 'marco',
      texte: `La caisse le permet. Monsieur Delorme attend avec le bail et un stylo-plume en or. ${francs(SUITE_PRIX.bail)}, et la salle aux miroirs est à Marco.` };
    carte('suiteBail', [{ txt: `Signer · ${francs(SUITE_PRIX.bail)}`, act: () => signeBailBd(SUITE_PRIX.bail) }, { txt: 'Pas encore' }], true);
    return true;
  }
  return false;
}
function signeBailBd(prix) {
  const b = suite().bd; b.etape = 'signe'; b.jourSigne = S.jour; S.argent -= prix; sauve();
  annonce('Le bail est signé. Pujol et ses ouvriers passent la nuit sur les miroirs : l’inauguration aura lieu après-demain soir.');
}

// ---------------- les fins ----------------
// La table de famille, le patron des Boulevards, la petite maison ; le retour à Naples reste la faillite (js/economie.js).
// La fin se lit sur trois fils : Nino (pacte, associé, « oui »), Giulia (proche ou non), la bague (rachetée ou non).
function inaugurationBoulevards() {
  const s = suite(), b = s.bd, h = histoireNino();
  b.etape = 'ouvert'; b.jourOuvert = S.jour;
  const sombre = pacteTenu() || ouiTotal() >= 3;
  const mamma = bagueRachetee() ? 'La Mamma est descendue du train de 7 h 12 avec une valise et un bocal de tomates. La bague de la nonna brille à son doigt.'
    : 'Une chaise reste vide : la Mamma a écrit qu’elle viendrait quand la bague serait rachetée.';
  if (sombre) {
    s.fin = 'patron';
    const giulia = giuliaEngagee() ? ' Le matin même, Giulia a rendu son tablier : « Je ne sers pas leurs tables, Marco. Ni le jeudi, ni les autres jours. »' : '';
    if (giuliaEngagee()) s.giuliaPartie = S.jour;
    CARTES.suiteFin = { sur: 'Boulevard du Temple · Le soir de l’inauguration', titre: 'Le patron des Boulevards', perso: 'marco',
      texte: `La salle aux miroirs est pleine : des actrices, un ministre, des gens qui ne regardent pas les prix. Marco serre des mains jusqu’à minuit.${giulia} ${bagueRachetee() ? 'La Mamma n’est pas venue. Elle a renvoyé la bague dans une enveloppe, sans un mot.' : 'De Naples, aucune lettre.'} Au fond, l’homme au pardessus lève son verre vers lui. Marco lève le sien. Il ne sait plus depuis quand il a cessé de dire non.` };
  } else {
    s.fin = 'table';
    const giulia = giuliaProche() ? `Giulia tient la salle, en robe bleue, et plus personne ne l’appelle « mademoiselle ». ${s.pere === 'goute' ? 'Son père, le Turinois, découpe sa pizza en silence, puis en demande une deuxième.' : 'Son père n’est pas venu. Elle a gardé sa chaise libre, au cas où.'}`
      : giuliaEngagee() ? 'Giulia sert les autres tables. Elle s’arrête une seconde à la leur, puis repart.' : 'Giulia n’est pas là. Marco a mis son couvert quand même.';
    const nino = h && h.scene !== 'huile' ? ' Nino arrive en retard, sans cadeau et sans paquet. Il s’assied, et pour la première fois depuis Naples, il ne propose rien.' : '';
    CARTES.suiteFin = { sur: 'Boulevard du Temple · Le soir de l’inauguration', titre: 'La table de famille', perso: 'marco',
      texte: `Au milieu de la salle aux miroirs, une seule table est dressée pour la famille. ${mamma} ${giulia}${nino} Marco reste debout, le torchon sur l’épaule. Il n’a pas faim. Il les regarde manger.` };
  }
  sauve();
  carte('suiteFin', [{ txt: 'La fin de l’histoire', act: ecranDeFin }], true);
}
function finPetiteMaison() {
  const s = suite(); s.fin = 'petite'; sauve();
  const lieu = S.bouibouiVendu ? 'La Fornace' : 'le boui-boui de la rue des Lilas';
  const texte = giuliaProche()
    ? `Dimanche, ${lieu} garde son rideau baissé. Sur la porte, une affichette écrite à la main : « Fermé pour mariage ». Madame Rose lance du riz, Raymond a fermé son café, Lulu a décoré le triporteur. ` + (bagueRachetee() ? 'La Mamma pleure dans son mouchoir. Puis elle enlève la bague de la nonna et la passe au doigt de Giulia.' : 'De Naples, un télégramme : « Pas sans la bague. Embrasse-la pour moi. » Giulia le garde dans son corsage toute la journée.')
    : `Marco a dit non aux Boulevards. Le dimanche, il fait la pizza pour Raymond, Lulu et Madame Rose, dans ${lieu} fermé aux autres. ` + (bagueRachetee() ? 'La Mamma est là, à la place du chef, et elle critique la pâte. ' : '') + 'C’est assez. C’est même beaucoup.';
  CARTES.suiteFin = { sur: 'Un dimanche, dans le quartier', titre: 'La petite maison', perso: 'marco', texte };
  carte('suiteFin', [{ txt: 'La fin de l’histoire', act: ecranDeFin }], true);
}

// ---------------- l'écran de fin (choix de Samuel, 17 déc. : « un écran de fin ») ----------------
// Après la carte d'une fin : le récit de ses choix, ses chiffres, les fins découvertes (toutes parties confondues), puis
// « Continuer à jouer » ou « Nouvelle partie » (l'accueil, pour choisir un emplacement). La faillite (le retour à Naples) compte aussi.
const FINS = { table: 'La table de famille', patron: 'Le patron des Boulevards', petite: 'La petite maison', naples: 'Le retour à Naples' };
function finsDecouvertes(id) {   // localStorage commun aux trois parties
  let l = []; try { l = JSON.parse(localStorage.getItem('pizzeria.fins') || '[]'); } catch (e) {}
  if (id && !l.includes(id)) { l.push(id); try { localStorage.setItem('pizzeria.fins', JSON.stringify(l)); } catch (e) {} }
  return l;
}
function recitDeFin() {   // les fils de la partie, une phrase chacun
  const s = suite(), h = histoireNino(), oui = ouiTotal(), l = [];
  l.push(h?.issue === 'pacte' ? 'Nino : tu as gardé sa table du jeudi.' : h?.issue === 'rupture' ? 'Nino : tu as rompu l’accord.'
    : h?.issue === 'epicerie' ? 'Nino : tu as refusé ses caisses et ouvert le rayon aux habitués.' : 'Nino : il n’a jamais eu prise sur toi.');
  if (oui) l.push(`${majuscule(enLettres(oui))} fois, tu lui as dit oui.`.replace('Une fois', 'Une seule fois'));
  l.push(s.giuliaPartie ? 'Giulia : elle a rendu son tablier.' : giuliaProche() ? 'Giulia : elle est restée à tes côtés, et plus encore.'
    : giuliaEngagee() ? 'Giulia : elle a servi chez toi, sans plus.' : 'Giulia : elle a travaillé ailleurs.');
  if (s.pere) l.push(s.pere === 'goute' ? 'Son père, le Turinois, a mangé ta meilleure Margherita.' : 'Son père, le Turinois, est reparti sans un mot.');
  const reste = detteRestante();
  l.push(bagueRachetee() ? `La bague de la nonna : rachetée${fil().mandats ? ` en ${plurielS(fil().mandats, 'mandat')}` : ''}.` : `La bague de la nonna : il restait ${francs(reste ?? SUITE_PRIX.dette)} à rendre.`);
  if (s.tri?.de) l.push(s.tri.de === 'nino' ? 'Le triporteur : « tombé d’un camion ».' : 'Le triporteur : celui de Lulu, freins réglés.');
  if (s.epi?.factures) l.push(s.epi.factures === 'sans' ? 'L’épicerie : de l’huile sans factures.' : 'L’épicerie : chaque bocal avec sa facture.');
  return l;
}
function ecranDeFin() {
  const id = suite().fin, vues = finsDecouvertes(id);
  const chiffres = [`${plurielS(S.jour || 1, 'jour')} de travail, jusqu’au ${dateDuJour().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`,
    `${servisCumul()} clients servis · ★ ${virguleEtoile(repChapitre())}`, `${francs(S.argent)} en caisse · ${plurielS(nomsEngages().length, 'employé')}`];
  CARTES.finEcran = { sur: 'Fin', titre: FINS[id] || 'Fin', classe: 'ellipse', texte: 'Paris, 1964. Ce que Marco a fait de sa saison :',
    contenu: x => {
      x.className = 'extra fin';
      const ul = document.createElement('ul'); for (const t of recitDeFin()) { const li = document.createElement('li'); li.textContent = t; ul.appendChild(li); }
      const c = document.createElement('p'); c.className = 'chiffres'; c.textContent = chiffres.join('\n');
      const f = document.createElement('p'); f.className = 'fins';
      f.textContent = `Fins découvertes : ${vues.filter(k => FINS[k]).length} sur ${Object.keys(FINS).length}\n` + Object.keys(FINS).map(k => vues.includes(k) ? FINS[k] : '? ? ?').join(' · ');
      x.append(ul, c, f);
    } };
  carte('finEcran', [{ txt: 'Continuer à jouer' }, { txt: 'Nouvelle partie', act: () => { sauve(); location.replace(location.pathname); } }], true);
}

// ---------------- le matin ----------------
// Une seule carte de la suite par matin, rien pendant l'apprentissage ni dans les sauvegardes d'essai (sauf ?fil).
function matinSuite() {
  if (!filActif() || !S.vus.encaisse) return '';
  if (giuliaParLHistoire() || fil().lettreJour === S.jour) return '';   // le dimanche, la lettre de Naples suffit
  const s = suite();
  if (!s.saison && fil().finVue) { s.saison = S.jour; s.mammaVenue = true; sauve(); }   // ancienne fin de saison, avec la Mamma
  if (!s.saison || s.saison === S.jour) return '';   // le matin de la fin de saison, sa carte suffit (le triporteur attend l'ellipse de septembre)
  for (const k of ['tri', 'epi']) if (s[k]?.etape && ['achete', 'reprise'].includes(s[k].etape)) s[k].jours = (s[k].jours || 0) + 1;
  if (s.tri?.etape !== 'achete') { matinTriporteur(); return ''; }
  if (matinTriporteur() || (S.chapitre || 1) < 4) return '';   // les paquets de Nino, le père de Giulia
  if (s.epi?.etape !== 'reprise') { matinEpicerie(); return ''; }
  if (matinEpicerie() || (S.chapitre || 1) < 5) return '';   // les fournisseurs, les rivaux, les caisses du fond
  matinBoulevards();
  return '';
}
// Le dimanche, la suite passe avant la lettre de Naples (fil.js) quand elle a une scène à jouer.
const dimancheSuite = () => suite().bd?.etape === 'reste' && !suite().fin && S.jour > suite().bd.jourReste;

// ---------------- le soir : ce que rapportent le triporteur, l'épicerie, les Boulevards ----------------
// Appelée au début du bilan (js/maisons.js) : l'argent entre dans les recettes du jour, les lignes vont au cahier.
function recettesSuite() {
  const s = S.suite, j = journee(); if (!s || j.suite) return;
  const l = [], hache01 = k => hache(S.jour * 13 + k);
  let gain = 0;
  if (s.tri?.etape === 'achete' && s.tri.jour < S.jour) {
    const qui = commisPourLivrer();
    if (!qui) l.push('Le triporteur est resté au garage : pas de commis pour livrer.');
    else {
      let n = 3 + Math.floor(hache01(1) * 4) + (reputation() >= 2.5 ? 1 : 0);
      const pluie = typeof meteoDuJour === 'function' && meteoDuJour(S.jour) === 'pluie';
      if (pluie) n = Math.max(1, Math.floor(n / 2));
      const froide = hache01(2) < .2; if (froide) n--;
      const g = arrondiF(n * SUITE_PRIX.livraison); gain += g;
      l.push(`Triporteur : ${plurielS(n, 'livraison')} par ${NOM_AFF[qui] || qui}, + ${francs(g)}` + (pluie ? ', sous la pluie' : '') + '.');
      if (froide) l.push('Une Margherita est arrivée froide rue de Bretagne : remboursée.');
      if (s.tri.paquets === 'oui') { gain += SUITE_PRIX.paquets; l.push(`Les paquets de Nino : + ${francs(SUITE_PRIX.paquets)}.`); }
      if (!s.commissariat && s.tri.jours >= 3) {
        s.commissariat = true;
        l.push(s.tri.paquets === 'oui' ? `Six pizzas pour le commissariat de la rue Charlot. ${NOM_AFF[qui] || qui} est revenu tout pâle : le commissaire a demandé ce qu’il y avait dans la caisse du dessous.`
          : 'Six pizzas pour le commissariat de la rue Charlot. Le commissaire a laissé un pourboire et sa carte : « En cas de besoin. »');
      }
    }
  }
  if (s.epi?.etape === 'reprise' && s.epi.jour < S.jour) {
    const g = (s.epi.factures === 'sans' ? SUITE_PRIX.epiSans : SUITE_PRIX.epiAvec) + (s.epi.rivaux === 'oui' ? SUITE_PRIX.rivaux : 0);
    gain += g; l.push(`L’épicerie de Giuseppe : + ${francs(g)}` + (s.epi.rivaux === 'oui' ? ', dont les restaurants rivaux' : '') + '.');
    if (!s.inspecteur && s.epi.jours >= 3) {
      s.inspecteur = true;
      if (s.epi.factures === 'sans') { gain -= 20; l.push('Un inspecteur des prix a demandé les factures de l’huile. Il n’y en avait pas : amende, − 20 F.'); }
      else l.push('Un inspecteur des prix a épluché les factures de l’huile. Tout était en ordre : il a acheté un bocal d’olives.');
    }
  }
  if (s.bd?.etape === 'ouvert' && s.bd.jourOuvert < S.jour) {
    const g = SUITE_PRIX.boulevards - (s.bd.associe === 'oui' ? SUITE_PRIX.partAssocie : 0);
    gain += g; l.push(`Les Boulevards, le gérant tient la salle : + ${francs(g)}` + (s.bd.associe === 'oui' ? ` (l’associé a pris sa part, ${francs(SUITE_PRIX.partAssocie)})` : '') + '.');
    if (!s.critique) { s.critique = true; S.bonusRep = (S.bonusRep || 0) + .1; l.push('Un critique a dîné aux Boulevards sans ôter ses gants. Le lendemain, trois lignes dans le journal : « une pâte qui chante ». ★ + 0,1.'); }
  }
  gain = arrondiF(gain); S.argent += gain; j.recettes += gain; j.suite = l;
  if (j.mandats) l.push(`Mandat pour Naples : − ${francs(j.mandats)}` + (detteRestante() ? `, il reste ${francs(detteRestante())} pour la bague.` : ', la bague est rachetée.'));
}
const lignesSuite = () => journee().suite || [];

// ---------------- l'envie de Marco (js/envie.js) ----------------
function envieSuite() {
  const s = S.suite; if (!s?.saison || s.fin) return null;
  const pas = (nom, prix, aide) => ({ txt: S.argent >= prix ? `${nom} · c’est possible ›` : `${nom} · ${enFrancs(S.argent)} / ${francs(prix)}`, pret: S.argent >= prix, quoi: nom, aide });
  if (s.tri?.etape !== 'achete') return pas('le triporteur de Lulu', SUITE_PRIX.triLulu, 'Lulu le garde au fond du garage, rue des Acacias. Il revient en parler le matin.');
  if ((S.chapitre || 1) >= 4 && s.epi?.etape !== 'reprise') return pas('l’épicerie de Giuseppe', SUITE_PRIX.epicerie, 'Giuseppe revient en parler le matin, quand la caisse le permet.');
  if ((S.chapitre || 1) >= 5 && ['lettre', 'economise'].includes(s.bd?.etape)) return pas('la salle des Boulevards', SUITE_PRIX.bail, 'Monsieur Delorme attend. Nino, lui, a une autre idée.');
  if (s.bd?.etape === 'signe') return { txt: 'l’inauguration des Boulevards' };
  return null;
}
