'use strict';
// Acteurs : Marco, employés, clients, tables
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

/* ---------------- acteurs ---------------- */
const ROLES = {
  marco: { petrit: 1, enfourne: 1, sort: 1, sert: 1, encaisse: 1, v: R.vHeros, petrir: 1, encaisser: R.encaisser },
  lino: { enfourne: 1, sort: 1, prendPate: 1, v: 300, distrait: .55 },
  enzo: { enfourne: 1, sort: 1, prendPate: 1, v: 330, distrait: .2 },
  rosa: { enfourne: 1, sort: 1, prendPate: 1, v: 260 },
  giulia: { sert: 1, sort: 1, encaisse: 1, v: 390, encaisser: 1.4, distrait: .15 },
  toni: { petrit: 1, v: 260, petrir: 1.4 },
  albert: { encaisse: 1, v: 230, encaisser: .9 },
  lucia: { sert: 1, sort: 1, encaisse: 1, v: 300, encaisser: 1.2, charme: 1 },
  paulette: { sert: 1, sort: 1, encaisse: 1, v: 350, encaisser: .9, distrait: .1, gouaille: 1 },
  momo: { petrit: 1, v: 300, petrir: 1.05, distrait: .18 },
  josette: { encaisse: 1, v: 200, encaisser: 1.15, arrondit: 1 },
};
const METIER = { giulia: 'serveuse', lucia: 'serveuse', paulette: 'serveuse', toni: 'commis', momo: 'commis', albert: 'caissier', josette: 'caissier' };
const metier = a => METIER[a.nom];
const aUneServeuse = () => equipe.some(e => metier(e) === 'serveuse');
const POSTE_EMB = { giulia: 'serveuse', toni: 'commis', albert: 'caissier', serveuse2: 'serveuse', serveuse3: 'serveuse', commis2: 'commis' };   // l'article du carnet → le métier
const CANDIDATS = { serveuse: ['giulia', 'lucia', 'paulette'], commis: ['toni', 'momo'], caissier: ['albert', 'josette'] };
const role = a => a.role || ROLES[a.nom];
const recrue = id => S.equipe?.[id] || (['giulia', 'toni', 'albert'].includes(id) ? S.equipe?.[POSTE_EMB[id]] || id : null);
const candidatsDisponibles = id => CANDIDATS[POSTE_EMB[id]].filter(n => !equipe.some(a => a.nom === n) && enCourse?.nom !== n && !engagesAilleurs().includes(n) && candidatOuvert(n));   // personne dans les deux maisons (js/personnel.js)   // enCourse : parti chez l'épicier (js/reserve.js)
function engage(id, nom) {
  const a = embauche(nom);
  if (id === 'commis2') a.preparation = 'annexe';
}
const acteur = (nom, x, y) => ({ nom, x, y, dir: 0, pas: 0, tient: null, bouge: false, chemin: null, travail: null, tTravail: 0, poste: null, pause: 0, t: 0 });
const heros = ESSAI_QUARTIER && P.has('promenade') ? acteur('marco', 982, 1898) : ESSAI_QUARTIER && P.has('olive') && RESTAURANT === 'trattoria' ? acteur('marco', 990, 1170) : P.has('entree') ? acteur('marco', 470, 1445) : acteur('marco', 300, 760);
let equipe = [], clients = [], effets = [], TABLES = [];
let prochaineArrivee = 2, pauseGroupe = 0, pauseMagicien = 24;
let heureService = Number.isFinite(S.heureService) ? S.heureService : 11 * 60 + 35;
const enServiceRepas = () => restaurantOuvert();
const rythmeRepas = () => !S.vus.encaisse || S.sansRythme ? 1 : 1.18;   // on ne reçoit plus qu'aux heures des services (js/journee.js)
const VOIE_CLIENTS = 2148;
const COTE_RUE = 160; // hors cadre, sprite compris
function bordDeRue(gauche, marge = 0) {
  if (rueFaceActive()) return horsVueRueA(gauche) + (gauche ? -marge : marge);
  if (!quartierPret()) return gauche ? -60 - marge : largeurSalle() + 60 + marge;
  const offset = DEVANTURES[RESTAURANT];
  return (gauche ? -COTE_RUE - marge : LARGEUR_QUARTIER + COTE_RUE + marge) - offset;
}
const versBordProche = () => RESTAURANT === 'pizzeria';
// Rue A (de face) : les clients longent le trottoir depuis un bout de la rue, juste hors de l'écran, et repartent de même.
const VOIE_FACE = SEUIL_RUE + 80, VOIE_FACE_SORTIE = SEUIL_RUE + 135;   // deux files sur le trottoir, entre la façade et les réverbères
const VITRINES_FORNACE = [120, 980];                                    // devant la fenêtre à rideaux et devant la vitrine du four
function horsVueRueA(gauche) {   // à 700 au moins de la porte, et jamais dans le champ : on n'apparaît pas sous les yeux du joueur
  const lw = vw / zoom, base = gauche ? PORTE.x - 700 : LARGEUR_TRATTORIA + 150;
  const x = base > cam.x - 80 && base < cam.x + lw + 80 ? (gauche ? cam.x - 120 : cam.x + lw + 120) : base;
  return borne(x, RUE_X[0] - 120, RUE_X[1] + 120);
}
const bordTrottoirFace = (gauche, y) => ({ x: gauche ? 20 : LARGEUR_TRATTORIA - 20, y });   // là où commence le trottoir de La Fornace (cheminement)
function pointLecture(gauche) {   // une ardoise posée sur le trottoir, sinon la vitrine du côté d'où l'on vient
  const ardoises = S.meubles.filter(m => m.type === 'ardoise' && m.y > SEUIL_RUE);
  const p = ardoises.length ? (a => ({ x: a.x, y: a.y + 30 }))(ardoises[Math.floor(Math.random() * ardoises.length)])
    : { x: VITRINES_FORNACE[gauche ? 0 : 1], y: SEUIL_RUE + 34 };
  return libre(p.x, p.y, 6) ? { ...p, dir: 4, pause: 1 + Math.random() * .9 } : null;
}
// Du bout du trottoir jusqu'à `cible` (la marche de la porte) ; un flâneur s'arrête d'abord lire l'ardoise ou regarder la vitrine.
function arriveeRueA(depart, cible, flane) {
  const gauche = depart.x < PORTE.x, bord = bordTrottoirFace(gauche, depart.y), arret = flane && pointLecture(gauche);
  const etapes = arret ? [trajet(bord, arret, true), [arret], trajet(arret, cible, true)] : [trajet(bord, cible, true)];
  return etapes.some(e => !e) ? null : [bord, ...etapes.flat()];
}
function departRueA(dep, gauche = Math.random() < .5) {
  const bord = bordTrottoirFace(gauche, VOIE_FACE_SORTIE);
  return [dep, ...trajet(dep, bord), { x: horsVueRueA(gauche), y: VOIE_FACE_SORTIE }];
}
const SALUTATIONS_PREMIERS_CLIENTS = 3;
const SALUTATIONS = ['Bonjour, patron !', 'Bien le bonjour, Marco !', 'Buongiorno, Marco !', 'Bonjour, monsieur !',
  'Bonjour, je peux m’asseoir ici ?', 'Salut, Marco !', 'Bonjour chez vous !', 'Un petit bonjour, patron !'];
const MOTS_MARCO = ['Bonjour, bienvenue chez moi !', 'Installez-vous, je suis à vous.', 'Bonjour, prenez vos aises !',
  'Bienvenue ! Je m’occupe de vous.', 'Buongiorno ! Faites comme chez vous.'];
const MOTS_SALLE = ['Ça sent bon en entrant !', 'On est bien ici.', 'J’aime bien ce petit coin.',
  'Ça réchauffe, le feu du four.', 'On est mieux ici que dehors !', 'Quel plaisir de s’asseoir.'];
const QUESTIONS_SERVICE = ['Tout va bien à cette table ?', 'Est-ce qu’il vous manque quelque chose ?',
  'Je m’occupe de vous. Ça va jusque-là ?', 'Vous êtes bien installés ?'];
const REPONSES_SERVICE = ['Oui, merci de passer !', 'Ça va très bien, merci.', 'Je suis bien installé ici.', 'Merci, je peux patienter.'];
const QUESTIONS_PIZZA = ['Alors, elle vous plaît ?', 'Tout se passe bien ?', 'C’est bon ? La pâte vous plaît ?',
  'La cuisson vous convient ?', 'Alors, qu’en dites-vous ?'];
const REPONSES_PIZZA = ['Oui, c’est très bon !', 'La pâte est bien croustillante.', 'J’aime beaucoup la sauce.',
  'Elle est parfaite comme ça.', 'J’en reprendrai volontiers.', 'Ça valait la peine d’attendre !'];
const MOTS_CUISSON = ['Voilà votre pizza. Bon appétit !', 'Et voilà, tout juste sortie du four !', 'Bon appétit, régalez-vous !'];
const derniereReplique = new Map();
let conversation = null, clientSalue = null, tempsConversation = 0, prochaineSalutation = 0;
const embauche = (nom, x = 464, y = 1465) => { const a = acteur(nom, x, y); degage(a); equipe.push(a); return a; };
function majTables() {
  const anciennes = TABLES;
  TABLES = S.meubles.filter(m => m.type === 'table').map(m => {
    const t = anciennes.find(t => t.m === m);
    if (t && t.x === m.x && t.y === m.y && t.modele === m.modele) return t;
    const table = { m, x: m.x, y: m.y, modele: m.modele };
    const modele = modeleTable(m);
    table.places = modele.places.map(siege => ({
      table, siege, x: m.x + siege.dx, y: m.y + siege.dy, client: null,
    }));
    return table;
  });
}
function rebatir() {
  regleComptoir();
  if (RESTAURANT === 'trattoria' || a_('cuisine2')) {
    for (const k of stationsActives()) regleStation(k, S.cuisinePlan?.[k] || (RESTAURANT === 'trattoria' ? PLAN_TRATTORIA[k] : ATELIER[k]));
  }
  for (const meuble of S.meubles) {
    if (!enService(meuble)) meuble.modele = modeleMinimum(meuble);
  }
  OBST = obstacles(); grille(); majTables();
  degage(heros);
  for (const a of equipe) { degage(a); a.cibleK = null; a.butService = null; a.retraitPate = null; }
  for (const c of clients) {
    if (c.etat === 'entre' && c.place) {
      if (!dansLieux(c.x, c.y)) c.chemin = entreeClient(c) || c.chemin;
      else {
        const chemin = cheminTable(c, c.place.table);
        if (chemin) c.chemin = [...chemin, { x: c.place.x, y: c.place.y }];
      }
    } else if (c.etat === 'vers_caisse') c.chemin = trajet(c, slotFile(FILE.indexOf(c)));
  }
}

// recettes dans le circuit : pâtes sur le plan, en main, au four, sur la passe
function enCircuit(k) {
  let n = PLAN.stock.filter(r => r === k).length + (ANNEXE.stock || []).filter(r => r === k).length + foursActifs().reduce((n, poste) => n + FOURS[poste].dedans.filter(p => p.r === k).length, 0) + FOUR.passe.filter(p => p.r === k).length + (PLAN.recette === k ? 1 : 0) + (ANNEXE.recette === k ? 1 : 0);
  for (const a of [heros, ...equipe]) if (a.tient && a.tient.r === k) n++;
  return n;
}
function manque() { const att = {}; for (const c of clients) if (c.etat === 'entre' || c.etat === 'attend') att[c.commande] = (att[c.commande] || 0) + 1; return Object.keys(att).some(k => att[k] > enCircuit(k)); }
function prochaineRecette() {   // la pâte qu'on prépare : la commande qui manque le plus
  const att = {}; for (const c of clients) if (c.etat === 'entre' || c.etat === 'attend') att[c.commande] = (att[c.commande] || 0) + 1;
  const manquePour = k => att[k] > enCircuit(k);
  const urgente = commandePour(null, manquePour);
  return urgente?.commande || Object.keys(att).find(manquePour);
}

function approchesTable(t) {
  const { x, y } = t, { lx, ly } = modeleTable(t.m || t);
  return [
    { x, y: y + 34 }, { x, y: y - ly - 24 },
    { x: x - lx - 23, y: y - ly / 2 }, { x: x + lx + 23, y: y - ly / 2 },
  ].filter(p => libre(p.x, p.y, 8));
}
function cheminTable(depart, t) {
  const points = approchesTable(t).sort((a, b) => dist(depart, a) - dist(depart, b));
  for (const p of points) {
    const chemin = trajet(depart, p, true);
    if (chemin) return chemin;
  }
  return null;
}
function entreeClient(c) {
  if (rueFaceActive()) {
    const chemin = cheminTable({ x: PORTE.x, y: SEUIL_RUE + 6 }, c.place.table);
    const dehors = chemin && arriveeRueA(c, { x: PORTE.x, y: SEUIL_RUE + 6 }, c.flane);
    return dehors && [...dehors, ...chemin, { x: c.place.x, y: c.place.y }];
  }
  const rueContinue = quartierPret();
  const trottoir = { x: PORTE.x, y: VOIE_CLIENTS };
  const entree = rueContinue
    ? { x: PORTE.x, y: SEUIL_RUE + 6 }
    : { x: c.x < 0 ? 30 : largeurSalle() - 30, y: 2210 };
  const chemin = cheminTable(entree, c.place.table);
  const approche = rueContinue ? trajet(trottoir, entree, true) : [];
  if (!chemin || !approche) return null;
  const dehors = rueContinue ? [trottoir, ...approche] : [entree];
  return [...dehors, ...chemin, { x: c.place.x, y: c.place.y }];
}
function commandeClient(nom, carte) {
  carte = carte.filter(faisable);   // la réserve décide de ce qui reste sur l'ardoise
  if (!carte.length) return null;
  const poids = carte.map(k => ((GOUTS[nom] || []).includes(k) ? 3 : RECETTES[k].secret ? 2 : 1) * (RECETTES[k].rep && reputation() < RECETTES[k].rep ? .3 : 1) * attraitPrix(k) * attraitMode(k));
  let r = Math.random() * poids.reduce((a, b) => a + b, 0);
  return carte.find((_, i) => (r -= poids[i]) <= 0) || carte[0];
}
function arrivee(nom, place, gauche, commande, rang = 0, seul = true) {
  const x = bordDeRue(gauche, rang * 60);
  if (!commande || !faisable(commande)) commande = commandeClient(nom, carteActive());
  if (!commande) return null;
  const y = rueFaceActive() ? VOIE_FACE : quartierPret() ? VOIE_CLIENTS : 2210;
  const c = { nom, x, y, dir: gauche ? 2 : 6, pas: 0, place, etat: 'entre', t: 0, attente: 0, commande, flane: seul && Math.random() < .35 };
  c.chemin = entreeClient(c);
  if (!c.chemin) return null;
  c.qualite = consomme(commande);   // les ingrédients partent à la commande
  return c;
}
// On ne se traverse plus : deux personnes debout trop proches s'écartent, celui qui marche cède la place.
// Si deux personnes se bloquent plus d'une seconde, celui qui marche finit par se faufiler (pas de blocage sans fin).
const ECART = 34;
function contourne(m, arrete, recouvre) {
  const but = m.chemin?.[0];
  if (!but) return false;
  let vx = but.x - m.x, vy = but.y - m.y; const l = Math.hypot(vx, vy);
  if (l < 1) return false;
  vx /= l; vy /= l;
  const rx = m.x - arrete.x, ry = m.y - arrete.y;
  if (rx * vx + ry * vy > 0) return false;   // il l'a déjà dépassée : rien à faire
  let tx = -vy, ty = vx;                      // de côté, du côté où il est déjà
  if (tx * rx + ty * ry < 0) { tx = -tx; ty = -ty; }
  for (const sens of [1, -1]) {
    const x = m.x + tx * sens * recouvre, y = m.y + ty * sens * recouvre / 1.6;
    if (libre(x, y)) { m.x = x; m.y = y; return true; }
  }
  return false;
}
function separePersonnages(dt) {
  const debout = [heros, ...equipe.filter(a => !a.rentre), ...clients.filter(c => c.etat !== 'attend' && c.etat !== 'mange' && !c.parti)];
  for (const a of debout) if (a.faufile > 0) a.faufile -= dt;
  for (let i = 0; i < debout.length; i++) for (let j = i + 1; j < debout.length; j++) {
    const a = debout[i], b = debout[j];
    if (a.faufile > 0 || b.faufile > 0) continue;
    let dx = a.x - b.x, dy = (a.y - b.y) * 1.6; const d = Math.hypot(dx, dy);   // empreintes au sol, plus larges que profondes
    if (d >= ECART) continue;
    if (d < .01) { dx = Math.random() - .5; dy = .1; }
    const n = Math.hypot(dx, dy), ux = dx / n, uy = dy / n / 1.6, recouvre = ECART - d;
    const ma = a.bouge ? 1 : 0, mb = b.bouge ? 1 : 0, tot = ma + mb || 2;
    // quelqu'un marche vers une personne arrêtée : il la contourne en glissant de côté, au lieu de rebondir contre elle
    // et de repartir dedans (retour de Samuel, 13 déc. : « les mouvements, c'est la cata »)
    const glisse = ma !== mb && contourne(ma ? a : b, ma ? b : a, recouvre);
    const pousse = (p, s, part) => { const x = p.x + ux * s * recouvre * part, y = p.y + uy * s * recouvre * part; if (libre(x, y)) { p.x = x; p.y = y; } };
    if (!glisse) { pousse(a, 1, (ma || (!mb ? 1 : 0)) / tot); pousse(b, -1, (mb || (!ma ? 1 : 0)) / tot); }
    for (const p of [a, b]) if (p.bouge) { p.gene = (p.gene || 0) + dt; if (p.gene > 1.2) { p.faufile = .8; p.gene = 0; } }
  }
  for (const a of debout) if (!a.bouge) a.gene = 0;
}
// Qui est déjà là : clients, équipe, et (rue ouverte) les gens de la rue
function personnagesPresents() {
  const s = new Set([...clients.map(c => c.nom), ...equipe.map(a => a.nom)]);
  if (typeof quartier !== 'undefined' && quartier?.noms && quartierPret()) for (const n of quartier.noms()) s.add(n);
  if (typeof passantsFace !== 'undefined' && rueFaceActive()) for (const p of [...passantsFace, ...badauds]) s.add(p.nom);
  if (typeof commercantsVisibles === 'function') for (const c of commercantsVisibles()) s.add(c.id);   // les commerçants de la rue A
  for (const n of [...s]) if (silhouetteDe(n)) s.add(silhouetteDe(n));   // un nouveau candidat sous la silhouette d'un habitant (js/candidats.js)
  return s;
}
const vuAujourdhui = n => (S.vusDuJour || []).includes(n);
function installeClient(c) {
  if (!vuAujourdhui(c.nom)) { (S.vusDuJour ||= []).push(c.nom); compteVisite(c.nom); }
  c.place.client = c;
  marqueClient(c);
  clients.push(c);
}
function arriveeGroupe(dispo, carte, gauche) {
  const t = TABLES.find(table => table !== tableDuJeudi() && table.places.length >= 4 && table.places.every(p => !p.client));
  if (!t) return false;
  const noms = dispo.filter(n => !COUPLE[n]);
  if (noms.length < t.places.length) return false;   // une tablée sans sosies
  const groupe = t.places.map((p, i) => {
    const ix = Math.floor(Math.random() * noms.length), nom = noms[ix];
    noms.splice(ix, 1);
    return arrivee(nom, p, gauche, commandeClient(nom, carte), i, false);
  });
  if (groupe.some(c => !c)) return false;
  groupe.forEach(installeClient);
  pauseGroupe = 65;
  effets.push({ type: 'texte', txt: groupe.length === 6 ? 'Une table pour six !' : 'Une table pour quatre !', x: PORTE.x, y: 1700, t: 0 });
  return true;
}
function nouveauClient() {
  const places = TABLES.flatMap(placesJeudi);
  const carte = carteActive(); if (!places.length || !carte.length) return;
  if (!carteServie().length) { signaleReserveVide(); return; }
  let dispo = PERSOS_CLIENTS.filter(n => IMG[n] && (!COUPLE[n] || TABLES.some(t => placesJeudi(t).length === t.places.length)));
  if (IMG['clients-paris']) dispo.push(...Object.keys(FREQ_PARISIENS).filter(n => PARISIENS[n]));
  const presents = personnagesPresents();   // jamais deux fois la même silhouette au même endroit
  dispo = dispo.filter(n => !presents.has(n) && !(COUPLE[n] && presents.has(COUPLE[n])));
  if (!dispo.length) return;
  const gauche = quartierPret() && !rueFaceActive() ? versBordProche() : Math.random() < .5;
  if (!EVT && pauseGroupe <= 0 && (P.has('groupe') || Math.random() < (S.vus.encaisse && enServiceRepas() ? .22 : .12)) && arriveeGroupe(dispo, carte, gauche)) return;
  const frequence = n => (FREQ[n] || FREQ_PARISIENS[n]) * (vuAujourdhui(n) ? .12 : 1);   // le moins possible deux fois le même jour
  let rr = Math.random() * dispo.reduce((a, n) => a + frequence(n), 0), nom = dispo[0];
  for (const n of dispo) { rr -= frequence(n); if (rr <= 0) { nom = n; break; } }
  if (EVT && EVT.id === 'touristes' && EVT.t < EVT.dur) nom = ['touriste', 'anglaise'].filter(n => dispo.includes(n))[Math.floor(Math.random() * 2)] || nom;
  if (EVT && EVT.id === 'critique' && !EVT.client && EVT.t > 8) nom = 'critique';
  if (!EVT && PARISIENS.magicien && pauseMagicien <= 0 && (P.has('magicien') || S.vus.encaisse && Math.random() < .085)) nom = 'magicien';
  const libres = TABLES.filter(t => placesJeudi(t).length === t.places.length);
  const pl = COUPLE[nom] ? libres[Math.floor(Math.random() * libres.length)].places[0] : places[Math.floor(Math.random() * places.length)];
  const c = arrivee(nom, pl, gauche, commandeClient(nom, carte), 0, !COUPLE[nom]);
  if (!c) return;
  installeClient(c);
  if (nom === 'magicien') pauseMagicien = 105;
  if (COUPLE[nom]) {
    const second = COUPLE[nom], partenaire = arrivee(second, pl.table.places[1], gauche,
      Math.random() < .5 ? c.commande : commandeClient(second, carte), 1, false);
    if (partenaire) installeClient(partenaire);
    effets.push({ type: 'texte', txt: 'Vive les mariés !', x: PORTE.x, y: 1700, t: 0 });
  }
}
function versCaisse(c) {
  const pl = c.place; c.etat = 'vers_caisse'; c.t = 0; FILE.push(c);
  const s = slotFile(FILE.length - 1), acces = cheminTable(s, pl.table);
  const dep = acces?.at(-1) || { x: pl.x, y: pl.y + 38 };
  c.chemin = [dep, ...trajet(dep, s)];
  pl.client = null; c.place = null;
}
function sortie(c) {
  if (rueFaceActive()) {
    const dep = c.place ? cheminTable({ x: PORTE.x, y: SEUIL_RUE + 20 }, c.place.table)?.at(-1) || { x: c.place.x, y: c.place.y + 38 } : { x: c.x, y: c.y };
    c.chemin = departRueA(dep);
  }
  else {
  const gauche = quartierPret() ? versBordProche() : Math.random() < .5;
  const cote = bordDeRue(gauche);
  const sortieRue = quartierPret()
    ? { x: PORTE.x, y: VOIE_CLIENTS }
    : { x: gauche ? 30 : largeurSalle() - 30, y: 2210 };
  const dep = c.place ? cheminTable(sortieRue, c.place.table)?.at(-1) || { x: c.place.x, y: c.place.y + 38 } : { x: c.x, y: c.y };
  c.chemin = [dep, ...trajet(dep, sortieRue), { x: cote, y: sortieRue.y }];
  }
  if (c.place) { c.place.client = null; c.place = null; }
  libereCommande(c);
  const i = FILE.indexOf(c); if (i >= 0) { FILE.splice(i, 1); FILE.forEach((d, k) => { if (d.etat === 'file' || d.etat === 'vers_caisse') { d.chemin = trajet(d, slotFile(k)); d.etat = 'vers_caisse'; } }); }
}
function marche(a, cible, v, dt) {
  const dx = cible.x - a.x, dy = cible.y - a.y, d = Math.hypot(dx, dy);
  if (!d) return true;
  const pas = Math.min(d, v * dt);
  if (pas > 0) {
    a.x += dx / d * pas; a.y += dy / d * pas; a.dir = dirDe(dx, dy);
    avancePas(a, pas); a.bouge = true;
  }
  if (pas < d) return false;
  a.x = cible.x; a.y = cible.y;
  return true;
}
function suit(a, v, dt, accepte = () => true) {
  a.bouge = false;
  let restant = dt;
  while (a.chemin?.length && accepte(a.chemin[0])) {
    const cible = a.chemin[0], duree = dist(a, cible) / v;
    if (!marche(a, cible, v, restant)) return false;
    restant = Math.max(0, restant - duree);
    if (cible.pause > 0) {   // une halte (lire l'ardoise, regarder une vitrine) : on se tourne et on attend
      if (cible.dir !== undefined) a.dir = cible.dir;
      const p = Math.min(cible.pause, restant); cible.pause -= p; restant -= p;
      if (cible.pause > 0) return false;
    }
    a.chemin.shift();
  }
  return !a.chemin?.length;
}

// Pas de redite (retour de Samuel, 13 déc.) : une réplique dite dans les dix dernières ne revient pas tant qu'il y en a d'autres.
const dejaDites = [];
function replique(choix) {
  let disponibles = choix.filter(texte => texte !== derniereReplique.get(choix));
  const neuves = disponibles.filter(texte => !dejaDites.includes(texte)); if (neuves.length) disponibles = neuves;
  if (!disponibles.length) disponibles = choix;
  const texte = disponibles[Math.floor(Math.random() * disponibles.length)];
  derniereReplique.set(choix, texte);
  dejaDites.push(texte); if (dejaDites.length > 10) dejaDites.shift();
  return texte;
}

function parleTable(client, marco, choix, reponses) {
  conversation = { client, marco, texte: replique(choix), reponses, reste: reponses ? 1.9 : 2.45 };
}

function majAccueil(dt) {
  if (conversation && (!conversation.client.place || dist(heros, conversation.client.place) > 250)) conversation = null;
  if (conversation && (conversation.reste -= dt) <= 0) {
    const { client, reponses } = conversation;
    if (reponses) parleTable(client, false, reponses);
    else conversation = null;
  }
  prochaineSalutation -= dt;
  let proche = null, distance = 154;
  for (const c of clients) {
    if ((c.etat !== 'attend' && c.etat !== 'mange') || !c.place) continue;
    const d = dist(heros, c.place);
    if (d < distance) { proche = c; distance = d; }
  }
  const disponible = proche && !heros.bouge && !heros.poste && !heros.tient;
  if (!disponible || proche !== clientSalue) {
    clientSalue = disponible ? proche : null;
    tempsConversation = 0;
  }
  if (disponible && !proche.accueilli && (tempsConversation += dt) >= 2.5) {
    proche.accueilli = true;
    if (proche.etat === 'mange' && proche.goute) {
      if (!conversation) parleTable(proche, false, REPONSES_SERVICE);
    } else {
      const mange = proche.etat === 'mange';
      if (mange) proche.goute = true;
      parleTable(proche, true, mange ? QUESTIONS_PIZZA : QUESTIONS_SERVICE, mange ? REPONSES_PIZZA : REPONSES_SERVICE);
    }
    prochaineSalutation = 8;
    return;
  }
  if (!proche || conversation) return;
  if (proche.etat === 'mange' && proche.t >= 1 && proche.t <= R.repas - 2 && !proche.goute && !heros.bouge) {
    proche.goute = true;
    parleTable(proche, true, QUESTIONS_PIZZA, REPONSES_PIZZA);
  } else if (proche.etat === 'attend' && prochaineSalutation <= 0) {
    const contexte = motClient(proche);
    if (contexte) parleTable(proche, false, contexte);
    else if (Math.random() < .18) parleTable(proche, false, MOTS_SALLE);
    else if (!proche.salue && ((S.clientsAccueillis || 0) <= 2 || Math.random() < .55)) parleTable(proche, true, MOTS_MARCO);
    else parleTable(proche, false, SALUTATIONS);
    proche.salue = true;
    prochaineSalutation = 8 + Math.random() * 7;
  }
}
