'use strict';
// Démarrage et boucle d’animation
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

/* ---------------- démarrage ---------------- */
let avant = 0, fps = 60;
const erreursBoucleVues = new Set();
function boucle(t) {
  // Filet de sécurité : une exception dans maj()/dessine() ne doit plus jamais
  // tuer le requestAnimationFrame (deux freezes vécus par Samuel le 14 déc.).
  // L'erreur reste visible en console (une fois par message, pour ne pas noyer
  // le téléphone), et le jeu continue à l'image suivante.
  try { boucleImage(t); } catch (e) {
    const cle = String(e && e.message || e);
    if (!erreursBoucleVues.has(cle)) { erreursBoucleVues.add(cle); console.error('[boucle]', e); }
  }
  requestAnimationFrame(boucle);
}
function boucleImage(t) {
  const brut = Math.min(.05, (t - avant) / 1000 || 0); avant = t; if (brut > 0) fps = fps * .95 + .05 / brut;
  if (quartierDebloque(S) && !chargementRue) demandeQuartier();
  if (!enPause) {
    const pas = brut * VITESSE, n = Math.ceil(VITESSE);
    for (let i = 0; i < n && !enPause; i++) maj(pas / n);
    if (quartierPret()) {
      quartier.maj(brut, positionRue());
      majClientsRueVoisine(brut * VITESSE);
    }
    if (rueFaceActive()) majRueFace(brut);
  }
  const large = quartierPret() && planLarge && !pose ? Math.max(0, Math.min(1, (heros.y - 1570) / 270)) : 0;
  const vueSurRue = Math.min(1, Math.max(0, (heros.y - 1470) / 370));
  const cadreSalle = 640 / LARGEUR_TRATTORIA;
  const salleLarge = RESTAURANT === 'trattoria' && planSalle && vw / vh < .8 && !pose ? cadreSalle + (1 - cadreSalle) * vueSurRue : 1;
  facteurVue += (salleLarge * (1 - .30 * large) - facteurVue) * (1 - Math.exp(-9 * brut));
  majCompteur(brut);
  dessine(t);
  synchroniseQuartier();
  majBoutonOuvrir();
}
// Service worker (sprint 0) : hors-ligne après première visite, mise à jour proposée
// entre deux journées seulement (décision Samuel), jamais forcée en plein service.
let majEnAttente = null;
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').then(reg => {
    reg.addEventListener('updatefound', () => { const w = reg.installing; if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) majEnAttente = reg.waiting || w; }); });
    if (reg.waiting && navigator.serviceWorker.controller) majEnAttente = reg.waiting;
  }).catch(() => {});
  let recharge = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!recharge && sessionStorage.getItem('mmc-maj-ok')) { recharge = true; location.reload(); } });
}
function proposeMajEntreJournees() {
  if (!majEnAttente) return false;
  if (confirm('Une nouvelle version du jeu est prête. La charger maintenant, entre deux journées ?')) {
    sessionStorage.setItem('mmc-maj-ok', '1'); majEnAttente.postMessage('MAJ'); majEnAttente = null; return true;
  }
  return false;
}
async function fetchJsonCritique(url) {
  for (let essai = 0; essai < 3; essai++) {
    try { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return await r.json(); }
    catch (e) { if (essai === 2) throw e; await new Promise(ok => setTimeout(ok, 600 * (essai + 1))); }
  }
}
function ecranFourEteint() {
  const c = document.getElementById('charge');
  if (c) c.innerHTML = '<div style="text-align:center;padding:24px"><h2>Le four ne s’allume pas</h2><p>Le jeu n’a pas pu charger ses images. Vérifie ta connexion, puis réessaie — ta partie est en sécurité.</p><button onclick="location.reload()" style="font:inherit;font-weight:bold;padding:12px 22px;border-radius:999px">Réessayer</button></div>';
}
(async () => {
  try { [META, ASSIS] = await Promise.all(['a/sprites.json', 'a/assis.json'].map(fetchJsonCritique)); }
  catch (e) { ecranFourEteint(); return; }
  Promise.all([charge('cabaret'), fetch('a/cabaret.json').then(r => r.json())])
    .then(([, cabaret]) => {
      if (IMG.cabaret) { ATLAS_CABARET = cabaret; Object.assign(PARISIENS, cabaret.persos); }
    }).catch(() => {});
  await Promise.all(['accueil', 'fond-n1'].map(charge));   // accueil visible d'abord (sprint 0.5)
  const critiquePrete = Promise.all(['assis', 'marco', 'marco-travail', 'n1-four', 'n1-four-allume', 'n1-four-fumee', 'four', 'four-allume', 'n4-four', 'n1-plan', 'n1-plan-pate', 'n1-plan-garnie',
    'n1-caisse', 'n1-table', 'pizza-brulee', 'case', 'sac-farine', 'porte-ouverte'].map(charge));
  chargeCandidats();   // les nouveaux candidats, ou leur silhouette d'emprunt (js/candidats.js)
  quartier = creerQuartier({ cx, img: IMG, perso, cadre, ombre, dirDe });
  if (quartierDebloque(S)) demandeQuartier();   // le revenant n'attend jamais le quartier : il arrive en fond
  if (RESTAURANT === 'trattoria' && P.has('epicerie') && ESSAI_QUARTIER && !S.epicerie) {
    histoireMarco().scene = 'facture';
    S.epicerie = { ouverte: true, stock: {huile: 3, pates: 3, bocaux: 3}, panier: null };
    sauve();
  }
  if (RESTAURANT === 'trattoria' && ESSAI_QUARTIER && P.has('jeudi') && !S.histoireMarco) {
    Object.assign(histoireMarco(), {scene:'fin', issue:'pacte'});
    heureService = 20 * 60;
    ouvreJeudiSiDisponible();
  }
  document.getElementById('charge').remove();
  rebatir();
  repareDoublons();   // personne dans les deux maisons (js/personnel.js)
  preparePersonnel();
  if (S.vus.bouge) indEl.style.opacity = 0;
  btnCarnet.classList.toggle('cache', !S.vus.encaisse);
  prepareOuverture();   // nouvelle partie : premier client à table, sa pizza au four (js/ouverture.js)
  const demarre = async () => { await critiquePrete;
    carte('intro');
    absenceAuRetour();   // les gains pendant l'absence (js/envie.js)
    // Récap de retour (sprint 2) : où on en était, en une carte, après une vraie absence.
    if (!PILOTE && S.vus.encaisse && DERNIERE_VISITE && Date.now() - DERNIERE_VISITE > 2 * 3600e3 && (S.jour || 1) > 1) {
      const envie = typeof envieDeMarco === 'function' ? envieDeMarco() : null;
      const lettres = S.fil?.lettres || 0;
      CARTES.recap = { sur: 'Bon retour, Marco', titre: `Jour ${S.jour} · ${dateTexte()}`, perso: 'marco',
        texte: `${meteoAnnonce()}. En caisse : ${francs(Math.floor(S.argent))}. ★ ${reputation().toFixed(2).replace('.', ',')}.`
          + (envie?.txt ? `\nEnvie de Marco : ${envie.txt.replace(' ›', '')}.` : '')
          + `\nDemain : ${promesseDuSoir()}`
          + (lettres ? `\n${lettres} lettre${lettres > 1 ? 's' : ''} de la Mamma dans le tiroir du comptoir.` : '') };
      const choix = [{ txt: 'Au travail !' }];
      if (lettres && typeof lettresDeNaples === 'function') choix.push({ txt: 'Relire la dernière lettre', act: () => {
        const l = lettresDeNaples()[Math.min(lettres, lettresDeNaples().length) - 1];
        if (l) { CARTES.lettreRelue = { sur: 'Lettre de Naples', titre: l[0], texte: l[1] }; setTimeout(() => carte('lettreRelue', [{ txt: 'La remettre dans le tiroir' }], true), 60); }
      } });
      setTimeout(() => carte('recap', choix, true), 500);
    }
    if (paramDev('evt') && EVENEMENTS[P.get('evt')]) {
      S.vus.encaisse = 1; btnCarnet.classList.remove('cache');
      prochainEvt = 3; dernierEvt = ''; forceEvt = P.get('evt');
    }
    requestAnimationFrame(boucle);
  };
  // page d'accueil : le titre, l'illustration, un bouton (qui débloque aussi le son sur téléphone)
  const acc = document.getElementById('accueil');
  if (PILOTE || paramDev('evt') || P.has('direct')) demarre();
  else {
    rendParties(acc, () => { acc.classList.add('cache'); initSon(); son('clochette', .5); demarre(); });
    acc.classList.remove('cache');
  }
  Promise.all([charge('clients-paris'), fetch('a/clients-paris.json').then(r => r.json())])
    .then(([, paris]) => { if (IMG['clients-paris']) Object.assign(PARISIENS, paris); }).catch(() => {});
  Promise.all([...PERSOS_CLIENTS, 'giulia', 'enzo', 'rosa', 'toni', 'albert', 'enzo-travail', 'rosa-travail', 'toni-travail', 'albert-travail',
    'affiche', 'photo', 'plante', 'drapeau', 'ardoise', 'guirlande', 'fanions', 'tableau', 'comptoir', 'n3-plan', 'fond-n1b',
    'bb-table-ronde', 't-table4', 't-terrasse', 'bb-table-ronde-plateau', 't-table4-plateau', 't-table4-dossier', 't-terrasse-plateau', 't-jardiniere', 'reverbere', 'bb-banc',
    'giuseppe', 'giuseppe-comptoir', 'assiette', 'pate-crue', 'froide', 'brulee', 'lucia', 'paulette', 'momo', 'josette', 'momo-travail', 'josette-travail', 'touriste', 'anglaise', 'critique', 'mariee', 'chat', 'accordeoniste',
    ...Object.keys(RECETTES).map(k => 'p-' + k).filter(n => META.objets[n])].map(charge));
})();
