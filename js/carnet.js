'use strict';
// Carnet du patron et pose libre des meubles
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

/* ---------------- carnet du patron ---------------- */
const carnetEl = document.getElementById('carnet'), btnCarnet = document.getElementById('btn-carnet');
let carnetOuvert = false, ongletCarnet = 'meubles';
btnCarnet.onclick = () => { if (!pose) { initSon(); ouvreCarnet(); } };
// Engagé le soir ou la nuit (retour de Samuel, 13 déc.) : il ne se met pas au travail tout de suite, il vient le lendemain matin
// (l'équipe du jour est refaite chaque matin d'après les embauches, js/rue.js preparePersonnel).
const horsJournee = () => !!soir || !momentDuJour();
function prendPoste(nom, arrive) {
  if (horsJournee()) { annonce(`Marché conclu : ${NOM_AFF[nom] || nom} prend son poste demain matin.`); return; }
  arrive(); ditEnArrivant(nom);
}
function quitteCarnet() {
  fermeCarnet();
  btnCarnet.focus({ preventScroll: true });
}
carnetEl.querySelector('.fermer').onclick = quitteCarnet;
carnetEl.querySelector('.retour-jeu').onclick = quitteCarnet;
carnetEl.addEventListener('click', e => { if (e.target === carnetEl) quitteCarnet(); });
addEventListener('keydown', e => {
  if (e.key !== 'Escape' || !carnetOuvert || carteEl.classList.contains('ouverte')) return;
  e.preventDefault();
  quitteCarnet();
});
carnetEl.querySelector('.parties-btn').onclick = () => { sauve(); location.replace(location.pathname); };
function ouvreCarnet() { carnetOuvert = true; majPause(); carnetEl.classList.add('ouvert'); rendCarnet(); son('carte', .3); btnCarnet.classList.remove('appel'); }
function fermeCarnet() { quitteBoutique(); carnetOuvert = false; carnetEl.classList.remove('ouvert'); majPause(); rafraichitEnvie(); }
function crochetsLibres(id) {
  const dehors = !!CATALOGUE.find(it => it.id === id)?.facade;
  const pris = Object.entries(S.murs).filter(([cle]) => cle !== id).map(([, i]) => i);
  return CROCHETS.flatMap((c, i) => !c.retire && !pris.includes(i) && !!c.facade === dehors && (!c.ext || a_('cloison')) ? [i] : []);
}
function etatAchat(it) {   // [prix, raison du refus ou '']
  const prix = it.prix();
  const deja = it.place === 'sol' || it.place === 'rue' ? nb(it.id) : (a_(it.id) ? 1 : 0);
  if (it.max && deja >= it.max) return [prix, 'Déjà acquis'];
  if (it.travaux && !a_('cloison')) return [prix, 'Après les travaux'];
  if (RESTAURANT === 'trattoria' && !fornaceSignee()) return [prix, 'La Fornace n’est pas encore à toi'];   // js/fornace.js
  if (RESTAURANT === 'trattoria' && !fornaceOuverte() && (POSTE_EMB[it.id] || it.id === 'pizzaiolo' || it.id === 'lino')) return [prix, 'Après l’inauguration'];
  if (it.trattoria && RESTAURANT !== 'trattoria') return [prix, 'À la trattoria'];
  if (it.id === 'lino' && !S.pizzaiolo) return [prix, 'Engage d’abord un pizzaiolo'];
  if (it.id === 'lino' && !secondFourLibre()) return [prix, 'Lino travaille ' + aLa(autreRestaurant().id)];
  if (it.id === 'pizzaiolo' && !pizzaiolosLibres().length) return [prix, 'Plus de candidat libre'];
  if (POSTE_EMB[it.id] && !(it.max && a_(it.id)) && !candidatsDisponibles(it.id).length) return [prix, 'Plus de candidat libre'];
  if (it.cuisine && !a_('cuisine2')) return [prix, 'Après l’extension cuisine'];
  if (it.requis && !a_(it.requis)) return [prix, 'Requiert ' + CATALOGUE.find(i => i.id === it.requis).nom];
  if (it.place === 'mur' && !crochetsLibres(it.id).length) return [prix, 'Plus de place au mur'];
  if (it.place !== 'sol' && it.place !== 'rue' && S.argent < prix) return [prix, `Il manque ${francs(Math.ceil((prix - S.argent) * 2) / 2)}`];
  return [prix, ''];
}
function vignette(src) {
  const c = document.createElement('canvas'); c.width = 90; c.height = 90; const g = c.getContext('2d');
  if (META.persos[src] || PARISIENS[src]) dessinePerso(c, src);
  else charge(src).then(() => { const i = IMG[src]; if (!i) return; const s = Math.min(86 / i.width, 86 / i.height); g.drawImage(i, (90 - i.width * s) / 2, (90 - i.height * s) / 2, i.width * s, i.height * s); });
  return c;
}
function rendCarnet() {
  rafraichitEnvie();   // le Carnet se redessine après chaque achat ou vente : l'envie de Marco suit (js/envie.js)
  const tabs = carnetEl.querySelector('.onglets'), liste = carnetEl.querySelector('.liste');
  if (boutique) {   // chez l'épicier : pas d'onglets, la boutique seule
    tabs.replaceChildren(); liste.innerHTML = '';
    carnetEl.querySelector('.solde').textContent = '';
    rendBoutique(liste); return;
  }
  const defilement = tabs.scrollLeft;
  const categories = [['reserve', 'Réserve'], ...CATS, ...(RESTAURANT === 'trattoria' ? [['epicerie', 'Épicerie']] : [])];
  const groupes = [
    ['Matériel', ['materiel', 'meubles', 'deco']],
    ['Travaux', ['travaux', 'devanture']],
    ['Affaires', ['reserve', 'epicerie', 'equipe', 'carte']],
  ];
  if (!categories.some(([id]) => id === ongletCarnet)) ongletCarnet = 'materiel';
  const section = groupes.find(([, ids]) => ids.includes(ongletCarnet));
  tabs.replaceChildren(...groupes.map(([nom, ids]) => {
    const b = boutonCarnet(nom, () => {
      if (!ids.includes(ongletCarnet)) ongletCarnet = ids.find(id => categories.some(([k]) => k === id));
      rendCarnet();
    });
    if (section[1] === ids) b.classList.add('actif');
    return b;
  }));
  tabs.scrollLeft = defilement;
  liste.innerHTML = '';
  const sousMenu = document.createElement('div');
  sousMenu.className = 'actions-meuble sous-carnet';
  for (const [id, nom] of categories.filter(([id]) => section[1].includes(id))) {
    const b = boutonCarnet(nom, () => { ongletCarnet = id; rendCarnet(); });
    b.setAttribute('aria-pressed', String(id === ongletCarnet));
    sousMenu.append(b);
  }
  liste.append(sousMenu);
  carnetEl.querySelector('.solde').textContent = `${francs(Math.floor(S.argent * 20) / 20)}${salairesDuSoir() ? ' (salaires ce soir : ' + francs(salairesDuSoir()) + ')' : ''} · ★ ${reputation().toFixed(2).replace('.', ',')}`;
  if (ongletCarnet === 'epicerie') { rendEpicerie(liste); return; }
  if (ongletCarnet === 'reserve') { rendReserve(liste); return; }
  if (ongletCarnet === 'carte') {
    for (const [k, rec] of Object.entries(RECETTES)) {
      if (rec.secret && !S.recettes[k]) continue;
      const d = document.createElement('div'); d.className = 'article';
      const ic = document.createElement('canvas'); ic.width = 90; ic.height = 90; pizzaIcone(ic.getContext('2d'), 45, 45, 38, k); d.appendChild(ic);
      const t = document.createElement('div'); t.className = 'txt';
      t.innerHTML = `<b>${rec.nom}</b> — ${francs(prixDe(k))}${prixDe(k) !== rec.prix ? ` <small>(conseillé ${francs(rec.prix)})</small>` : ''} · matière ${francs(coutMatiere(k))}${S.recettes[k] && !faisable(k) ? ' · <i>rayée : réserve vide</i>' : ''}<br><small>${rec.desc}<br>Pâte ${String(rec.pate).replace('.', ',')} s · four ${rec.four} s</small>`; d.appendChild(t);
      const b = document.createElement('button');
      if (!S.recettes[k]) {
        const bloque = rec.travaux && !a_('cloison') ? 'Après les travaux' : rec.rep && reputation() < rec.rep ? `★ ${String(rec.rep).replace('.', ',')} requise` : S.argent < rec.cout ? francs(rec.cout) : '';
        b.textContent = bloque || `Apprendre · ${francs(rec.cout)}`; b.disabled = !!bloque;
        b.onclick = () => { S.argent -= rec.cout; S.recettes[k] = 1; S.carte[k] = 1; son('niveau', .4); sauve(); rendCarnet(); fermeCarnet(); carte('recette'); };
      } else {
        const actif = !!S.carte[k]; b.textContent = actif ? 'À la carte' : 'Retirée'; b.className = actif ? 'on' : 'off';
        b.onclick = () => { if (actif && carteActive().length <= 1) return; S.carte[k] = actif ? 0 : 1; sauve(); rendCarnet(); };
        // le prix : 50 centimes de moins ou de plus, à 20 % au plus du prix conseillé
        if (systeme('prix')) {   // les prix se règlent à partir du chapitre 2 (js/paliers.js)
        const r = document.createElement('div'); r.className = 'reglage-prix';
        const pas = S.prix?.[k] || 0;
        r.append(boutonCarnet('− 50 c', () => { changePrix(k, -1); rendCarnet(); }, pas <= -ecartMax(k)), boutonCarnet('+ 50 c', () => { changePrix(k, 1); rendCarnet(); }, pas >= ecartMax(k)));
        const borne = document.createElement('small'); borne.className = 'bornes-prix';   // l'écart permis, en francs (retour de Samuel, 13 déc. : « 20 % » ne se comprenait pas)
        borne.textContent = ` entre ${francs(rec.prix - ecartMax(k) * PAS_PRIX)} et ${francs(rec.prix + ecartMax(k) * PAS_PRIX)}`; r.append(borne);
        t.appendChild(r);
        const effet = document.createElement('small'); effet.className = 'effet-prix'; effet.textContent = consequencePrix(k); t.appendChild(effet);
        }
      }
      d.appendChild(b); liste.appendChild(d);
    }
    const n = secretsTrouves(); if (n < SECRETS.length) { const d = document.createElement('div'); d.className = 'article secret'; d.innerHTML = `<div class="txt"><b>Recettes secrètes de la Mamma · ${n}/${SECRETS.length}</b><br><small>Elles arrivent par lettre de Naples, quand la Mamma y pense.</small></div>`; liste.appendChild(d); }
    return;
  }
  rendGestion(liste);
  for (const it of CATALOGUE.filter(i => i.cat === ongletCarnet && !['four2', 'four4'].includes(i.id) && !(i.id === 'table' && modeleMinimum({type:'table'})) && (!i.trattoria || RESTAURANT === 'trattoria'))) {
    const [prix, refus] = etatAchat(it);
    const deplace = it.place === 'mur' && a_(it.id);
    const d = document.createElement('div'); d.className = 'article';
    const src = (RESTAURANT === 'trattoria' && { four2: 'four-lilas', four4: 'four-lilas', fourAnnexe: 'four-lilas', caisse2: 'caisse-lilas', cuisine2: 'plan-lilas' }[it.id]) || it.img || { pizzaiolo: 'enzo', giulia: 'giulia', toni: 'toni', albert: 'albert' }[it.id];
    if (src) d.appendChild(vignette(src));
    const t = document.createElement('div'); t.className = 'txt'; t.innerHTML = `<b>${it.nom}</b>${deplace ? '' : ' — ' + francs(prix)}<br><small>${it.desc}</small>`; d.appendChild(t);
    const b = document.createElement('button');
    b.textContent = deplace ? 'Déplacer' : refus || (it.place ? 'Placer' : 'Acheter'); b.disabled = !!refus && !deplace;
    b.onclick = () => achete(it);
    if (deplace) {
      const actions = document.createElement('div'); actions.className = 'actions-meuble';
      actions.appendChild(b); d.classList.add('deco-installee'); d.appendChild(actions);
      if (it.id === 'ardoise-mur') actions.appendChild(boutonCarnet('Poser au sol', () => {
        fermeCarnet();
        commencePose(CATALOGUE.find(i => i.id === 'ardoise'));
        pose.depuisMur = true;
      }, nb('ardoise') >= 2));
      const reprise = Math.floor(it.id === 'ardoise-mur' ? S.coutArdoiseMur ?? prix : prix) / 2;
      actions.appendChild(boutonCarnet('Revendre', () => confirmerVente(it.nom, reprise, () => {
        delete S.murs[it.id]; delete S.achats[it.id];
        if (it.id === 'ardoise-mur') delete S.coutArdoiseMur;
      })));
    } else d.appendChild(b);
    liste.appendChild(d);
  }
}
function boutonCarnet(txt, action, indisponible = false) {
  const b = document.createElement('button');
  b.type = 'button'; b.textContent = txt; b.onclick = action; b.disabled = indisponible;
  return b;
}
const itemMeuble = m => CATALOGUE.find(it => it.id === (m.type === 'table' && m.modele && m.modele !== 'formica' ? 'table-' + m.modele : m.type));
const enService = m => TABLES.some(t => t.m === m && t.places.some(p => p.client));
function confirmerVente(nom, valeur, applique) {
  const id = 'vente';
  CARTES[id] = { sur: 'Carnet', titre: 'Confirmer la revente', texte: `${nom} · reprise ${francs(valeur)}.` };
  fermeCarnet();
  carte(id, [
    { txt: 'Garder', act: ouvreCarnet },
    { txt: `Revendre · ${francs(valeur)}`, act: () => { applique(); S.argent += valeur; rebatir(); sauve(); ouvreCarnet(); } }
  ], true);
}
function rendGestion(liste) {
  if (ongletCarnet === 'devanture') rendEnseigne(liste);
  if (ongletCarnet === 'equipe') rendEquipes(liste);   // les deux équipes, réaffecter (js/personnel.js)
  if (ongletCarnet === 'travaux') {
    articleGestion(liste, 'Rue des Lilas', quartierDebloque(S) ? 'Quartier ouvert. Longe le trottoir pour rejoindre les commerçants.' : 'Le quartier se présentera de lui-même, un de ces matins.');
    const heure = articleGestion(liste, 'Rythme des repas', S.sansRythme ? 'Arrivées régulières à toute heure.' : 'Un peu plus animé vers midi et le soir.');
    heure.appendChild(boutonCarnet(S.sansRythme ? 'Activer' : 'Désactiver', () => { S.sansRythme = !S.sansRythme; sauve(); rendCarnet(); }));
    articleVente(liste);   // à la trattoria : vendre le boui-boui (js/personnel.js)
  }
  if (ongletCarnet === 'materiel' && a_('cuisine2')) {
    const noms = { plan: 'Plan de pétrissage principal', annexe: 'Second plan de pétrissage', four: 'Four principal', fourAnnexe: 'Second four' };
    for (const k of stationsActives()) {
      const img = RESTAURANT === 'trattoria'
        ? (FOURS[k] ? 'four-lilas' : 'plan-lilas')
        : (FOURS[k] ? (capacite(k) === 4 ? 'n4-four' : capacite(k) === 2 ? 'four' : 'n1-four') : 'n3-plan');
      const actions = articleGestion(liste, noms[k], 'Installé dans la cuisine');
      actions.appendChild(boutonCarnet('Déplacer', () => {
        fermeCarnet();
        commencePose({ place: 'cuisine', station: k, type: 'station', img }, null, emplacementStation(k));
      }));
    }
  }
  if (ongletCarnet === 'materiel') {
    const places = capFour();
    const d = articleGestion(liste, 'Four principal', `${places} pizza${places > 1 ? 's' : ''} par fournée`);
    if (places < 4) {
      const id = places === 1 ? 'four2' : 'four4';
      const it = CATALOGUE.find(item => item.id === id);
      const prix = it.prix();
      d.appendChild(boutonCarnet(`Améliorer · ${places === 1 ? 2 : 4} places · ${francs(prix)}`, () => {
        if (S.argent < prix || capFour() !== places) return;
        S.argent -= prix; S.achats[id] = 1; sauve(); rendCarnet(); son('construit', .6);
      }, S.argent < prix));
    }
  }
  for (const m of S.meubles) {
    const it = itemMeuble(m);
    if (!it || it.cat !== ongletCarnet) continue;
    const occupé = enService(m);
    const derniereTable = m.type === 'table' && !modeleTable(m).rue &&
      !S.meubles.some(autre => autre !== m && autre.type === 'table' && !modeleTable(autre).rue);
    const detail = occupé ? 'Table occupée' : derniereTable ? 'Dernière table de la salle' : 'Installé';
    const d = articleGestion(liste, it.nom, detail);
    d.appendChild(boutonCarnet('Déplacer', () => { fermeCarnet(); commencePose(it, null, m); }, occupé));
    if (m.type === 'ardoise' && !a_('ardoise-mur') && crochetsLibres('ardoise-mur').length) {
      d.appendChild(boutonCarnet('Accrocher', () => {
        fermeCarnet(); commencePose(CATALOGUE.find(i => i.id === 'ardoise-mur'), null, m);
      }));
    }
    const suite = m.type === 'table' && !modeleTable(m).rue ? (['bistrot', 'lilas2'].includes(m.modele) ? 'trattoria' : !m.modele || m.modele === 'formica' ? 'bistrot' : null) : null;
    if (suite) {
      const cible = CATALOGUE.find(i => i.id === 'table-' + suite);
      d.appendChild(boutonCarnet(`Améliorer · ${francs(cible.prix())}`, () => {
        fermeCarnet(); commencePose(cible, null, m);
      }, occupé || !!etatAchat(cible)[1] || S.argent < cible.prix()));
    }
    const valeur = Math.floor(m.cout ?? (m.type === 'table' && m.x === 380 && m.y === 1060 ? 0 : m.type === 'table' ? 5 : it.prix())) / 2;
    d.appendChild(boutonCarnet('Revendre', () => confirmerVente(it.nom, valeur, () => {
      S.meubles.splice(S.meubles.indexOf(m), 1);
    }), occupé || derniereTable));
  }
}
function articleGestion(liste, nom, detail) {
  const d = document.createElement('div'); d.className = 'article gestion';
  const t = document.createElement('div'); t.className = 'txt';
  const titre = document.createElement('b'); titre.textContent = nom; t.append(titre, document.createElement('br'));
  const desc = document.createElement('small'); desc.textContent = detail; t.append(desc);
  const actions = document.createElement('div'); actions.className = 'actions-meuble';
  d.append(t, actions); liste.appendChild(d);
  return actions;
}
function rendEnseigne(liste) {
  const form = document.createElement('form'); form.className = 'article enseigne';
  const label = document.createElement('label'); label.textContent = 'Nom de la pizzeria';
  const nom = document.createElement('input'); nom.type = 'text'; nom.maxLength = 36; nom.required = true;
  nom.value = S.enseigne?.nom || nomRestaurant(); label.appendChild(nom);
  const style = document.createElement('select'); style.setAttribute('aria-label', 'Style du panneau');
  for (const [id, e] of Object.entries(ENSEIGNES)) style.add(new Option(e.nom, id));
  style.value = S.enseigne?.style || 'email';
  const b = document.createElement('button'); b.textContent = 'Poser l’enseigne';
  form.append(label, style, b); liste.appendChild(form);
  form.onsubmit = e => {
    e.preventDefault();
    if (!nom.value.trim()) return;
    S.enseigne = { nom: nom.value.trim(), style: style.value };
    sauve(); fermeCarnet(); apercuDevanture();
  };
}
// Un achat qui part tout de suite et coûte plus du quart de la caisse : une carte dit ce qui restera, ce soir compris.
// (Repris de la branche de Muse, 17 déc. Les embauches ont déjà leur carte de choix, les meubles se posent et s'annulent.)
function confirmeGrosAchat(it, prix) {
  if (confirmeGrosAchat.ok === it.id) { confirmeGrosAchat.ok = null; return false; }
  if (prix < 20 || prix <= Math.max(0, S.argent) * .25) return false;
  const reste = Math.floor(S.argent - prix), salaires = salairesDuSoir();
  CARTES.grosAchat = { sur: 'Carnet', titre: it.nom, perso: 'marco',
    texte: `${francs(prix)}, c’est plus du quart de la caisse. Après cet achat, il restera ${francs(Math.max(0, reste))}` + (salaires ? `, et les salaires de ce soir font ${francs(salaires)}.` : '.') };
  fermeCarnet();   // la carte passerait sous le Carnet
  carte('grosAchat', [{ txt: `Acheter · ${francs(prix)}`, act: () => { confirmeGrosAchat.ok = it.id; achete(it); } }, { txt: 'Pas encore', act: () => ouvreCarnet() }], true);
  return true;
}
function achete(it, ou) {
  const [prix, refus] = etatAchat(it);
  if (it.place === 'mur' && (a_(it.id) || !refus)) { fermeCarnet(); commencePose(it, ou); return; }
  if (refus) return;
  if (it.id === 'fourAnnexe') {
    fermeCarnet();
    commencePose({ ...it, place: 'cuisine', station: 'fourAnnexe', type: 'station', img: RESTAURANT === 'trattoria' ? 'four-lilas' : it.img, installation: true }, null, emplacementStation('fourAnnexe'));
    return;
  }
  if (it.place) { fermeCarnet(); commencePose(it, ou); return; }
  if (!POSTE_EMB[it.id] && it.id !== 'pizzaiolo' && confirmeGrosAchat(it, prix)) return;
  if (POSTE_EMB[it.id]) {
    const m = POSTE_EMB[it.id], candidats = candidatsDisponibles(it.id);
    if (!candidats.length) return;
    fermeCarnet(); son('niveau', .5); carteEmbauche(m, candidats);   // une phrase par candidat libre (js/candidats.js)
    carte(m, candidats.map(n => ({ txt: `${NOM_AFF[n]} · ${francs(prix)}`, perso: n, act: () => {
      S.argent -= prix; S.achats[it.id] = 1;
      S.equipe = S.equipe || {}; S.equipe[it.id] = n;
      prendPoste(n, () => engage(it.id, n)); sauve();
    } })), true);
    return;
  }
  if (it.id === 'pizzaiolo') {
    fermeCarnet(); son('niveau', .5);
    const libres = pizzaiolosLibres(); carteEmbauche('pizzaiolo', libres);
    carte('pizzaiolo', libres.map(n => ({ txt: `${NOM_AFF[n]} · ${francs(prix)}`, perso: n, act: () => {
      S.argent -= prix; S.achats.pizzaiolo = 1; S.pizzaiolo = n;
      prendPoste(n, () => embauche(n)); sauve();
    } })), true);
    return;
  }
  S.argent -= prix; S.achats[it.id] = 1;
  if (it.cat === 'materiel') son('construit', .6);
  if (it.id === 'lino') {   // Lino, ou Aldo, son frère, quand Lino a déjà son four ailleurs
    const n = secondFourLibre(); if (n !== 'lino') (S.equipe ||= {}).lino = n;
    prendPoste(n, () => embauche(n, POSTES.fourAnnexe[0].x, POSTES.fourAnnexe[0].y));
    if (n !== 'lino') annonce('Lino travaille ailleurs : Aldo, son frère aîné, prend le second four.');
  }
  if (it.id === 'cuisine2') { rebatir(); son('construit', .7); fermeCarnet(); carte('cuisine2'); }
  if (it.id === 'renovation') rebatir();
  if (it.id === 'renovation' || it.id === 'terrasse') son('construit', .7);
  if (it.id === 'cloison') { charge('fond-n1b'); rebatir(); son('construit', .7); fermeCarnet(); carte('cloison'); }
  sauve(); if (carnetOuvert) rendCarnet();
}

/* ---------------- pose libre des meubles ---------------- */
let pose = null;
const poseEl = document.getElementById('pose');
function choisitCrochet(index) {
  const count = pose.crochets.length;
  pose.index = (index + count) % count;
  const { x, y } = CROCHETS[pose.crochets[pose.index]];
  Object.assign(pose, { x, y });
  poseEl.querySelector('.pose-texte').textContent = `Place ${pose.index + 1} / ${count}`;
}
function apercuDevanture() {
  pose = { enseigne: true, x: 470, y: 1700 };
  poseEl.classList.add('ouverte', 'apercu'); poseEl.classList.remove('mur');
  poseEl.querySelector('.pose-texte').textContent = 'Ton enseigne';
  poseEl.querySelector('.annule').textContent = 'Retour au jeu';
  majPause();
}
function fermePose() {
  pose = null; poseEl.classList.remove('ouverte', 'apercu'); majPause();
  poseEl.querySelector('.annule').textContent = 'Annuler';
}
function commencePose(it, ou, meuble = null) {
  const modele = it.modele || (it.type === 'table' || it.id === 'table' ? 'formica' : undefined);
  const type = it.type || it.id;
  pose = { it, meuble, type, modele, station: it.station, x: ou?.x ?? meuble?.x ?? heros.x, y: ou?.y ?? meuble?.y ?? Math.min(heros.y + 160, 1490) };
  const mur = it.place === 'mur';
  poseEl.classList.toggle('mur', mur);
  if (mur) {
    pose.crochets = crochetsLibres(it.id);
    choisitCrochet(Math.max(0, pose.crochets.indexOf(S.murs[it.id])));
    if (PILOTE) { valideePose(); return; }
  } else {
    const agranditTable = meuble?.type === 'table' && (meuble.modele || 'formica') !== modele;
    const placeProposee = agranditTable && suggerePlaceTable();
    poseEl.querySelector('.pose-texte').textContent = placeProposee ? 'Place proposée pour la nouvelle table' : 'Fais glisser pour placer';
  }
  if (typeof rueFaceActive === 'function' && rueFaceActive()) bascule = it.place === 'rue' ? 0 : 1;   // rue des Acacias : on pose dans la vue où l'objet se voit
  if (it.place === 'rue' && !ou && !meuble) {
    pose.x = heros.y > RUE.y0 ? heros.x : modele === 'terrasse' ? 735 : 630;
    pose.y = Math.max(modele === 'terrasse' ? 1965 : 1885, Math.min(heros.y, 2125));
  }
  poseEl.classList.add('ouverte'); majPause();
  if (ou) { if (poseValide()) valideePose(); if (pose) fermePose(); }
}
function postesAccessibles(depart) {
  const atteint = p => libre(p.x, p.y, 8) && !!trajet(depart, p, true);
  const indispensables = RESTAURANT === 'trattoria'
    ? ['passe', ...stationsActives()]
    : ['passe', 'plan', ...(a_('cuisine2') ? ['annexe'] : [])];
  if (!atteint(VERS_RUE) || !indispensables.every(k => POSTES[k].some(atteint))) return false;
  return RESTAURANT !== 'trattoria' || [REMISE_COMMIS, RETRAIT_CUISINE, { x: RIDEAU_PATE.x, y: RIDEAU_PATE.y + 14 }].every(atteint);
}
function placementAccessible(candidat, meuble) {
  const meubles = [...S.meubles.filter(m => m !== meuble), ...S.chantiers, candidat];
  const avantObstacles = OBST, avantGrille = GRILLE;
  OBST = obstacles(meubles); grille();
  try {
    const depart = POSTES.caisse[0];
    const accessibles = postesAccessibles(depart);
    return accessibles && meubles.filter(m => m.type === 'table').every(m =>
      approchesTable(m).some(p => trajet(depart, p, true)));
  } finally { OBST = avantObstacles; GRILLE = avantGrille; }
}
const VITRINE_DECO = ['plante', 'drapeau'];
function dansVitrine(x, y) {   // la bande entre la salle et la façade, derrière les vitres
  const salle = RESTAURANT === 'trattoria' ? SALLE_LILAS : a_('cloison') ? SALLE2 : SALLE1;
  return x >= salle.x0 && x <= salle.x1 && y >= salle.y1 - 10 && y <= 1790;
}
function poseValide() {
  if (!pose || pose.enseigne) return false;
  const { it, x, y, meuble } = pose;
  if (it.place === 'mur') return crochetsLibres(it.id).includes(pose.crochets[pose.index]) && (a_(it.id) || meuble?.type === 'ardoise' || S.argent >= it.prix());
  if (it.station) {
    const e = empreinte(pose);
    return (RESTAURANT === 'trattoria' ? stationLilasAuSol(pose) : e.x0 >= 108 && e.x1 <= W - 108 && y >= 397 && y <= 583) &&
      (!it.installation || !a_('fourAnnexe') && S.argent >= it.prix()) &&
      !chevauche(e, { x0: 104, x1: 286, y0: 472, y1: 529 }, 8) &&
      !stationsActives().some(k => k !== it.station && chevauche(e, empreinte(emplacementStation(k)), 14)) &&
      ![...S.meubles, ...S.chantiers].some(m => chevauche(e, empreinte(m), 12));
  }
  if (meuble && (enService(meuble) || (!S.meubles.includes(meuble)))) return false;
  if (meuble && (meuble.modele || 'formica') !== (pose.modele || 'formica') && S.argent < it.prix()) return false;
  const e = empreinte(pose);
  const coins = [[e.x0, e.y0], [e.x1, e.y0], [e.x0, e.y1], [e.x1, e.y1]];
  if (it.place === 'rue') {
    // jusqu'au pied de la façade : une jardinière peut se poser contre la vitrine (retour de Samuel, 13 déc.)
    if (e.y1 > 2108 || !coins.every(([px, py]) => px >= TROTTOIR.x0 && px <= largeurSalle() - 25 && py >= SEUIL_RUE - 22 && py <= TROTTOIR.y1) || chevauche(e, CORRIDOR_RUE, 8)) return false;
  } else {
    // une plante, un drapeau : aussi dans la vitrine, derrière la vitre, qu'on les voie de la rue (retour de Samuel, 13 déc.)
    const enVitrine = VITRINE_DECO.includes(pose.type) && coins.every(([px, py]) => dansVitrine(px, py));
    if (!(enVitrine || coins.every(([px, py]) => dansSalle(px, py))) || chevauche(e, CORRIDOR_RUE, 8)) return false;
    const lilas = RESTAURANT === 'trattoria';
    const contactCaisse = { x0: CAISSE.x - 80, x1: CAISSE.x + 80, y0: CAISSE.y - 94, y1: CAISSE.y + 14 };
    if (chevauche(e, VOIE_FILE, 5) || chevauche(e, contactCaisse, 8)
      || (lilas ? chevauche(e, CUISINE_LILAS, 10) || [REMISE_COMMIS, RETRAIT_CUISINE].some(p => dans(e, p.x, p.y)) || COMPTOIRS_LILAS.some(o => chevauche(e, o, 22)) : chevauche(e, { x0: 115, x1: 407, y0: 621, y1: 676 }, 8))
      || (a_('cuisine2') && (e.y0 < 630 || stationsActives().some(k => chevauche(e, empreinte(emplacementStation(k)), 14))))) return false;
  }
  if (RESTAURANT === 'trattoria' && S.epicerie?.ouverte &&
    [...MOBILIER_EPICERIE, ACCES_EPICERIE].some(o => chevauche(e, o, 12))) return false;
  return ![...S.meubles, ...S.chantiers].some(m => m !== meuble && chevauche(e, empreinte(m), 12));
}
function suggerePlaceTable() {
  const { x, y, meuble } = pose;
  const accessible = () => poseValide() && placementAccessible(pose, meuble);
  if (accessible()) return false;
  for (let rayon = 20; rayon <= 160; rayon += 20) {
    for (let i = 0; i < 8; i++) {
      const angle = Math.PI / 2 + i * Math.PI / 4;
      pose.x = Math.round(x + rayon * Math.cos(angle));
      pose.y = Math.round(y + rayon * Math.sin(angle));
      if (accessible()) return true;
    }
  }
  Object.assign(pose, { x, y });
  return false;
}
function valideePose() {
  if (!poseValide()) return;
  const { it, x, y, meuble, modele, type } = pose;
  const mur = it.place === 'mur', nouveau = !a_(it.id);
  if (it.station) {
    const k = it.station, avant = emplacementStation(k);
    if (it.installation) S.achats[k] = 1;
    regleStation(k, { x: Math.round(x), y: Math.round(y) });
    const avantObstacles = OBST, avantGrille = GRILLE;
    OBST = obstacles(); grille();
    const depart = POSTES.caisse[0];
    const accessible = postesAccessibles(depart);
    OBST = avantObstacles; GRILLE = avantGrille;
    if (!accessible) {
      if (it.installation) delete S.achats[k];
      regleStation(k, avant);
      poseEl.querySelector('.pose-texte').textContent = 'Dégage l’accès aux postes';
      return;
    }
    if (it.installation) S.argent -= it.prix();
    S.cuisinePlan = { ...S.cuisinePlan, [k]: { x: ATELIER[k].x, y: ATELIER[k].y } };
    rebatir(); fermePose(); sauve(); son('construit', .6);
    return;
  }
  if (mur) {
    if (nouveau) {
      S.achats[it.id] = 1;
      if (meuble?.type === 'ardoise') {
        S.coutArdoiseMur = meuble.cout ?? it.prix();
        S.meubles.splice(S.meubles.indexOf(meuble), 1); rebatir();
      } else {
        S.argent -= it.prix();
        if (it.id === 'ardoise-mur') S.coutArdoiseMur = it.prix();
      }
    }
    S.murs[it.id] = pose.crochets[pose.index];
    son('construit', .6);
  } else {
    const candidat = { type, modele, x: Math.round(x), y: Math.round(y) };
    if (!placementAccessible(candidat, meuble)) {
      poseEl.querySelector('.pose-texte').textContent = 'Dégage un passage';
      return;
    }
    if (meuble) {
      const prix = (meuble.modele || 'formica') !== (modele || 'formica') ? it.prix() : 0;
      const cout = meuble.cout ?? (meuble.type === 'table' && meuble.x === 380 && meuble.y === 1060 ? 0 : meuble.type === 'table' ? 5 : it.prix());
      S.argent -= prix;
      Object.assign(meuble, candidat, { cout: cout + prix });
      rebatir(); son('construit', .6);
    } else if (pose.depuisMur) {
      S.meubles.push({ ...candidat, cout: S.coutArdoiseMur ?? it.prix() });
      delete S.murs['ardoise-mur']; delete S.achats['ardoise-mur']; delete S.coutArdoiseMur;
      rebatir(); son('construit', .6);
    } else S.chantiers.push({ ...candidat, cout: it.prix(), paye: 0 });
  }
  fermePose(); sauve();
  if (mur && nouveau) carte(it.id === 'ardoise-mur' ? 'ardoise' : 'deco');
}
poseEl.querySelector('.ok').onclick = valideePose;
poseEl.querySelector('.precedent').onclick = () => choisitCrochet(pose.index - 1);
poseEl.querySelector('.suivant').onclick = () => choisitCrochet(pose.index + 1);
poseEl.querySelector('.annule').onclick = fermePose;
