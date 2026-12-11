'use strict';
// Le personnel des deux maisons (décisions de Samuel, 11 déc.) :
// - une personne ne travaille que dans une maison : on ne peut pas engager ailleurs quelqu'un qui est déjà engagé ;
// - réaffecter : Carnet › Équipe, gratuit, effectif le lendemain matin (ce soir, il est encore payé là où il est) ;
// - vendre le boui-boui (définitif, depuis la trattoria) : reprise = moitié de ce qui a été acheté là + pas-de-porte par étoile ;
//   l'équipe passe à la trattoria s'il y a une place, sinon elle part avec une journée de salaire.
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

const PLACES = { serveuse: ['giulia', 'serveuse2', 'serveuse3'], commis: ['toni', 'commis2'], caissier: ['albert'], pizzaiolo: ['pizzaiolo'], lino: ['lino'] };
const PAS_DE_PORTE = 40;   // francs par étoile du boui-boui, à la vente (doc de l'économie)
const categorie = nom => CANDIDATS.lino.includes(nom) ? 'lino' : CANDIDATS.pizzaiolo.includes(nom) ? 'pizzaiolo' : METIER[nom];
const candidatsDe = cat => CANDIDATS[cat].filter(candidatOuvert);
const recrueDe = (s, id) => s.equipe?.[id] || (['giulia', 'toni', 'albert'].includes(id) ? s.equipe?.[POSTE_EMB[id]] || id : null);
const vendu = () => !!S.bouibouiVendu;

function personnesDe(s) {   // [{ nom, place }] : qui est engagé dans cette maison, et à quelle place du carnet
  const l = [];
  if (s.pizzaiolo) l.push({ nom: s.pizzaiolo, place: 'pizzaiolo' });
  if (s.achats?.lino) l.push({ nom: s.equipe?.lino || 'lino', place: 'lino' });   // Lino, ou Aldo
  for (const id of Object.keys(POSTE_EMB)) if (s.achats?.[id]) { const n = recrueDe(s, id); if (n) l.push({ nom: n, place: id }); }
  return l;
}
const engagesAilleurs = () => { const a = autreRestaurant(); return a ? personnesDe(a.s).map(p => p.nom) : []; };

function placeOuverte(s, id) {
  if (s.vendu) return false;
  const it = CATALOGUE.find(i => i.id === id);
  if (id === 'pizzaiolo') return !s.pizzaiolo;
  if (id === 'lino' && !s.pizzaiolo) return false;
  return !s.achats?.[id] && !(it.travaux && !s.achats?.cloison) && !(it.cuisine && !s.achats?.cuisine2) && !(it.requis && !s.achats?.[it.requis]);
}
const placeLibre = (s, nom) => PLACES[categorie(nom)]?.find(id => placeOuverte(s, id)) || null;
function engageA(s, nom, place) {
  s.achats ||= {}; s.achats[place] = 1;
  if (place === 'pizzaiolo') s.pizzaiolo = nom;
  else if (place !== 'lino' || nom !== 'lino') { s.equipe ||= {}; s.equipe[place] = nom; }
}
function retire(s, nom) {   // il quitte la maison ; ceux du même métier remontent aux premières places (la deuxième serveuse devient la première)
  const p = personnesDe(s).find(x => x.nom === nom);
  if (!p) return null;
  const cat = categorie(nom), restent = personnesDe(s).filter(x => x.nom !== nom && categorie(x.nom) === cat).map(x => x.nom);
  for (const id of PLACES[cat]) { delete s.achats[id]; if (s.equipe) delete s.equipe[id]; }
  if (cat === 'pizzaiolo') s.pizzaiolo = null;
  if (s.equipe && POSTE_EMB[p.place]) delete s.equipe[POSTE_EMB[p.place]];   // anciennes sauvegardes : « equipe.serveuse »
  restent.forEach((n, i) => engageA(s, n, PLACES[cat][i]));
  return p.place;
}
function arriveIci(nom, place) {   // un nouvel acteur dans la salle où se trouve Marco
  if (place === 'pizzaiolo') embauche(nom, POSTES.four[1].x, POSTES.four[1].y);
  else if (place === 'lino') embauche(nom, POSTES.fourAnnexe[0].x, POSTES.fourAnnexe[0].y);
  else engage(place, nom);
}
const salleARefaire = id => { const salle = sallesEnMemoire.get(id); if (salle?.initialise) { salle.equipe = []; salle.equipeAFaire = 1; } };

// ---------------- les doublons des anciennes parties ----------------
// Quelqu'un engagé dans les deux maisons reste au boui-boui ; à la trattoria, un collègue libre du même métier le remplace,
// sinon la place se libère et ses frais d'embauche sont rendus.
function repareDoublons() {
  const autre = autreRestaurant();
  if (!autre) return [];
  const [bb, tr] = RESTAURANT === 'pizzeria' ? [S, autre.s] : [autre.s, S], notes = [];
  for (const p of personnesDe(tr)) {
    if (!personnesDe(bb).some(x => x.nom === p.nom)) continue;
    retire(tr, p.nom);
    const pris = [...personnesDe(bb), ...personnesDe(tr)].map(x => x.nom);
    const rempl = candidatsDe(categorie(p.nom)).find(n => !pris.includes(n) && placeLibre(tr, n));
    if (rempl) { engageA(tr, rempl, placeLibre(tr, rempl)); notes.push(`${NOM_AFF[p.nom]} reste au boui-boui ; ${NOM_AFF[rempl]} la remplace à la trattoria.`); }
    else {
      const it = CATALOGUE.find(i => i.id === p.place);
      S.argent += it ? it.prix() : 0;
      notes.push(`${NOM_AFF[p.nom]} reste au boui-boui ; sa place à la trattoria se libère (frais d’embauche rendus).`);
    }
  }
  if (notes.length) {
    salleARefaire('trattoria');   // l'appelant refait l'équipe de la salle où est Marco
    sauve(); sauveAutre(autre);
  }
  return notes;
}

// ---------------- réaffecter ----------------
const mutationDe = nom => (S.mutations || []).find(m => m.nom === nom);
function peutAller(nom, versId) {   // une place l'attend-elle là-bas, en comptant ceux qui y partent déjà demain ?
  const vers = versId === RESTAURANT ? S : autreRestaurant()?.s;
  if (!vers) return false;
  const copie = { achats: { ...vers.achats }, equipe: { ...vers.equipe }, pizzaiolo: vers.pizzaiolo, vendu: vers.vendu };
  for (const m of S.mutations || []) if (m.vers === versId && m.nom !== nom) { const pl = placeLibre(copie, m.nom); if (pl) engageA(copie, m.nom, pl); }
  return !!placeLibre(copie, nom);
}
function envoie(nom, versId) {
  S.mutations = [...(S.mutations || []).filter(m => m.nom !== nom), { nom, vers: versId }];
  const autre = autreRestaurant(); if (autre) { partageCommuns(S, autre.s); sauveAutre(autre); }
  sauve();
}
function annuleMutation(nom) {
  S.mutations = (S.mutations || []).filter(m => m.nom !== nom);
  const autre = autreRestaurant(); if (autre) { partageCommuns(S, autre.s); sauveAutre(autre); }
  sauve();
}
let arriveesDuMatin = [];   // { nom, vers } : ils disent une phrase en arrivant (js/paroles.js, ARRIVEE_MAISON)
function appliqueMutations() {   // le matin, avant l'arrivée des équipes : ceux qui changent de maison
  const l = S.mutations || [];
  arriveesDuMatin = [];
  S.mutations = [];
  const autre = autreRestaurant();
  if (!l.length || !autre) { if (autre) { autre.s.mutations = []; sauveAutre(autre); } return ''; }
  const maisons = { [RESTAURANT]: S, [autre.id]: autre.s }, dits = [];
  const parts = l.map(m => ({ ...m, de: m.vers === RESTAURANT ? autre.id : RESTAURANT }))
    .filter(m => maisons[m.vers] && maisons[m.de] && retire(maisons[m.de], m.nom));
  for (const m of parts) {
    const pl = placeLibre(maisons[m.vers], m.nom);
    if (pl) { engageA(maisons[m.vers], m.nom, pl); dits.push(`${NOM_AFF[m.nom]} ${aLa(m.vers)}`); arriveesDuMatin.push({ nom: m.nom, vers: m.vers }); }
    else engageA(maisons[m.de], m.nom, placeLibre(maisons[m.de], m.nom));   // plus de place là-bas : il reste
  }
  autre.s.mutations = [];
  sauveAutre(autre); salleARefaire(autre.id);
  return dits.length ? `Ce matin : ${dits.join(', ')}.` : '';
}

// Carnet › Équipe : les deux équipes, et qui part demain
function rendEquipes(liste) {
  const autre = autreRestaurant();
  if (!autre) return;
  const ligne = (p, ici) => {
    const versId = ici ? autre.id : RESTAURANT, m = mutationDe(p.nom);
    const metierAff = majuscule(categorie(p.nom) === 'lino' ? 'pizzaiolo' : metierPaye({ nom: p.nom }) || '');
    const actions = articleGestion(liste, `${NOM_AFF[p.nom] || p.nom} · ${metierAff.toLowerCase()}`,
      m ? `Part demain matin ${aLa(versId)}` : `Travaille ${aLa(ici ? RESTAURANT : autre.id)}`);
    actions.parentElement.classList.add('personne');
    if (m) actions.appendChild(boutonCarnet('Annuler', () => { annuleMutation(p.nom); rendCarnet(); }));
    else actions.appendChild(boutonCarnet(ici ? `Envoyer ${aLa(versId)}` : `Faire venir ${aLa(versId)}`,
      () => { envoie(p.nom, versId); rendCarnet(); }, !peutAller(p.nom, versId)));
  };
  if (!vendu() || RESTAURANT !== 'pizzeria') for (const p of personnesDe(S)) ligne(p, true);
  for (const p of personnesDe(autre.s)) ligne(p, false);
}

// ---------------- vendre le boui-boui ----------------
function repriseBouiboui() {
  const autre = autreRestaurant();
  if (RESTAURANT !== 'trattoria' || autre?.id !== 'pizzeria') return 0;
  return chezMaison(autre, () => {
    let t = 0;
    for (const m of S.meubles) {
      const it = itemMeuble(m);
      if (it) t += (m.cout ?? (m.type === 'table' && m.x === 380 && m.y === 1060 ? 0 : m.type === 'table' ? 5 : it.prix())) / 2;
    }
    for (const id of Object.keys(S.murs || {})) { const it = CATALOGUE.find(i => i.id === id); if (it) t += it.prix() / 2; }
    for (const it of CATALOGUE) if ((it.cat === 'materiel' || it.cat === 'travaux') && S.achats[it.id]) t += it.prix() / 2;
    return Math.floor((t + PAS_DE_PORTE * reputation()) * 2) / 2;
  });
}
function planVente() {   // qui suit Marco à la trattoria, qui s'en va
  const bb = autreRestaurant().s, copie = { achats: { ...S.achats }, equipe: { ...S.equipe }, pizzaiolo: S.pizzaiolo };
  const suivent = [], partent = [];
  for (const p of personnesDe(bb)) { const pl = placeLibre(copie, p.nom); if (pl) { engageA(copie, p.nom, pl); suivent.push(p.nom); } else partent.push(p.nom); }
  return { suivent, partent, indemnites: partent.reduce((t, n) => t + SALAIRES[metierPaye({ nom: n })], 0) };
}
function articleVente(liste) {
  const autre = autreRestaurant();
  if (RESTAURANT !== 'trattoria' || autre?.id !== 'pizzeria' || trattoriaFermee()) return;
  const prix = repriseBouiboui();
  const actions = articleGestion(liste, 'Vendre le boui-boui', `Reprise ${francs(prix)} : la moitié de ce que tu y as acheté, et ${francs(PAS_DE_PORTE)} de pas-de-porte par étoile. Définitif.`);
  actions.appendChild(boutonCarnet(`Vendre · ${francs(prix)}`, confirmeVente));
}
// La scène de la vente (doc de l'histoire, « La vente du boui-boui », validé par Samuel le 11 déc.) : deux repreneurs,
// les Rodrigues (prix habituel) ou Monsieur Carlo (une fois et demie, seulement si Nino est déjà venu ; compte comme un « oui » à Nino).
const ninoEstVenu = () => !!S.histoireMarco && (S.histoireMarco.scene !== 'huile' || !!S.histoireMarco.issue);
const PRIX_CARLO = 1.5;   // à régler par l'Économie (tableau ligne 37)
const REPRENEURS = {
  rodrigues: { nom: 'Les Rodrigues', prix: p => p,
    texte: 'Manuel et Fernanda Rodrigues, un jeune couple de Porto, veulent y ouvrir un casse-croûte. « Ils sont arrivés avec deux valises, comme toi. »',
    cles: 'Marco tourne la clé une dernière fois et la pose dans la main de Manuel. Fernanda touche le four en briques comme on touche une église. Marco leur laisse la table en formica : « Elle porte chance. Elle m’a porté jusqu’ici. »',
    pensee: 'J’ai vendu le boui-boui. Ce soir, il y a de la lumière dedans, et ce n’est pas moi. C’est bien.' },
  carlo: { nom: 'Monsieur Carlo', prix: p => Math.floor(p * PRIX_CARLO * 2) / 2,
    texte: 'Monsieur Carlo, un ami de Nino. « Il paie comptant, il ne visite pas, il ne demande pas le prix du four. »',
    cles: 'Monsieur Carlo ne prend pas la clé : il la fait prendre par un garçon. Il compte les billets sur la table en formica, sans enlever ses gants. « Ton four, on le gardera éteint. On n’a pas besoin de four. »',
    pensee: 'J’ai vendu le boui-boui. L’argent est là, sur la table. Il pèse plus lourd qu’il ne devrait.' },
};
const repreneursPossibles = () => ninoEstVenu() ? ['rodrigues', 'carlo'] : ['rodrigues'];
function confirmeVente() {
  const prix = repriseBouiboui(), { suivent, partent, indemnites } = planVente(), possibles = repreneursPossibles();
  const noms = l => l.map(n => NOM_AFF[n] || n).join(', ');
  CARTES.venteBouiboui = { sur: 'Travaux', titre: 'Vendre le boui-boui ?', perso: 'marco',
    texte: `Madame Lefèvre a trouvé ${possibles.length > 1 ? 'deux repreneurs' : 'un repreneur'} pour le bail. Une fois les clés rendues, on ne revient pas en arrière.`
      + possibles.map(id => '\n' + REPRENEURS[id].texte).join('')
      + (suivent.length ? `\nSuivent Marco à la trattoria : ${noms(suivent)}.` : '')
      + (partent.length ? `\nPas de place pour ${noms(partent)} : une journée de salaire chacun, ${francs(indemnites)} en tout.` : '') };
  fermeCarnet();
  carte('venteBouiboui', [
    ...possibles.map(id => ({ txt: `${REPRENEURS[id].nom} · ${francs(REPRENEURS[id].prix(prix))}`, act: () => vendBouiboui(id) })),
    { txt: 'Garder le boui-boui', act: ouvreCarnet }], true);
}
function adieuxEquipe(partent) {   // ceux qui partent avec leur journée de salaire disent au revoir sur la carte des clés
  if (!partent.length) return '';
  const n = partent.map(x => NOM_AFF[x] || x);
  if (n.length === 1) return `\n${n[0]} prend son enveloppe : « Si un jour vous rouvrez, patron, je suis le premier. »`;
  const liste = n.slice(0, -1).join(', ') + ' et ' + n.at(-1);
  const tablier = partent.find(x => metier({ nom: x }) === 'serveuse') || partent.at(-1);
  return `\n${liste} prennent leur enveloppe. ${NOM_AFF[tablier] || tablier} a laissé son tablier plié sur le comptoir.`;
}
function vendBouiboui(qui = 'rodrigues') {
  const autre = autreRestaurant();
  if (RESTAURANT !== 'trattoria' || autre?.id !== 'pizzeria') return;
  const r = REPRENEURS[qui] || REPRENEURS.rodrigues;
  const bb = autre.s, prix = r.prix(repriseBouiboui()), { suivent, partent, indemnites } = planVente(), j = journee();
  for (const n of [...suivent, ...partent]) retire(bb, n);
  for (const n of suivent) { const pl = placeLibre(S, n); engageA(S, n, pl); arriveIci(n, pl); }
  suivent.forEach((n, i) => ditEnArrivant(n, phraseArrivee(n, 'trattoria'), 1 + i * 3));   // ceux qui suivent disent leur phrase d'arrivée
  S.argent += prix - indemnites;
  j.vente = (j.vente || 0) + prix; j.indemnites = (j.indemnites || 0) + indemnites; j.repreneur = qui;
  Object.assign(bb, { meubles: [], murs: {}, equipe: {}, pizzaiolo: null, loyerRetard: 0, impayes: 0, servicesAvec: [], vendu: 1 });
  for (const id of ['lino', ...Object.keys(POSTE_EMB), 'pizzaiolo']) delete bb.achats[id];
  delete bb.gestionnaire;
  S.mutations = []; S.bouibouiVendu = S.jour || 1; S.repreneur = qui;   // Carlo compte comme un « oui » à Nino (ouiNino, js/commercants.js)
  partageCommuns(S, bb); sauveAutre(autre);
  const salle = sallesEnMemoire.get('pizzeria');
  if (salle) Object.assign(salle, { equipe: [], clients: [], tables: [] });
  sauve(); son('niveau', .5);
  CARTES.bouibouiVendu = { sur: 'Rue des Lilas', titre: 'Les clés du boui-boui', perso: 'marco', texte: r.cles + adieuxEquipe(partent) };
  carte('bouibouiVendu', undefined, true);
}
// Le soir de la vente, Giulia vient dire un mot à Marco, où qu'elle travaille (au rassemblement du soir)
function giuliaSurLaVente() {
  if (!S.bouibouiVendu || S.bouibouiVendu !== S.jour || S.venteDite === S.jour) return;
  const g = equipe.find(a => a.nom === 'giulia' && !a.rentre); if (!g) return;
  S.venteDite = S.jour;
  const proche = (S.giulia?.pas || 0) >= 5;
  const lignes = S.repreneur === 'carlo' ? [[g, 'Un ami de Nino… Marco, tu sais ce qu’ils vont en faire, de notre boui-boui.']]
    : proche ? [[g, 'C’est là que je t’ai vu brûler ta première pizza.'], [heros, 'Et tu es restée quand même.'], [g, 'Je suis restée pour la pizza.']]
      : [[g, 'Des Portugais ? Tant mieux. La rue aura encore une odeur.']];
  lignes.forEach(([qui, texte], i) => bullesEquipe.push({ qui, texte, t: -(1 + i * 2.8), duree: 3.8 + i * 2.8 }));
  if (S.repreneur === 'carlo') g.y = Math.max(g.y - 30, 0);   // elle fait un pas en arrière
}
const penseeVente = qui => REPRENEURS[qui]?.pensee || '';
function porteVendue() {   // Marco devant la porte du boui-boui vendu : une bulle à la fois
  if (bullesEquipe.some(b => b.qui === heros)) return;
  const l = ['Ce n’est plus chez moi, ici.', 'Le boui-boui est vendu. Bonne chance au suivant.', 'Ma première table en formica… Allez, Marco.'];
  const apres = APRES_VENTE[S.repreneur]?.porte; if (apres) l.push(apres);
  bullesEquipe.push({ qui: heros, texte: l[Math.floor(Math.random() * l.length)], t: 0, duree: 2.6 });
}
function dessineVendu() {   // la porte du boui-boui vendu : rideau de fer baissé, une affichette
  const { x, y, l, h } = BATTANT;
  rideauDeFer(cx, x - 4, y, l + 8, h + 4, 9);
  cx.save(); cx.translate(x + l / 2, y + h * .42); cx.rotate(-.06);
  cx.fillStyle = '#f6efdc'; cx.strokeStyle = '#4a2a18'; cx.lineWidth = 2; cx.fillRect(-46, -20, 92, 40); cx.strokeRect(-46, -20, 92, 40);
  cx.restore();
  texte('VENDU', x + l / 2, y + h * .42 + 9, 24, '#b8362a');
}
