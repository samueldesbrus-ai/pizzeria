'use strict';
// Événements aléatoires : critique, touristes, chat, accordéoniste, averse, sans le sou, lettres
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

/* ---------------- événements aléatoires : pour que la journée ne se ressemble jamais ---------------- */
// MOD : effets en cours (arrivées, patience, pourboire, ardoise), recalculés par l'événement actif
const MOD = { arrivee: 1, patience: 1, pourboire: 0, ardoise: 1 };
let forceEvt = null, EVT = null, prochainEvt = 100, dernierEvt = '', repTemp = { v: 0, t: 0 }, chat = null, musicien = null;
const SECRETS = ['montanara', 'nerano', 'scarpariello', 'mamma'];
const secretsTrouves = () => SECRETS.filter(k => S.recettes[k]).length;
const bandeauEl = document.getElementById('bandeau'); let tBandeau = null;
function annonce(txt) {
  bandeauEl.textContent = txt; bandeauEl.classList.add('vu'); son('carte', .35);
  clearTimeout(tBandeau); tBandeau = setTimeout(() => bandeauEl.classList.remove('vu'), 4800);
}
const EVENEMENTS = {
  critique: { poids: 1, ok: () => TABLES.length >= 1,
    debut(e) { e.dur = 240; annonce('Rumeur : un critique gastronomique mange incognito dans le quartier…'); } },
  // Le car de touristes (retour de Samuel, 13 déc. : un car à 22 h, et pas plus de monde qu'avant) : seulement en plein service,
  // jamais après 20 h 30 ; pendant une minute, les clients arrivent trois fois plus vite, tous touristes (pourboire +1 F) ;
  // ceux qui ne trouvent pas de place achètent une part de Margherita à emporter (1 F la part, une pizza pour quatre parts).
  touristes: { poids: 1, ok: () => !!momentDuJour()?.ouvert && heureService < 20 * 60 + 30 && restaurantOuvert(),
    debut(e) { e.dur = 60; e.assis = 0; e.parts = 0; e.gain = 0; e.prochainePart = 2; MOD.arrivee = 3; prochaineArrivee = .5; annonce('Un car de touristes s’arrête devant ta pizzeria ! Une minute de cohue.'); carDeTouristes(); },
    fin(e) {
      MOD.arrivee = 1;
      if (e.assis || e.parts) annonce(`Le car repart : ${plurielS(e.assis, 'touriste')} à table${e.parts ? `, ${plurielS(e.parts, 'part')} à emporter (+ ${francs(e.gain)})` : ''}.`);
    } },
  chat: { poids: 1.2, ok: () => true,
    debut(e) { e.dur = 60; chat = { x: bordDeRue(quartierPret() && versBordProche()), y: 1885, etat: 'entre', t: 0, pas: 0, vole: null }; chat.chemin = [{ x: PORTE.x, y: 1885 }, ...trajet({ x: PORTE.x, y: 1872 }, { x: 353, y: 662 })]; annonce('Un chat de gouttière s’est faufilé… surveille la passe !'); },
    fin() { chat = null; } },
  accordeon: { poids: 1, ok: () => true,
    debut(e) { e.dur = 999; musicien = { x: bordDeRue(!quartierPret() || versBordProche()), y: 1880, etat: 'arrive', t: 0, pas: 0, dir: 2 }; } ,
    fin() { musicien = null; musique(false); } },
  pluie: { poids: 1, ok: () => true,
    debut(e) { e.dur = 70; MOD.arrivee = 1.7; MOD.ardoise = 0; pluieSon(true); annonce('Averse sur Paris ! Les passants viennent s’abriter chez toi.'); },
    fin() { MOD.arrivee = 1; MOD.ardoise = 1; pluieSon(false); finAverse = performance.now() / 1000; } },
  sanssou: { poids: 1, ok: () => clients.some(c => c.etat === 'attend' || c.etat === 'mange'),
    debut(e) { e.dur = 120; const c = clients.find(c => c.etat === 'mange') || clients.find(c => c.etat === 'attend'); c.sansSou = true; e.client = c; } },
  lettre: { poids: .8, ok: () => secretsTrouves() < SECRETS.length,
    debut(e) { e.dur = 1; lettreDeNaples(); } },
};
// un jour d'averses annoncées, l'averse tombe bien plus souvent (la pluie dont on parle est celle qu'on voit)
const poidsEvt = k => EVENEMENTS[k].poids * (k === 'pluie' && meteoDuJour() === 'pluie' ? 5 : 1);
const PART_A_EMPORTER = 1, PARTS_PAR_PIZZA = 4, PARTS_MAX = 12;
function partAEmporter(e) {   // un touriste sans place : une part à emporter, servie au comptoir de la porte
  if (e.parts >= PARTS_MAX || TABLES.flatMap(placesJeudi).length) return;
  if (e.parts % PARTS_PAR_PIZZA === 0) { if (!faisable('margherita')) return; consomme('margherita'); }
  e.parts++; e.gain += PART_A_EMPORTER;
  S.argent += PART_A_EMPORTER; noteServi(PART_A_EMPORTER); son('caisse', .3);
  effets.push({ type: 'texte', txt: `+${francs(PART_A_EMPORTER)} · une part à emporter`, x: PORTE.x, y: 1700, t: 0 });
  effets.push({ type: 'flash', x: PORTE.x + (Math.random() - .5) * 120, y: 1760, t: 0 });
}
// minutes de jeu qui restent au service en cours (0 hors service ; avant le premier encaissement, le service n'a pas de fin)
const resteService = () => { if (!S.vus.encaisse) return 999; const m = momentDuJour(); return m?.ouvert ? m.fin - heureService : 0; };
// Le car déverse d'abord ses passagers dans la salle (en plus des arrivées × 3 et des parts à emporter) : une place libre = un touriste (au plus six), en file depuis le bord de la rue.
function carDeTouristes() {
  const carte = carteActive(), places = TABLES.flatMap(placesJeudi).slice(0, 6);
  if (!carte.length || !carteServie().length) return 0;
  const presents = personnagesPresents();
  const noms = [...['touriste', 'anglaise'], ...[...PERSOS_CLIENTS].sort(() => Math.random() - .5), ...(IMG['clients-paris'] ? Object.keys(FREQ_PARISIENS).filter(n => PARISIENS[n]) : [])]
    .filter((n, i, l) => l.indexOf(n) === i && (IMG[n] || PARISIENS[n]) && !COUPLE[n] && !presents.has(n) && n !== 'magicien' && n !== 'critique');
  const gauche = quartierPret() && !rueFaceActive() ? versBordProche() : Math.random() < .5;
  let n = 0;
  for (const p of places) {
    const nom = noms.shift(); if (!nom) break;
    const k = carte.includes('margherita') && faisable('margherita') ? 'margherita' : commandeClient(nom, carte);
    const c = arrivee(nom, p, gauche, k, n, false); if (!c) continue;
    installeClient(c); n++;
  }
  if (n) effets.push({ type: 'texte', txt: n > 1 ? n + ' touristes d’un coup !' : 'Un touriste !', x: PORTE.x, y: 1700, t: 0 });
  return n;
}
const journalEvts = [];   // les événements lancés depuis l'ouverture de la page (lu par les tests)
function lanceEvt(id) {
  journalEvts.push(id);
  if (EVT) finEvt();
  EVT = { id, t: 0, dur: 60 }; dernierEvt = id; EVENEMENTS[id].debut(EVT);
}
function finEvt() { const f = EVENEMENTS[EVT.id].fin; if (f) f(EVT); EVT = null; prochainEvt = 100 + Math.random() * 110; }
function majEvt(dt) {
  ouvreJeudiSiDisponible();
  visiteMarco();
  if (enPause) return;
  if (repTemp.t > 0) { repTemp.t -= dt; if (repTemp.t <= 0) repTemp.v = 0; }
  if (!S.vus.encaisse) return;
  if (!EVT) {
    if ((!restaurantOuvert() || resteService() < 25) && !forceEvt) return;   // pas d'événement restaurant fermé, ni dans la dernière demi-heure
    prochainEvt -= dt; if (prochainEvt > 0) return;
    if (forceEvt) { if (EVENEMENTS[forceEvt].ok()) { const f = forceEvt; forceEvt = null; return lanceEvt(f); } prochainEvt = 2; return; }
    const ids = Object.keys(EVENEMENTS).filter(k => k !== dernierEvt && EVENEMENTS[k].ok());
    let r = Math.random() * ids.reduce((s, k) => s + poidsEvt(k), 0);
    for (const k of ids) { r -= poidsEvt(k); if (r <= 0) { lanceEvt(k); break; } }
    return;
  }
  const e = EVT; e.t += dt;
  if (e.id === 'touristes') {
    if (prochaineArrivee > 2.5) prochaineArrivee = 1.2 + Math.random() * 1.5;
    if (e.t < e.dur && (e.prochainePart -= dt) <= 0) { e.prochainePart = 2.5 + Math.random() * 2; partAEmporter(e); }
    for (const c of clients) if (c.touriste && c.etat !== 'sort' && Math.random() < dt * .25) effets.push({ type: 'flash', x: c.x || 0, y: (c.place ? c.place.table.y - 150 : c.y - 120), t: 0 });
  }
  if (e.id === 'chat' && chat) majChat(dt);
  if (e.id === 'accordeon' && musicien) majMusicien(dt);
  if (e.id === 'critique' && e.client && e.client.fini) { e.dur = 0; }
  if (e.id === 'accordeon' && !musicien && e.t > 1) e.dur = 0;
  if (e.t >= e.dur && !(e.id === 'chat' && chat && chat.etat !== 'parti') && !(e.id === 'accordeon' && musicien)) finEvt();
  else if (e.t >= e.dur + 30) finEvt();
}
// un client qui arrive pendant l'événement
function marqueClient(c) {
  if (!EVT) return;
  if (EVT.id === 'touristes' && EVT.t < EVT.dur) { c.touriste = true; EVT.assis = (EVT.assis || 0) + 1; const k = carteActive().includes('margherita') ? 'margherita' : carteActive()[0]; if (k !== c.commande && faisable(k)) { rend(c.commande); c.qualite = consomme(k); c.commande = k; } }
  if (EVT.id === 'critique' && !EVT.client && EVT.t > 8) { c.critique = true; EVT.client = c; }
}
// le moment où le client paie (ou part fâché)
// L'avis des clients (réglage du 13 déc.) : une attente courte ne coûte rien, seule une vraie attente fait baisser l'étoile ;
// la note suit la moyenne d'une vingtaine de clients (et non plus des cinq derniers), pour que l'étoile ne recule pas
// à chaque coup de feu quand le restaurant grandit.
const AVIS_ATTENTE_LIBRE = .25, AVIS_LISSAGE = .05;
function noteClient(c, fache) {
  const attente = c.attente / R.patienceTable + (c.tf || 0) / (2 * R.patienceFile);
  const avis = fache ? -.45 : Math.max(-.25, .16 + (c.accueilli ? .29 : 0) - .55 * Math.max(0, attente - AVIS_ATTENTE_LIBRE));
  S.noteAccueil = (S.noteAccueil || 0) * (1 - AVIS_LISSAGE) + avis * AVIS_LISSAGE;
}
function bilanClient(c, fache) {
  if (fache) noteFache();
  noteClient(c, fache);
  if (c.critique) {
    if (typeof rueMemoire === 'function' && RESTAURANT === 'trattoria') rueMemoire().critique = S.jour;   // Germaine en parlera
    if (fache) { repTemp = { v: -.3, t: 180 }; CARTES.critique = { sur: 'Le Petit Parisien', titre: '« À fuir. »', perso: c.nom, texte: `C’était lui, le critique ! Il est reparti sans manger. L’article fait du bruit : moins de monde pendant quelque temps.` }; }
    else if (c.attente < 25) { S.bonusRep = (S.bonusRep || 0) + .2; CARTES.critique = { sur: 'Le Petit Parisien', titre: `« La meilleure ${RECETTES[c.commande].nom.toLowerCase()} de la rive gauche »`, perso: c.nom, texte: 'C’était lui, le critique ! Servi vite et bien : l’article fait venir tout Paris. Réputation +0,2 pour de bon.' }; son('niveau', .5); }
    else CARTES.critique = { sur: 'Le Petit Parisien', titre: '« Correct, sans plus. »', perso: c.nom, texte: 'C’était lui, le critique ! Il a trouvé l’attente longue. Pas de quoi s’affoler… la prochaine fois, peut-être.' };
    carte('critique', null, true);
  }
}
function payeSansSou(c) {
  CAISSE.par = null; const i = FILE.indexOf(c); if (i >= 0) FILE.splice(i, 1); FILE.forEach((d, k) => { d.chemin = trajet(d, slotFile(k)); d.etat = 'vers_caisse'; });
  const t = texteSansSou(c);   // il ou elle, et l'époque (js/repliques.js)
  CARTES.sanssou = { sur: 'Embarras', titre: t.titre, perso: c.nom, texte: t.texte };
  carte('sanssou', [
    { txt: 'La plonge !', act: () => { clients = clients.filter(x => x !== c); const a = embauche(c.nom, c.x, c.y); a.role = { petrit: 1, v: 210, petrir: 1.3, aide: 1 }; a.label = 'Plonge'; a.fin = 30; annonce(t.plonge); } },
    { txt: 'Laisse filer', act: () => { c.etat = 'sort'; sortie(c); S.bonusRep = (S.bonusRep || 0) + .05; annonce(t.file); } }], true);
  if (EVT && EVT.id === 'sanssou') EVT.dur = 0;
}
function lettreDeNaples() {
  const k = SECRETS.find(s => !S.recettes[s]), rec = RECETTES[k], n = secretsTrouves() + 1;
  const mots = { montanara: 'Tu manges assez ? Ton cousin dit que les Parisiens n’ont jamais goûté une pizza frite. Voilà la Montanara de nonna.',
    nerano: 'L’oncle Gennaro t’envoie sa recette aux courgettes frites. Ne la donne à personne, surtout pas aux Romains.',
    scarpariello: 'La pizza des cordonniers du quartier, tomates cerises et pecorino. Simple et forte, comme ton père.',
    mamma: 'Mon fils, voilà ma recette à moi. Mets-y ton cœur, sinon ça ne marche pas. Ta Mamma qui t’embrasse.' };
  CARTES.lettre = { sur: `Lettre de Naples · secret ${n}/${SECRETS.length}`, titre: rec.nom, texte: `« ${mots[k]} » La recette entre à la carte, et les connaisseurs vont la réclamer.` };
  carte('lettre', [{ txt: 'Grazie, Mamma !', act: () => {
    S.recettes[k] = 1; S.carte[k] = 1; son('niveau', .5);
    if (secretsTrouves() === SECRETS.length) { S.bonusRep = (S.bonusRep || 0) + .25; setTimeout(() => { CARTES.secrets = { sur: 'Collection complète', titre: 'Les secrets de la Mamma', texte: 'Les quatre recettes de la famille sont à ta carte. Ta pizzeria a maintenant une âme : réputation +0,25.' }; carte('secrets'); }, 400); }
    sauve(); } }], true);
}

// le chat : il file vers la passe ; s'il y trouve une pizza, il la vole. Approche-toi pour le chasser.
function majChat(dt) {
  const c = chat; c.t += dt;
  const vit = c.etat === 'fuit' || c.etat === 'vole' ? 300 : 190;
  if (c.etat !== 'fuit' && c.etat !== 'vole' && c.etat !== 'parti' && dist(heros, c) < 85) {
    c.etat = 'fuit'; effets.push({ type: 'texte', txt: 'Pssht !', x: heros.x, y: heros.y - 190, t: 0 }); son('bourse', .15);
    c.chemin = [...trajet(c, { x: PORTE.x, y: 1860 }), { x: bordDeRue(quartierPret() && versBordProche()), y: 1885 }];
  }
  const fini = (() => { c.bouge = false; while (c.chemin && c.chemin.length) { if (!marche(c, c.chemin[0], vit, dt)) return false; c.chemin.shift(); } return true; })();
  if (c.etat === 'entre' && fini) { c.etat = 'guette'; c.t = 0; }
  else if (c.etat === 'guette') {
    if (FOUR.passe.length && c.t > 4) {
      c.vole = FOUR.passe.pop().r; c.etat = 'vole'; effets.push({ type: 'texte', txt: 'Le chat a volé une pizza !', x: c.x, y: c.y - 120, t: 0, rouge: 1 });
      c.chemin = [...trajet(c, { x: PORTE.x, y: 1860 }), { x: bordDeRue(!quartierPret() || versBordProche()), y: 1885 }];
    } else if (c.t > 20) { c.etat = 'fuit'; c.chemin = [...trajet(c, { x: PORTE.x, y: 1860 }), { x: bordDeRue(quartierPret() && versBordProche()), y: 1885 }]; }
  } else if ((c.etat === 'fuit' || c.etat === 'vole') && fini) c.etat = 'parti';
}
function persoMiroir(nom, x, y, ligne, col) { cx.save(); cx.translate(x, y); cx.scale(-1, 1); perso(nom, 0, 0, ligne, col); cx.restore(); }
function dessineChat(c, ms) {
  const f = Math.floor(ms / 110) % 4;
  ombre(c.x, c.y, 16);
  if (c.etat === 'guette') perso('chat', c.x, c.y, 8, Math.min(3, Math.floor(c.t / 1.2)) );
  else if (c.vole) { const g = c.dir >= 5 && c.dir <= 7; (g ? persoMiroir : perso)('chat', c.x, c.y, 9, f); }
  else perso('chat', c.x, c.y, c.dir || 0, c.bouge ? 1 + f % 3 : 0);
  if (c.etat === 'guette' && Math.sin(ms / 500) > .6) texte('Miaou', c.x, c.y - 70, 20, '#4a2a18');
}

// l'accordéoniste : il joue sur le trottoir ; offre-lui une part et il joue pour ta salle
function majMusicien(dt) {
  const m = musicien; m.t += dt;
  const v = 150;
  if (m.etat === 'arrive') { if (marche(m, { x: 610, y: 1880 }, v, dt)) { m.etat = 'joue_dehors'; m.t = 0; m.dir = 0; musique(true);
    CARTES.accordeon = { sur: 'Sur le trottoir', titre: 'L’accordéoniste', perso: 'accordeoniste', texte: 'Un accordéoniste s’installe devant ta porte et attaque une tarentelle. « Une petite part pour l’artiste, patron ? »' };
    carte('accordeon', [
      { txt: 'Une part (1,50 F)', act: () => { S.argent = Math.max(0, S.argent - 1.5); m.etat = 'entre'; m.chemin = [{ x: PORTE.x, y: 1872 }, ...trajet({ x: PORTE.x, y: 1872 }, { x: 175, y: 1380 })]; annonce('Il joue pour ta salle : les clients patientent et donnent plus.'); } },
      { txt: 'Pas aujourd’hui', act: () => { m.etat = 'boude'; m.t = 0; musique(false); musique(true, true); MOD.patience = .9; annonce('Il boude… et joue faux exprès.'); } }], true); } }
  else if (m.etat === 'entre') { m.bouge = false; while (m.chemin && m.chemin.length) { if (!marche(m, m.chemin[0], v, dt)) break; m.chemin.shift(); } if (!m.chemin.length) { m.etat = 'joue'; m.t = 0; m.dir = 0; MOD.patience = 1.5; MOD.pourboire = .25; } }
  else if (m.etat === 'joue' && m.t > 90) { m.etat = 'part'; MOD.patience = 1; MOD.pourboire = 0; musique(false); m.chemin = [...trajet(m, { x: PORTE.x, y: 1860 }), { x: bordDeRue(!quartierPret() || versBordProche()), y: 1885 }]; }
  else if (m.etat === 'boude' && m.t > 20) { m.etat = 'part'; MOD.patience = 1; musique(false); m.chemin = [{ x: bordDeRue(!quartierPret() || versBordProche()), y: 1885 }]; }
  else if (m.etat === 'part') { m.bouge = false; while (m.chemin && m.chemin.length) { if (!marche(m, m.chemin[0], v, dt)) break; m.chemin.shift(); } if (!m.chemin.length) { musicien = null; MOD.patience = 1; MOD.pourboire = 0; } }
  if (m.etat === 'joue' || m.etat === 'joue_dehors' || m.etat === 'boude') { m.bouge = false; if (Math.random() < dt * 2.5) effets.push({ type: 'note', x: m.x + (Math.random() - .5) * 60, y: m.y - 150, t: 0, triste: m.etat === 'boude' }); }
}
function dessineMusicien(m) {
  ombre(m.x, m.y, 26);
  const joue = m.etat === 'joue' || m.etat === 'joue_dehors' || m.etat === 'boude';
  if (joue) perso('accordeoniste', m.x, m.y, 8, Math.floor(performance.now() / (m.etat === 'boude' ? 420 : 190)) % 4);
  else perso('accordeoniste', m.x, m.y, m.dir, m.bouge ? cadre(m) : 0);
  if (m.etat === 'boude') texte('Hmpf…', m.x, m.y - 175, 20, '#6b4a2b');
}

// musique de l'accordéon : synthèse Web Audio (deux scies désaccordées, trémolo), une tarentelle en boucle
let MUS = null;
function musique(on, faux) {
  if (!on) { if (MUS) { MUS.stop = true; MUS.g.gain.setTargetAtTime(0, AC.currentTime, .3); } MUS = null; return; }
  if (!AC || MUS) return;
  const g = AC.createGain(); g.gain.value = 0; g.connect(sortieSon()); g.gain.setTargetAtTime(faux ? .05 : .07, AC.currentTime, .4);
  const filtre = AC.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = 2200; filtre.connect(g);
  MUS = { g, stop: false };
  const air = faux ? [57, 56, 57, 0, 55, 54, 55, 0, 52, 51, 52, 0, 50, 0, 48, 0]
    : [69, 71, 72, 69, 76, 0, 76, 74, 72, 74, 76, 72, 71, 0, 67, 0, 69, 71, 72, 69, 77, 0, 77, 76, 74, 72, 71, 74, 72, 0, 69, 0];
  const basse = faux ? [45, 0, 0, 0] : [45, 52, 40, 52];
  const noire = faux ? .38 : .155; let i = 0, t0 = AC.currentTime + .1; const mus = MUS;
  const note = (n, t, d, v) => { if (!n) return; const f = 440 * Math.pow(2, (n - 69) / 12) * (faux ? 1 + (Math.random() - .5) * .03 : 1);
    for (const det of [-4, 4]) { const o = AC.createOscillator(), e = AC.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det;
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + .02); e.gain.setValueAtTime(v, t + d * .8); e.gain.linearRampToValueAtTime(0, t + d);
      o.connect(e); e.connect(filtre); o.start(t); o.stop(t + d + .05); } };
  (function prog() {
    if (mus.stop) return;
    while (t0 < AC.currentTime + .5) { note(air[i % air.length], t0, noire * .95, .5); if (i % 2 === 0) note(basse[(i / 2) % basse.length], t0, noire * .9, .35); t0 += noire; i++; }
    setTimeout(prog, 150);
  })();
}
// pluie : bruit blanc filtré
let PLUIE = null;
function pluieSon(on) {
  if (!AC) return;
  if (!on) { if (PLUIE) { const p = PLUIE; p.g.gain.setTargetAtTime(0, AC.currentTime, .8); setTimeout(() => p.s.stop(), 4000); PLUIE = null; } return; }
  const n = AC.sampleRate * 2, b = AC.createBuffer(1, n, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const s = AC.createBufferSource(); s.buffer = b; s.loop = true;
  const f = AC.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = .6;
  const g = AC.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(.09, AC.currentTime, 1.2);
  s.connect(f); f.connect(g); g.connect(sortieSon()); s.start(); PLUIE = { s, g };
}
function dessinePluie(ms) {   // en coordonnées d'écran
  let e = EVT && EVT.id === 'pluie' ? Math.min(1, EVT.t / 3, (EVT.dur - EVT.t) / 3) : 0; if (e <= 0) return;
  // Rue de face : tout l'écran est dehors (ciel compris) tant que la façade n'est pas repliée ; le ciel bleu se couvre.
  const rueFace = typeof rueFaceActive === 'function' && rueFaceActive();
  const face = rueFace || (typeof quartierPret === 'function' && quartierPret() && heros.y >= SEUIL_RUE);   // dans la rue des Lilas aussi, quand Marco est dehors
  if (rueFace) e *= 1 - bascule;
  if (e <= .01) return;
  const seuil = (SEUIL_RUE - cam.y) * zoom;
  const debut = face ? 0 : seuil - 135 * zoom, fin = face ? vh * .35 : seuil + 15 * zoom;
  if (debut >= vh) return;
  const haut = Math.max(0, debut);
  cx.save();
  // temps couvert : les couleurs se ternissent, la lumière baisse (le soleil peint sur les images disparaît)
  const terne = cx.createLinearGradient(0, debut, 0, fin);
  terne.addColorStop(0, `rgba(128,128,128,${face ? .55 * e : 0})`); terne.addColorStop(1, `rgba(128,128,128,${(face ? .55 : .35) * e})`);
  cx.globalCompositeOperation = 'saturation'; cx.fillStyle = terne; cx.fillRect(0, haut, vw, vh - haut);
  cx.globalCompositeOperation = 'multiply';
  const gris = cx.createLinearGradient(0, debut, 0, fin);
  gris.addColorStop(0, face ? `rgba(112,124,146,${.75 * e})` : 'rgba(112,124,146,0)');
  gris.addColorStop(1, `rgba(150,160,178,${(face ? .55 : .5) * e})`);
  cx.fillStyle = gris; cx.fillRect(0, haut, vw, vh - haut);
  cx.globalCompositeOperation = 'source-over';
  // les gouttes : fines, pâles, en biais, sur toute la partie à ciel ouvert
  const t = ms / 1000, h = vh - haut;
  cx.strokeStyle = `rgba(206,216,232,${.32 * e})`; cx.lineWidth = 1.1; cx.beginPath();
  for (let i = 0; i < 120; i++) { const x = ((i * 97.3 + t * 130) % (vw + 60)) - 30, y = haut + ((i * 211.7 + t * 820) % (h + 40)) - 20; cx.moveTo(x, y); cx.lineTo(x - 4, y + 13); }
  cx.stroke(); cx.restore();
}
