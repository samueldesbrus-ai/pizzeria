'use strict';
// Le fil de Naples (version de test « optimisation », analyse du 11 déc. : préconisations 1, 3 et 4).
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.
// La question « pourquoi Marco a-t-il fui Naples ? » est posée dès la première soirée, puis tenue par le calendrier :
//   soir 1 : une enveloppe sans timbre sous la porte (la brûler ou la cacher) ;
//   jour 3, avant l'ouverture : le monsieur en pardessus attend, assis dans la salle fermée ;
//   les jeudis : il repasse devant la vitre (une ligne du cahier) ; plus tard, Nino vient le jeudi (js/histoire.js) ;
//   les dimanches : une lettre de la Mamma (l'enjeu de cœur : la bague de la nonna, la faire venir à Paris) ;
//   la fin de la saison : la Mamma descend du train, quand Marco a atteint le chapitre 5.
// État commun aux deux maisons : S.fil (dans COMMUNS).

const JOUR_PARDESSUS = 3;
const filActif = () => !ESSAI_QUARTIER || P.has('fil');   // les sauvegardes d'essai des tests restent sans le fil, sauf ?fil
const fil = () => S.fil ||= {};
const estJeudi = (j = S.jour || 1) => dateDuJour(j).getDay() === 4;
const estDimanche = (j = S.jour || 1) => dateDuJour(j).getDay() === 0;

// ---------------- soir 1 : l'enveloppe ----------------
Object.assign(CARTES, {
  filEnveloppe: { sur: 'La première nuit', titre: 'Une enveloppe sans timbre', perso: 'marco',
    texte: 'En tirant le rideau, Marco trouve une enveloppe glissée sous la porte. Pas de timbre, pas de nom. Une ligne, en napolitain : « Tu es parti sans dire au revoir. » Il connaît cette écriture.' },
  filPardessus: { sur: 'Avant l’ouverture', titre: 'Le monsieur en pardessus', perso: 'marco',
    texte: '« Joli, ton four. Celui de ton père était plus grand. » Il pose une pièce pour un café qu’on ne lui a pas servi. « On ne t’en veut pas, Marco. Pas encore. »' },
  filPardessusQui: { sur: 'Avant l’ouverture', titre: '« Tu le sais très bien »', perso: 'marco',
    texte: 'Il sourit, remet son chapeau et sort sans refermer la porte. Dans la rue, il ne se retourne pas. Marco reste longtemps devant le four froid.' },
});
function nuitFil() {   // appelé quand l'équipe est rentrée et que la rue s'endort (js/journee.js)
  if (!filActif() || fil().enveloppe || !S.vus.encaisse || RESTAURANT !== 'pizzeria') return;
  fil().enveloppe = 'lue'; sauve();
  carte('filEnveloppe', [
    { txt: 'La brûler dans le four', act: () => { fil().enveloppe = 'brulee'; sauve(); } },
    { txt: 'La cacher dans la farine', act: () => { fil().enveloppe = 'cachee'; sauve(); } },
  ], true);
}

// ---------------- jour 3 : le monsieur en pardessus, assis dans la salle fermée ----------------
function matinFil() {   // appelé par nouveauJour ; rend une phrase pour l'annonce du matin, ou ''
  if (!filActif()) return '';
  const f = fil();
  if (f.finVue !== true && (S.chapitre || 1) >= 5 && estDimanche() && f.lettres >= 1) { finDeSaison(); return ''; }
  if (estDimanche() && S.jour >= 7) { lettreMamma(); return ''; }
  if (f.enveloppe && !f.pardessus && !f.visiteur && S.jour >= JOUR_PARDESSUS && RESTAURANT === 'pizzeria' && !S.bouibouiVendu && TABLES.length) {
    f.visiteur = { jour: S.jour }; sauve();
    IMG['quai-pardessus-assis'] || charge('quai-pardessus-assis');
    return 'Un monsieur en pardessus attend dans la salle. La porte était pourtant fermée à clé.';
  }
  return '';
}
function visiteurFil() {   // où il est assis, s'il est là
  const f = S.fil;
  if (!f?.visiteur || f.pardessus || f.visiteur.jour !== S.jour || RESTAURANT !== 'pizzeria' || !TABLES.length || dansPiece) return null;
  if (momentDuJour()?.id !== 'matin') return null;
  const t = TABLES.reduce((a, b) => Math.abs(a.y - 1150) <= Math.abs(b.y - 1150) ? a : b);   // une table bien en vue, pas sous les boutons du bas
  return { x: t.x + 70, y: t.y - 8, table: t };
}
function majFil() {   // à chaque image : il s'en va à l'ouverture si personne ne lui a parlé
  const f = S.fil;
  if (!f?.visiteur || f.pardessus || f.visiteur.jour !== S.jour || RESTAURANT !== 'pizzeria') return;
  if (momentDuJour()?.id === 'matin') return;
  f.pardessus = 'parti'; S.argent += 1; sauve();
  annonce('Le monsieur en pardessus s’est levé sans un mot. Il a laissé une pièce sur la table.');
}
const interactionFil = () => !enPause && visiteurFil() && heros.y < SEUIL_RUE && dist(heros, visiteurFil()) < 210 ? 'Parler au monsieur en pardessus' : '';
function agitFil() {
  const f = fil();
  const part = issue => { f.pardessus = issue; S.argent += 1; sauve(); };
  carte('filPardessus', [
    { txt: 'Lui montrer la porte', act: () => part('porte') },
    { txt: 'Qui t’envoie ?', act: () => { part('question'); carte('filPardessusQui', undefined, true); } },
  ], true);
}

// ---------------- les dimanches : les lettres de la Mamma ----------------
function lettreMamma() {
  const f = fil(), n = f.lettres || 0, h = S.histoireMarco || sauveLue(cleRestaurant('trattoria')).histoireMarco;
  const ninoVenu = !!h && h.scene !== 'huile';
  const textes = [
    ['La bague de la nonna', '« Mon Marco, la bague de ta nonna a payé ton billet : je ne la regrette pas. Un monsieur est venu demander ton adresse. J’ai dit Lyon. Mange. » Marco plie la lettre. Un jour, il la fera venir à Paris.'],
    ['Le four de ton père', '« Le four de ton père est rallumé. Ce sont eux qui l’ont pris. La nuit, ils n’y cuisent pas du pain. Ne reviens pas, mon fils. Pas encore. »'],
    ninoVenu ? ['La mère de Nino', '« La mère de Nino dit qu’il est à Paris, et qu’il a de l’argent. Méfie-toi de lui comme de la mer en mars. Il était gentil, petit. Les gentils, ils les prennent en premier. »']
      : ['Le train de nuit', '« J’ai mis de côté pour le train. Il manque encore beaucoup. Toi, ne m’envoie rien : garde pour ta maison. Et dis-moi si elle a des nappes. »'],
    h?.issue === 'pacte' ? ['« On m’a dit »', '« On m’a dit que tu gardes une table pour eux, le jeudi. Je n’ai pas répondu. Ton père aussi avait commencé par une table. »']
      : h?.issue === 'rupture' || h?.issue === 'epicerie' ? ['« On m’a dit »', '« On m’a dit que tu leur as tenu tête. Je n’ai pas dormi, et puis j’ai ri toute seule dans la cuisine. Ton père aurait fait pareil, s’il avait osé. »']
      : ['Les nappes', '« J’ai rêvé de ta trattoria. Il y avait des nappes blanches, et ta sœur qui riait. Écris-moi la couleur des nappes. »'],
  ];
  if (n >= textes.length) return;
  const [titre, texte] = textes[n];
  f.lettres = n + 1; if (n === 0) f.reve = true; sauve();
  CARTES.filLettre = { sur: `Dimanche · Lettre de Naples`, titre, texte, perso: 'marco' };
  carte('filLettre', [{ txt: n === 0 ? 'Un jour, Mamma.' : 'Ranger la lettre' }], true);
}

// ---------------- le cahier du soir : ce que le fil y laisse ----------------
function filDuSoir() {
  if (!filActif()) return [];
  const f = fil(), l = [], h = S.histoireMarco;
  const JEUDIS = ['Ce jeudi soir, le monsieur en pardessus est passé deux fois devant la vitre. Il n’est pas entré.',
    'Jeudi encore : le pardessus a fumé une cigarette sous le réverbère d’en face, puis il est parti vers la Seine.',
    'Ce jeudi, personne devant la vitre. Marco a guetté jusqu’à la fermeture. C’est presque pire.'];
  if (estJeudi() && f.pardessus && !(h && h.scene !== 'huile') && (f.jeudis || 0) < JEUDIS.length && f.dernierJeudi !== S.jour) {
    l.push(JEUDIS[f.jeudis || 0]); f.jeudis = (f.jeudis || 0) + 1; f.dernierJeudi = S.jour;
    if (f.enveloppe === 'cachee' && f.jeudis === 1) l.push('Après le service, Marco a vérifié la boîte à farine. L’enveloppe y est toujours.');
  }
  if (h?.jourScene === S.jour) {   // un jeudi où Nino est venu : quelqu'un a un avis (règle 13 de Pixar)
    const avis = { facture: 'Giulia a regardé partir Nino. « Ton ami ne regarde jamais les gens en face. »',
      lettre: 'Giulia : « Il avait l’air soulagé, ton ami. Toi aussi. »',
      dette: 'Personne n’a parlé de l’homme au pardessus. Mais tout le monde a compté ses pas jusqu’à la porte.',
      rupture: 'En fermant, Giulia a remis le carton « réservé » dans le tiroir. « On n’en aura plus besoin. »',
      pacte: 'Giulia n’a rien dit de la soirée. En partant, elle a laissé le carton « réservé » bien en vue.',
      fin: h.issue === 'pacte' ? 'Giulia a compté les billets sans un mot, puis elle a ouvert la fenêtre pour aérer.' : h.issue === 'rupture' ? 'Giulia a rapproché deux chaises de la table du fond. « Voilà. Elle est à tout le monde, maintenant. »' : 'Giulia a rangé les bocaux de Nino au rayon, chacun avec sa facture.' }[h.scene];
    if (avis) l.push(avis);
  }
  return l;
}

// ---------------- la fin de la saison ----------------
function finDeSaison() {
  const f = fil(), h = S.histoireMarco || sauveLue(cleRestaurant('trattoria')).histoireMarco;
  f.finVue = true; sauve();
  const fond = h?.issue === 'pacte' ? ' Au fond de la salle, la table du jeudi est vide. Elle demande pourquoi. Marco ne répond pas.'
    : ' Elle s’arrête devant la table du fond, celle que personne ne réserve plus, et s’y assied la première.';
  CARTES.filFin = { sur: 'Gare de Lyon · Fin de la première saison', titre: 'La Mamma est à Paris', perso: 'marco',
    texte: 'Elle descend du train de 7 h 12 avec une valise et un bocal de tomates. Elle regarde l’enseigne, la salle, l’équipe, et ne dit rien. Puis elle retrousse ses manches.' + fond };
  carte('filFin', [{ txt: 'Continuer à jouer' }], true);
}
