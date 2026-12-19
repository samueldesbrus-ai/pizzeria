'use strict';
// Deux salles sur le même plan de rue
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

/* ---------------- deux salles sur le même plan de rue ---------------- */
const sallesEnMemoire = new Map();
const basesPostes = Object.fromEntries(Object.keys(ATELIER).map(k => [k, {
  poste: POSTES[k], zone: ZONES[k].r, x: ATELIER[k].x, y: ATELIER[k].y,
}]));
const quartierPret = () => quartierDebloque(S) && !!IMG['rue-lilas'] && !rueFaceActive();
const positionRue = () => ({ x: DEVANTURES[RESTAURANT] + heros.x, y: heros.y });
const idSousPosition = x => Object.keys(DEVANTURES).find(id => x >= DEVANTURES[id] && x <= DEVANTURES[id] + largeurSalle(id));
const demandeQuartier = () => { if (RUE_FACE) chargeRueA(); return chargementRue ||= Promise.all(
  ['quai-nino', 'quai-pardessus-assis', 'ep-rayon-vide', 'ep-rayon-plein', 'ep-balance', 'ep-huile', 'ep-pates', 'ep-bocaux', 'ep-sac', 'rue-lilas', 'sol-lilas', 'trattoria-olive', 'table-lilas', 'chaise-lilas', 'comptoir-lilas', 'caisse-lilas', 'four-lilas', 'four-lilas-chaud', 'plan-lilas', 'petite-table-lilas', 'chaise-lilas-dos', 'balcons-lilas', 'epicerie-giuseppe', 'giuseppe', 'nino', 'pardessus', 'lefevre', 'rose', 'pujol', 'reserve-trattoria', 'firmin', 'paolo', 'odette', 'professeur', 'etudiant', 'secretaire', 'chien', 'pigeon', 'livreur', 'touriste', 'dame', 'ouvrier', 'mamie', 'agent', 'facteur', 'jeunefemme', 'monsieur', 'fond-n1b'].map(charge)
); };

function salleEnMemoire(id) {
  if (!sallesEnMemoire.has(id)) {
    const s = initialiseSauvegarde(id);
    const stations = Object.fromEntries(Object.entries(basesPostes).map(([k, b]) => [k, {
      x: b.x, y: b.y, ...(FOURS[k] ? { dedans: [] } : { prog: 0, recette: null }), ...(k === 'four' ? { passe: [] } : k === 'plan' || k === 'annexe' ? { stock: [] } : {}),
    }]));
    sallesEnMemoire.set(id, { s, stations, postes: {}, zones: {}, equipe: [], clients: [], effets: [], tables: [], file: [],
      caisse: null, delais: [2, 0, 24, 0, 100, 0, 0, 0], heure: s.heureService ?? 695, evts: [null, '', null, { v: 0, t: 0 }, null, null],
      mod: { arrivee: 1, patience: 1, pourboire: 0, ardoise: 1 }, discussions: [null, null], initialise: false });
  }
  return sallesEnMemoire.get(id);
}

function captureSalle() {
  const keys = Object.keys(ATELIER);
  return { s: S, stations: Object.fromEntries(keys.map(k => [k, { ...ATELIER[k] }])),
    postes: Object.fromEntries(keys.map(k => [k, POSTES[k]])), zones: Object.fromEntries(keys.map(k => [k, ZONES[k].r])),
    equipe, clients, effets, tables: TABLES, file: FILE.slice(), caisse: CAISSE.par,
    heure: heureService, initialise: true, mod: { ...MOD },
    delais: [prochaineArrivee, pauseGroupe, pauseMagicien, prochaineSalutation, prochainEvt, maintienPorte, porteOuverte, tempsConversation],
    evts: [EVT, dernierEvt, forceEvt, repTemp, chat, musicien], discussions: [conversation, clientSalue] };
}

function restaureSalle(id, salle) {
  RESTAURANT = id; S = salle.s; regleComptoir();
  equipe = salle.equipe; clients = salle.clients; effets = salle.effets; TABLES = salle.tables;
  FILE.splice(0, FILE.length, ...salle.file); CAISSE.par = salle.caisse;
  for (const [k, station] of Object.entries(salle.stations)) {
    Object.assign(ATELIER[k], station);
    POSTES[k] = salle.postes[k] || basesPostes[k].poste;
    ZONES[k].r = salle.zones[k] || basesPostes[k].zone;
    if (!salle.initialise && (id === 'trattoria' || a_('cuisine2')) && zoneActive(k)) regleStation(k, S.cuisinePlan?.[k] || (id === 'trattoria' ? PLAN_TRATTORIA[k] : station));
  }
  // l'horloge et les comptes du jour sont communs aux deux restaurants : on ne reprend pas l'heure de la salle
  [prochaineArrivee, pauseGroupe, pauseMagicien, prochaineSalutation, prochainEvt, maintienPorte, porteOuverte, tempsConversation] = salle.delais;
  [EVT, dernierEvt, forceEvt, repTemp, chat, musicien] = salle.evts;
  [conversation, clientSalue] = salle.discussions;
  Object.assign(MOD, salle.mod);
}

function preparePersonnel() {
  if (trattoriaFermee()) return;   // personne avant l'inauguration (js/fornace.js)
  for (const id of Object.keys(POSTE_EMB)) if (a_(id) && recrue(id)) engage(id, recrue(id));
  if (S.pizzaiolo) embauche(S.pizzaiolo, POSTES.four[1].x, POSTES.four[1].y);
  if (a_('lino')) embauche(S.equipe?.lino || 'lino', POSTES.fourAnnexe[0].x, POSTES.fourAnnexe[0].y);
}

function entreRestaurant(id, x) {
  sauve();
  if (CAISSE.par === heros) CAISSE.par = null;
  sallesEnMemoire.set(RESTAURANT, captureSalle());
  pluieSon(false); musique(false);
  const salle = salleEnMemoire(id), jour = S.jour, compte = S.journee, ancien = S;
  restaureSalle(id, salle);
  // une seule caisse pour Marco : l'argent passe d'un restaurant à l'autre (la première fois, les deux caisses d'avant se rejoignent)
  const argent = ancien.caisseUnique || S.caisseUnique ? ancien.argent : arrondiF(ancien.argent + S.argent);
  ancien.caisseUnique = S.caisseUnique = 1;
  unitCommuns(ancien, S);   // une seule ardoise, un seul parcours (js/maisons.js)
  Object.assign(S, { jour, journee: compte, argent });
  Object.assign(heros, { x: x - DEVANTURES[id], poste: null, travail: null, tTravail: 0 });
  rebatir();
  repareDoublons();   // personne dans les deux maisons (js/personnel.js)
  if (!salle.initialise || salle.equipeAFaire) { equipe = salle.equipe = []; delete salle.equipeAFaire; preparePersonnel(); }
  maintienPorte = .35;
  porteOuverte = 1;
  cibleFleche = null;
  document.getElementById('bandeau').textContent = '';
  if (EVT?.id === 'pluie') pluieSon(true);
  if (musicien?.etat === 'joue') musique(true, false);
  sauve(); son('clochette', .25);
}

function traverseTrottoir(x, y) {
  if (x < 18 || x > LARGEUR_QUARTIER - 18 || y < SEUIL_RUE || y > H - 20) return false;
  if (contreLampadaire(x - DEVANTURES[RESTAURANT], y)) return false;   // on contourne les réverbères
  const id = idSousPosition(x);
  if (!id) return true;
  const local = x - DEVANTURES[id];
  const meubles = id === RESTAURANT ? S.meubles : salleEnMemoire(id).s.meubles;
  return !meubles.some(m => {
    const r = empreinte(m);
    return local >= r.x0 && local <= r.x1 && y >= r.y0 && y <= r.y1;
  });
}

function bougeMarco(dx, dy) {
  if (dansPiece) return bougeDansPiece(dx, dy);
  // derrière le rideau de la trattoria : la réserve
  if (RESTAURANT === 'trattoria' && dy < 0 && Math.abs(heros.x - RIDEAU_PATE.x) < 48 && heros.y + dy < RIDEAU_PATE.y + 34 && entrePiece('reserve', { x: RIDEAU_PATE.x, y: RIDEAU_PATE.y + 60 })) return;
  if (rueFaceActive()) return bougeRueFace(dx, dy);
  if (!quartierPret() || heros.y < SEUIL_RUE) { bouge(heros, dx, dy); return; }
  let x = positionRue().x;
  if (RUE_FACE && ((dx > 0 && x + dx > FIN_LILAS) || (dy < -Math.abs(dx) && x > FIN_LILAS - 130))) { auCoin('trattoria'); return; }   // la rue de côté, au coin de la brasserie : la rue des Acacias
  if (RUE_FACE && x + dx > FIN_LILAS) dx = Math.min(0, dx);
  if (traverseTrottoir(x + dx, heros.y)) { x += dx; heros.x += dx; }
  else if (dx && Math.abs(dy) < Math.abs(dx) && contreLampadaire(x + dx - DEVANTURES[RESTAURANT], heros.y))
    dy = (heros.y > Y_LAMPES - 3 ? 1 : -1) * Math.max(4, Math.abs(dx));   // contre un réverbère : on glisse autour sans s'arrêter
  const y = heros.y + dy;
  if (traverseTrottoir(x, y)) { heros.y = y; return; }
  if (y >= SEUIL_RUE) return;
  const id = idSousPosition(x);
  const local = id ? x - DEVANTURES[id] : -1;
  if (local < PORTE_Z.x0 || local > PORTE_Z.x1) return;
  if (id === 'pizzeria' && S.bouibouiVendu) { porteVendue(); return; }   // le boui-boui est vendu (js/personnel.js)
  if (id !== RESTAURANT) entreRestaurant(id, x);
  if (libre(heros.x, y)) heros.y = y;
}

function dessineSalleVoisine(id, temps, lh) {
  const ici = RESTAURANT, avant = captureSalle(), salle = salleEnMemoire(id);
  restaureSalle(id, salle);
  try {
    if (!salle.initialise && !TABLES.length) { majTables(); salle.tables = TABLES; }
    const x = DEVANTURES[ici] + heros.x - DEVANTURES[id];
    if (Math.abs(x - PORTE.x) < 70 && heros.y >= SEUIL_RUE && heros.y < SEUIL_RUE + 64) {
      porteOuverte = Math.max(porteOuverte, (SEUIL_RUE + 64 - heros.y) / 64);
    }
    calqueSalle(temps, lh, false, true);
  } finally { restaureSalle(ici, avant); }
}

function ajouteFiguresRestaurants(figures, temps, xmin, xmax) {
  // Les acteurs du trottoir sont triés ensemble, à l’extérieur du masque de chaque façade.
  for (const [id, origine] of Object.entries(DEVANTURES)) {
    const salle = id === RESTAURANT ? null : sallesEnMemoire.get(id);
    const ajoute = (acteur, dessine) => {
      if (!acteur || acteur.y < SEUIL_RUE || origine + acteur.x < xmin - COTE_RUE || origine + acteur.x > xmax + COTE_RUE) return;
      figures.push({ y: acteur.y, f() {
        cx.save(); cx.translate(origine, 0); dessine(acteur); cx.restore();
      } });
    };
    for (const c of id === RESTAURANT ? clients : salle?.clients || []) ajoute(c, dessineClientDebout);
    if (id === 'trattoria') ajoute(acheteurEpicerie, dessineAcheteur);
    ajoute(id === RESTAURANT ? chat : salle?.evts[4], c => dessineChat(c, temps));
    ajoute(id === RESTAURANT ? musicien : salle?.evts[5], dessineMusicien);
  }
}

function majClientsRueVoisine(dt) {
  for (const [id, salle] of sallesEnMemoire) {
    if (id === RESTAURANT) continue;
    for (const c of salle.clients) {
      if (c.y < SEUIL_RUE) continue;
      if (c.etat === 'sort' || c.etat === 'fache') {
        if (suit(c, R.vClient * 1.1, dt)) c.fini = true;
      } else if (c.etat === 'entre') {
        // La marche sur le trottoir continue. Le service reprend quand Marco rentre.
        suit(c, R.vClient, dt, p => p.y >= SEUIL_RUE);
      }
    }
    salle.clients = salle.clients.filter(c => !c.fini);
  }
}

const nomLieu = document.getElementById('quartier-nom');
let nomLieuVu = false, tNomLieu = null;
function montreNomLieu() {
  nomLieu.classList.add('montre');
  clearTimeout(tNomLieu); tNomLieu = setTimeout(() => nomLieu.classList.remove('montre'), 3500);
}
// La loupe de « Vue d'ensemble » (moins = on recule, plus = on se rapproche)
const LOUPE = signe => `<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
  <circle cx="13" cy="13" r="9"/><path d="M20 20l8 8M9 13h8${signe === '+' ? 'M13 9v8' : ''}"/></svg>`;
function synchroniseQuartier() {
  const mission = decritJeudi();
  if (noteJeudi.textContent !== mission) noteJeudi.textContent = mission;
  noteJeudi.hidden = !mission || enPause;
  const action = interactionJeudi() || interactionFil();
  const large = quartierPret();
  rueActive = large && heros.y >= SEUIL_RUE;
  const rueA = typeof dansRueA === 'function' && dansRueA();   // dehors, dans la rue des Acacias (de face)
  document.body.classList.toggle('dans-quartier', rueActive || rueA || !!dansPiece);
  document.body.classList.toggle('rue-a', rueA);
  const an = dateDuJour().getFullYear(), lieu = dansPiece ? pieceActuelle().lieu : rueA ? `Rue des Acacias <small>Paris · ${an}</small>` : `Rue des Lilas <small>Paris · ${an}</small>`;
  const dehors = rueActive || rueA || !!dansPiece;
  if (dehors && (nomLieu.innerHTML !== lieu || !nomLieuVu)) montreNomLieu();   // le nom s'affiche en arrivant, puis s'efface
  nomLieuVu = dehors;
  if (nomLieu.innerHTML !== lieu) nomLieu.innerHTML = lieu;
  const service = !enPause && aServirEpicerie();
  const cible = rueActive && !enPause && !dansPiece ? quartier.cible(positionRue()) : null;
  if (dansPiece) {   // dans une pièce : l'action du comptoir ou du bureau, et rien d'autre
    const a = actionPiece(), txt = a?.txt();
    actionQuartier.hidden = !a || enPause; zoomQuartier.hidden = true;
    if (txt && actionQuartier.textContent !== txt) actionQuartier.textContent = txt;
    return;
  }
  const marchand = !enPause && !action && marchandProche();
  actionQuartier.hidden = !cible && !service && !action && !marchand;
  if (marchand && actionQuartier.textContent !== 'Faire les courses · Pietro') actionQuartier.textContent = 'Faire les courses · Pietro';
  if (action) actionQuartier.textContent = action;
  if (service && !action) actionQuartier.textContent = acheteurEpicerie.panier ? 'Remettre le panier' : 'Vendre · ' + PRODUITS_EPICERIE[acheteurEpicerie.produit].nom;
  // Dans la rue des Acacias (de face), la façade est déjà vue en entier : la loupe n'y ferait rien, on la retire.
  const zoomSalle = RESTAURANT === 'trattoria' && vw / vh < .8 && !rueA;
  zoomQuartier.hidden = (!rueActive && !zoomSalle) || enPause;
  const eloigne = rueActive ? planLarge : planSalle;
  const texteZoom = eloigne ? 'Rapprocher' : 'Vue d’ensemble';
  if (zoomQuartier.getAttribute('aria-label') !== texteZoom) {
    zoomQuartier.setAttribute('aria-label', texteZoom); zoomQuartier.title = texteZoom;
    zoomQuartier.innerHTML = LOUPE(eloigne ? '+' : '-');
  }
  zoomQuartier.setAttribute('aria-pressed', String(eloigne));
  if (cible && !action) {
    const txt = cible.boutique ? 'Entrer chez ' + cible.nom : estFleuriste(cible) && offreFleuriste() ? 'Basilic ou fleurs · Madame Rose' : 'Saluer · ' + cible.nom;
    if (actionQuartier.textContent !== txt) actionQuartier.textContent = txt;
  }
  const fornace = !enPause && !action && !service && actionFornace();   // Madame Lefèvre, Pujol, l'inauguration (js/fornace.js)
  if (fornace) { actionQuartier.hidden = false; if (actionQuartier.textContent !== fornace) actionQuartier.textContent = fornace; return; }
  const commerce = rueA && !enPause && !action && !service && actionRueA();   // les commerçants de la rue A : saluer, une affaire, le dépannage de Saïd (js/commercants.js)
  if (commerce) { actionQuartier.hidden = false; if (actionQuartier.textContent !== commerce) actionQuartier.textContent = commerce; }
}
zoomQuartier.onclick = () => {
  if (rueActive) planLarge = !planLarge;
  else if (RESTAURANT === 'trattoria') planSalle = !planSalle;
};
actionQuartier.onclick = () => {
  if (enPause) return;
  initSon();
  if (dansPiece) { actionPiece()?.fait(); return; }
  const action = interactionJeudi();
  if (action) agitJeudi();
  else if (interactionFil()) agitFil();
  else if (agitFornace()) return;
  else if (typeof dansRueA === 'function' && dansRueA() && agitRueA()) return;
  else if (marchandProche()) ouvreBoutique('Pietro');
  else if (rueActive && quartier.cible(positionRue())?.boutique) { if (!entrePiece('giuseppe')) ouvreBoutique('Giuseppe'); }
  else if (aServirEpicerie()) servirEpicerie();
  else if (rueActive && estFleuriste(quartier.cible(positionRue())) && offreFleuriste()) ouvreFleuriste();
  else if (rueActive) quartier.action(positionRue());
};
