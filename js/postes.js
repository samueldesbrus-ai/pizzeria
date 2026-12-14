'use strict';
// Postes de travail, chantiers, cartes pédagogiques
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

/* ---------------- postes ---------------- */
let quiPetrit = 0;
const capPlan = () => R.stockPlan + (a_('cuisine2') ? 2 : 0);
// Chaque plan de travail garde ses pâtons : ce qu'on pétrit au second plan reste au second plan.
const patons = k => (PREPARATION[k] && PREPARATION[k].stock) || PLAN.stock;
const capPatons = k => k === 'annexe' ? R.stockPlan : capPlan();
const tousPatons = () => PLAN.stock.length + (a_('cuisine2') ? (ANNEXE.stock ||= []).length : 0);
// Un four sans pizzaiolo attitré : Marco peut le charger lui-même.
const fourLibrePourMarco = () => (!S.pizzaiolo && FOUR.dedans.length < capacite('four')) || (a_('fourAnnexe') && !a_('lino') && FOUR_ANNEXE.dedans.length < capacite('fourAnnexe'));
// D'où un pizzaiolo prend ses pâtons : Lino d'abord au second plan, Rosa ou Enzo d'abord au plan principal.
function sourcePatons(a) {
  const ordre = secondFour(a) ? ['annexe', 'plan'] : ['plan', 'annexe'];
  return ordre.find(k => zoneActive(k) && patons(k).length && (k === ordre[0] || patons(k).length >= 2 || !(k === 'annexe' ? a_('lino') : S.pizzaiolo))) || null;
}
// Lino porte ses pizzas jusqu'à la passe (côté cuisine de la planche), il ne les fait pas apparaître de loin.
const DEPOT_PASSE = { x: 262, y: 472 };
function commandePour(a, disponible) {
  let choix = null;
  for (const c of clients) {
    if (c.etat !== 'attend' || (c.reserve && c.reserve !== a) || !disponible(c.commande)) continue;
    if (!choix || c.attente > choix.attente) choix = c;
  }
  return choix;
}
function libereCommande(c) {
  if (c.reserve) { c.reserve.client = null; c.reserve.butService = null; }
  c.reserve = null;
}
function reserveCommande(c, a) {
  if (a.client && a.client !== c) libereCommande(a.client);
  c.reserve = a;
  a.client = c;
}
const occupe = (sp, a) => [heros, ...equipe].some(b => b !== a && dist(b, sp) < 24);
function posteLibre(nom, a) { return POSTES[nom].find(sp => !occupe(sp, a)) || POSTES[nom][0]; }
function travaille(a, dt) {
  if (RESTAURANT === 'trattoria' && typeof etapeFornace === 'function' && etapeFornace() !== 'ouverte') return;   // visite/travaux : on ne pétrit pas avant l'inauguration
  const r = role(a);
  if (a.travail === 'enfourne') { a.tTravail += dt; if (a.tTravail > R.enfourner) a.travail = null; return; }
  a.travail = null;
  const p = a.poste;
  if (PREPARATION[p] && a.tient?.k === 'pate' && a.rendPaton && RESTAURANT !== 'trattoria') { patons(p).push(a.tient.r); a.tient = null; a.rendPaton = false; return; }
  if (PREPARATION[p] && !a.tient) {
    const station = PREPARATION[p];
    const stock = RESTAURANT === 'trattoria' ? PLAN.stock : patons(p);
    const prend = stock.length && (r.prendPate || (a === heros && RESTAURANT !== 'trattoria' && (fourLibrePourMarco() || stock.length >= capPatons(p))));
    if (prend) { a.tient = { k: 'pate', r: stock.shift() }; marque('pate'); }
    else if (r.petrit && stock.length < capPatons(p) && !(a === heros && (RESTAURANT === 'trattoria' ? IN.x || IN.y : heros.bouge && !heros.bute))) {
      if (!station.recette) station.recette = prochaineRecette() || (a === heros ? carteActive()[0] : null);
      if (!station.recette) return;
      a.travail = 'petrit'; quiPetrit++;
      station.prog += dt / (RECETTES[station.recette].pate * r.petrir);
      if (station.prog >= 1) {
        const recette = station.recette;
        station.prog = 0; station.recette = null;
        stock.push(recette);
        marque('petri');
      }
    }
  }
  if (FOURS[p]) {
    const four = FOURS[p];
    const pret = four.dedans.findIndex(q => q.t >= RECETTES[q.r].four);
    if (a.tient && a.tient.k === 'pate') {
      // four plein avec une pizza prête : elle part sur la passe et la nouvelle entre
      const passeAPortee = p === 'four' || RESTAURANT === 'trattoria';
      if (passeAPortee && four.dedans.length >= capacite(p) && pret >= 0 && FOUR.passe.length < R.passe) FOUR.passe.push({ r: four.dedans.splice(pret, 1)[0].r, t: 0 });
      if (four.dedans.length < capacite(p)) {
        four.dedans.push({ t: 0, r: a.tient.r }); a.tient = null; a.travail = 'enfourne'; a.tTravail = 0; son('decouverte', .25); marque('enfourne'); carte('four');
        return;
      }
    }
    if (!a.tient && r.sort) {
      const c = metier(a) === 'serveuse' ? commandePour(a, k => four.dedans.some(q => q.r === k && q.t >= RECETTES[k].four)) : null;
      const demande = a === heros && RESTAURANT === 'trattoria'
        ? commandePour(null, k => four.dedans.some(q => q.r === k && q.t >= RECETTES[k].four)) : null;
      const i = c || demande ? four.dedans.findIndex(q => q.r === (c || demande).commande && q.t >= RECETTES[q.r].four)
        : metier(a) === 'serveuse' ? -1 : pret;
      if (i >= 0) {
        const q = four.dedans.splice(i, 1)[0];
        if (r.prendPate && (p === 'four' || RESTAURANT === 'trattoria') && FOUR.passe.length < R.passe) FOUR.passe.push({ r: q.r, t: 0 });
        else {
          a.tient = { k: 'pizza', r: q.r, parfaite: q.t >= RECETTES[q.r].four + 4 && q.t <= RECETTES[q.r].four + 6 };
          if (c || demande) reserveCommande(c || demande, a);
          marque('sortie');
        }
      }
    }
    if ((p === 'four' || RESTAURANT === 'trattoria') && a.tient && a.tient.k === 'pizza' && (r.prendPate || (a.nom === 'marco' && RESTAURANT !== 'trattoria' && aUneServeuse())) && FOUR.passe.length < R.passe) { FOUR.passe.push({ r: a.tient.r, t: 0 }); a.tient = null; son('piece', .2); }
  }
  if (RESTAURANT !== 'trattoria' && p === 'passe' && a === heros && a.tient && a.tient.k === 'pizza' && aUneServeuse() && FOUR.passe.length < R.passe) { FOUR.passe.push({ r: a.tient.r, t: 0 }); a.tient = null; son('piece', .2); }
  if (FOURS[p] || p === 'passe') {
    if (!a.tient && r.sert && FOUR.passe.length && !(RESTAURANT === 'trattoria' && a === heros)) {   // prendre sur la passe une pizza qu'un client attend
      const c = commandePour(a, k => FOUR.passe.some(p => p.r === k));
      if (c) {
        const i = FOUR.passe.findIndex(p => p.r === c.commande);
        a.tient = { k: 'pizza', r: FOUR.passe.splice(i, 1)[0].r };
        reserveCommande(c, a);   // y compris Marco : la serveuse ne prend plus le même client
      }
    }
  }
  if (p === 'caisse' && r.encaisse && FILE[0] && FILE[0].etat === 'file' && (!CAISSE.par || CAISSE.par === a) && !(a === heros && heros.bouge && !heros.bute)) {
    CAISSE.par = a; a.travail = 'encaisse'; FILE[0].t += dt; if (FILE[0].t >= tEncaissement(a)) paye(FILE[0]); return;
  }
  if (CAISSE.par === a) CAISSE.par = null;
}
function distanceTable(a, t) {
  const e = empreinte(t.m);
  return Math.hypot(Math.max(e.x0 - a.x, 0, a.x - e.x1), Math.max(e.y0 - a.y, 0, a.y - e.y1));
}
function clientAServir(a) {
  if (a.tient?.k !== 'pizza' || !role(a).sert) return null;
  let choix = null, distance = Infinity;
  for (const c of a.client ? [a.client] : clients) {
    if (c.etat !== 'attend' || c.commande !== a.tient.r || (c.reserve && c.reserve !== a)) continue;   // Marco réserve comme les autres (sprint 1A)
    const t = c.place.table;
    const atteint = RESTAURANT === 'trattoria' ? distanceTable(a, t) <= 64 &&
      !COMPTOIRS_LILAS.some(o => {
        const cible = empreinte(t.m);
        const x = Math.max(cible.x0, Math.min(cible.x1, a.x));
        const y = Math.max(cible.y0, Math.min(cible.y1, a.y));
        return [.25, .5, .75].some(f => dans(o, a.x + (x - a.x) * f, a.y + (y - a.y) * f));
      }) : dist(a, { x: t.x, y: t.y - 50 }) < 165;
    const d = dist(a, c.place);
    if (atteint && d < distance) { choix = c; distance = d; }
  }
  return choix;
}
function servir(a) {
  const c = clientAServir(a);
  if (!c) return false;
  if (laisseTomber(a, c)) return true;   // Yvette (js/candidats.js)
  a.tient = null; sert(c, a); return true;
}
function serviceTrattoria() {
  if (heros.y >= SEUIL_RUE || servir(heros)) return;
  if (dansZone('passe', heros)) {
    if (heros.tient?.k === 'pizza' && FOUR.passe.length < R.passe &&
        !commandePour(null, k => k === heros.tient.r)) {
      FOUR.passe.push({ r: heros.tient.r, t: 0 });
      heros.tient = null;
    } else if (!heros.tient) {
      const demande = commandePour(null, k => FOUR.passe.some(p => p.r === k));
      if (demande) {
        const i = FOUR.passe.findIndex(p => p.r === demande.commande);
        heros.tient = { k: 'pizza', r: FOUR.passe.splice(i, 1)[0].r };
        reserveCommande(demande, heros);
      }
    }
  }
  if (!heros.tient && PLAN.stock.length && [REMISE_COMMIS, RETRAIT_CUISINE].some(p => dist(heros, p) < 42)) {
    const demande = commandePour(null, k => PLAN.stock.includes(k));
    const i = Math.max(0, PLAN.stock.indexOf(demande?.commande));
    heros.tient = { k: 'pate', r: PLAN.stock.splice(i, 1)[0] };
    marque('pate');
  }
}
const marque = e => { if (!S.vus[e]) { S.vus[e] = 1; sauve(); if (e === 'encaisse') { try { navigator.storage?.persist?.(); } catch (err) {} annonce(`${meteoAnnonce()[0].toUpperCase()}${meteoAnnonce().slice(1)}. La journée commence.`); } } };
function sert(c, a) {
  c.servi = a?.nom; c.etat = 'mange'; c.t = 0;
  if (a?.tient?.parfaite) {   // cuisson parfaite : série visible, petit pourboire garanti
    S.serieParfaites = (S.serieParfaites || 0) + 1; c.parfaite = true;
    effets.push({ type: 'texte', txt: S.serieParfaites > 1 ? `Parfaite ! ×${S.serieParfaites}` : 'Parfaite !', x: c.place.x, y: c.place.y - 150, t: 0 });
    son('ding', .35);
  } else if (a === heros) S.serieParfaites = 0;
  libereCommande(c); marque('servi');
  servicePremierClient(c);
  if (a === heros && (!conversation || conversation.client === c)) parleTable(c, true, MOTS_CUISSON);
  effets.push({ type: 'eclat', x: c.x, y: c.y - 60, t: 0, petit: 1 });
}
function paye(c) {
  if (c.sansSou) { noteClient(c, false); return payeSansSou(c); }
  const rec = RECETTES[c.commande], gout = (GOUTS[c.nom] || []).includes(c.commande) ? .5 : 0;
  const n = arrondiF(prixDe(c.commande) + facteurPourboire() * (gout + R.pourboireMax * Math.max(0, 1 - c.attente / R.patienceTable) * reputation() + MOD.pourboire + (c.accueilli ? .5 : 0) + (c.touriste ? 1 : 0) + (c.servi === 'lucia' ? .5 : 0) + (equipe.some(e => e.nom === 'josette') ? .25 : 0) + bonusQualite(c)));   // Vito +10 %, Mireille −10 % (js/candidats.js)
  bilanClient(c, false);
  S.argent += n; noteServi(n); (S.compteurs ||= {}).encaissements = (S.compteurs.encaissements || 0) + 1; son('caisse', .45); vibre(12);   // le geste réussi « claque » (Android) voleePieces(CAISSE.x, CAISSE.y - 100, n >= 4 ? 4 : 3);
  if (RESTAURANT === 'trattoria') {
    const histoire = histoireMarco();
    histoire.repas++;
    if (histoire.quai?.phase === 'termine' && histoire.quai.couvertsRestants > 0) histoire.quai.couvertsRestants--;
    if (histoire.commandes > 0) {
      histoire.commandes--;
      S.argent += .5;
      effets.push({ type: 'texte', txt: '+0,50 F · épicerie', x: CAISSE.x + 45, y: CAISSE.y - 175, t: 0 });
    }
    sauve();
  }
  effets.push({ type: 'texte', txt: '+' + francs(n), x: CAISSE.x, y: CAISSE.y - 140, t: 0 });
  argentEl.classList.add('bump'); setTimeout(() => argentEl.classList.remove('bump'), 140);
  CAISSE.par = null; c.etat = 'sort'; sortie(c);
  if (!S.vus.encaisse) {
    marque('encaisse');
    btnCarnet.classList.remove('cache');
    if (!premierEncaissement()) setTimeout(() => carte('carnet'), 600);   // première minute : la carte du carnet attend l'objectif (js/ouverture.js)
  }
}

/* ---------------- chantiers : ce qu'on a posé et qu'on paie en restant dessus ---------------- */
function modeleMinimum(m) {
  if (m.type !== 'table' || (m.modele && m.modele !== 'formica')) return m.modele;
  if (RESTAURANT === 'trattoria') return 'lilas2';
  if (a_('renovation')) return 'bistrot';
  return m.modele;
}

function finChantier(ch) {
  S.chantiers = S.chantiers.filter(c => c !== ch);
  S.meubles.push({ type: ch.type, modele: modeleMinimum({ type: ch.type, modele: ch.modele }), x: ch.x, y: ch.y, cout: ch.cout }); rebatir();
  son('construit', .7); effets.push({ type: 'eclat', x: ch.x, y: ch.y - 40, t: 0 });
  const it = itemMeuble(ch); if (it?.rep) carte('deco'); if (it?.id === 'ardoise') carte('ardoise');
  sauve();
}

/* ---------------- cartes pédagogiques (une fois chacune) ---------------- */
const CARTES = {
  intro: { sur: 'Paris, 1964', titre: 'Pizzeria del Spaghetti de la Mamma Mia Calzone', perso: 'marco',
    texte: 'Marco arrive de Naples avec la recette de sa mamma, trois sous, et un départ précipité dont il ne parle à personne. Son boui-boui : une planche, un vieux four, une table. Ce midi, son premier client est déjà à table et sa Margherita cuit !' },
  four: { sur: 'Attention', titre: 'Le four', texte: 'Sors vite la pizza prête : quelques secondes de trop et elle brûle. Une nouvelle pâte enfournée pousse la pizza prête sur le passe-plat. Inutile de t’arrêter : touche le four, le plan ou la planche en passant.' },
  carnet: { sur: 'Ta maison, tes choix', titre: 'Le carnet du patron', texte: () => (premiereMinute() || S.ouverture === 'fini' && nb('table') < 2 ? 'De quoi payer une 2e table : deux clients de plus à la fois ! ' : '') + 'Tout ce que tu peux acheter est dans le carnet, en bas à droite : tables, déco, personnel, matériel, pizzas, travaux. Ce que tu poses devient une case dorée : arrête-toi dessus pour payer.' },
  deco: { sur: 'Déco', titre: 'La réputation monte', texte: 'Une salle accueillante attire plus de clients, qui laissent de meilleurs pourboires.' },
  ardoise: { sur: 'Dehors', titre: 'L’ardoise attire les passants', texte: 'Les clients arrivent plus souvent. Tu peux sortir sur le trottoir par la porte.' },
  pizzaiolo: { sur: 'Embauche', titre: 'Choisis ton pizzaiolo', texte: 'Il tient le four : il enfourne tes pâtes et pose les pizzas cuites sur la passe. Enzo est rapide mais tête en l’air ; Rosa est plus lente mais ne laisse rien brûler.' },
  serveuse: { sur: 'Embauche', titre: 'Choisis une serveuse', texte: 'Elle prend les pizzas sur la passe, sert et encaisse quand elle a le temps. Giulia file comme une Vespa mais rêvasse ; Lucia est lente et élégante, ses clients laissent plus ; Paulette fait rire toute la salle, qui patiente mieux.' },
  commis: { sur: 'Embauche', titre: 'Choisis ton commis', texte: 'Il pétrit la pâte toute la journée. Toni est lent mais sérieux ; Momo est rapide mais blague avec tout le monde.' },
  caissier: { sur: 'Embauche', titre: 'Choisis ta caisse', texte: 'Te voilà patron ! Monsieur Albert encaisse vite ; Madame Josette est lente mais arrondit toujours à son avantage (+25 centimes par client).' },
  recette: { sur: 'Nouvelle pizza', titre: 'La carte s’allonge', texte: 'Chaque client a ses pizzas préférées : plus ta carte lui plaît, plus il revient et laisse de pourboire. Mais chaque recette a son temps de pâte et de four. Tu peux retirer une pizza de la carte quand tu veux.' },
  cloison: { sur: 'Travaux', titre: 'La boutique voisine est à toi', texte: 'Le mur est ouvert. Tu peux meubler la pièce à droite et rénover la salle plus tard dans le carnet.' },
  cuisine2: { sur: 'Travaux', titre: 'La cuisine s’ouvre', texte: 'Les deux plans de travail partagent le stock de pâte. Dans Matériel, tu peux déplacer chaque poste et installer un second four.' },
  brule: { sur: 'Oh non', titre: 'Pizza brûlée', texte: 'Elle est restée trop longtemps dans le four. On en refait une. Un pizzaiolo t’éviterait ça.' },
  fache: { sur: 'Oh là là', titre: 'Un client est parti', texte: 'Il a trop attendu. Tu perds seulement sa commande.' },
  quartier: { sur: 'Le lendemain matin', titre: 'On frappe à la porte', perso: 'dame',
    texte: 'Madame Rose, la fleuriste d’en face : « Alors c’est vous, le Napolitain ? Toute la rue des Lilas parle de votre four. Giuseppe a des tomates qui sentent le soleil. » Sors par la porte : la rue t’attend.' },
};
const carteEl = document.getElementById('carte'); let enPause = false; const fileCartes = [];
const CARTES_URGENTES = new Set(['bilan', 'choixPaye', 'confirmAchat', 'encart', 'fleuriste',
  'pizzaiolo', 'serveuse', 'commis', 'caissier', 'credit']);   // les choix que le joueur vient de demander (embauche, crédit) ne se diffèrent jamais : sinon le Carnet se ferme et rien ne s'ouvre
const fileCartesDifferees = [];
function carte(id, choix, force) {
  if (S.vus['c_' + id] && !force) return;
  S.vus['c_' + id] = 1; sauve();
  // Sprint 2 : aucune carte narrative en plein service ; elle attend la fin du coup de feu.
  if (!CARTES_URGENTES.has(id) && typeof enServiceRepas === 'function' && enServiceRepas() && clients.some(c => c.etat === 'attend' || c.etat === 'entre')) {
    if (fileCartesDifferees.length < 3) fileCartesDifferees.push({ id, choix });
    return;
  }
  fileCartes.push({ id, choix }); if (!carteEl.classList.contains('ouverte')) montreCarte();
}
function libereCartesDifferees() {
  if (!fileCartesDifferees.length || carteEl.classList.contains('ouverte')) return;
  fileCartes.push(...fileCartesDifferees.splice(0)); montreCarte();
}
function dessinePerso(pc, nom) {
  const g = pc.getContext('2d'), m = META.persos[nom]; g.clearRect(0, 0, pc.width, pc.height);
  if (PARISIENS[nom]) {
    const [x, y, w, h] = PARISIENS[nom].debout.face;
    const s = Math.min(pc.width / w, pc.height / h);
    g.drawImage(IMG[PARISIENS[nom].img || 'clients-paris'], x, y, w, h, (pc.width - w * s) / 2, pc.height - h * s, w * s, h * s);
    return;
  }
  if (!m || !IMG[nom]) return;
  const s = Math.min(pc.width / m.w, pc.height / m.h); g.drawImage(IMG[nom], 0, 0, m.w, m.h, (pc.width - m.w * s) / 2, pc.height - m.h * s, m.w * s, m.h * s);
}
let pauseManuelle = false;
function majPause() {
  enPause = pauseManuelle || carteEl.classList.contains('ouverte') || carnetOuvert || !!pose;
  const b = document.getElementById('pause-badge'); if (b) b.hidden = !enPause;
}
function montreCarte() {
  const f = fileCartes.shift(); if (!f) { majPause(); return; }
  const c = CARTES[f.id];
  carteEl.querySelector('.sur').textContent = c.sur; carteEl.querySelector('h2').textContent = c.titre; carteEl.querySelector('p').textContent = typeof c.texte === 'function' ? c.texte() : c.texte;
  carteEl.classList.toggle('ellipse', c.classe === 'ellipse');   // une ellipse de saison : le mois en grand (js/saisons.js)
  carteEl.querySelector('.extra')?.remove();   // un contenu en plus (la liste de qui payer, js/maisons.js)
  if (c.contenu) { const x = document.createElement('div'); x.className = 'extra'; carteEl.querySelector('.boutons').before(x); c.contenu(x); }
  const pc = carteEl.querySelector('canvas'); pc.style.display = c.perso ? 'block' : 'none'; if (c.perso) dessinePerso(pc, c.perso);
  const boutons = carteEl.querySelector('.boutons'); boutons.innerHTML = '';
  for (const o of f.choix || [{ txt: 'C’est parti !' }]) {
    const b = document.createElement('button');
    if (o.perso) { const p = document.createElement('canvas'); p.width = 150; p.height = 180; dessinePerso(p, o.perso); b.appendChild(p); }
    b.appendChild(document.createTextNode(o.txt)); b.onclick = () => { o.act && o.act(); fermeCarte(); }; boutons.appendChild(b);
  }
  boutons.classList.toggle('choix', !!f.choix); boutons.classList.toggle('nombreux', (f.choix?.length || 0) > 3); carteEl.classList.add('ouverte');
  boutons.querySelector('button')?.focus({ preventScroll: true });
  majPause(); son('carte', .4);
  if (PILOTE) setTimeout(() => boutons.querySelector('button').click(), 50);
}
function fermeCarte() { carteEl.classList.remove('ouverte'); initSon(); montreCarte(); }
