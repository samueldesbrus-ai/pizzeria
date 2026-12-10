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
  touristes: { poids: 1, ok: () => true,
    debut(e) { e.dur = 40; e.vagues = 0; prochaineArrivee = .5; annonce('Un car de touristes s’arrête devant ta pizzeria !'); } },
  chat: { poids: 1.2, ok: () => true,
    debut(e) { e.dur = 60; chat = { x: bordDeRue(quartierPret() && versBordProche()), y: 1885, etat: 'entre', t: 0, pas: 0, vole: null }; chat.chemin = [{ x: PORTE.x, y: 1885 }, ...trajet({ x: PORTE.x, y: 1872 }, { x: 353, y: 662 })]; annonce('Un chat de gouttière s’est faufilé… surveille la passe !'); },
    fin() { chat = null; } },
  accordeon: { poids: 1, ok: () => true,
    debut(e) { e.dur = 999; musicien = { x: bordDeRue(!quartierPret() || versBordProche()), y: 1880, etat: 'arrive', t: 0, pas: 0, dir: 2 }; } ,
    fin() { musicien = null; arreteMusique(); } },
  pluie: { poids: 1, ok: () => true,
    debut(e) { e.dur = 70; MOD.arrivee = 1.7; MOD.ardoise = 0; pluieSon(true); annonce('Averse sur Paris ! Les passants viennent s’abriter chez toi.'); },
    fin() { MOD.arrivee = 1; MOD.ardoise = 1; pluieSon(false); } },
  sanssou: { poids: 1, ok: () => clients.some(c => c.etat === 'attend' || c.etat === 'mange'),
    debut(e) { e.dur = 120; const c = clients.find(c => c.etat === 'mange') || clients.find(c => c.etat === 'attend'); c.sansSou = true; e.client = c; } },
  lettre: { poids: .8, ok: () => secretsTrouves() < SECRETS.length,
    debut(e) { e.dur = 1; lettreDeNaples(); } },
};
function lanceEvt(id) {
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
    prochainEvt -= dt; if (prochainEvt > 0) return;
    if (forceEvt) { if (EVENEMENTS[forceEvt].ok()) { const f = forceEvt; forceEvt = null; return lanceEvt(f); } prochainEvt = 2; return; }
    const ids = Object.keys(EVENEMENTS).filter(k => k !== dernierEvt && EVENEMENTS[k].ok());
    let r = Math.random() * ids.reduce((s, k) => s + EVENEMENTS[k].poids, 0);
    for (const k of ids) { r -= EVENEMENTS[k].poids; if (r <= 0) { lanceEvt(k); break; } }
    return;
  }
  const e = EVT; e.t += dt;
  if (e.id === 'touristes') {
    if (prochaineArrivee > 2.5) prochaineArrivee = 1.2 + Math.random() * 1.5;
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
  if (EVT.id === 'touristes' && EVT.t < EVT.dur) { c.touriste = true; const k = carteActive().includes('margherita') ? 'margherita' : carteActive()[0]; c.commande = k; }
  if (EVT.id === 'critique' && !EVT.client && EVT.t > 8) { c.critique = true; EVT.client = c; }
}
// le moment où le client paie (ou part fâché)
function noteClient(c, fache) {
  const attente = c.attente / R.patienceTable + (c.tf || 0) / (2 * R.patienceFile);
  const avis = fache ? -.45 : Math.max(-.25, .16 + (c.accueilli ? .29 : 0) - .55 * attente);
  S.noteAccueil = (S.noteAccueil || 0) * .8 + avis * .2;
}
function bilanClient(c, fache) {
  noteClient(c, fache);
  if (c.critique) {
    if (fache) { repTemp = { v: -.3, t: 180 }; CARTES.critique = { sur: 'Le Petit Parisien', titre: '« À fuir. »', perso: c.nom, texte: `C’était lui, le critique ! Il est reparti sans manger. L’article fait du bruit : moins de monde pendant quelque temps.` }; }
    else if (c.attente < 25) { S.bonusRep = (S.bonusRep || 0) + .2; CARTES.critique = { sur: 'Le Petit Parisien', titre: `« La meilleure ${RECETTES[c.commande].nom.toLowerCase()} de la rive gauche »`, perso: c.nom, texte: 'C’était lui, le critique ! Servi vite et bien : l’article fait venir tout Paris. Réputation +0,2 pour de bon.' }; son('niveau', .5); }
    else CARTES.critique = { sur: 'Le Petit Parisien', titre: '« Correct, sans plus. »', perso: c.nom, texte: 'C’était lui, le critique ! Il a trouvé l’attente longue. Pas de quoi s’affoler… la prochaine fois, peut-être.' };
    carte('critique', null, true);
  }
}
function payeSansSou(c) {
  CAISSE.par = null; const i = FILE.indexOf(c); if (i >= 0) FILE.splice(i, 1); FILE.forEach((d, k) => { d.chemin = trajet(d, slotFile(k)); d.etat = 'vers_caisse'; });
  CARTES.sanssou = { sur: 'Embarras', titre: 'Il n’a pas un sou', perso: c.nom, texte: 'Il fouille ses poches, rougit… vides. « Je peux faire la plonge, patron ? »' };
  carte('sanssou', [
    { txt: 'La plonge !', act: () => { clients = clients.filter(x => x !== c); const a = embauche(c.nom, c.x, c.y); a.role = { petrit: 1, v: 210, petrir: 1.3, aide: 1 }; a.label = 'Plonge'; a.fin = 30; annonce('Il pétrit la pâte pour payer sa pizza.'); } },
    { txt: 'Laisse filer', act: () => { c.etat = 'sort'; sortie(c); S.bonusRep = (S.bonusRep || 0) + .05; annonce('Tout le quartier parle de ta générosité. ★ +0,05'); } }], true);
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
  if (IMG.chat) {
    const f = Math.floor(ms / 110) % 4;
    ombre(c.x, c.y, 16);
    if (c.etat === 'guette') perso('chat', c.x, c.y, 8, Math.min(3, Math.floor(c.t / 1.2)) );
    else if (c.vole) { const g = c.dir >= 5 && c.dir <= 7; (g ? persoMiroir : perso)('chat', c.x, c.y, 9, f); }
    else perso('chat', c.x, c.y, c.dir || 0, c.bouge ? 1 + f % 3 : 0);
    if (c.etat === 'guette' && Math.sin(ms / 500) > .6) texte('Miaou', c.x, c.y - 70, 20, '#4a2a18');
    return;
  }
  const t = ms / 1000, assis = c.etat === 'guette', d = c.dir === undefined ? 1 : (c.dir >= 1 && c.dir <= 3 ? 1 : c.dir >= 5 && c.dir <= 7 ? -1 : 1);
  cx.save(); cx.translate(c.x, c.y); cx.scale(d * .8, .8);
  ombre(0, 0, 26);
  const col = '#d9822b', fonce = '#9a4f17', jambe = c.bouge ? Math.sin(t * 22) * 6 : 0;
  cx.strokeStyle = '#4a2a18'; cx.lineWidth = 3; cx.lineJoin = 'round';
  // queue
  cx.beginPath(); cx.moveTo(-22, assis ? -12 : -26); cx.quadraticCurveTo(-46, assis ? -8 : -50 + Math.sin(t * 4) * 6, -38, assis ? -34 : -62); cx.lineWidth = 9; cx.strokeStyle = '#4a2a18'; cx.stroke(); cx.lineWidth = 5; cx.strokeStyle = col; cx.stroke();
  cx.lineWidth = 3; cx.strokeStyle = '#4a2a18'; cx.fillStyle = col;
  if (!assis) for (const [px, s] of [[-14, 1], [14, -1]]) { cx.beginPath(); cx.rect(px - 4 + jambe * s, -16, 8, 16); cx.fill(); cx.stroke(); }
  // corps
  cx.beginPath(); assis ? cx.ellipse(-4, -22, 20, 22, 0, 0, Math.PI * 2) : cx.ellipse(0, -28, 28, 15, 0, 0, Math.PI * 2); cx.fill(); cx.stroke();
  cx.strokeStyle = fonce; for (let i = -1; i <= 1; i++) { cx.beginPath(); cx.moveTo(i * 9 - 3, assis ? -40 : -42); cx.lineTo(i * 9 + 1, assis ? -30 : -32); cx.stroke(); }
  // tête
  const hx = assis ? 6 : 24, hy = assis ? -50 : -40;
  cx.strokeStyle = '#4a2a18'; cx.fillStyle = col;
  cx.beginPath(); cx.moveTo(hx - 13, hy - 6); cx.lineTo(hx - 10, hy - 24); cx.lineTo(hx - 1, hy - 12); cx.lineTo(hx + 6, hy - 24); cx.lineTo(hx + 12, hy - 6); cx.closePath(); cx.fill(); cx.stroke();
  cx.beginPath(); cx.arc(hx, hy, 14, 0, Math.PI * 2); cx.fill(); cx.stroke();
  cx.fillStyle = '#2a1a10'; cx.beginPath(); cx.arc(hx + 2, hy - 2, 2.4, 0, Math.PI * 2); cx.arc(hx + 9, hy - 2, 2.4, 0, Math.PI * 2); cx.fill();
  cx.fillStyle = '#e88a8a'; cx.beginPath(); cx.arc(hx + 7, hy + 4, 2, 0, Math.PI * 2); cx.fill();
  if (c.vole) pizzaIcone(cx, hx + 16, hy + 8, 11, c.vole);
  cx.restore();
  if (assis && Math.sin(t * 2) > .6) texte('Miaou', c.x, c.y - 90, 20, '#4a2a18');
}

// l'accordéoniste : il joue sur le trottoir ; offre-lui une part et il joue pour ta salle
function majMusicien(dt) {
  const m = musicien; m.t += dt;
  const v = 150;
  if (m.etat === 'arrive') { if (marche(m, { x: 610, y: 1880 }, v, dt)) { m.etat = 'joue_dehors'; m.t = 0; m.dir = 0; musique(true);
    CARTES.accordeon = { sur: 'Sur le trottoir', titre: 'L’accordéoniste', perso: 'accordeoniste', texte: 'Un accordéoniste s’installe devant ta porte et attaque une tarentelle. « Une petite part pour l’artiste, patron ? »' };
    carte('accordeon', [
      { txt: 'Une part (5 F)', act: () => { S.argent = Math.max(0, S.argent - 5); m.etat = 'entre'; m.chemin = [{ x: PORTE.x, y: 1872 }, ...trajet({ x: PORTE.x, y: 1872 }, { x: 175, y: 1380 })]; annonce('Il joue pour ta salle : les clients patientent et donnent plus.'); } },
      { txt: 'Pas aujourd’hui', act: () => { m.etat = 'boude'; m.t = 0; musique(false); musique(true, true); MOD.patience = .9; annonce('Il boude… et joue faux exprès.'); } }], true); } }
  else if (m.etat === 'entre') { m.bouge = false; while (m.chemin && m.chemin.length) { if (!marche(m, m.chemin[0], v, dt)) break; m.chemin.shift(); } if (!m.chemin.length) { m.etat = 'joue'; m.t = 0; m.dir = 0; MOD.patience = 1.5; MOD.pourboire = 1; } }
  else if (m.etat === 'joue' && m.t > 90) { m.etat = 'part'; MOD.patience = 1; MOD.pourboire = 0; musique(false); m.chemin = [...trajet(m, { x: PORTE.x, y: 1860 }), { x: bordDeRue(!quartierPret() || versBordProche()), y: 1885 }]; }
  else if (m.etat === 'boude' && m.t > 20) { m.etat = 'part'; MOD.patience = 1; musique(false); m.chemin = [{ x: bordDeRue(!quartierPret() || versBordProche()), y: 1885 }]; }
  else if (m.etat === 'part') { m.bouge = false; while (m.chemin && m.chemin.length) { if (!marche(m, m.chemin[0], v, dt)) break; m.chemin.shift(); } if (!m.chemin.length) { musicien = null; MOD.patience = 1; MOD.pourboire = 0; } }
  if (m.etat === 'joue' || m.etat === 'joue_dehors' || m.etat === 'boude') { m.bouge = false; if (Math.random() < dt * 2.5) effets.push({ type: 'note', x: m.x + (Math.random() - .5) * 60, y: m.y - 150, t: 0, triste: m.etat === 'boude' }); }
}
function dessineMusicien(m) {
  if (IMG.accordeoniste) {
    ombre(m.x, m.y, 26);
    const joue = m.etat === 'joue' || m.etat === 'joue_dehors' || m.etat === 'boude';
    if (joue) perso('accordeoniste', m.x, m.y, 8, Math.floor(performance.now() / (m.etat === 'boude' ? 420 : 190)) % 4);
    else perso('accordeoniste', m.x, m.y, m.dir, m.bouge ? cadre(m) : 0);
    if (m.etat === 'boude') texte('Hmpf…', m.x, m.y - 175, 20, '#6b4a2b');
    return;
  }
  ombre(m.x, m.y, 26); perso('monsieur', m.x, m.y, m.dir, m.bouge ? cadre(m) : 0);
  if (m.dir === 0 || m.etat.startsWith('joue') || m.etat === 'boude') {   // l'accordéon, en attendant sa planche
    const s = Math.sin(performance.now() / (m.etat === 'boude' ? 400 : 160)) * 7;
    cx.fillStyle = '#c8342a'; cx.strokeStyle = '#4a2a18'; cx.lineWidth = 3;
    cx.fillRect(m.x - 34 - s / 2, m.y - 92, 22, 36); cx.strokeRect(m.x - 34 - s / 2, m.y - 92, 22, 36);
    cx.fillRect(m.x + 12 + s / 2, m.y - 92, 22, 36); cx.strokeRect(m.x + 12 + s / 2, m.y - 92, 22, 36);
    cx.fillStyle = '#f6ecd6'; cx.fillRect(m.x - 12 - s / 2, m.y - 88, 24 + s, 28); cx.strokeRect(m.x - 12 - s / 2, m.y - 88, 24 + s, 28);
    cx.strokeStyle = '#8a6a4a'; for (let i = 1; i < 4; i++) { const x = m.x - 12 - s / 2 + i * (24 + s) / 4; cx.beginPath(); cx.moveTo(x, m.y - 88); cx.lineTo(x, m.y - 60); cx.stroke(); }
  }
  if (m.etat === 'boude') texte('Hmpf…', m.x, m.y - 175, 20, '#6b4a2b');
}

// musique de l'accordéon : synthèse Web Audio (deux scies désaccordées, trémolo), une tarentelle en boucle
let MUS = null;
function musique(on, faux) {
  if (!on) { if (MUS) { MUS.stop = true; MUS.g.gain.setTargetAtTime(0, AC.currentTime, .3); } MUS = null; return; }
  if (!AC || MUS) return;
  const g = AC.createGain(); g.gain.value = 0; g.connect(AC.destination); g.gain.setTargetAtTime(faux ? .05 : .07, AC.currentTime, .4);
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
  s.connect(f); f.connect(g); g.connect(AC.destination); s.start(); PLUIE = { s, g };
}
function dessinePluie(ms) {   // en coordonnées d'écran
  const e = EVT && EVT.id === 'pluie' ? Math.min(1, EVT.t / 3, (EVT.dur - EVT.t) / 3) : 0; if (e <= 0) return;
  const seuil = (SEUIL_RUE - cam.y) * zoom;
  const debut = seuil - 135 * zoom, fin = seuil + 15 * zoom;
  if (debut >= vh) return;
  const voile = (r, g, b, opacite) => {
    const degradé = cx.createLinearGradient(0, debut, 0, fin);
    degradé.addColorStop(0, `rgba(${r},${g},${b},0)`);
    degradé.addColorStop(1, `rgba(${r},${g},${b},${opacite * e})`);
    return degradé;
  };
  cx.save();
  cx.fillStyle = voile(40, 60, 90, .26);
  cx.fillRect(0, Math.max(0, debut), vw, vh - Math.max(0, debut));
  cx.strokeStyle = voile(215, 228, 248, .7);
  cx.lineWidth = 2; cx.beginPath();
  const t = ms / 1000;
  for (let i = 0; i < 130; i++) { const x = ((i * 97.3 + t * 140) % (vw + 60)) - 30, y = ((i * 211.7 + t * 900) % (vh + 40)) - 20; cx.moveTo(x, y); cx.lineTo(x - 5, y + 18); }
  cx.stroke(); cx.restore();
}
