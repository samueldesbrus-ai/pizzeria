'use strict';
// Acquérir La Fornace (décisions de Samuel, 11 déc. : « parcours complet en 5 étapes », « le joueur la baptise »).
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.
//
// La trattoria de la rue des Acacias n'est plus à Marco d'office :
//  1. fermee   : vitres passées au blanc d'Espagne, « Bail à céder » ; la porte reste close.
//  2. visite   : au chapitre 2 (« Faire marcher la boutique »), Madame Lefèvre propose de la faire visiter ; elle attend Marco dans la salle.
//  3. travaux  : Marco signe le bail (pas-de-porte) ; Monsieur Pujol, le fumiste, attend dans la salle : four, enseigne (le joueur la baptise), salle.
//  4. prete    : le four et l'enseigne sont faits ; Marco inaugure quand il veut.
//  5. ouverte  : inauguration (tout le quartier vient), les candidats frappent à la porte, le loyer court à partir du samedi suivant.
// L'état est commun aux deux maisons (S.fornace, dans COMMUNS). Les parties qui faisaient déjà tourner la trattoria la gardent ouverte.

const FORNACE_PRIX = { pasDePorte: 300 };   // à régler par l'Économie (tableau de tâches)
const CHANTIERS_FORNACE = {
  four: { nom: 'Refaire le four', prix: 150, jours: 2, requis: true,
    fait: 'Le four de La Fornace a repris : Pujol y a brûlé une brassée de sarments, la voûte a chanté.' },
  enseigne: { nom: 'Repeindre l’enseigne', prix: 40, jours: 1, requis: true,
    fait: 'Le peintre a fini l’enseigne : le nom brille sur le store.' },
  salle: { nom: 'Le décor de la salle', prix: 80, jours: 1, choix: 'decor',   // le prix et l'étoile dépendent du décor choisi
    fait: 'La salle est repeinte, les carreaux lavés : elle sent le propre.' },
  mobilier: { nom: 'Les tables de la salle', prix: 0, jours: 1, choix: 'mobilier',
    fait: 'Les menuisiers ont livré les tables : la salle a l’air d’attendre ses premiers clients.' },
};
// Les choix esthétiques et de mobilier après le bail (choix de Samuel, 17 déc. : « choix avec nouvelles images »).
// Un décor n'est proposé que si son image est livrée (pret: true ; images de la salle entière, même plan que a/trattoria-olive,
// demandées au Graphisme). Le décor choisi remplace a/trattoria-olive dès qu'il est fini (appliqueDecorFornace).
const DECORS_FORNACE = {
  olive: { nom: 'Sauge et ocre', desc: 'les lambris verts lessivés, les murs repeints', prix: 80, rep: .25, img: 'trattoria-olive', pret: true },
  terracotta: { nom: 'Terre cuite et bois sombre', desc: 'tomettes rouges, poutres et lambris de noyer', prix: 120, rep: .35, img: 'trattoria-terracotta', pret: true },   // image livrée 19 déc.
  faience: { nom: 'Faïences de Naples', desc: 'carreaux bleus et blancs, murs à la chaux', prix: 150, rep: .45, img: 'trattoria-faience', pret: true },   // v2 livrée 19 déc.
};
// Les tables de Monsieur Bellini restent, ou on en change (modèles du jeu, MODELES_TABLE dans js/base.js)
const MOBILIERS_FORNACE = {
  bellini: { nom: 'Garder les tables de Bellini', prix: 0, rep: 0 },
  nappes: { nom: 'Grandes tables à nappes', modele: 'trattoria', prix: 90, rep: .1 },
  lilas: { nom: 'Petites tables pour deux', modele: 'lilas2', prix: 60, rep: .05 },
  bistrot: { nom: 'Tables rondes de bistrot', modele: 'bistrot', prix: 70, rep: .05 },
};
const AFFLUENCE_INAUGURATION = 1.5;   // le jour de l'inauguration, à la trattoria

// Avant ce changement, entrer dans la trattoria suffisait à l'avoir : une partie qui l'a fait tourner la garde ouverte.
const TRATTORIA_DEJA_TENUE = (() => {
  const t = sauveLue(cleRestaurant('trattoria')), c = sauveLue(CLE_MAISON + '.caisse'), o = sauveLue(CLE_MAISON);
  if (!t.vus || c.fornace || o.fornace || t.fornace) return false;
  return !!(c.bouibouiVendu || c.nouveauxCandidats || o.nouveauxCandidats || t.pizzaiolo || t.gestionnaire || t.epicerie || t.histoireMarco
    || Object.keys(t.equipe || {}).length || t.achats?.giulia);
})();

function etapeFornace() {
  if (S.fornace?.etape) return S.fornace.etape;
  const essai = ESSAI_QUARTIER && P.get('fornace');
  if (essai) S.fornace = { etape: essai };
  else if (ESSAI_QUARTIER || TRATTORIA_DEJA_TENUE) S.fornace = { etape: 'ouverte', avant: 1 };
  else return 'fermee';
  return S.fornace.etape;
}
const fornaceOuverte = () => etapeFornace() === 'ouverte';
const fornaceSignee = () => ['travaux', 'prete', 'ouverte'].includes(etapeFornace());
const trattoriaFermee = () => RESTAURANT === 'trattoria' && !fornaceOuverte();   // Marco est rue des Acacias, mais La Fornace n'est pas encore ouverte
const nomFornace = () => S.fornace?.nom || 'La Fornace';
const chantierFini = id => { const c = S.fornace?.chantiers?.[id]; return !!c && c.fin <= (S.jour || 1); };
const chantierEnCours = id => { const c = S.fornace?.chantiers?.[id]; return !!c && c.fin > (S.jour || 1); };
const affluenceFornace = () => RESTAURANT === 'trattoria' && S.fornace?.ouverte === S.jour ? AFFLUENCE_INAUGURATION : 1;

// Les portraits de Madame Lefèvre et de Pujol (des silhouettes d'habitants)
const LEFEVRE = 'lefevre', PUJOL = 'pujol';   // leurs vraies planches (19 déc., outils/import_histoire.py)
const chargePersosFornace = () => [LEFEVRE, PUJOL].forEach(n => IMG[n] || charge(n));
if (quartierDebloque(sauveLue(CLE_MAISON))) chargePersosFornace();

const noteDepenseFornace = v => { const j = journee(); j.fornace = (j.fornace || 0) + v; };   // une ligne du cahier du soir
function partageFornace() {   // l'état est commun : l'autre maison le reçoit tout de suite
  const autre = autreRestaurant();
  if (autre) { partageCommuns(S, autre.s); sauveAutre(autre); }
  sauve();
}

// ---------------- le matin ----------------
function matinFornace() {   // appelé par nouveauJour ; rend une phrase pour l'annonce du matin, ou ''
  const etape = etapeFornace();
  if (etape === 'fermee' && (S.chapitre || 1) >= 2) {
    S.fornace = { etape: 'visite', depuis: S.jour };
    chargePersosFornace(); partageFornace();
    CARTES.fornaceVisite = { sur: 'Ce matin', titre: 'Un bail à céder', perso: LEFEVRE,
      texte: 'Madame Lefèvre, la propriétaire, passe avant l’ouverture : « La Fornace, rue des Acacias, est fermée depuis que son patron est rentré à Turin. Le bail est à céder, et le quartier ne parle que de votre pâte. » Elle t’attend là-bas en journée : rue des Lilas, puis l’angle, la porte voûtée aux fleurs.' };
    carte('fornaceVisite', undefined, true);
    return '';
  }
  if (etape !== 'travaux') return '';
  const finis = Object.entries(S.fornace.chantiers || {}).filter(([, c]) => c.fin === S.jour).map(([id]) => CHANTIERS_FORNACE[id].fait);
  if (chantierFini('four') && chantierFini('enseigne')) {
    S.fornace.etape = 'prete'; partageFornace();
    CARTES.fornacePrete = { sur: 'Rue des Acacias', titre: `${nomFornace()} est prête`, perso: PUJOL,
      texte: (finis.length ? finis.join(' ') + ' ' : '') + 'Pujol range ses outils : « Le four tire, l’enseigne brille, il ne manque que vous. » Il reste à inaugurer, le jour que tu choisis.' };
    carte('fornacePrete', [{ txt: 'Inaugurer aujourd’hui', act: inaugureFornace }, { txt: 'Plus tard' }], true);
    return '';
  }
  if (finis.length) partageFornace();
  return finis.join(' ');
}

// ---------------- la porte, depuis la rue ----------------
// Retour de Samuel (13 déc.) : on ne visite pas seul. Madame Lefèvre attend devant la porte ; elle ouvre et fait visiter,
// et la porte se referme quand Marco ressort sans avoir signé. Les clés ne sont à Marco qu'au bail.
const visiteOuverte = () => !nuitDehors() && !(typeof soir !== 'undefined' && soir);
const visiteAccompagnee = () => etapeFornace() === 'visite' && S.fornace.accompagne === S.jour && visiteOuverte();
function peutEntrerFornace() {
  const etape = etapeFornace();
  return etape === 'ouverte' || ((etape === 'travaux' || etape === 'prete') && !nuitDehors()) || visiteAccompagnee();
}
function porteFornace() {   // Marco pousse la porte de La Fornace : true s'il peut entrer, sinon une bulle
  if (peutEntrerFornace()) return true;
  const etape = etapeFornace();
  if (bullesEquipe.some(b => b.qui === heros)) return false;
  const l = etape === 'fermee' ? ['« Bail à céder. S’adresser à Madame Lefèvre. »', 'Une trattoria fermée… Quand le boui-boui tournera bien, qui sait.', 'Un four pareil, éteint. Quel gâchis.']
    : etape === 'visite' ? (visiteOuverte() ? ['C’est fermé à clé. Madame Lefèvre attend devant.', 'Madame Lefèvre a les clés.'] : ['Madame Lefèvre fait visiter en journée.'])
    : ['Le chantier est fermé pour la nuit.'];
  bullesEquipe.push({ qui: heros, texte: l[Math.floor(Math.random() * l.length)], t: 0, duree: 2.8 });
  return false;
}

// ---------------- dans la salle : Madame Lefèvre, puis Pujol ----------------
const PNJ_FORNACE = { x: 640, y: 1460 };
const LEFEVRE_DEHORS = { x: PORTE.x + 150, y: SEUIL_RUE + 40, dehors: true };   // sur le trottoir, à droite de la porte
function pnjFornace() {
  const etape = etapeFornace();
  if (RESTAURANT !== 'trattoria' || dansPiece) return null;
  if (etape === 'visite') {
    if (visiteAccompagnee()) return { nom: LEFEVRE, titre: 'Madame Lefèvre', ...PNJ_FORNACE };
    return visiteOuverte() && rueFaceActive() ? { nom: LEFEVRE, titre: 'Madame Lefèvre', ...LEFEVRE_DEHORS } : null;
  }
  if (etape === 'travaux' || etape === 'prete') return { nom: PUJOL, titre: 'Pujol · le fumiste', ...PNJ_FORNACE };
  return null;
}
const presDuPnj = p => p && (p.dehors ? heros.y >= SEUIL_RUE && !virage && Math.abs(heros.x - p.x) < 140 && Math.abs(heros.y - p.y) < 130
  : heros.y < SEUIL_RUE && Math.hypot(heros.x - p.x, (heros.y - p.y) * 1.3) < 170);
function actionFornace() {   // le texte du bouton d'action, ou ''
  const p = pnjFornace(); if (!presDuPnj(p)) return '';
  const etape = etapeFornace();
  if (etape === 'visite') return 'Parler à Madame Lefèvre';
  if (etape === 'prete') return 'Inaugurer · ' + nomFornace();
  return 'Les travaux · Pujol';
}
function agitFornace() {
  const p = pnjFornace(); if (!presDuPnj(p)) return false;
  const etape = etapeFornace();
  if (etape === 'visite') p.dehors ? carteVisite() : carteBail();
  else if (etape === 'prete') inaugureFornace();
  else carteTravaux();
  return true;
}

function carteVisite() {   // devant la porte : Madame Lefèvre ouvre et fait visiter
  CARTES.fornaceAccueil = { sur: 'Rue des Acacias', titre: 'Madame Lefèvre', perso: LEFEVRE,
    texte: '« Ah, Monsieur Marco ! » Elle sort un trousseau de son sac. « Je vous fais le tour ? Ne faites pas attention à la poussière : le four, lui, n’a rien perdu. »' };
  carte('fornaceAccueil', [{ txt: 'Visiter avec elle', act() {
    S.fornace.accompagne = S.jour; partageFornace(); son('porte', .4);
    annonce('Madame Lefèvre déverrouille la porte du 19. Entre, elle te suit.');
  } }, { txt: 'Plus tard' }], true);
}
function carteBail() {
  const prix = FORNACE_PRIX.pasDePorte, manque = Math.ceil((prix - S.argent) * 2) / 2;
  CARTES.fornaceBail = { sur: 'La visite', titre: 'Le bail de La Fornace', perso: LEFEVRE,
    texte: `Madame Lefèvre fait le tour de la salle en essuyant la poussière du doigt. « Les tables de Monsieur Bellini restent. Le four est froid depuis l’hiver, il faudra le faire refaire, et repeindre l’enseigne à votre nom. Le pas-de-porte, c’est ${francs(prix)}. Le loyer, ${francs(LOYER.trattoria)} le samedi, mais seulement une fois ouvert : je ne vais pas vous faire payer la poussière. »`
      + (manque > 0 ? `\nIl manque ${francs(manque)} à Marco.` : '') };
  carte('fornaceBail', [
    manque > 0 ? { txt: 'Revenir avec l’argent' } : { txt: `Signer · ${francs(prix)}`, act: () => signeBail(prix) },
    { txt: 'Réfléchir' }], true);
}
function signeBail(prix) {
  if (etapeFornace() !== 'visite' || S.argent < prix) return;
  S.argent -= prix;
  noteDepenseFornace(prix);
  // une salle sans personne : on embauchera après l'inauguration
  for (const id of Object.keys(POSTE_EMB)) delete S.achats[id];
  delete S.achats.pizzaiolo; delete S.achats.lino; S.pizzaiolo = null; S.equipe = {};
  Object.assign(S.fornace, { etape: 'travaux', signe: S.jour, chantiers: {} });
  equipe = [];
  partageFornace(); son('niveau', .5);
  CARTES.fornaceSigne = { sur: 'Rue des Acacias', titre: 'Les clés de La Fornace', perso: 'marco',
    texte: 'Madame Lefèvre pose deux clés et un reçu sur la table. Seul dans la salle vide, Marco ouvre le four : il sent encore le bois. Le lendemain, Pujol le fumiste est là : « On commence par quoi, patron ? »' };
  carte('fornaceSigne', undefined, true);
}

function carteTravaux() {
  const ch = S.fornace.chantiers ||= {};
  const etat = id => chantierFini(id) ? 'fait' : chantierEnCours(id) ? `en cours, fini dans ${ch[id].fin - S.jour} jour${ch[id].fin - S.jour > 1 ? 's' : ''}` : null;
  const choix = [];
  for (const [id, c] of Object.entries(CHANTIERS_FORNACE)) {
    if (ch[id]) continue;
    if (c.choix) { choix.push({ txt: `${c.nom} · choisir…`, act: () => setTimeout(() => (c.choix === 'decor' ? carteDecor : carteMobilier)(), 0) }); continue; }
    const label = `${c.nom} · ${francs(c.prix)} · ${c.jours} jour${c.jours > 1 ? 's' : ''}`;
    choix.push(S.argent < c.prix ? { txt: `${c.nom} · il manque ${francs(Math.ceil((c.prix - S.argent) * 2) / 2)}` } : { txt: label, act: () => lanceChantier(id) });
  }
  choix.push({ txt: 'Plus tard' });
  const lignes = Object.entries(CHANTIERS_FORNACE).map(([id, c]) => `${c.nom}${c.requis ? '' : ' (facultatif)'} : ${etat(id) || 'à faire'}.`);
  CARTES.fornaceTravaux = { sur: 'Les travaux', titre: 'Le chantier de Pujol', perso: PUJOL,
    texte: '« Le four et l’enseigne, il les faut pour ouvrir. Le décor et les tables, c’est pour faire plaisir aux clients, et c’est vous qui choisissez. On paie d’avance, on finit au petit matin. »\n' + lignes.join('\n') };
  carte('fornaceTravaux', choix, true);
}
function lanceChantier(id) {
  const c = CHANTIERS_FORNACE[id];
  if (S.argent < c.prix || S.fornace.chantiers?.[id]) return;
  if (id === 'enseigne') { carteEnseigne(); return; }
  S.argent -= c.prix; noteDepenseFornace(c.prix);
  S.fornace.chantiers[id] = { debut: S.jour, fin: (S.jour || 1) + c.jours };
  if (c.rep) S.bonusRep = (S.bonusRep || 0) + c.rep;   // la salle rafraîchie : la trattoria commence mieux notée
  partageFornace(); son('construit', .6);
  annonce(`${c.nom} : Pujol s’y met. Fini dans ${c.jours} jour${c.jours > 1 ? 's' : ''}.`);
}
function choisitChantier(id, prix, rep, extra) {   // un chantier à choix (décor, tables) : payé d'avance, fini au matin
  const c = CHANTIERS_FORNACE[id];
  if (S.argent < prix || S.fornace.chantiers?.[id]) return;
  S.argent -= prix; if (prix) noteDepenseFornace(prix);
  S.fornace.chantiers[id] = { debut: S.jour, fin: (S.jour || 1) + c.jours };
  Object.assign(S.fornace, extra);
  if (rep) S.bonusRep = (S.bonusRep || 0) + rep;
  partageFornace(); son('construit', .6);
}
function optionsChoix(table, cle) {   // les boutons d'une carte à choix ; ce qui n'est pas encore livré est grisé
  return Object.entries(table).map(([k, o]) => {
    const etoile = o.rep ? ` · ★ +${String(o.rep).replace('.', ',')}` : '';
    if (o.pret === false || (o.img && !o.pret)) return { txt: `${o.nom} · bientôt` };
    if (S.argent < o.prix) return { txt: `${o.nom} · il manque ${francs(Math.ceil((o.prix - S.argent) * 2) / 2)}` };
    return { txt: `${o.nom} · ${o.prix ? francs(o.prix) : 'gratuit'}${etoile}`, act: () => cle(k, o) };
  });
}
function carteDecor() {
  CARTES.fornaceDecor = { sur: 'Les travaux', titre: 'Le décor de la salle', perso: PUJOL,
    texte: 'Pujol étale des échantillons sur une table : « Le patron d’avant aimait le vert. Vous, qu’est-ce qui vous ressemble ? »\n'
      + Object.values(DECORS_FORNACE).map(o => `${o.nom} : ${o.desc}.`).join('\n'),
    contenu: el => {   // les trois salles en aperçu, avant de payer (19 déc.)
      el.style.display = 'flex'; el.style.gap = '8px'; el.style.justifyContent = 'center';
      for (const o of Object.values(DECORS_FORNACE)) {
        const fig = document.createElement('figure'); fig.style.margin = '0'; fig.style.textAlign = 'center';
        const im = document.createElement('img'); im.src = `a/${o.img}.webp?v=20261219b`; im.alt = o.nom;
        im.style.width = '92px'; im.style.height = '124px'; im.style.objectFit = 'cover'; im.style.borderRadius = '6px'; im.style.border = '2px solid #4a2a18';
        const cap = document.createElement('figcaption'); cap.textContent = o.nom; cap.style.fontSize = '12px';
        fig.append(im, cap); el.appendChild(fig);
      }
    } };
  carte('fornaceDecor', [...optionsChoix(DECORS_FORNACE, (k, o) => {
    choisitChantier('salle', o.prix, o.rep, { decor: k });
    annonce(`${o.nom} : les peintres s’y mettent. Fini demain matin.`);
  }), { txt: 'Plus tard' }], true);
}
function carteMobilier() {
  CARTES.fornaceMobilier = { sur: 'Les travaux', titre: 'Les tables de la salle', perso: PUJOL,
    texte: '« Les tables de Bellini sont solides, mais elles ont vingt ans. Le menuisier de la rue du Temple peut en livrer d’autres demain. »' };
  carte('fornaceMobilier', [...optionsChoix(MOBILIERS_FORNACE, (k, o) => {
    choisitChantier('mobilier', o.prix, o.rep, { mobilier: k });
    annonce(o.modele ? `${o.nom} : livrées demain matin.` : 'Les tables de Bellini restent : un coup de cire, et elles brillent.');
  }), { txt: 'Plus tard' }], true);
}
// Au matin où le menuisier a fini : les tables de la salle prennent le modèle choisi (les places restent où elles étaient)
function appliqueMobilierFornace() {
  const m = MOBILIERS_FORNACE[S.fornace?.mobilier];
  if (RESTAURANT !== 'trattoria' || !m?.modele || !chantierFini('mobilier') || S.fornace.mobilierPose) return;
  for (const t of S.meubles || []) if (t.type === 'table') t.modele = m.modele;
  S.fornace.mobilierPose = 1;
  rebatir();
  sauve();
}
// Le décor choisi remplace la peinture de la salle (même plan que a/trattoria-olive).
// unifieFacade (js/ruefront.js) compose le fond choisi avec la façade ; ici on ne fait que le déclarer et le charger,
// sinon l'image brute écrasait la façade composée à chaque image.
let decorFornaceActif = null;
function appliqueDecorFornace() {
  const d = DECORS_FORNACE[S.fornace?.decor];
  if (!d || d.img === 'trattoria-olive' || !d.pret || !chantierFini('salle')) { decorFornaceActif = null; return; }
  decorFornaceActif = d.img;
  if (!IMG[d.img]) charge(d.img);
}
function carteEnseigne() {   // le joueur baptise sa trattoria
  let champ = null, style = null;
  CARTES.fornaceEnseigne = { sur: 'Les travaux', titre: 'Le nom sur le store', perso: 'marco',
    texte: 'Le peintre attend, le pinceau en l’air. Quel nom écrire sur le store ?',
    contenu: x => {
      champ = document.createElement('input'); champ.type = 'text'; champ.maxLength = 28; champ.value = S.fornace.nom || 'La Fornace';
      champ.setAttribute('aria-label', 'Nom de la trattoria'); champ.className = 'nom-enseigne';
      x.appendChild(champ);
      style = document.createElement('select'); style.className = 'nom-enseigne'; style.setAttribute('aria-label', 'Style de l’enseigne');
      for (const [k, e] of Object.entries(ENSEIGNES)) style.add(new Option(e.nom, k, false, k === (S.fornace.style || 'email')));
      x.appendChild(style);
    } };
  carte('fornaceEnseigne', [
    { txt: `Peindre · ${francs(CHANTIERS_FORNACE.enseigne.prix)}`, act: () => {
      const c = CHANTIERS_FORNACE.enseigne, nom = (champ?.value || '').trim() || 'La Fornace';
      if (S.argent < c.prix) return;
      S.argent -= c.prix; noteDepenseFornace(c.prix); S.fornace.nom = nom; S.fornace.style = style?.value || 'email';
      S.fornace.chantiers.enseigne = { debut: S.jour, fin: (S.jour || 1) + c.jours };
      partageFornace(); son('construit', .6);
      annonce(`Le peintre trace « ${nom} » sur le store. Fini demain matin.`);
    } },
    { txt: 'Plus tard' }], true);
}

function inaugureFornace() {
  if (etapeFornace() !== 'prete') return;
  Object.assign(S.fornace, { etape: 'ouverte', ouverte: S.jour });
  if (RESTAURANT === 'trattoria') { preparePersonnel(); appliqueEnseigneFornace(); }
  partageFornace(); son('niveau', .6);
  CARTES.fornaceInauguration = { sur: 'Rue des Acacias', titre: `Inauguration de ${nomFornace()}`, perso: 'raymond',
    texte: 'Raymond apporte une caisse de vin, Carmela des olives, Lulu des ballons. Tout le quartier vient goûter : la salle va se remplir. Madame Lefèvre lève son verre : « Le loyer, c’est samedi prochain. »' };
  carte('fornaceInauguration', undefined, true);
  giuliaSuitMarco();
  arriveeCandidats();   // les candidats frappent à la porte (js/candidats.js)
}

// Giulia engagée au boui-boui : une carte propose qu'elle suive Marco (choix de Samuel, 17 déc.). Son fil de cœur
// n'avance que dans la maison où est Marco ; sans cette carte, il s'arrêtait sans que le jeu le dise.
function giuliaSuitMarco() {
  const bouiboui = RESTAURANT === 'pizzeria' ? S : autreRestaurant()?.s;
  if (!bouiboui || !personnesDe(bouiboui).some(p => p.nom === 'giulia') || mutationDe('giulia') || !peutAller('giulia', 'trattoria')) return;
  CARTES.fornaceGiulia = { sur: `Inauguration de ${nomFornace()}`, titre: 'Et Giulia ?', perso: 'giulia',
    texte: `Giulia regarde la nouvelle salle depuis la porte, son tablier plié sur le bras. « Alors c’est ici que tu seras, maintenant. » Elle ne demande rien. Elle attend.` };
  carte('fornaceGiulia', [
    { txt: 'Viens avec moi, Giulia', perso: 'giulia', act: () => { envoie('giulia', 'trattoria'); annonce(`Giulia sourit : « Demain matin, rue des Acacias. » Elle servira à ${nomFornace()}.`); } },
    { txt: 'Garde le boui-boui', act: () => annonce('« Quelqu’un doit bien tenir la rue des Lilas. » Elle reste au boui-boui. Tu pourras la faire venir plus tard (Carnet › Équipe).') },
  ], true);
}

// Le nom choisi va sur l'enseigne de la trattoria (sa sauvegarde) quand le peintre a fini
function appliqueEnseigneFornace() {
  if (RESTAURANT !== 'trattoria' || !S.fornace?.nom || !chantierFini('enseigne') || S.enseigne?.nom === S.fornace.nom) return;
  if (S.fornace.nomPose === S.fornace.nom) return;   // le joueur l'a changé depuis dans le carnet : on le laisse
  S.enseigne = { nom: S.fornace.nom, style: S.fornace.style || S.enseigne?.style || 'email' };
  S.fornace.nomPose = S.fornace.nom;
  sauve();
}
function majFornace() {   // à chaque image
  appliqueEnseigneFornace();
  appliqueMobilierFornace();
  appliqueDecorFornace();
  // la visite finie sans bail : Marco ressort, Madame Lefèvre referme derrière lui et reprend sa place sur le trottoir
  if (RESTAURANT === 'trattoria' && etapeFornace() === 'visite' && S.fornace.accompagne) {
    if (heros.y < SEUIL_RUE) S.fornace.entre = 1;
    else if (S.fornace.entre || S.fornace.accompagne !== S.jour) { delete S.fornace.accompagne; delete S.fornace.entre; partageFornace(); }
  }
}

// ---------------- le dessin ----------------
function voileFornace() {   // la salle pas encore ouverte : poussière sur les murs et le sol
  if (!trattoriaFermee()) return;
  const k = etapeFornace() === 'prete' ? 0 : chantierFini('salle') ? .08 : etapeFornace() === 'travaux' ? .16 : .24;
  if (!k) return;
  cx.fillStyle = `rgba(120,108,92,${k})`; cx.fillRect(0, 0, LARGEUR_TRATTORIA, SEUIL_RUE);
}
function figuresFornace(L, temps, dehors = false) {   // Madame Lefèvre ou Pujol, dans la salle ; Madame Lefèvre sur le trottoir (dehors)
  const p = pnjFornace(); if (!p || !IMG[p.nom] || !!p.dehors !== dehors) return;
  const a = pnjFornace.acteur ||= acteur(p.nom, p.x, p.y);
  a.nom = p.nom; a.x = p.x; a.y = p.y;
  a.dir = (heros.y < SEUIL_RUE) !== !!p.dehors ? dirDe(heros.x - p.x, heros.y - p.y) : 0;
  L.push({ y: p.y, f: () => {
    dessineActeur(a, temps);
    texte(p.titre, p.x, p.y + 30, 18, '#fbf1de', '#4a2a18');
    if (presDuPnj(p) || Math.floor(temps / 600) % 2) texte('!', p.x, p.y - 165, 34, '#b8362a');
  } });
}

// La devanture vue de la rue : vitres passées au blanc d'Espagne et une affichette, tant que La Fornace n'est pas ouverte
function devantureFornace(g, e) {
  const etape = etapeFornace();
  if (etape === 'ouverte' || e >= 1) return;
  g.save(); g.globalAlpha = 1 - e; g.translate(0, HAUT_RDC);
  g.save(); fenetres(g); g.clip();
  g.fillStyle = 'rgba(236,230,214,.88)'; g.fillRect(0, 0, LARGEUR_TRATTORIA, TRANCHE.sol - TRANCHE.rdc);
  g.strokeStyle = 'rgba(205,196,176,.7)'; g.lineWidth = 14; g.lineCap = 'round';
  for (let x = -100; x < LARGEUR_TRATTORIA; x += 46) { g.beginPath(); g.moveTo(x, 300); g.quadraticCurveTo(x + 50, 150, x + 130, 20); g.stroke(); }   // les coups de pinceau
  g.restore();
  if (!peutEntrerFornace()) {   // la porte fermée : deux battants verts
    g.save(); g.beginPath(); g.moveTo(433, 322); g.lineTo(433, 112); g.arc(473.5, 112, 40.5, Math.PI, 0); g.lineTo(514, 322); g.closePath();
    g.fillStyle = '#3f5c4a'; g.fill(); g.clip();
    g.strokeStyle = '#2a3d31'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(473.5, 72); g.lineTo(473.5, 322); g.stroke();
    for (const x of [440, 480]) for (const [y, h] of [[120, 80], [214, 92]]) g.strokeRect(x, y, 27, h);
    g.fillStyle = '#c9a646'; g.beginPath(); g.arc(467, 206, 3.5, 0, Math.PI * 2); g.arc(480, 206, 3.5, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  // l'affichette, sur la vitrine du four
  const [l1, l2] = etape === 'fermee' || etape === 'visite' ? ['BAIL À CÉDER', 'S’adresser à Mme Lefèvre'] : etape === 'travaux' ? ['TRAVAUX', 'Réouverture prochaine'] : ['OUVERTURE', 'très prochaine !'];
  const ax = 982, ay = 185;
  g.translate(ax, ay); g.rotate(-.03);
  g.fillStyle = '#fbf5e4'; g.strokeStyle = '#4a2a18'; g.lineWidth = 3;
  g.fillRect(-150, -52, 300, 104); g.strokeRect(-150, -52, 300, 104);
  g.textAlign = 'center'; g.fillStyle = '#b8362a'; g.font = 'bold 40px Georgia, serif'; g.fillText(l1, 0, 4);
  g.fillStyle = '#4a2a18'; g.font = 'italic 22px Georgia, serif'; g.fillText(l2, 0, 38);
  g.restore();
}
