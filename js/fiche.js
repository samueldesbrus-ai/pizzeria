'use strict';
// La fiche d'un employé : on le touche, un petit encart montre son caractère, ce qu'il fait, son moral,
// et quatre phrases que Marco peut lui dire (choix de Samuel, 13 déc. : « phrases prêtes avec un effet »).
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

// Le moral (0 à 10, 5 = neutre) : S.moral[nom], commun aux deux maisons (on garde son moral en changeant de maison).
// Il règle le pas (±10 %) et la distraction (moitié moins à 10, moitié plus à 0). Il revient d'un cran vers 5 chaque matin.
const MORAL_NEUTRE = 5, ATTENTE_MOT = 40;   // secondes de jeu entre deux phrases à la même personne
const moralDe = nom => Math.max(0, Math.min(10, S.moral?.[nom] ?? MORAL_NEUTRE));
function changeMoral(nom, d) { (S.moral ||= {})[nom] = Math.max(0, Math.min(10, moralDe(nom) + d)); sauve(); }
// appelés par va() et ia() (js/equipe.js)
const entrain = a => (1 + (moralDe(a.nom) - MORAL_NEUTRE) * .02) * (a.elanJusque > a.t ? a.elan : 1);
const facteurDistrait = a => a.concentreJusque > a.t ? 0 : 1.5 - moralDe(a.nom) * .1;
function matinMoral() {   // chaque matin, le moral revient d'un cran vers le neutre ; une paye manquée le fait baisser
  for (const n of Object.keys(S.moral || {})) S.moral[n] = moralDe(n) + Math.sign(MORAL_NEUTRE - moralDe(n));
  if (S.impayes) for (const a of equipe) if (a.nom !== 'marco') changeMoral(a.nom, -1);
  S.motsDuJour = {};
}

const FEMININ = ['giulia', 'lucia', 'paulette', 'josette', 'rosa', 'yvette', 'mireille', 'conchita', 'ginette', 'mado'];
const NOM_METIER = { serveuse: ['Serveur', 'Serveuse'], commis: ['Commis', 'Commis'], caissier: ['Caissier', 'Caissière'], pizzaiolo: ['Pizzaiolo', 'Pizzaiola'] };
const metierFiche = a => { const m = metierPaye(a); return m ? NOM_METIER[m][FEMININ.includes(a.nom) ? 1 : 0] : 'Équipe'; };
const MORAL_MOTS = ['Au plus bas', 'Au plus bas', 'Maussade', 'Pas fameux', 'Fatigué', 'Ça va', 'Ça va bien', 'De bonne humeur', 'De bonne humeur', 'Ravi', 'Aux anges'];
const moralTexte = a => { const t = MORAL_MOTS[Math.round(moralDe(a.nom))]; return FEMININ.includes(a.nom) && /(é|i)$/.test(t) ? t + 'e' : t; };
function giuliaLien() {   // ce que Marco sait d'elle : les fils avancés (js/paroles.js)
  const p = S.giulia?.pas || 0;
  return p >= 5 ? 'Proche de vous' : p >= 3 ? 'Elle vous fait confiance' : p >= 1 ? 'Elle se confie un peu' : 'Encore discrète';
}
const DISTRAIT_FICHE = { giulia: 'Rêvasse', lino: 'Dans la lune', nanard: 'Somnole sur la farine', henri: 'Sort fumer', gennaro: 'Fait voler la pâte' };
function etatActuel(a) {   // une ligne : ce qu'il fait en ce moment
  if (a.rentre) return FEMININ.includes(a.nom) ? 'Rentrée chez elle' : 'Rentré chez lui';
  if (soir && soir.etape !== 'nuit') return 'Attend le mot du soir';
  if (a.pause > 0 || a.distrait) return DISTRAIT_FICHE[a.nom] || 'Dans la lune';
  if (a.tient?.k === 'pizza') return `Porte une ${RECETTES[a.tient.r]?.nom || 'pizza'}`;
  if (a.tient?.k === 'pate') return 'Porte une pâte';
  if (a.travail === 'petrit') return 'Pétrit la pâte';
  if (a.travail === 'enfourne') return 'Enfourne';
  if (a.travail === 'encaisse') return 'Encaisse';
  const p = a.poste;
  if (p === 'four' || p === 'fourAnnexe' || p === 'annexe') return 'Surveille le four';
  if (p === 'plan' || PREPARATION?.[p]) return 'Au plan de travail';
  if (p === 'caisse') return 'À la caisse';
  if (p === 'passe') return 'À la passe';
  if (a.bouge) return 'En chemin';
  return restaurantOuvert() ? 'Attend du travail' : 'Attend l’ouverture';
}

// ---------------- les quatre phrases ----------------
// Chaque phrase : ce que dit Marco, puis la réponse (selon le moral), et l'effet.
const REPONSES = {
  encourage: { haut: ['On les aura, patron !', 'Comptez sur moi !', 'Allez, en avant !'], bas: ['Je fais ce que je peux…', 'Si vous le dites.', 'Bon. J’y retourne.'] },
  felicite: { haut: ['Merci, patron ! Ça fait plaisir.', 'Oh… merci.', 'Je le dirai à ma mère !'], deja: ['Vous me l’avez déjà dit, patron.', 'Encore ? Vous allez me gâter.'] },
  recadre: { haut: ['Oui, patron. Pardon.', 'D’accord, d’accord…', 'Je me concentre.'], bas: ['Toujours sur mon dos !', 'Facile à dire…', 'Hm.'] },
  bavarde: { service: ['Pas maintenant, patron, ça déborde !', 'On en parle après le service ?'], calme: ['Ça fait du bien de souffler un peu.', 'Vous savez, je me plais ici.', 'Le quartier vous aime bien, vous savez.'] },
};
const MOTS_MARCO_FICHE = {
  encourage: ['Courage, on y est presque !', 'Allez, on tient le coup !'],
  felicite: ['Bravo, beau travail !', 'Tu fais du bon boulot.'],
  recadre: ['Un peu plus de sérieux, s’il te plaît.', 'On se concentre, hein ?'],
  bavarde: ['Alors, comment ça va ?', 'Tu as cinq minutes ?'],
};
const PHRASES_FICHE = [
  { id: 'encourage', txt: 'Encourager', aide: 'Plus vite une minute' },
  { id: 'felicite', txt: 'Féliciter', aide: 'Le moral, une fois par jour' },
  { id: 'recadre', txt: 'Recadrer', aide: 'Plus de rêverie, moins de moral' },
  { id: 'bavarde', txt: 'Bavarder', aide: 'Au calme : on se connaît mieux' },
];
// Renvoie la réponse de l'employé et applique l'effet.
function effetPhrase(a, id) {
  const moral = moralDe(a.nom), vus = (S.motsDuJour ||= {})[a.nom] ||= {}, service = momentParole() === 'service';
  let rep;
  if (id === 'encourage') {
    a.elan = moral >= 3 ? 1.12 : 1.05; a.elanJusque = a.t + 60;
    if (!vus.encourage) changeMoral(a.nom, 1);
    rep = replique(moral >= 3 ? REPONSES.encourage.haut : REPONSES.encourage.bas);
  } else if (id === 'felicite') {
    if (vus.felicite) rep = replique(REPONSES.felicite.deja);   // la flatterie s'use : une fois par jour
    else { changeMoral(a.nom, 2); rep = replique(REPONSES.felicite.haut); }
  } else if (id === 'recadre') {
    a.concentreJusque = a.t + 120; a.pause = 0; a.distrait = false; a.elan = 1.05; a.elanJusque = a.t + 120;
    changeMoral(a.nom, vus.recadre ? -3 : -2);
    if (a.nom === 'giulia' && S.giulia) S.giulia.echanges = Math.max(0, (S.giulia.echanges || 0) - 2);   // elle se ferme un peu
    rep = replique(moral >= 4 ? REPONSES.recadre.haut : REPONSES.recadre.bas);
  } else {
    if (service) { a.pause = 2; rep = replique(REPONSES.bavarde.service); }   // en plein service, on la retarde
    else {
      if (!vus.bavarde) changeMoral(a.nom, 1);
      const l = a.nom === 'giulia' ? ligneGiulia('calme') : ligneEquipe(a);   // Giulia : le fil de ses confidences avance
      if (l) return { rep: l[0], suite: l[1], giulia: a.nom === 'giulia' };
      rep = replique(REPONSES.bavarde.calme);
    }
  }
  vus[id] = 1; sauve();
  return { rep };
}

// ---------------- l'encart ----------------
const ficheEl = document.getElementById('fiche');
let ficheDe = null, ficheMaj = 0;
function employeSous(x, y) {   // en coordonnées du monde ; les pieds de l'acteur sont en (a.x, a.y)
  let meilleur = null, dMin = Infinity;
  for (const a of equipe) {
    if (a === heros || a.rentre || a.x === undefined) continue;
    if (Math.abs(x - a.x) > 48 || y < a.y - 170 || y > a.y + 20) continue;
    const d = Math.hypot(x - a.x, y - (a.y - 80)); if (d < dMin) { dMin = d; meilleur = a; }
  }
  return meilleur;
}
// Un toucher bref sur la toile (js/ecran.js) : ouvre la fiche de l'employé touché, sinon ferme celle qui est ouverte.
function toucheMonde(sx, sy) {
  if (enPause || pose) return false;
  const a = employeSous(sx / zoom + cam.x, sy / zoom + cam.y);
  if (a) { ouvreFiche(a); return true; }
  if (ficheDe) { fermeFiche(); return false; }
  return typeof toucheMeuble === 'function' && toucheMeuble(sx, sy);   // un meuble touché : Marco y va (js/toucher.js)
}
function ouvreFiche(a) {
  ficheDe = a; initSon(); son('clic', .3);
  const pc = ficheEl.querySelector('canvas'); dessinePerso(pc, a.nom);
  ficheEl.querySelector('h3').textContent = NOM_EQUIPE(a.nom);
  ficheEl.querySelector('.metier').textContent = metierFiche(a) + (SALAIRES[metierPaye(a)] ? ` · ${SALAIRES[metierPaye(a)]} F le soir` : '');
  ficheEl.querySelector('.caractere').textContent = SUR_LA_CARTE[a.nom] || '';
  const bt = ficheEl.querySelector('.phrases'); bt.replaceChildren(...PHRASES_FICHE.map(p => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.id = p.id;
    b.innerHTML = '<b></b><small></small>'; b.querySelector('b').textContent = p.txt; b.querySelector('small').textContent = p.aide;
    b.onclick = () => direPhrase(p.id); return b;
  }));
  ficheEl.hidden = false; ficheMaj = 0; majFiche(0, true);
}
function fermeFiche() { ficheDe = null; ficheEl.hidden = true; }
ficheEl.querySelector('.fermer').onclick = fermeFiche;
function direPhrase(id) {
  const a = ficheDe; if (!a || !equipe.includes(a)) return fermeFiche();
  if (a.t - (a.dernierMot ?? -999) < ATTENTE_MOT) return;
  a.dernierMot = a.t;
  const marco = replique(MOTS_MARCO_FICHE[id]), r = effetPhrase(a, id);
  bullesEquipe = bullesEquipe.filter(b => b.qui !== a && b.qui !== heros);
  bullesEquipe.push({ qui: heros, texte: marco, t: 0, duree: 2.4 }, { qui: a, texte: r.rep, t: -2.4, duree: 3.4 });
  if (r.suite) bullesEquipe.push({ qui: heros, texte: r.suite, t: -5.8, duree: 2.6 });
  prochaineBulle = Math.max(prochaineBulle, 12);
  son('clic', .2); majFiche(0, true);
}
function majFiche(dt, force) {   // appelée par maj() (js/boucle.js) : l'état change en direct
  if (!ficheDe) return;
  if (!equipe.includes(ficheDe) || ficheDe.rentre || carnetOuvert || carteEl.classList.contains('ouverte')) return fermeFiche();
  if (!force && (ficheMaj -= dt) > 0) return; ficheMaj = .4;
  const a = ficheDe, m = moralDe(a.nom);
  ficheEl.querySelector('.etat').textContent = etatActuel(a);
  ficheEl.querySelector('.moral').textContent = moralTexte(a);
  ficheEl.querySelector('.jauge').style.setProperty('--m', m / 10);
  ficheEl.querySelector('.jauge').className = 'jauge' + (m <= 3 ? ' bas' : m >= 7 ? ' haut' : '');
  const lien = ficheEl.querySelector('.lien'); lien.hidden = a.nom !== 'giulia'; if (a.nom === 'giulia') lien.textContent = giuliaLien();
  const attente = Math.max(0, ATTENTE_MOT - (a.t - (a.dernierMot ?? -999)));
  for (const b of ficheEl.querySelectorAll('.phrases button')) b.disabled = attente > 0;
  ficheEl.querySelector('.attente').textContent = attente > 0 ? `${NOM_EQUIPE(a.nom)} vous a entendu. Encore ${Math.ceil(attente)} s.` : '';
}
