'use strict';
// Le fil de Naples (version de test « optimisation », analyse du 11 déc. : préconisations 1, 3 et 4).
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.
// La question « pourquoi Marco a-t-il fui Naples ? » est posée dès la première soirée, puis tenue par le calendrier :
//   soir 1 : une enveloppe sans timbre sous la porte (la brûler ou la cacher) ;
//   jour 3, avant l'ouverture : le monsieur en pardessus attend, assis dans la salle fermée ;
//   les jeudis : il repasse devant la vitre (une ligne du cahier) ; plus tard, Nino vient le jeudi (js/histoire.js) ;
//   les dimanches : une lettre de la Mamma (l'enjeu de cœur : la bague de la nonna, à racheter par mandats ; alors la Mamma pourra venir) ;
//   la fin de la première saison (js/suite.js) : un dimanche au chapitre 3, sans la Mamma, qui ne vient qu'à la vraie fin.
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
  filPardessus: { sur: 'Avant l’ouverture', titre: 'Le monsieur en pardessus', perso: 'pardessus',
    texte: '« Joli, ton four. Celui de ton père était plus grand. » Il pose une pièce pour un café qu’on ne lui a pas servi. « On ne t’en veut pas, Marco. Pas encore. »' },
  filPardessusQui: { sur: 'Avant l’ouverture', titre: '« Tu le sais très bien »', perso: 'pardessus',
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
  if (f.finVue !== true && (S.chapitre || 1) >= 3 && fornaceOuverte() && estDimanche() && f.lettres >= 1) { finDePremiereSaison(); return ''; }   // sans la Mamma (js/suite.js)
  if (estDimanche() && dimancheSuite()) return '';   // la suite a une scène à jouer ce dimanche (js/suite.js)
  if (estDimanche() && S.jour >= 7) { lettreMamma(); return ''; }
  if (f.enveloppe && !f.pardessus && !f.visiteur && S.jour >= JOUR_PARDESSUS && RESTAURANT === 'pizzeria' && !S.bouibouiVendu && TABLES.length) {
    f.visiteur = { jour: S.jour }; sauve();
    IMG['quai-pardessus-assis'] || charge('quai-pardessus-assis'); IMG.pardessus || charge('pardessus');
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
// Les textes et les mandats pour racheter la bague de la nonna : js/suite.js (lettresDeNaples, choixMandats).
function lettreMamma() {
  const f = fil(), n = f.lettres || 0, l = lettresDeNaples();
  if (!l) return;
  const [titre, texte, merci] = l;
  f.lettres = n + 1; f.lettreJour = S.jour; if (n === 0) { f.reve = true; f.dette ??= SUITE_PRIX.dette; } sauve();
  CARTES.filLettre = { sur: `Dimanche · Lettre de Naples`, titre, texte, perso: 'marco' };
  carte('filLettre', choixMandats(undefined, n === 0 ? merci : undefined), true);   // dès la première lettre, on peut envoyer un mandat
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

// La fin de la première saison, sans la Mamma (décision du 13 déc.) : finDePremiereSaison, js/suite.js.
