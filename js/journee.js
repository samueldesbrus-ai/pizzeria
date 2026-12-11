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
const metierPaye = a => metier(a) || (['enzo', 'rosa', 'lino'].includes(a.nom) ? 'pizzaiolo' : null);
const salairesDuSoir = () => [...equipe, ...(enCourse ? [enCourse] : [])].filter(a => !a.fin).reduce((t, a) => t + (SALAIRES[metierPaye(a)] || 0), 0) + (reserveTrattoria() ? gestionnaire()?.salaire || 0 : 0) + salairesAutre();
const moralEquipe = () => S.impayes ? Math.max(.7, 1 - .15 * S.impayes) : 1;   // salaires impayés : l'équipe traîne les pieds
// L'autre restaurant (décision de Samuel, 11 déc.) : le bilan du soir paie aussi le restaurant où Marco n'est pas.
// Son équipe n'est payée que si Marco y est passé pendant un service ce jour-là (sans lui, la salle ne tourne pas : elle est restée chez elle) ;
// son loyer tombe chaque samedi, à partir du jour où Marco y est entré une première fois. Tout se paie sur la caisse unique.
const NOMS_RESTAURANTS = { pizzeria: 'Mamma Mia Calzone', trattoria: 'La Trattoria des Lilas' };
function autreRestaurant() {
  if (!quartierDebloque(S)) return null;
  const id = RESTAURANT === 'trattoria' ? 'pizzeria' : 'trattoria';
  let connu = sallesEnMemoire.has(id);
  if (!connu) try { connu = localStorage.getItem(cleRestaurant(id)) !== null; } catch (e) {}
  if (!connu) return null;
  const s = salleEnMemoire(id).s;
  return { id, s, nom: s.enseigne?.nom || NOMS_RESTAURANTS[id] };
}
function sauveAutre(autre) {   // sauve() n'écrit que le restaurant où se trouve Marco
  if (sansSauvegarde) return;
  try { localStorage.setItem(cleRestaurant(autre.id), JSON.stringify(autre.s)); } catch (e) {}
}
function equipeDe(s) {   // les noms de l'équipe engagée dans un restaurant, d'après sa sauvegarde
  const noms = Object.keys(POSTE_EMB).filter(id => s.achats?.[id])
    .map(id => s.equipe?.[id] || (['giulia', 'toni', 'albert'].includes(id) ? s.equipe?.[POSTE_EMB[id]] || id : null));
  if (s.pizzaiolo) noms.push(s.pizzaiolo);
  if (s.achats?.lino) noms.push('lino');
  return [...new Set(noms)].filter(n => n && SALAIRES[metierPaye({ nom: n })]);
}
const ouvertAujourdhui = id => !!journee().ouverts?.[id];
function salairesAutre() {   // ce que coûtera ce soir l'équipe de l'autre restaurant (rien si Marco n'y est pas passé pendant un service)
  const autre = autreRestaurant();
  if (!autre || !ouvertAujourdhui(autre.id)) return 0;
  const g = autre.id === 'trattoria' && autre.s.gestionnaire ? GESTIONNAIRES[autre.s.gestionnaire.qui] : null;
  return equipeDe(autre.s).reduce((t, n) => t + SALAIRES[metierPaye({ nom: n })], 0) + (g?.salaire || 0);
}
function noteServi(n) { const j = journee(); j.servis++; j.recettes += n; }
function noteFache() { journee().faches++; }

function avanceJournee(dt) {
  if (!(dt > 0)) return;
  if (!Number.isFinite(heureService)) heureService = DEBUT_JOURNEE + 210;   // heure perdue : on reprend au service du midi
  if (heureService < DEBUT_JOURNEE) heureService = DEBUT_JOURNEE;   // ancienne sauvegarde prise en pleine nuit
  const m = momentDuJour();
  if (!m) { majSoir(dt); return; }
  journee().repDebut ??= reputation();
  if (m.ouvert) (journee().ouverts ||= {})[RESTAURANT] = 1;   // Marco est passé ici pendant un service : l'équipe a travaillé
  heureService = Math.min(m.fin, heureService + dt * (m.fin - m.debut) / m.duree);
  if (heureService >= m.fin) changeMoment(momentDuJour());
}
function majSoir(dt) {
  if (heureService < 1439) heureService = Math.min(1439, heureService + dt * (soir?.etape === 'nuit' ? 1.5 : .5));
  if (!soir) {
    if (S.bilanFait === journee().jour) { soir = { etape: 'nuit', t: 0 }; equipe = []; return; }   // partie rechargée après le bilan
    if (clients.length) return;   // on attend que les derniers clients soient partis
    const centre = heros.y < (RESTAURANT === 'trattoria' ? SEUIL_RUE - 40 : 1480) ? { x: heros.x, y: heros.y } : { x: PORTE.x, y: 1380 };
    const places = new Map(equipe.map((a, i) => {
      const n = equipe.length, ang = Math.PI * (.15 + .7 * (n > 1 ? i / (n - 1) : .5));
      return [a, { x: centre.x + Math.cos(ang) * 150, y: centre.y + 25 + Math.sin(ang) * 75 }];
    }));
    for (const a of equipe) { a.tient = null; a.travail = null; a.poste = null; a.chemin = null; a.pause = 0; }
    soir = { etape: 'rassemble', t: 0, centre, places };
    annonce('22 h · On baisse le rideau. L’équipe se rassemble autour du patron.');
    return;
  }
  soir.t += dt;
  if (soir.etape === 'rassemble' && !bilanEnCours && (soir.t > 6 || equipe.every(a => dist(a, soir.places.get(a) || a) < 24))) ouvreBilan();
  if (soir.etape === 'depart') {
    equipe = equipe.filter(a => !a.parti);
    if (!equipe.length || soir.t > 8) { equipe = []; soir = { etape: 'nuit', t: 0 }; annonce('L’équipe est rentrée. La rue s’endort. « Aller au lit » quand tu veux.'); }
  }
}
function rassembleEmploye(a, dt) {   // appelé par l'IA des employés : true si le soir décide à sa place
  if (!soir || soir.etape === 'nuit') return false;
  if (soir.etape === 'rassemble') {
    const p = soir.places.get(a);
    if (!p) return false;
    if (va(a, p, dt)) { a.bouge = false; a.dir = dirDe(soir.centre.x - a.x, soir.centre.y - a.y); }
    return true;
  }
  if (va(a, { x: PORTE.x, y: SEUIL_RUE + 30 }, dt)) a.parti = true;
  return true;
}
function payeEtFerme() {   // le bouton du bilan : les salaires sont versés, chacun rentre
  S.bilanFait = journee().jour; sauve();
  if (S.failliteAVenir) { S.failliteAVenir = false; faillite(); }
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
    for (const sa of salles) g.fillRect(X(sa.x0), Y(0), sa.largeur * k, basSalle * k);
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
    const porte = cle === 'olive' ? [397, 569, 1651, SEUIL_RUE] : [416, 506, 1595, 1724];
    return { x0: (jointure ? DEVANTURES[id] : 0) - ici, largeur: largeurSalle(id), ...f, carreaux: [...f.carreaux, porte] };
  });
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
  const gest = reserveTrattoria() ? gestionnaire() : null;   // le gestionnaire de la réserve est payé avec l'équipe
  const du = payes.reduce((t, a) => t + SALAIRES[metierPaye(a)], 0) + (gest?.salaire || 0);
  const verse = Math.min(du, Math.max(0, S.argent));
  S.argent -= verse;
  // 1 bis. l'équipe de l'autre restaurant, si Marco y est passé pendant un service
  const autre = autreRestaurant();
  const equipeAutre = autre && ouvertAujourdhui(autre.id) ? equipeDe(autre.s) : [];
  const gestAutre = autre?.id === 'trattoria' && ouvertAujourdhui('trattoria') && autre.s.gestionnaire ? GESTIONNAIRES[autre.s.gestionnaire.qui] : null;
  const duAutre = equipeAutre.reduce((t, n) => t + SALAIRES[metierPaye({ nom: n })], 0) + (gestAutre?.salaire || 0);
  const verseAutre = Math.min(duAutre, Math.max(0, S.argent));
  S.argent -= verseAutre;
  // 1 ter. les loyers, le samedi : celui d'ici, puis celui de l'autre restaurant
  const deLa = id => id === 'trattoria' ? 'de la trattoria' : 'du boui-boui';
  const loyer = loyerDuSoir(S.argent, S, RESTAURANT, autre ? deLa(RESTAURANT) : ''); S.argent -= loyer.paye;
  const loyerAutre = autre ? loyerDuSoir(S.argent, autre.s, autre.id, deLa(autre.id)) : { lignes: [], paye: 0, faillite: false };
  S.argent -= loyerAutre.paye;
  // 2. l'ardoise de l'épicier
  const credit = reserve() && S.credit;
  let rembourse = 0;
  if (credit.du > 0 && S.argent > 0) {
    rembourse = Math.min(credit.du, S.argent); S.argent -= rembourse; credit.du = arrondiF(credit.du - rembourse);
    if (credit.du <= 0) { credit.du = 0; credit.fois = 0; }
  }
  const depenses = Math.max(0, j.argentDebut + j.recettes - S.argent), solde = S.argent - j.argentDebut;
  const autres = Math.max(0, depenses - j.courses - verse - verseAutre - rembourse - loyer.paye - loyerAutre.paye);
  const rep = reputation(), ecart = j.repDebut == null ? 0 : rep - j.repDebut;
  const f = v => v.toFixed(2).replace('.', ',');
  const pl = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  lignes.push(pl(j.servis, 'client') + ' servi' + (j.servis > 1 ? 's' : '') + (j.faches ? `, ${pl(j.faches, 'client')} reparti${j.faches > 1 ? 's' : ''} fâché${j.faches > 1 ? 's' : ''}` : '') + '.');
  lignes.push(`Recettes : ${francs(j.recettes)}`);
  if (j.courses) lignes.push(`Courses : − ${francs(j.courses)}`);
  const ici = autre ? ` ${RESTAURANT === 'trattoria' ? 'à la trattoria' : 'au boui-boui'}` : '';
  if (du) lignes.push(`Salaires${ici} : − ${francs(verse)}${verse < du ? ' sur ' + francs(du) : ''} (${[...payes.map(a => NOM_AFF[a.nom] || a.nom), ...(gest ? [gest.nom] : [])].join(', ')})`);
  if (duAutre) lignes.push(`Salaires ${autre.id === 'trattoria' ? 'à la trattoria' : 'au boui-boui'} : − ${francs(verseAutre)}${verseAutre < duAutre ? ' sur ' + francs(duAutre) : ''} (${[...equipeAutre.map(n => NOM_AFF[n] || n), ...(gestAutre ? [gestAutre.nom] : [])].join(', ')})`);
  else if (autre && equipeDe(autre.s).length) lignes.push(`${autre.nom} est resté${autre.id === 'trattoria' ? 'e' : ''} fermé${autre.id === 'trattoria' ? 'e' : ''} aujourd’hui : son équipe n’a rien à toucher.`);
  if (autres >= .05) lignes.push(`Achats pour la salle : − ${francs(autres)}`);
  lignes.push(...loyer.lignes, ...loyerAutre.lignes);
  if (rembourse) lignes.push(`Ardoise de l’épicier : − ${francs(rembourse)}` + (credit.du ? `, il reste ${francs(credit.du)}` : ', soldée'));
  lignes.push(`${solde >= 0 ? 'Gagné' : 'Perdu'} aujourd’hui : ${francs(Math.abs(arrondiF(solde)))} · ★ ${f(rep)}` + (Math.abs(ecart) >= .01 ? ` (${ecart > 0 ? '+' : '−'}${f(Math.abs(ecart))})` : ''));
  if (verse < du || verseAutre < duAutre) lignes.push(`Pas de quoi payer tout le monde : il manque ${francs(du - verse + duAutre - verseAutre)}. L’équipe fait grise mine et travaillera moins vite.`);
  const giulia = [];
  if (verse < du) { S.impayes = (S.impayes || 0) + 1; if (payes.some(a => a.nom === 'giulia')) { S.giuliaImpayee = (S.giuliaImpayee || 0) + 1; giulia.push(1); } }
  else if (S.impayes) { S.impayes--; if (!S.impayes) lignes.push('Tout le monde est payé : l’équipe retrouve le sourire.'); }
  if (duAutre) {   // l'autre équipe garde ses propres impayés : seule celle qui n'a pas été payée ralentit
    if (verseAutre < duAutre) { autre.s.impayes = (autre.s.impayes || 0) + 1; if (equipeAutre.includes('giulia')) { autre.s.giuliaImpayee = (autre.s.giuliaImpayee || 0) + 1; giulia.push(1); } }
    else if (autre.s.impayes) autre.s.impayes--;
  }
  if (giulia.length) lignes.push('Giulia ne dit rien. Mais elle s’en souviendra.');
  if (autre) sauveAutre(autre);
  const mot = motDuSoir(solde); if (mot) lignes.push(mot);   // un mot de l'équipe rassemblée autour du chef
  S.servisTotal = (S.servisTotal || 0) + j.servis;
  const pensee = chapitreDuSoir(solde, verse >= du && verseAutre >= duAutre); if (pensee) lignes.push(pensee);   // l'ascension de Marco : une pensée, pas une liste
  // faillite : loyer impayé deux samedis, ou plus de quoi payer personne trois soirs de suite, caisse vide et plus de crédit
  S.failliteAVenir = loyer.faillite || loyerAutre.faillite || (Math.max(S.impayes || 0, autre?.s.impayes || 0) >= 3 && S.argent < 1 && !creditPossible());
  S.hier = { ...j.conso };
  CARTES.bilan = { sur: `Jour ${j.jour} · 22 h, on baisse le rideau`, titre: 'Le cahier de comptes', texte: lignes.join('\n') };
  carte('bilan', [{ txt: verse < du || verseAutre < duAutre ? 'Fermer, sans tout payer' : 'Payer l’équipe et fermer', act: payeEtFerme }], true);
  sauve();
}
function nouveauJour() {
  S.jour = (S.jour || 1) + 1;
  heureService = DEBUT_JOURNEE;
  S.journee = null; journee(); S.vusDuJour = [];
  bilanEnCours = false; soir = null;
  equipe = []; preparePersonnel();   // l'équipe arrive pour la journée
  if (!S.quartierDebloque && RESTAURANT === 'pizzeria') {   // le deuxième matin, le quartier vient à Marco
    S.quartierDebloque = true; demandeQuartier(); carte('quartier');
  }
  sauve();
  const courses = coursesDuGestionnaire();
  annonce(`Jour ${S.jour} · ${meteoAnnonce()}. ` + (courses || ANNONCES.matin));
}
function majBoutonOuvrir() {
  const m = momentDuJour(), nuit = soir?.etape === 'nuit';
  const visible = !!(S.vus.encaisse && (nuit || (m && !m.ouvert)) && !enPause && !pose);
  if (btnOuvrir.hidden === visible) btnOuvrir.hidden = !visible;
  const txt = nuit ? `Aller au lit · jour ${(S.jour || 1) + 1}` : 'Ouvrir le restaurant';
  if (btnOuvrir.textContent !== txt) btnOuvrir.textContent = txt;
}
btnOuvrir.onclick = () => { initSon(); if (soir?.etape === 'nuit') nouveauJour(); else ouvreTot(); };
