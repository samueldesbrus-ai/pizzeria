"""Mesure de l'équilibrage : le pilote joue une saison en accéléré et note chaque soir
le chapitre, l'étoile (et l'avis des clients), les servis, la caisse, l'étape de La Fornace.
La Fornace est prise en raccourci (bail, four et enseigne payés depuis le boui-boui dès que la caisse le permet).
Usage : python3 -m http.server 8765 (à la racine), puis python3 outils/mesure_saison.py [jours] [vitesse] [deco]"""
import sys, json, time
from playwright.sync_api import sync_playwright
JOURS = int(sys.argv[1]) if len(sys.argv) > 1 else 30
V = sys.argv[2] if len(sys.argv) > 2 else '16'
DECO = (sys.argv[3] if len(sys.argv) > 3 else '1') == '1'
VERBEUX = len(sys.argv) > 4
ETAT = """() => { const S = JEU.S; return { j: S.jour, ch: S.chapitre || 1, rep: reputation(), note: S.noteAccueil || 0, servis: S.servisTotal || 0,
  a: S.argent, sg: S.serieGains || 0, ss: S.serieSalaires || 0, f: etapeFornace(), eq: equipe.length, tables: nb('table'), deco: S.meubles.filter(m => itemMeuble(m)?.rep).length,
  fin: !!S.fil?.finVue, pil: pilIdx, h: heureService, dbg: JSON.stringify({p: enPause, pose: !!pose, c: carnetOuvert, o: document.querySelector('.ouverte')?.innerText?.slice(0,150)}) } }"""
FORNACE = """() => { const S = JEU.S, e = etapeFornace(), garde = salairesDuSoir() + 20;
  if (e === 'visite' && S.argent - garde >= FORNACE_PRIX.pasDePorte) { S.argent -= FORNACE_PRIX.pasDePorte; noteDepenseFornace(FORNACE_PRIX.pasDePorte); Object.assign(S.fornace, { etape: 'travaux', signe: S.jour, chantiers: {} }); partageFornace(); return 'bail'; }
  if (e === 'travaux') { const ch = S.fornace.chantiers; let r = '';
    for (const id of ['four', 'enseigne']) if (!ch[id] && S.argent - garde >= CHANTIERS_FORNACE[id].prix) { S.argent -= CHANTIERS_FORNACE[id].prix; ch[id] = { debut: S.jour, fin: S.jour + CHANTIERS_FORNACE[id].jours }; r += id + ' '; }
    partageFornace(); return r; }
  if (e === 'prete') { inaugureFornace(); try { localStorage.setItem(cleRestaurant('trattoria'), JSON.stringify(Object.assign(sauveLue(cleRestaurant('trattoria')), { vus: { encaisse: 1 } }))); } catch (x) {} return 'inauguration'; }
  return ''; }"""
with sync_playwright() as p:
    b = p.chromium.launch(args=['--use-gl=swiftshader', '--autoplay-policy=no-user-gesture-required'])
    pg = b.new_page(viewport={'width': 390, 'height': 844})
    errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    pg.goto(f'http://localhost:8765/?neuf&pilote&vitesse={V}'); pg.wait_for_timeout(1500)
    if DECO:   # en attendant le plan du fil « bilan » : de la déco dans le plan du pilote
        pg.evaluate("""() => { const i = PLAN_PIL.findIndex(x => x[0] === 'cloison');
          PLAN_PIL.splice(i + 1, 0, ['plante', { x: 160, y: 1490 }], ['drapeau', { x: 300, y: 1050 }], ['plante', { x: 940, y: 1100 }], ['jardiniere', { x: 560, y: 1900 }], ['guirlande'], ['jardiniere', { x: 880, y: 1900 }], ['tableau']); }""")
    t0 = time.time(); dernier = None; lignes = []; rep_min = 9; rep_max = 0
    while True:
        pg.wait_for_timeout(1000)
        try:
            e = pg.evaluate(ETAT); f = pg.evaluate(FORNACE)
            if pg.evaluate('() => !!pose'): pg.evaluate('() => fermePose()'); print('   pose annulée', e['pil'])
        except Exception as x:
            print('évaluation', x); continue
        rep_min = min(rep_min, e['rep']); rep_max = max(rep_max, e['rep'])
        if f: print(f"   jour {e['j']} : Fornace {f}")
        if e['j'] != dernier:
            if dernier is not None:
                print(f"jour {d['j']:3} ch {d['ch']} ★ {d['rep']:.2f} (jour {rep_min:.2f}-{rep_max:.2f}, avis {d['note']:+.2f}) servis {d['servis']:4} caisse {d['a']:7.1f} série {d['sg']}/{d['ss']} Fornace {d['f']:8} équipe {d['eq']} tables {d['tables']} déco {d['deco']} plan {d['pil']} {'FIN' if d['fin'] else ''}  ({time.time()-t0:.0f}s)", flush=True)
                rep_min, rep_max = 9, 0
            dernier = e['j']
        d = e
        if VERBEUX: print(e['j'], round(e['h']), f, e['pil'], e['dbg'], flush=True)
        if e['j'] > JOURS or e['fin']: break
    print('ERREURS', errs[:5])
    b.close()
