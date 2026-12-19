'use strict';
// Démarrage et boucle d’animation
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

/* ---------------- démarrage ---------------- */
let avant = 0, fps = 60;
const erreursBoucle = new Set();
// Filet de sécurité (repris de la branche de Muse, 17 déc.) : une erreur dans une image ne fige plus le jeu.
// Elle est signalée une fois (et remontée telle quelle en local, pour que les tests la voient), l'image suivante repart.
function boucle(t) {
  try { boucleImage(t); } catch (e) {
    const cle = String(e && e.message || e);
    if (!erreursBoucle.has(cle)) { erreursBoucle.add(cle); console.error('[boucle]', e); if (MODE_DEV) setTimeout(() => { throw e; }); }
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
async function jsonCritique(url) {   // réseau du téléphone capricieux : trois essais avant d'abandonner
  for (let essai = 0; ; essai++) {
    try { const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); return await r.json(); }
    catch (e) { if (essai >= 2) throw e; await new Promise(ok => setTimeout(ok, 600 * (essai + 1))); }
  }
}
(async () => {
  try { [META, ASSIS] = await Promise.all(['a/sprites.json', 'a/assis.json'].map(jsonCritique)); }
  catch (e) {
    const c = document.getElementById('charge');
    if (c) c.innerHTML = '<div style="text-align:center;padding:24px">Le four ne s’allume pas : le jeu n’a pas pu se charger.<br>Vérifie ta connexion. Ta partie, elle, ne risque rien.<br><br><button onclick="location.reload()" style="font:inherit;padding:12px 22px;border-radius:999px">Réessayer</button></div>';
    return;
  }
  Promise.all([charge('cabaret'), fetch('a/cabaret.json').then(r => r.json())])
    .then(([, cabaret]) => {
      if (IMG.cabaret) { ATLAS_CABARET = cabaret; Object.assign(PARISIENS, cabaret.persos); Object.keys(cabaret.persos).filter(n => META.persos[n]).forEach(n => charge(n)); }
    }).catch(() => {});
  await Promise.all(['fond-n1', 'accueil', 'assis', 'marco', 'marco-travail', 'n1-four', 'n1-four-allume', 'n1-four-fumee', 'four', 'four-allume', 'n4-four', 'n1-plan', 'n1-plan-pate', 'n1-plan-garnie',
    'n1-caisse', 'n1-table', 'pizza-brulee', 'case', 'sac-farine', 'porte-ouverte'].map(charge));
  chargeCandidats();   // les nouveaux candidats, ou leur silhouette d'emprunt (js/candidats.js)
  quartier = creerQuartier({ cx, img: IMG, perso, cadre, ombre, dirDe });
  if (quartierDebloque(S)) await demandeQuartier();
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
  const demarre = () => {
    carte('intro');
    if (sauvegardeReparee) annonce('La sauvegarde était abîmée : la copie de secours a repris la partie.');
    absenceAuRetour();   // les gains pendant l'absence (js/envie.js)
    if (P.get('evt') && EVENEMENTS[P.get('evt')]) {
      S.vus.encaisse = 1; btnCarnet.classList.remove('cache');
      prochainEvt = 3; dernierEvt = ''; forceEvt = P.get('evt');
    }
    requestAnimationFrame(boucle);
  };
  // page d'accueil : le titre, l'illustration, un bouton (qui débloque aussi le son sur téléphone)
  const acc = document.getElementById('accueil');
  if (PILOTE || P.get('evt') || P.has('direct')) demarre();
  else {
    rendParties(acc, () => { acc.classList.add('cache'); initSon(); son('clochette', .5); demarre(); });
    acc.classList.remove('cache');
  }
  Promise.all([charge('clients-paris'), fetch('a/clients-paris.json').then(r => r.json())])
    .then(([, paris]) => { if (IMG['clients-paris']) { Object.assign(PARISIENS, paris);
      Object.keys(paris).filter(n => META.persos[n]).forEach(n => charge(n)); } }).catch(() => {});   // leurs planches 8 directions (19 déc.)
  Promise.all([...PERSOS_CLIENTS, 'giulia', 'enzo', 'rosa', 'toni', 'albert', 'enzo-travail', 'rosa-travail', 'toni-travail', 'albert-travail',
    'affiche', 'photo', 'plante', 'drapeau', 'ardoise', 'guirlande', 'fanions', 'tableau', 'comptoir', 'n3-plan', 'fond-n1b',
    'bb-table-ronde', 't-table4', 't-terrasse', 'bb-table-ronde-plateau', 't-table4-plateau', 't-table4-dossier', 't-terrasse-plateau', 't-jardiniere', 'reverbere', 'bb-banc',
    'assiette', 'pate-crue', 'froide', 'brulee', 'lucia', 'paulette', 'momo', 'josette', 'momo-travail', 'josette-travail', 'touriste', 'anglaise', 'critique', 'mariee', 'chat', 'accordeoniste', 'bouquet',
    ...Object.keys(RECETTES).map(k => 'p-' + k).filter(n => META.objets[n])].map(charge));
})();
