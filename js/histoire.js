'use strict';
// Les affaires de famille : Nino, le pacte ou la rupture
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

// Nino au calendrier (version de test « optimisation », analyse du 11 déc. : préconisation 4) : la première visite vient après
// quelques encaissements à La Fornace ; les suivantes, une par jeudi, en plein service. Les sommes tentent (25 à 35 F, le tiers
// d'une bonne journée) ; le cahier du soir et les lettres de la Mamma relisent les choix (js/fil.js).
const jeudiDeNino = () => estJeudi() && enServiceRepas();
function histoireMarco() {
  return S.histoireMarco ||= { scene: 'huile', repas: 0, prochain: 5, commandes: 0 };
}
function visiteMarco() {
  if (RESTAURANT !== 'trattoria' || trattoriaFermee() || enPause || heros.y >= SEUIL_RUE) return;
  const h = histoireMarco();
  if (h.scene === 'fin' || h.repas < h.prochain) return;
  if (h.jourScene && (!jeudiDeNino() || h.jourScene === S.jour)) return;   // une scène par jeudi, après la première
  if (!h.jourScene && !enServiceRepas() && S.vus.encaisse) return;
  const suite = (scene, delai = 3) => {
    h.scene = scene; h.prochain = h.repas + delai; h.jourScene = S.jour; sauve();
  };
  const scene = h.scene;
  const scenes = {
    huile: ['Le colis de Naples', 'Un voyageur pose deux bouteilles sur le comptoir. « Marco Bellini ? On disait que tu étais parti à Lyon. » Marco se fige, puis reconnaît Nino, son ancien voisin. Nino propose de vendre son huile et ses pâtes aux habitués. « Je repasse jeudi. »', [
      ['Prendre le dépôt-vente', () => { suite('facture'); }],
      ['L’inviter seulement à déjeuner', () => suite('lettre')],
    ]],
    facture: ['Une caisse de trop', 'Nino revient après le service. Cette fois, la caisse ne porte aucun nom. « Tu peux me la garder une nuit ? Comme autrefois. » Marco reconnaît le sceau de la famille qui lui avait fait quitter Naples.', [
      ['Exiger une facture', () => suite('lettre')],
      ['Garder la caisse · 25 F', () => { S.argent += 25; suite('dette'); }],
    ]],
    dette: ['Le couvert du fond', 'Un homme au pardessus réclame la place du fond. « Le patron a apprécié ton petit service. Il aimerait reprendre ses habitudes du jeudi. » Nino baisse les yeux. Marco comprend enfin qui l’a retrouvé.', [
      ['Rendre l’avance disponible et refuser', () => { const reprise = Math.min(25, S.argent); S.argent -= reprise; h.issue = 'rupture'; suite('rupture', 3); }],
      ['Accepter la table du jeudi', () => { h.issue = 'pacte'; suite('pacte', 3); }],
    ]],
    lettre: ['Une lettre de sa sœur', 'Entre deux tickets, Marco déplie une lettre. Sa sœur lui écrit que les hommes qui le cherchaient à Naples ont demandé son adresse. Il dit enfin à Nino la nuit où il a refusé de cacher leurs paquets dans le four de son père, et le train qu’il a pris le lendemain. Les livraisons auront une facture.', [
      ['Ouvrir le rayon aux habitués', () => { h.issue = 'epicerie'; suite('fin'); }],
    ]],
    rupture: ['Le jeudi ordinaire', 'Jeudi, le pardessus passe devant la vitre. Marco soutient son regard. L’homme poursuit sa route. À la table du fond, une famille se partage la dernière pizza.', [
      ['Reprendre le service', () => suite('fin')],
    ]],
    pacte: ['La nappe blanche', 'Jeudi soir, trois hommes laissent trente francs sous une assiette intacte. Giulia demande pourquoi Marco a tiré le rideau. Il range les billets et remet la table pour le prochain service.', [
      ['Ramasser les 30 F', () => { S.argent += 30; suite('fin'); }],
    ]],
  };
  const [titre, texte, options] = scenes[scene];
  const qui = ['rupture', 'pacte'].includes(scene) ? 'pardessus' : 'nino';   // leurs vraies planches (19 déc.)
  IMG[qui] || charge(qui);
  CARTES.passeMarco = { sur: `Les affaires de famille · ${dateCourte()}`, titre, texte, perso: qui };
  carte('passeMarco', options.map(([txt, act]) => ({ txt, act })), true);
}

/* ---------------- les affaires de famille : le jeudi au fond ---------------- */
// Après le pacte, Nino et l'homme au pardessus attendent à la table du fond de la Trattoria.
// Marco va leur parler : il rompt l'accord ou le garde (la table reste alors réservée trois encaissements).
// (La mission garde son ancien nom de sauvegarde, `histoireMarco.quai`.)
const noteJeudi = document.getElementById('mission-jeudi');
function jeudi() {
  if (RESTAURANT !== 'trattoria' || trattoriaFermee()) return null;
  const m = S.histoireMarco?.quai;
  if (m && ['depart', 'chercher', 'parler', 'retour'].includes(m.phase)) m.phase = 'table';   // anciennes sauvegardes : la scène du quai n'existe plus
  return m || null;
}
function ouvreJeudiSiDisponible() {
  if (RESTAURANT !== 'trattoria' || trattoriaFermee()) return;
  const h = S.histoireMarco;
  if (h?.scene !== 'fin' || h.issue !== 'pacte' || h.quai || (h.jourScene === S.jour || !jeudiDeNino()) && !(ESSAI_QUARTIER && P.has('jeudi'))) return;   // le jeudi suivant
  h.quai = { phase: 'table' };
  sauve();
}
function tableDuJeudi() {
  const mission = jeudi();
  const reserve = mission?.phase === 'table' || (mission?.issue === 'pacte' && mission.couvertsRestants > 0);
  if (!reserve || TABLES.length < 2) return null;
  const petites = TABLES.filter(t => t.places.length === 2);
  return (petites.length ? petites : TABLES).reduce((a, b) => a.y < b.y ? a : b);
}
function placesJeudi(t) {
  return t === tableDuJeudi() ? [] : t.places.filter(p => !p.client);
}
function carteJeudi(titre, texte, choix) {
  IMG.nino || charge('nino');
  CARTES.jeudi = { sur: 'Les affaires de famille · Le jeudi au fond', titre, texte, perso: 'nino' };
  carte('jeudi', choix, true);
}
function decritJeudi() {
  const mission = jeudi();
  if (!mission || (mission.phase === 'termine' && !mission.couvertsRestants)) return '';
  return mission.phase === 'table' ? 'Jeudi soir · Va parler à Nino, à la table du fond.'
    : 'Table réservée · ' + (mission.couvertsRestants || 0) + ' encaissements avant sa réouverture.';
}
function interactionJeudi() {
  const mission = jeudi();
  if (enPause || mission?.phase !== 'table') return '';
  return dist(heros, tableDuJeudi() || CAISSE) < 225 ? 'Parler à Nino' : '';
}
function agitJeudi() {
  const mission = jeudi();
  const conclut = issue => {
    mission.issue = issue; mission.phase = 'termine'; histoireMarco().issue = issue; sauve();
    carteJeudi('Après le service', issue === 'rupture'
      ? 'Marco rend le ticket et tient bon. Le pardessus se lève sans un mot. Giulia retire le carton « réservé » et rapproche deux chaises pour les prochains clients.'
      : 'Giulia recompte la caisse et pose le carton sur la table. Pendant les trois prochains encaissements, ce couvert reste réservé.',
      [{ txt: 'Reprendre le service', act() {} }]);
  };
  carteJeudi('Le couvert du fond', 'Nino pose le ticket sous une assiette intacte. À côté de lui, l’homme au pardessus parle doucement : « On demande juste que tu laisses cette table libre le jeudi. Comme autrefois, à Naples. »', [
    { txt: 'Rompre l’accord', act() { conclut('rupture'); } },
    { txt: 'Garder l’accord · 35 F', act() { mission.couvertsRestants = 3; S.argent += 35; conclut('pacte'); } },
  ]);
}
