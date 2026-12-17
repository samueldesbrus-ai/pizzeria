'use strict';
// L'envie de Marco, la promesse du cahier, les gains pendant l'absence (version de test « optimisation », analyse du 11 déc. :
// préconisations 2, 3 et 5). Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html.

/* ---------------- l'envie de Marco : toujours un prochain pas visible ----------------
   Une seule ligne sous les compteurs, choisie par le jeu : le prochain achat qui compte, ou le pas de chapitre en cours,
   avec ce qu'il manque. La toucher ouvre le Carnet au bon onglet. Pas de liste. */
const ENVIES = [
  { id: 'pizzaiolo', nom: 'un pizzaiolo' },
  { id: 'giulia', nom: 'une serveuse' },
  { id: 'table', nom: () => nb('table') ? `une ${nb('table') + 1}e table` : 'une 1re table', si: () => RESTAURANT === 'pizzeria' && nb('table') < 3 },
  { chapitre: 1 },
  { id: 'four2', nom: 'un four de 2 pizzas' },
  { fornace: true, siPret: true },   // le bail ou un chantier à portée de main passe avant l'étoile
  { etoile: true },                  // chapitre 2 : l'étoile, par un achat de déco précis (bilan du 13 déc.)
  { fornace: true },
  { id: 'toni', nom: 'un commis' },
  { id: 'cloison', nom: 'abattre la cloison', quoi: 'la cloison abattue' },
  { id: 'renovation', nom: 'rénover la salle', quoi: 'une salle rénovée' },
  { chapitre: 2 }, { suite: true }, { chapitre: 3 }, { chapitre: 4 },   // la suite : triporteur, épicerie, Boulevards (js/suite.js)
];
const enFrancs = v => francs(Math.floor(Math.max(0, v) * 20 + 1e-6) / 20);   // même arrondi que le compteur (js/ouverture.js)
function envieAchat(e) {
  const it = CATALOGUE.find(i => i.id === e.id); if (!it) return null;
  if (e.si ? !e.si() : (it.place === 'sol' || it.place === 'rue' ? nb(it.id) : a_(it.id))) return null;
  const [prix, refus] = etatAchat(it);
  if (refus && !refus.startsWith('Il manque')) return null;
  const nom = typeof e.nom === 'function' ? e.nom() : e.nom;   // « une 2e table » quand il n'y en a qu'une
  return { txt: S.argent >= prix ? `${nom} · c’est possible ›` : `${nom} · ${enFrancs(S.argent)} / ${francs(prix)}`, onglet: it.cat, pret: S.argent >= prix, quoi: e.quoi || nom };
}
function envieFornace(siPret) {
  if (typeof etapeFornace !== 'function') return null;
  const e = etapeFornace(), nom = nomFornace();
  if (siPret && !(e === 'visite' && S.argent >= FORNACE_PRIX.pasDePorte) && e !== 'travaux' && e !== 'prete') return null;
  if (e === 'visite') return { txt: S.argent >= FORNACE_PRIX.pasDePorte ? `le bail de ${nom} · c’est possible ›` : `le bail de ${nom} · ${enFrancs(S.argent)} / ${francs(FORNACE_PRIX.pasDePorte)}`, pret: S.argent >= FORNACE_PRIX.pasDePorte, aide: 'Madame Lefèvre attend à La Fornace, rue des Acacias (par la rue des Lilas, puis l’angle).' };
  if (e === 'travaux') return { txt: `les travaux de ${nom}`, aide: 'Pujol attend à La Fornace : le four et l’enseigne d’abord.' };
  if (e === 'prete') return { txt: `inaugurer ${nom} !`, aide: 'Pujol attend à La Fornace pour l’inauguration.' };
  return null;
}
const virguleEtoile = v => v.toFixed(2).replace('.', ',').replace(/0$/, '');
// Les compteurs de l'envie (retour de Samuel, 13 déc. : « n'affiche pas les bons chiffres ») : les clients servis aujourd'hui comptent
// tout de suite (avant, seulement après le cahier du soir), et l'étoile dit dans quelle maison elle est quand ce n'est pas ici.
const servisCumul = () => (S.servisTotal || 0) + (journee().servisComptes ? 0 : journee().servis || 0);
function etoileChapitre() {
  const ici = reputation(), r = repChapitre(), a = typeof autreRestaurant === 'function' ? autreRestaurant() : null;
  return `★ ${virguleEtoile(r)}` + (a && r > ici + .004 ? ` ${aLa(a.id)}` : '');
}
const AIDE_ETOILE = 'L’étoile monte avec la déco (plantes, drapeaux, jardinières, guirlande, tableau), le mur abattu et des clients servis sans attendre. La mieux notée de tes maisons compte.';
function envieEtoile() {   // chapitre 2 : il manque des étoiles → l'achat de déco qui en donne le plus pour le prix
  if ((S.chapitre || 1) !== 2) return null;
  const r = repChapitre(); if (r >= ETOILE_CHAPITRE) return null;
  const etoiles = `${etoileChapitre()} sur ${virguleEtoile(ETOILE_CHAPITRE)}`;
  const choix = CATALOGUE.filter(it => it.rep && it.cat !== 'equipe').map(it => [it, ...etatAchat(it)])
    .filter(([, , refus]) => !refus || refus.startsWith('Il manque'))
    .sort((a, b) => b[0].rep / b[1] - a[0].rep / a[1]);
  if (!choix.length) return { txt: `des clients ravis · ${etoiles}`, aide: AIDE_ETOILE };
  const [it, prix] = choix[0], nom = it.nom.charAt(0).toLowerCase() + it.nom.slice(1);
  return { txt: `${nom} · ${etoiles}`, onglet: it.cat, pret: S.argent >= prix, quoi: nom, aide: AIDE_ETOILE };
}
function envieChapitre(n) {
  if ((S.chapitre || 1) !== n) return null;
  const virgule = virguleEtoile;
  if (n === 1) return { txt: `trois bons soirs d’affilée · ${Math.min(3, S.serieGains || 0)} / 3`, aide: 'Un bon soir : les recettes couvrent les courses, les salaires et le loyer. Les meubles achetés ne comptent pas.' };
  if (n === 2) return { txt: `${etoileChapitre()} sur ${virgule(ETOILE_CHAPITRE)} · ${Math.min(80, servisCumul())} servis sur 80`, aide: AIDE_ETOILE + ' Il faut aussi 80 clients servis depuis le début.' };
  if (n === 3) return { txt: `3 employés payés 5 soirs · ${Math.min(5, S.serieSalaires || 0)} / 5`, aide: 'Les deux maisons comptent. Un soir sans tout payer remet la série à zéro.' };
  if (n === 4) return { txt: `de quoi voir venir · ${enFrancs(Math.min(S.argent, 600))} / 600 F`, aide: 'Avec La Fornace ouverte, l’épicerie qui tourne et 600 F en caisse, le soir venu.' };
  return null;
}
function envieDeMarco() {
  if (!S.vus.encaisse || premiereMinute()) return null;
  for (const e of ENVIES) {
    const r = e.suite ? envieSuite() : e.chapitre ? envieChapitre(e.chapitre) : e.etoile ? envieEtoile() : e.fornace ? envieFornace(e.siPret) : envieAchat(e);
    if (r) return r;
  }
  return S.suite?.fin ? { txt: 'rien. Il est chez lui, à Paris.' } : null;
}
let envieActuelle = null, envieVu = 0, envieTxt = '';
function texteEnvie() {
  const t = performance.now(); if (t - envieVu < 500) return envieTxt; envieVu = t;
  envieActuelle = envieDeMarco();
  objEl.classList.toggle('envie', !!envieActuelle);
  objEl.classList.toggle('pret', !!envieActuelle?.pret);
  return envieTxt = envieActuelle ? 'Envie de Marco : ' + envieActuelle.txt : '';
}
function rafraichitEnvie() { envieVu = 0; objectif(); }   // après un achat, une vente, ou à la fermeture du Carnet (la boucle est en pause)
objEl.onclick = () => {
  const e = envieActuelle; if (!e || enPause || pose) return;
  initSon();
  if (e.onglet) { ongletCarnet = e.onglet; ouvreCarnet(); }
  else if (e.aide) annonce(e.aide);
};

/* ---------------- la promesse du cahier : « Demain : … » ----------------
   La dernière ligne du cahier du soir dit ce qui vient (une scène, un système, un loyer, une lettre), sinon ce qu'il manque. */
const PROMESSES_SYSTEMES = {
  courses: 'Pietro te passe la main : les courses seront à toi.',
  prix: 'tu pourras fixer tes prix toi-même.',
  gamme: 'Giuseppe reçoit des produits d’Italie.',
  mode: 'Paris va se choisir une pizza à la mode.',
  marche: 'les prix du marché se mettent à bouger.',
  gestionnaire: 'quelqu’un se présente pour tenir la réserve.',
};
function promesseDuSoir() {
  const j = (S.jour || 1) + 1, d = dateDuJour(j), f = S.fil || {};
  const h = S.histoireMarco || sauveLue(cleRestaurant('trattoria')).histoireMarco;
  const fornace = typeof etapeFornace === 'function' ? etapeFornace() : 'ouverte';
  if (!S.quartierDebloque && RESTAURANT === 'pizzeria') return 'quelqu’un frappera à la porte avant l’ouverture.';
  if (filActif() && f.enveloppe && !f.pardessus && !f.visiteur && j >= JOUR_PARDESSUS && RESTAURANT === 'pizzeria' && d.getDay() !== 0) return 'quelqu’un attendra Marco dans la salle. Qui d’autre a la clé ?';
  if (fornace === 'fermee' && (S.chapitre || 1) >= 2) return 'Madame Lefèvre a quelque chose à te proposer.';
  const sys = SYSTEMES.find(x => x.chapitre <= (S.chapitre || 1) && !systemesOuverts()[x.id]);
  if (sys) return PROMESSES_SYSTEMES[sys.id];
  if (fornace === 'travaux' && Object.values(S.fornace?.chantiers || {}).some(c => c.fin === j)) return 'Pujol aura fini un chantier à La Fornace.';
  if (filActif() && d.getDay() === 0 && (S.chapitre || 1) >= 3 && fornaceOuverte() && !f.finVue && f.lettres) return 'dimanche. Les deux rideaux resteront baissés : Marco fera le tour de ce qui est à lui.';
  if (filActif() && d.getDay() === 0 && j >= 7 && (f.lettres || 0) < 8) return 'dimanche : le facteur apporte une lettre de Naples.';
  if (S.suite?.bd?.etape === 'signe') return 'l’inauguration des Boulevards approche. Pujol jure que les miroirs seront prêts.';
  if (d.getDay() === 4 && fornace === 'ouverte' && h && h.scene !== 'fin') return h.jourScene ? 'c’est jeudi. Nino a dit qu’il repasserait.' : 'c’est jeudi. On dit qu’un vieil ami de Naples cherche Marco.';
  if (d.getDay() === 4 && filActif() && f.pardessus && (f.jeudis || 0) < 3 && !(h && h.scene !== 'huile')) return 'c’est jeudi. Le monsieur en pardessus aime les jeudis.';
  if (d.getDay() === 6) return `samedi : Madame Lefèvre passe pour le loyer (${francs(lesMaisons().reduce((t, m) => t + (LOYER[m.id] || 0), 0))}).`;
  const e = envieDeMarco();
  if (e?.pret && e.quoi) return `la caisse permet enfin ${e.quoi}.`;
  if (e?.quoi) return `Marco pense toujours à ${e.quoi}.`;
  return `${METEO_TEXTE[meteoDuJour(j)]}.`;
}

/* ---------------- les gains pendant l'absence ----------------
   Au retour (au moins 30 min plus tard), la maison a tourné sans Marco : avec un pizzaiolo et une serveuse, à 60 % d'un service
   par tranche de 4 heures ; sans eux, Pietro vend quelques parts à la fenêtre (20 %). Plafonné à 4 h, un service (choix de Samuel, 13 déc. : 10 h donnait trop).
   Le temps du jeu n'avance pas ; la réserve n'est pas touchée (la marge est comptée nette de matière, × 0,7). */
const ABSENCE = { min: 30 * 60e3, max: 4 * 3600e3, parService: 4 * 3600e3 };
function gainsAbsence(ms) {
  const hist = S.servicesAvec || [];
  if (!hist.length) return null;
  const moy = k => hist.reduce((t, h) => t + h[k], 0) / hist.length;
  const seule = peutTournerSeul(S), part = seule ? .6 : .2, services = Math.min(ms, ABSENCE.max) / ABSENCE.parService;
  const servis = Math.max(1, Math.round(moy('taux') * part * services)), gain = arrondiF(servis * moy('panier') * .7);
  return gain >= .5 ? { servis, gain, seule, heures: Math.min(ms, ABSENCE.max) / 3600e3 } : null;
}
function absenceAuRetour() {
  if (PILOTE || !S.vus.encaisse || ESSAI_QUARTIER || !DERNIERE_VISITE) return;
  if (RESTAURANT === 'pizzeria' && S.bouibouiVendu) return;
  const ms = Date.now() - DERNIERE_VISITE;
  if (ms < ABSENCE.min) return;
  const g = gainsAbsence(ms); if (!g) return;
  S.argent += g.gain; sauve();
  const duree = g.heures >= 1.5 ? `${Math.round(g.heures)} heures` : `${Math.round(g.heures * 60)} minutes`;
  CARTES.absence = { sur: `Pendant ton absence · ${duree}`, titre: g.seule ? 'La maison a tourné sans toi' : 'Pietro a tenu la fenêtre', perso: 'marco',
    texte: g.seule ? `L’équipe a servi ${g.servis} client${g.servis > 1 ? 's' : ''} sans le patron. Dans la caisse : + ${francs(g.gain)}, matière payée.`
      : `Pietro a vendu ${g.servis} part${g.servis > 1 ? 's' : ''} à la fenêtre : + ${francs(g.gain)}. Avec un pizzaiolo et une serveuse, la maison tournerait vraiment sans toi.` };
  carte('absence', [{ txt: 'Grazie !' }], true);
}
