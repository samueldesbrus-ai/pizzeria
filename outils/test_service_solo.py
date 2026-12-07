"""Parcours tactile de la Trattoria sur une ancienne sauvegarde, sans équipe."""
import os
import re
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = Path(__file__).resolve().parents[1]
ORIGIN = "https://trattoria-qa.test/"
PROBE = """
window.qa = {
  get pret() { return !!IMG['comptoir-lilas'] && TABLES.length === 3; },
  get position() { return {x: heros.x, y: heros.y}; },
  get stock() { return PLAN.stock.length; },
  get pizza() { return heros.tient?.k; },
  get four() { return FOUR.dedans.length; },
  get caisse() { return FILE.length; },
  get argent() { return S.argent; },
  get salleValide() {
    return TABLES.map(t => t.places.length).join() === '4,2,2'
      && !libre(1110, 892) && libre(1100, 802) && libre(1280, 886)
      && postesAccessibles(POSTES.caisse[0]);
  },
  solo() {
    prochaineArrivee = 999;
    const table = TABLES.find(t => t.modele === 'trattoria');
    const place = table.places[1];
    const c = {nom:'dame', etat:'attend', commande:'margherita', attente:0,
      place, x:place.x, y:place.y, t:0};
    place.client = c;
    clients = [c];
    Object.assign(heros, {x:1110, y:984});
  },
  chargePasse(y) {
    this.solo();
    Object.assign(heros, {x:1110, y, tient:null});
    FOUR.passe = [{ r:'margherita', t:0 }];
  },
  get servi() { return clients.some(c => c.etat === 'mange'); },
};
"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.environ.get("PIZZERIA_CHROMIUM"),
        args=["--no-sandbox"],
    )
    page = browser.new_page(viewport={"width": 390, "height": 730}, has_touch=True, is_mobile=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    def route(request):
        path = BASE / (request.request.url.split("?")[0].removeprefix(ORIGIN) or "index.html")
        if path.name == "jeu.js":
            request.fulfill(content_type="application/javascript", body=path.read_text() + PROBE)
        elif path.is_file():
            request.fulfill(path=path)
        else:
            request.fulfill(status=404, body="")

    page.route(ORIGIN + "**", route)
    page.goto(ORIGIN + "manifest.json")
    page.evaluate("""localStorage.setItem('pizzeria.essai-olive.trattoria', JSON.stringify({
      argent:40, versionLilasLarge:2, achats:{cloison:1,renovation:1},
      vus:{c_intro:1,c_four:1,encaisse:1,bouge:1}, cuisinePlan:{plan:{x:1031,y:732}},
      meubles:[{type:'table',modele:'tablee',x:711,y:1291,cout:130},
        {type:'table',modele:'lilas2',x:263,y:842},{type:'table',modele:'lilas2',x:403,y:1049}]
    }));""")
    page.goto(ORIGIN + "?direct&essai-quartier&olive&restaurant=trattoria&vitesse=1.5")
    page.wait_for_function("window.qa?.pret")
    assert page.evaluate("qa.salleValide")
    page.evaluate("qa.solo()")
    cdp = page.context.new_cdp_session(page)

    def touch(kind, x=210, y=490):
        points = [] if kind == "touchEnd" else [{"x": x, "y": y, "id": 0}]
        cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": points})

    def marche(axis, cible):
        courant = page.evaluate("qa.position")[axis]
        signe = 1 if cible > courant else -1
        touch("touchStart")
        touch("touchMove", 210 + (52 * signe if axis == "x" else 0),
              490 + (52 * signe if axis == "y" else 0))
        try:
            page.wait_for_function(
                "([axis, cible, signe]) => (qa.position[axis] - cible) * signe >= 0",
                arg=[axis, cible, signe], timeout=5000,
            )
        except Exception:
            print(axis, cible, page.evaluate("qa.position"), errors, flush=True)
            raise
        finally:
            touch("touchEnd")

    # En salle, on bute sur le meuble. Derrière, on peut s'en éloigner
    # droit vers le haut et ressortir par l'espace à l'autre extrémité.
    touch("touchStart")
    touch("touchMove", 210, 438)
    page.wait_for_timeout(450)
    touch("touchEnd")
    assert 922 < page.evaluate("qa.position.y") < 930
    marche("x", 1281)
    marche("y", 809)
    marche("x", 1109)
    marche("y", 697)
    page.wait_for_function("qa.stock === 3", timeout=25000)
    assert not page.evaluate("qa.pizza")
    print("Accès avant et arrière, trois pâtons successifs", flush=True)

    marche("y", 751)
    marche("x", 851)
    assert page.evaluate("qa.pizza === 'pate'")
    marche("x", 1172)
    marche("y", 643)
    page.wait_for_function("qa.four > 0")
    page.wait_for_function("qa.pizza === 'pizza'")
    marche("y", 705)
    marche("x", 1281)
    marche("y", 1056)
    marche("x", 711)
    marche("y", 1087)
    page.wait_for_function("qa.servi")
    page.wait_for_function("qa.caisse === 1")
    marche("x", 236)
    marche("y", 1119)
    page.wait_for_function("qa.argent > 40")
    assert not errors, errors
    assert page.get_by_role("button", name=re.compile(r"Prendre|Servir|Déposer")).count() == 0
    print("Pâton, four, service et encaissement au joystick seul", flush=True)
    for depart, arrivee in ((989, 951), (785, 832)):
        page.evaluate("y => qa.chargePasse(y)", depart)
        marche("y", arrivee)
        page.wait_for_function("qa.pizza === 'pizza'")
    print("Prise au passe-plat depuis la salle et la cuisine", flush=True)
