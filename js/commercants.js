'use strict';
// Les commerçants de la rue des Acacias (rue A, de face) : Raymond, Carmela, Lulu, Germaine, Saïd.
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.
// Textes : doc de l'histoire (https://claude.ai/artifact/J5W8uArXrARskz9MFew1J3), « Les commerçants de la rue des Acacias », validé par Samuel le 11 déc.
// Chiffres « à régler » : propositions du doc, en attendant l'Économie (tableau, ligne 30).
//
// En passant : Marco salue, une bulle à deux répliques (Marco, puis le commerçant), sans arrêter le jeu.
// Une affaire : un « ! » au-dessus du commerçant ; « Parler à Raymond » ouvre une carte à choix. Jamais pendant le service,
// au plus une affaire nouvelle par jour dans toute la rue, une affaire ignorée trois jours s'efface (sauf celles de l'histoire).
// La rue se souvient (S.rue, commun aux deux maisons) : chaque choix change les répliques et a ses effets.

const COMMERCANTS_A = [   // tranche de la rue A et place dans la tranche (devant sa boutique) ; tard : ferme à 22 h 30
  // Deux seulement sur le trottoir (choix de Samuel, 17 déc. : « deux par rue, vrais échanges ») : Raymond (la notoriété) et Saïd
  // (le dépannage, le troc). Carmela, Lulu et Germaine restent dans leur boutique (dedans: true) : leurs affaires passent
  // par le café de Raymond, qui fait la commission (porteurAffaire).
  { id: 'raymond', nom: 'Raymond', boutique: 'Café des Acacias', tranche: 0, x: 600, tard: true },
  { id: 'carmela', nom: 'Carmela', boutique: 'Épicerie italienne', tranche: 1, x: 1000, dedans: true },
  { id: 'lulu', nom: 'Lulu', boutique: 'Garage vélos', tranche: 2, x: 1240, dedans: true },
  { id: 'germaine', nom: 'Germaine', boutique: 'Bistrot du marché', tranche: 4, x: 1110, dedans: true },
  { id: 'said', nom: 'Saïd', boutique: 'l’épicerie du coin', tranche: 5, x: 1000, tard: true },
].map(c => ({ ...c, y: SEUIL_RUE + 34, dir: 0, tour: 0 }));
for (const c of COMMERCANTS_A) c.x += origineTranche(c.tranche);
const PORTRAITS_RUE_A = COMMERCANTS_A.map(c => c.id);

function rueMemoire() { return S.rue ||= { choix: {}, attente: null, derniere: 0, plusTard: {} }; }
const choixRue = id => rueMemoire().choix[id];
const dansRueA = () => rueFaceActive() && heros.y >= SEUIL_RUE && !dansPiece;
const commercantOuvert = c => !nuitDehors() || (c.tard && heureService < 22 * 60 + 30);
const commercantsVisibles = () => rueFaceActive() ? COMMERCANTS_A.filter(c => !c.dedans && IMG[c.id] && commercantOuvert(c)) : [];
function commercantProche() {
  if (!dansRueA() || virage) return null;
  return commercantsVisibles().find(c => Math.abs(heros.x - c.x) < 110 && Math.abs(heros.y - c.y) < 120) || null;
}
const enServiceRue = () => !!momentDuJour()?.ouvert && !!S.vus.encaisse;
function chezTrattoria(fn) {   // un effet de la rue A touche la trattoria (sa réserve, sa réputation), où que soit Marco
  if (RESTAURANT === 'trattoria') return fn();
  const a = autreRestaurant();
  return a?.id === 'trattoria' ? chezMaison(a, fn) : undefined;
}
const jourDate = (mois, jour) => Math.round((new Date(1964, mois, jour) - PREMIER_JOUR) / 864e5) + 1 - decalageCalendrier();   // jour du jeu d'une date de 1964 (après les ellipses de saison)

// ---------------- l'histoire de Nino, vue de la rue ----------------
function ouiNino() {   // combien de « oui » à Nino : le dépôt-vente, puis la caisse sans facture ; le boui-boui vendu à Monsieur Carlo en est un de plus
  const h = S.histoireMarco, carlo = S.repreneur === 'carlo' ? 1 : 0; if (!h) return carlo;
  if (['dette', 'pacte', 'rupture'].includes(h.scene) || ['pacte', 'rupture'].includes(h.issue)) return 2 + carlo;
  return (h.scene === 'facture' || h.depot ? 1 : 0) + carlo;
}
const pacteNino = () => S.histoireMarco?.issue === 'pacte';

// ---------------- en passant ----------------
const BONJOURS_A = {
  raymond: [['Bonjour, Raymond !', 'Un petit noir, Marco ? Ça réveille mieux que ton four.'], ['Du monde, ce matin ?', 'Les mêmes que d’habitude. Ils parlent de toi, d’ailleurs.'],
    ['Votre radio est toujours allumée ?', 'Depuis 1936. Elle s’éteindra avec moi.'], ['Vous ne goûtez jamais ma pizza ?', 'Mon estomac est aveyronnais. Mais mes clients sentent ta pâte jusqu’ici.']],
  carmela: [['Buongiorno, signora Carmela !', 'Buongiorno. Encore un Napolitain dans ma rue… Enfin, toi, tu es poli.'], ['Vos tomates sont magnifiques.', 'Des tomates de Pachino. Pas de Naples. Note bien la différence.'],
    ['Comment va le commerce ?', 'Les Parisiens découvrent les pâtes. Il était temps.'], ['Vous ouvrez le dimanche ?', 'Le dimanche, c’est la messe et mes petits-enfants. Les affaires attendent.']],
  lulu: [['Salut, Lulu !', 'Salut, Marco ! Toujours pas de vélo ? Un Napolitain à pied, ça me fend le cœur.'], ['Beaucoup de réparations ?', 'Trois crevaisons et un dérailleur. Le quartier pédale.'],
    ['Vous avez couru, vous ?', 'Paris-Roubaix 51. Trois crevaisons. J’ai fini dans la voiture-balai, mais j’ai fini.']],
  germaine: [['Bonjour, madame Pujol !', 'Bonjour, jeune homme. Toujours vos galettes à la tomate ?'], ['Beaucoup de monde ce midi ?', 'Mes habitués ne me trahiront pas pour une galette.'],
    ['Votre blanquette sent bon.', 'Trois heures de cuisson. Pas trois minutes.']],
  said: [['Bonjour, monsieur Saïd !', 'Bonjour, Marco. Un thé ? Il est toujours chaud.'], ['Vous ne fermez jamais ?', 'Quand le quartier dort. Et le quartier ne dort jamais.'],
    ['C’est quoi, ces travaux ?', 'La rue du Temple ? Ils refont les égouts. Ils disent la rentrée. Ils disaient Pâques.'], ['Et Giuseppe, vous le connaissez ?', 'Un honnête homme. Il compte mal, mais il compte juste.']],
};
function momentsDe(id) {   // les répliques du moment : météo, soir, époque, et ce que la rue sait
  const meteo = meteoVisible(), m = momentDuJour(), soirTard = m?.id === 'soir' || !m;
  const d = dateDuJour(), dans = (a, b) => entre(new Date(1964, ...a), new Date(1964, ...b), d);
  const l = [], si = (c, ligne) => { if (c) l.push(ligne); };
  const mk = marcheDuJour(), mo = modeDuJour(), r = rueMemoire();
  if (id === 'raymond') {
    si(meteo === 'pluie', ['Il pleut, Raymond.', 'Tant mieux : ils restent au comptoir.']);
    si(meteo === 'chaleur', ['Votre terrasse est pleine !', 'Ta pizza donne soif, mon pastis désaltère. On est faits pour s’entendre.']);
    si(soirTard, ['Vous fermez quand ?', 'Quand le dernier client a fini son histoire.']);
    si(meteo === 'neige', ['Il neige, Raymond !', 'Grog et vin chaud : la neige, c’est mon été à moi.']);
    si(dans([5, 22], [6, 14]), ['Alors, le Tour ?', 'Anquetil, encore lui. Moi je suis Poulidor : on perd, mais on est aimés.']);
    si(r.choix.menu !== 'gagne' && !r.choix.four, ['Quoi de neuf ?', 'Germaine dit que ta pizza, c’est une mode. Elle disait pareil de la télévision.']);
    si(ouiNino() >= 1 && !r.choix.pardessus, ['Quoi de neuf ?', 'Un monsieur en pardessus a demandé où tu habitais. J’ai dit que je ne savais pas. J’ai bien fait ?']);
  } else if (id === 'carmela') {
    si(mk?.k === 'mozzarella' && mk.coef > 1, ['Giuseppe n’a plus de mozzarella.', 'Giuseppe n’a jamais rien quand il faut. Moi, j’en ai. Évidemment.']);
    si(reputation() >= 3, ['Vous avez entendu parler de nous ?', 'On parle de ta pizza jusqu’à la paroisse. Ne prends pas la grosse tête.']);
    si(meteo === 'pluie', ['Quel temps !', 'À Palerme, la pluie, on l’attend. Ici, on la subit.']);
    si(ouiNino() >= 2, ['Bonjour, signora.', 'Ces caisses sans étiquette devant chez toi… Mon mari aussi recevait des caisses. Fais attention, petit.']);
  } else if (id === 'lulu') {
    si(meteo === 'pluie', ['Sale temps pour rouler.', 'Bon temps pour réparer. La pluie, c’est mon patron.']);
    si(meteo === 'chaleur', ['Quelle chaleur !', 'Les pneus éclatent au soleil. Moi aussi, presque.']);
    si(dans([5, 22], [6, 11]), ['Alors, le Tour ?', 'Poulidor va attaquer au Puy de Dôme, tu verras !']);
    si(dans([6, 12], [6, 14]), ['Alors, Poulidor ?', 'Il a tout donné, coude à coude avec Anquetil. Pas assez. Je pleure dans ma burette.']);
    si(dans([6, 15], [11, 31]), ['Le Tour est fini ?', 'Anquetil, cinquième Tour. Moi je reste Poulidor. Les perdants, au moins, on s’en souvient.']);
  } else if (id === 'germaine') {
    si(mo?.etat === 'vogue' && !!RECETTES[mo.k], [`Vous avez entendu parler de notre ${RECETTES[mo?.k]?.nom} ?`, 'Tout le monde ne parle que de ça. La semaine prochaine, ils reviendront à ma blanquette.']);
    si(r.critique, ['Le critique est passé chez nous.', 'Le mien est venu en 1953. Il est revenu en 1954. On verra si le tien revient.']);
    si(meteo === 'pluie', ['Il pleut !', 'Un jour à pot-au-feu. Pas à galette.']);
    si(meteo === 'neige', ['Quelle neige !', 'Pot-au-feu toute la semaine. Tes galettes, elles tiennent chaud ?']);
    si(soirTard, ['Belle soirée ?', 'Douze couverts, une blanquette de trop. Je la mange demain.']);
  } else if (id === 'said') {
    si(meteo === 'chaleur', ['Quelle chaleur !', 'À Djerba, on appelle ça le printemps.']);
    si(meteo === 'pluie', ['Quel déluge !', 'Les gens courent, ils entrent chez moi, ils achètent des allumettes. La pluie est généreuse.']);
    si(meteo === 'neige', ['Il neige, Saïd !', 'Je n’en avais jamais vu avant Paris. Je ne m’en lasse pas.']);
    si(soirTard, ['Encore ouvert, Saïd ?', 'Toujours. Si tu manques de farine, tu sais où frapper.']);
  }
  return l;
}
function apresDe(id) {   // ce que la rue se rappelle de tes choix
  const c = rueMemoire().choix, l = [];
  const si = (cond, ...lignes) => { if (cond) l.push(...lignes.map(t => ['Quoi de neuf ?', t])); };
  if (id === 'raymond') {
    si(c.parts === 'oui', 'Tes parts sont parties avant midi !', 'Un client m’a demandé où était ta pizzeria.');
    si(c.bal === 'stand', 'Tout le quartier dansait avec une part à la main.');
    si(c.pardessus === 'non', 'Ton monsieur ne vient plus. Le café est meilleur sans lui.');
  } else if (id === 'carmela') {
    si(c.mozzarella === 'carmela', 'Le train de Palerme est passé, ta caisse est prête.');
    si(c.mozzarella === 'giuseppe', 'Giuseppe a de la chance. Il ne le mérite pas.');
  } else if (id === 'lulu') {
    si(c.maillot === 'gagne', 'Le maillot est encadré au-dessus de l’établi.');
    si(c.maillot === 'douzieme', 'Ta pâte, c’était du plomb. Délicieux, mais du plomb.');
  } else if (id === 'germaine') {
    si(c.four === 'prete', 'Marco ! Le banquet des pompiers a parlé de toi toute la soirée.', 'J’ai envoyé deux tables chez toi, je n’avais plus de place.');
    si(c.menu === 'gagne', 'Bon. Ta galette tient le coup. Je ne l’ai pas dit.');
  } else if (id === 'said') {
    si(c.depannage === 'reserver', 'Ton sac est prêt, sous le comptoir.');
  }
  return l;
}
function ligneCommercant(c) {
  const apres = apresDe(c.id), moments = momentsDe(c.id);
  if (apres.length && Math.random() < .35) return apres[Math.floor(Math.random() * apres.length)];
  if (moments.length && Math.random() < .34) return moments[Math.floor(Math.random() * moments.length)];
  const b = BONJOURS_A[c.id]; return b[c.tour++ % b.length];
}
function salueCommercant(c) {
  if (bullesEquipe.some(b => b.qui === heros || b.qui === c)) return;
  const [moi, lui] = ligneCommercant(c);
  bullesEquipe.push({ qui: heros, texte: moi, t: 0, duree: 2.4 }, { qui: c, texte: lui, t: -2.4, duree: 3.4 });   // t < 0 : il répond après Marco
}

// ---------------- les affaires ----------------
// quand : la condition pour que l'affaire se présente ; histoire : ne s'efface pas si on l'ignore.
const AFFAIRES_A = [
  { id: 'parts', qui: 'raymond', titre: 'Des parts au comptoir', quand: () => (S.chapitre || 1) >= 2,
    texte: '« Mes clients du midi me demandent ce qui sent si bon. Dépose-moi une pizza coupée en huit chaque matin, je vends la part 1 F, je garde trois sous sur dix. »',
    choix: [['Accepter', 'oui', 'Chaque matin, une Margherita part de la réserve chez Raymond.'], ['Pas pour l’instant', null, '« L’offre tient. »', 7]] },
  { id: 'bal', qui: 'raymond', titre: 'Le bal du 14 juillet', quand: () => S.jour >= jourDate(6, 10) && S.jour <= jourDate(6, 13),
    texte: '« Le 13 au soir, on fait le bal dans la rue. Il me faut des chaises… et quelque chose à manger qui se tient dans la main. »',
    choix: [['Tenir un stand au bal', 'stand', 'Le 13 au soir, Marco vendra des parts dans la rue.'], ['Prêter quatre chaises', 'chaises', 'Quatre chaises pour le bal, le 13 au soir.'], ['Refuser', 'refus', '« Tant pis, Germaine fera des crêpes. »']] },
  { id: 'pardessus', qui: 'raymond', titre: 'Le monsieur en pardessus', histoire: true, quand: () => pacteNino() || ouiNino() >= 2,
    texte: '« Il paie ses cafés avec des billets de cent et il regarde ta vitre. S’il redemande, je lui dis quoi ? »',
    choix: [['Qu’il vienne me voir en face', 'oui', 'Raymond n’en parlera plus.'], ['Dis-lui que je ne veux pas le voir', 'non', 'Raymond le lui dira. La famille s’éloigne un peu.']] },
  { id: 'mozzarella', qui: 'carmela', titre: 'La mozzarella de Palerme', quand: () => (marcheDuJour()?.k === 'mozzarella' && marcheDuJour().coef > 1) || (S.chapitre || 1) >= 3,
    texte: '« Ma mozzarella vient de Sicile, par le train, deux fois la semaine. Je te la fais moins cher que Giuseppe. Mais alors tu ne prends plus ton importé chez lui. »',
    choix: [['Accepter Carmela', 'carmela', 'La mozzarella importée coûte moins cher. Giuseppe l’apprendra : plus de crédit chez lui tant que dure l’accord.'],
      ['Rester fidèle à Giuseppe', 'giuseppe', 'Giuseppe l’apprend : −5 % sur la mozzarella pendant une semaine.'], ['Acheter chez les deux', 'deux', '« Alors au prix de tout le monde. »']] },
  { id: 'maillot', qui: 'lulu', titre: 'Le maillot du Grand Prix des Acacias', quand: () => !!dimancheDeCourse(),
    texte: '« Dimanche, je recours, à mon âge ! Dix francs et j’écris La Fornace sur mon maillot. »',
    choix: [['Sponsoriser · 10 F', 'sponsor', 'Le nom de la maison sur le dos de Lulu, dimanche.', 0, 10], ['Lui offrir une pizza la veille', 'pizza', 'Une pizza pour Lulu, la veille de la course.'], ['Refuser', 'refus', '« Je courrai pour Raymond, alors. »']] },
  { id: 'menu', qui: 'germaine', titre: 'Le menu à 4 F', quand: () => reputation() > 2.5,
    texte: 'Germaine affiche à son ardoise : entrée, plat, dessert, 4 F. Raymond te glisse : « Elle te fait la guerre, tu sais. »',
    choix: [['Baisser la carte de 10 % cette semaine', 'baisse', 'Toute la carte de la trattoria à −10 % pendant sept jours.'],
      ['Une pizza du jour à 2,50 F', 'pizzajour', 'La Margherita à 2,50 F pendant sept jours, mise en avant.'], ['Ne rien changer', 'rien', 'Un peu moins de monde au midi cette semaine.']] },
  { id: 'four', qui: 'germaine', titre: 'Le four en panne', quand: () => dateDuJour().getDay() === 6 && (S.chapitre || 1) >= 3 && momentDuJour()?.id !== 'soir',
    texte: 'Germaine, embarrassée : « Mon four a lâché. J’ai trente gratins pour ce soir et un banquet de pompiers. »',
    choix: [['Lui prêter un four ce soir', 'prete', 'Un four de moins au service de ce soir. Germaine s’en souviendra.'], ['Refuser', 'refus', 'Samedi, c’est le rush. Germaine repart sans un mot.']] },
  { id: 'depannage', qui: 'said', titre: 'Le dépannage du soir', quand: () => !!rueMemoire().rupture,
    texte: '« Je peux te garder chaque soir un sac de farine, de la sauce et des légumes. Deux francs la semaine, même si tu n’en prends pas. »',
    choix: [['Réserver · 2 F le samedi', 'reserver', 'Pendant le service, passe chez Saïd : 10 portions à +10 %, toujours prêtes.'], ['Venir au hasard', 'hasard', 'Pendant le service, Saïd dépanne à +15 %, quand il lui en reste.']] },
];
function dimancheDeCourse() {   // le Grand Prix des Acacias : le premier dimanche de septembre ; Lulu en parle dans les quatre jours d'avant
  const j = jourDate(8, 6);   // dimanche 6 septembre 1964
  return S.jour >= j - 4 && S.jour < j ? j : null;
}
const affaireDe = id => AFFAIRES_A.find(a => a.id === id);
const porteurAffaire = a => COMMERCANTS_A.find(c => c.id === a.qui)?.dedans ? 'raymond' : a.qui;   // resté dans sa boutique : Raymond fait la commission
function affaireEnAttente(qui) { if (!fornaceOuverte()) return null; const a = rueMemoire().attente, af = a && affaireDe(a.id); return af && porteurAffaire(af) === qui ? af : null; }

function majCommercants(dt) {
  if (!rueFaceActive()) return;
  for (const c of COMMERCANTS_A) {   // il se tourne vers Marco quand il passe
    const dx = heros.x - c.x, dy = heros.y - c.y;
    c.dir = heros.y >= SEUIL_RUE && Math.hypot(dx, dy) < 260 ? dirDe(dx, Math.max(dy, 20)) : 0;
  }
  const r = rueMemoire(), m = momentDuJour();
  if (r.attente && S.jour - r.attente.jour >= 3 && !affaireDe(r.attente.id)?.histoire) {   // ignorée trois jours : elle s'efface
    r.plusTard[r.attente.id] = S.jour + 7; r.attente = null;
  }
  if (r.attente && !affaireDe(r.attente.id)?.quand() && !affaireDe(r.attente.id)?.histoire) r.attente = null;   // le moment est passé (le bal, la course)
  if (r.attente || r.derniere === S.jour || !m || m.ouvert || nuitDehors() || !S.vus.encaisse) return;   // jamais pendant le service ; une par jour
  const a = AFFAIRES_A.find(a => r.choix[a.id] === undefined && (r.plusTard[a.id] || 0) <= S.jour && a.quand());
  if (a) { r.attente = { id: a.id, jour: S.jour }; r.derniere = S.jour; sauve(); }
}
function ouvreAffaire(a) {
  const c = COMMERCANTS_A.find(c => c.id === a.qui), r = rueMemoire();
  const commission = c.dedans ? `Raymond, derrière son zinc : « ${c.nom} est passé${c.id === 'lulu' ? '' : 'e'} au café, ${c.id === 'lulu' ? 'il' : 'elle'} te fait dire ceci. »\n` : '';
  CARTES.affaireRue = { sur: `${c.boutique} · ${c.nom}`, titre: a.titre, texte: commission + a.texte, perso: c.id };
  carte('affaireRue', a.choix.filter(([, , , , prix]) => !prix || S.argent >= prix).map(([txt, cle, suite, relance, prix]) => ({ txt, act() {
    r.attente = null;
    if (cle === null) r.plusTard[a.id] = S.jour + (relance || 7);
    else { r.choix[a.id] = cle; r.quand = { ...(r.quand || {}), [a.id]: S.jour }; }
    if (prix) { S.argent -= prix; journee().courses += prix; }
    effetAffaire(a.id, cle);
    sauve();
    if (suite) annonce(`${c.nom} · ${suite}`);
  } })), true);
}
function effetAffaire(id, cle) {
  const r = rueMemoire();
  if (id === 'mozzarella' && cle === 'giuseppe') r.remiseMozza = S.jour + 7;
  if (id === 'menu' && cle !== 'rien') r.menuJusqua = S.jour + 7;
  if (id === 'menu' && cle === 'rien') r.menuPerte = S.jour + 7;
  if (id === 'four' && cle === 'prete') r.fourPrete = S.jour;
}

// ---------------- les effets dans le jeu ----------------
const mozzaCarmela = () => rueMemoire().choix.mozzarella === 'carmela';
function coefGammeRue(k, gamme) {   // la mozzarella importée de Carmela (×1,35 au lieu de ×1,6), la remise de Giuseppe (−5 %)
  const r = S.rue; if (!r) return GAMMES[gamme].coef;
  let c = GAMMES[gamme].coef;
  if (k === 'mozzarella' && gamme === 'italie' && r.choix.mozzarella === 'carmela') c = 1.35;
  if (k === 'mozzarella' && (r.remiseMozza || 0) > S.jour) c *= .95;
  return c;
}
function prixRue(k) {   // la réponse au menu à 4 F de Germaine, à la trattoria seulement
  const r = S.rue; if (!r || RESTAURANT !== 'trattoria' || (r.menuJusqua || 0) <= S.jour) return null;
  if (r.choix.menu === 'baisse') return arrondiF(prixConseille(k) * .9);
  if (r.choix.menu === 'pizzajour' && k === 'margherita') return 2.5;
  return null;
}
function affluenceRue() {   // à la trattoria : les parts du café, le menu de Germaine, le four prêté
  const r = S.rue; if (!r || RESTAURANT !== 'trattoria') return 1;
  const m = momentDuJour()?.id, samedi = dateDuJour().getDay() === 6;
  let f = 1;
  if (r.choix.parts === 'oui' && m === 'midi') f *= 1.05;
  if ((r.menuPerte || 0) > S.jour && m === 'midi') f *= .92;
  if (r.fourPrete === S.jour && m === 'soir') f *= .8;   // un four de moins ce soir
  else if (r.choix.four === 'prete' && samedi && m === 'soir') f *= 1.08;   // Germaine envoie ses clients en trop
  return f;
}
function matinRue() {   // appelé chaque matin (nouveauJour) ; rend une phrase pour l'annonce du matin
  const r = S.rue; if (!r) return '';
  const dits = [];
  if (r.choix.parts === 'oui') chezTrattoria(() => {   // une Margherita coupée en huit pour le café : 8 parts, Raymond garde 30 %
    if (!faisable('margherita')) { dits.push('Pas de Margherita pour Raymond ce matin : la réserve est trop maigre.'); return; }
    for (const [k, n] of Object.entries(COMPOSITION.margherita)) { const st = reserve()[k], it = Math.min(n, st.italie); st.italie -= it; st.maison -= n - it; }
    const gain = 5.6; S.argent += gain; journee().recettes += gain; maisonDuJour('trattoria').recettes += gain;
    dits.push(`Raymond a vendu tes parts : ${francs(gain)}.`);
  });
  if (r.choix.depannage === 'reserver' && dateDuJour().getDay() === 6) { S.argent -= 2; journee().courses += 2; dits.push('Saïd : 2 F pour le sac de la semaine.'); }
  if (r.choix.bal && S.jour === jourDate(6, 14) && !r.balFait) {   // le lendemain du bal
    r.balFait = true;
    if (r.choix.bal === 'stand') chezTrattoria(() => { S.argent += 30; journee().recettes += 30; S.bonusRep = (S.bonusRep || 0) + .1; dits.push('Le bal d’hier soir : 30 F de parts vendues dans la rue, et tout le quartier en parle.'); });
    if (r.choix.bal === 'chaises') chezTrattoria(() => { S.bonusRep = (S.bonusRep || 0) + .05; dits.push('Le bal d’hier soir : tes chaises ont dansé jusqu’à minuit.'); });
  }
  if (r.choix.maillot && S.jour === jourDate(8, 6) && !r.maillotFait) {   // dimanche de la course
    r.maillotFait = true;
    if (r.choix.maillot === 'sponsor') {
      const gagne = Math.random() < 1 / 3;
      chezTrattoria(() => { S.bonusRep = (S.bonusRep || 0) + (gagne ? .2 : .05); });
      r.choix.maillot = gagne ? 'gagne' : 'sponsor';
      dits.push(gagne ? 'Lulu a gagné le Grand Prix des Acacias, La Fornace sur le dos ! Il passera fêter ça.' : 'Lulu a fini la course, La Fornace sur le dos. On l’a applaudi.');
    }
    if (r.choix.maillot === 'pizza') { r.choix.maillot = 'douzieme'; dits.push('Lulu a fini douzième. « À cause de la pâte », dit-il.'); }
  }
  if (r.choix.menu && r.choix.menu !== 'rien' && (r.menuJusqua || 0) === S.jour) { r.choix.menu = 'gagne'; dits.push('Germaine a effacé son menu à 4 F.'); }
  return dits.join(' ');
}
function signaleRuptureRue() { if (RESTAURANT === 'trattoria' && enServiceRue()) rueMemoire().rupture ||= S.jour; }

// ---------------- le dépannage chez Saïd (pendant le service) ----------------
const depannagePossible = c => c?.id === 'said' && enServiceRue() && ['reserver', 'hasard'].includes(choixRue('depannage'));
function ouvreDepannage() {
  const r = rueMemoire(), reserve_ = choixRue('depannage') === 'reserver', maj = reserve_ ? 1.1 : 1.15;
  const service = S.jour + ':' + momentDuJour()?.id;
  if (!reserve_ && r.hasardVu !== service) { r.hasardVu = service; r.hasardVide = Math.random() < 1 / 3; }
  CARTES.depannage = { sur: 'L’épicerie du coin · Saïd', titre: 'Le dépannage', perso: 'said',
    texte: !reserve_ && r.hasardVide ? '« Pas de chance, Marco, on m’a tout pris ce soir. Reviens demain. »'
      : `« Qu’est-ce qu’il te manque ? » Dix portions, ${reserve_ ? '+10 %' : '+15 %'} sur le prix de l’épicier.` };
  const ks = !reserve_ && r.hasardVide ? [] : ['farine', 'sauce', 'legumes', 'mozzarella'].filter(k => stockDe(k) + 10 <= placeReserve()).sort((a, b) => stockDe(a) - stockDe(b)).slice(0, 3);
  const prix = k => arrondiF(INGREDIENTS[k].prix * coefMarche(k) * 10 * maj);
  carte('depannage', [...ks.filter(k => S.argent >= prix(k)).map(k => ({ txt: `${INGREDIENTS[k].nom} · ${francs(prix(k))}`, act() {
    S.argent -= prix(k); journee().courses += prix(k); range(k, 10, 'maison'); son('caisse', .25); sauve();
    annonce(`Saïd · ${INGREDIENTS[k].nom} : 10 portions. Cours vite à la cuisine !`);
  } })), { txt: ks.length ? 'Rien, merci' : 'Tant pis', act() {} }], true);
}

// ---------------- le troc avec Saïd (hors service) : une Margherita pour son déjeuner contre des légumes ----------------
// Choix de Samuel du 17 déc. (« vrais échanges ») : proposé quand les légumes de la trattoria baissent, une fois par jour.
const TROC_SAID = { legumes: 6 };
const trocPossible = c => c?.id === 'said' && fornaceOuverte() && RESTAURANT === 'trattoria' && !enServiceRue() && !nuitDehors()
  && rueMemoire().troc !== S.jour && stockDe('legumes') < 15 && faisable('margherita') && stockDe('legumes') + TROC_SAID.legumes <= placeReserve();
function troqueSaid() {
  const c = COMMERCANTS_A.find(c => c.id === 'said');
  for (const [k, n] of Object.entries(COMPOSITION.margherita)) { const st = reserve()[k], it = Math.min(n, st.italie); st.italie -= it; st.maison -= n - it; }
  range('legumes', TROC_SAID.legumes, 'maison'); rueMemoire().troc = S.jour; sauve(); son('caisse', .25);
  bullesEquipe.push({ qui: heros, texte: 'Une Margherita contre tes légumes ?', t: 0, duree: 2.4 },
    { qui: c, texte: 'Marché conclu ! Six portions, du jardin de mon cousin.', t: -2.4, duree: 3.4 });
  annonce(`Saïd · une Margherita contre ${TROC_SAID.legumes} portions de légumes, rangées dans la réserve.`);
}

// ---------------- le bouton d'action dans la rue A ----------------
function actionRueA() {   // le texte du bouton, ou '' ; Marco près d'un commerçant
  const c = commercantProche(); if (!c) return '';
  if (depannagePossible(c)) return 'Dépannage · Saïd';
  if (affaireEnAttente(c.id) && !enServiceRue() && !nuitDehors()) return 'Parler à ' + c.nom;
  if (trocPossible(c)) return 'Troc · Saïd';
  return 'Saluer · ' + c.nom;
}
function agitRueA() {
  const c = commercantProche(); if (!c) return false;
  const a = affaireEnAttente(c.id);
  if (depannagePossible(c)) ouvreDepannage();
  else if (a && !enServiceRue() && !nuitDehors()) ouvreAffaire(a);
  else if (trocPossible(c)) troqueSaid();
  else salueCommercant(c);
  return true;
}

// ---------------- le dessin ----------------
function figuresCommercants(figures) {
  const proche = commercantProche();
  for (const c of commercantsVisibles()) figures.push({ y: c.y, f() {
    if (c === proche) { cx.lineWidth = 3; cx.strokeStyle = '#fae1a3'; cx.beginPath(); cx.ellipse(c.x, c.y, 37, 12, 0, 0, Math.PI * 2); cx.stroke(); }
    ombre(c.x, c.y, 21); perso(c.id, c.x, c.y, c.dir, 0);
    if (affaireEnAttente(c.id) && !enServiceRue() && !nuitDehors()) {   // une affaire : le « ! » au-dessus de lui
      const y = c.y - 215 + Math.sin(performance.now() / 260) * 5;
      cx.fillStyle = '#f2b632'; cx.strokeStyle = '#4a2a18'; cx.lineWidth = 4;
      cx.beginPath(); cx.arc(c.x, y, 19, 0, Math.PI * 2); cx.fill(); cx.stroke();
      cx.fillStyle = '#4a2a18'; cx.font = 'bold 28px Georgia, serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('!', c.x, y + 1);
    }
  } });
}

// ---------------- la plaque de l'angle : « Rue du Temple » ----------------
// La tranche a/rue-a6 porte une plaque émaillée « Rue des Écoles » ; on la repeint au canevas (fond bleu, lettres blanches)
// avant de décoder la tranche. Coordonnées dans l'image (1672 × 941).
function repeintPlaque(im) {
  const t = document.createElement('canvas'); t.width = im.width; t.height = im.height;
  const g = t.getContext('2d'); g.drawImage(im, 0, 0);
  const k = im.width / TRANCHE.l, x0 = 1275 * k, y0 = 399 * k, l = 57 * k, h = 28 * k;
  const bleu = g.getImageData(Math.round(1275 * k), Math.round(413 * k), 1, 1).data;   // le bleu de l'émail, entre les deux lignes
  g.fillStyle = `rgb(${bleu[0]},${bleu[1]},${bleu[2]})`; g.fillRect(x0, y0, l, h);
  g.fillStyle = '#f4f1ea'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `bold ${10.5 * k}px "Arial Narrow", Arial, sans-serif`; g.fillText('RUE DU', x0 + l / 2, y0 + 7 * k, l - 4 * k);
  g.font = `bold ${11 * k}px "Arial Narrow", Arial, sans-serif`; g.fillText('TEMPLE', x0 + l / 2, y0 + 20.5 * k, l - 4 * k);
  return t;
}
