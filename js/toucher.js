'use strict';
// Toucher un meuble pour agir dessus (retour de Samuel, 13 déc. : « il faut pouvoir cliquer sur le mobilier pour agir dessus » ;
// règle du cahier : pendant le rush, toucher un meuble doit suffire pour agir).
// Un toucher bref sur le four, le plan, la caisse, le passe-plat, une table ou une case de chantier : Marco y va tout seul,
// par le plus court chemin, et s'y arrête ; ce qu'il fait là est ce qu'il ferait en y venant au joystick (prendre, poser,
// enfourner, sortir, servir, encaisser, pétrir, payer le chantier). Le joystick reprend la main à tout moment.
// Fichier de Mamma Mia Calzone : les scripts de js/ partagent la même portée, dans l’ordre d’index.html. Lire CAHIER.md avant de modifier.

let allerA = null;   // { but, zone?, table?, chemin, t }

// la boîte où l'on touche un meuble (plus haute que son pied : on touche l'image)
function boiteMeuble(k) {
  if (k === 'caisse') { const l = CAISSE.l || 58; return { x0: CAISSE.x - l - 10, x1: CAISSE.x + l + 10, y0: CAISSE.y - 120, y1: CAISSE.y + 15 }; }
  if (k === 'passe') { const { x, y, largeur, profondeur } = COMPTOIR_PASSE; return { x0: x - largeur / 2, x1: x + largeur / 2, y0: y - profondeur - 30, y1: y + 30 }; }
  const a = ATELIER[k]; if (!a) return null;
  return { x0: a.x - 95, x1: a.x + 95, y0: a.y - 160, y1: a.y + 20 };
}
function meubleSous(x, y) {   // en coordonnées du monde
  for (const ch of S.chantiers || []) if (Math.abs(x - ch.x) < 70 && Math.abs(y - ch.y) < 60) return { but: { x: ch.x, y: ch.y + 10 }, chantier: ch };
  for (const k of ['caisse', 'passe', ...foursActifs(), 'plan', 'annexe']) {
    if (!zoneActive(k) || !ZONES[k]?.r.length) continue;
    const b = boiteMeuble(k); if (!b || !dans(b, x, y)) continue;
    return { zone: k, but: butZone(k) };
  }
  for (const t of TABLES) {
    const { lx, ly } = modeleTable(t.m || t);
    if (Math.abs(x - t.x) < lx + 20 && y > t.y - ly - 70 && y < t.y + 25) {
      const p = cheminTable(heros, t)?.at(-1); if (p) return { table: t, but: p };
    }
  }
  return null;
}
// où se caler pour une zone : le poste libre le plus proche, sinon le point de la zone le plus proche de Marco
function butZone(k) {
  const postes = (POSTES[k] || []).filter(p => !occupe(p, heros) && dansZone(k, p));
  if (postes.length) return postes.sort((a, b) => dist(heros, a) - dist(heros, b))[0];
  const r = ZONES[k].r.map(z => ({ x: Math.max(z.x0 + 8, Math.min(z.x1 - 8, heros.x)), y: Math.max(z.y0 + 8, Math.min(z.y1 - 8, heros.y)) }))
    .filter(p => libre(p.x, p.y)).sort((a, b) => dist(heros, a) - dist(heros, b));
  return r[0] || null;
}
// appelée par toucheMonde (js/fiche.js) après les employés : true si un meuble a été touché
function toucheMeuble(sx, sy) {
  if (virage || rueFaceActive?.() && heros.y > SEUIL_RUE) return false;
  const m = meubleSous(sx / zoom + cam.x, sy / zoom + cam.y); if (!m || !m.but) return false;
  const chemin = trajet(heros, m.but, true); if (!chemin) return false;
  allerA = { ...m, chemin, t: 0 };
  effets.push({ type: 'texte', txt: '•', x: m.but.x, y: m.but.y - 20, t: 0 });
  return true;
}
// appelée par lireEntree (js/ecran.js) quand le joueur ne touche ni le joystick ni le clavier : Marco suit le chemin
function guideMarco(dt = 1 / 60) {
  const a = allerA; if (!a) return;
  if (enPause || pose || virage || (typeof soir !== 'undefined' && soir?.etape === 'nuit')) { allerA = null; return; }
  a.t += dt;
  const arrive = a.zone ? dansZone(a.zone, heros) && dist(heros, a.but) < 26 : dist(heros, a.but) < 12;
  if (arrive || a.t > 12) { allerA = null; IN.x = IN.y = 0; return; }
  while (a.chemin.length) {
    const p = a.chemin[0], dx = p.x - heros.x, dy = p.y - heros.y, d = Math.hypot(dx, dy);
    if (d < 8) { a.chemin.shift(); continue; }
    const k = d < 30 ? Math.max(.35, d / 30) : 1;   // il ralentit en arrivant : pas de va-et-vient autour du but
    IN.x = dx / d * k; IN.y = dy / d * k; return;
  }
  allerA = null;
}
