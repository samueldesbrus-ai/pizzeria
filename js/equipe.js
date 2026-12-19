'use strict';
// Guidage du premier service, employés, joueur automatique
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

/* ---------------- guidage : seulement le premier service ---------------- */
const objEl = document.getElementById('objectif'), indEl = document.getElementById('indice'), repEl = document.getElementById('rep');
let cibleFleche = null;
function objectif() {
  let txt = '', cible = null;
  const attend = clients.find(c => c.etat === 'attend');
  const pp = POSTES.plan[0], pf = POSTES.four[0];
  const etapes = {
    petri: () => { txt = S.ouverture ? 'Un nouveau client ! Pétris sa pâte : arrête-toi devant le plan de travail' : 'Pétris la pâte : arrête-toi devant le plan de travail'; cible = { x: pp.x, y: pp.y - 40 }; },
    enfourne: () => { txt = heros.tient ? 'Mets la pizza au four : arrête-toi devant' : RESTAURANT === 'trattoria' ? 'Approche-toi de la desserte pour prendre un pâton' : 'Prends la pâte sur le plan'; cible = heros.tient ? { x: pf.x, y: pf.y - 40 } : RESTAURANT === 'trattoria' ? REMISE_COMMIS : { x: pp.x, y: pp.y - 40 }; },
    sortie: () => { txt = S.ouverture && !S.vus.enfourne ? 'Ta première pizza est au four : va la sortir !' : 'Sors la pizza du four dès qu’elle est prête'; cible = { x: pf.x, y: pf.y - 40 }; },
    servi: () => { txt = 'Porte la pizza à la table du client'; cible = attend ? { x: attend.place.table.x, y: attend.place.table.y - 90 } : null; },
    encaisse: () => { txt = FILE[0] ? 'Encaisse : passe derrière la caisse' : 'Le client finit sa pizza…'; cible = FILE[0] ? { x: POSTES.caisse[0].x, y: POSTES.caisse[0].y } : null; },
  };
  // nouvelle partie (js/ouverture.js) : la pizza est déjà au four, on apprend à pétrir avec le 2e client
  const ordre = S.ouverture ? ['sortie', 'servi', 'encaisse', 'petri', 'enfourne'] : ['petri', 'enfourne', 'sortie', 'servi', 'encaisse'];
  const etape = ordre.find(e => !S.vus[e]);
  if (etape) { etapes[etape](); objEl.classList.remove('envie', 'pret'); } else txt = texteBut() || texteEnvie();   // l'envie de Marco (js/envie.js)
  if (objEl.textContent !== txt) objEl.textContent = txt;
  cibleFleche = cible;
  const minute = Math.floor(heureService), h = String(Math.floor(minute / 60)).padStart(2, '0');
  const horloge = (S.vus.encaisse ? dateCourte() + ' · ' : '') + h + ':' + String(minute % 60).padStart(2, '0');
  const afficheHeure = document.getElementById('horloge');
  if (afficheHeure.textContent !== horloge) afficheHeure.textContent = horloge;
  afficheHeure.classList.toggle('service', !S.sansRythme && enServiceRepas());
  const r = reputation().toFixed(2).replace('.', ',').replace(/0$/, ''); if (repEl.textContent !== r) repEl.textContent = r;
  majAlertes();
}

/* ---------------- alertes hors du Carnet : réserve basse, paye du soir (analyse du 11 déc.) ---------------- */
// Deux pastilles au-dessus du Carnet ; les toucher ouvre le Carnet au bon onglet.
const alertesEl = document.getElementById('alertes'), SEUIL_ALERTE_RESERVE = 15;
let alertesCle = null, alertesVu = 0;
function alertesDuMoment() {
  if (!REGLAGES.assistance) return [];   // option « Assistance » coupée (réglages de l'accueil, 19 déc.)
  if (!S.vus.encaisse || bilanEnCours || !momentDuJour()) return [];   // pas pendant l'apprentissage, ni le soir après 22 h
  const a = [];
  const utiles = [...new Set(carteActive().flatMap(k => Object.keys(COMPOSITION[k] || {})))];
  const bas = utiles.filter(k => stockDe(k) < SEUIL_ALERTE_RESERVE).sort((x, y) => stockDe(x) - stockDe(y));
  if (bas.length && !reserveAuto()) {   // au chapitre 1, Pietro fait la réserve tout seul (js/paliers.js)
    const k = bas[0], n = stockDe(k), nom = INGREDIENTS[k].nom;
    a.push({ id: 'reserve', onglet: 'reserve', grave: n === 0,
      titre: n ? `${nom} : ${n}` : `Plus de ${nom.toLowerCase()}`,
      detail: bas.length > 1 ? `et ${bas.length - 1} autre${bas.length > 2 ? 's' : ''} bientôt vide${bas.length > 2 ? 's' : ''}` : n ? 'bientôt vide' : 'des pizzas rayées' });
  }
  const dettes = dettesDuSoir(), du = dettes.reduce((t, d) => t + d.montant, 0);
  if (du > S.argent + 1e-9) {
    const loyer = dettes.some(d => d.type === 'loyer');
    a.push({ id: 'paye', onglet: 'equipe', grave: momentDuJour().id === 'soir',
      titre: loyer ? 'Salaires et loyer' : 'Salaires du soir', detail: `il manque ${francs(Math.ceil((du - S.argent) * 2) / 2)}` });
  }
  return a;
}
function majAlertes() {
  const t = performance.now(); if (t - alertesVu < 400) return; alertesVu = t;
  const a = alertesDuMoment(), cle = JSON.stringify(a);
  if (cle === alertesCle) return; alertesCle = cle;
  alertesEl.replaceChildren(...a.map(x => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'alerte ' + x.id + (x.grave ? ' grave' : '');
    b.innerHTML = `<b></b><small></small>`; b.querySelector('b').textContent = x.titre; b.querySelector('small').textContent = x.detail;
    b.setAttribute('aria-label', `${x.titre}, ${x.detail}. Ouvrir le Carnet`);
    b.onclick = () => { if (pose) return; initSon(); ongletCarnet = x.onglet; ouvreCarnet(); };
    return b;
  }));
}

/* ---------------- employés ---------------- */
function va(a, but, dt) {
  if (!libre(but.x, but.y)) {
    const c = caseLibre(but);
    if (!c) return false;
    but = { x: (c[0] + .5) * G, y: (c[1] + .5) * G };
  }
  const k = Math.round(but.x) + ',' + Math.round(but.y);
  // Employé coincé (19 déc.) : s'il n'avance plus, on recalcule par un autre chemin.
  // a.bloc = fenêtre de progrès (runtime, jamais sauvegardé) ; seuil > contourne/faufile (1,2 + 0,8 s, js/acteurs.js).
  const bloc = a.bloc ||= { t: 0, x: a.x, y: a.y, essais: 0, repos: 0, retry: 0 };
  if (a.cibleK !== k) {
    const loin = !a.cibleK || Math.hypot(but.x - (bloc.butX ?? but.x), but.y - (bloc.butY ?? but.y)) > 90;
    a.cibleK = k;
    a.chemin = trajet(a, but, true);
    if (loin) { bloc.t = 0; bloc.x = a.x; bloc.y = a.y; bloc.essais = 0; }
  }
  bloc.butX = but.x; bloc.butY = but.y;
  if (!a.chemin) {   // chemin annulé ou but injoignable : on réessaie, au lieu de rester planté pour toujours
    a.bouge = false;
    if ((bloc.retry -= dt) <= 0) { bloc.retry = 1; a.chemin = trajet(a, but, true); }
    if (!a.chemin) return false;
  }
  const arrive = suit(a, role(a).v * moralEquipe() * entrain(a), dt);   // entrain : le moral et les mots du patron (js/fiche.js)
  if (arrive || Math.hypot(but.x - a.x, but.y - a.y) < 26) { bloc.t = 0; bloc.x = a.x; bloc.y = a.y; bloc.essais = 0; return arrive; }
  bloc.t += dt;
  if (bloc.t >= 2.2) {
    const avance = Math.hypot(a.x - bloc.x, a.y - bloc.y);
    bloc.t = 0; bloc.x = a.x; bloc.y = a.y;
    if (avance < 12 && (bloc.repos -= 2.2) <= 0) {
      bloc.essais++;
      const devant = a.chemin[0] || but, d = Math.hypot(devant.x - a.x, devant.y - a.y) || 1;
      const evite = { x: a.x + (devant.x - a.x) / d * 46, y: a.y + (devant.y - a.y) / d * 46, r: [42, 66, 92][Math.min(bloc.essais - 1, 2)] };
      const autre = trajet(a, but, true, evite);
      if (autre) a.chemin = autre;   // sinon on garde l'ancien chemin : le faufilement reste le dernier recours
      if (bloc.essais >= 3) { bloc.essais = 0; bloc.repos = 6; }
    }
  }
  return arrive;
}
// pizzas de la recette k encore à prendre pour la serveuse a (n prêtes, moins celles qu'une collègue est déjà partie chercher)
const pizzasLibres = (a, k, n) => n - equipe.filter(e => e !== a && metier(e) === 'serveuse' && !e.tient && e.client?.etat === 'attend' && e.client.commande === k).length;
function ia(a, dt) {
  const r = role(a); a.t += dt;
  if (rentreChezSoi(a, dt)) return;      // « part à » : Mado à 22 h (js/candidats.js)
  if (rassembleEmploye(a, dt)) return;   // le soir : rassemblement autour du patron, puis départ
  if (a.pause > 0) { a.pause -= dt; a.bouge = false; a.distrait = true; return; } a.distrait = false;
  if (a.travail === 'enfourne') { a.bouge = false; return; }
  // À la trattoria aussi, le commis pétrit au plan de la cuisine (retour de Samuel, 11 déc. : il ne sort plus du rideau de la réserve).
  let but = null, poste = null;
  if (r.prendPate && secondFour(a) && RESTAURANT !== 'trattoria' && a.tient?.k === 'pizza') {
    // Lino apporte la pizza à la passe ; si elle est pleine, il attend à côté, la pizza en main
    a.poste = null;
    if (va(a, DEPOT_PASSE, dt) && FOUR.passe.length < R.passe) { FOUR.passe.push({ r: a.tient.r, t: 0 }); a.tient = null; son('piece', .2); }
    if (!a.bouge) a.dir = 4;
    return;
  }
  if (r.prendPate) {
    const k = secondFour(a) ? 'fourAnnexe' : 'four';
    const four = FOURS[k], pret = four.dedans.some(q => q.t >= RECETTES[q.r].four);
    const source = RESTAURANT === 'trattoria' ? (PLAN.stock.length ? 'plan' : null) : sourcePatons(a);
    // un pâton en main mais le four est plein (Marco s'en est servi) : on le repose sur le plan
    if (a.tient?.k === 'pate' && !pret && four.dedans.length >= capacite(k) && RESTAURANT !== 'trattoria') { a.rendPaton = true; poste = secondFour(a) ? 'annexe' : 'plan'; }
    else if (!a.tient && !pret && four.dedans.length < capacite(k) && source) {
      if (RESTAURANT === 'trattoria') {
        a.retraitPate ||= libre(RETRAIT_CUISINE.x, RETRAIT_CUISINE.y, 8) && trajet(a, RETRAIT_CUISINE, true)
          ? RETRAIT_CUISINE : REMISE_COMMIS;
        if (va(a, a.retraitPate, dt) && PLAN.stock.length) {
          a.tient = { k: 'pate', r: PLAN.stock.shift() };
          a.retraitPate = null;
        }
        a.poste = null;
        return;
      }
      poste = source;
    } else poste = k;
  } else if (metier(a) === 'commis' || (a.role && a.role.aide)) poste = a.preparation || 'plan';
  else if (metier(a) === 'caissier') poste = 'caisse';
  else if (metier(a) === 'serveuse') {
    const caissier = equipe.some(e => metier(e) === 'caissier');
    if (a.tient?.k === 'pizza') {
      const c = a.client || commandePour(a, k => k === a.tient.r);
      if (c) {
        reserveCommande(c, a);
        const t = c.place.table;
        if (!a.butService) {
          a.butService = cheminTable(a, c.place.table)?.at(-1) || { x: t.x, y: t.y + 34 };
        }
        but = a.butService;
      } else {
        // La commande est partie (servie par Marco, ou le client s'en est allé) : la pizza retourne à la passe, où elle peut
        // servir au suivant ou refroidir et être jetée sous les yeux du joueur. Elle ne s'évapore plus des mains (branche de Muse, 17 déc.).
        if (FOUR.passe.length < R.passe) FOUR.passe.push({ r: a.tient.r, t: 0 });
        else effets.push({ type: 'texte', txt: 'Plus de place, jetée', x: a.x, y: a.y - 170, t: 0, rouge: 1 });
        a.tient = null;
      }
    }
    if (!but) {
      // Une pizza prête n'attire qu'une serveuse (retour de Samuel, 13 déc. : elles allaient toujours à deux la chercher) :
      // celle qui part la chercher retient le client ; les autres ne comptent que les pizzas que personne ne vient prendre.
      const surPasse = commandePour(a, k => pizzasLibres(a, k, FOUR.passe.filter(p => p.r === k).length) > 0);
      const fourPret = !surPasse && foursActifs().find(k => !(k === 'four' ? S.pizzaiolo : a_('lino')) && commandePour(a, rec => pizzasLibres(a, rec, FOURS[k].dedans.filter(q => q.r === rec && q.t >= RECETTES[rec].four).length) > 0));
      const vise = surPasse || (fourPret && commandePour(a, rec => FOURS[fourPret].dedans.some(q => q.r === rec && q.t >= RECETTES[rec].four)));
      if (vise) reserveCommande(vise, a);
      else if (a.client && !a.tient) libereCommande(a.client);
      if (surPasse) poste = 'passe';
      else poste = fourPret;
      if (!poste && !caissier && FILE[0]?.etat === 'file' && (!CAISSE.par || CAISSE.par === a) && heros.poste !== 'caisse') poste = 'caisse';
      else if (!poste) { const i = Math.max(0, equipe.filter(e => metier(e) === 'serveuse').indexOf(a)); but = { x: 458 + (a_('cloison') ? 73 * i : 0), y: 770 + (a_('cloison') ? 0 : 42 * i) }; }
    }
  }
  if (poste) but = posteLibre(poste, a);
  const arrive = va(a, but, dt);
  a.poste = arrive && poste ? poste : null; if (a.poste) a.dir = POSTES[poste][0].dir;
  const d = distraction(r) * facteurDistrait(a);   // le moral, « Recadrer » (js/fiche.js)   // Nanard ne s'endort qu'hors service (js/candidats.js)
  if (!arrive && a.bouge && d && Math.random() < d * dt * .25) {
    a.pause = 1.6;
    const mots = MOTS_DISTRAITS[a.nom];
    if (mots && (a.nom === 'lino' || Math.random() < .4)) effets.push({ type: 'texte', txt: mots[Math.floor(Math.random() * mots.length)], x: a.x, y: a.y - 160, t: 0 });
  }
}

/* ---------------- joueur automatique (vérification) ---------------- */
let pil = { chemin: [], k: '' }, pilIdx = 0;
const PLAN_PIL = [['table', { x: 410, y: 1380 }], ['affiche'], ['pizzaiolo'], ['marinara'], ['four2'], ['ardoise', { x: 720, y: 1900 }], ['giulia'], ['photo'], ['toni'],
  ['cloison'], ['guirlande'], ['table', { x: 760, y: 1080 }], ['plante', { x: 940, y: 1490 }], ['tableau'], ['albert'], ['table', { x: 700, y: 1330 }], ['napoletana'], ['serveuse2'], ['caisse2'], ['cuisine2'], ['commis2'], ['serveuse3'], ['four4']];
function pilAchat() {
  if (pilIdx >= PLAN_PIL.length || S.chantiers.length || pose || carteEl.classList.contains('ouverte')) return;
  const [id, ou] = PLAN_PIL[pilIdx];
  if (RECETTES[id]) { if (S.argent >= RECETTES[id].cout) { S.argent -= RECETTES[id].cout; S.recettes[id] = 1; S.carte[id] = 1; pilIdx++; } return; }
  const it = CATALOGUE.find(i => i.id === id); const [, refus] = etatAchat(it);
  if (refus && refus.startsWith('Il manque')) return; if (refus) { pilIdx++; return; }
  if (S.argent - salairesDuSoir() < it.prix()) return;   // le pilote garde de quoi payer l'équipe ce soir
  achete(it, ou); pilIdx++;
}
function pilote() {
  if (soir?.etape === 'nuit') { nouveauJour(); return; }
  pilAchat(); pilReserve();
  const attend = clients.filter(c => c.etat === 'attend');
  const pret = FOUR.dedans.some(q => q.t >= RECETTES[q.r].four);
  const caissier = equipe.some(e => metier(e) === 'caissier');
  const ch = S.chantiers[0];
  let but;
  if (FILE[0] && FILE[0].etat === 'file' && !caissier) but = POSTES.caisse[0];
  else if (heros.tient && heros.tient.k === 'pizza') { const c = attend.find(c => c.commande === heros.tient.r); but = c ? (RESTAURANT === 'trattoria' && cheminTable(heros, c.place.table)?.at(-1)) ||
      { x: c.place.table.x, y: c.place.table.y + 60 }
      : RESTAURANT === 'trattoria' ? POSTES.passe[0] : { x: 470, y: 780 }; }
  else if (heros.tient) but = posteLibre('four', heros);
  else if (FOUR.passe.some(p => attend.some(c => c.commande === p.r && !c.reserve))) but = posteLibre('passe', heros);
  else if (pret && !S.pizzaiolo) but = posteLibre('four', heros);
  else if (RESTAURANT === 'trattoria' && PLAN.stock.length && !S.pizzaiolo && attend.length) but = RETRAIT_CUISINE;
  else if (ch && S.argent > 0) but = { x: ch.x, y: ch.y + 10 };
  else if ((manque() || PLAN.prog > 0) && (!S.pizzaiolo || tousPatons() < 2)) but = posteLibre('plan', heros);
  else but = { x: 470, y: 780 };
  const key = Math.round(but.x) + ',' + Math.round(but.y);
  pil.bloque = heros.bouge || !pil.chemin.length ? 0 : (pil.bloque || 0) + 1;
  if (pil.k !== key || pil.bloque > 30) { pil.k = key; pil.chemin = trajet(heros, but); pil.bloque = 0; }
  IN.x = IN.y = 0;
  while (pil.chemin.length) { const p = pil.chemin[0], dx = p.x - heros.x, dy = p.y - heros.y, d = Math.hypot(dx, dy); if (d < 8) { pil.chemin.shift(); continue; } IN.x = dx / d; IN.y = dy / d; break; }
}
