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
const restaurantOuvert = () => !(RESTAURANT === 'pizzeria' && S.bouibouiVendu) && !trattoriaFermee() && (!S.vus.encaisse || !!momentDuJour()?.ouvert);   // boui-boui vendu : plus de clients   // avant le premier encaissement, on apprend en plein service
const ANNONCES = {
  matin: 'Le matin · Le restaurant est fermé : courses chez l’épicier, visites, aménagements. Ouverture à 11 h 30.',
  midi: '11 h 30 · On ouvre ! Le service du midi commence.',
  apresmidi: '14 h 30 · Fin du service du midi. Temps libre jusqu’à 18 h 30.',
  soir: '18 h 30 · On rouvre pour le service du soir.',
};
const btnOuvrir = document.getElementById('ouvrir');
let bilanEnCours = false;
// Le soir (demande de Samuel) : à 22 h, la salle vide, l'équipe se rassemble autour de Marco ; après le bilan et les salaires,
// chacun rentre chez soi et Marco peut rester dans la nuit (rue sombre, lueur des réverbères) jusqu'à « Aller au lit ».
let soir = null, nuitK = 0;

function journee() {   // les comptes du jour, dans la sauvegarde
  S.jour ||= 1;
  S.journee ||= { jour: S.jour, argentDebut: S.argent, recettes: 0, servis: 0, faches: 0, repDebut: null };
  const j = S.journee;
  j.conso ||= {}; j.courses ||= 0;
  return j;
}
// Salaires du soir (décision de Samuel) : une journée de SMIG parisien vaut environ 15 F
const SALAIRES = { commis: 12, serveuse: 14, caissier: 15, pizzaiolo: 20 };
const metierPaye = a => metier(a) || (PIZZAIOLOS.includes(a.nom) ? 'pizzaiolo' : null);
const salairesDuSoir = () => [...equipe, ...(enCourse ? [enCourse] : [])].filter(a => !a.fin).reduce((t, a) => t + (SALAIRES[metierPaye(a)] || 0), 0) + (reserveTrattoria() ? gestionnaire()?.salaire || 0 : 0) + salairesAutre();
const moralEquipe = () => S.impayes ? Math.max(.7, 1 - .15 * S.impayes) : 1;   // salaires impayés : l'équipe traîne les pieds
// L'autre restaurant, les deux équipes, les deux loyers, le cahier en deux parties : js/maisons.js
const ouvertAujourdhui = id => !!journee().ouverts?.[id];
function noteServi(n) { const j = journee(); j.servis++; j.recettes += n; noteServiMaison(n); }
function noteFache() { journee().faches++; }

function avanceJournee(dt) {
  if (!(dt > 0)) return;
  if (!Number.isFinite(heureService)) heureService = DEBUT_JOURNEE + 210;   // heure perdue : on reprend au service du midi
  if (heureService < DEBUT_JOURNEE) heureService = DEBUT_JOURNEE;   // ancienne sauvegarde prise en pleine nuit
  const m = momentDuJour();
  if (!m) { majSoir(dt); return; }
  journee().repDebut ??= reputation();
  const avant = heureService;
  heureService = Math.min(m.fin, heureService + dt * (m.fin - m.debut) / m.duree);
  if (m.ouvert) { (journee().ouverts ||= {})[RESTAURANT] = 1; notePresence(heureService - avant); }   // Marco est ici pendant le service
  if (heureService >= m.fin) { if (m.ouvert) finService(m); changeMoment(momentDuJour()); }
}
function majSoir(dt) {
  if (heureService < 1439) heureService = Math.min(1439, heureService + dt * (soir?.etape === 'nuit' ? 1.5 : .5));
  if (!soir) {
    if (S.bilanFait === journee().jour) {   // partie rechargée après (ou pendant) le bilan : comptes déjà réglés
      const f = S.failliteAVenir; S.failliteAVenir = false;
      if (f) for (const id of Array.isArray(f) ? f : [RESTAURANT]) if (faillite(id) === 'fin') break;
      soir = { etape: 'nuit', t: 0 }; equipe = []; return;
    }
    if (clients.length) return;   // on attend que les derniers clients soient partis
    const centre = heros.y < (RESTAURANT === 'trattoria' ? SEUIL_RUE - 40 : 1480) ? { x: heros.x, y: heros.y } : { x: PORTE.x, y: 1380 };
    const presents = equipe.filter(a => !a.rentre);   // Mado est déjà rentrée (js/candidats.js)
    const places = placesDuRassemblement(centre, presents);
    const restes = presents.length ? ramasseRestes() : 0;
    for (const a of equipe) { a.tient = null; a.travail = null; a.poste = null; a.chemin = null; a.pause = 0; }
    soir = { etape: 'rassemble', t: 0, centre, places, restes };
    annonce('22 h · On baisse le rideau. L’équipe se rassemble autour du patron.');
    giuliaSurLaVente();   // le soir de la vente (js/personnel.js)
    return;
  }
  soir.t += dt;
  if (soir.etape === 'rassemble' && soir.restes && soir.t > 1.2) partageRestes();
  if (soir.etape === 'rassemble' && !bilanEnCours && soir.t > (soir.apresPartage || 0) && (soir.t > 6 || equipe.every(a => a.rentre || dist(a, soir.places.get(a) || a) < 24))) ouvreBilan();
  if (soir.etape === 'depart') {
    equipe = equipe.filter(a => !a.parti);
    if (!equipe.length || soir.t > 8) { equipe = []; soir = { etape: 'nuit', t: 0 }; annonce('L’équipe est rentrée. La rue s’endort. « Aller au lit » quand tu veux.'); nuitFil(); }   // la première nuit : l'enveloppe (js/fil.js)
  }
}
// L'équipe se met en arc face à Marco, du côté où il regarde (retour de Samuel, 13 déc.) ; si ce côté est un mur ou un meuble,
// on tourne peu à peu jusqu'au côté le plus dégagé. dir 0 = vers le bas, 2 = vers la droite, 4 = vers le haut (dirDe).
function placesDuRassemblement(centre, presents, dir = heros.dir || 0) {
  const n = presents.length, ouverture = Math.min(1.2, .28 * Math.max(1, n - 1));
  const arc = th => presents.map((a, i) => {
    const ang = th + (n > 1 ? (i / (n - 1) - .5) * 2 * ouverture : 0);
    return { x: centre.x + Math.cos(ang) * 135, y: centre.y + 12 + Math.sin(ang) * 95 };
  });
  const base = (2 - dir) * Math.PI / 4;
  let mieux = null, score = -1;
  for (const d of [0, 1, -1, 2, -2, 3, -3, 4]) {
    const pl = arc(base + d * Math.PI / 4), ok = pl.filter(p => libre(p.x, p.y, 14)).length;
    if (ok > score) { mieux = pl; score = ok; }
    if (ok === n) break;
  }
  return new Map(presents.map((a, i) => [a, mieux[i]]));
}
// Les pizzas qui restent le soir (retour de Samuel, 13 déc.) : sur la passe, dans les fours, en main. Marco les donne à l'équipe :
// chacun gagne un cran de moral, et quelqu'un remercie. Les pâtons crus restent sur le plan pour demain.
function ramasseRestes() {
  let n = FOUR.passe.length; FOUR.passe = [];
  for (const k of foursActifs()) { n += FOURS[k].dedans.filter(q => q.t >= RECETTES[q.r].four * .6).length; FOURS[k].dedans = []; }
  for (const a of [heros, ...equipe]) if (a.tient?.k === 'pizza') { n++; a.tient = null; }
  return n;
}
const EN_LETTRES = ['zéro', 'une', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix'];
const enLettres = n => EN_LETTRES[n] || String(n);
const MOTS_RESTES = {
  marco: n => n > 1 ? [`Il en reste ${enLettres(n)}. Servez-vous, c’est pour vous !`, `${majuscule(enLettres(n))} pizzas de trop ce soir : à table, tout le monde !`, `On ne jette rien chez moi : ${enLettres(n)} pizzas, partagez-les.`]
    : ['Il en reste une : partagez-la, c’est pour vous.', 'Une pizza de trop : elle est pour l’équipe !'],
  merci: ['Merci, patron ! Ça, c’est une paye !', 'Vous êtes un chic type, patron.', 'Encore tiède ! Merci, Marco.', 'Ma mère dirait que vous nous gâtez.',
    'Je la ramène à la maison, les petits vont être contents.', 'Ah, ça fait du bien après une journée pareille !', 'Vous allez nous faire grossir, patron !'],
};
function partageRestes() {
  const n = soir.restes; soir.restes = 0;
  const pres = equipe.filter(a => !a.rentre); if (!pres.length) return;
  const qui = pres[Math.floor(Math.random() * pres.length)];
  const don = [...MOTS_RESTES.marco(n), ...(n > 1 ? MUSE_RESTES.donN : MUSE_RESTES.don1)], merci = [...MOTS_RESTES.merci, ...(n > 1 ? MUSE_RESTES.recuN : MUSE_RESTES.recu1)];
  bullesEquipe.push({ qui: heros, texte: replique(don), t: 0, duree: 2.6 }, { qui, texte: repliquePour(qui, merci, { femme: estFemme(qui), seul: true }), t: -2.6, duree: 3.2 });
  for (const a of pres) { changeMoral(a.nom, 1); effets.push({ type: 'texte', txt: '♥', x: a.x, y: a.y - 150, t: 0 }); }
  journee().partagees = (journee().partagees || 0) + n;
  soir.apresPartage = soir.t + 5.4;   // le cahier attend la fin des bulles
}
function rassembleEmploye(a, dt) {   // appelé par l'IA des employés : true si le soir décide à sa place
  if (!soir || soir.etape === 'nuit') return false;
  if (soir.etape === 'rassemble') {
    const p = soir.places.get(a);
    if (!p) return false;
    if (va(a, p, dt)) { a.bouge = false; a.dir = dirDe(soir.centre.x - a.x, soir.centre.y - a.y); }
    return true;
  }
  if (a.rentre || va(a, { x: PORTE.x, y: SEUIL_RUE + 30 }, dt)) a.parti = true;
  return true;
}
function payeEtFerme() {   // le bouton du bilan : les salaires sont versés, chacun rentre
  S.bilanFait = journee().jour; sauve();
  const f = S.failliteAVenir; S.failliteAVenir = false;
  if (f) for (const id of Array.isArray(f) ? f : [RESTAURANT]) if (faillite(id) === 'fin') break;
  bilanEnCours = false;
  soir = { etape: 'depart', t: 0 };
  for (const a of equipe) { a.chemin = null; a.parti = false; }
}
// La nuit en deux calques : le décor (la rue sombre, les salles et leurs vitres éclairées) et les figures du trottoir,
// qu'on assombrit à part : quelqu'un qui passe devant une vitre éclairée reste dans la nuit (seuls les réverbères l'éclairent).
let voilePose = false;
function voileNuit(vitres) {   // le voile à poser sur l'écran (coordonnées de l'écran)
  const c = vitres ? (voileNuit.a ||= document.createElement('canvas')) : (voileNuit.b ||= document.createElement('canvas'));
  if (c.width !== cv.width || c.height !== cv.height) { c.width = cv.width; c.height = cv.height; }
  const g = c.getContext('2d'), k = zoom * dpr, X = x => (x - cam.x) * k, Y = y => (y - cam.y) * k;
  g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = `rgba(14,20,52,${.62 * nuitK})`; g.fillRect(0, 0, c.width, c.height);
  if (vitres) {
    const face = RESTAURANT === 'trattoria' && typeof HAUT_RDC !== 'undefined' && rueFaceActive();
    const basSalle = face ? HAUT_RDC : 1526, salles = lumieresSalles();
    // les boutiques de la rue des Lilas sont fermées : leurs devantures s'éteignent davantage
    if (face) { g.fillStyle = `rgba(10,14,36,${.35 * nuitK})`; g.fillRect(0, 0, c.width, Y(SEUIL_RUE)); }   // la pierre claire de la rue A s'éteint davantage
    if (quartierPret()) { g.fillStyle = `rgba(10,14,36,${.3 * nuitK})`; g.fillRect(X(1080 - DEVANTURES[RESTAURANT]), Y(0), (DEVANTURES.trattoria - 1080) * k, SEUIL_RUE * k); }
    g.globalCompositeOperation = 'destination-out';
    // les salles gardent leurs lampes, et leurs vitres (la porte vitrée comprise) laissent passer la même lumière
    // (rue de face : la salle n'est visible que quand la façade s'est repliée, sinon on ne voit que les étages)
    g.fillStyle = `rgba(0,0,0,${face ? .8 * bascule * bascule * (3 - 2 * bascule) : .8})`;
    for (const sa of salles) {
      // rue des Lilas, dehors : les étages du boui-boui cachent sa salle (js/dessin.js) ; seules ses vitres éclairent
      const etages = !face && RUE_FACE && sa.x0 === (quartierPret() ? -DEVANTURES[RESTAURANT] : 0) ? etagesLilas : 0;
      g.save(); g.globalAlpha = 1 - etages; g.fillRect(X(sa.x0), Y(0), sa.largeur * k, basSalle * k); g.restore();
    }
    g.fillStyle = 'rgba(0,0,0,.8)';
    if (face) { g.save(); g.setTransform(k, 0, 0, k, -cam.x * k, (HAUT_RDC - cam.y) * k); fenetres(g); g.fill(); g.restore(); }
    else for (const sa of salles) for (const [a, b, h0 = sa.haut, h1 = sa.bas] of sa.carreaux) g.fillRect(X(sa.x0 + a), Y(h0), (b - a) * k, (h1 - h0) * k);
  }
  g.globalCompositeOperation = 'destination-out';
  for (const l of lampadaires()) {   // les réverbères éclairent le trottoir, et ceux qui passent dessous
    const x = X(l.x), y = Y(l.y - LANTERNE), r = 230 * k, d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, 'rgba(0,0,0,.95)'); d.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = d; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  return c;
}
function figuresDeNuit(dessine) {   // dessine les figures du trottoir sur un calque à part, assombri sans les vitres
  if (nuitK < .01) { dessine(); return; }
  const fond = figuresDeNuit.c ||= document.createElement('canvas');
  if (fond.width !== cv.width || fond.height !== cv.height) { fond.width = cv.width; fond.height = cv.height; }
  const g = fond.getContext('2d');
  g.globalCompositeOperation = 'copy'; g.drawImage(cv, 0, 0);
  g.globalCompositeOperation = 'source-over'; g.drawImage(voileNuit(true), 0, 0);
  const t = cx.getTransform();
  cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); cx.setTransform(t);
  dessine();
  cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0);
  cx.globalCompositeOperation = 'source-atop'; cx.drawImage(voileNuit(false), 0, 0);
  cx.globalCompositeOperation = 'destination-over'; cx.drawImage(fond, 0, 0);
  cx.restore();
  voilePose = true;
}
function dessineNuit() {   // la nuit : la rue s'assombrit, la salle reste éclairée, les réverbères font une lueur
  const cible = soir?.etape === 'nuit' || soir?.etape === 'depart' ? 1 : soir ? .35 : 0;
  nuitK += (cible - nuitK) * .03;
  const deja = voilePose; voilePose = false;
  if (nuitK < .01 || dansPiece) return;
  const k = zoom * dpr, X = x => (x - cam.x) * k, Y = y => (y - cam.y) * k;
  const face = RESTAURANT === 'trattoria' && typeof HAUT_RDC !== 'undefined' && rueFaceActive();
  cx.save(); cx.setTransform(1, 0, 0, 1, 0, 0);
  if (!deja) cx.drawImage(voileNuit(true), 0, 0);
  cx.globalCompositeOperation = 'lighter';
  if (!face) for (const sa of lumieresSalles()) for (const [a, b] of sa.carreaux) {   // flaque de lumière devant chaque vitre
    const x0 = X(sa.x0 + a), x1 = X(sa.x0 + b), mx = (x0 + x1) / 2, my = Y(SEUIL_RUE + 30), rx = (x1 - x0) * .85, ry = 120 * k;
    cx.save(); cx.translate(mx, my); cx.scale(1, ry / rx);
    const d = cx.createRadialGradient(0, 0, 0, 0, 0, rx);
    d.addColorStop(0, `rgba(255,190,105,${.2 * nuitK})`); d.addColorStop(1, 'rgba(255,190,105,0)');
    cx.fillStyle = d; cx.beginPath(); cx.arc(0, 0, rx, 0, Math.PI * 2); cx.fill(); cx.restore();
  }
  const f = fermeture();
  if (f > 0) for (const [x, y, w, h] of fenetresAllumees()) {   // deux fenêtres où l'on veille, derrière les rideaux
    cx.fillStyle = `rgba(255,186,96,${.3 * f})`; cx.fillRect(X(x), Y(y), w * k, h * k);
  }
  lueursDecor(cx, X, Y, k, nuitK);
  cx.restore();
}
function lumieresSalles() {   // où sont les salles et leurs vitres, dans le repère du restaurant où se trouve Marco
  const jointure = typeof quartierPret === 'function' && quartierPret(), ici = jointure ? DEVANTURES[RESTAURANT] : 0;
  const ids = jointure ? Object.keys(DEVANTURES).filter(id => !(RUE_FACE && id === 'trattoria' && RESTAURANT !== 'trattoria')) : [RESTAURANT];
  return ids.map(id => {
    const cle = id === 'trattoria' ? 'olive' : (id === RESTAURANT ? a_('cloison') : true) ? 'b' : 'a';
    const f = carreauxFacade(cle);
    // la porte vitrée du boui-boui (ou l'embrasure ouverte de la trattoria) s'éclaire comme les vitres
    // porte du boui-boui ouverte : toute l'embrasure s'éclaire, sauf le battant replié contre le chambranle (retour de Samuel, 11 déc.)
    const ouverte = cle !== 'olive' && id === RESTAURANT && porteOuverte > 0;
    const p = porteOuverte * porteOuverte * (3 - 2 * porteOuverte), battant = BATTANT.l * Math.cos(p * 1.42);
    const porte = cle === 'olive' ? [397, 569, 1651, SEUIL_RUE]
      : ouverte ? [Math.min(416, BATTANT.x + battant), BATTANT.x + BATTANT.l - 21, 1595, BATTANT.y + BATTANT.h] : [416, 506, 1595, 1724];
    return { x0: (jointure ? DEVANTURES[id] : 0) - ici, largeur: largeurSalle(id), ...f, carreaux: [...f.carreaux, porte] };
  });
}
function changeMoment(suivant) {
  if (!suivant) { annonce('22 h · Dernières pizzas : on ferme quand les derniers clients sont partis.'); return; }
  const pietro = suivant.id === 'apresmidi' ? livraisonPietro() : '';   // chapitre 1 : Pietro refait la réserve (js/paliers.js)
  annonce(ANNONCES[suivant.id] + (pietro ? ' ' + pietro : ''));
  if (suivant.ouvert) { son('clochette', .4); prochaineArrivee = Math.min(prochaineArrivee, 1.5); }
  sauve();
}
function ouvreTot() {   // le bouton « Ouvrir le restaurant » : le temps libre s'arrête là
  const m = momentDuJour();
  if (!m || m.ouvert) return;
  heureService = m.fin;
  changeMoment(momentDuJour());
}
// ouvreBilan, le choix de qui payer et le cahier de comptes : js/maisons.js
function nouveauJour() {
  S.jour = (S.jour || 1) + 1;
  heureService = DEBUT_JOURNEE;
  S.journee = null; journee(); S.vusDuJour = [];
  bilanEnCours = false; soir = null;
  const mutations = appliqueMutations();   // ceux qui changent de maison (js/personnel.js)
  equipe = []; preparePersonnel();   // l'équipe arrive pour la journée
  matinMoral();   // le moral revient vers le neutre, les phrases du patron repartent à zéro (js/fiche.js)
  matinSaison();   // une nouvelle partie de l'histoire : carte « Septembre 1964 », le calendrier saute (js/saisons.js)
  arriveesDuMatin.filter(m => m.vers === RESTAURANT).forEach((m, i) => ditEnArrivant(m.nom, phraseArrivee(m.nom, m.vers), 1 + i * 3));   // ceux qui changent de maison
  if (!S.quartierDebloque && RESTAURANT === 'pizzeria') {   // le deuxième matin, le quartier vient à Marco
    S.quartierDebloque = true; demandeQuartier(); carte('quartier');
  }
  const fornace = matinFornace(), filMatin = matinFil();   // le fil de Naples : le pardessus, les lettres du dimanche (js/fil.js)   // le bail, les travaux de La Fornace (js/fornace.js)
  const suiteMatin = matinSuite();   // Giulia, le triporteur, l'épicerie, les Boulevards, les fins (js/suite.js)
  arriveeCandidats();   // les dix nouveaux, le matin où Marco a la trattoria (js/candidats.js)
  sauve();
  systemeDuMatin();   // un système nouveau, si le chapitre est atteint (js/paliers.js)
  const courses = [livraisonPietro(), coursesDuMatin()].filter(Boolean).join(' ') || null, rue = typeof matinRue === 'function' ? matinRue() : '';   // la rue des Acacias (js/commercants.js)
  annonce(`Jour ${S.jour} · ${meteoAnnonce()}. ` + (courses || ANNONCES.matin) + (mutations ? ' ' + mutations : '') + (rue ? ' ' + rue : '') + (fornace ? ' ' + fornace : '') + (filMatin ? ' ' + filMatin : '') + (suiteMatin ? ' ' + suiteMatin : ''));
  if (S.jour >= 3 && !S.vus.rappelCode) { S.vus.rappelCode = 1; setTimeout(() => annonce('Pense à garder le code de ta partie (accueil › Code) : il la sauve si le téléphone efface le site.'), 6000); }   // Safari efface après 7 jours sans visite
}
function majBoutonOuvrir() {
  const m = momentDuJour(), nuit = soir?.etape === 'nuit';
  const visible = !!(S.vus.encaisse && (nuit || (m && !m.ouvert && !(RESTAURANT === 'pizzeria' && S.bouibouiVendu))) && !enPause && !pose);
  if (btnOuvrir.hidden === visible) btnOuvrir.hidden = !visible;
  const txt = nuit ? `Aller au lit · jour ${(S.jour || 1) + 1}` : 'Ouvrir le restaurant';
  if (btnOuvrir.textContent !== txt) btnOuvrir.textContent = txt;
}
btnOuvrir.onclick = () => { initSon(); if (soir?.etape === 'nuit') nouveauJour(); else ouvreTot(); };
