'use strict';
// Page d’accueil : les trois parties
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

/* ---------------- les parties (page d'accueil) ---------------- */
function resumePartie(n) {
  let d = null; try { d = JSON.parse(localStorage.getItem(cleDe(n))); } catch (e) {}
  if (!d || !d.vus || !d.vus.c_intro) return null;
  const a = d.achats || {}, equipe = (d.pizzaiolo ? 1 : 0) + Object.keys(POSTE_EMB).filter(k => a[k]).length;
  const lieu = d.bouibouiVendu ? 'La Fornace' : a.renovation ? 'Salle rénovée' : a.cloison ? 'Boui-boui agrandi' : 'Boui-boui';
  const quand = d.date ? new Date(d.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : '';
  return `${lieu} · ${francs(Math.floor((d.argent || 0) / (d.vus && !d.francs1964 ? 3 : 1)))} · ${equipe ? equipe + (equipe > 1 ? ' employés' : ' employé') : 'Marco seul'} · ${Object.keys(d.recettes || {}).length} pizza${Object.keys(d.recettes || {}).length > 1 ? 's' : ''}${quand ? ' · ' + quand : ''}`;
}
function rendParties(acc, joue) {
  // Safari efface le stockage d'un site non ouvert depuis 7 jours : sur l'écran d'accueil, la partie est gardée (analyse du 11 déc.)
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), installe = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
  acc.querySelector('.installe').hidden = !ios || installe;
  const liste = acc.querySelector('.parties'); liste.innerHTML = '';
  for (let n = 1; n <= 3; n++) {
    const r = resumePartie(n), d = document.createElement('div'); d.className = 'partie' + (r ? '' : ' vide');
    d.innerHTML = `<div class="txt"><b>Pizzeria n° ${n}</b><small>${r || 'Emplacement libre'}</small></div>`;
    const b = document.createElement('button'); b.className = 'jouer'; b.textContent = r ? 'Continuer' : 'Nouvelle partie';
    b.onclick = () => {
      try { localStorage.setItem('pizzeria.partie', n); } catch (e) {}
      if (n === PARTIE) joue(); else location.replace(location.pathname + '?direct');   // autre partie : on recharge le jeu dessus
    };
    d.appendChild(b);
    const t = document.createElement('button'); t.className = 'code'; t.textContent = r ? 'Code' : 'Coller';
    t.setAttribute('aria-label', r ? 'Copier le code de cette partie' : 'Reprendre une partie avec son code');
    t.onclick = () => r ? montreCode(acc, n) : colleCode(acc, n);
    d.appendChild(t);
    if (r) {
      const x = document.createElement('button'); x.className = 'effacer'; x.textContent = '×'; x.setAttribute('aria-label', 'Effacer cette partie');
      x.onclick = () => {
        if (!x.classList.contains('sur')) { x.classList.add('sur'); x.textContent = 'Effacer ?'; setTimeout(() => { x.classList.remove('sur'); x.textContent = '×'; }, 3000); return; }
        if (n === PARTIE) sansSauvegarde = true;   // sinon la sauvegarde automatique (pagehide) la remet aussitôt
        try { localStorage.removeItem(cleDe(n)); localStorage.removeItem(cleDe(n) + '.trattoria'); localStorage.removeItem(cleDe(n) + '.caisse'); } catch (e) {}
        if (n === PARTIE) location.replace(location.pathname); else rendParties(acc, joue);
      };
      d.appendChild(x);
    }
    liste.appendChild(d);
  }
  rendReglages(acc);
}

/* ---------------- réglages et code de partie (bilan du 13 déc.) ----------------
   Safari efface le stockage au bout de 7 jours sans visite : le code d'une partie la garde ailleurs (Notes, message),
   et la remet sur n'importe quel téléphone. Le code contient les trois clés de la partie (salle, trattoria, caisse). */
const PREFIXE_CODE = 'MMC1:', SUFFIXES_PARTIE = ['', '.trattoria', '.caisse'];
function codePartie(n) {
  if (n === PARTIE && typeof S !== 'undefined' && S) sauve();
  const d = {}; for (const x of SUFFIXES_PARTIE) { const v = localStorage.getItem(cleDe(n) + x); if (v !== null) d[x || '.'] = v; }
  return PREFIXE_CODE + btoa(unescape(encodeURIComponent(JSON.stringify(d))));
}
function litCodePartie(txt) {
  txt = (txt || '').replace(/\s+/g, '');
  if (!txt.startsWith(PREFIXE_CODE)) return null;
  try { const d = JSON.parse(decodeURIComponent(escape(atob(txt.slice(PREFIXE_CODE.length))))); JSON.parse(d['.']); return d; } catch (e) { return null; }
}
function fenetreCode(acc, texte, valeur, bouton, agit) {
  const f = acc.querySelector('.transfert'), zone = f.querySelector('textarea'), ok = f.querySelector('.ok');
  f.querySelector('p').textContent = texte; zone.value = valeur; ok.textContent = bouton; f.hidden = false;
  ok.onclick = () => agit(zone, f.querySelector('p'), ok);
  f.querySelector('.annuler').onclick = () => { f.hidden = true; };
  if (valeur) { zone.focus(); zone.select(); }
}
function montreCode(acc, n) {
  fenetreCode(acc, `Le code de la pizzeria n° ${n}. Garde-le dans tes notes : il remet la partie sur n’importe quel téléphone.`, codePartie(n), 'Copier',
    (zone, p, ok) => { zone.select(); (navigator.clipboard?.writeText(zone.value) || Promise.reject()).then(() => { ok.textContent = 'Copié !'; }, () => { try { document.execCommand('copy'); ok.textContent = 'Copié !'; } catch (e) { p.textContent = 'Sélectionne le texte et copie-le à la main.'; } }); });
}
function colleCode(acc, n) {
  fenetreCode(acc, `Colle ici le code d’une partie : elle reprendra dans l’emplacement n° ${n}.`, '', 'Reprendre', (zone, p) => {
    const d = litCodePartie(zone.value);
    if (!d) { p.textContent = 'Ce code ne marche pas. Vérifie qu’il commence par MMC1: et qu’il est entier.'; return; }
    if (n === PARTIE) sansSauvegarde = true;   // la partie vide en cours ne doit pas écraser celle qu'on reprend
    try { for (const x of SUFFIXES_PARTIE) { localStorage.removeItem(cleDe(n) + x); if (d[x || '.'] != null) localStorage.setItem(cleDe(n) + x, d[x || '.']); } localStorage.setItem('pizzeria.partie', n); }
    catch (e) { p.textContent = 'Le téléphone refuse d’enregistrer la partie (stockage plein ?).'; return; }
    location.replace(location.pathname + '?direct');
  });
}
function rendReglages(acc) {
  const z = acc.querySelector('.reglages'); z.innerHTML = '';
  const lignes = [['son', 'Son'], ...(navigator.vibrate ? [['vibre', 'Vibrations']] : [])];
  for (const [k, nom] of lignes) {
    const b = document.createElement('button'); b.className = 'reglage' + (REGLAGES[k] ? '' : ' non');
    b.textContent = `${nom} : ${REGLAGES[k] ? 'oui' : 'non'}`; b.setAttribute('aria-pressed', REGLAGES[k]);
    b.onclick = () => { regle(k, !REGLAGES[k]); rendReglages(acc); };
    z.appendChild(b);
  }
}

window.JEU = { pizzaIcone, achete, CATALOGUE, get dbg() { return { enPause, pose: !!pose, carnetOuvert, carte: carteEl.classList.contains("ouverte"), pil: pil.chemin.slice(0, 3), pilIdx, IN }; }, get audio() { return AC && { etat: AC.state, sons: Object.keys(BUF).length }; }, heros, FOUR, PLAN, FILE,
  get rue() { return rueActive; }, get RESTAURANT() { return RESTAURANT; }, get S() { return S; }, get clients() { return clients; }, get equipe() { return equipe; }, get fps() { return fps; }, get tables() { return TABLES.length; }, get evt() { return EVT && { id: EVT.id, t: Math.round(EVT.t), chat: chat && chat.etat, mus: musicien && musicien.etat }; }, lance: lanceEvt, MOD };
