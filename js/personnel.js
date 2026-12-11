'use strict';
// Le personnel des deux maisons (décisions de Samuel, 11 déc.) :
// - une personne ne travaille que dans une maison : on ne peut pas engager ailleurs quelqu'un qui est déjà engagé ;
// - réaffecter : Carnet › Équipe, gratuit, effectif le lendemain matin (ce soir, il est encore payé là où il est) ;
// - vendre le boui-boui (définitif, depuis la trattoria) : reprise = moitié de ce qui a été acheté là + pas-de-porte par étoile ;
//   l'équipe passe à la trattoria s'il y a une place, sinon elle part avec une journée de salaire.
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

const PLACES = { serveuse: ['giulia', 'serveuse2', 'serveuse3'], commis: ['toni', 'commis2'], caissier: ['albert'], pizzaiolo: ['pizzaiolo'], lino: ['lino'] };
const PAS_DE_PORTE = 40;   // francs par étoile du boui-boui, à la vente (doc de l'économie)
const categorie = nom => nom === 'lino' ? 'lino' : ['enzo', 'rosa'].includes(nom) ? 'pizzaiolo' : METIER[nom];
const candidatsDe = cat => cat === 'pizzaiolo' ? ['enzo', 'rosa'] : cat === 'lino' ? ['lino'] : CANDIDATS[cat];
const recrueDe = (s, id) => s.equipe?.[id] || (['giulia', 'toni', 'albert'].includes(id) ? s.equipe?.[POSTE_EMB[id]] || id : null);
const vendu = () => !!S.bouibouiVendu;

function personnesDe(s) {   // [{ nom, place }] : qui est engagé dans cette maison, et à quelle place du carnet
  const l = [];
  if (s.pizzaiolo) l.push({ nom: s.pizzaiolo, place: 'pizzaiolo' });
  if (s.achats?.lino) l.push({ nom: 'lino', place: 'lino' });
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
  else if (place !== 'lino') { s.equipe ||= {}; s.equipe[place] = nom; }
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
  else if (place === 'lino') embauche('lino', POSTES.fourAnnexe[0].x, POSTES.fourAnnexe[0].y);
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
function appliqueMutations() {   // le matin, avant l'arrivée des équipes : ceux qui changent de maison
  const l = S.mutations || [];
  S.mutations = [];
  const autre = autreRestaurant();
  if (!l.length || !autre) { if (autre) { autre.s.mutations = []; sauveAutre(autre); } return ''; }
  const maisons = { [RESTAURANT]: S, [autre.id]: autre.s }, dits = [];
  const parts = l.map(m => ({ ...m, de: m.vers === RESTAURANT ? autre.id : RESTAURANT }))
    .filter(m => maisons[m.vers] && maisons[m.de] && retire(maisons[m.de], m.nom));
  for (const m of parts) {
    const pl = placeLibre(maisons[m.vers], m.nom);
    if (pl) { engageA(maisons[m.vers], m.nom, pl); dits.push(`${NOM_AFF[m.nom]} ${aLa(m.vers)}`); }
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
  if (RESTAURANT !== 'trattoria' || autre?.id !== 'pizzeria') return;
  const prix = repriseBouiboui();
  const actions = articleGestion(liste, 'Vendre le boui-boui', `Reprise ${francs(prix)} : la moitié de ce que tu y as acheté, et ${francs(PAS_DE_PORTE)} de pas-de-porte par étoile. Définitif.`);
  actions.appendChild(boutonCarnet(`Vendre · ${francs(prix)}`, confirmeVente));
}
function confirmeVente() {
  const prix = repriseBouiboui(), { suivent, partent, indemnites } = planVente();
  const noms = l => l.map(n => NOM_AFF[n] || n).join(', ');
  CARTES.venteBouiboui = { sur: 'Carnet · Travaux', titre: 'Vendre le boui-boui ?', perso: 'marco',
    texte: `Un repreneur offre ${francs(prix)} pour le fonds, les murs de la rue des Lilas et ce qu’il y a dedans. Plus de loyer là-bas, plus de retour possible.`
      + (suivent.length ? `\nSuivent Marco à la trattoria : ${noms(suivent)}.` : '')
      + (partent.length ? `\nPas de place pour ${noms(partent)} : une journée de salaire chacun, ${francs(indemnites)} en tout.` : '') };
  fermeCarnet();
  carte('venteBouiboui', [{ txt: 'Garder le boui-boui', act: ouvreCarnet }, { txt: `Vendre · ${francs(prix)}`, act: vendBouiboui }], true);
}
function vendBouiboui() {
  const autre = autreRestaurant();
  if (RESTAURANT !== 'trattoria' || autre?.id !== 'pizzeria') return;
  const bb = autre.s, prix = repriseBouiboui(), { suivent, partent, indemnites } = planVente(), j = journee();
  for (const n of [...suivent, ...partent]) retire(bb, n);
  for (const n of suivent) { const pl = placeLibre(S, n); engageA(S, n, pl); arriveIci(n, pl); }
  S.argent += prix - indemnites;
  j.vente = (j.vente || 0) + prix; j.indemnites = (j.indemnites || 0) + indemnites;
  Object.assign(bb, { meubles: [], murs: {}, equipe: {}, pizzaiolo: null, loyerRetard: 0, impayes: 0, servicesAvec: [], vendu: 1 });
  for (const id of ['lino', ...Object.keys(POSTE_EMB), 'pizzaiolo']) delete bb.achats[id];
  delete bb.gestionnaire;
  S.mutations = []; S.bouibouiVendu = S.jour || 1;
  partageCommuns(S, bb); sauveAutre(autre);
  const salle = sallesEnMemoire.get('pizzeria');
  if (salle) Object.assign(salle, { equipe: [], clients: [], tables: [] });
  sauve(); son('niveau', .5);
  CARTES.bouibouiVendu = { sur: 'Rue des Lilas', titre: 'Les clés du boui-boui', perso: 'marco',
    texte: 'Marco tourne la clé une dernière fois et la pose dans la main du repreneur. Le four en briques, la première table en formica : tout reste là, pour quelqu’un d’autre. Désormais, tout se joue à la trattoria.' };
  carte('bouibouiVendu', undefined, true);
}
function porteVendue() {   // Marco devant la porte du boui-boui vendu : une bulle à la fois
  if (bullesEquipe.some(b => b.qui === heros)) return;
  const l = ['Ce n’est plus chez moi, ici.', 'Le boui-boui est vendu. Bonne chance au suivant.', 'Ma première table en formica… Allez, Marco.'];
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
