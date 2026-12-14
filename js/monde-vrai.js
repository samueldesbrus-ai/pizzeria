'use strict';
/* Le monde dit vrai (sprint 1A, notes de Samuel du 14 déc.) : moteur de répliques
   contextuelles sur la banque de 584 lignes (a/repliques.json). Une réplique n'est
   éligible que si TOUTES ses conditions sont vraies dans l'état réel : table citée
   = table occupée dans cet état, météo citée = météo dessinée, genre garanti.
   Mieux vaut se taire que mentir. Chargé après js/paroles.js, il enveloppe les
   fonctions de parole existantes sans les remplacer : les fils d'histoire restent. */

// ---------------- météo visible : on ne parle que de ce qui se voit ----------------
function neigeDuJour() {   // décision Samuel : voile blanc + chute + traces, déc.–janv.
  const m = dateDuJour().getMonth();
  return (m === 11 || m === 0) && meteoDuJour() !== 'chaleur';
}
function meteoVisible() {
  if (neigeDuJour()) return 'neige';
  return meteoDuJour();   // la pluie du jour est dessinée (js/evenements.js, dessinePluie)
}
function dessineNeige(ms) {
  if (!neigeDuJour()) return;
  const face = (typeof rueFaceActive === 'function' && rueFaceActive()) || heros.y >= SEUIL_RUE;
  const seuil = (SEUIL_RUE - cam.y) * zoom;
  const haut = face ? 0 : Math.max(0, seuil - 120 * zoom);
  if (haut >= vh) return;
  const t = ms / 1000, h = vh - haut;
  cx.save();
  cx.fillStyle = 'rgba(240,244,250,.16)'; cx.fillRect(0, haut, vw, h);   // le voile
  cx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 90; i++) {
    const x = ((i * 83.7 + Math.sin(t * .7 + i) * 22 + t * 18) % (vw + 40)) - 20;
    const y = haut + ((i * 173.3 + t * (46 + (i % 5) * 9)) % (h + 30)) - 15;
    cx.beginPath(); cx.arc(x, y, 1.4 + (i % 3) * .7, 0, 7); cx.fill();
  }
  cx.restore();
}

// ---------------- moteur (fonctions pures, testées dans outils/tests-invariants.mjs) ----------------
function conditionVraie(attendu, valeur) {
  if (Array.isArray(attendu)) return attendu.includes(valeur);
  if (attendu && typeof attendu === 'object') {
    if (typeof valeur !== 'number') return false;
    if (attendu.min !== undefined && valeur < attendu.min) return false;
    if (attendu.max !== undefined && valeur > attendu.max) return false;
    return true;
  }
  return attendu === valeur;
}
const eligible = (r, ctx) => Object.entries(r.conditions || {}).every(([k, v]) =>
  k === 'moment' && v === 'journee' ? ctx.moment !== 'soir'   // la banque dit « journee », le contexte dit matin/service/calme : 43 lignes sinon mortes
  : conditionVraie(v, ctx[k]));
function remplitGabarit(texte, ctx) {
  let ok = true;
  const out = texte.replace(/\{(\w+)\}/g, (_, k) => {
    if (ctx[k] === undefined || ctx[k] === null) { ok = false; return ''; }
    return String(ctx[k]);
  });
  return ok ? out : null;
}
const historiqueRepliques = new Map();
function choisitReplique(banque, ctx, qui) {
  const jour = S.jour || 1, candidates = [];
  for (const r of banque) {
    if (r.qui && qui && r.qui !== qui && r.qui !== '*') continue;
    if (!eligible(r, ctx)) continue;
    const texte = remplitGabarit(r.texte, ctx);
    if (texte === null) continue;
    const deja = historiqueRepliques.get(r.id);
    if (deja && deja.jour === jour) continue;   // pas deux fois le même jour, qui que ce soit : la variété se voit
    candidates.push({ r, texte, score: Object.keys(r.conditions || {}).length * 10 + (r.poids || 1) });
  }
  if (!candidates.length) return null;
  candidates.sort((a, b) => b.score - a.score);
  const gardees = candidates.slice(0, Math.max(1, Math.ceil(candidates.length / 2)));
  const total = gardees.reduce((s, c) => s + c.score, 0);
  let tirage = Math.random() * total;
  for (const c of gardees) if ((tirage -= c.score) <= 0) { historiqueRepliques.set(c.r.id, { jour, qui }); return c.texte; }
  const d = gardees[gardees.length - 1];
  historiqueRepliques.set(d.r.id, { jour, qui });
  return d.texte;
}
let BANQUE_REPLIQUES = [];
fetch('a/repliques.json').then(r => r.ok ? r.json() : null).then(d => { if (d?.repliques) BANQUE_REPLIQUES = d.repliques; }).catch(() => {});

// ---------------- contexte réel ----------------
const GENRE_CLIENT = { dame: 'f', jeunefemme: 'f', mamie: 'f', secretaire: 'f', vendeuse: 'f', infirmiere: 'f', religieuse: 'f', anglaise: 'f', chanteuse: 'f', concierge: 'f' };
const GENRE_EQUIPE = { giulia: 'f', rosa: 'f', yvette: 'f', mireille: 'f', conchita: 'f', ginette: 'f', mado: 'f', josette: 'f', paulette: 'f', lucia: 'f' };
const numeroTable = t => TABLES.indexOf(t) + 1;   // numérotation stable : l'ordre des tables ne change pas en cours de partie
function occupantsDe(t) {
  const cs = t.places.map(p => p.client).filter(Boolean);
  if (!cs.length) return undefined;
  const g = cs.map(c => GENRE_CLIENT[c.nom] || 'm');
  if (cs.length >= 3) return 'famille';
  if (cs.length === 2) return g.includes('f') && g.includes('m') ? 'couple' : g[0] === 'f' ? 'deux_dames' : 'deux_messieurs';
  if (cs[0].nom === 'monsieur') return 'vieux_monsieur';
  return g[0] === 'f' ? 'seule_femme' : 'seul_homme';
}
function zoneTable(t) {   // PAS zoneDe : ce nom est celui des postes de Marco (js/base.js), l'écraser figeait le jeu
  if (t.m?.terrasse || t.y >= SEUIL_RUE - 200) return 'terrasse';
  const xs = TABLES.map(x => x.x), ys = TABLES.map(x => x.y);
  if (t.y <= Math.min(...ys) + 60) return 'fond';
  if (t.x >= Math.max(...xs) - 60) return 'fenetre';
  if (t.y >= Math.max(...ys) - 60) return 'porte';
  return undefined;
}
function contexteReplique(extra = {}) {
  const m = momentDuJour();
  const moment = !m ? 'soir' : m.id === 'matin' && heureService < (m.debut || 480) + 90 ? 'matin' : m.ouvert ? 'service' : heureService >= 18.5 * 60 ? 'soir' : 'calme';
  const occupees = TABLES.reduce((n, t) => n + t.places.filter(p => p.client).length, 0);
  const total = TABLES.reduce((n, t) => n + t.places.length, 0);
  const ctx = {
    jour: S.jour || 1, moment, meteoVisible: meteoVisible(),
    salle: total && occupees / total > .8 ? 'pleine' : occupees <= 2 ? 'calme' : undefined,
    file: FILE.some(c => c.etat === 'file') || undefined,
    pizzaPrete: FOUR.passe.length > 0 || undefined,
    terrasseOuverte: a_('terrasse') || undefined,
    relationGiulia: (S.giulia?.pas || 0) >= 5 ? 'proche' : 'debut',
    moral: S.impayes ? 'bas' : 'haut',
    impayes: !!S.impayes || undefined,
    lieu: heros.y >= SEUIL_RUE ? 'rue' : undefined,
    evenement: EVT?.id === 'touristes' ? 'car_touristes' : EVT?.id === 'sanssou' ? 'sans_le_sou' : undefined,
    pizzasRestantes: FOUR.passe.length === 0 ? 'zero' : FOUR.passe.length === 1 ? 'une' : 'plusieurs',
    fatigue: heureService >= 21 * 60 ? 'haute' : undefined,   // vrai seulement tard le soir
    prix: (() => { const ecarts = Object.keys(RECETTES).filter(k => S.carte?.[k]).map(k => (S.prix?.[k] || 0)); const m = ecarts.length ? ecarts.reduce((a, b) => a + b, 0) / ecarts.length : 0; return m > 0 ? 'haut' : m < 0 ? 'bas' : undefined; })(),
    ...extra,
  };
  // une vraie table, dans un vrai état, pour les répliques qui la citent
  const candidates = TABLES.map(t => ({ t, cs: t.places.map(p => p.client).filter(Boolean) }));
  const choisie = (extra.tableObj ? candidates.find(x => x.t === extra.tableObj) : null)
    || candidates.find(x => x.cs.some(c => c.etat === 'attend' && (c.attente || 0) > R.patienceTable * .5))
    || candidates.find(x => x.cs.some(c => c.etat === 'attend'))
    || candidates.find(x => x.cs.some(c => c.etat === 'mange'))
    || candidates.find(x => !x.cs.length);
  if (choisie) {
    const c = choisie.cs[0];
    ctx.tablePresente = true;
    ctx.table = numeroTable(choisie.t);
    ctx.etatTable = !c ? 'libre' : c.etat === 'mange' ? 'mange' : 'attend';
    ctx.occupants = occupantsDe(choisie.t);
    ctx.zone = zoneTable(choisie.t);
    if (c) {
      ctx.etatClient = c.etat === 'mange' ? 'mange' : 'attend';
      ctx.attente = (c.attente || 0) > R.patienceTable * .5 ? 'longue' : 'courte';
      ctx.commandeConnue = true; ctx.pizza = RECETTES[c.commande]?.nom;
      ctx.archetype = c.nom;
      const v = S.visites?.[c.nom] || 0;
      if (v >= 10) ctx.visitesMin = 10; else if (v >= 3) ctx.visitesMin = 3;
      if (v <= 1) ctx.visitesMax = 1;
    }
  }
  delete ctx.tableObj;
  return ctx;
}
const repliqueVraie = (qui, extra) => BANQUE_REPLIQUES.length ? choisitReplique(BANQUE_REPLIQUES, contexteReplique(extra), qui) : null;

// ---------------- branchements sur les paroles existantes ----------------
const ligneEquipeOrigine = ligneEquipe;
ligneEquipe = function (a) {
  const metier = metierPaye(a) || 'serveuse';
  // Giulia : ses fils d'histoire d'abord hors service ; en service, des lignes vraies
  if (a.nom !== 'giulia' || momentParole() === 'service') {
    if (Math.random() < .85) {
      const txt = repliqueVraie('equipe:' + a.nom, { genreQui: GENRE_EQUIPE[a.nom] || 'm' })
        || (a.nom === 'giulia' && repliqueVraie('giulia', { genreQui: 'f' }))
        || repliqueVraie(metier, { genreQui: GENRE_EQUIPE[a.nom] || 'm' })
        || repliqueVraie('equipe', { genreQui: GENRE_EQUIPE[a.nom] || 'm' });
      if (txt) return [txt];
    }
  }
  return ligneEquipeOrigine(a);
};
const motClientOrigine = motClient;
motClient = function (c) {
  if (Math.random() < .9) {
    const txt = repliqueVraie('client:' + c.nom, { genreQui: GENRE_CLIENT[c.nom] || 'm', tableObj: c.place?.table })
      || repliqueVraie('client', { genreQui: GENRE_CLIENT[c.nom] || 'm', tableObj: c.place?.table });
    if (txt) return [txt];
  }
  return motClientOrigine(c);
};
const bonjourVoisinOrigine = bonjourVoisin;
bonjourVoisin = function (voisin) {
  const fleuriste = choixFleuriste(voisin); if (fleuriste) return fleuriste;
  if (Math.random() < .5) {
    const id = { Giuseppe: 'giuseppe', 'La fleuriste': 'madame_rose', 'Le boulanger': 'boulanger', 'La couturière': 'couturiere' }[voisin.nom];
    const txt = (id && repliqueVraie('commercant:' + id, { lieu: 'rue' })) || repliqueVraie('commercant', { lieu: 'rue' });
    if (txt) return ['Bonjour !', txt];
  }
  return bonjourVoisinOrigine(voisin);
};

// ---------------- Madame Rose : un vrai choix, un vrai effet ----------------
// Basilic moins cher en réserve OU fleurs sur les tables (réputation + rappels clients).
function choixFleuriste(voisin) {
  if (voisin.nom !== 'La fleuriste' || S.fleuristeChoix || momentDuJour()?.ouvert) return null;
  if ((S.jour || 1) < 3) return null;
  S.fleuristeChoix = 'propose'; sauve();
  setTimeout(() => {
    CARTES.fleuriste = { sur: 'Rue des Lilas', titre: 'Madame Rose', perso: 'dame',
      texte: '« Marco, je peux te fournir le basilic du service, moins cher que Giuseppe. Ou alors je mets des fleurs sur tes tables, chaque matin. Les clients adorent. Tu choisis. »' };
    carte('fleuriste', [
      { txt: 'Le basilic, moins cher', act: () => { S.fleuristeChoix = 'basilic'; sauve(); annonce('Madame Rose fournira le basilic : il coûtera moitié prix en réserve.'); } },
      { txt: 'Des fleurs sur les tables', act: () => { S.fleuristeChoix = 'fleurs'; S.bonusRep = (S.bonusRep || 0) + .1; sauve(); annonce('Des fleurs sur les tables chaque matin. ★ +0,1 — les clients le remarquent.'); } },
    ], true);
  }, 600);
  return ['Bonjour, Madame Rose !', 'Marco, j’ai une proposition pour toi…'];
}

// ---------------- les pizzas restantes du soir : pour l'équipe ----------------
function pizzasRestantesDuSoir() {
  const n = FOUR.passe.length + Object.values(FOURS).reduce((s, f) => s + f.dedans.filter(q => q.t >= RECETTES[q.r].four).length, 0)
    + equipe.filter(a => a.tient?.k === 'pizza').length + (heros.tient?.k === 'pizza' ? 1 : 0);
  FOUR.passe = [];
  for (const f of Object.values(FOURS)) f.dedans = f.dedans.filter(q => q.t < RECETTES[q.r].four);
  return n;
}

// ---------------- encart employé cliquable (Nino exclu, décision Samuel) ----------------
const FICHES_EQUIPE = {
  giulia: 'Serveuse. Cours de sténo le soir, frère coureur, mère couturière à Belleville. Elle dit « vous » à Marco — pour l’instant.',
  rosa: 'Pizzaiola. Mère de famille, main sûre, elle surveille si Marco mange.',
  enzo: 'Pizzaiolo chanteur. Naples dans la voix, farine dans les cheveux.',
  lino: 'Second four. Il parle à son four ; son four lui répond.',
  toni: 'Commis. Il sent la pizza même le dimanche, dit sa mère.',
  albert: 'Caissier. Les comptes tenus comme on tient sa langue, depuis 1936.',
};
function etatEmploye(a) {
  if (a.pause > 0) return 'En pause, souffle un peu.';
  if (a.tient?.k === 'pizza') return `Porte une ${RECETTES[a.tient.r]?.nom || 'pizza'} vers la table ${a.client ? numeroTable(a.client.place.table) : '?'}.`;
  if (a.tient?.k === 'pate') return 'Porte un pâton au four.';
  if (a.poste) return { plan: 'Pétrit au plan de travail.', four: 'Surveille le four.', fourAnnexe: 'Surveille le second four.', passe: 'Attend à la passe.', caisse: 'Tient la caisse.', annexe: 'Pétrit au second plan.' }[a.poste] || 'Au travail.';
  return a.bouge ? 'En chemin.' : 'Prêt, en attente.';
}
function ouvreEncartEmploye(a) {
  if (!a || a.nom === 'nino' || enPause || pose) return false;
  const nom = NOM_EQUIPE(a.nom);
  CARTES.encart = { sur: metierPaye(a) || 'Équipe', titre: nom, perso: a.nom,
    texte: `${FICHES_EQUIPE[a.nom] || ''}\nEn ce moment : ${etatEmploye(a)}` };
  carte('encart', [
    { txt: 'Lui dire un mot', act: () => { const l = ligneEquipe(a); if (l) bullesEquipe.push({ qui: a, texte: l[0], suite: l[1], t: 0, duree: 3.4 }); } },
    { txt: 'L’encourager', act: () => { S.moralJour = (S.moralJour || 0) + 1; a.pause = Math.max(a.pause || 0, .8); bullesEquipe.push({ qui: a, texte: 'Merci, patron !', t: 0, duree: 2.4 }); sauve(); } },
    { txt: 'Lui offrir une pause', act: () => { a.pause = Math.max(a.pause || 0, 6); bullesEquipe.push({ qui: a, texte: 'Deux minutes, merci.', t: 0, duree: 2.4 }); } },
    { txt: 'Fermer' },
  ], true);
  return true;
}

// ---------------- habitués-as-people : 6 réguliers nommés (sprint 4) ----------------
// Ages/signatures à valider par Samuel sur planche avant production des planches.
const REGULIERS = {
  monsieur: { prenom: 'Monsieur Aubry', commande: 'napoletana', signature: 'Le journal plié en quatre, toujours la même table.' },
  dame: { prenom: 'Madame Célestine', commande: 'margherita', signature: 'Elle compte les fleurs sur les tables.' },
  ouvrier: { prenom: 'René', commande: 'calzone', signature: 'La casquette sur le genou, il mange vite et bien.' },
  secretaire: { prenom: 'Mademoiselle Berthe', commande: 'margherita', signature: 'Sténo à midi, pizza à une heure. Elle croise son arc.' },
  etudiant: { prenom: 'Jean-Pierre', commande: 'marinara', signature: 'Il révise entre deux bouchées, la moins chère.' },
  mamie: { prenom: 'Mémé Rosa', commande: 'napoletana', signature: 'Elle dit que sa mère faisait mieux, et revient.' },
};
const regulierDe = c => (S.visites?.[c.nom] || 0) >= 3 ? REGULIERS[c.nom] : null;

// ---------------- épilogue court : Sofia (décision Samuel) ----------------
function epilogueSofia() {
  if (S.epilogueVu || !S.fil?.finVue) return false;
  S.epilogueVu = 1; sauve();
  const issue = S.histoireMarco?.issue;
  const fin = issue === 'pacte' ? 'Sofia regarde la table du jeudi, puis Marco. « La Mamma ne sait pas. Moi, je sais. On fera avec, fratello. »'
    : issue ? 'Sofia rit : « Tu leur as tenu tête, alors. La Mamma a pleuré, puis elle a ri. Elle arrive au printemps. »'
    : 'Sofia pose sa valise : « Personne n’est venu ? Alors c’est nous qui commençons. »';
  CARTES.epilogue = { sur: 'Épilogue · Gare de Lyon, un matin', titre: 'Sofia', perso: 'marco',
    texte: `Le train de nuit de Naples entre en gare. Sofia descend la première, une valise, un chapeau neuf, le sourire de la nonna. « Alors, c’est ça, ton Paris ? Ça sent la pizza jusqu’ici. » ${fin} Derrière eux, Paris se réveille. Le four, lui, est déjà chaud.` };
  carte('epilogue', [
    { txt: 'Deuxième service (recommencer, réputation gardée)', act: () => { S.deuxiemeService = (S.deuxiemeService || 0) + 1; S.bonusRep = (S.bonusRep || 0) + .1; sauve(); annonce('Deuxième service : Marco garde son nom, son équipe, et ses histoires.'); } },
    { txt: 'Continuer la partie' },
  ], true);
  return true;
}
