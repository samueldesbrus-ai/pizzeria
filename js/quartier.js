'use strict';
// La rue des Lilas : commerçants, passants, chien, pigeons

const DEVANTURES = { pizzeria: 0, trattoria: 2760 };
const LARGEUR_TRATTORIA = 1420;
const LARGEUR_QUARTIER = DEVANTURES.trattoria + LARGEUR_TRATTORIA;
const SEUIL_RUE = 1842;
// La nuit (après le départ de l'équipe) : boutiques fermées, plus qu'un agent qui fait sa ronde, chien et pigeons couchés.
const nuitDehors = () => typeof soir !== 'undefined' && (soir?.etape === 'nuit' || soir?.etape === 'depart');
const PIETONS_DE_NUIT = new Set(['agent']);

const COMMERCES = [
  { x: 1396, nom: 'La fleuriste', perso: 'rose', bonjour: [   // Madame Rose, sa vraie planche (19 déc.)
    ['Bonjour, Madame Rose !', 'Bonjour, Marco. Du basilic pour le service ?'],
    ['Elles sont belles, vos fleurs.', 'Tiens, prends un bouquet pour tes tables.'],
  ] },
  // Giuseppe tient la boutique de l'ancienne couturière (choix de Samuel, 17 déc.) ; le boulanger et la couturière ne sont plus
  // dehors : deux commerçants par rue, avec de vrais échanges (Madame Rose : fleurs ou basilic ; Giuseppe : les courses).
  { x: 2345, nom: 'Giuseppe', perso: 'giuseppe', boutique: true, bonjour: [   // devant sa porte : on y fait les courses
    ['Bonjour, Giuseppe !', 'Marco ! Tout est arrivé de Naples ce matin.'],
  ] },
];
const borne = (v, min, max) => Math.min(Math.max(v, min), max);

function creerQuartier({ cx, img, perso, cadre, ombre, dirDe }) {
  const pietons = [
    { nom: 'facteur', x: 1230, y: 1985, cible: 3300, v: 106 },
    { nom: 'livreur', x: 2750, y: 2030, cible: 620, v: 135 },
    { nom: 'mamie', x: 1570, y: 1926, cible: 770, v: 65 },
    { nom: 'touriste', x: 2470, y: 2070, cible: 3540, v: 81 },
    { nom: 'agent', x: 2950, y: 1960, cible: 1910, v: 75 },
  ].map(p => ({ ...p, pas: 0, dir: 0, pause: 0, bouge: false }));
  // Les commerçants vivent devant leur boutique : petite patrouille sur le trottoir, pause et regard quand Marco approche
  // (19 déc. : Giuseppe et Madame Rose ont enfin une marche en 8 directions, ils ne glissent plus).
  const voisins = COMMERCES.map(a => ({ ...a, y: 1886, tour: 0, x0: a.x, pas: 0, dir: 0, bouge: false, sens: 1, pause: 1 + Math.random() * 2 }));
  const chien = { x: 1100, y: 2055, dir: 1, reste: 3, pas: 0, sniff: false };
  const oiseaux = [{ x: 1920, y: 2070 }, { x: 1969, y: 2101 }, { x: 2005, y: 2045 }];
  let dialogue = null, temps = 0, panique = 0, prochainChien = 10;
  const cible = marco => nuitDehors() ? null : voisins.find(a => Math.hypot(marco.x - a.x, marco.y - a.y) < 121);

  function action(marco) {
    const voisin = cible(marco);
    if (!voisin || dialogue?.voisin === voisin && dialogue.t < 1.8) return;
    dialogue = { voisin, lignes: (typeof bonjourVoisin === 'function' && bonjourVoisin(voisin)) || voisin.bonjour[voisin.tour++ % voisin.bonjour.length], duree: 5.3, t: 0 };
  }
  function maj(dt, marco) {
    temps += dt;
    for (const v of voisins) {
      if (nuitDehors() || dialogue?.voisin === v || Math.hypot(marco.x - v.x, marco.y - v.y) < 175) {
        v.bouge = false;
        if (Math.hypot(marco.x - v.x, marco.y - v.y) < 320) v.dir = dirDe(marco.x - v.x, Math.max(marco.y - v.y, 18));
        continue;
      }
      if (v.pause > 0) { v.pause -= dt; v.bouge = false; continue; }
      v.x += v.sens * 46 * dt; avancePas(v, 46 * dt, v.perso); v.dir = v.sens > 0 ? 2 : 6; v.bouge = true;
      if (Math.abs(v.x - v.x0) > 56) { v.x = v.x0 + Math.sign(v.x - v.x0) * 56; v.sens *= -1; v.pause = 1.6 + Math.random() * 2.4; v.dir = 0; }
    }
    if (dialogue && (dialogue.t += dt) > dialogue.duree) dialogue = null;
    if (dialogue?.voisin && Math.abs(marco.x - dialogue.voisin.x) > 250) dialogue = null;
    for (const p of pietons) {
      if (p.pause > 0) { p.pause -= dt; continue; }
      const dx = p.cible - p.x;
      if (Math.abs(dx) < 10) {
        p.cible = p.cible > LARGEUR_QUARTIER / 2 ? 80 + Math.random() * 650 : LARGEUR_QUARTIER - 80 - Math.random() * 650;
        p.pause = .7 + Math.random() * 2.8;
        p.bouge = false;
        continue;
      }
      // Marco (ou un autre piéton) devant : on le voit venir et on s'écarte en biais, sans s'arrêter, puis on reprend sa file
      // (retour de Samuel, 13 déc. : les passants restaient plantés contre Marco)
      p.voie ??= p.y;
      const devant = [marco, ...pietons].find(o => o !== p && Math.sign(o.x - p.x) === Math.sign(dx) && Math.abs(o.x - p.x) < 140 && Math.abs(o.y - p.y) < 55);
      let vx = 1, dy = 0;
      if (devant) {
        let cote = p.y >= devant.y ? 1 : -1;
        if (p.y + cote * 60 > 2120 || p.y + cote * 60 < 1890) cote = -cote;   // contre le bord du trottoir : de l'autre côté
        dy = cote * p.v * .8 * dt;
        if (Math.abs(devant.x - p.x) < 40) vx = .3;   // tout près : on ralentit le temps de passer
      } else if (Math.abs(p.y - p.voie) > 2) {
        const retour = Math.sign(p.voie - p.y) * Math.min(Math.abs(p.voie - p.y), 40 * dt);
        if (![marco, ...pietons].some(o => o !== p && Math.abs(o.x - p.x) < 70 && Math.abs(o.y - p.y - retour) < 55)) dy = retour;
      }
      p.y = borne(p.y + dy, 1890, 2120);
      const pas = p.v * vx * dt;
      p.x += Math.sign(dx) * pas; avancePas(p, Math.hypot(pas, dy)); p.dir = dirDe(Math.sign(dx) * pas, Math.abs(dy) > pas * .7 ? dy : 0); p.bouge = true;
    }
    prochainChien -= dt;
    if (prochainChien < 0 && !nuitDehors() && Math.hypot(marco.x - chien.x, marco.y - chien.y) < 200 && !dialogue) {
      // Marco parle au chien (retour de Samuel, 13 déc. : « Il livre des pizzas, lui aussi ? » ne se comprenait pas)
      dialogue = { lignes: [replique(['Pas de jambon pour toi, filou !', 'Toi, tu sens la mozzarella de loin.', 'Encore toi ? Tu n’as pas de maison ?', 'Va voir chez le boucher, mon vieux.'])], duree: 2.7, t: 0 };
      prochainChien = 21;
    }
    const finChien = LARGEUR_QUARTIER - 140;   // le chien va jusqu'à la brasserie d'angle
    chien.reste -= dt;
    if (chien.reste < 0) {
      chien.sniff = !chien.sniff;
      chien.reste = (chien.sniff ? 1.1 : 3.4) + Math.random() * 2;
      if (chien.x < 210 || chien.x > finChien - 80 || Math.random() < .18) chien.dir *= -1;
    }
    if (!chien.sniff) {   // au bout de la rue, il fait demi-tour au lieu de trottiner sur place
      const x = chien.x + chien.dir * dt * 110;
      if (x < 140 || x > finChien) chien.dir *= -1; else chien.x = x;
      chien.pas += dt;
    }
    if (!panique && oiseaux.some(o => Math.abs(o.x - chien.x) < 70)) panique = 1;
    if (panique) { panique += dt; if (panique > 2.6) panique = 0; }
  }
  function immeubles() {
    const fond = img['rue-lilas'];
    if (!fond) return;
    // Le seuil des trois boutiques arrive au même niveau que les deux façades du jeu.
    const bas = .735, hauteur = 801;
    cx.drawImage(fond, fond.width * .169, 0, fond.width * .616, fond.height * bas,
      1080, SEUIL_RUE - hauteur, DEVANTURES.trattoria - 1080, hauteur);
    if (typeof devantureGiuseppe === 'function') devantureGiuseppe(cx);   // l'épicerie de Giuseppe, chez l'ancienne couturière (js/decor.js)
    if (typeof devantureLilasDeNuit === 'function') devantureLilasDeNuit(cx, fond);   // la nuit : rideaux de fer, rideaux tirés aux fenêtres
    const atlas = img['balcons-lilas'];
    if (!atlas || nuitDehors()) return;   // la nuit, plus personne au balcon
    // Coordonnées normalisées sur la peinture de la rue. Le masque s’arrête au garde-corps.
    const sx = (DEVANTURES.trattoria - 1080) / 616, sy = hauteur / (fond.height / fond.width * 735);
    cx.save();
    cx.translate(1080 - 169 * sx, SEUIL_RUE - hauteur); cx.scale(sx, sy);
    const carreau = atlas.width / 5;
    for (const v of [
      { x: 725, seuil: 126, limite: [714, 77, 22, 126], l: 23, h: 26, cadre: temps % 10 > 6 && temps % 10 < 7.5 ? 1 : 0 },
      { x: 531, seuil: 128, limite: [522, 79, 19, 128], l: 17, h: 18, cadre: (temps + 1.1) % 4.2 > 3.92 ? 3 : 2 },
    ]) {
      const [x, y, l, fin] = v.limite;
      cx.save();
      cx.beginPath(); cx.rect(x, y, l, fin - y); cx.clip();
      cx.drawImage(atlas, v.cadre * carreau, 0, carreau, atlas.height, v.x - v.l / 2, v.seuil - v.h, v.l, v.h);
      cx.restore();
    }
    cx.restore();
  }
  function figurants(marco, xmin, xmax) {
    const visible = x => x >= xmin - 120 && x <= xmax + 120;
    const actif = cible(marco);
    if (actif) {
      cx.lineWidth = 3; cx.strokeStyle = '#fae1a3';
      cx.beginPath(); cx.ellipse(actif.x, actif.y, 37, 12, 0, 0, Math.PI * 2); cx.stroke();
    }
    const nuit = nuitDehors();
    const dejaLa = new Set(typeof clients !== 'undefined' ? clients.map(c => c.nom) : []);   // un piéton ne croise pas son sosie : s'il est client, il est chez nous
    const sprites = [...pietons.filter(p => (!nuit || PIETONS_DE_NUIT.has(p.nom)) && !dejaLa.has(p.nom)), ...(nuit ? [] : voisins)].filter(p => visible(p.x)).map(p => ({ x: p.x, y: p.y, f() {
      ombre(p.x, p.y, 21);
      perso(p.perso || p.nom, p.x, p.y, p.dir || 0, p.bouge ? cadre(p) : 0);   // voisins : patrouille ci-dessus (dir/cadre)
    } }));
    for (const [i, o] of oiseaux.entries()) {
      if (!visible(o.x) || nuit) continue;
      sprites.push({ x: o.x, y: o.y, f() {
        const peur = panique && panique < 2.4 ? (Math.sin((panique - 1) / 1.4 * Math.PI) * 79) : 0;
        const volet = peur > 10;
        perso('pigeon', o.x + (volet ? peur * (i % 2 ? -.65 : 1) : 0), o.y - (volet ? peur : 0), volet ? 2 : i % 2, Math.floor(temps * (volet ? 10 : 3) + i) % 4);
      } });
    }
    if (img.chien && visible(chien.x) && !nuit) sprites.push({ x: chien.x, y: chien.y, f() {
      const im = img.chien, w = im.width / 4, h = im.height;
      const pose = chien.sniff ? 3 : 1 + Math.floor(chien.pas * 8) % 2;
      ombre(chien.x, chien.y, 26);
      cx.save(); cx.translate(chien.x, chien.y); cx.scale(chien.dir, 1);
      cx.drawImage(im, w * pose, 0, w, h, -w * .42, -h + 3, w, h);
      cx.restore();
    } });
    return sprites;
  }
  function parole(marco) {
    if (!dialogue) return null;
    const suite = dialogue.t > 2.4 && dialogue.voisin, p = suite ? dialogue.voisin : marco;
    return { phrase: dialogue.lignes[suite ? 1 : 0], x: p.x, y: p.y - 157 };
  }
  // les silhouettes visibles dans la rue (pour ne jamais faire entrer un client identique)
  const noms = () => nuitDehors() ? [...PIETONS_DE_NUIT] : [...pietons.map(p => p.nom), ...voisins.map(v => v.perso)];
  return { maj, action, cible, immeubles, figurants, parole, noms };
}

// ---------------- Madame Rose, la fleuriste (retour de Samuel, 13 déc. : son basilic et ses fleurs ont un vrai effet) ----------------
// Une fois par jour, en journée : six bottes de basilic de son jardin vont dans la réserve (« Légumes et herbes ») pour moins cher
// que chez l'épicier, ou des bouquets vont sur toutes les tables pour trois jours (réputation + 0,1 tant qu'ils tiennent).
const BASILIC_ROSE = { portions: 6, prix: 1 }, BOUQUETS_ROSE = { prix: 2, jours: 3, rep: .1 };
const offreFleuriste = () => !nuitDehors() && S.fleuriste?.jour !== S.jour;
const fleursFraiches = () => (S.fleurs || 0) >= (S.jour || 1);   // S.fleurs : le dernier jour où les bouquets tiennent
const estFleuriste = v => v?.nom === 'La fleuriste';
function ouvreFleuriste() {
  const normal = INGREDIENTS.legumes.prix * BASILIC_ROSE.portions;
  CARTES.fleuriste = { sur: 'La fleuriste · Madame Rose', titre: 'Du basilic ou des fleurs ?', perso: 'rose',
    texte: `« Le basilic de mon jardin : ${BASILIC_ROSE.portions} bottes pour ${francs(BASILIC_ROSE.prix)}, Giuseppe te les ferait ${francs(normal)}. Ou des bouquets pour tes tables : ils tiennent ${BOUQUETS_ROSE.jours} jours, et les clients aiment ça. »` };
  const achat = (prix, f) => () => { if (S.argent < prix) return; S.argent -= prix; S.fleuriste = { jour: S.jour }; f(); son('caisse', .35); sauve(); };
  const choix = [];
  if (S.argent >= BASILIC_ROSE.prix) choix.push({ txt: `Le basilic · ${francs(BASILIC_ROSE.prix)}`, act: achat(BASILIC_ROSE.prix, () => {
    reserve().legumes.maison += BASILIC_ROSE.portions;
    annonce(`+${BASILIC_ROSE.portions} portions de légumes et herbes dans la réserve, pour ${francs(BASILIC_ROSE.prix)} au lieu de ${francs(normal)}.`);
  }) });
  if (S.argent >= BOUQUETS_ROSE.prix) choix.push({ txt: `Des bouquets · ${francs(BOUQUETS_ROSE.prix)}`, act: achat(BOUQUETS_ROSE.prix, () => {
    S.fleurs = S.jour + BOUQUETS_ROSE.jours - 1;
    annonce(`Des fleurs sur chaque table pour ${BOUQUETS_ROSE.jours} jours : réputation + ${String(BOUQUETS_ROSE.rep).replace('.', ',')} tant qu’elles tiennent.`);
  }) });
  choix.push({ txt: choix.length ? 'Non merci' : 'Pas de sous', act() {} });
  carte('fleuriste', choix, true);
}
