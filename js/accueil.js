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
}

window.JEU = { pizzaIcone, achete, CATALOGUE, get dbg() { return { enPause, pose: !!pose, carnetOuvert, carte: carteEl.classList.contains("ouverte"), pil: pil.chemin.slice(0, 3), pilIdx, IN }; }, get audio() { return AC && { etat: AC.state, sons: Object.keys(BUF).length }; }, heros, FOUR, PLAN, FILE,
  get rue() { return rueActive; }, get RESTAURANT() { return RESTAURANT; }, get S() { return S; }, get clients() { return clients; }, get equipe() { return equipe; }, get fps() { return fps; }, get tables() { return TABLES.length; }, get evt() { return EVT && { id: EVT.id, t: Math.round(EVT.t), chat: chat && chat.etat, mus: musicien && musicien.etat }; }, lance: lanceEvt, MOD };
