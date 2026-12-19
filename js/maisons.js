'use strict';
// Deux restaurants, une caisse (doc de l'économie, section « Deux restaurants, une caisse », décisions de Samuel du 11 déc.).
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.
// - Le restaurant où Marco n'est pas tourne seul s'il a un pizzaiolo et une serveuse : les trois quarts de ce qu'il fait avec Marco,
//   au prorata du temps que Marco a passé ailleurs pendant le service ; sa réserve se vide ; carte vide, il ferme plus tôt.
// - Au bilan, toute la paye (les deux équipes, le gestionnaire) et les deux loyers du samedi, sur la caisse unique.
//   Quand la caisse ne suffit pas, Marco choisit qui il paie (cases précochées dans l'ordre jusqu'à épuisement de la caisse).
// - Le cahier de comptes a une partie par restaurant, puis un total.
// - Faillite : rechute du restaurant en défaut seulement ; la deuxième faillite, où qu'elle soit, met fin à la partie.

const NOMS_RESTAURANTS = { pizzeria: 'Mamma Mia Calzone', trattoria: 'La Fornace' };
const LA_MAISON = { pizzeria: 'le boui-boui', trattoria: 'la trattoria' };
const deLa = id => id === 'trattoria' ? 'de la trattoria' : 'du boui-boui';
const aLa = id => id === 'trattoria' ? 'à la trattoria' : 'au boui-boui';
const majuscule = t => t[0].toUpperCase() + t.slice(1);

function autreRestaurant() {   // l'autre restaurant, s'il existe déjà (Marco y est entré une première fois)
  if (!quartierDebloque(S)) return null;
  const id = RESTAURANT === 'trattoria' ? 'pizzeria' : 'trattoria';
  let connu = sallesEnMemoire.has(id);
  if (!connu) try { connu = localStorage.getItem(cleRestaurant(id)) !== null; } catch (e) {}
  if (!connu) return null;
  if (id === 'pizzeria' && S.bouibouiVendu) return null;   // vendu (js/personnel.js)
  if (id === 'trattoria' && !fornaceOuverte()) return null;   // pas encore achetée et inaugurée (js/fornace.js)
  const s = salleEnMemoire(id).s;
  return { id, s, nom: s.enseigne?.nom || NOMS_RESTAURANTS[id] };
}
const maisonIci = () => ({ id: RESTAURANT, s: S, nom: S.enseigne?.nom || NOMS_RESTAURANTS[RESTAURANT], ici: true });
const lesMaisons = () => [RESTAURANT === 'pizzeria' && S.bouibouiVendu || trattoriaFermee() ? null : maisonIci(), autreRestaurant()].filter(Boolean);   // boui-boui vendu : Marco n'est que de passage rue des Lilas
function sauveAutre(autre) {   // sauve() n'écrit que le restaurant où se trouve Marco
  if (sansSauvegarde || !autre || autre.ici) return;
  try { ecritSauve(cleRestaurant(autre.id), autre.s); } catch (e) {}
}
// Faire tourner un bout du jeu dans l'autre restaurant (sa réserve, sa carte, ses prix), avec la caisse et les comptes communs.
function chezMaison(maison, fn) {
  if (!maison || maison.ici || maison.s === S) return fn();
  const s0 = S, r0 = RESTAURANT;
  partageCommuns(s0, maison.s);
  Object.assign(maison.s, { argent: s0.argent, jour: s0.jour, journee: s0.journee });
  S = maison.s; RESTAURANT = maison.id;
  try { return fn(); } finally { s0.argent = S.argent; partageCommuns(S, s0); S = s0; RESTAURANT = r0; }
}

// ---------------- les équipes ----------------
function equipeDe(s) {   // les noms de l'équipe engagée dans un restaurant, d'après sa sauvegarde
  const noms = Object.keys(POSTE_EMB).filter(id => s.achats?.[id])
    .map(id => s.equipe?.[id] || (['giulia', 'toni', 'albert'].includes(id) ? s.equipe?.[POSTE_EMB[id]] || id : null));
  if (s.pizzaiolo) noms.push(s.pizzaiolo);
  if (s.achats?.lino) noms.push(s.equipe?.lino || 'lino');   // Lino, ou Aldo
  return [...new Set(noms)].filter(n => n && SALAIRES[metierPaye({ nom: n })]);
}
const gestionnaireDe = s => s.gestionnaire ? GESTIONNAIRES[s.gestionnaire.qui] : null;
function salairesAutre() {   // ce que coûtera ce soir l'équipe de l'autre restaurant
  const autre = autreRestaurant();
  if (!autre) return 0;
  return equipeDe(autre.s).reduce((t, n) => t + SALAIRES[metierPaye({ nom: n })], 0) + (gestionnaireDe(autre.s)?.salaire || 0);
}
const peutTournerSeul = s => { const n = equipeDe(s); return n.some(x => metierPaye({ nom: x }) === 'pizzaiolo') && n.some(x => metier({ nom: x }) === 'serveuse'); };

// ---------------- les comptes du jour, restaurant par restaurant ----------------
function maisonDuJour(id) {
  const j = journee(); j.maisons ||= {};
  return j.maisons[id] ||= { avec: 0, sans: 0, recettes: 0, conso: {} };
}
function serviceEnCours(id) { const j = journee(); j.svc ||= {}; return j.svc[id] ||= { servis: 0, recettes: 0, presence: 0 }; }
function noteServiMaison(n) { const m = maisonDuJour(RESTAURANT), c = serviceEnCours(RESTAURANT); m.avec++; m.recettes += n; c.servis++; c.recettes += n; }
function noteConso(k, n) { const m = maisonDuJour(RESTAURANT); m.conso[k] = (m.conso[k] || 0) + n; }
function notePresence(minutes) { serviceEnCours(RESTAURANT).presence += minutes; }

// À la fin de chaque service : on retient ce que chaque maison a fait avec Marco, puis chacune sert sans lui le temps où il était ailleurs.
function finService(m) {
  const j = journee(), duree = m.fin - m.debut, svc = j.svc || {};
  for (const maison of lesMaisons()) {
    const c = svc[maison.id], f = (c?.presence || 0) / duree;
    if (f >= .25) {
      maison.s.servicesAvec = [...(maison.s.servicesAvec || []), { taux: c.servis / f, panier: c.servis ? c.recettes / c.servis : 0 }].slice(-3);
    }
    serviceSansMarco(maison, m, Math.max(0, 1 - f));
    sauveAutre(maison);
  }
  j.svc = {};
}
function serviceSansMarco(maison, m, absence) {
  if (absence < .05) return;
  const mj = maisonDuJour(maison.id), s = maison.s;
  if (!peutTournerSeul(s)) { mj.ferme = 1; return; }   // « Fermé, le patron est à côté »
  const hist = s.servicesAvec || [];
  if (!hist.length) { mj.inconnu = 1; return; }
  const moy = k => hist.reduce((t, h) => t + h[k], 0) / hist.length;
  chezMaison(maison, () => {
    const j = journee(), n = Math.round(moy('taux') * .75 * affluence() * absence), panier = arrondiF(moy('panier') * .9);
    let servis = 0;
    for (; servis < n; servis++) {
      const carte = carteActive().filter(faisable);
      if (!carte.length) {   // plus rien à servir : la maison ferme plus tôt
        const manque = Object.keys(INGREDIENTS).find(k => carteActive().some(r => (COMPOSITION[r]?.[k] || 0) > stockDe(k)));
        mj.fermeTot = { heure: m.debut + (m.fin - m.debut) * (1 - absence + absence * servis / n), manque };
        break;
      }
      const rec = carte[Math.floor(Math.random() * carte.length)];
      for (const [k, q] of Object.entries(COMPOSITION[rec] || {})) {
        const r = reserve()[k], it = Math.min(q, r.italie);
        r.italie -= it; r.maison -= q - it;
        j.conso[k] = (j.conso[k] || 0) + q; mj.conso[k] = (mj.conso[k] || 0) + q;
      }
    }
    const gain = arrondiF(servis * panier);
    S.argent += gain; j.recettes += gain; j.servis += servis;
    mj.sans += servis; mj.recettes += gain;
  });
}

// ---------------- les communs : caisse, ardoise, chapitres, faillites ----------------
// (COMMUNS est dans js/base.js : la sauvegarde de la caisse en a besoin dès le chargement)
function partageCommuns(de, vers) { for (const k of COMMUNS) if (de[k] !== undefined) vers[k] = de[k]; }
function unitCommuns(ancien, s) {   // la première fois que Marco passe d'un restaurant à l'autre : une seule ardoise, un seul parcours
  if (!ancien.communsUnis) {
    const a = ancien.credit || { du: 0, fois: 0 }, b = s.credit || { du: 0, fois: 0 };
    ancien.credit = { du: arrondiF((a.du || 0) + (b.du || 0)), fois: Math.max(a.fois || 0, b.fois || 0) };
    ancien.chapitre = Math.max(ancien.chapitre || 1, s.chapitre || 1);
    ancien.faillites = Math.max(ancien.faillites || 0, s.faillites || 0);
    ancien.servisTotal = (ancien.servisTotal || 0) + (s.servisTotal || 0);
    ancien.communsUnis = 1;
  }
  partageCommuns(ancien, s); s.communsUnis = 1;
}

// ---------------- les loyers ----------------
// Madame Lefèvre passe le samedi soir. Faute d'argent, elle patiente une semaine : le samedi suivant, c'est le double ; sinon, faillite.
function loyerDu(s, id) {   // ce que la propriétaire demande ce soir (null : rien ce soir)
  const jour = S.jour || 1;
  if (s.loyerSamedis === undefined) s.loyerSamedis = samedisPasses(jour) - (dateDuJour().getDay() === 6 ? 1 : 0);
  const n = samedisPasses(jour) - s.loyerSamedis;
  if (n <= 0) return null;   // un retard attend le samedi suivant
  const semaine = LOYER[id] * n;
  return { semaine, du: semaine + (s.loyerRetard || 0) };
}
function regleLoyer(s, id, l, paye, nom) {   // rend la ligne du cahier, et si la maison tombe en faillite
  s.loyerSamedis = samedisPasses(S.jour || 1);
  const L = `Loyer${nom ? ' ' + nom : ''}`;
  if (paye) {
    s.loyerRetard = 0;
    return { ligne: `${L} : − ${francs(l.du)} · Madame Lefèvre, la propriétaire, passe le chercher${l.du > l.semaine ? ' (avec le retard de la semaine dernière)' : ''}.` };
  }
  if (!s.loyerRetard) { s.loyerRetard = l.du; return { ligne: `${L} : ${francs(l.du)} dus. Madame Lefèvre patiente une semaine : « Samedi prochain, ce sera le double, mon petit. »` }; }
  return { ligne: `${L} : ${francs(l.du)} dus, et rien pour les payer. Madame Lefèvre ne patientera pas une semaine de plus.`, faillite: true };
}

// ---------------- le bilan du soir ----------------
// Ce qu'il y a à payer ce soir, dans l'ordre où les cases sont précochées : l'équipe autour de Marco, l'autre équipe, le gestionnaire, les loyers.
function dettesDuSoir() {
  const maisons = lesMaisons(), deux = maisons.length > 1, dettes = [];
  for (const m of maisons) {
    const noms = m.ici ? [...equipe, ...(enCourse ? [enCourse] : [])].filter(a => !a.fin && SALAIRES[metierPaye(a)]).map(a => a.nom) : equipeDe(m.s);
    for (const n of noms) dettes.push({ type: 'salaire', maison: m.id, qui: n, nom: NOM_AFF[n] || n, montant: SALAIRES[metierPaye({ nom: n })] });
  }
  for (const m of maisons) {
    const g = gestionnaireDe(m.s);
    if (g?.salaire) dettes.push({ type: 'salaire', maison: m.id, qui: 'gestionnaire', nom: g.nom, montant: g.salaire });
  }
  for (const m of maisons) {
    const l = loyerDu(m.s, m.id);
    if (l) dettes.push({ type: 'loyer', maison: m.id, loyer: l, nom: `Loyer ${deux ? deLa(m.id) : ''}`.trim(), montant: l.du });
  }
  return dettes;
}
function precoche(dettes, caisse) {   // dans l'ordre, tant que la caisse suffit
  let reste = Math.max(0, caisse);
  for (const d of dettes) { d.paye = d.montant <= reste + 1e-9; if (d.paye) reste -= d.montant; }
}
function ouvreBilan() {
  bilanEnCours = true;
  recettesSuite();   // le triporteur, l'épicerie, les Boulevards (js/suite.js)
  const dettes = dettesDuSoir(), total = dettes.reduce((t, d) => t + d.montant, 0);
  precoche(dettes, S.argent);
  if (total <= S.argent + 1e-9) { regleBilan(dettes); return; }
  // la caisse ne suffit pas : Marco choisit
  const manque = arrondiF(total - S.argent);
  CARTES.choixPaye = { sur: `Jour ${journee().jour} · 22 h, la caisse ne suffit pas`, titre: `Ce soir, il manque ${francs(manque)}`,
    texte: `En caisse : ${francs(Math.max(0, S.argent))}. Qui Marco paie-t-il ce soir ? Un employé impayé travaillera moins vite ; un loyer impayé attend une semaine, puis c’est le double.`,
    contenu: el => listeChoixPaye(el, dettes) };
  carte('choixPaye', [{ txt: 'Payer ceux-là', act: () => regleBilan(dettes) }], true);
}
function listeChoixPaye(el, dettes) {
  el.className = 'extra choix-paye';
  const caisse = Math.max(0, S.argent), lignes = [];
  const pied = document.createElement('div'); pied.className = 'reste';
  const maj = () => {
    const pris = dettes.reduce((t, d) => t + (d.paye ? d.montant : 0), 0);
    pied.textContent = `Reste en caisse : ${francs(arrondiF(caisse - pris))}`;
    for (const [d, box] of lignes) box.disabled = !d.paye && pris + d.montant > caisse + 1e-9;
  };
  for (const d of dettes) {
    const l = document.createElement('label'), box = document.createElement('input');
    box.type = 'checkbox'; box.checked = !!d.paye;
    box.onchange = () => { d.paye = box.checked; maj(); };
    const qui = d.type === 'loyer' ? d.nom : `${d.nom} ${aLa(d.maison)}`;
    l.append(box, document.createTextNode(` ${qui}`), Object.assign(document.createElement('b'), { textContent: francs(d.montant) }));
    el.appendChild(l); lignes.push([d, box]);
  }
  el.appendChild(pied); maj();
}
function regleBilan(dettes) {
  const j = journee(), maisons = lesMaisons(), deux = maisons.length > 1;
  const paye = dettes.filter(d => d.paye).reduce((t, d) => t + d.montant, 0);
  S.argent -= paye;
  // l'ardoise de Giuseppe : une seule, remboursée avec ce qui reste
  const credit = reserve() && S.credit;
  let rembourse = 0;
  if (credit.du > 0 && S.argent > 0) {
    rembourse = Math.min(credit.du, S.argent); S.argent -= rembourse; credit.du = arrondiF(credit.du - rembourse);
    if (credit.du <= 0) { credit.du = 0; credit.fois = 0; }
  }
  const f = v => v.toFixed(2).replace('.', ',');
  const pl = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
  const lignes = [], faillites = [], giulia = [];
  // Bilan en 4 temps (19 déc.) : mêmes lignes, mêmes chiffres, présentés en quatre cartes.
  // lignes garde l'ordre historique (CARTES.bilan, texte complet) ; les temps répartissent l'affichage.
  const temps = { journee: [], paye: [], comptes: [], mot: [] };
  const pose = (t, ...ls) => { lignes.push(...ls); temps[t].push(...ls); };
  let impaye = 0, tousPayes = true;
  for (const m of maisons) {
    const mj = maisonDuJour(m.id), avecMarco = mj.avec > 0 || (ouvertAujourdhui(m.id) && !mj.sans);
    if (deux) { pose('journee', `— ${majuscule(LA_MAISON[m.id])}, ${avecMarco ? 'avec' : 'sans'} Marco —`); temps.paye.push(`— ${majuscule(LA_MAISON[m.id])} —`); }
    const servis = mj.avec + mj.sans;
    if (deux) {
      if (servis || !mj.ferme) pose('journee', pl(servis, 'client') + ' servi' + (servis > 1 ? 's' : '') + (mj.avec && mj.sans ? ` (${mj.sans} sans Marco)` : '') + '.');
      if (mj.ferme) pose('journee', `${mj.avec ? 'Sans Marco, rideau baissé' : 'Rideau baissé'} : « Fermé, le patron est à côté » (il faut un pizzaiolo et une serveuse).`);
      if (mj.fermeTot) pose('journee', `Plus de ${INGREDIENTS[mj.fermeTot.manque]?.nom.toLowerCase() || 'rien'} à ${Math.floor(mj.fermeTot.heure / 60)} h : ${LA_MAISON[m.id]} a fermé plus tôt.`);
      pose('journee', `Recettes : ${francs(arrondiF(mj.recettes))}`);
    }
    const sal = dettes.filter(d => d.maison === m.id && d.type === 'salaire');
    if (sal.length) {
      const du = sal.reduce((t, d) => t + d.montant, 0), verse = sal.filter(d => d.paye).reduce((t, d) => t + d.montant, 0);
      pose('paye', `Salaires : − ${francs(verse)}${verse < du ? ' sur ' + francs(du) : ''} (${sal.map(d => d.nom).join(', ')})`);
      const nonPayes = sal.filter(d => !d.paye);
      if (nonPayes.length) {
        impaye += du - verse; tousPayes = false;
        m.s.impayes = (m.s.impayes || 0) + 1;
        if (nonPayes.some(d => d.qui === 'giulia')) { m.s.giuliaImpayee = (m.s.giuliaImpayee || 0) + 1; giulia.push(1); }
      } else if (m.s.impayes) { m.s.impayes--; if (!m.s.impayes) pose('paye', `Tout le monde est payé : l’équipe ${deux ? deLa(m.id) + ' ' : ''}retrouve le sourire.`); }
    }
    for (const d of dettes.filter(d => d.maison === m.id && d.type === 'loyer')) {
      const r = regleLoyer(m.s, m.id, d.loyer, d.paye, '');
      pose('paye', r.ligne); if (r.faillite) faillites.push(m.id);
    }
    if (!dettes.some(d => d.maison === m.id && d.type === 'loyer')) loyerDu(m.s, m.id);   // note le samedi passé, même sans loyer dû
  }
  // le total
  if (deux) pose('comptes', '— Total —');
  else { const l0 = pl(j.servis, 'client') + ' servi' + (j.servis > 1 ? 's' : '') + (j.faches ? `, ${pl(j.faches, 'client')} reparti${j.faches > 1 ? 's' : ''} fâché${j.faches > 1 ? 's' : ''}` : '') + '.', l1 = `Recettes : ${francs(j.recettes)}`;
    lignes.unshift(l0, l1); temps.journee.push(l0, l1); }
  if (deux && j.faches) pose('journee', `${pl(j.faches, 'client')} reparti${j.faches > 1 ? 's' : ''} fâché${j.faches > 1 ? 's' : ''}.`);
  const depenses = Math.max(0, j.argentDebut + j.recettes + (j.vente || 0) - S.argent), solde = S.argent - j.argentDebut;
  const autres = Math.max(0, depenses - j.courses - paye - rembourse - (j.indemnites || 0) - (j.fornace || 0));
  if (j.vente) pose('comptes', `Vente du boui-boui : + ${francs(j.vente)}`, `Marco : « ${penseeVente(j.repreneur || 'rodrigues')} »`);   // la pensée du cahier (js/personnel.js)
  if (j.indemnites) pose('comptes', `Indemnités de départ : − ${francs(j.indemnites)}`);
  if (j.fornace) pose('comptes', `La Fornace, bail et travaux : − ${francs(j.fornace)}`);   // js/fornace.js
  if (j.courses) pose('comptes', `Courses : − ${francs(j.courses)}`);
  if (autres >= .05) pose('comptes', `Achats pour la salle : − ${francs(autres)}`);
  if (rembourse) pose('paye', `Ardoise de l’épicier : − ${francs(rembourse)}` + (credit.du ? `, il reste ${francs(credit.du)}` : ', soldée'));
  const rep = reputation(), ecart = j.repDebut == null ? 0 : rep - j.repDebut;
  const etoiles = `★ ${f(rep)}` + (Math.abs(ecart) >= .01 ? ` (${ecart > 0 ? '+' : '−'}${f(Math.abs(ecart))})` : '');
  const autre = maisons.find(m => !m.ici);
  pose('comptes', `${solde >= 0 ? 'Gagné' : 'Perdu'} aujourd’hui : ${francs(Math.abs(arrondiF(solde)))} · ` + (!maisons.some(m => m.ici) && autre ? `★ ${f(chezMaison(autre, reputation))} ${aLa(autre.id)}` : autre ? `${etoiles} ${aLa(RESTAURANT)}, ★ ${f(chezMaison(autre, reputation))} ${aLa(autre.id)}` : etoiles));
  if (impaye) pose('paye', `Pas de quoi payer tout le monde : il manque ${francs(impaye)}. L’équipe fait grise mine et travaillera moins vite.`);
  if (giulia.length) pose('paye', 'Giulia ne dit rien. Mais elle s’en souviendra.');
  if (j.partagees) pose('mot', `${j.partagees > 1 ? j.partagees + ' pizzas restaient' : 'Une pizza restait'} : Marco ${j.partagees > 1 ? 'les a données' : 'l’a donnée'} à l’équipe, qui a le sourire.`);
  const mot = motDuSoir(solde); if (mot) pose('mot', mot);   // un mot de l'équipe rassemblée autour du chef
  if (!j.servisComptes) { S.servisTotal = (S.servisTotal || 0) + j.servis; j.servisComptes = 1; }   // une seule fois par soir (servisCumul, js/envie.js)
  // le chapitre compte l'exploitation seule (décision de Samuel, 11 déc.) : recettes moins courses, salaires et loyers dus ; les meubles achetés n'en font pas un soir perdu
  const exploitation = j.recettes - (j.courses || 0) - dettes.filter(d => d.type === 'salaire' || d.type === 'loyer').reduce((t, d) => t + (d.montant || 0), 0);
  pose('mot', ...lignesSuite());
  const pensee = chapitreDuSoir(exploitation, tousPayes); if (pensee) pose('mot', pensee);   // l'ascension de Marco : une pensée, pas une liste
  pose('mot', ...filDuSoir(), 'Demain : ' + promesseDuSoir());   // le fil de Naples et la promesse du soir (js/fil.js, js/envie.js)
  // faillite : loyer d'une maison impayé deux samedis, ou son équipe impayée trois soirs, caisse vide et plus de crédit
  for (const m of maisons) if ((m.s.impayes || 0) >= 3 && S.argent < 1 && !creditPossible() && !faillites.includes(m.id)) faillites.push(m.id);
  S.failliteAVenir = faillites.length ? faillites : false;
  for (const m of maisons) m.s.hier = { ...maisonDuJour(m.id).conso };
  if (autre) { partageCommuns(S, autre.s); sauveAutre(autre); }
  // L'argent est déjà pris ci-dessus : poser bilanFait dès maintenant, sinon recharger pendant
  // les quatre temps relançait le bilan et payait deux fois (risque préexistant, allongé par les 4 cartes).
  S.bilanFait = j.jour;
  CARTES.bilan = { sur: `Jour ${j.jour} · 22 h, on baisse le rideau`, titre: 'Le cahier de comptes', texte: lignes.join('\n') };
  if (!temps.paye.some(l => !l.startsWith('— '))) temps.paye = ['Personne à payer ce soir.'];
  const titres = ['La journée', 'La paye et les dettes', 'Les comptes', 'Le mot du soir'];
  [temps.journee, temps.paye, temps.comptes, temps.mot].forEach((ls, i) => {
    CARTES['bilan' + (i + 1)] = { sur: `Jour ${j.jour} · 22 h, on baisse le rideau · ${i + 1}/4`, titre: titres[i], texte: ls.join('\n') };
    carte('bilan' + (i + 1), i < 3 ? [{ txt: 'Suite' }] : [{ txt: impaye ? 'Fermer sans tout payer' : 'Payer et fermer', act: payeEtFerme }], true);
  });
  sauve();
}

// Le matin, le gestionnaire refait la réserve de la trattoria, où que soit Marco
function coursesDuMatin() {
  if (reserveTrattoria()) return coursesDuGestionnaire();
  const autre = autreRestaurant();
  if (autre?.id !== 'trattoria' || !autre.s.gestionnaire) return null;
  const txt = chezMaison(autre, coursesDuGestionnaire);
  sauveAutre(autre);
  return txt && 'À la trattoria · ' + txt;
}
