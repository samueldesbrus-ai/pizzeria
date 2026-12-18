'use strict';
// Mise à jour du jeu à chaque image
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

/* ---------------- boucle de jeu ---------------- */
const sommeEl = document.getElementById('somme'), argentEl = document.getElementById('argent');
let porteOuverte = 0, maintienPorte = 0, tAmb = 0;
function majPorte(dt) {
  const passage = [...clients, heros, ...equipe, chat, musicien]
    .some(c => c && Math.abs(c.x - PORTE.x) < 70 && c.y >= 1460 && c.y <= 1900);
  if (passage && porteOuverte === 0) { son('porte', .22); setTimeout(() => son('clochette', .28), 150); }
  maintienPorte = passage ? .35 : Math.max(0, maintienPorte - dt);
  porteOuverte = Math.max(0, Math.min(1, porteOuverte + (maintienPorte > 0 ? dt / .26 : -dt / .38)));
}
function glisseVersPoste(z, dt) {
  if (!PREPARATION[z] && !FOURS[z]) return;
  const sp = POSTES[z].filter(q => !occupe(q, heros)).sort((a, b) => dist(heros, a) - dist(heros, b))[0]; if (!sp) return;
  const d = dist(heros, sp); if (d > 1 && d < 90) { const k = Math.min(1, 420 * dt / d); bouge(heros, (sp.x - heros.x) * k, (sp.y - heros.y) * k); }
}
function maj(dt) {
  lireEntree();
  if (PILOTE) pilote();
  // Marco : déplacement ; quand on lâche le joystick près d'un poste, il s'y cale
  heros.bouge = false;
  heros.bute = false;
  if (virage) majPassage(dt);   // au coin de rue, Marco prend la rue de côté tout seul (js/ruefront.js)
  else if (IN.x || IN.y) {
    const v = R.vHeros * dt, y0 = heros.y, x0 = heros.x; bougeMarco(IN.x * v, IN.y * v);
    for (const pa of PASSAGES) {   // couloir : on glisse vers le milieu de l'ouverture
      if (RESTAURANT === 'trattoria' && pa.x !== PORTE.x) continue;
      if (pa.x === PORTE.x && Math.abs(heros.x - pa.x) > 48) continue;
      const ecart = pa.x - heros.x, proche = Math.abs(ecart) < pa.demi + 90 && heros.y > pa.y0 - 50 && heros.y < pa.y1 + 50;
      const versPassage = (IN.y > 0 && heros.y < pa.y1) || (IN.y < 0 && heros.y > pa.y0 + 30);
      if (proche && versPassage && Math.abs(IN.y) > .35 && Math.abs(ecart) > 2) {
        const bloque = Math.abs(heros.y - y0) < v * Math.abs(IN.y) * .5;
        const nx = heros.x + Math.sign(ecart) * Math.min(Math.abs(ecart), v * (bloque ? 1 : .45));
        if (libre(nx, heros.y)) heros.x = nx;
        if (bloque && libre(heros.x, heros.y + IN.y * v)) heros.y += IN.y * v;
      }
    }
    heros.bute = Math.hypot(heros.x - x0, heros.y - y0) < v * Math.hypot(IN.x, IN.y) * .4;   // il pousse contre un meuble
    const dx = heros.x - x0, dy = heros.y - y0;
    heros.dir = dx || dy ? dirDe(dx, dy) : dirDe(IN.x, IN.y);
    heros.bouge = RESTAURANT === 'trattoria' ? !!(dx || dy) : true;
    if (dx || dy) avancePas(heros, Math.hypot(dx, dy), 'marco'); else if (heros.bouge) heros.pas += dt * .5;   // il pousse sur place : il piétine doucement
    heros.poste = zoneDe(heros);
    if (RESTAURANT !== 'trattoria' && heros.bute && heros.poste) {
      heros.dir = ZONES[heros.poste].dir; glisseVersPoste(heros.poste, dt);
    }
    if (!S.vus.bouge) { S.vus.bouge = 1; indEl.style.opacity = 0; }
  } else {
    // arrêté dans une zone : il se tourne vers son meuble et se cale là où les mains tombent juste
    const z = zoneDe(heros); heros.poste = z;
    if (z) {
      heros.dir = ZONES[z].dir;
      if (RESTAURANT === 'trattoria') {
        const station = ATELIER[z];
        if (station) heros.dir = dirDe(station.x - heros.x, station.y - 36 - heros.y);
      } else glisseVersPoste(z, dt);
    }
  }
  quiPetrit = 0;
  if (RESTAURANT === 'trattoria') serviceTrattoria();
  if (!trattoriaFermee()) travaille(heros, dt);   // La Fornace pas encore ouverte : pas de pâte au plan (retour de Samuel, 13 déc.)
  if (RESTAURANT !== 'trattoria') servir(heros);
  for (const a of equipe) { ia(a, dt); travaille(a, dt); servir(a); }
  majAccueil(dt);
  boucleSon('petrir', quiPetrit ? .4 : 0);
  for (const k of foursActifs()) for (const q of FOURS[k].dedans) { const av = q.t; q.t += dt; const f = RECETTES[q.r].four; if (av < f && q.t >= f) son('ding', .35); }
  for (const p of FOUR.passe) p.t += dt;
  const froides = momentDuJour() ? FOUR.passe.filter(p => p.t > 45) : [];   // après le service du soir, les restes sont gardés pour l'équipe (js/journee.js)
  if (froides.length) { FOUR.passe = FOUR.passe.filter(p => p.t <= 45); effets.push({ type: 'texte', txt: 'Froide, jetée', x: COMPTOIR_PASSE.x, y: COMPTOIR_PASSE.y - 40, t: 0, rouge: 1 }); }
  for (const k of foursActifs()) {
    const four = FOURS[k], pizzas = four.dedans.filter(q => q.premiere || q.t < RECETTES[q.r].four + R.brule);   // la toute première ne brûle pas (js/ouverture.js)
    if (pizzas.length === four.dedans.length) continue;
    four.dedans = pizzas; son('brule', .5);
    effets.push({ type: 'fumee', x: four.x, y: four.y - 150, t: 0 }); carte('brule');
  }
  separePersonnages(dt);
  majPieces(dt);
  majFornace();   // le nom choisi passe sur l'enseigne (js/fornace.js)
  majOuverture();
  majBullesEquipe(dt); majBavardages(dt); majFiche(dt);
  if (S.vus.encaisse) avanceJournee(dt);
  majReserve(dt);
  S.heureService = heureService;
  pauseGroupe -= dt; pauseMagicien -= dt;
  if (P.has('magicien') && !S.vus.magicienEssai && !clients.some(c => c.nom === 'magicien')) pauseMagicien = 0;
  prochaineArrivee -= dt;
  if (prochaineArrivee <= 0 && restaurantOuvert()) {
    nouveauClient();
    const ard = nb('ardoise') - S.chantiers.filter(m => m.type === 'ardoise').length + (a_('ardoise-mur') ? 1 : 0);
    prochaineArrivee = R.arrivee / (reputation() * rythmeRepas() * MOD.arrivee * affluence() * (1 + .1 * (carteActive().length - 1)) * (1 + .2 * ard * MOD.ardoise)) * (.75 + Math.random() * .5);
  }
  for (const c of clients) {
    c.t += dt;
    if (c.etat === 'entre') {
      if (suit(c, R.vClient, dt)) {
        c.etat = 'attend'; c.t = 0;
        if ((S.clientsAccueillis || 0) < SALUTATIONS_PREMIERS_CLIENTS) {
          S.clientsAccueillis = (S.clientsAccueillis || 0) + 1;
          sauve();
        }
      }
    }
    else if (c.etat === 'attend') { c.attente += dt * (c.accueilli ? .8 : 1) / (MOD.patience * (equipe.some(e => e.nom === 'paulette') ? 1.2 : 1) * spectacleFour()); if (c.attente > R.patienceTable) { c.etat = 'fache'; sortie(c); Object.assign(CARTES.fache, texteFache(c)); carte('fache'); bilanClient(c, true); } }
    else if (c.etat === 'mange') {
      if (c.nom === 'magicien' && c.t >= 1.8 && !c.tourMagie) {
        c.tourMagie = Math.random() < .5 ? 'lapin' : 'disparue';
        const { table, siege } = c.place, [dx, dy] = siege.plat;
        effets.push({ type: 'eclat', x: table.x + dx, y: table.y + dy - 7, t: 0 });
        if (P.has('magicien')) S.vus.magicienEssai = 1;
      }
      if (c.t > (c.premier ? OUVERTURE.repas : R.repas) + (c.tourMagie ? 2.4 : 0)) versCaisse(c);
    }
    else if (c.etat === 'vers_caisse') { if (suit(c, R.vClient, dt)) { c.etat = 'file'; c.tf = c.tf || 0; c.dir = 4; } }
    else if (c.etat === 'file') { c.tf += dt; if (c.tf > R.patienceFile * (FILE[0] === c ? 1.6 : 1)) { c.etat = 'fache'; sortie(c); Object.assign(CARTES.fache, texteFache(c)); carte('fache'); bilanClient(c, true); } }
    else if (c.etat === 'sort' || c.etat === 'fache') { if (suit(c, R.vClient * 1.1, dt)) c.fini = true; }
  }
  clients = clients.filter(c => !c.fini);
  if (S.meubles.some(m => modeleMinimum(m) !== m.modele && !enService(m))) rebatir();
  majEpicerie(dt);
  majEvt(dt);
  for (const a of equipe) if (a.fin !== undefined && (a.fin -= dt) <= 0) { equipe = equipe.filter(b => b !== a); const c = { nom: a.nom, x: a.x, y: a.y, dir: 4, pas: 0, etat: 'sort', t: 0, attente: 0 }; sortie(c); clients.push(c); }
  majPorte(dt);
  // chantiers : on paie en restant immobile dessus
  for (const ch of [...S.chantiers]) {
    if (heros.bouge || Math.hypot(heros.x - ch.x, (heros.y - ch.y) * 1.4) > 80 || S.argent <= 0) { ch.tic = 0; continue; }
    const n = Math.min(S.argent, ch.cout - ch.paye, Math.max(ch.cout / 1.5, 4) * dt); S.argent -= n; ch.paye += n;
    ch.tic = (ch.tic || 0) + dt; if (ch.tic > .12) { ch.tic = 0; son('bourse', .2); }
    if (ch.paye >= ch.cout - 1e-6) finChantier(ch);
  }
  tAmb -= dt; if (tAmb <= 0) { tAmb = .5; const r = Math.min(1, clients.filter(c => c.etat !== 'sort' && c.etat !== 'fache').length / Math.max(2, TABLES.reduce((n, t) => n + t.places.length, 0)));
    boucleSon('salle-calme', .08 + .45 * Math.min(1, r * 2)); boucleSon('salle-pleine', .6 * Math.pow(Math.max(0, (r - .35) / .65), 1.2)); }
  for (const e of effets) e.t += dt; effets = effets.filter(e => e.t < (e.type === 'fumee' ? 2.5 : 1.2));
  objectif(); majFil();
}
