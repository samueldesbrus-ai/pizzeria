"""Parcours complet : le pilote joue une partie neuve de la première minute jusqu'à une fin, en accéléré (vitesse 8),
et répond aux cartes selon une ligne de conduite. Il note chaque carte vue, l'état de chaque soir et ce qui bloque.
La Fornace est prise en raccourci (bail, four, enseigne payés dès que la caisse le permet), puis le pilote joue à La Fornace.
Usage : python3 outils/parcours.py <sage|sombre|reste> [jours max] [port]
  sage   : refuse Nino partout, envoie les mandats  → « La table de famille » attendue
  sombre : dit oui à Nino partout                    → « Le patron des Boulevards » attendu
  reste  : comme sage, mais reste dans le quartier   → « La petite maison » attendue
Le serveur est lancé par le script (port 8800 par défaut). Journal : /tmp/parcours-<conduite>.log"""
import sys, time, json, functools, http.server, socketserver, threading
from pathlib import Path
from playwright.sync_api import sync_playwright

CONDUITE = sys.argv[1] if len(sys.argv) > 1 else 'sage'
JOURS = int(sys.argv[2]) if len(sys.argv) > 2 else 120
PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 8800
RACINE = Path(__file__).resolve().parents[1]
JOURNAL = open(f'/tmp/parcours-{CONDUITE}.log', 'w')
def note(*a):
    s = ' '.join(str(x) for x in a); print(s, flush=True); JOURNAL.write(s + '\n'); JOURNAL.flush()

class Silencieux(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
socketserver.TCPServer.allow_reuse_address = True
srv = socketserver.ThreadingTCPServer(('127.0.0.1', PORT), functools.partial(Silencieux, directory=str(RACINE)))
threading.Thread(target=srv.serve_forever, daemon=True).start()

# Préférences par conduite : on clique le premier bouton qui correspond à une préférence, sinon le premier bouton qui n'est pas à éviter.
NINO_OUI = ['Garder l’accord', 'Prendre les paquets', 'par Nino', 'Sans factures', 'Fournir les rivaux', 'Accepter l’associé', '« Ce n’est rien »', 'Qui t’envoie']
NINO_NON = ['Rompre l’accord', 'Livrer des pizzas', 'Avec factures', 'Garder ses habitués', 'Payer le bail soi-même', 'Tout lui dire', 'Lui montrer la porte']
COMMUN = ['Inaugurer aujourd’hui', 'L’engager', 'Visiter avec elle', 'Signer', 'Celui de Lulu', 'Reprendre l’épicerie', 'Économiser pour le bail',
          'Envoyer un mandat · 100', 'Envoyer un mandat · 50', 'Le dernier mandat', 'Lui faire la meilleure', 'La cacher dans la farine', 'Peindre']
PREF = {'sage': NINO_NON + COMMUN, 'sombre': NINO_OUI + COMMUN, 'reste': NINO_NON + ['Rester dans le quartier'] + COMMUN}[CONDUITE]
EVITE = {'sage': NINO_OUI + ['Rester dans le quartier'], 'sombre': NINO_NON + ['Rester dans le quartier'], 'reste': NINO_OUI + ['Économiser pour le bail']}[CONDUITE]

INJECTE = """([pref, evite]) => {
  window.CARTES_VUES = window.CARTES_VUES || [];
  window.choixPilote = (f, boutons) => {
    const bs = [...boutons.querySelectorAll('button')], t = b => b.textContent;
    let b = null;
    for (const p of pref) { b = bs.find(x => t(x).includes(p)); if (b) break; }
    b ||= bs.find(x => !evite.some(e => t(x).includes(e))) || bs[0];
    const c = CARTES[f.id];
    CARTES_VUES.push({ j: S.jour, id: f.id, titre: c.titre, choix: bs.map(t), pris: t(b), texte: carteEl.querySelector('p').textContent.slice(0, 400) });
    return b;
  };
  (0, eval)('montreCarte = ' + montreCarte.toString().replace("boutons.querySelector('button').click()", "choixPilote(f, boutons).click()"));
  window.DECO_PIL || (window.DECO_PIL = 1, (() => { const i = PLAN_PIL.findIndex(x => x[0] === 'cloison');
    PLAN_PIL.splice(i + 1, 0, ['plante', { x: 160, y: 1490 }], ['drapeau', { x: 300, y: 1050 }], ['plante', { x: 940, y: 1100 }], ['jardiniere', { x: 560, y: 1900 }], ['guirlande'], ['jardiniere', { x: 880, y: 1900 }], ['tableau']); })());
}"""
ETAT = """() => { const s = S; return { j: s.jour, date: dateDuJour().toLocaleDateString('fr-FR'), r: RESTAURANT, ch: s.chapitre || 1, rep: repChapitre(), servis: servisCumul?.() ?? s.servisTotal,
  a: s.argent, sg: s.serieGains || 0, ss: s.serieSalaires || 0, f: etapeFornace(), eq: equipe.length, partie: partieDeLaSuite(), saisonP: S.saison?.partie,
  suite: JSON.stringify(s.suite || {}), fil: JSON.stringify(s.fil || {}), nino: JSON.stringify(histoireNino() || {}), fin: s.suite?.fin || '', faillites: s.faillites || 0,
  envie: document.querySelector('#objectif')?.textContent || '', h: heureService } }"""
FORNACE = """() => { const e = etapeFornace(), garde = salairesDuSoir() + 20;
  if (e === 'visite' && S.argent - garde >= FORNACE_PRIX.pasDePorte) { S.argent -= FORNACE_PRIX.pasDePorte; noteDepenseFornace(FORNACE_PRIX.pasDePorte); Object.assign(S.fornace, { etape: 'travaux', signe: S.jour, chantiers: {} }); partageFornace(); return 'bail'; }
  if (e === 'travaux') { const ch = S.fornace.chantiers; let r = '';
    for (const id of ['four', 'enseigne']) if (!ch[id] && S.argent - garde >= CHANTIERS_FORNACE[id].prix) { S.argent -= CHANTIERS_FORNACE[id].prix; ch[id] = { debut: S.jour, fin: S.jour + CHANTIERS_FORNACE[id].jours }; r += id + ' '; }
    partageFornace(); return r; }
  return ''; }"""

def demarre(pg, url):
    pg.goto(url); pg.wait_for_timeout(2500)
    pg.evaluate(INJECTE, [PREF, EVITE])

with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_page(viewport={'width': 390, 'height': 844})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    base = f'http://127.0.0.1:{PORT}/?direct&pilote&vitesse=8'
    demarre(pg, base + '&neuf')
    t0 = time.time(); dernier = None; vues = 0; ici = 'pizzeria'; d = None; meme_jour_depuis = time.time()
    while True:
        pg.wait_for_timeout(1500)
        try:
            e = pg.evaluate(ETAT); f = '' if ici == 'trattoria' else pg.evaluate(FORNACE)
            cv = pg.evaluate('() => CARTES_VUES')
        except Exception as x:
            note('évaluation', str(x)[:200]); pg.wait_for_timeout(2000)
            try: pg.evaluate(INJECTE, [PREF, EVITE])
            except Exception: pass
            continue
        for c in cv[vues:]:
            note(f"   [carte j{c['j']}] {c['titre']} | {' / '.join(c['choix'])} → {c['pris']}")
            note(f"        {c['texte']}")
        vues = len(cv)
        if f: note(f"   jour {e['j']} : Fornace {f}")
        if e['j'] != dernier:
            meme_jour_depuis = time.time()
            if d:
                note(f"jour {d['j']:3} {d['date']} {d['r'][:5]} ch {d['ch']} ★ {d['rep']:.2f} servis {d['servis']} caisse {d['a']:.1f} série {d['sg']}/{d['ss']} "
                     f"Fornace {d['f']} équipe {d['eq']} partie {d['partie']}/{d['saisonP']} envie « {d['envie']} » ({time.time()-t0:.0f}s)")
                note(f"        suite {d['suite']} fil {d['fil']} nino {d['nino']}")
            dernier = e['j']
        d = e
        if time.time() - meme_jour_depuis > 400:
            note('BLOQUÉ sur le même jour depuis 400 s', json.dumps(e, ensure_ascii=False)[:600])
            pg.screenshot(path=f'/tmp/parcours-{CONDUITE}-bloque.png'); meme_jour_depuis = time.time()
        # La Fornace ouverte : on va y jouer (le pilote ne sait pas marcher d'une maison à l'autre)
        if ici == 'pizzeria' and e['f'] == 'ouverte' and not pg.evaluate('() => !!soir || carteEl.classList.contains("ouverte")'):
            ici = 'trattoria'; note(f"   jour {e['j']} : le pilote passe à La Fornace")
            pg.evaluate("() => sauve()"); demarre(pg, base + '&restaurant=trattoria'); vues = 0; continue
        if ici == 'pizzeria' and e['f'] == 'prete':
            pg.evaluate("() => { if (!carteEl.classList.contains('ouverte')) inaugureFornace(); }")
        if e['fin'] and e['fin'] != 'patron-attente':
            note('FIN', e['fin']); pg.wait_for_timeout(4000)
            for c in pg.evaluate('() => CARTES_VUES')[vues:]: note(f"   [carte j{c['j']}] {c['titre']} → {c['pris']}\n        {c['texte']}")
            pg.screenshot(path=f'/tmp/parcours-{CONDUITE}-fin.png'); break
        if e['j'] > JOURS: note('LIMITE DE JOURS'); break
    note('ERREURS', errs[:10])
    b.close()
