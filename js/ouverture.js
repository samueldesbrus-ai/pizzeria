'use strict';
// La première minute d'une nouvelle partie : premier franc en moins de 20 secondes, chiffres qui montent
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

/* ---------------- la première minute (nouvelle partie au boui-boui) ----------------
   Marco a enfourné avant d'ouvrir : un client attend déjà à table, sa Margherita est au four.
   Sortir, servir (« Pour le chef ! » : 50 centimes), encaisser : le premier franc tombe vers 12 s.
   Le 2e client entre pendant que le 1er mange : on apprend à pétrir avec lui.
   Puis un but : de quoi payer une 2e table (9 F) ; la carte du carnet arrive à ce moment-là.
   S.ouverture : 'attend' (client pas encore installé) → 'service' → 'but' → 'fini'. Absent sur les anciennes parties. */
const OUVERTURE = { cuisson: 3, repas: 2.5, pourboire: .5 };
const butOuverture = () => CATALOGUE.find(i => i.id === 'table').prix();   // le prix de la 2e table (9 F)
const premiereMinute = () => S.ouverture && S.ouverture !== 'fini';

// Appelée au démarrage : seulement pour une partie neuve du boui-boui (rien vu, rien gagné).
function prepareOuverture() {
  if (S.ouverture === 'service' && !S.vus.encaisse && !clients.length) {   // page rechargée avant le premier encaissement : on remet la scène
    delete S.vus.sortie; delete S.vus.servi; S.ouverture = 'attend'; sauve(); return;
  }
  if (S.ouverture || RESTAURANT !== 'pizzeria' || ESSAI_QUARTIER || P.get('evt')) return;
  if (S.vus.petri || S.vus.sortie || S.vus.encaisse || S.argent > 0 || clients.length) return;
  S.ouverture = 'attend'; sauve();
}
// À chaque image tant que le premier client n'est pas installé (son image peut arriver après le démarrage).
function majOuverture() {
  if (S.ouverture === 'attend') {
    prochaineArrivee = Math.max(prochaineArrivee, 1);   // personne d'autre n'entre avant lui
    const nom = ['ouvrier', 'etudiant', 'jeunefemme', 'mamie'].find(n => IMG[n]), place = TABLES[0]?.places[0];
    if (!nom || !place || place.client) return;
    const c = arrivee(nom, place, true, faisable('margherita') ? 'margherita' : null);
    if (!c) return;
    Object.assign(c, { x: place.x, y: place.y, chemin: null, etat: 'attend', t: 0, premier: true });
    installeClient(c);
    FOUR.dedans.push({ r: c.commande, t: RECETTES[c.commande].four - OUVERTURE.cuisson, premiere: true });   // elle ne brûlera pas
    S.ouverture = 'service'; sauve();
  }
  if (S.ouverture === 'but' && (S.argent >= butOuverture() || nb('table') >= 2)) {
    S.ouverture = 'fini'; sauve();
    if (nb('table') < 2) carte('carnet');
  }
}
// Le premier client servi laisse 50 centimes sur la table ; le 2e client entre aussitôt.
function servicePremierClient(c) {
  if (!c.premier || !premiereMinute()) return;
  S.argent += OUVERTURE.pourboire;
  effets.push({ type: 'texte', txt: '+' + francs(OUVERTURE.pourboire) + ' · « Pour le chef ! »', x: c.x, y: c.y - 170, t: 0 });
  voleePieces(c.x, c.y - 90, 2);
  son('piece', .35);
  prochaineArrivee = Math.min(prochaineArrivee, .8);
}
// Premier encaissement : la suite du guidage (pétrir, enfourner), puis le but de la 2e table.
function premierEncaissement() {
  if (S.ouverture !== 'service') return false;
  S.ouverture = 'but'; sauve();
  prochaineArrivee = Math.min(prochaineArrivee, 3);
  return true;
}
// Le texte du but, sous les compteurs, une fois le guidage fini.
function texteBut() {
  if (S.ouverture !== 'but' || !S.vus.petri || !S.vus.enfourne) return '';
  const but = butOuverture();
  return 'Objectif : une 2e table · ' + francs(Math.min(but, Math.floor(S.argent * 20 + 1e-6) / 20)) + ' / ' + francs(but);
}

/* ---------------- chiffres qui montent ---------------- */
// Des pièces partent du point du monde (x, y) et volent jusqu'au compteur d'argent.
function voleePieces(x, y, n = 3) {
  const cible = argentEl.querySelector('img')?.getBoundingClientRect();
  if (!cible || document.hidden) return;
  const sx = (x - cam.x) * zoom, sy = (y - cam.y) * zoom;
  for (let i = 0; i < n; i++) {
    const p = document.createElement('img');
    p.src = 'a/pieces.webp'; p.className = 'piece-volante'; p.alt = '';
    p.style.left = sx - 12 + 'px'; p.style.top = sy - 12 + 'px';
    document.body.appendChild(p);
    const dx = cible.left + cible.width / 2 - sx, dy = cible.top + cible.height / 2 - sy;
    const ecart = (i - (n - 1) / 2) * 28;
    const vol = p.animate([
      { transform: 'translate(0,0) scale(.7)', opacity: 0 },
      { transform: `translate(${ecart}px,-40px) scale(1.1)`, opacity: 1, offset: .25 },
      { transform: `translate(${dx}px,${dy}px) scale(.8)`, opacity: 1 },
    ], { duration: 650 + i * 90, easing: 'cubic-bezier(.5,0,.6,1)' });
    vol.onfinish = () => { p.remove(); argentEl.classList.add('bump'); setTimeout(() => argentEl.classList.remove('bump'), 140); };
  }
}
// Le compteur défile vers la somme quand elle monte (en 0,6 s environ) ; il suit tout de suite quand elle baisse.
let sommeAffichee = null;
function majCompteur(dt) {
  if (sommeAffichee === null || S.argent < sommeAffichee) sommeAffichee = S.argent;
  else if (S.argent > sommeAffichee) sommeAffichee = Math.min(S.argent, sommeAffichee + Math.max(.05, (S.argent - sommeAffichee) * dt * 5));
  const txt = francs(Math.floor(sommeAffichee * 20 + 1e-6) / 20);
  if (sommeEl.textContent !== txt) sommeEl.textContent = txt;
}
