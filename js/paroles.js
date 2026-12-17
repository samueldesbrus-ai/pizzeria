'use strict';
// Paroles : petits échanges en passant avec l'équipe, Giulia qui se détache peu à peu, clients et voisins selon le contexte.
// Ton : tendre, film d'époque, avec des pointes d'humour. Répliques courtes (bulle de téléphone).

// ---------------- calendrier et météo ----------------
// Le jour 1 est le lundi 1er juin 1964 ; les ellipses de saison avancent la date par semaines entières (decalageCalendrier, js/saisons.js). La météo est tirée une fois par jour (toujours la même pour un jour donné).
const PREMIER_JOUR = new Date(1964, 5, 1);
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const JOURS_SEMAINE = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const dateDuJour = (j = S.jour || 1) => new Date(1964, 5, j + (typeof decalageCalendrier === 'function' ? decalageCalendrier() : 0));
const dateTexte = (d = dateDuJour()) => `${JOURS_SEMAINE[d.getDay()]} ${d.getDate() === 1 ? '1er' : d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`;
const entre = (debut, fin, d = dateDuJour()) => d >= debut && d <= fin;
function meteoDuJour(j = S.jour || 1) {
  const r = Math.abs(Math.sin(j * 12.9898 + 4.1414) * 43758.5453) % 1;
  const m = dateDuJour(j).getMonth(), ete = m >= 5 && m <= 7;
  if (m === 11 || m <= 1) return r < .22 ? 'soleil' : r < .55 ? 'gris' : r < .82 ? 'neige' : 'pluie';   // l'hiver (décembre à février) : de la neige, jamais de chaleur
  return r < (ete ? .42 : .3) ? 'soleil' : r < (ete ? .58 : .36) ? 'chaleur' : r < .82 ? 'gris' : 'pluie';
}
const METEO_TEXTE = { soleil: 'grand soleil sur Paris', chaleur: 'il fait déjà chaud', gris: 'ciel gris', pluie: 'averses annoncées sur Paris', neige: 'il neige sur Paris' };
// La météo que le joueur voit (retour de Samuel, 13 déc. : on ne parle de la pluie que quand elle tombe à l'écran).
// Un jour « pluie » annonce des averses (l'événement pluie de js/evenements.js) ; entre deux averses, le ciel est gris.
// Le soleil ne se commente plus après 20 h. Toutes les répliques météo passent par ici.
let finAverse = -1e9;   // performance.now() en secondes à la fin de la dernière averse : on en parle encore une minute
function meteoVisible() {
  if (typeof EVT !== 'undefined' && EVT?.id === 'pluie') return 'pluie';
  if (performance.now() / 1000 - finAverse < 60) return 'pluie';
  const m = meteoDuJour(), h = typeof heureService === 'number' ? heureService : 12 * 60;
  if (m === 'pluie') return 'gris';
  if ((m === 'soleil' || m === 'chaleur') && (h >= 20 * 60 || h < 7 * 60)) return null;
  return m;
}
const MOTS_PLUIE_ANNONCEE = ['On annonce des averses. J’ai pris mon parapluie.', 'Le ciel est noir. Ça va tomber.', 'Ça sent la pluie, patron.'];
const ABREGE_JOUR = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
const MOIS_COURT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const dateCourte = (d = dateDuJour()) => `${ABREGE_JOUR[d.getDay()]} ${d.getDate()} ${MOIS_COURT[d.getMonth()]}`;
const meteoAnnonce = () => `${dateTexte()} · ${METEO_TEXTE[meteoDuJour()]}`;

// ---------------- l'époque (n'apparaît qu'aux bonnes dates) ----------------
const EPOQUE = [
  { du: [1964, 0, 1], au: [1964, 11, 31], dit: ['Ma fille ne jure que par Sylvie Vartan.', 'Vous écoutez Salut les copains, vous ?', 'Les yé-yé, ça me casse les oreilles.', 'Mon beau-frère s’est payé une DS. Il ne parle que de ça.', 'Vous avez vu Les Parapluies de Cherbourg ? J’ai pleuré.'] },
  { du: [1964, 5, 1], au: [1964, 5, 21], dit: ['Le Tour part bientôt. Anquetil, encore ?', 'Cette année, c’est Poulidor, je le sens.'] },
  { du: [1964, 5, 22], au: [1964, 6, 14], dit: ['Anquetil ou Poulidor, vous ?', 'Vous avez écouté l’étape à la radio ?', 'Poulidor va le battre, cette fois !'] },
  { du: [1964, 6, 15], au: [1964, 8, 30], dit: ['Anquetil, cinq Tours ! Pauvre Poulidor.', 'Poulidor, encore second… c’est notre Poupou.'] },
  { du: [1964, 6, 1], au: [1964, 7, 31], dit: ['Tout Paris part en vacances, sauf nous.', 'Vous fermez en août, Marco ?'] },
  { du: [1964, 8, 9], au: [1964, 11, 31], dit: ['Le Gendarme de Saint-Tropez ! J’ai ri…', 'Ce Louis de Funès, quelle grimace !'] },
  { du: [1964, 9, 10], au: [1964, 9, 31], dit: ['Les Jeux de Tokyo, à la télé, c’est beau.'] },
];
const motsEpoque = () => EPOQUE.filter(e => entre(new Date(...e.du), new Date(...e.au))).flatMap(e => e.dit);

// ---------------- l'équipe ----------------
const NOM_EQUIPE = n => (typeof NOM_AFF !== 'undefined' && NOM_AFF[n]) || n;
const PAROLES_EQUIPE = {
  // par métier, puis par personne (la personne l'emporte quand elle a ses répliques)
  pizzaiolo: {
    matin: ['Le four chauffe, patron.', 'La pâte a bien levé cette nuit.', 'Bonjour ! J’ai rallumé le four.'],
    service: ['Chaud devant !', 'Il tire bien, le four, aujourd’hui.'],
    calme: ['Tu crois qu’on aura du monde ce soir ?', 'À Naples, on mettrait plus de basilic.', 'Je me suis brûlé, c’est rien.'],
  },
  serveuse: {
    matin: ['Bonjour, Marco !', 'J’ai mis des fleurs sur les tables.', 'Bonjour ! Le carrelage brille.'],
    service: ['Je m’en occupe !', 'J’y vais !'],
    calme: ['Mes pieds ! Je m’assieds deux minutes.', 'Le monsieur au chapeau est encore venu.', 'On respire un peu.'],
  },
  commis: {
    matin: ['Bonjour patron ! J’ai sorti la farine.', 'J’ai fait le marché pour rien, c’était fermé.'],
    service: ['Une pâte, une !', 'J’en pétris une autre ?', 'Ça va trop vite pour moi !'],
    calme: ['Patron, vous m’apprendrez la Napoletana ?', 'J’ai encore de la farine dans les cheveux.'],
  },
  caissier: {
    matin: ['La caisse est juste, au centime.', 'Bonjour, patron. J’ai compté la monnaie.'],
    service: ['Ça encaisse !', 'Il me faut de la monnaie, patron.'],
    calme: ['Un franc par-ci, un franc par-là…', 'Les comptes sont tenus, rassurez-vous.'],
  },
  rosa: { calme: ['Mon Marco, tu manges, au moins ?', 'Ma mère faisait la pâte à la main, sans balance.'] },
  enzo: { calme: ['Tu sais pourquoi la pizza est ronde ? Moi non plus.', 'À Naples, on chante en cuisine. Ici, on sue.'] },
  lino: { calme: ['Mon four, je lui parle. Il m’écoute mieux que ma femme.'] },
  toni: { calme: ['Patron, c’est vrai que le Vésuve fume encore ?', 'Ma mère dit que je sens la pizza, même le dimanche.'] },
  albert: { calme: ['En 1936, on faisait la queue pour moins que ça.', 'Je tiens les comptes comme on tient sa langue.'] },
  // les nouveaux candidats (doc de l'histoire, colonne « Au calme »)
  yvette: { calme: ['Chez nous, la pizza, on l’appellerait une galette.', 'Oups. Celle-là, je la paie.'] },
  mireille: { calme: ['À la gare de Lyon, ils mangeaient debout. Ici, ils traînent.'] },
  conchita: { calme: ['Ma mère croit que je travaille chez un comte.', 'Le dimanche, j’écris à Badajoz.'] },
  ginette: { calme: ['Le monsieur du troisième ? Cocu, mais gentil.', 'De mon temps, on servait la soupe.'] },
  nanard: { calme: ['Patron, je peux goûter ? Juste le bord.', 'Je dormais pas, je reposais mes yeux.'] },
  vito: { calme: ['Au Pallonetto, la pâte levait deux jours. Ici, ils sont pressés.', 'Mes genoux sont restés à Naples.'] },
  henri: { calme: ['La caisse, c’est comme la roulette : la maison gagne toujours.', 'Je reviens, je vais voir le temps qu’il fait.'] },
  gennaro: { calme: ['À Capri, les Américaines applaudissaient.', 'Pardon, elle est tombée. On n’a rien vu.'] },
  mado: { calme: ['C’est une tarte, au fond. Une tarte qui a voyagé.', 'Mes trois gamins, ils ne mangent plus que ça.'] },
  aldo: { calme: ['Lino rêve, moi je cuis. Chacun son métier.'] },
};
// Ce que disent les autres de Giulia, tard et rarement : il faut que ce soit discret
const LES_AUTRES_VOIENT = {
  rosa: ['Giulia a mis du rouge à lèvres. Tu as vu ?', 'Elle chante quand tu es en cuisine, la petite.'],
  enzo: ['Ah, l’amore… je dis rien, je dis rien.'],
  lino: ['Elle te garde le dernier café, Giulia. À moi, jamais.'],
  toni: ['Patron, Giulia vous a gardé du café.'],
  albert: ['Elle compte la caisse deux fois quand vous êtes là.'],
  yvette: ['Giulia vous regarde comme on regarde la mer.'],
  mireille: ['Elle est amoureuse, la petite. Ça se voit à la monnaie : elle se trompe.'],
  conchita: ['Giulia chante en espagnol, maintenant. C’est moi qui lui ai appris.'],
  ginette: ['Si tu la laisses filer, celle-là, t’es plus bête que ton four.'],
  nanard: ['Giulia m’a donné son croissant. Pour vous le donner.'],
  vito: ['Ton père a épousé une fille qui lui disait non. Tiens-le-toi pour dit.'],
  henri: ['Mademoiselle Giulia mise gros, patron. Sur vous.'],
  gennaro: ['Fais-lui une pizza en forme de cœur. Ça marche, je te jure.'],
  mado: ['Épouse-la, et vite. Les bonnes, ça ne traîne pas.'],
  aldo: ['Lino dit que Giulia… non. Je ne répète pas ce que dit Lino.'],
  serveuse: ['Giulia ? Elle parle de vous, des fois.'],
  commis: ['Giulia rougit quand vous passez. Je dis ça…'],
};

// Giulia : des fils qui avancent d'un pas par jour au plus, quand elle a eu le temps de s'habituer à Marco.
// Chaque pas : sa réplique, et parfois la réponse de Marco.
const FILS_GIULIA = {
  naples: [
    ['Naples, c’est comment ? La mer, je veux dire.', 'Bleue. Et bruyante.'],
    ['J’ai cherché Naples dans l’atlas de mon frère.', 'Alors ? Tu l’as trouvée ?'],
    ['La mer bleue et bruyante… j’y repense, des fois.'],
    ['Un jour, vous me la montrerez, la mer ?', '…Un jour.'],
  ],
  famille: [
    ['Ma mère coud pour un atelier de Belleville.'],
    ['Mon petit frère veut devenir coureur. Comme Anquetil.', 'Il a un vélo ?'],
    ['Il a eu un vélo ! D’occasion, mais rouge.'],
    ['Maman demande qui est ce Marco dont je parle.', 'Tu parles de moi ?'],
  ],
  paris: [
    ['Mon père est venu de Turin en 47. Pour les chantiers.'],
    ['Papa dit que la pizza, c’est pour les Napolitains.', 'Ton père a tort.'],
    ['Papa est passé devant hier. Il a regardé la vitrine.'],
  ],
  souci: [
    ['Je prends des cours de sténo, le soir.'],
    ['Un jour, je travaillerai dans un bureau. Peut-être.', 'Tu nous manquerais.'],
    ['La sténo… on verra. Je suis bien ici.'],
  ],
};
const ORDRE_FILS = ['naples', 'famille', 'paris', 'souci'];
const GIULIA_ORDINAIRE = {
  matin: ['Bonjour, Marco.', 'Bonjour ! J’ai ciré les tables.', 'Il fait beau, hein ?'],
  service: ['J’y vais !', 'Je m’en occupe, Marco.'],
  calme: ['On respire un peu.', 'J’ai mal aux pieds, mais ça va.', 'Le monsieur au chapeau est encore venu.'],
};
const GIULIA_FROIDE = ['Je compte sur la paie de ce soir, patron.', 'On verra ce soir, pour la paie.'];

// La salle telle qu'elle est (retour de Samuel, 13 déc. : « la trois voudrait du pain » alors qu'il n'y a qu'une table) :
// les tables sont numérotées de 1 à n, du fond vers la porte puis de gauche à droite ; avec une seule table, on dit « la table ».
const numeroTable = t => [...TABLES].sort((a, b) => a.y - b.y || a.x - b.x).indexOf(t) + 1;
function motsSalle(metier) {
  const seule = TABLES.length === 1, nomT = t => seule ? 'La table' : `La ${numeroTable(t)}`, l = [];
  for (const t of TABLES) for (const p of t.places) {
    const c = p.client; if (!c || !RECETTES[c.commande]) continue;
    const piz = RECETTES[c.commande].nom;
    if (c.etat === 'attend') {
      if (metier === 'pizzaiolo' || metier === 'commis') l.push(`Une ${piz} pour ${seule ? 'la table' : 'la ' + numeroTable(t)}, ça vient !`);
      else {
        l.push(`${nomT(t)} attend sa ${piz}.`);
        if ((c.attente || 0) > R.patienceTable * .5) l.push(`${nomT(t)} s’impatiente, Marco !`, `Vite, ${nomT(t).toLowerCase()} attend depuis longtemps.`);
      }
    } else if (c.etat === 'mange' && metier !== 'pizzaiolo' && metier !== 'commis') {
      l.push(`${nomT(t)} se régale.`, `${nomT(t)} redemande de l’eau.`, `${nomT(t)} dit que la ${piz} est parfaite.`);
    }
  }
  if (metier !== 'pizzaiolo' && metier !== 'commis') {
    const libres = TABLES.filter(t => t.places.every(p => !p.client));
    if (TABLES.length && libres.length === TABLES.length) l.push(seule ? 'La table est libre. Pourvu qu’il vienne quelqu’un.' : 'Toutes les tables sont libres. On souffle.');
    else if (libres.length && !seule) l.push(`La ${numeroTable(libres[0])} est libre, je la prépare.`);
    if (typeof FILE !== 'undefined' && FILE.length) l.push(FILE.length > 1 ? `${FILE.length} clients attendent pour payer.` : 'Quelqu’un attend pour payer.');
  }
  return l;
}

function etatGiulia() { return S.giulia ||= { jours: [], fils: {}, dernierPas: 0, pas: 0, echanges: 0 }; }
// Giulia : renvoie [sa réplique, réponse de Marco ?] ; fait avancer ses fils
function ligneGiulia(moment) {
  const g = etatGiulia();
  if (!g.jours.includes(S.jour)) g.jours.push(S.jour);
  g.echanges++;
  if (S.giuliaImpayee && S.impayes && Math.random() < .5) return [replique(GIULIA_FROIDE)];
  // un pas de fil : au plus un par jour, pas avant le deuxième jour avec elle ni avant quelques échanges ;
  // chaque pas demande un peu plus de jours ensemble que le précédent (ça se fait doucement)
  const joursEnsemble = g.jours.length, pret = g.dernierPas !== S.jour && joursEnsemble >= 2 + g.pas && g.echanges >= 3 && moment !== 'service';
  if (pret && Math.random() < .55) {
    const fil = ORDRE_FILS.map((f, i) => ORDRE_FILS[(i + g.pas) % ORDRE_FILS.length]).find(f => (g.fils[f] || 0) < FILS_GIULIA[f].length);
    if (fil) {
      const n = g.fils[fil] || 0; g.fils[fil] = n + 1; g.pas++; g.dernierPas = S.jour; sauve();
      return FILS_GIULIA[fil][n];
    }
  }
  if (S.gestionnaire?.qui === 'paolo' && moment !== 'service' && Math.random() < .2) return [replique(['Paolo ne vous embête pas trop ?', 'Merci d’avoir pris Paolo. Maman est si fière.', 'Paolo a encore compté les tomates deux fois.'])];
  if (moment === 'service') { const l = motsSalle('serveuse'); if (l.length && Math.random() < .75) return [replique(l)]; }
  return [replique(GIULIA_ORDINAIRE[moment] || GIULIA_ORDINAIRE.calme)];
}

function momentParole() {
  const m = momentDuJour();
  if (!m) return 'calme';
  if (m.id === 'matin' && heureService < (m.debut || 480) + 90) return 'matin';
  return m.ouvert ? 'service' : 'calme';
}
function ligneEquipe(a) {
  const moment = momentParole(), metier = metierPaye(a) || 'serveuse';
  if (a.nom === 'giulia') return ligneGiulia(moment);
  const g = S.giulia;
  if (g && g.pas >= 5 && (S.jour || 1) >= 8 && moment !== 'service' && Math.random() < .1 && equipe.some(e => e.nom === 'giulia')) {
    const l = LES_AUTRES_VOIENT[a.nom] || LES_AUTRES_VOIENT[metier]; if (l) return [replique(l)];
  }
  const perso = PAROLES_EQUIPE[a.nom]?.[moment], general = PAROLES_EQUIPE[metier]?.[moment] || [];
  let choix = [...(perso || []), ...general];
  if (moment === 'service') { const l = motsSalle(metier); if (l.length && Math.random() < .7) choix = l; }
  if (moment === 'calme' && Math.random() < .3) choix = motsEpoque();
  if (moment === 'matin' && Math.random() < .35) {
    const mv = meteoVisible(), l = mv === 'gris' && meteoDuJour() === 'pluie' ? MOTS_PLUIE_ANNONCEE : MOTS_METEO_EQUIPE[mv];
    if (l) choix = l;
  }
  if (moment === 'matin' && typeof fleursFraiches === 'function' && fleursFraiches() && Math.random() < .3) choix = ['J’ai mis les fleurs de Madame Rose sur les tables.', 'Les bouquets tiennent bien. Les clients les sentent.'];
  else choix = choix.filter(l => !l.includes('fleurs sur les tables'));
  return choix.length ? [replique(choix)] : null;
}
const MOTS_METEO_EQUIPE = {
  soleil: ['Quel soleil ce matin !', 'On pourrait sortir une table dehors.'],
  chaleur: ['Avec le four, on va cuire nous aussi.', 'Il fera chaud en cuisine, aujourd’hui.'],
  gris: ['Paris est tout gris ce matin.', 'Pas un rayon. Les gens auront faim.'],
  pluie: ['Je suis trempée ! Pardon pour le carrelage.', 'Il pleut des cordes, patron.'],
  neige: ['Il neige, patron ! Les toits sont tout blancs.', 'J’ai glissé deux fois en venant. Il faudrait saler le trottoir.'],
};

// ---------------- bulles en passant ----------------
// Marco passe près de quelqu'un de l'équipe : une réplique au-dessus de sa tête, sans arrêter le jeu.
// Rares : une bulle toutes les 14 à 26 s au plus, et pas deux fois de suite la même personne avant une minute.
let bullesEquipe = [], prochaineBulle = 6;
const derniereBulleDe = new Map();
function majBullesEquipe(dt) {
  bullesEquipe = bullesEquipe.filter(b => (b.t += dt) < b.duree);
  for (const b of bullesEquipe) if (b.suite && b.t > 2.6 && !b.suiteDite) { b.suiteDite = true; bullesEquipe.push({ qui: heros, texte: b.suite, t: 0, duree: 2.6 }); }
  if ((prochaineBulle -= dt) > 0 || bullesEquipe.length || conversation || typeof soir !== 'undefined' && soir) return;
  const temps = performance.now() / 1000;
  const proche = equipe.find(a => a.x !== undefined && !a.rentre && Math.hypot(a.x - heros.x, (a.y - heros.y) * 1.4) < 130 && temps - (derniereBulleDe.get(a.nom) || -999) > 60);
  if (!proche) return;
  const l = ligneEquipe(proche); if (!l) return;
  derniereBulleDe.set(proche.nom, temps);
  bullesEquipe.push({ qui: proche, texte: l[0], suite: l[1], t: 0, duree: l[1] ? 5.4 : 3.2 });
  prochaineBulle = 14 + Math.random() * 12;
}
function dessineBullesEquipe() {
  for (const b of bullesEquipe) if (b.t >= 0 && (!(b.suite && b.suiteDite && b.t > 2.6) || b.qui === heros)) bulleDialogue(b.texte, b.qui.x, b.qui.y - 172);
}

// ---------------- moments du jour : le mot du soir ----------------
function motDuSoir(gain) {
  const pres = equipe.filter(a => a.nom !== 'marco'); if (!pres.length) return null;
  const a = pres[Math.floor(Math.random() * pres.length)], n = NOM_EQUIPE(a.nom);
  const pool = S.impayes ? ['On fera mieux demain.', 'C’est une mauvaise passe, patron.']
    : gain > 0 ? ['Belle journée, hein !', 'On a bien travaillé.', 'Les gens reviendront, j’en suis sûr.']
      : ['Demain sera meilleur.', 'Il faut du temps pour se faire un nom.'];
  if (a.nom === 'giulia' && (S.giulia?.pas || 0) >= 3 && Math.random() < .4) return `Giulia : « Bonne nuit, Marco. À demain. »`;
  return `${n} : « ${replique(pool)} »`;
}

// ---------------- clients : habitués, météo, attente, salle pleine, l'époque ----------------
function compteVisite(nom) { (S.visites ||= {})[nom] = (S.visites[nom] || 0) + 1; }
const HABITUES = ['Comme d’habitude, Marco !', 'Me revoilà, patron !', 'Troisième fois cette semaine. Ma femme va jaser.', 'Ma table est libre ?'];
const MOTS_METEO_CLIENTS = {
  soleil: ['Belle journée, hein !', 'Quel soleil dehors !'],
  chaleur: ['Quelle chaleur ! Vous avez de l’eau fraîche ?', 'On étouffe, dehors.'],
  gris: ['Paris est tout gris aujourd’hui.', 'Un peu de chaleur, ça fait du bien.'],
  pluie: ['Quel temps de chien !', 'Je sèche un peu chez vous.', 'J’ai oublié mon parapluie.'],
  neige: ['Une pizza bien chaude, par ce froid !', 'J’ai de la neige jusque dans les chaussettes.', 'Près du four, c’est le paradis.'],
};
const IMPATIENCE = ['Elle arrive, ma pizza ?', 'J’ai le temps de lire tout le journal.', 'On m’a oublié, je crois.'];
const SALLE_PLEINE = ['Quel monde aujourd’hui !', 'Vous allez devoir agrandir, Marco.', 'Tout le quartier est là !'];
// ce qu'un client dit quand Marco passe, selon le contexte (sinon les salutations habituelles)
function motClient(c) {
  const occupees = TABLES.reduce((n, t) => n + t.places.filter(p => p.client).length, 0), total = TABLES.reduce((n, t) => n + t.places.length, 0);
  if (c.etat === 'attend' && (c.attente || 0) > R.patienceTable * .55) return IMPATIENCE;
  if ((S.visites?.[c.nom] || 0) >= 3 && !c.reconnu) { c.reconnu = true; return HABITUES; }
  if (total && occupees / total > .8 && Math.random() < .5) return SALLE_PLEINE;
  const mode = typeof motsModeClient === 'function' && motsModeClient(); if (mode && Math.random() < .45) return mode;
  const r = Math.random();
  if (r < .3 && MOTS_METEO_CLIENTS[meteoVisible()]) return MOTS_METEO_CLIENTS[meteoVisible()];
  if (r < .55 && motsEpoque().length) return motsEpoque();
  return null;
}

// ---------------- clients entre eux ----------------
const BAVARDAGES = [
  ['Tu as vu le prix du ticket de métro ?', 'Ne m’en parle pas.'],
  ['On va au cinéma après ?', 'Si ce n’est pas un western.'],
  ['Ta mère vient dimanche ?', 'Hélas.'],
  ['Elle est bonne, hein ?', 'Meilleure qu’à Naples, il paraît.'],
  ['Tu me passes le sel ?', 'Sur une pizza ? Barbare.'],
  ['Il est mignon, le patron.', 'Mange, va.'],
  ['On partage le dessert ?', 'Il n’y a pas de dessert.'],
  ['Tu crois qu’il pleuvra ?', 'Il pleut toujours le dimanche.'],
];
let bavardage = null, prochainBavardage = 25;
function majBavardages(dt) {
  if (bavardage && (bavardage.t += dt) > 6) bavardage = null;
  if (bavardage || (prochainBavardage -= dt) > 0) return;
  prochainBavardage = 28 + Math.random() * 20;
  const tables = TABLES.map(t => t.places.filter(p => p.client?.etat === 'mange')).filter(ps => ps.length >= 2);
  if (!tables.length) return;
  const ps = tables[Math.floor(Math.random() * tables.length)];
  const epoque = motsEpoque(), echange = Math.random() < .3 && epoque.length ? [replique(epoque), replique(['Ah, ça !', 'Tu m’étonnes.', 'Moi, je préfère Brassens.'])] : replique(BAVARDAGES);
  bavardage = { a: ps[0], b: ps[1], lignes: echange, t: 0 };
}
function dessineBavardage() {
  if (!bavardage) return;
  const { a, b, lignes, t } = bavardage, p = t < 3 ? a : b;
  if (!p.client) { bavardage = null; return; }
  bulleDialogue(lignes[t < 3 ? 0 : 1], p.x, p.y - 109);
}

// ---------------- les voisins de la rue ----------------
// Selon l'heure et la météo, les commerçants ont d'autres mots que leur bonjour habituel.
const VOISINS_CONTEXTE = {
  pluie: [['Sale temps, hein !', 'Les parapluies se vendent, au moins.'], ['Vous êtes trempé, Marco !', 'Entrez vous sécher deux minutes.']],
  chaleur: [['Quelle chaleur !', 'Les glaces de la rue d’à côté font fortune.']],
  neige: [['Quelle neige !', 'Les gamins font des glissades devant l’école.'], ['Vous avez froid, Marco ?', 'Rentrez vite près de votre four.']],
  soir: [['Belle soirée !', 'On ferme bientôt, nous aussi.'], ['Encore debout, Marco ?', 'Les commerçants, ça ne dort jamais.']],
  matin: [['Bonjour ! Bien dormi ?', 'Pas assez, comme toujours.']],
};
function bonjourVoisin(voisin) {
  const vente = apresVente(voisin); if (vente) return vente;
  const m = momentDuJour(), ctx = [];
  if (voisin.boutique && typeof nouvellesGiuseppe === 'function') { const n = nouvellesGiuseppe(); if (n.length && Math.random() < .7) return ['Quoi de neuf, Giuseppe ?', n[Math.floor(Math.random() * n.length)]]; }
  const meteo = meteoVisible(); if (VOISINS_CONTEXTE[meteo] && Math.random() < .35) ctx.push(...VOISINS_CONTEXTE[meteo]);
  if (m?.id === 'matin' && Math.random() < .25) ctx.push(...VOISINS_CONTEXTE.matin);
  if ((m?.id === 'soir' || m?.id === 'apresmidi' && heureService > 1000) && Math.random() < .25) ctx.push(...VOISINS_CONTEXTE.soir);
  const ep = motsEpoque(); if (ep.length && Math.random() < .2) ctx.push([replique(['Vous avez des nouvelles ?', 'Quoi de neuf, voisin ?']), replique(ep)]);
  return ctx.length ? ctx[Math.floor(Math.random() * ctx.length)] : null;
}

// ---------------- changer de maison (Carnet › Personnel) : une phrase le lendemain matin, à l'arrivée ----------------
// doc de l'histoire, « La vente du boui-boui » : une phrase de métier par défaut, une phrase à eux quand elle existe
const ARRIVEE_MAISON = {
  serveuse: { trattoria: 'C’est grand, ici. Il va falloir courir.', pizzeria: 'Trois tables ? Je vais m’ennuyer, patron.' },
  commis: { trattoria: 'Deux plans de travail ! On se croirait à l’usine.', pizzeria: 'Ah, la vieille planche. Elle m’avait manqué.' },
  caissier: { trattoria: 'Une vraie caisse enregistreuse. Je suis ému.', pizzeria: 'La boîte à biscuits, de nouveau. Bon.' },
  pizzaiolo: { trattoria: 'Il tire comment, ce four-là ?', pizzeria: 'Mon vieux four ! Il m’a reconnu.' },
  giulia: { trattoria: 'Si je suis ici, tu seras ici plus souvent ?', pizzeria: 'Le boui-boui, c’est là que tout a commencé. Je le garde pour toi.' },
  toni: { trattoria: 'Patron, à la trattoria, ils ont des chaises qui ne bougent pas !', pizzeria: 'Je reviens à la maison.' },
  rosa: { trattoria: 'Une grande cuisine, enfin. Mais tu manges, au moins ?', pizzeria: 'Ici, je peux te surveiller de plus près.' },
  enzo: { trattoria: 'Plus de monde, plus de chansons !', pizzeria: 'Le petit four, il chante faux, mais je l’aime.' },
  albert: { trattoria: 'En 1936, j’aurais rêvé d’une caisse pareille.', pizzeria: 'Moins de clients, moins d’erreurs. Je ne me plains pas.' },
  josette: { trattoria: 'Plus de clients, plus de centimes.', pizzeria: 'Les petits comptes font les grandes amitiés.' },
  lino: { trattoria: 'Un four neuf ! Il faut que je lui parle avant.' },
  vito: { trattoria: 'C’est beau. Ton père n’aurait pas cru ça.', pizzeria: 'Un four en briques et une planche. Comme à Naples.' },
  ginette: { trattoria: 'Je vais devoir rencontrer tout un nouveau quartier. Chouette.', pizzeria: 'Rue des Lilas ! Je connais la concierge, la boulangère et le chat.' },
};
const phraseArrivee = (nom, vers) => ARRIVEE_MAISON[nom]?.[vers] || ARRIVEE_MAISON[metierPaye({ nom })]?.[vers] || null;

// ---------------- après la vente du boui-boui : la rue des Lilas s'en souvient ----------------
const APRES_VENTE = {
  rodrigues: {
    fleuriste: ['Bonjour, Madame Rose !', 'Ils sont gentils, tes Portugais. Elle m’achète des œillets tous les lundis.'],
    giuseppe: ['Bonjour, Giuseppe !', 'Ils me prennent de la morue. De la morue, Marco ! Dans ma boutique !'],
    porte: 'Ça sent la sardine grillée. Elle est bien gardée, ma table.',
  },
  carlo: {
    fleuriste: ['Bonjour, Madame Rose !', 'Il ne m’achète pas de fleurs, ton Carlo. Il achète le silence.'],
    giuseppe: ['Bonjour, Giuseppe !', 'Ne me parle pas de ce bar. Je baisse les yeux en passant, comme tout le monde.'],
    porte: 'Mon four est froid. Ils l’ont laissé mourir.',
  },
};
function apresVente(voisin) {   // la réplique d'un voisin sur le repreneur, une fois sur trois
  const l = S.bouibouiVendu && APRES_VENTE[S.repreneur];
  if (!l || Math.random() > .35) return null;
  return voisin.boutique ? l.giuseppe : voisin.nom === 'La fleuriste' ? l.fleuriste : null;
}
