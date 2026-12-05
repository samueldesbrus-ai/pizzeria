"""Protocole : le joueur automatique joue en accéléré sur un téléphone (390 × 844).
Vérifie : aucune erreur de page, l'argent rentre, les cases se débloquent, personne ne reste bloqué.
Usage : python3 -m http.server 8765 (à la racine), puis python3 outils/test_pilote.py [secondes] [vitesse]"""
import sys, json, time
from playwright.sync_api import sync_playwright
DUREE = float(sys.argv[1]) if len(sys.argv) > 1 else 60; V = sys.argv[2] if len(sys.argv) > 2 else '4'
OUT = sys.argv[3] if len(sys.argv) > 3 else '/tmp/pz'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(f'http://localhost:8765/?neuf&pilote&vitesse={V}'); pg.wait_for_timeout(1500)
    t0 = time.time(); n = 0; pos = []; bloque = 0
    while time.time() - t0 < DUREE:
        pg.wait_for_timeout(2000)
        e = pg.evaluate("({a:JEU.S.argent, f:JEU.dbg.pilIdx+' '+Object.keys(JEU.S.achats).length+' '+JEU.S.meubles.length, x:JEU.heros.x, y:JEU.heros.y, c:JEU.clients.length, fps:JEU.fps, g: JEU.equipe.map(a=>a.nom+':'+(a.tient||'-')).join(' '), four: JEU.FOUR.dedans.length+'/'+JEU.FOUR.passe, plan: JEU.PLAN.stock, file: JEU.FILE.length, t: JEU.heros.tient})")
        pos.append((e['x'], e['y']))
        if len(pos) > 3 and max(abs(pos[-1][0]-q[0]) + abs(pos[-1][1]-q[1]) for q in pos[-4:]) < 2: bloque += 1
        print(f"{time.time()-t0:5.0f}s argent {e['a']:6.1f} cases {e['f']} clients {e['c']} file {e['file']} four {e['four']} plan {e['plan']} héros ({e['x']:.0f},{e['y']:.0f}) {e['t']} équipe [{e['g']}] fps {e['fps']:.0f}")
        if n % 5 == 0: pg.screenshot(path=f'{OUT}/t{n:02d}.png')
        n += 1
    pg.screenshot(path=f'{OUT}/fin.png')
    print('ERREURS', errs[:5]); print('héros immobile (contrôles)', bloque)
    b.close()
