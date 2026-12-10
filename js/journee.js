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
  matin: 'Le matin · Le restaurant est fermé : courses (Carnet › Réserve), visites, aménagements. Ouverture à 11 h 30.',
  midi: '11 h 30 · On ouvre ! Le service du midi commence.',
  apresmidi: '14 h 30 · Fin du service du midi. Temps libre jusqu’à 18 h 30.',
  soir: '18 h 30 · On rouvre pour le service du soir.',
};
const btnOuvrir = document.getElementById('ouvrir');
let bilanEnCours = false;

function journee() {   // les comptes du jour, dans la sauvegarde
  S.jour ||= 1;
  S.journee ||= { jour: S.jour, argentDebut: S.argent, recettes: 0, servis: 0, faches: 0, repDebut: null };
  const j = S.journee;
  j.conso ||= {}; j.courses ||= 0;
  return j;
}
// Salaires du soir (décision de Samuel) : une journée de SMIG parisien vaut environ 15 F
const SALAIRES = { commis: 12, serveuse: 14, caissier: 15, pizzaiolo: 20 };
const metierPaye = a => metier(a) || (['enzo', 'rosa', 'lino'].includes(a.nom) ? 'pizzaiolo' : null);
const salairesDuSoir = () => [...equipe, ...(enCourse ? [enCourse] : [])].filter(a => !a.fin).reduce((t, a) => t + (SALAIRES[metierPaye(a)] || 0), 0);
const moralEquipe = () => S.impayes ? Math.max(.7, 1 - .15 * S.impayes) : 1;   // salaires impayés : l'équipe traîne les pieds
function noteServi(n) { const j = journee(); j.servis++; j.recettes += n; }
function noteFache() { journee().faches++; }

function avanceJournee(dt) {
  if (!(dt > 0)) return;
  if (!Number.isFinite(heureService)) heureService = DEBUT_JOURNEE + 210;   // heure perdue : on reprend au service du midi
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
  const j = journee(), lignes = [];
  // 1. les salaires
  const payes = [...equipe, ...(enCourse ? [enCourse] : [])].filter(a => !a.fin && SALAIRES[metierPaye(a)]);
  const du = payes.reduce((t, a) => t + SALAIRES[metierPaye(a)], 0);
  const verse = Math.min(du, Math.max(0, S.argent));
  S.argent -= verse;
  // 2. l'ardoise de l'épicier
  const credit = reserve() && S.credit;
  let rembourse = 0;
  if (credit.du > 0 && S.argent > 0) {
    rembourse = Math.min(credit.du, S.argent); S.argent -= rembourse; credit.du = arrondiF(credit.du - rembourse);
    if (credit.du <= 0) { credit.du = 0; credit.fois = 0; }
  }
  const depenses = Math.max(0, j.argentDebut + j.recettes - S.argent), solde = S.argent - j.argentDebut;
  const autres = Math.max(0, depenses - j.courses - verse - rembourse);
  const rep = reputation(), ecart = j.repDebut == null ? 0 : rep - j.repDebut;
  const f = v => v.toFixed(2).replace('.', ',');
  const pl = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  lignes.push(pl(j.servis, 'client') + ' servi' + (j.servis > 1 ? 's' : '') + (j.faches ? `, ${pl(j.faches, 'client')} reparti${j.faches > 1 ? 's' : ''} fâché${j.faches > 1 ? 's' : ''}` : '') + '.');
  lignes.push(`Recettes : ${francs(j.recettes)}`);
  if (j.courses) lignes.push(`Courses : − ${francs(j.courses)}`);
  if (du) lignes.push(`Salaires : − ${francs(verse)}${verse < du ? ' sur ' + francs(du) : ''} (${payes.map(a => NOM_AFF[a.nom] || a.nom).join(', ')})`);
  if (autres >= .05) lignes.push(`Achats pour la salle : − ${francs(autres)}`);
  if (rembourse) lignes.push(`Ardoise de l’épicier : − ${francs(rembourse)}` + (credit.du ? `, il reste ${francs(credit.du)}` : ', soldée'));
  lignes.push(`${solde >= 0 ? 'Gagné' : 'Perdu'} aujourd’hui : ${francs(Math.abs(arrondiF(solde)))} · ★ ${f(rep)}` + (Math.abs(ecart) >= .01 ? ` (${ecart > 0 ? '+' : '−'}${f(Math.abs(ecart))})` : ''));
  if (verse < du) {
    S.impayes = (S.impayes || 0) + 1;
    lignes.push(`Pas de quoi payer tout le monde : il manque ${francs(du - verse)}. L’équipe fait grise mine et travaillera moins vite.`);
    if (payes.some(a => a.nom === 'giulia')) { S.giuliaImpayee = (S.giuliaImpayee || 0) + 1; lignes.push('Giulia ne dit rien. Mais elle s’en souviendra.'); }
  } else if (S.impayes) { S.impayes--; if (!S.impayes) lignes.push('Tout le monde est payé : l’équipe retrouve le sourire.'); }
  S.hier = { ...j.conso };
  CARTES.bilan = { sur: `Jour ${j.jour} · 22 h, on baisse le rideau`, titre: 'Le cahier de comptes', texte: lignes.join('\n') };
  carte('bilan', [{ txt: `Au lit · jour ${j.jour + 1}`, act: nouveauJour }], true);
  sauve();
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
