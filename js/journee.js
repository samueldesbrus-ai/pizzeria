'use strict';
// La journée de Marco : matin (temps libre), service du midi, après-midi (temps libre), service du soir, bilan du soir.
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.
// Décisions de Samuel (10 déc.) : une journée ≈ 10 minutes réelles ; le temps libre file seul, un bouton ouvre plus tôt ;
// la journée vaut pour les deux restaurants ; le premier jour commence directement au service du midi (apprentissage).

const JOURNEE = [   // heures du jeu en minutes ; duree = secondes réelles (à vitesse 1)
  { id: 'matin', debut: 8 * 60, fin: 11 * 60 + 30, nom: 'Matin', ouvert: false, duree: 90 },
  { id: 'midi', debut: 11 * 60 + 30, fin: 14 * 60 + 30, nom: 'Service du midi', ouvert: true, duree: 210 },
  { id: 'apresmidi', debut: 14 * 60 + 30, fin: 18 * 60 + 30, nom: 'Après-midi', ouvert: false, duree: 90 },
  { id: 'soir', debut: 18 * 60 + 30, fin: 22 * 60, nom: 'Service du soir', ouvert: true, duree: 210 },
];
const DEBUT_JOURNEE = JOURNEE[0].debut, FIN_JOURNEE = JOURNEE.at(-1).fin;
const momentDuJour = (h = heureService) => JOURNEE.find(m => h >= m.debut && h < m.fin) || null;   // null : la nuit, le bilan
const restaurantOuvert = () => !S.vus.encaisse || !!momentDuJour()?.ouvert;   // avant le premier encaissement, on apprend en plein service
const ANNONCES = {
  matin: 'Le matin · Le restaurant est fermé : courses, visites, aménagements. Ouverture à 11 h 30.',
  midi: '11 h 30 · On ouvre ! Le service du midi commence.',
  apresmidi: '14 h 30 · Fin du service du midi. Temps libre jusqu’à 18 h 30.',
  soir: '18 h 30 · On rouvre pour le service du soir.',
};
const btnOuvrir = document.getElementById('ouvrir');
let bilanEnCours = false;

function journee() {   // les comptes du jour, dans la sauvegarde
  S.jour ||= 1;
  S.journee ||= { jour: S.jour, argentDebut: S.argent, recettes: 0, servis: 0, faches: 0, repDebut: null };
  return S.journee;
}
function noteServi(n) { const j = journee(); j.servis++; j.recettes += n; }
function noteFache() { journee().faches++; }

function avanceJournee(dt) {
  if (heureService < DEBUT_JOURNEE) heureService = DEBUT_JOURNEE;   // ancienne sauvegarde prise en pleine nuit
  const m = momentDuJour();
  if (!m) {   // 22 h : on ne reçoit plus personne ; le bilan quand la salle est vide
    if (!bilanEnCours && !clients.length) ouvreBilan();
    return;
  }
  journee().repDebut ??= reputation();
  heureService = Math.min(m.fin, heureService + dt * (m.fin - m.debut) / m.duree);
  if (heureService >= m.fin) changeMoment(momentDuJour());
}
function changeMoment(suivant) {
  if (!suivant) { annonce('22 h · Dernières pizzas : on ferme quand les derniers clients sont partis.'); return; }
  annonce(ANNONCES[suivant.id]);
  if (suivant.ouvert) { son('clochette', .4); prochaineArrivee = Math.min(prochaineArrivee, 1.5); }
  sauve();
}
function ouvreTot() {   // le bouton « Ouvrir le restaurant » : le temps libre s'arrête là
  const m = momentDuJour();
  if (!m || m.ouvert) return;
  heureService = m.fin;
  changeMoment(momentDuJour());
}
function ouvreBilan() {
  bilanEnCours = true;
  const j = journee(), depenses = Math.max(0, Math.round(j.argentDebut + j.recettes - S.argent)), solde = Math.round(S.argent - j.argentDebut);
  const rep = reputation(), ecart = j.repDebut == null ? 0 : rep - j.repDebut;
  const f = v => v.toFixed(2).replace('.', ',');
  CARTES.bilan = {
    sur: `Jour ${j.jour} · 22 h, on baisse le rideau`, titre: 'Le bilan de la journée',
    texte: `${j.servis} client${j.servis > 1 ? 's' : ''} servi${j.servis > 1 ? 's' : ''}` + (j.faches ? `, ${j.faches} reparti${j.faches > 1 ? 's' : ''} fâché${j.faches > 1 ? 's' : ''}` : '') +
      `. Recettes : ${Math.round(j.recettes)} F. Dépenses : ${depenses} F. ${solde >= 0 ? 'Gagné' : 'Perdu'} aujourd’hui : ${Math.abs(solde)} F.` +
      ` Réputation : ★ ${f(rep)}` + (Math.abs(ecart) >= .01 ? ` (${ecart > 0 ? '+' : '−'}${f(Math.abs(ecart))})` : '') + '.',
  };
  carte('bilan', [{ txt: `Au lit · jour ${j.jour + 1}`, act: nouveauJour }], true);
}
function nouveauJour() {
  S.jour = (S.jour || 1) + 1;
  heureService = DEBUT_JOURNEE;
  S.journee = null; journee();
  bilanEnCours = false;
  sauve();
  annonce(`Jour ${S.jour} · ` + ANNONCES.matin);
}
function majBoutonOuvrir() {
  const m = momentDuJour(), visible = !!(S.vus.encaisse && m && !m.ouvert && !enPause && !pose);
  if (btnOuvrir.hidden === visible) btnOuvrir.hidden = !visible;
}
btnOuvrir.onclick = () => { initSon(); ouvreTot(); };
