const LARGEUR = 2500, HAUTEUR = 920;
const TROTTOIR = 679, BORD_RUE = 867;
const ADRESSES = [
  { id: 'pizzeria', x: 327, enseigne: 218, nom: 'Mamma Mia Calzone' },
  { id: 'fleuriste', x: 712, nom: 'La fleuriste', perso: 'dame', bonjour: [
    ['Bonjour, Madame Rose !', 'Bonjour, Marco. Du basilic pour le service ?'],
    ['Elles sont belles, vos fleurs.', 'Tiens, prends un bouquet pour tes tables.'],
  ] },
  { id: 'boulanger', x: 1193, nom: 'Le boulanger', perso: 'ouvrier', bonjour: [
    ['Bonjour, Marcel ! Ça sent bon, par ici.', 'La première fournée est sortie !'],
    ['Comment va le quartier ce matin ?', 'Tout le monde est passé pour une baguette.'],
  ] },
  { id: 'couturiere', x: 1580, nom: 'La couturière', perso: 'jeunefemme', bonjour: [
    ['Bonjour, Madeleine !', 'Marco ! J’ai recousu le bouton de ton tablier.'],
    ['Vous avez encore de l’ouvrage ?', 'Un pantalon, trois ourlets et une robe pour dimanche.'],
  ] },
  { id: 'trattoria', x: 2222, enseigne: 2226, nom: 'La Trattoria des Lilas' },
];

const borne = (v, min, max) => Math.min(Math.max(v, min), max);

export function creerQuartier({ cx, viewport, img, perso, cadre, ombre, dirDe, son, entrer, zoomBtn }) {
  const pietons = [
    { nom: 'facteur', x: 490, y: 697, cible: 2000, v: 106 },
    { nom: 'livreur', x: 1960, y: 727, cible: 370, v: 135 },
    { nom: 'mamie', x: 1110, y: 710, cible: 540, v: 65 },
    { nom: 'touriste', x: 1750, y: 745, cible: 2280, v: 81 },
    { nom: 'agent', x: 2120, y: 694, cible: 1510, v: 75 },
  ].map(p => ({ ...p, pas: 0, dir: 0, pause: 0, bouge: false }));
  const voisins = ADRESSES.filter(a => a.perso).map(a => ({ ...a, y: TROTTOIR + 35, tour: 0 }));
  const marco = { nom: 'marco', x: 241, y: 721, dir: 0, pas: 0, bouge: false };
  const chien = { x: 970, y: 735, dir: 1, reste: 3, pas: 0, sniff: false };
  const oiseaux = [{ x: 1340, y: 752 }, { x: 1394, y: 763 }, { x: 1430, y: 728 }];
  let dialogue = null, large = true, facteurZoom = 1, temps = 0, nouvelleRue = true;
  let panique = 0, prochainChien = 10;
  const cible = () => ADRESSES.find(a => Math.hypot(marco.x - a.x, marco.y - (TROTTOIR + 28)) < (a.perso ? 105 : 116));

  function changerZoom() {
    large = !large;
    zoomBtn.textContent = large ? 'Rapprocher' : 'Dézoomer';
    zoomBtn.setAttribute('aria-pressed', String(large));
  }
  zoomBtn.onclick = changerZoom;

  function ouvrir(depart) {
    const a = ADRESSES.find(a => a.id === depart) || ADRESSES[0];
    Object.assign(marco, { x: a.x, y: TROTTOIR + 68, dir: depart === 'trattoria' ? 6 : 2, pas: 0, bouge: false });
    dialogue = null;
    son('clochette', .27);
    if (nouvelleRue) {
      dialogue = { acteur: marco, lignes: ['Je vais faire un tour rue des Lilas.'], duree: 3.2, t: 0 };
      nouvelleRue = false;
    }
  }

  function action() {
    const a = cible();
    if (!a) return;
    if (!a.perso) { son('clochette', .25); entrer(a.id); return; }
    const voisin = voisins.find(v => v.id === a.id);
    if (dialogue?.voisin === voisin && dialogue.t < 1.8) return;
    const lignes = voisin.bonjour[voisin.tour++ % voisin.bonjour.length];
    marco.dir = dirDe(voisin.x - marco.x, voisin.y - marco.y);
    dialogue = { acteur: marco, voisin, lignes, duree: 5.3, t: 0 };
  }

  function maj(dt, entree) {
    temps += dt;
    if (dialogue && (dialogue.t += dt) > dialogue.duree) dialogue = null;
    if (dialogue?.voisin && Math.abs(marco.x - dialogue.voisin.x) > 250) dialogue = null;
    facteurZoom += ((large ? 1 : 1.47) - facteurZoom) * (1 - Math.exp(-10 * dt));
    const x = borne(marco.x + entree.x * 285 * dt, 44, LARGEUR - 44);
    const y = borne(marco.y + entree.y * 285 * dt, TROTTOIR, BORD_RUE);
    marco.bouge = x !== marco.x || y !== marco.y;
    if (marco.bouge) { marco.dir = dirDe(x - marco.x, y - marco.y); marco.pas += dt; }
    Object.assign(marco, { x, y });
    for (const p of pietons) {
      if (p.pause > 0) { p.pause -= dt; continue; }
      const dx = p.cible - p.x;
      if (Math.abs(dx) < 10) {
        p.cible = p.cible > LARGEUR / 2 ? 80 + Math.random() * 650 : LARGEUR - 80 - Math.random() * 650;
        p.pause = .7 + Math.random() * 2.8;
        p.bouge = false;
        continue;
      }
      p.x += Math.sign(dx) * p.v * dt; p.pas += dt; p.dir = dirDe(dx, 0); p.bouge = true;
    }
    prochainChien -= dt;
    if (prochainChien < 0 && Math.hypot(marco.x - chien.x, marco.y - chien.y) < 205 && !dialogue) {
      dialogue = { acteur: marco, lignes: ['Il livre les pizzas, lui aussi ?'], duree: 2.7, t: 0 };
      prochainChien = 21;
    }
    chien.reste -= dt;
    if (chien.reste < 0) {
      chien.sniff = !chien.sniff;
      chien.reste = (chien.sniff ? 1.1 : 3.4) + Math.random() * 2;
      if (chien.x < 210 || chien.x > LARGEUR - 220 || Math.random() < .18) chien.dir *= -1;
    }
    if (!chien.sniff) { chien.x = borne(chien.x + chien.dir * dt * 110, 140, LARGEUR - 140); chien.pas += dt; }
    if (!panique && oiseaux.some(o => Math.abs(o.x - chien.x) < 70)) panique = 1;
    if (panique > 0) { panique += dt; if (panique > 2.6) panique = 0; }
  }

  function dessineChien() {
    const im = img.chien;
    if (!im) return;
    const w = im.width / 4, h = im.height;
    const pose = chien.sniff ? 3 : 1 + Math.floor(chien.pas * 8) % 2;
    ombre(chien.x, chien.y, 26);
    cx.save(); cx.translate(chien.x, chien.y); cx.scale(chien.dir, 1);
    cx.drawImage(im, w * pose, 0, w, h, -w * .42, -h + 3, w, h);
    cx.restore();
  }

  function bulle(txt, px, py, vue) {
    const { x, y, z, w, h, dpr } = vue;
    const tx = (px - x) * z, ty = (py - y) * z;
    if (tx < -26 || tx > w + 26 || ty > h) return;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx.font = 'bold 15px Georgia';
    const mots = txt.split(' '), lignes = [''];
    for (const mot of mots) {
      const i = lignes.length - 1, essai = lignes[i] ? lignes[i] + ' ' + mot : mot;
      if (cx.measureText(essai).width > Math.min(290, w - 42) && lignes[i]) lignes.push(mot);
      else lignes[i] = essai;
    }
    const largeur = Math.max(...lignes.map(l => cx.measureText(l).width)) + 22;
    const hauteur = lignes.length * 18 + 14;
    const gauche = borne(tx - largeur / 2, 8, w - largeur - 8), haut = Math.max(61, ty - hauteur - 8);
    const pivot = borne(tx, gauche + 10, gauche + largeur - 10);
    cx.fillStyle = '#fbf1de'; cx.strokeStyle = '#6b3e22'; cx.lineWidth = 2;
    cx.beginPath(); cx.roundRect(gauche, haut, largeur, hauteur, 8); cx.fill(); cx.stroke();
    cx.beginPath(); cx.moveTo(pivot - 6, haut + hauteur - 1); cx.lineTo(pivot, haut + hauteur + 7);
    cx.lineTo(pivot + 6, haut + hauteur - 1); cx.fill(); cx.stroke();
    cx.fillStyle = '#4a2a18'; cx.textAlign = 'center';
    lignes.forEach((l, i) => cx.fillText(l, gauche + largeur / 2, haut + 20 + i * 18));
  }

  function dessine() {
    const { w, h, dpr } = viewport();
    const z = Math.max(w / 1410, h / 1530) * facteurZoom;
    const largeur = w / z, hauteur = h / z;
    const x = largeur >= LARGEUR ? (LARGEUR - largeur) / 2 : borne(marco.x - largeur / 2, 0, LARGEUR - largeur);
    const y = hauteur > HAUTEUR ? marco.y - hauteur * .64 : borne(marco.y - hauteur * .72, 0, HAUTEUR - hauteur);
    const vue = { x, y, z, w, h, dpr };
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const ciel = cx.createLinearGradient(0, 0, 0, h);
    ciel.addColorStop(0, '#d4c6a9'); ciel.addColorStop(.58, '#b8a78a'); ciel.addColorStop(1, '#857360');
    cx.fillStyle = ciel; cx.fillRect(0, 0, w, h);
    cx.setTransform(z * dpr, 0, 0, z * dpr, -x * z * dpr, -y * z * dpr);
    const fond = img['rue-lilas'];
    if (fond) {
      cx.drawImage(fond, 0, 0, LARGEUR, HAUTEUR);
      for (let bas = HAUTEUR, i = 0; bas < y + hauteur; bas += 66, i++) {
        cx.save();
        if (i % 2 === 0) { cx.translate(0, 2 * bas + 66); cx.scale(1, -1); }
        cx.drawImage(fond, 0, fond.height * .928, fond.width, fond.height * .072, 0, bas, LARGEUR, 66);
        cx.restore();
      }
    }
    for (const [px, nom, retard] of [[1083, 'dame', 4], [1815, 'monsieur', 13]]) {
      const t = (temps + retard) % 23;
      if (t > 7) continue;
      cx.save();
      cx.beginPath(); cx.rect(px - 22, 185, 44, 81); cx.clip();
      cx.globalAlpha = Math.min(1, t, 7 - t) * .86;
      cx.translate(px + Math.sin(t * .75) * 5, 283);
      cx.scale(.47, .47);
      perso(nom, 0, 0, 0, 0);
      cx.restore();
    }
    cx.font = 'bold 19px Georgia'; cx.textAlign = 'center';
    for (const a of ADRESSES) {
      if (!a.perso) {
        cx.fillStyle = '#69432f'; cx.fillText(a.nom, a.enseigne, 431, 212);
      }
    }
    const actif = cible();
    if (actif) {
      cx.lineWidth = 3; cx.strokeStyle = '#fae1a3';
      cx.beginPath(); cx.ellipse(actif.x, TROTTOIR + 43, 42, 13, 0, 0, Math.PI * 2); cx.stroke();
    }
    const sprites = [...pietons, ...voisins, marco].map(p => ({ y: p.y, f() {
      ombre(p.x, p.y, 21);
      perso(p.nom || p.perso, p.x, p.y, p.dir || 0, p.bouge ? cadre(p) : 0);
    } }));
    for (const [i, o] of oiseaux.entries()) sprites.push({ y: o.y, f() {
      const peur = panique && panique < 2.4 ? (Math.sin((panique - 1) / 1.4 * Math.PI) * 79) : 0;
      const volet = peur > 10;
      perso('pigeon', o.x + (volet ? peur * (i % 2 ? -.65 : 1) : 0), o.y - (volet ? peur : 0), volet ? 2 : i % 2, Math.floor(temps * (volet ? 10 : 3) + i) % 4);
    } });
    sprites.push({ y: chien.y, f: dessineChien });
    sprites.sort((a, b) => a.y - b.y).forEach(o => o.f());
    if (dialogue) {
      const suite = dialogue.t > 2.4 && dialogue.voisin, p = suite ? dialogue.voisin : dialogue.acteur;
      bulle(dialogue.lignes[suite ? 1 : 0], p.x, p.y - 157, vue);
    }
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  return { ouvrir, maj, dessine, action, cible };
}
