"""Teste chaque événement : python3 outils/test_evt.py chat [secondes] [vitesse]"""
import sys, time
from playwright.sync_api import sync_playwright
EVT = sys.argv[1]; DUREE = float(sys.argv[2]) if len(sys.argv) > 2 else 40; V = sys.argv[3] if len(sys.argv) > 3 else '3'
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_page(viewport={'width': 390, 'height': 844}, device_scale_factor=2)
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    pg.goto(f'http://localhost:8765/?neuf&direct&{'' if len(sys.argv) > 5 else 'pilote&'}atelier&vitesse={V}&evt={EVT}'); pg.wait_for_timeout(1500)
    if len(sys.argv) > 5: pg.click('#carte button')
    t0 = time.time(); n = 0
    while time.time() - t0 < DUREE:
        pg.wait_for_timeout(int(sys.argv[4]) if len(sys.argv) > 4 else 2500)
        e = pg.evaluate("({e: JEU.evt, a: JEU.S.argent, m: JEU.MOD, c: JEU.clients.map(c=>c.etat+(c.touriste?'T':'')+(c.critique?'C':'')+(c.sansSou?'S':'')).join(','), q: JEU.equipe.map(a=>a.nom).join(' '), r: Object.keys(JEU.S.recettes).join(' ')})")
        print(f"{time.time()-t0:4.0f}s", e)
        pg.screenshot(path=f'/tmp/pz/{EVT}{n:02d}.png'); n += 1
    print('ERREURS', errs[:5]); b.close()
