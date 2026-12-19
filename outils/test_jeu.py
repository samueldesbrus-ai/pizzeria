"""Tests de bout en bout de Mamma Mia Calzone, au format téléphone (Chromium headless).

Usage : python3 outils/test_jeu.py [nom_du_test ...]
Sans argument, tous les tests s'enchaînent. Chaque test a son propre navigateur (sauvegardes vierges).
Le jeu est servi depuis le dépôt par un petit serveur local lancé ici même.
Les scripts du jeu (js/) partagent la portée globale : les tests lisent directement heros, S, clients, etc.
"""
import functools, http.server, os, socketserver, sys, threading, time
from pathlib import Path
from playwright.sync_api import sync_playwright

RACINE = Path(__file__).resolve().parents[1]
PORT = 8791
CAPTURES = Path('/tmp/pizzeria-tests'); CAPTURES.mkdir(exist_ok=True)


def serveur():
    class Silencieux(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a): pass
    gestion = functools.partial(Silencieux, directory=str(RACINE))
    socketserver.TCPServer.allow_reuse_address = True
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', PORT), gestion)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv


class Partie:
    """Une page de jeu dans un contexte neuf, avec ses erreurs JavaScript."""
    def __init__(self, nav, params, largeur=390, hauteur=844):
        self.ctx = nav.new_context(viewport={'width': largeur, 'height': hauteur}, device_scale_factor=1)
        self.p = self.ctx.new_page(); self.erreurs = []
        self.p.on('pageerror', lambda e: self.erreurs.append(str(e)))
        self.p.goto(f'http://127.0.0.1:{PORT}/{params}')
        self.p.wait_for_function("typeof IMG !== 'undefined' && !!IMG['fond-n1']", timeout=20000)
        self.p.wait_for_timeout(400)

    def js(self, code, *arg): return self.p.evaluate(code, *arg)
    def attend(self, cond, secondes=20): self.p.wait_for_function(cond, timeout=secondes * 1000)
    def ferme_cartes(self):
        for _ in range(4):
            b = self.p.query_selector('#carte.ouverte .boutons button')
            if not b: break
            b.click(); self.p.wait_for_timeout(250)
    def capture(self, nom): self.p.screenshot(path=str(CAPTURES / f'{nom}.png'))
    def lit_bilan(self):
        """Le bilan en 4 temps (19 déc.) : lit les quatre cartes, clique Suite, rend titres et texte concaténé."""
        titres, textes = [], []
        for i in range(4):
            self.attend(f"document.querySelector('#carte.ouverte .sur')?.textContent.includes('· {i + 1}/4')", 10)
            titres.append(self.js("document.querySelector('#carte h2').textContent"))
            textes.append(self.js("document.querySelector('#carte p').textContent"))
            if i < 3:
                self.p.click('#carte .boutons button'); self.p.wait_for_timeout(200)
        return titres, '\n'.join(textes)
    def fin(self):
        assert not self.erreurs, self.erreurs
        self.ctx.close()


def t_accueil(nav):
    j = Partie(nav, '?neuf')
    assert j.p.locator('#accueil .partie').count() == 3
    j.capture('accueil')
    j.p.locator('#accueil .partie').first.locator('button.jouer').click(force=True)
    j.attend("document.querySelector('#carte.ouverte')"); j.ferme_cartes()
    j.p.keyboard.down('ArrowDown'); j.p.wait_for_timeout(400); j.p.keyboard.up('ArrowDown')
    assert j.js('S.vus.bouge'), 'Marco ne bouge pas'
    j.fin()


def t_premier_service(nav):
    j = Partie(nav, '?direct&neuf&pilote&vitesse=8')
    j.attend('S.vus.encaisse', 40)
    j.capture('premier-service'); j.fin()


def t_progression(nav):
    """Trois minutes de jeu au pilote : on achète, on embauche, rien ne casse."""
    j = Partie(nav, '?direct&neuf&pilote&vitesse=6')
    j.p.wait_for_timeout(30000)
    r = j.js('({meubles: S.meubles.length, achats: Object.keys(S.achats).length, equipe: equipe.length})')
    assert r['meubles'] >= 2 and r['achats'] >= 2, r
    j.capture('progression'); j.fin()


def t_evenements(nav):
    for evt in ['critique', 'touristes', 'chat', 'accordeon', 'pluie', 'sanssou', 'lettre']:
        j = Partie(nav, f'?direct&neuf&pilote&vitesse=4&evt={evt}')
        try: j.attend(f"journalEvts.includes('{evt}')", 45)   # le jeu note chaque lancement, même un événement instantané
        except Exception: raise AssertionError(f"{evt} ne s'est pas lancé : " + str(j.js("({evt: EVT && EVT.id, force: forceEvt, prochain: prochainEvt, encaisse: S.vus.encaisse, clients: clients.map(c => c.etat).join(',')})")))
        j.p.wait_for_timeout(2500); j.capture(f'evt-{evt}'); j.fin()


def t_trattoria(nav):
    j = Partie(nav, '?direct&essai-quartier&olive&restaurant=trattoria&vitesse=3')
    j.ferme_cartes()
    assert j.js('!planSalle'), 'la caméra doit suivre Marco par défaut'
    j.js("window.__t = {four: false, service: false}; (function f(){ __t.four ||= FOUR.dedans.length > 0; __t.service ||= clients.some(c => c.etat === 'mange'); requestAnimationFrame(f); })()")
    j.attend('__t.four && __t.service', 30)
    j.capture('trattoria')
    # le commis pétrit au plan de la cuisine, il ne passe pas par le rideau de la réserve
    j.js("engage('toni', 'toni'); window.__r = 1e9; (function f(){ const t = equipe.find(a => a.nom === 'toni'); if (t) __r = Math.min(__r, dist(t, RIDEAU_PATE)); requestAnimationFrame(f); })()")
    j.attend("equipe.some(a => a.nom === 'toni' && a.poste === 'plan' && a.travail === 'petrit')", 30)
    assert j.js("__r") > 300, ('Toni passe par le rideau', j.js("__r"))
    j.capture('trattoria-toni'); j.fin()


def t_rue(nav):
    j = Partie(nav, '?direct&essai-quartier&olive&promenade', 1366, 800)
    j.ferme_cartes()
    j.attend('quartierPret()', 20)
    # la trattoria est rue des Acacias : on tourne le coin, puis on entre par sa porte
    j.js("() => { heros.x = COIN_LILAS - 60; heros.y = SEUIL_RUE + 120; auCoin('trattoria'); }")
    j.attend("RESTAURANT === 'trattoria' && !virage && rueFaceActive()", 15)
    j.js("() => { heros.x = PORTE.x; heros.y = SEUIL_RUE + 40; }")
    j.p.keyboard.down('ArrowUp')
    j.attend("RESTAURANT === 'trattoria' && heros.y < 1510", 15)
    j.p.keyboard.up('ArrowUp'); j.capture('rue'); j.fin()


def t_epicerie(nav):
    j = Partie(nav, '?direct&essai-quartier&olive&epicerie&restaurant=trattoria&vitesse=3')
    j.ferme_cartes()
    j.p.locator('#btn-carnet').click()
    j.p.get_by_role('button', name='Affaires').first.click()
    j.p.get_by_role('button', name='Épicerie', exact=True).first.click()
    j.p.get_by_role('button', name='Préparer le panier').first.click()
    j.p.get_by_role('button', name='Reprendre le jeu').first.click()
    j.p.reload(); j.attend('S.epicerie?.panier', 15)
    j.capture('epicerie'); j.fin()


def t_histoire(nav):
    for choix, issue in (('Rompre', 'rupture'), ('Garder', 'pacte')):
        j = Partie(nav, '?direct&essai-quartier&olive&jeudi&restaurant=trattoria')
        j.ferme_cartes()
        j.js("const t = tableDuJeudi(); Object.assign(heros, {x: t.x + 94, y: t.y + 80})"); j.p.wait_for_timeout(400)
        assert j.p.inner_text('#quartier-action') == 'Parler à Nino'
        j.p.click('#quartier-action'); j.p.wait_for_timeout(300)
        j.p.click(f"#carte button:has-text('{choix}')")
        assert j.js('S.histoireMarco.quai.issue') == issue
        j.capture(f'histoire-{issue}'); j.fin()


def t_journee(nav):
    """La journée : fermeture à 14 h 30, ouverture anticipée, 22 h, bilan, jour suivant au matin."""
    j = Partie(nav, '?direct&neuf&vitesse=4')
    j.ferme_cartes()
    j.js("S.vus.encaisse = 1; heureService = 865")
    j.attend("momentDuJour()?.id === 'apresmidi' && !document.getElementById('ouvrir').hidden", 10)
    assert not j.js('restaurantOuvert()'), 'fermé l’après-midi'
    j.p.click('#ouvrir')
    j.attend("momentDuJour()?.id === 'soir'", 5)
    j.js("heureService = 1319.5"); j.attend("!momentDuJour()", 10)
    j.js("clients.length = 0"); j.attend("document.getElementById('carte').classList.contains('ouverte')", 10)
    assert 'baisse le rideau' in j.js("document.querySelector('#carte .sur').textContent"), 'carte du bilan'
    j.capture('bilan'); titres, texte = j.lit_bilan()
    assert titres == ['La journée', 'La paye et les dettes', 'Les comptes', 'Le mot du soir'] and 'Demain : ' in texte, (titres, texte)
    j.p.click('#carte .boutons button')
    j.attend("soir?.etape === 'nuit'", 15); j.p.wait_for_timeout(1500); j.capture('nuit')
    # la première nuit : l'enveloppe sans timbre (js/fil.js)
    assert 'enveloppe' in j.js("document.querySelector('#carte.ouverte h2')?.textContent || ''"), 'enveloppe du premier soir'
    j.ferme_cartes()
    j.p.click('#ouvrir')
    j.attend("S.jour === 2 && momentDuJour()?.id === 'matin'", 5)
    # le deuxième matin, Madame Rose frappe : la rue des Lilas s'ouvre par l'histoire
    j.attend("S.quartierDebloque && document.querySelector('#carte.ouverte')", 5)
    j.capture('quartier-histoire'); j.ferme_cartes()
    j.attend("quartierPret()", 15)
    j.fin()


def t_economie(nav):
    """Francs de 1964, réserve, ruptures, achats en gros, urgence, crédit, salaires du soir."""
    j = Partie(nav, '?direct&essai-quartier&olive&restaurant=trattoria&vitesse=3')
    j.ferme_cartes()
    assert j.js("RECETTES.margherita.prix === 3 && S.argent === 80"), 'prix de 1964'
    j.attend("journee().conso.farine > 0", 30)
    # rupture : plus de mozzarella, la Margherita est rayée, les clients prennent autre chose
    j.js("reserve().mozzarella = { maison: 0, italie: 0 }")
    assert j.js("!faisable('margherita') && faisable('marinara')"), 'rupture'
    j.js("prochaineArrivee = 0"); j.p.wait_for_timeout(1500)
    assert j.js("clients.filter(c => c.t < 3).every(c => c.commande !== 'margherita')"), 'aucune Margherita commandée en rupture'
    # course d'urgence en plein service : quelqu'un quitte son poste puis revient
    n = j.js("equipe.length")
    assert j.js("courseUrgence('mozzarella', 'maison')"), 'urgence'
    assert j.js(f"equipe.length === {n} - 1 && !!S.urgence"), 'un employé part en course'
    j.js("S.urgence.reste = .1"); j.attend(f"!S.urgence && equipe.length === {n} && stockDe('mozzarella') === 10", 5)
    # le matin, achat en gros avec remise, puis à crédit quand l'argent manque
    j.js("heureService = 500")
    a = j.js("S.argent"); assert j.js("acheteIngredient('farine', LOTS[1], 'maison')"), 'achat en gros'
    assert abs(j.js("S.argent") - (a - 6.75)) < 1e-6, 'remise de 10 %'
    j.js("S.argent = 0"); assert not j.js("acheteIngredient('olives', LOTS[0], 'italie')"), 'pas de crédit sans le demander'
    assert j.js("accepteCredit() && acheteIngredient('olives', LOTS[0], 'italie') && S.credit.fois === 1 && Math.abs(S.credit.du - 4.4) < 1e-6"), 'crédit'
    # le soir : salaires impayés faute d'argent, puis bilan et lendemain
    j.js("heureService = 1319.5"); j.attend("!momentDuJour()", 10)
    j.js("clients.length = 0"); j.attend("document.getElementById('carte').classList.contains('ouverte')", 10)
    # la caisse est vide : Marco choisit qui il paie (personne ne peut l'être), puis le cahier
    assert j.js("!!document.querySelector('#carte .choix-paye')"), 'carte du choix'
    j.p.click('#carte .boutons button')
    titres, texte = j.lit_bilan()
    assert 'Salaires' in texte and 'grise mine' in texte, texte
    j.capture('bilan-economie'); j.p.click('#carte .boutons button')
    j.attend("soir?.etape === 'nuit' && !equipe.length", 15)
    j.p.click('#ouvrir')
    j.attend("S.jour === 2 && S.impayes === 1 && moralEquipe() < 1 && equipe.length > 0", 5)
    j.fin()


def t_parties(nav):
    """Effacer la seule partie existante la supprime vraiment (pas de sauvegarde automatique qui la recrée)."""
    j = Partie(nav, '?neuf')
    j.p.locator('#accueil .partie').first.locator('button.jouer').click(force=True)
    j.attend("document.querySelector('#carte.ouverte')"); j.ferme_cartes(); j.p.wait_for_timeout(3500)
    j.p.goto(f'http://127.0.0.1:{PORT}/'); j.attend("document.querySelector('#accueil .partie')")
    assert 'Emplacement libre' not in j.p.inner_text('#accueil .partie')
    x = j.p.locator('#accueil .partie').first.locator('button.effacer')
    x.click(force=True); x.click(force=True); j.p.wait_for_timeout(3500)
    assert 'Emplacement libre' in j.p.inner_text('#accueil .partie')
    j.fin()


def t_paroles(nav):
    """Bulles en passant, fils de Giulia qui avancent d'un pas par jour, mot du soir, clients selon le contexte."""
    j = Partie(nav, '?direct&essai-quartier')
    j.ferme_cartes()
    assert j.js("() => meteoAnnonce().includes('1964')")
    # Marco passe près de Giulia : une bulle apparaît
    j.js("() => { const g = equipe.find(a => a.nom === 'giulia'); heros.x = g.x + 40; heros.y = g.y; prochaineBulle = 0; }")
    j.attend("bullesEquipe.length > 0", 5)
    j.capture('bulle-equipe')
    # sur dix jours, Giulia avance ses fils d'un pas par jour au plus
    pas = j.js("""() => { const vus = [];
      for (let jour = 2; jour <= 12; jour++) { S.jour = jour; for (let i = 0; i < 6; i++) { const l = ligneGiulia('calme'); vus.push(l[0]); } }
      return [S.giulia.pas, S.giulia.jours.length, new Set(vus).size]; }""")
    assert 3 <= pas[0] <= 11, pas
    # les autres finissent par le remarquer (rarement)
    autres = j.js("""() => { S.giulia.pas = 6; S.jour = 12; heureService = 15 * 60; let n = 0; const r = equipe.find(a => a.nom !== 'giulia');
      for (let i = 0; i < 400; i++) { const l = ligneEquipe(r); if (l && Object.values(LES_AUTRES_VOIENT).flat().includes(l[0])) n++; } return n; }""")
    assert 0 < autres < 120, autres
    assert j.js("() => !!motDuSoir(10)")
    assert j.js("() => { compteVisite('ouvrier'); compteVisite('ouvrier'); compteVisite('ouvrier'); return motClient({ nom: 'ouvrier', etat: 'mange' }) === HABITUES; }")
    j.fin()


def t_fond(nav):
    """Économie de fond : affluence, prix réglables, mode, marché, loyer du samedi, faillite en deux temps, chapitres."""
    j = Partie(nav, '?direct&essai-quartier')
    j.ferme_cartes()
    r = j.js("""() => { S.jour = 6; const sam = affluence(); S.jour = 1; const lun = affluence(); return [sam > lun, dateDuJour(6).getDay()]; }""")
    assert r == [True, 6], r
    # prix : ±20 % par 50 c, l'ardoise du joueur borne
    r = j.js("""() => { for (let i = 0; i < 9; i++) changePrix('margherita', 1); const haut = prixDe('margherita');
      for (let i = 0; i < 20; i++) changePrix('margherita', -1); return [haut, prixDe('margherita'), effetPrix() > 1]; }""")
    assert r == [3.5, 2.5, True], r
    j.js("() => { delete S.prix; }")
    # mode et marché : une pizza à la mode un mercredi, un ingrédient qui change de prix
    r = j.js("""() => { S.recettes = { margherita: 1, marinara: 1, napoletana: 1 }; S.jour = 10; const m = modeDuJour(10);
      return [!!m && m.etat, !!marcheDuJour(6), nouvellesGiuseppe().length >= 1]; }""")
    assert r[0] in ('vogue', 'lasse') and r[1] and r[2], r
    # loyer : samedi payé ; samedi suivant sans argent → délai ; encore → faillite (rechute) ; deuxième → fin
    r = j.js("""() => { const out = []; S.loyerSamedis = 0; S.loyerRetard = 0; S.jour = 6;
      const loyer = dispo => { const l = loyerDu(S, 'pizzeria'), r = regleLoyer(S, 'pizzeria', l, dispo >= l.du, ''); return { paye: dispo >= l.du ? l.du : 0, faillite: !!r.faillite }; };
      let l = loyer(100); out.push(l.paye, l.faillite);
      S.jour = 13; l = loyer(0); out.push(l.paye, l.faillite, S.loyerRetard);
      S.jour = 20; l = loyer(0); out.push(l.faillite); return out; }""")
    assert r == [12, False, 0, False, 12, True], r
    j.js("() => { faillite(); }")
    j.attend("document.querySelector('#carte.ouverte') && S.faillites === 1 && equipe.length === 0", 5)
    j.capture('rechute'); j.ferme_cartes()
    # chapitres : trois soirs gagnants → une pensée
    r = j.js("""() => { S.chapitre = 1; S.serieGains = 0; const a = chapitreDuSoir(5, true), b = chapitreDuSoir(5, true), c = chapitreDuSoir(5, true); return [!!a, !!b, !!c, S.chapitre]; }""")
    assert r == [False, False, True, 2], r
    j.fin()


def t_coin(nav):
    """Le coin de rue : au bout de la rue des Lilas, Marco monte dans la rue de côté et ressort de celle du Café des Acacias (rue A), et retour en montant au coin ; le bout droit (rue B) reste fermé."""
    j = Partie(nav, '?direct&essai-quartier')
    j.ferme_cartes()
    j.attend("quartierPret() && rueAPrete()", 30)
    j.js("() => { heros.x = FIN_LILAS - 120; heros.y = SEUIL_RUE + 120; }")
    j.attend("RUE_A.every((_, i) => IMG['rue-a' + (i + 1)] instanceof ImageBitmap) && IMG['angle-lilas'] instanceof ImageBitmap", 15)   # tranches + angle décodés d'avance : pas d'arrêt sur image au coin
    j.p.wait_for_timeout(400)
    j.capture('coin-lilas')
    avant = j.js("S.argent")
    j.js("() => { window.__dt = []; let t0 = performance.now(); const f = t => { __dt.push(t - t0); t0 = t; if (__dt.length < 90) requestAnimationFrame(f); }; requestAnimationFrame(f); }")
    j.js("() => { for (let i = 0; i < 40 && RESTAURANT === 'pizzeria' && !virage; i++) bougeMarco(12, 0); }")
    assert j.js("() => !!virage && virage.vers === 'trattoria'"), 'au bout de la rue des Lilas, Marco prend la rue de côté'
    j.attend("virage && virage.phase === 'monte' && virage.vue.s < .7", 5)
    assert j.js("() => heros.dir === 4 && RESTAURANT === 'pizzeria'"), 'il s\'enfonce de dos dans la rue de côté'
    j.p.wait_for_timeout(300)
    j.capture('coin-virage')
    j.attend("RESTAURANT === 'trattoria' && rueFaceActive() && !virage", 10)
    lent = j.js("Math.max(...__dt.slice(1))")
    assert lent < 150, ('le coin de rue fige l\'écran', lent)
    assert j.js("() => Math.abs(heros.x - COINS.trattoria.pied.x) < 2 && heros.dir === 0"), 'on arrive de face par la rue de côté du Café des Acacias'
    j.p.wait_for_timeout(400)
    j.capture('coin-rue-a')
    # au bout droit, l'angle de la rue B n'est pas encore ouvert : Marco s'arrête et le dit
    j.js("() => { heros.x = RUE_X[1] - 20; heros.y = SEUIL_RUE + 90; for (let i = 0; i < 10; i++) bougeMarco(12, 0); }")
    assert j.js("() => RESTAURANT === 'trattoria' && !virage && heros.x <= FIN_RUE_A && bullesEquipe.some(b => b.qui === heros)"), 'bout droit fermé'
    j.p.wait_for_timeout(300)
    j.capture('coin-bout-droit')
    j.p.wait_for_timeout(2600)
    j.capture('coin-barriere')
    # une seule caisse : les deux caisses d'avant se rejoignent (400 F + 80 F), puis l'argent suit Marco
    assert abs(j.js("S.argent") - (avant + 80)) < .01, ('caisse unique', avant, j.js("S.argent"))
    j.js("S.argent -= 30")
    j.js("() => { heros.x = COINS.trattoria.pied.x + 40; heros.y = SEUIL_RUE + 90; bougeMarco(0, -12); }")   # monter dans la rue de côté, au coin
    assert j.js("() => !!virage && virage.vers === 'pizzeria'"), 'au coin du Café, monter prend la rue de côté'
    j.attend("RESTAURANT === 'pizzeria' && quartierPret() && !virage", 10)
    assert j.js("() => heros.x <= FIN_LILAS && heros.y > SEUIL_RUE")
    assert abs(j.js("S.argent") - (avant + 50)) < .01, 'la caisse suit Marco au retour'
    j.capture('coin-retour')
    j.fin()


def t_pluie_rue(nav):
    """La pluie dans la rue de face : tout l'écran se couvre (le ciel bleu peint aussi), pas seulement le bas."""
    j = Partie(nav, '?direct&essai-quartier')
    j.ferme_cartes(); j.attend("quartierPret() && rueAPrete()", 30)
    j.js("() => { heros.x = COIN_LILAS - 60; heros.y = SEUIL_RUE + 120; auCoin('trattoria'); }")
    j.attend("RESTAURANT === 'trattoria' && !virage", 10)
    j.js("() => { heros.x = RUE_X[0] + 200; heros.y = SEUIL_RUE + 90; }"); j.p.wait_for_timeout(500)
    sat = """() => { const d = cx.getImageData(0, 0, cv.width, Math.round(cv.height * .3)).data; let s = 0;
      for (let i = 0; i < d.length; i += 4) s += Math.max(d[i], d[i + 1], d[i + 2]) - Math.min(d[i], d[i + 1], d[i + 2]); return s / (d.length / 4); }"""
    sec = j.js(sat)
    j.js("() => { EVT = { id: 'pluie', t: 5, dur: 1000 }; }"); j.p.wait_for_timeout(500)
    mouille = j.js(sat)
    assert mouille < sec * .7, ('le haut de la rue reste ensoleillé sous la pluie', sec, mouille)
    j.capture('pluie-rue-a')
    j.js("() => { EVT = null; }")
    j.fin()


def t_gestionnaire(nav):
    """La réserve de la trattoria : on engage un gestionnaire, il fait les courses le matin sans toucher aux salaires."""
    j = Partie(nav, '?direct&essai-quartier&olive&restaurant=trattoria')
    j.ferme_cartes()
    j.p.locator('#btn-carnet').click()
    j.p.get_by_role('button', name='Affaires').first.click()
    j.p.get_by_role('button', name='Réserve', exact=True).first.click()
    j.p.get_by_role('button', name='L’engager').nth(2).click()
    j.capture('gestionnaire')
    r = j.js("""() => { S.argent = 200; S.hier = { farine: 60, sauce: 60, mozzarella: 70, legumes: 20 };
      for (const k of Object.keys(INGREDIENTS)) reserve()[k].maison = 5;
      const sal = salairesDuSoir(), avant = stockDe('mozzarella'), txt = coursesDuGestionnaire();
      return [S.gestionnaire.qui, stockDe('mozzarella') > avant, S.argent >= sal - .01, placeReserve(), txt.includes('Odette')]; }""")
    assert r == ['odette', True, True, 190, True], r
    j.fin()


def t_giuseppe(nav):
    """On entre chez Giuseppe depuis la rue des Lilas, on fait les courses au comptoir, on ressort par la porte."""
    j = Partie(nav, '?direct&essai-quartier&vitesse=2')
    j.ferme_cartes()
    j.attend("quartierPret() && !!IMG['epicerie-giuseppe']", 20)
    j.js("Object.assign(heros, {x: 2400 - DEVANTURES[RESTAURANT], y: 1900})")
    j.attend("document.getElementById('quartier-action').textContent === 'Entrer chez Giuseppe'", 5)
    j.p.click('#quartier-action')
    j.attend("dansPiece?.id === 'giuseppe'", 3)
    j.js("Object.assign(heros, {x: 600, y: Y_PIECE + 600})")
    j.attend("actionPiece() && !document.getElementById('quartier-action').hidden", 3)
    j.p.click('#quartier-action')
    j.attend("boutique === 'Giuseppe'", 3); j.capture('giuseppe')
    j.js("quitteBoutique(); fermeCarnet?.()")
    # derrière la devanture : on longe le mur du bas, caché jusqu'aux épaules (retour de Samuel, 13 déc.)
    j.js("Object.assign(heros, {x: 300, y: Y_PIECE + 1150}); for (let i = 0; i < 20; i++) bougeDansPiece(0, 12)")
    assert j.js("dansPiece && heros.y - Y_PIECE > 1200"), 'on passe derrière le mur du bas'
    j.p.wait_for_timeout(300); j.capture('giuseppe-derriere-mur')
    # sous la porte, le linteau (store, enseigne) passe devant Marco
    j.js("Object.assign(heros, {x: 527, y: Y_PIECE + 1330})"); j.p.wait_for_timeout(300); j.capture('giuseppe-linteau')
    j.js("Object.assign(heros, {x: 527, y: Y_PIECE + 1300}); for (let i = 0; i < 40 && dansPiece; i++) bougeDansPiece(0, 12)")
    assert not j.js("!!dansPiece"), 'on ressort par la porte'
    assert j.js("heros.y >= SEUIL_RUE && heros.y < 2200"), 'de retour sur le trottoir'
    j.fin()


def t_nuit(nav):
    """La nuit : rideaux de fer, réverbères de la ville, et Marco devant une vitre éclairée reste dans l'ombre."""
    j = Partie(nav, '?direct&essai-quartier&vitesse=2')
    j.ferme_cartes()
    j.attend("quartierPret() && !!IMG['rue-lilas'] && !!IMG.fanions", 20)
    assert not any(it['id'] == 'reverbere' for it in j.js("CATALOGUE.map(i => ({id: i.id}))")), 'plus de réverbère à acheter'
    assert j.js("lampadaires().length") >= 4, 'des réverbères tout le long de la rue'
    assert j.js("decorDeSaison()") == 'fanions', 'des fanions en juin'
    j.js("clients.length = 0; prochaineArrivee = 1e9; equipe.length = 0; soir = {etape: 'nuit', t: 0}; nuitK = 1; const sa = lumieresSalles()[0], [a, b] = sa.carreaux[3]; Object.assign(heros, {x: sa.x0 + (a + b) / 2, y: 1850, dir: 0})")   # devant la vitre (le cadrage de la rue est plus serré)
    j.p.wait_for_timeout(800)
    # le voile des figures n'a pas de trou aux vitres : Marco devant une vitre éclairée reste dans la nuit, pas le décor
    alpha = j.js("""(() => { const k = zoom * dpr, sa = lumieresSalles()[0], [a, b] = sa.carreaux[3];
      const X = (sa.x0 + (a + b) / 2 - cam.x) * k, Y = ((sa.haut + sa.bas) / 2 - cam.y) * k;
      return [voileNuit(true), voileNuit(false)].map(c => c.getContext('2d').getImageData(X, Y, 1, 1).data[3]); })()""")
    assert alpha[0] < 60 and alpha[1] > 140, f'vitre éclairée pour le décor seulement ({alpha})'
    # porte du boui-boui ouverte : le bas de l'embrasure s'éclaire comme le haut (plus de carré lumineux sur une ouverture sombre)
    j.js("Object.assign(heros, {x: 461, y: 1830, dir: 4}); for (let i = 0; i < 6; i++) bougeMarco(0, -6)")
    j.p.wait_for_timeout(400)
    trous = j.js("""(() => { const k = zoom * dpr, c = voileNuit(true).getContext('2d'), X = (470 - cam.x) * k;
      return [1640, 1790].map(y => c.getImageData(X, (y - cam.y) * k, 1, 1).data[3]); })()""")
    assert max(trous) < 80, f'embrasure ouverte éclairée en entier ({trous})'
    j.js("S.jour = 208"); assert j.js("decorDeSaison()") == 'guirlande', 'des guirlandes à Noël'
    j.capture('nuit-rue')
    j.fin()


def t_reserve(nav):
    """Derrière le rideau de la trattoria : la réserve, le bureau du gestionnaire, et on ressort par le rideau."""
    j = Partie(nav, '?direct&essai-quartier&restaurant=trattoria&vitesse=2')
    j.ferme_cartes()
    j.attend("RESTAURANT === 'trattoria' && !!IMG['reserve-trattoria']", 20)
    j.js("Object.assign(heros, {x: RIDEAU_PATE.x, y: RIDEAU_PATE.y + 120}); for (let i = 0; i < 40 && !dansPiece; i++) bougeMarco(0, -8)")
    assert j.js("dansPiece?.id") == 'reserve', 'on passe le rideau'
    j.js("engageGestionnaire('odette'); Object.assign(heros, {x: 800, y: Y_PIECE + 650})")
    j.attend("document.getElementById('quartier-action').textContent === 'Les comptes de la réserve' && !document.getElementById('quartier-action').hidden", 3)
    j.attend("!!IMG.odette", 10)
    assert j.js("PIECES.reserve.pnj().nom") == 'odette', 'Odette a son propre portrait, plus celui de la secrétaire'
    j.capture('reserve'); j.p.click('#quartier-action')
    j.attend("carnetOuvert && ongletCarnet === 'reserve'", 3)
    j.js("fermeCarnet(); Object.assign(heros, {x: 540, y: Y_PIECE + 1150}); for (let i = 0; i < 40 && dansPiece; i++) bougeDansPiece(0, 10)")
    assert j.js("!dansPiece && RESTAURANT === 'trattoria' && heros.y > RIDEAU_PATE.y"), 'de retour dans la trattoria'
    j.fin()


def t_jambes(nav):
    """Places vues de dos (trattoria, formica, petite table des Lilas) : les jambes du client restent dans sa chaise ou sur son tabouret, rien ne dépasse à côté."""
    for params, modele, n in [('?direct&essai-quartier&olive&restaurant=trattoria&vitesse=0.0001', 'trattoria', 3),
                              ('?direct&neuf&vitesse=0.0001', 'formica', 0),
                              ('?direct&essai-quartier&olive&restaurant=trattoria&vitesse=0.0001', 'lilas2', 0)]:
        j = Partie(nav, params)
        j.ferme_cartes(); j.p.wait_for_timeout(800)
        j.js("""([modele, n]) => { window.__pl = TABLES.find(t => modeleTable(t.m) === MODELES_TABLE[modele]).places[n];
          clients = clients.filter(c => c.place !== __pl); __pl.client = null;
          heros.x = __pl.x + 190; heros.y = __pl.y + 80;
          window.__zone = () => { const x = Math.round((__pl.x + 33 - cam.x) * zoom * dpr), y = Math.round((__pl.y + 10 - cam.y) * zoom * dpr);
            return Array.from(cx.getImageData(x, y, Math.round(14 * zoom * dpr), Math.round(20 * zoom * dpr)).data); }; }""", [modele, n])
        j.p.wait_for_timeout(300); vide = j.js('__zone()')
        for nom in ['ouvrier', 'marin', 'chanteuse', 'agent', 'poete', 'moustachu', 'maman', 'elegante', 'disquaire', 'lyceenne', 'couturiere', 'concierge', 'bourgeoise']:
            j.js("""nom => { clients = clients.filter(c => c.place !== __pl);
              const c = { nom, x: __pl.x, y: __pl.y, dir: 0, pas: 0, place: __pl, etat: 'attend', t: 0, attente: 0, commande: 'margherita', qualite: 1 };
              __pl.client = c; clients.push(c); }""", nom)
            j.p.wait_for_timeout(250)
            ecart = max(abs(a - b) for a, b in zip(vide, j.js('__zone()')))
            assert ecart < 12, f'{modele} : les jambes de {nom} dépassent de la chaise (écart {ecart})'
        j.capture('jambes-' + modele); j.fin()


def t_poses_assises(nav):
    """Les neuf poses assises Copilot (17 déc.) : chaque client a ses trois vues (assis et il mange), et s'assoit à toutes les tables de la trattoria."""
    noms = ['poete', 'moustachu', 'maman', 'elegante', 'disquaire', 'lyceenne', 'couturiere', 'concierge', 'bourgeoise']
    j = Partie(nav, '?direct&essai-quartier&olive&restaurant=trattoria&vitesse=0.0001')
    j.ferme_cartes(); j.p.wait_for_timeout(800)
    for nom in noms:
        assert j.js("n => ['face', 'profil', 'dos'].every(v => ASSIS[n]?.[v]?.length === 2)", nom), f'{nom} : six images assises'
    j.js("""noms => { clients = []; let i = 0;
      for (const t of TABLES) for (const pl of t.places) { const nom = noms[i++ % noms.length];
        const c = { nom, x: pl.x, y: pl.y, dir: 0, pas: 0, place: pl, etat: i % 2 ? 'attend' : 'mange', t: 0, attente: 0, commande: 'margherita', qualite: 1 };
        pl.client = c; clients.push(c); }
      heros.x = TABLES[0].x; heros.y = TABLES[0].y + 120; }""", noms)
    j.p.wait_for_timeout(600)
    j.capture('poses-assises'); j.fin()


def t_trottoir(nav):
    """Trottoir de la rue A élargi : on le longe d'un bout à l'autre sans rester coincé (le long des façades, devant la porte, aux réverbères)."""
    j = Partie(nav, '?direct&essai-quartier&olive&restaurant=trattoria')
    j.ferme_cartes()
    j.attend("rueFaceActive()", 30)
    assert j.js("BANDE_Y1 - SEUIL_RUE") > 200, 'trottoir élargi'
    for y in ['SEUIL_RUE + 5', 'SEUIL_RUE + 60', 'SEUIL_RUE + 150', 'l.y - 3', 'l.y + 3']:   # le long de la façade, au milieu, contre les réverbères
        r = j.js(f"""() => {{ const l = lampadaires()[0]; heros.x = RUE_X[0] + 30; heros.y = {y}; let av = heros.x, arret = 0, pire = 0;
          for (let i = 0; i < 3000 && heros.x < FIN_RUE_A - 5; i++) {{ bougeMarco(6, 0); arret = heros.x === av ? arret + 1 : 0; pire = Math.max(pire, arret); av = heros.x; }}
          return [Math.round(heros.x - FIN_RUE_A), pire]; }}""")
        assert r[0] >= -6 and r[1] < 8, ('coincé sur le trottoir', y, r)
    j.js("() => { heros.x = 1439 - 60; heros.y = SEUIL_RUE + 150; }")
    j.p.wait_for_timeout(600)
    j.capture('trottoir')
    j.fin()


def t_rue_a(nav):
    """Rue A (de face) : les clients arrivent par le trottoir, d'un bout de la rue hors de l'écran, et repartent de même ; les badauds s'arrêtent puis passent."""
    j = Partie(nav, '?direct&essai-quartier&olive&restaurant=trattoria&vitesse=3')
    j.ferme_cartes()
    j.attend("rueFaceActive()", 30)
    j.js("heros.x = PORTE.x + 150; heros.y = SEUIL_RUE + 110; prochainBadaud = 1")
    j.attend("clients.some(c => c.etat === 'entre' && c.y >= SEUIL_RUE)", 30)
    r = j.js("""(() => { const c = clients.find(c => c.etat === 'entre' && c.y >= SEUIL_RUE), lw = vw / zoom;
      return {x: c.x, y: c.y, vu: c.x > cam.x && c.x < cam.x + lw, bas: Math.max(...c.chemin.map(p => p.y))}; })()""")
    assert 1842 < r['y'] < j.js('BANDE_Y1') and r['bas'] < j.js('BANDE_Y1'), ('sur le trottoir, pas sur la chaussée', r)
    assert not r['vu'], ('il arrive hors de l\'écran', r)
    j.attend("badauds.length > 0", 10)
    j.attend("badauds.some(b => !b.bouge && b.dir === 4)", 30)   # il s'arrête devant la vitrine ou l'ardoise
    j.capture('rue-a')
    j.attend("clients.some(c => c.etat === 'sort' && c.y >= SEUIL_RUE)", 120)
    bas = j.js("Math.max(...clients.filter(c => c.etat === 'sort').flatMap(c => c.chemin.map(p => p.y)))")
    assert bas < j.js('BANDE_Y1'), ('il repart par le trottoir', bas)
    j.fin()


def t_bilan_deux(nav):
    """Deux restaurants, une caisse : l'autre maison tourne seule, toute la paye et les deux loyers au même bilan, cahier en deux parties,
    Marco choisit qui il paie quand la caisse manque, une seule ardoise, rechute d'un seul restaurant."""
    j = Partie(nav, '?direct&essai-quartier&vitesse=3')
    j.ferme_cartes()
    j.attend("quartierPret()", 20)
    # le samedi (jour 6) : Marco passe à la trattoria, qui a un pizzaiolo, une serveuse, un commis et Firmin ; on y laisse une ardoise
    j.js("() => { S.jour = 6; journee().jour = 6; heureService = 760; S.credit = { du: 5, fois: 1 }; entreRestaurant('trattoria', DEVANTURES.trattoria + PORTE.x); "
         "Object.assign(S.achats, { toni: 1, giulia: 1 }); S.pizzaiolo = 'enzo'; S.gestionnaire = { qui: 'firmin', depuis: 6, jours: 0 }; S.loyerSamedis = 0; "
         "S.servicesAvec = [{ taux: 20, panier: 4 }, { taux: 20, panier: 4 }]; }")
    assert j.js("S.credit.du") == 5, 'une seule ardoise : elle suit Marco'
    j.js("() => { entreRestaurant('pizzeria', 300); S.loyerSamedis = 0; }")
    assert j.js("RESTAURANT === 'pizzeria' && autreRestaurant()?.id === 'trattoria' && S.credit.du === 5"), 'l’autre restaurant est connu'
    # le service du soir, Marco au boui-boui tout du long : la trattoria sert seule les trois quarts de son habitude
    j.js("""() => { const t = autreRestaurant(); window.stockT = () => chezMaison(t, () => Object.values(reserve()).reduce((a, r) => a + r.maison + r.italie, 0));
      window.avantT = stockT(); window.affT = chezMaison(t, affluence); S.argent = 1000; journee().argentDebut = 1000;
      journee().svc = { pizzeria: { servis: 12, recettes: 48, presence: 210 } }; heureService = 1319.5; }""")
    ici = j.js("equipe.filter(a => SALAIRES[metierPaye(a)]).reduce((t, a) => t + SALAIRES[metierPaye(a)], 0)")
    j.attend("!momentDuJour()", 10)
    r = j.js("() => { const m = maisonDuJour('trattoria'); return [m.sans, Math.round(20 * .75 * affT), stockT() < avantT, Math.abs(journee().recettes - m.recettes) < .01, S.servicesAvec.length, maisonDuJour('pizzeria').sans]; }")
    assert r[0] > 0 and abs(r[0] - r[1]) <= 1 and r[2] and r[3] and r[4] == 1 and r[5] == 0, r
    # le bilan : toute la paye, les deux loyers, un cahier en deux parties
    j.js("clients.length = 0; prochaineArrivee = 1e9"); j.attend("document.getElementById('carte').classList.contains('ouverte')", 10)
    titres, texte = j.lit_bilan()
    for bout in ['— Le boui-boui, avec Marco —', '— La trattoria, sans Marco —', '— Total —', 'Salaires : − 64', 'Toni', 'Firmin', 'Enzo', 'Loyer : − 50', 'Loyer : − 12', 'Ardoise de l’épicier : − 5', 'à la trattoria']:
        assert bout in texte, (bout, texte)
    j.capture('bilan-deux'); j.p.click('#carte .boutons button')
    j.attend("soir?.etape === 'nuit'", 15)
    assert j.js("autreRestaurant().s.loyerSamedis") == 1 and j.js("S.credit.du") == 0
    # le lendemain, la caisse ne suffit pas : Marco choisit, l'équipe de la trattoria est précochée après celle d'ici
    j.p.click('#ouvrir'); j.attend("S.jour === 7", 5)
    assert j.js("document.querySelector('#carte.ouverte h2')?.textContent") == 'On frappe à la porte'; j.ferme_cartes()   # les nouveaux candidats (js/candidats.js)
    j.js("() => { S.argent = %d + 14; journee().argentDebut = S.argent; autreRestaurant().s.servicesAvec = []; journee().svc = { pizzeria: { servis: 0, recettes: 0, presence: 210 } }; heureService = 1319.5; }" % ici)
    j.attend("!momentDuJour()", 10)
    j.js("clients.length = 0; prochaineArrivee = 1e9"); j.attend("document.querySelector('#carte.ouverte .choix-paye')", 10)
    assert 'il manque' in j.js("document.querySelector('#carte h2').textContent")
    coches = j.js("[...document.querySelectorAll('#carte .choix-paye input')].map(b => b.checked)")
    assert coches.count(True) >= 1 and not all(coches), coches
    j.capture('bilan-choix')
    j.p.click('#carte .boutons button')
    titres, texte = j.lit_bilan()
    assert 'grise mine' in texte, texte
    assert j.js("autreRestaurant().s.impayes") == 1, 'l’équipe de la trattoria compte un soir impayé'
    j.p.click('#carte .boutons button'); j.attend("soir?.etape === 'nuit'", 15)
    # rechute d'un seul restaurant : la trattoria perd son équipe, le boui-boui garde la sienne
    n = j.js("equipe.length + Object.keys(S.achats).length")
    j.js("faillite('trattoria')")
    assert j.js("equipeDe(autreRestaurant().s).length === 0 && !autreRestaurant().s.gestionnaire && S.faillites === 1"), 'rechute de la trattoria'
    assert j.js("equipe.length + Object.keys(S.achats).length") == n, 'le boui-boui garde tout'
    j.fin()


def t_personnel(nav):
    """Le personnel des deux maisons : personne dans les deux, réaffecter le lendemain matin, vendre le boui-boui."""
    j = Partie(nav, '?direct&essai-quartier&vitesse=3')
    j.ferme_cartes()
    j.attend("quartierPret()", 20)
    assert j.js("RESTAURANT === 'pizzeria' && S.pizzaiolo === 'rosa' && personnesDe(S).some(p => p.nom === 'giulia')")
    j.js("() => entreRestaurant('trattoria', DEVANTURES.trattoria + PORTE.x)")
    # personne dans les deux maisons : Giulia et Rosa ne sont plus candidates à la trattoria
    assert 'giulia' not in j.js("candidatsDisponibles('giulia')")
    j.js("() => { S.argent = 500; ongletCarnet = 'equipe'; achete(CATALOGUE.find(i => i.id === 'pizzaiolo')); }")
    persos = j.js("[...document.querySelectorAll('#carte.ouverte .boutons button')].map(b => b.textContent)")
    assert len(persos) == 1 and 'Enzo' in persos[0], persos
    j.ferme_cartes()
    assert j.js("S.pizzaiolo") == 'enzo'
    # une ancienne partie avec Giulia dans les deux maisons : elle reste au boui-boui, une collègue la remplace
    j.js("() => { S.achats.giulia = 1; S.equipe = { ...S.equipe, giulia: 'giulia' }; entreRestaurant('pizzeria', 300); }")
    r = j.js("() => personnesDe(autreRestaurant().s).map(p => p.nom)")
    assert 'giulia' not in r and ('lucia' in r or 'paulette' in r), r
    # réaffecter depuis le carnet : Giulia part demain matin pour la trattoria (deuxième serveuse là-bas)
    j.js("() => { ongletCarnet = 'equipe'; ouvreCarnet(); }")
    j.p.wait_for_timeout(300)
    b = j.p.locator('#carnet .article.personne', has_text='Giulia').locator('button')
    assert b.text_content() == 'Envoyer à la trattoria', b.text_content()
    b.click(); j.p.wait_for_timeout(200)
    assert 'Part demain matin' in j.p.locator('#carnet .article.personne', has_text='Giulia').text_content()
    assert j.p.locator('#carnet .article.personne', has_text='Enzo').locator('button').text_content() == 'Faire venir au boui-boui'
    assert j.p.locator('#carnet .article.personne', has_text='Enzo').locator('button').is_disabled(), 'Rosa tient déjà le four du boui-boui'
    j.capture('personnel-carnet')
    j.js("fermeCarnet()")
    assert j.js("autreRestaurant().s.mutations.length") == 1, 'les deux maisons savent qui part'
    j.js("nouveauJour()")
    assert j.js("document.querySelector('#carte.ouverte h2')?.textContent") == 'On frappe à la porte', 'les nouveaux candidats arrivent'
    j.ferme_cartes()
    assert j.js("!personnesDe(S).some(p => p.nom === 'giulia') && !equipe.some(a => a.nom === 'giulia')"), 'Giulia a quitté le boui-boui'
    assert j.js("personnesDe(autreRestaurant().s).some(p => p.nom === 'giulia')"), 'Giulia est à la trattoria'
    j.js("() => entreRestaurant('trattoria', DEVANTURES.trattoria + PORTE.x)")
    assert j.js("equipe.some(a => a.nom === 'giulia') && new Set(equipe.map(a => a.nom)).size === equipe.length"), j.js("equipe.map(a => a.nom)")
    # vendre le boui-boui : Rosa n'a pas de place (Enzo tient le four), elle part avec une journée de salaire
    j.js("() => { ongletCarnet = 'travaux'; ouvreCarnet(); }")
    j.p.wait_for_timeout(300)
    prix = j.js("repriseBouiboui()"); argent = j.js("S.argent")
    assert prix > 0
    j.p.locator('#carnet .article', has_text='Vendre le boui-boui').locator('button').click()
    j.attend("document.querySelector('#carte.ouverte h2')?.textContent === 'Vendre le boui-boui ?'", 5)
    assert 'Pas de place pour Rosa' in j.js("document.querySelector('#carte p').textContent")
    j.capture('personnel-vente')
    assert j.js("[...document.querySelectorAll('#carte .boutons button')].map(b => b.textContent).join('|')").startswith('Les Rodrigues'), 'Nino n’est pas venu : pas de Monsieur Carlo'
    j.p.locator('#carte .boutons button', has_text='Les Rodrigues').click()
    j.p.wait_for_timeout(300)
    assert j.js("S.bouibouiVendu && !autreRestaurant() && lesMaisons().length === 1"), 'le boui-boui est vendu'
    assert abs(j.js("S.argent") - (argent + prix - 20)) < .01, (j.js("S.argent"), argent, prix)
    j.ferme_cartes()
    # rue des Lilas : la porte est condamnée, plus de clients, plus de loyer ni de paye là-bas
    j.js("() => { entreRestaurant('pizzeria', 300); Object.assign(heros, { x: PORTE.x, y: SEUIL_RUE + 4 }); }")
    assert j.js("!restaurantOuvert() && dettesDuSoir().every(d => d.maison === 'trattoria') && personnesDe(S).length === 0")
    for _ in range(10): j.js("bougeMarco(0, -6)")
    assert j.js("heros.y >= SEUIL_RUE && RESTAURANT === 'pizzeria'"), 'on n’entre plus au boui-boui'
    j.p.wait_for_timeout(400); j.capture('personnel-porte')
    # au rechargement, la partie reprend à la trattoria
    j.js("sauve()"); j.p.goto('http://127.0.0.1:%d/?direct&essai-quartier' % PORT)
    j.p.wait_for_function("typeof IMG !== 'undefined' && !!IMG['fond-n1']", timeout=20000)
    assert j.js("RESTAURANT") == 'trattoria'
    j.fin()


def t_commercants(nav):
    """Rue A : les cinq commerçants devant leur boutique, saluer (deux bulles), une affaire (« ! », carte, S.rue), effets (parts du café, mozzarella de Carmela, dépannage de Saïd), plaque « Rue du Temple »."""
    j = Partie(nav, '?direct&essai-quartier&olive&restaurant=trattoria')
    j.ferme_cartes()
    j.attend("rueFaceActive() && PORTRAITS_RUE_A.every(n => IMG[n])", 30)
    j.attend("!(IMG['rue-a6'] instanceof HTMLImageElement)", 10)   # la plaque est repeinte avant le décodage
    assert j.js("commercantsVisibles().map(c => c.id).join()") == 'raymond,said', 'deux commerçants dehors (choix du 17 déc.)'
    assert j.js("['raymond', 'said'].every(n => personnagesPresents().has(n))"), 'règle anti-sosie'
    # saluer Raymond : Marco, puis lui
    j.js("() => { heureService = 8 * 60 + 40; S.vus.encaisse = 1; const c = COMMERCANTS_A[0]; heros.x = c.x + 60; heros.y = SEUIL_RUE + 90; }")
    j.p.wait_for_timeout(300)
    assert j.js("actionQuartier.textContent") == 'Saluer · Raymond' and not j.js("actionQuartier.hidden"), j.js("actionQuartier.textContent")
    j.p.click('#quartier-action')
    assert j.js("bullesEquipe.some(b => b.qui === heros) && bullesEquipe.some(b => b.qui === COMMERCANTS_A[0] && b.t < 0)"), 'deux bulles, la réponse après'
    j.p.wait_for_timeout(2800)
    j.capture('commercants-salue')
    # une affaire : le chapitre « Vivre de son travail » atteint, le matin → Raymond a un « ! »
    j.js("() => { S.chapitre = 2; bullesEquipe = []; majCommercants(0); }")
    assert j.js("S.rue.attente?.id") == 'parts'
    j.p.wait_for_timeout(300)
    assert j.js("actionQuartier.textContent") == 'Parler à Raymond'
    j.capture('commercants-affaire')
    j.p.click('#quartier-action')
    j.attend("document.querySelector('#carte.ouverte')", 5)
    j.capture('commercants-carte')
    j.p.click('#carte .boutons button >> nth=0')
    assert j.js("S.rue.choix.parts") == 'oui' and not j.js("S.rue.attente")
    j.js("majCommercants(0)")
    assert not j.js("S.rue.attente"), 'une affaire par jour'
    avant = j.js("[S.argent, stockDe('farine')]")
    j.js("matinRue()")
    apres = j.js("[S.argent, stockDe('farine')]")
    assert abs(apres[0] - avant[0] - 5.6) < .01 and apres[1] == avant[1] - 1, (avant, apres)
    # Carmela reste dans sa boutique : son affaire passe par Raymond, qui fait la commission
    j.js("() => { S.chapitre = 3; S.rue.attente = { id: 'mozzarella', jour: S.jour }; const c = COMMERCANTS_A[0]; heros.x = c.x + 60; heros.y = SEUIL_RUE + 90; }")
    j.p.wait_for_timeout(300)
    assert j.js("actionQuartier.textContent") == 'Parler à Raymond'
    j.p.click('#quartier-action'); j.attend("document.querySelector('#carte.ouverte')", 5)
    assert 'Carmela est passée au café' in j.js("document.querySelector('#carte.ouverte').textContent")
    j.p.locator('#carte.ouverte .boutons button', has_text='chez les deux').click()
    # le troc avec Saïd : une Margherita contre six portions de légumes, quand les légumes baissent
    j.js("() => { heureService = 9 * 60; reserve().legumes = { maison: 4, italie: 0 }; const c = COMMERCANTS_A[4]; heros.x = c.x - 60; heros.y = SEUIL_RUE + 90; }")
    j.p.wait_for_timeout(300)
    assert j.js("actionQuartier.textContent") == 'Troc · Saïd', j.js("actionQuartier.textContent")
    j.p.click('#quartier-action')
    assert j.js("stockDe('legumes')") == 10 and j.js("S.rue.troc === S.jour")
    j.p.wait_for_timeout(300)
    assert j.js("actionQuartier.textContent") == 'Saluer · Saïd', 'un troc par jour'
    j.js("() => { bullesEquipe = []; }")
    # la mozzarella de Carmela : l'importé à ×1,35, plus de crédit chez Giuseppe
    j.js("S.rue.choix.mozzarella = 'carmela'")
    r = j.js("prixLot('mozzarella', LOTS[0], 'italie') / prixLot('mozzarella', LOTS[0], 'maison')")
    assert abs(r - 1.35) < .03 and not j.js("creditPossible()"), r
    # le dépannage de Saïd, pendant le service
    j.js("() => { S.rue.choix.depannage = 'reserver'; heureService = 12 * 60; const c = COMMERCANTS_A[4]; heros.x = c.x - 60; heros.y = SEUIL_RUE + 90; }")
    j.p.wait_for_timeout(300)
    assert j.js("actionQuartier.textContent") == 'Dépannage · Saïd'
    stock = j.js("stockDe('farine') + stockDe('sauce') + stockDe('legumes') + stockDe('mozzarella')")
    j.p.click('#quartier-action')
    j.attend("document.querySelector('#carte.ouverte')", 5)
    j.p.click('#carte .boutons button >> nth=0')
    assert j.js("stockDe('farine') + stockDe('sauce') + stockDe('legumes') + stockDe('mozzarella')") == stock + 10
    j.js("() => { heros.x = COMMERCANTS_A[4].x + 110; }")
    j.p.wait_for_timeout(500)
    j.capture('commercants-said')
    # la nuit : seuls Raymond et Saïd restent jusqu'à 22 h 30
    j.js("() => { soir = { etape: 'nuit' }; heureService = 22 * 60 + 10; }")
    assert j.js("commercantsVisibles().map(c => c.id).join()") == 'raymond,said'
    j.js("() => { soir = null; heureService = 9 * 60; }")
    j.fin()


def t_candidats(nav):
    """Les dix nouveaux candidats (carte « On frappe à la porte », carte d'embauche des libres, portraits d'emprunt sans sosie,
    Aldo au second four, Mado part à 22 h, Ginette, Vito, Yvette) et la vente du boui-boui à deux repreneurs (Monsieur Carlo)."""
    j = Partie(nav, '?direct&essai-quartier&vitesse=3')
    j.ferme_cartes()
    j.attend("quartierPret()", 20)
    assert 'yvette' not in j.js("candidatsDisponibles('serveuse2')"), 'pas avant la trattoria'
    j.js("() => entreRestaurant('trattoria', DEVANTURES.trattoria + PORTE.x)")
    j.js("nouveauJour()")
    assert j.js("document.querySelector('#carte.ouverte h2')?.textContent") == 'On frappe à la porte'
    j.attend("NOUVEAUX.every(n => IMG[n])", 10)
    j.capture('candidats-porte'); j.ferme_cartes()
    assert j.js("S.nouveauxCandidats && autreRestaurant().s.nouveauxCandidats"), 'les deux maisons le savent'
    # le pizzaiolo : Rosa est au boui-boui ; Enzo, Gennaro, Mado, chacun avec sa phrase
    j.js("() => { S.argent = 2000; achete(CATALOGUE.find(i => i.id === 'pizzaiolo')); }")
    noms = j.js("[...document.querySelectorAll('#carte.ouverte .boutons button')].map(b => b.textContent.split(' ·')[0])")
    assert noms == ['Enzo', 'Gennaro', 'Mado'], noms
    assert 'Gennaro fait voler la pâte' in j.js("document.querySelector('#carte p').textContent")
    j.p.locator('#carte .boutons button', has_text='Mado').click(); j.p.wait_for_timeout(200)
    assert j.js("S.pizzaiolo") == 'mado' and j.js("bullesEquipe.some(b => b.qui.nom === 'mado')"), 'Mado arrive et parle'
    # une serveuse : Giulia est au boui-boui ; six libres sur la carte, en deux rangées
    j.js("() => achete(CATALOGUE.find(i => i.id === 'giulia'))")
    noms = j.js("[...document.querySelectorAll('#carte.ouverte .boutons button')].map(b => b.textContent.split(' ·')[0])")
    assert 'Giulia' not in noms and {'Yvette', 'Mireille', 'Conchita', 'Ginette'} <= set(noms), noms
    j.p.wait_for_timeout(300); j.capture('candidats-serveuses')
    rep = j.js("reputation()")
    j.p.locator('#carte .boutons button', has_text='Ginette').click(); j.p.wait_for_timeout(200)
    assert abs(j.js("reputation()") - rep - .05) < .001, 'Ginette : ★ +0,05'
    # portrait d'emprunt : tant que Ginette est là, la concierge ne vient pas manger
    assert j.js("portraitsProvisoires.has('ginette') ? personnagesPresents().has('mamie') : true"), 'règle anti-sosie'
    # Aldo : Lino a son four au boui-boui
    j.js("() => { autreRestaurant().s.achats.lino = 1; }")
    assert j.js("secondFourLibre()") == 'aldo'
    j.js("() => engageA(S, 'aldo', 'lino')")
    assert j.js("secondFour({ nom: 'aldo' }) && personnesDe(S).some(p => p.nom === 'aldo' && p.place === 'lino') && equipeDe(S).includes('aldo')"), j.js("personnesDe(S)")
    assert j.js("categorie('aldo') === 'lino' && metierPaye({ nom: 'aldo' }) === 'pizzaiolo'")
    j.js("() => retire(S, 'aldo')")
    assert not j.js("S.achats.lino || S.equipe.lino"), 'Aldo parti, la place est libre'
    # Vito et Mireille sur les pourboires, Yvette laisse tomber
    j.js("() => { equipe.push(acteur('vito', 500, 900)); }")
    assert abs(j.js("facteurPourboire()") - 1.1) < .001
    j.js("equipe = equipe.filter(a => a.nom !== 'vito')")
    assert j.js("() => { const a = acteur('yvette', 500, 900); a.tient = { k: 'pizza', r: 'margherita' }; ROLES.yvette.maladroite = 1; const c = { commande: 'margherita', etat: 'attend' }; const r = laisseTomber(a, c); ROLES.yvette.maladroite = 1 / 40; return r && !a.tient && c.etat === 'attend'; }")
    # Mado rentre à 22 h ; elle est payée ce soir
    paye = j.js("salairesDuSoir()")
    j.js("() => { heureService = 22 * 60 + 1; S.vus.encaisse = 1; }")
    j.attend("equipe.find(a => a.nom === 'mado')?.annonceRentre", 5)
    j.js("() => { const a = equipe.find(a => a.nom === 'mado'); for (let i = 0; i < 200 && !a.rentre; i++) rentreChezSoi(a, .05); }")
    assert j.js("equipe.find(a => a.nom === 'mado').rentre"), 'Mado est rentrée'
    j.attend("document.querySelector('#carte.ouverte')", 10)
    assert j.js("salairesDuSoir()") == paye, 'Mado est payée'
    # la vente : Nino est venu, deux repreneurs ; Monsieur Carlo paie une fois et demie et compte comme un « oui »
    j.js("() => { fermeCarte(); bilanEnCours = false; soir = null; heureService = 9 * 60; S.histoireMarco = { scene: 'lettre', repas: 0, prochain: 5, commandes: 0 }; }")
    j.ferme_cartes()   # les 4 temps du bilan (19 déc.) se ferment avant la carte de vente
    prix = j.js("repriseBouiboui()"); argent = j.js("S.argent"); indem = j.js("planVente().indemnites")
    j.js("confirmeVente()")
    boutons = j.js("[...document.querySelectorAll('#carte.ouverte .boutons button')].map(b => b.textContent)")
    assert len(boutons) == 3 and boutons[1].startswith('Monsieur Carlo'), boutons
    j.capture('candidats-vente')
    j.p.locator('#carte .boutons button', has_text='Monsieur Carlo').click(); j.p.wait_for_timeout(300)
    assert abs(j.js("S.argent") - (argent + int(prix * 1.5 * 2) / 2 - indem)) < .01
    assert j.js("S.repreneur === 'carlo' && ouiNino() === 1"), j.js("ouiNino()")
    assert 'sans enlever ses gants' in j.js("document.querySelector('#carte p').textContent")
    j.capture('candidats-cles'); j.ferme_cartes()
    assert 'Il pèse plus lourd' in j.js("penseeVente(journee().repreneur)")
    j.js("() => { if (!equipe.some(a => a.nom === 'giulia')) equipe.push(acteur('giulia', 500, 900)); giuliaSurLaVente(); }")
    assert j.js("bullesEquipe.some(b => b.texte.startsWith('Un ami de Nino'))")
    j.fin()


def t_boutons(nav):
    """Boutons de l'écran : l'annonce du matin n'est plus cachée dans la rue, rien ne chevauche le Carnet, la loupe marche dehors ;
    une image qui rate son chargement est redemandée (le plan de travail ne disparaît plus)."""
    j = Partie(nav, '?direct&essai-quartier')
    j.ferme_cartes()
    j.attend("quartierPret() && rueAPrete()", 30)
    boite = lambda sel: j.js(f"(() => {{ const r = document.querySelector('{sel}').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }})()")
    croise = lambda a, b: a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]
    # dans la rue des Lilas, avec l'annonce du matin
    j.js("() => { heros.x = 600; heros.y = SEUIL_RUE + 60; annonce('Vendredi 5 juin 1964 · Beau temps ce matin. Le matin : courses chez l’épicier, visites, aménagements. Ouverture à 11 h 30.'); }")
    j.p.wait_for_timeout(700)
    assert not j.js("document.getElementById('quartier-zoom').hidden"), 'la loupe est là dans la rue'
    bandeau = boite('#bandeau')
    for sel in ['#quartier-zoom', '#btn-carnet']:
        assert not croise(bandeau, boite(sel)), ('annonce cachée par', sel)
    assert j.js("getComputedStyle(document.getElementById('quartier-nom')).opacity") == '0', 'le nom de la rue ne passe pas sur l\'annonce'
    j.capture('boutons-rue')
    # la loupe recule bien la caméra, et la rapproche
    avant = j.js("facteurVue"); j.p.click('#quartier-zoom'); j.p.wait_for_timeout(800)
    assert j.js("facteurVue") < avant * .8, 'Vue d\'ensemble sans effet dans la rue'
    j.p.click('#quartier-zoom'); j.p.wait_for_timeout(800)
    assert abs(j.js("facteurVue") - avant) < .02
    # chez Giuseppe : « Faire les courses » et « Ouvrir le restaurant » ne touchent pas le Carnet
    j.js("() => { S.vus.encaisse = 1; heureService = 871; entrePiece('giuseppe'); heros.x = 560; heros.y = 600; }")
    j.attend("actionPiece() && !document.getElementById('quartier-action').hidden && !document.getElementById('ouvrir').hidden", 5)
    j.js("() => { dansPiece.parole = { texte: 'Les tomates sont arrivées de Naples ce matin.', t: 0 }; annonce('Jour 5 · Beau temps. Le matin : courses chez l’épicier.'); }")
    j.p.wait_for_timeout(900)
    # la bulle de Giuseppe passe sous les compteurs et l'annonce, pas dessous
    b = j.js("bulleDialogue.derniere")
    assert b and 'Naples' in b['phrase'], b
    for sel in ['#hud .ligne', '#bandeau']:
        assert b['haut'] >= boite(sel)[3], ('bulle de Giuseppe cachée par', sel, b, boite(sel))
    for sel in ['#quartier-action', '#ouvrir']:
        assert not croise(boite(sel), boite('#btn-carnet')), (sel, 'chevauche le Carnet')
    assert not croise(boite('#quartier-action'), boite('#ouvrir'))
    j.capture('boutons-epicerie')
    j.js("sortDePiece()")
    # rue des Acacias (de face) : la façade est entière, pas de loupe inutile
    j.js("() => { heros.x = FIN_LILAS - 120; heros.y = SEUIL_RUE + 120; for (let i = 0; i < 40 && RESTAURANT === 'pizzeria' && !virage; i++) bougeMarco(12, 0); }")
    j.attend("RESTAURANT === 'trattoria' && rueFaceActive() && !virage", 10)
    j.p.wait_for_timeout(300)
    assert j.js("document.getElementById('quartier-zoom').hidden"), 'loupe sans effet dans la rue des Acacias'
    # une image perdue (réseau du téléphone) revient d'elle-même quand le dessin la réclame
    j.js("() => { delete IMG['n3-plan']; delete chargementsImages['n3-plan']; rechargeSiManque('n3-plan'); }")
    j.attend("!!IMG['n3-plan']", 5)
    j.fin()


def t_paliers(nav):
    """Les systèmes arrivent par chapitres : Pietro fait la réserve au chapitre 1, puis courses, prix, gamme, mode, marché, gestionnaire."""
    j = Partie(nav, '?direct&neuf&vitesse=2')
    j.ferme_cartes()
    j.js("S.vus.encaisse = 1; S.argent = 100; S.jour = 1")
    assert j.js("reserveAuto() && !systeme('prix') && !modeDuJour(5) && !marcheDuJour(4)"), 'chapitre 1 : rien que la boucle'
    # Pietro refait la réserve avec la caisse
    r = j.js("""() => { for (const k of Object.keys(INGREDIENTS)) reserve()[k].maison = 2;
      const a = S.argent, txt = livraisonPietro(); return [stockDe('farine'), S.argent < a, txt.startsWith('Pietro')]; }""")
    assert r[0] >= 30 and r[1:] == [True, True], r
    # en plein service, il court chercher ce qui manque
    j.js("heureService = 12 * 60; reserve().mozzarella.maison = 2; depannagePietro()")
    assert j.js("S.urgence?.k === 'mozzarella' && S.urgence.qui === null"), 'dépannage de Pietro'
    # la boutique n'a rien à choisir, la carte n'a pas de réglage de prix
    j.js("heureService = 9 * 60; S.urgence = null; ouvreBoutique('Pietro')")
    assert 'Pietro s’occupe de tout' in j.js("document.querySelector('#carnet .liste').textContent"), 'boutique du chapitre 1'
    assert j.p.get_by_role('button', name='+10 ·').count() == 0
    j.capture('paliers-pietro'); j.js("quitteBoutique(); ongletCarnet = 'carte'; rendCarnet()")
    assert j.js("!document.querySelector('#carnet .reglage-prix')"), 'pas de prix au chapitre 1'
    j.js("fermeCarnet()")
    # chapitre 2 : un système par matin, chacun avec sa carte
    j.js("S.chapitre = 2; nouveauJour()")
    assert j.js("systeme('courses') && !systeme('prix') && S.vus.c_sys_courses"), 'les courses'
    j.ferme_cartes(); j.js("nouveauJour()"); j.ferme_cartes()
    assert j.js("systeme('prix') && !systeme('gamme')"), 'les prix, pas encore la gamme'
    j.js("nouveauJour()"); j.ferme_cartes()
    assert j.js("!systeme('gamme')"), 'chapitre 2 : rien de plus'
    # chapitre 3 : gamme, mode, marché, gestionnaire, un par matin
    j.js("S.chapitre = 3")
    for sysid in ['gamme', 'mode', 'marche', 'gestionnaire']:
        j.js("nouveauJour()")
        assert j.js(f"systeme('{sysid}') && S.vus.c_sys_{sysid}"), sysid
        j.ferme_cartes()
    # une rechute ne referme rien
    j.js("S.chapitre = 1")
    assert j.js("systeme('courses') && systeme('gestionnaire') && !reserveAuto()"), 'rien ne se referme'
def t_fornace(nav):
    """Acquérir La Fornace : porte close (« Bail à céder »), visite avec Madame Lefèvre au chapitre 2, bail, travaux de Pujol (four, enseigne baptisée), inauguration."""
    j = Partie(nav, '?direct&essai-quartier&fornace=fermee')
    j.ferme_cartes()
    j.attend("quartierPret() && rueAPrete()", 30)
    assert j.js("autreRestaurant() === null"), 'La Fornace fermée ne compte pas comme une maison'
    j.js("() => { heros.x = FIN_LILAS - 120; heros.y = SEUIL_RUE + 120; for (let i = 0; i < 40 && RESTAURANT === 'pizzeria' && !virage; i++) bougeMarco(12, 0); }")
    j.attend("RESTAURANT === 'trattoria' && rueFaceActive() && !virage", 8)
    assert j.js("equipe.length === 0 && lesMaisons().every(m => m.id === 'pizzeria')"), 'personne à La Fornace fermée'
    j.js("heureService = 12 * 60")
    assert not j.js("restaurantOuvert()"), 'pas de clients à La Fornace fermée'
    # 1. la porte reste close, la flèche n'apparaît pas
    j.js("() => { heros.x = PORTE.x; heros.y = SEUIL_RUE + 30; for (let i = 0; i < 8; i++) bougeMarco(0, -12); }")
    assert j.js("heros.y >= SEUIL_RUE && bullesEquipe.some(b => b.qui === heros)"), 'la porte de La Fornace est close'
    j.p.wait_for_timeout(500); j.capture('fornace-fermee')
    # 2. chapitre 2 : Madame Lefèvre propose la visite
    j.js("() => { S.chapitre = 2; nouveauJour(); }")
    j.attend("document.querySelector('#carte.ouverte')"); j.ferme_cartes()
    assert j.js("etapeFornace()") == 'visite'
    entre = "() => { bullesEquipe.length = 0; heros.x = PORTE.x; heros.y = SEUIL_RUE + 20; for (let i = 0; i < 12; i++) bougeMarco(0, -12); }"
    j.js(entre)
    assert j.js("heros.y >= SEUIL_RUE"), 'on ne visite pas seul'
    # Madame Lefèvre attend devant la porte, elle ouvre et fait visiter
    j.js("() => { bullesEquipe.length = 0; heros.x = PORTE.x + 50; heros.y = SEUIL_RUE + 70; }")
    j.attend("!document.getElementById('quartier-action').hidden && document.getElementById('quartier-action').textContent === 'Parler à Madame Lefèvre'", 5)
    j.p.wait_for_timeout(800); j.capture('fornace-lefevre-dehors')
    j.p.click('#quartier-action'); j.attend("document.querySelector('#carte.ouverte')")
    j.p.locator('#carte.ouverte .boutons button', has_text='Visiter').click()
    j.js(entre)
    assert j.js("heros.y < SEUIL_RUE"), 'on entre visiter avec elle'
    j.p.wait_for_timeout(200)
    # ressortir sans signer : elle referme
    j.js("() => { heros.x = PORTE.x + 60; heros.y = SEUIL_RUE + 80; }"); j.p.wait_for_timeout(300)
    assert j.js("!peutEntrerFornace() && !S.fornace.accompagne"), 'la porte se referme après la visite'
    j.js("() => { S.fornace.accompagne = S.jour; }"); j.js(entre)
    assert j.js("heros.y < SEUIL_RUE")
    # pas de pâte avant l'inauguration
    j.js("""() => { heros.tient = null; PLAN.stock.length = 0; PLAN.prog = 0;
      for (let x = 0; x < LARGEUR_TRATTORIA; x += 10) for (let y = 300; y < SEUIL_RUE; y += 10) if (dansZone('plan', { x, y })) { heros.x = x; heros.y = y; return; } }""")
    j.p.wait_for_timeout(300)
    assert j.js("heros.poste === 'plan' && !PLAN.prog && heros.travail !== 'petrit'"), ('Marco ne pétrit pas à La Fornace fermée', j.js("[heros.poste, PLAN.prog]"))
    j.js("() => { PLAN.stock.length = 0; heros.x = 640; heros.y = 1380; }")
    j.js("() => { heros.x = 640; heros.y = 1380; S.argent = 1000; }")
    j.attend("!document.getElementById('quartier-action').hidden && document.getElementById('quartier-action').textContent === 'Parler à Madame Lefèvre'", 5)
    j.p.wait_for_timeout(1200); j.capture('fornace-visite')
    j.p.click('#quartier-action')
    j.attend("document.querySelector('#carte.ouverte')"); j.capture('fornace-bail')
    j.p.locator('#carte.ouverte .boutons button', has_text='Signer').click()
    assert j.js("etapeFornace() === 'travaux' && Math.abs(S.argent - 700) < .01 && equipe.length === 0"), j.js("[etapeFornace(), S.argent]")
    j.ferme_cartes()
    # 3. les travaux : le four, puis l'enseigne baptisée par le joueur
    j.p.click('#quartier-action'); j.attend("document.querySelector('#carte.ouverte')")
    j.p.locator('#carte.ouverte .boutons button', has_text='Refaire le four').click()
    j.p.click('#quartier-action'); j.attend("document.querySelector('#carte.ouverte')")
    j.p.locator('#carte.ouverte .boutons button', has_text='Repeindre').click()
    j.attend("document.querySelector('#carte.ouverte input.nom-enseigne')")
    j.p.fill('#carte.ouverte input.nom-enseigne', 'Chez Marco et Giulia'); j.p.select_option('#carte.ouverte select.nom-enseigne', 'bistrot'); j.capture('fornace-enseigne')
    j.p.locator('#carte.ouverte .boutons button', has_text='Peindre').click()
    assert j.js("Math.abs(S.argent - 510) < .01 && journee().fornace === 490 && !!S.fornace.chantiers.four && S.fornace.nom === 'Chez Marco et Giulia'"), j.js("[S.argent, S.fornace]")
    # les choix du décor (les images pas encore livrées sont grisées) et des tables
    j.p.click('#quartier-action'); j.attend("document.querySelector('#carte.ouverte')")
    j.p.locator('#carte.ouverte .boutons button', has_text='Le décor').click()
    j.attend("document.querySelector('#carte.ouverte') && document.querySelector('#carte.ouverte').textContent.includes('Faïences')")
    assert j.js("DECORS_FORNACE.terracotta.pret && DECORS_FORNACE.faience.pret && [...document.querySelectorAll('#carte.ouverte .boutons button')].every(b => !b.textContent.includes('bientôt')) && document.querySelectorAll('#carte.ouverte figure img').length === 3"), 'les 3 décors livrés, aperçus visibles'
    j.capture('fornace-decor')
    j.p.locator('#carte.ouverte .boutons button', has_text='Sauge').click()
    j.p.click('#quartier-action'); j.attend("document.querySelector('#carte.ouverte')")
    j.p.locator('#carte.ouverte .boutons button', has_text='Les tables').click()
    j.attend("document.querySelector('#carte.ouverte') && document.querySelector('#carte.ouverte').textContent.includes('Bellini')")
    j.p.locator('#carte.ouverte .boutons button', has_text='Grandes tables').click()
    assert j.js("Math.abs(S.argent - 340) < .01 && S.fornace.decor === 'olive' && S.fornace.mobilier === 'nappes'"), j.js("[S.argent, S.fornace]")
    j.js("nouveauJour()"); j.p.wait_for_timeout(300); j.ferme_cartes()
    assert j.js("etapeFornace() === 'travaux' && S.enseigne?.nom === 'Chez Marco et Giulia' && S.enseigne.style === 'bistrot'"), 'le peintre a fini en un jour'
    assert j.js("S.meubles.filter(m => m.type === 'table').every(m => m.modele === 'trattoria') && TABLES.every(t => t.modele === 'trattoria')"), 'les nouvelles tables sont livrées'
    # 4. le four fini : prête, on inaugure
    j.js("nouveauJour()"); j.attend("document.querySelector('#carte.ouverte')")
    j.p.locator('#carte.ouverte .boutons button', has_text='Inaugurer').click()
    j.p.wait_for_timeout(300)
    # Giulia, engagée au boui-boui : une carte propose qu'elle suive Marco (choix de Samuel, 17 déc.)
    j.attend("[...fileCartes, {id: document.querySelector('#carte.ouverte') && 'x'}].some(f => f.id === 'fornaceGiulia') || document.querySelector('#carte.ouverte h2')?.textContent === 'Et Giulia ?'", 5)
    for _ in range(4):
        if j.js("document.querySelector('#carte.ouverte h2')?.textContent") == 'Et Giulia ?': break
        j.p.click('#carte.ouverte .boutons button'); j.p.wait_for_timeout(250)
    j.capture('fornace-giulia')
    j.p.locator('#carte.ouverte .boutons button', has_text='Viens avec moi').click(); j.p.wait_for_timeout(300)
    assert j.js("mutationDe('giulia')?.vers") == 'trattoria', 'Giulia part demain pour La Fornace'
    j.ferme_cartes()
    assert j.js("etapeFornace() === 'ouverte' && !!S.nouveauxCandidats && affluenceFornace() > 1 && autreRestaurant()?.id === 'pizzeria'"), j.js("[etapeFornace(), S.nouveauxCandidats]")
    j.js("() => { heros.x = PORTE.x + 160; heros.y = SEUIL_RUE + 100; }")
    j.p.wait_for_timeout(1500); j.capture('fornace-ouverte')
    j.fin()


def t_neige(nav):
    """L'hiver : des jours de neige (décembre à février, jamais de chaleur), flocons et trottoir blanchi rue des Acacias et rue des Lilas, guirlande de Noël."""
    j = Partie(nav, '?direct&essai-quartier')
    j.ferme_cartes(); j.attend("quartierPret() && rueAPrete()", 30)
    # début décembre 1964 : 186 jours après le 1er juin : on avance le calendrier par l'ellipse de saison
    j.js("() => { S.saison = Object.assign(S.saison || {}, { decalage: 186 - (S.jour || 1) }); }")
    assert j.js("dateDuJour().getMonth()") == 11
    meteos = j.js("[...Array(90)].map((_, i) => meteoDuJour(S.jour + i))")
    assert 'neige' in meteos and 'chaleur' not in meteos, meteos
    j.js("() => { const n = [...Array(40)].findIndex((_, i) => meteoDuJour(S.jour + i) === 'neige'); S.jour += n; S.saison.decalage -= n; }")
    assert j.js("meteoDuJour() === 'neige' && decorDeSaison() === 'guirlande'"), j.js("[meteoDuJour(), decorDeSaison()]")
    assert 'neige' in j.js("meteoAnnonce()")
    blanc = """() => { const d = cx.getImageData(0, Math.round(cv.height * .8), cv.width, Math.round(cv.height * .15)).data; let s = 0;
      for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (d.length / 4); }"""
    j.js("() => { heros.x = 1500; heros.y = SEUIL_RUE + 120; }"); j.p.wait_for_timeout(600)
    j.capture('neige-lilas')
    j.js("() => { heros.x = COIN_LILAS - 60; heros.y = SEUIL_RUE + 120; auCoin('trattoria'); }")
    j.attend("RESTAURANT === 'trattoria' && !virage", 10)
    j.js("() => { heros.x = RUE_X[0] + 900; heros.y = SEUIL_RUE + 90; heureService = 10 * 60; }"); j.p.wait_for_timeout(600)
    neige = j.js(blanc)
    j.capture('neige-rue-a')
    j.js("() => { S.jour += [...Array(40)].findIndex((_, i) => meteoDuJour(S.jour + 1 + i) === 'gris') + 1; }"); j.p.wait_for_timeout(400)
    gris = j.js(blanc)
    assert neige > gris * 1.15, ('le trottoir blanchit les jours de neige', neige, gris)
    j.fin()


def t_cibles(nav):
    """Cibles tactiles de 44 px au moins (Carnet, pose, cartes), en portrait et en paysage ; alertes de réserve et de paye
    au-dessus du Carnet, qui ouvrent le Carnet au bon onglet."""
    PETITES = """() => [...document.querySelectorAll('button, input, select')].filter(e => { const r = e.getBoundingClientRect();
        return r.width && r.height && getComputedStyle(e).visibility !== 'hidden' && r.bottom > 0 && r.top < innerHeight && (r.width < 44 || r.height < 44); })
        .map(e => (e.className || e.tagName) + ' ' + e.textContent.trim().slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().width) + '×' + Math.round(e.getBoundingClientRect().height))"""
    croise = lambda a, b: a[0] < b[2] and b[0] < a[2] and a[1] < b[3] and b[1] < a[3]
    for largeur, hauteur in [(390, 844), (844, 390)]:
        j = Partie(nav, '?direct&neuf', largeur, hauteur)
        j.ferme_cartes()
        j.js("() => { Object.assign(S.vus, { encaisse: 1, petri: 1, enfourne: 1, sortie: 1, servi: 1 }); btnCarnet.classList.remove('cache'); heureService = 12 * 60; S.argent = 5; engage('toni', 'toni'); reserve().mozzarella = { maison: 6, italie: 0 }; }")
        j.attend("document.querySelectorAll('#alertes .alerte').length === 1", 5)
        assert j.js("!document.querySelector('#alertes .reserve')"), 'au chapitre 1, Pietro fait la réserve : pas d’alerte'
        j.js("() => { systemesOuverts().courses = 1; }")
        j.attend("document.querySelectorAll('#alertes .alerte').length === 2", 5)
        assert 'Mozzarella' in j.js("document.querySelector('#alertes .reserve').textContent")
        assert 'il manque' in j.js("document.querySelector('#alertes .paye').textContent")
        boite = lambda sel: j.js(f"(() => {{ const r = document.querySelector('{sel}').getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }})()")
        for sel in ['#alertes .reserve', '#alertes .paye']:
            assert not croise(boite(sel), boite('#btn-carnet')), (sel, 'chevauche le Carnet')
            assert not croise(boite(sel), boite('#hud .ligne')), (sel, 'chevauche les compteurs')
        assert j.js(PETITES) == [], j.js(PETITES)
        j.p.wait_for_timeout(600); j.capture(f'cibles-salle-{largeur}')
        # toucher l'alerte ouvre le Carnet sur la réserve
        j.p.click('#alertes .reserve'); j.p.wait_for_timeout(300)
        assert j.js("carnetOuvert && ongletCarnet === 'reserve'")
        for ong in ['materiel', 'meubles', 'deco', 'travaux', 'devanture', 'equipe', 'carte']:
            j.js(f"() => {{ ongletCarnet = '{ong}'; rendCarnet(); }}"); j.p.wait_for_timeout(150)
            assert j.js(PETITES) == [], (ong, j.js(PETITES))
        j.capture(f'cibles-carnet-{largeur}')
        j.js("fermeCarnet()")
        # la réserve pleine et la caisse remplie : plus d'alerte
        j.js("() => { reserve().mozzarella = { maison: 80, italie: 0 }; S.argent = 500; }")
        j.attend("!document.querySelector('#alertes .alerte')", 5)
        # la pose d'un meuble au mur
        j.js("() => achete(CATALOGUE.find(i => i.place === 'mur' && !a_(i.id) && !etatAchat(i)[1]))"); j.p.wait_for_timeout(300)
        assert j.js("document.getElementById('pose').classList.contains('ouverte')")
        assert j.js(PETITES) == [], j.js(PETITES)
        assert not croise(boite('#pose'), [0, 0, largeur, 0]) and boite('#pose')[0] >= 0 and boite('#pose')[2] <= largeur, ('barre de pose hors écran', boite('#pose'))
        j.capture(f'cibles-pose-{largeur}')
        j.fin()


def t_ouverture(nav):
    """La première minute : client déjà à table, pizza au four, premier franc en moins de 20 s, puis le but de la 2e table."""
    j = Partie(nav, '?direct&neuf&pilote')
    j.attend("S.ouverture === 'service'", 10)
    assert j.js("clients[0].premier && clients[0].etat === 'attend' && FOUR.dedans[0]?.premiere"), 'le premier client ou sa pizza manque'
    j.p.goto(f'http://127.0.0.1:{PORT}/?direct&pilote')   # page rechargée : la scène revient
    j.p.wait_for_function("typeof IMG !== 'undefined' && !!IMG['fond-n1']", timeout=20000)
    j.attend("S.ouverture === 'service' && clients.length === 1 && FOUR.dedans.length === 1", 10)
    t0 = time.time()
    j.attend('S.argent > 0', 20)
    j.capture('ouverture-pourboire')
    j.attend('S.vus.encaisse', 20)
    assert time.time() - t0 < 20, f'premier encaissement en {time.time() - t0:.0f} s'
    assert j.js("S.ouverture === 'but' && !S.vus.c_carnet"), 'la carte du carnet doit attendre l\'objectif'
    j.attend("objEl.textContent.startsWith('Objectif')", 30)
    j.capture('ouverture-objectif')
    j.attend("S.ouverture === 'fini' && S.vus.c_carnet", 60)
    j.fin()
    k = Partie(nav, '?direct&neuf&essai-quartier&promenade')   # une partie d'essai n'a pas d'ouverture
    k.p.wait_for_timeout(800)
    assert not k.js('S.ouverture'), 'ouverture hors du boui-boui neuf'
    k.fin()


def t_fil(nav):
    """Le fil de Naples, l'envie de Marco, la promesse du cahier, les gains pendant l'absence (version « optimisation »)."""
    j = Partie(nav, '?direct&neuf&vitesse=4')
    j.ferme_cartes()
    # l'envie de Marco : une ligne sous les compteurs, qui ouvre le Carnet au bon onglet
    j.js("S.vus = {...S.vus, encaisse: 1, petri: 1, pate: 1, enfourne: 1, sortie: 1, servi: 1}; S.ouverture = 'fini'; S.argent = 5")
    j.attend("document.getElementById('objectif').textContent.startsWith('Envie de Marco')", 5)
    assert 'pizzaiolo' in j.js("document.getElementById('objectif').textContent"), j.js("document.getElementById('objectif').textContent")
    j.capture('fil-envie')
    j.p.click('#objectif'); j.attend("carnetOuvert && ongletCarnet === 'equipe'", 5)
    j.js("fermeCarnet()")
    j.js("S.argent = 30"); j.p.wait_for_timeout(700)
    assert 'possible' in j.js("document.getElementById('objectif').textContent")
    # le soir 1 : le cahier finit sur une promesse, puis l'enveloppe
    j.js("heureService = 1319.5"); j.attend("!momentDuJour()", 10)
    j.js("clients.length = 0"); j.attend("document.querySelector('#carte.ouverte')", 10)
    titres, texte = j.lit_bilan()
    assert 'Demain : ' in texte.splitlines()[-1], 'promesse du soir en dernière ligne'
    j.capture('fil-cahier'); j.p.click('#carte .boutons button')
    j.attend("soir?.etape === 'nuit' && document.querySelector('#carte.ouverte')", 15)
    j.p.click("#carte button:has-text('farine')")
    assert j.js("S.fil.enveloppe") == 'cachee'
    # jour 3, avant l'ouverture : le monsieur en pardessus dans la salle fermée
    j.js("S.jour = 2; S.quartierDebloque = true; nouveauJour()"); j.ferme_cartes()
    assert j.js("S.jour === 3 && !!visiteurFil()"), 'le pardessus est là le matin du jour 3'
    j.js("const v = visiteurFil(); Object.assign(heros, {x: v.x - 60, y: v.y + 110})"); j.p.wait_for_timeout(500)
    assert j.p.inner_text('#quartier-action') == 'Parler au monsieur en pardessus'
    j.capture('fil-pardessus')
    j.p.click('#quartier-action'); j.p.wait_for_timeout(300)
    j.p.click("#carte button:has-text('envoie')"); j.ferme_cartes()
    assert j.js("S.fil.pardessus === 'question' && !visiteurFil()")
    # dimanche (jour 7) : la lettre de la Mamma, qui donne le rêve de la faire venir
    j.js("S.jour = 6; nouveauJour()")
    assert 'nonna' in j.js("document.querySelector('#carte.ouverte h2')?.textContent || ''"), 'lettre du dimanche'
    j.ferme_cartes()
    assert j.js("S.fil.reve === true && S.fil.lettres === 1")
    # chapitre 4 : de quoi voir venir (la Mamma ne vient qu'à la vraie fin, js/suite.js)
    j.js("S.chapitre = 4; S.achats = {...S.achats, pizzaiolo: 1, giulia: 1, four2: 1, toni: 1, cloison: 1, renovation: 1}; S.meubles.push({type: 'table', x: 300, y: 900}, {type: 'table', x: 700, y: 900}); S.fornace = {etape: 'ouverte'}")
    j.p.wait_for_timeout(700)
    assert 'voir venir' in j.js("document.getElementById('objectif').textContent"), j.js("document.getElementById('objectif').textContent")
    j.fin()
    # gains pendant l'absence : une partie quittée il y a 8 heures
    j = Partie(nav, '?direct&neuf')
    j.ferme_cartes()
    j.js("S.vus = {...S.vus, encaisse: 1, petri: 1, pate: 1, enfourne: 1, sortie: 1, servi: 1, c_intro: 1}; S.ouverture = 'fini'; S.servicesAvec = [{taux: 20, panier: 4}]; S.achats.pizzaiolo = 1; S.achats.giulia = 1; S.pizzaiolo = 'rosa'; sauve(); sansSauvegarde = true")
    j.js("const k = cleRestaurant(RESTAURANT), d = deballeSauve(localStorage.getItem(k)); d.date = Date.now() - 8 * 3600e3; localStorage.setItem(k, emballeSauve(d))")
    j.p.goto(j.p.url.replace('&neuf', ''))
    j.p.wait_for_function("typeof IMG !== 'undefined' && !!IMG['fond-n1']", timeout=20000)
    j.attend("document.querySelector('#carte.ouverte')", 10)
    t = j.js("document.querySelector('#carte .sur').textContent")
    assert 'absence' in t, t
    j.capture('fil-absence'); j.fin()


def t_nino_jeudi(nav):
    """Nino au calendrier : la première visite n'importe quel jour de service, puis une scène par jeudi ; le cahier relit les choix."""
    j = Partie(nav, '?direct&essai-quartier&olive&restaurant=trattoria&fil')
    j.ferme_cartes()
    j.js("S.jour = 5; heureService = 12 * 60; Object.assign(heros, {x: 600, y: 1300}); histoireMarco().repas = 5")   # vendredi 5 juin
    j.attend("document.querySelector('#carte.ouverte')", 5)
    assert 'colis' in j.js("document.querySelector('#carte h2').textContent"), 'première visite de Nino'
    assert 'Acte' not in j.js("document.querySelector('#carte .sur').textContent")
    j.p.click("#carte button:has-text('dépôt')"); j.p.wait_for_timeout(300)
    j.js("histoireMarco().repas = 30"); j.p.wait_for_timeout(800)
    assert not j.js("document.querySelector('#carte.ouverte')"), 'pas de deuxième scène avant jeudi'
    j.js("S.jour = 11"); j.attend("document.querySelector('#carte.ouverte')", 5)   # jeudi 11 juin
    assert '25 F' in j.js("document.querySelector('#carte .boutons').textContent"), 'des sommes qui tentent'
    j.capture('nino-jeudi')
    j.p.click("#carte button:has-text('Exiger')"); j.p.wait_for_timeout(300)
    assert j.js("histoireMarco().scene === 'lettre' && histoireMarco().jourScene === 11")
    assert any('Giulia' in l for l in j.js("filDuSoir()")), 'le cahier relit la visite de Nino'
    j.fin()


def t_vitrine(nav):
    """Rue des Lilas, dehors : des étages cachent la salle du boui-boui (plus personne ne marche sur le mur, au-dessus de l'enseigne) ;
    une jardinière se pose contre la vitrine, une plante derrière la vitre."""
    j = Partie(nav, '?direct&essai-quartier&atelier')
    j.ferme_cartes()
    j.attend("quartierPret() && !!IMG['rue-lilas']", 20)
    j.js("() => { heros.x = 600; heros.y = SEUIL_RUE + 160; }")
    j.p.wait_for_timeout(1000)
    assert j.js("etagesLilas") > .99 and j.js("cam.y") < 1526, 'dehors, les étages du boui-boui sont dessinés au-dessus de sa façade'
    # le haut de l'écran (au-dessus de l'enseigne) est la pierre des étages, pas le carrelage de la salle
    assert j.js("ETAGES_BB.haut <= cam.y && !!imageEtagesBouiboui()"), 'les étages couvrent tout le haut de l\'écran'
    j.capture('vitrine-etages')
    # Marco entre : les étages se replient, on voit la salle
    j.js("() => { heros.x = 470; heros.y = 1700; }")
    j.attend("etagesLilas < .01", 5)
    # une jardinière contre la vitrine
    assert j.js("() => { commencePose(CATALOGUE.find(i => i.id === 'jardiniere')); pose.x = 250; pose.y = SEUIL_RUE + 2; return poseValide(); }"), 'jardinière contre la vitrine'
    j.p.wait_for_timeout(300); j.capture('vitrine-jardiniere')
    j.js("() => { valideePose(); finChantier(S.chantiers.at(-1)); }")
    # une plante derrière la vitre (mais pas sur le passage de la porte), une table non
    assert j.js("() => { commencePose(CATALOGUE.find(i => i.id === 'plante')); pose.x = 220; pose.y = 1700; return poseValide(); }"), 'plante derrière la vitre'
    j.js("() => { valideePose(); finChantier(S.chantiers.at(-1)); }")
    assert not j.js("() => { commencePose(CATALOGUE.find(i => i.id === 'plante')); pose.x = 470; pose.y = 1700; const ok = poseValide(); fermePose(); return ok; }"), 'pas devant la porte'
    assert not j.js("() => { commencePose(CATALOGUE.find(i => i.id === 'table')); pose.x = 220; pose.y = 1700; const ok = poseValide(); fermePose(); return ok; }"), 'pas de table dans la vitrine'
    j.js("() => { heros.x = 300; heros.y = SEUIL_RUE + 150; }")
    j.p.wait_for_timeout(900); j.ferme_cartes(); j.p.wait_for_timeout(600)
    j.capture('vitrine-dehors')
    j.fin()


def t_contourne(nav):
    """Un client qui marche vers quelqu'un d'arrêté le contourne en glissant de côté (contourne, js/acteurs.js)."""
    j = Partie(nav, '?direct&neuf')
    j.ferme_cartes()
    r = j.js("""() => { const arrete = { x: 470, y: 1300, bouge: false }, m = { x: 470, y: 1200, bouge: true, chemin: [{ x: 470, y: 1450 }] };
      let mini = 1e9, pas = 0;
      for (let i = 0; i < 240 && m.chemin.length; i++) {
        if (marche(m, m.chemin[0], 120, 1 / 60)) m.chemin.shift();
        const d = Math.hypot(m.x - arrete.x, (m.y - arrete.y) * 1.6);
        if (d < ECART) contourne(m, arrete, ECART - d);
        mini = Math.min(mini, Math.hypot(m.x - arrete.x, (m.y - arrete.y) * 1.6)); pas = i; }
      return [m.chemin.length, Math.round(mini), pas, Math.round(m.x)]; }""")
    assert r[0] == 0, ('il arrive au bout de son chemin', r)
    assert r[1] > 20, ('il ne traverse pas la personne arrêtée', r)
    j.fin()


def t_trottoir_acacias(nav):
    """Rue des Acacias : ce qu'on pose sur le trottoir se voit de la rue (aperçu, case du chantier, jardinière posée) ;
    en posant, Marco resté dans la salle ne flotte plus sur la façade."""
    from PIL import Image, ImageChops, ImageStat
    j = Partie(nav, '?direct&essai-quartier&olive&restaurant=trattoria&atelier')
    j.ferme_cartes()
    j.attend("rueFaceActive()", 30)
    j.js("() => { heros.x = 700; heros.y = SEUIL_RUE + 150; clients.length = 0; prochaineArrivee = 1e9; badauds.length = 0; prochainBadaud = 1e9; }")
    j.p.wait_for_timeout(1500)
    zone = lambda: j.js("(() => { const X = x => Math.round((x - cam.x) * zoom), Y = y => Math.round((y - cam.y) * zoom); return [X(590), Y(1770), X(690), Y(1846)]; })()")
    j.js("() => { heros.x = 760; heros.y = SEUIL_RUE + 150; }"); j.p.wait_for_timeout(300)
    j.capture('acacias-avant'); avant = Image.open(CAPTURES / 'acacias-avant.png').convert('RGB').crop(zone())
    j.js("() => { heros.x = 760; heros.y = 1300; }"); j.p.wait_for_timeout(300)
    assert j.js("() => { commencePose(CATALOGUE.find(i => i.id === 'jardiniere')); pose.x = 640; pose.y = SEUIL_RUE + 2; return poseValide() && bascule === 0; }"), 'on pose depuis la rue'
    j.p.wait_for_timeout(500); j.capture('acacias-pose')
    j.js("() => { valideePose(); finChantier(S.chantiers.at(-1)); heros.x = 760; heros.y = SEUIL_RUE + 150; bascule = 0; }")
    j.p.wait_for_timeout(1200); j.ferme_cartes(); j.p.wait_for_timeout(500)
    j.capture('acacias-apres'); apres = Image.open(CAPTURES / 'acacias-apres.png').convert('RGB').crop(zone())
    assert sum(ImageStat.Stat(ImageChops.difference(avant, apres)).mean) > 30, 'la jardinière se voit de la rue'


def t_sauvegarde(nav):
    """Sauvegarde contrôlée (repris de la branche de Muse, 17 déc.) : enveloppe + somme de contrôle, copie .bak qui reprend
    une sauvegarde abîmée, ancien format toujours lu, anciens codes MMC1 acceptés, ?neuf sans effet sur le jeu en ligne."""
    j = Partie(nav, '?direct&neuf')
    j.ferme_cartes()
    j.js("S.argent = 77; sauve(); S.argent = 88; sauve(); sansSauvegarde = true")   # plus de sauvegarde automatique : la .bak reste celle à 77
    env = j.js("JSON.parse(localStorage.getItem(cleRestaurant(RESTAURANT)))")
    assert env['v'] == 2 and env['data']['argent'] == 88 and env['checksum'], env.keys()
    assert j.js("deballeSauve(localStorage.getItem(cleRestaurant(RESTAURANT) + '.bak')).argent") == 77
    # sauvegarde abîmée (coupée en plein milieu) : mise de côté, la copie de secours reprend, le joueur est prévenu
    j.js("sansSauvegarde = true; const k = cleRestaurant(RESTAURANT), v = localStorage.getItem(k); localStorage.setItem(k, v.slice(0, v.length / 2))")
    j.p.goto(f'http://127.0.0.1:{PORT}/?direct'); j.attend("typeof S !== 'undefined' && !!IMG['fond-n1']")
    j.p.wait_for_timeout(600)
    assert j.js("S.argent") == 77, j.js("S.argent")
    assert j.js("Object.keys(localStorage).some(k => k.includes('.corrompu-'))"), 'la sauvegarde abîmée est gardée de côté'
    assert 'copie de secours' in j.js("document.getElementById('bandeau').textContent") or j.js("sauvegardeReparee")
    # ancien format (l'objet seul, avant le 17 déc.) : lu tel quel, puis réécrit dans l'enveloppe
    j.js("sansSauvegarde = true; const k = cleRestaurant(RESTAURANT), d = deballeSauve(localStorage.getItem(k)); d.argent = 55; localStorage.setItem(k, JSON.stringify(d)); localStorage.removeItem(k + '.bak')")
    j.p.goto(f'http://127.0.0.1:{PORT}/?direct'); j.attend("typeof S !== 'undefined' && !!IMG['fond-n1']")
    assert j.js("S.argent") == 55
    j.js("sauve()"); assert j.js("JSON.parse(localStorage.getItem(cleRestaurant(RESTAURANT))).v") == 2
    # un ancien code MMC1 se lit toujours
    assert j.js("(() => { const d = {}; for (const x of SUFFIXES_PARTIE) { const v = localStorage.getItem(cleDe(PARTIE) + x); if (v) d[x || '.'] = JSON.stringify(deballeSauve(v)); } return litCodePartie('MMC1:' + btoa(unescape(encodeURIComponent(JSON.stringify(d)))))['.'].length > 10; })()")
    j.fin()
    # le jeu en ligne (une autre adresse que 127.0.0.1) : ?neuf et ?atelier ne touchent plus à la partie
    ctx = nav.new_context(viewport={'width': 390, 'height': 844})
    ctx.route('http://pizzeria.test/**', lambda r: r.continue_(url=r.request.url.replace('http://pizzeria.test/', f'http://127.0.0.1:{PORT}/')))
    p = ctx.new_page(); erreurs = []; p.on('pageerror', lambda e: erreurs.append(str(e)))
    p.goto('http://pizzeria.test/?direct'); p.wait_for_function("typeof IMG !== 'undefined' && !!IMG['fond-n1']", timeout=20000)
    assert p.evaluate("location.hostname === 'pizzeria.test' && !MODE_DEV")
    p.evaluate("S.argent = 42; S.vus.c_intro = 1; sauve()")
    p.goto('http://pizzeria.test/?direct&neuf&atelier'); p.wait_for_function("typeof IMG !== 'undefined' && !!IMG['fond-n1']", timeout=20000)
    assert p.evaluate("S.argent") == 42, p.evaluate("S.argent")
    assert not erreurs, erreurs
    ctx.close()


def t_filet(nav):
    """Repris de la branche de Muse (17 déc.) : pause visible, confirmation des gros achats, pizza qui ne s'évapore plus,
    « une 2e table », une erreur de boucle qui ne fige plus le jeu."""
    j = Partie(nav, '?direct&neuf')
    j.ferme_cartes()
    # pause : le bouton fige l'heure et montre un voile ; toucher le voile relance
    j.p.click('#btn-pause')
    assert j.js("enPause && !document.getElementById('pause-voile').hidden")
    h1 = j.js("heureService"); j.p.wait_for_timeout(600); assert j.js("heureService") == h1, 'le temps tourne en pause'
    j.capture('filet-pause')
    j.p.click('#pause-voile'); assert not j.js("enPause") and j.js("document.getElementById('pause-voile').hidden")
    j.p.keyboard.press('p'); assert j.js("pauseManuelle"); j.p.keyboard.press('p'); assert not j.js("pauseManuelle")
    # gros achat (plus du quart de la caisse) : une carte dit ce qui restera ; « Pas encore » ne débite rien
    j.js("S.argent = 50; S.vus.encaisse = 1; ouvreCarnet(); achete(CATALOGUE.find(i => i.id === 'four2'))")
    assert 'quart de la caisse' in j.js("document.querySelector('#carte.ouverte p, #carte.ouverte .texte')?.textContent || document.querySelector('#carte').textContent")
    j.capture('filet-gros-achat')
    j.p.click("#carte button:has-text('Pas encore')"); j.p.wait_for_timeout(200)
    assert j.js("S.argent") == 50 and not j.js("a_('four2')") and j.js("carnetOuvert")
    j.js("fermeCarnet(); achete(CATALOGUE.find(i => i.id === 'four2'))")
    j.p.click("#carte button:has-text('Acheter')"); j.p.wait_for_timeout(200)
    assert j.js("a_('four2')") and j.js("S.argent") == 30, j.js("S.argent")
    # une serveuse qui tient une pizza que plus personne n'attend : elle la remet sur la passe
    j.js("() => { for (const c of clients) c.etat = 'sort'; FOUR.passe = []; engage('giulia', 'giulia'); const g = equipe.find(a => a.nom === 'giulia'); g.tient = { k: 'pizza', r: 'margherita' }; g.client = null; }")
    j.p.wait_for_timeout(400)
    assert j.js("FOUR.passe.some(p => p.r === 'margherita') || equipe.find(a => a.nom === 'giulia').tient?.k === 'pizza'"), 'la pizza a disparu'
    # l'envie compte les tables
    assert j.js("envieAchat(ENVIES.find(e => e.id === 'table'))?.txt.startsWith('une 2e table')"), j.js("envieAchat(ENVIES.find(e => e.id === 'table'))")
    # une erreur dans une image ne fige plus la boucle
    j.js("window.__casse = 1; const m = maj; maj = dt => { if (window.__casse) { window.__casse = 0; throw new Error('essai'); } m(dt); }; 0")
    j.p.wait_for_timeout(500); h2 = j.js("heureService"); j.p.wait_for_timeout(500)
    assert j.js("heureService") > h2, ('la boucle est morte', j.js("[enPause, pauseManuelle, carnetOuvert, !!pose, carteEl.className]"))
    j.erreurs = [e for e in j.erreurs if 'essai' not in e]
    j.fin()


def t_reglages(nav):
    """Réglages de l'accueil (son, vibrations) et code de partie : copier une partie, la reprendre dans un autre emplacement (bilan du 13 déc.)."""
    j = Partie(nav, '?neuf')
    j.p.locator('#accueil .partie').first.locator('button.jouer').click(force=True)
    j.attend("document.querySelector('#carte.ouverte')"); j.ferme_cartes()
    j.js("S.argent = 123; sauve()")
    j.p.goto(f'http://127.0.0.1:{PORT}/'); j.attend("document.querySelector('#accueil .reglages button')")
    son = j.p.locator('#accueil .reglages button').first
    assert son.inner_text() == 'Son : oui'
    son.click(force=True)
    assert j.p.locator('#accueil .reglages button').first.inner_text() == 'Son : non'
    assert j.js("JSON.parse(localStorage.getItem('pizzeria.reglages')).son === false")
    j.js("initSon()"); assert j.js("MAITRE.gain.value") == 0, 'son coupé : volume général à 0'
    # copier le code de la partie 1
    j.p.locator('#accueil .partie').first.locator('button.code').click(force=True)
    code = j.js("document.querySelector('#accueil .transfert textarea').value")
    assert code.startswith('MMC2:') and j.js("!document.querySelector('#accueil .transfert').hidden")
    j.capture('reglages-code')
    j.p.click('#accueil .transfert .annuler')
    # le reprendre dans l'emplacement 2
    j.p.locator('#accueil .partie').nth(1).locator('button.code').click(force=True)
    j.p.fill('#accueil .transfert textarea', 'n’importe quoi'); j.p.click('#accueil .transfert .ok')
    assert 'ne marche pas' in j.p.inner_text('#accueil .transfert p')
    j.p.fill('#accueil .transfert textarea', code[:-12]); j.p.click('#accueil .transfert .ok')   # code coupé : refusé
    assert 'ne marche pas' in j.p.inner_text('#accueil .transfert p')
    j.p.fill('#accueil .transfert textarea', code); j.p.click('#accueil .transfert .ok')
    j.p.wait_for_function("typeof S !== 'undefined' && S && PARTIE === 2", timeout=20000); j.p.wait_for_timeout(500)
    assert abs(j.js("S.argent") - 123) < .01, j.js("S.argent")
    assert j.js("REGLAGES.son === false"), 'le réglage suit le rechargement'
    j.fin()


def t_prix_bord(nav):
    """Repris de la branche de Muse (19 déc.) : le prix d'une pizza dit en francs et en conséquences dans le Carnet ;
    pastilles au bord de l'écran pour une pizza prête au four, un client pressé ou la file, quand ils sont hors champ."""
    j = Partie(nav, '?direct&neuf&tout')
    j.ferme_cartes()
    j.js("S.vus = {...S.vus, encaisse: 1, petri: 1, pate: 1, enfourne: 1, sortie: 1, servi: 1}; S.ouverture = 'fini'")
    j.js("ongletCarnet = 'carte'; ouvreCarnet()"); j.p.wait_for_timeout(300)
    t = j.js("document.querySelector('#carnet .effet-prix')?.textContent || ''")
    assert 'Marge' in t and 'normalement' in t, t
    j.js("changePrix('margherita', 1); rendCarnet()"); j.p.wait_for_timeout(200)
    t = j.js("document.querySelector('#carnet .effet-prix').textContent")
    assert '+ 0,50' in t and 'sur 10 clients' in t and 'de moins sur 100' in t, t
    j.capture('prix-carnet')
    j.js("fermeCarnet()")
    # Marco en bas de la salle, une pizza prête au four (hors champ) et un client pressé
    j.js("() => { heros.x = 540; heros.y = 1500; FOUR.dedans = [{ r: 'margherita', t: RECETTES.margherita.four + R.brule * .7 }]; }")
    j.p.wait_for_timeout(700)
    assert j.js("ciblesHorsChamp().some(c => c.pizza && c.urgent)"), j.js("ciblesHorsChamp()")
    assert j.js("pastillesVues") >= 1, ('pas de pastille', j.js("[cam.y, zoom, vh]"))
    j.capture('bord-pastille')
    j.js("() => { heros.x = 300; heros.y = 560; }"); j.p.wait_for_timeout(900)
    assert j.js("pastillesVues") == 0 or not j.js("ciblesHorsChamp().some(c => c.pizza)"), 'le four est à l\'écran : plus de pastille'
    j.fin()


def t_etoile(nav):
    """Chapitre 2 : l'envie de Marco vise l'étoile par un achat de déco précis ; l'étoile qui compte est la mieux notée des maisons (bilan du 13 déc.)."""
    j = Partie(nav, '?direct&neuf')
    j.ferme_cartes()
    j.js("S.vus = {...S.vus, encaisse: 1, petri: 1, pate: 1, enfourne: 1, sortie: 1, servi: 1}; S.ouverture = 'fini'; S.chapitre = 2; S.argent = 5")
    j.js("S.achats = {...S.achats, pizzaiolo: 1, giulia: 1, four2: 1}; S.meubles.push({type: 'table', x: 300, y: 900}, {type: 'table', x: 700, y: 900})")
    j.p.wait_for_timeout(700)
    t = j.js("document.getElementById('objectif').textContent")
    assert '★' in t and '2,5' in t and 'affiche' in t.lower(), t   # l'affiche : la plus d'étoile pour le prix
    j.p.click('#objectif'); j.attend("carnetOuvert && ongletCarnet === 'deco'", 5)
    j.capture('etoile-envie')
    j.js("fermeCarnet()")
    j.js("S.bonusRep = 1.7"); j.p.wait_for_timeout(700)
    assert '★' not in j.js("document.getElementById('objectif').textContent"), 'étoile atteinte : l’envie passe au prochain achat'
    assert j.js("repChapitre() >= ETOILE_CHAPITRE")


def t_saisons(nav):
    """Ellipses de saison : à chaque nouvelle partie, une carte « Juillet 1964 »… et le calendrier saute par semaines entières."""
    j = Partie(nav, '?direct&essai-quartier&saisons')
    j.ferme_cartes()
    assert j.js("partieHistoire() === 1 && dateDuJour().getMonth() === 5"), j.js("[partieHistoire(), dateTexte()]")
    # La Fornace inaugurée : le matin suivant, « Juillet 1964 », même jour de la semaine
    j.js("() => { S.jour = 10; S.chapitre = 2; nouveauJour(); }")
    j.attend("document.querySelector('#carte.ouverte.ellipse')", 5)
    assert j.js("document.querySelector('#carte h2').textContent") == 'Juillet 1964'
    assert j.js("partieHistoire() === 2 && S.jour === 11 && estJeudi() && dateDuJour().getDate() === 2"), j.js("[partieHistoire(), S.jour, dateTexte()]")
    j.capture('saisons-juillet'); j.ferme_cartes()
    assert 'juillet 1964' in j.js("dateTexte()")
    # le bal du 14 juillet tombe au bon jour de jeu
    assert j.js("dateDuJour(jourDate(6, 14)).getDate() === 14 && dateDuJour(jourDate(6, 14)).getMonth() === 6")
    # chapitre 3 : rien avant la carte « Fin de la première saison » (js/suite.js), ni avant 5 jours dans la partie, puis « Septembre 1964 »
    j.js("() => { S.chapitre = 3; S.jour += 4; nouveauJour(); }"); j.ferme_cartes()
    assert j.js("partieHistoire() === 2"), 'la partie 3 attend la fin de la première saison'
    j.js("() => { S.jour -= 4; suite().saison = true; nouveauJour(); }"); j.ferme_cartes()
    assert j.js("partieHistoire() === 2"), 'au moins 5 jours par partie'
    j.js("() => { S.jour += 4; nouveauJour(); }")
    j.attend("document.querySelector('#carte.ouverte.ellipse')", 5)
    assert j.js("document.querySelector('#carte h2').textContent") == 'Septembre 1964'
    assert j.js("partieHistoire() === 3 && dateDuJour().getDay() === dateDuJour(S.jour - 7).getDay()"), j.js("dateTexte()")
    j.ferme_cartes()
    # les samedis de loyer restent des samedis
    assert j.js("[6, 13, 20, 27].every(k => dateDuJour(S.jour + ((k - S.jour) % 7 + 7) % 7).getDay() === 6)")
    # l'histoire ouvre une partie elle-même (js/suite.js) : Décembre, les guirlandes de Noël
    j.js("() => { ouvrePartie(5); nouveauJour(); }")
    j.attend("document.querySelector('#carte.ouverte.ellipse')", 5)
    assert j.js("document.querySelector('#carte h2').textContent") == 'Décembre 1964'
    j.capture('saisons-decembre'); j.ferme_cartes()
    j.attend("document.getElementById('horloge').textContent.includes('déc.')", 5)
    assert j.js("partieHistoire() === 5 && decorDeSaison() === 'guirlande'"), j.js("[partieHistoire(), decorDeSaison(), dateTexte()]")
    assert j.js("COMMUNS.includes('saison')"), 'la date est commune aux deux maisons'
    j.fin()
    # une partie d'essai se place sans carte là où elle en est
    j = Partie(nav, '?direct&essai-quartier')
    j.ferme_cartes()
    j.js("() => { S.chapitre = 4; suite().saison = true; delete S.saison; nouveauJour(); }")
    j.p.wait_for_timeout(300)
    assert j.js("partieHistoire() === 4 && S.saison.decalage === 0 && !document.querySelector('#carte.ouverte.ellipse')"), j.js("S.saison")
    j.fin()



def t_coherence(nav):
    """Retours de Samuel du 13 déc. : la pluie dont on parle est celle qu'on voit, les tables citées existent,
    le car de touristes amène du monde (et des parts à emporter), Madame Rose vend basilic et bouquets."""
    j = Partie(nav, '?direct&essai-quartier')
    j.ferme_cartes()
    # un jour d'averses annoncées, sans averse en cours : personne ne dit qu'il pleut
    pluie = j.js("""() => { let jour = 1; while (meteoDuJour(jour) !== 'pluie') jour++; S.jour = jour; heureService = 12 * 60;
      const avant = meteoVisible(); lanceEvt('pluie'); const pendant = meteoVisible(); return [avant, pendant, poidsEvt('pluie')]; }""")
    assert pluie == ['gris', 'pluie', 5], pluie
    assert j.js("() => { S.jour = 1; let j = 1; while (meteoDuJour(j) !== 'soleil') j++; S.jour = j; finAverse = -1e9; EVT = null; heureService = 21 * 60; return meteoVisible() === null; }")
    # les répliques de service parlent des tables qui existent
    salle = j.js("""() => { heureService = 12 * 60; const t = TABLES[0], p = t.places[0];
      p.client = { etat: 'attend', commande: 'margherita', attente: 0 }; const l = motsSalle('serveuse'); p.client = null;
      return { n: TABLES.length, l, vide: motsSalle('serveuse') }; }""")
    assert salle['l'] and all('pain' not in x for x in salle['l']), salle
    if salle['n'] == 1: assert any(x.startswith('La table attend sa Margherita') for x in salle['l']), salle
    assert all(x.split()[1] in ('table', 'tables') or not x.startswith('La ') or int(x.split()[1]) <= salle['n'] for x in salle['l'] + salle['vide'] if x.startswith('La ')), salle
    # pas de redite : dix répliques tirées d'une liste de six ne se répètent pas deux fois d'affilée
    assert j.js("() => { const l = ['a','b','c','d','e','f'], v = []; for (let i = 0; i < 12; i++) v.push(replique(l)); return v.slice(0, 6).length === new Set(v.slice(0, 6)).size; }")
    # le car de touristes : pas après 20 h 30, et une salle pleine vend des parts à emporter
    assert j.js("() => { heureService = 21 * 60; return !EVENEMENTS.touristes.ok(); }")
    car = j.js("""() => { heureService = 12 * 60; EVT = null; for (const k of Object.keys(reserve())) reserve()[k].maison = 40;
      for (const t of TABLES) for (const p of t.places) p.client ||= { etat: 'mange', commande: 'margherita' };
      lanceEvt('touristes'); const avant = S.argent; for (let i = 0; i < 6; i++) partAEmporter(EVT);
      const r = { parts: EVT.parts, gain: S.argent - avant, mod: MOD.arrivee }; finEvt(); return r; }""")
    assert car['parts'] == 6 and abs(car['gain'] - 6) < .01 and car['mod'] == 3, car
    # Madame Rose : le basilic va dans la réserve, les bouquets sur les tables (réputation)
    rose = j.js("""() => { for (const t of TABLES) for (const p of t.places) if (p.client && !p.client.x) p.client = null;
      S.argent = 50; S.fleuriste = null; const leg = reserve().legumes.maison, rep = reputation();
      ouvreFleuriste(); return { leg, rep, choix: [...document.querySelectorAll('#carte.ouverte .boutons button')].map(b => b.textContent) }; }""")
    assert len(rose['choix']) == 3, rose
    j.p.click('#carte.ouverte .boutons button >> nth=0'); j.p.wait_for_timeout(300)
    assert j.js("() => reserve().legumes.maison") == rose['leg'] + 6
    assert j.js("() => !offreFleuriste()")
    j.js("() => { S.fleuriste = null; ouvreFleuriste(); }")
    j.p.click('#carte.ouverte .boutons button >> nth=1'); j.p.wait_for_timeout(300)
    assert j.js("() => fleursFraiches() && S.fleurs === S.jour + 2")
    assert abs(j.js("() => reputation()") - rose['rep'] - .1) < .001
    j.js("() => { heros.x = TABLES[0].x; heros.y = TABLES[0].y + 120; }")
    j.p.wait_for_timeout(600); j.capture('coherence-bouquets')
    j.fin()


def jusqua_carte(j, js_cond, secondes=5):
    """Ferme les cartes d'une seule touche (ellipses de saison…) jusqu'à celle qu'on attend."""
    for _ in range(int(secondes * 4)):
        if j.js(js_cond): return
        if j.js("!!document.querySelector('#carte.ouverte') && document.querySelectorAll('#carte.ouverte .boutons button').length === 1"):
            j.p.click('#carte.ouverte .boutons button')
        j.p.wait_for_timeout(250)
    assert j.js(js_cond), j.js("document.querySelector('#carte.ouverte h2')?.textContent")


def t_suite(nav):
    """La suite de l'histoire (js/suite.js) : Giulia par l'histoire, la bague par mandats, la fin de saison sans la Mamma,
    le triporteur, l'épicerie de Giuseppe, les Boulevards et les fins."""
    j = Partie(nav, '?direct&neuf&vitesse=4')
    j.ferme_cartes()
    j.js("S.vus = {...S.vus, encaisse: 1, petri: 1, pate: 1, enfourne: 1, sortie: 1, servi: 1}; S.ouverture = 'fini'; S.argent = 40")
    # jour 2 : Giulia frappe d'elle-même
    j.js("S.quartierDebloque = true; nouveauJour()")
    jusqua_carte(j, "document.querySelector('#carte.ouverte h2')?.textContent.includes('jeune femme')")
    j.capture('suite-giulia')
    j.p.click("#carte button:has-text('engager')"); j.ferme_cartes()
    assert j.js("S.achats.giulia === 1 && equipe.some(a => a.nom === 'giulia')"), 'Giulia engagée sans frais'
    assert j.js("S.argent") == 40
    # dimanche 7 : la bague devient une dette ; dimanche 14 : un mandat
    j.js("S.fil = {enveloppe: 'cachee', pardessus: 'porte'}; S.jour = 6; nouveauJour()")
    assert 'bague' in j.js("document.querySelector('#carte.ouverte h2')?.textContent || ''").lower()
    j.ferme_cartes()
    assert j.js("S.fil.dette") == 300
    j.js("S.argent = 200; S.jour = 13; nouveauJour()")
    j.attend("document.querySelector('#carte.ouverte')", 5)
    j.p.click("#carte button:has-text('100')"); j.ferme_cartes()
    assert j.js("S.fil.dette === 200 && S.argent === 100"), j.js("[S.fil.dette, S.argent]")
    # la fin de la première saison : un dimanche au chapitre 3, La Fornace ouverte, sans la Mamma
    j.js("S.chapitre = 3; S.fornace = {etape: 'ouverte'}; S.jour = 20; nouveauJour()")
    jusqua_carte(j, "document.querySelector('#carte.ouverte h2')?.textContent === 'Ce qui est à lui'")
    t = j.js("document.querySelector('#carte p').textContent")
    assert 'train' not in t and '200' in t, t
    assert j.js("!fileCartes.some(f => f.id === 'suiteTri')"), 'le triporteur attend le lendemain de la fin de saison'
    # la bague d'un coup quand la caisse le permet (parcours du 17 déc. : sinon jamais rachetée avant les Boulevards)
    assert j.js("(() => { const a = S.argent; S.argent = 500; const t = choixMandats().map(b => b.txt); S.argent = a; return t; })()")[-2].startswith('Tout racheter')
    j.capture('suite-saison'); j.ferme_cartes()
    assert j.js("partieDeLaSuite()") == 3
    # partie 3 : le triporteur, les livraisons au cahier
    j.js("S.argent = 150; S.achats.toni = 1; S.equipe.toni = 'toni'; nouveauJour()")
    jusqua_carte(j, "document.querySelector('#carte.ouverte h2')?.textContent.includes('triporteur')")
    j.capture('suite-triporteur')
    j.p.click("#carte button:has-text('Lulu')"); j.ferme_cartes()
    assert j.js("S.suite.tri.etape") == 'achete'
    j.js("nouveauJour(); recettesSuite()")
    assert any('livraison' in l for l in j.js("lignesSuite()")), j.js("lignesSuite()")
    j.js("S.suite.tri.jours = 5; S.serieSalaires = 5")
    assert j.js("suitePrete(3)")
    # partie 4 : l'épicerie de Giuseppe
    j.ferme_cartes(); j.js("S.suite.tri.paquets = 'non'; S.suite.pere = 'goute'; S.chapitre = 4; S.argent = 500; S.jour = 23; nouveauJour()")
    jusqua_carte(j, "document.querySelector('#carte.ouverte h2')?.textContent.includes('Giuseppe')")
    j.p.click("#carte button:has-text('Reprendre')"); j.ferme_cartes()
    j.js("nouveauJour()"); jusqua_carte(j, "document.querySelector('#carte.ouverte h2')?.textContent.includes('fournisseurs')")
    j.p.click("#carte button:has-text('Avec factures')"); j.ferme_cartes()
    assert j.js("S.suite.epi.etape === 'reprise' && S.suite.epi.factures === 'avec'")
    # partie 5 : les Boulevards, la table de famille (bague rachetée, Giulia proche)
    j.js("S.suite.epi.rivaux = 'non'; S.chapitre = 5; S.fil.dette = 0; S.giulia = {...etatGiulia(), pas: 6}; S.jour = 29; nouveauJour()")
    jusqua_carte(j, "document.querySelector('#carte.ouverte h2')?.textContent.includes('Delorme')")
    j.p.click("#carte button:has-text('Économiser')"); j.ferme_cartes()
    j.js("S.suite.bd.associe = 'non'; S.argent = 1300; nouveauJour()")
    jusqua_carte(j, "document.querySelector('#carte.ouverte h2')?.textContent === 'Signer le bail'")
    j.p.click("#carte button:has-text('Signer')"); j.ferme_cartes()
    j.js("nouveauJour(); nouveauJour()")
    jusqua_carte(j, "document.querySelector('#carte.ouverte h2')?.textContent === 'La table de famille'")
    t = j.js("document.querySelector('#carte p').textContent")
    assert 'bague' in t and 'Turinois' in t, t
    j.capture('suite-table')
    # l'écran de fin (choix de Samuel, 17 déc.) : le récit des choix, les chiffres, les fins découvertes
    j.p.click("#carte.ouverte button:has-text('La fin')"); j.p.wait_for_timeout(300)
    assert j.js("document.querySelector('#carte.ouverte h2')?.textContent") == 'La table de famille'
    t = j.js("document.querySelector('#carte .extra.fin').innerText")
    assert 'Fins découvertes : 1 sur 4' in t and 'bague' in t and 'Turinois' in t and 'clients servis' in t, t
    assert j.js("[...document.querySelectorAll('#carte .boutons button')].map(b => b.textContent)") == ['Continuer à jouer', 'Nouvelle partie']
    j.capture('suite-fin-ecran'); j.ferme_cartes()
    assert j.js("S.suite.fin") == 'table'
    assert 'Fin : La table de famille' in j.js("(sauve(), resumePartie(PARTIE))"), j.js("resumePartie(PARTIE)")
    j.fin()
    # le patron des Boulevards : l'associé de Nino
    j = Partie(nav, '?direct&neuf')
    j.ferme_cartes()
    j.js("S.vus = {...S.vus, encaisse: 1}; S.ouverture = 'fini'; S.quartierDebloque = true; S.fil = {finVue: true, lettres: 4, dette: 100}; S.fornace = {etape: 'ouverte'}; S.histoireMarco = {scene: 'fin', issue: 'pacte'}; S.chapitre = 5; S.achats.giulia = 1; S.equipe = {giulia: 'giulia'}; S.suite = {giulia: 'engagee', saison: 1, tri: {etape: 'achete', jour: 1, jours: 9, paquets: 'oui', de: 'nino'}, pere: 'froid', epi: {etape: 'reprise', jour: 2, jours: 9, factures: 'sans', rivaux: 'oui', caisses: 'tu'}, bd: {etape: 'signe', jourSigne: 1, associe: 'oui'}}; S.jour = 3; nouveauJour()")
    jusqua_carte(j, "document.querySelector('#carte.ouverte h2')?.textContent === 'Le patron des Boulevards'")
    j.capture('suite-patron'); j.ferme_cartes()
    assert j.js("S.suite.fin === 'patron' && !giuliaEngagee()")
    j.js("S.jour = 5; recettesSuite()")
    assert any('associé' in l for l in j.js("lignesSuite()"))
    j.fin()
    # la petite maison : rester dans le quartier, le mariage du dimanche
    j = Partie(nav, '?direct&neuf')
    j.ferme_cartes()
    j.js("S.vus = {...S.vus, encaisse: 1}; S.ouverture = 'fini'; S.quartierDebloque = true; S.fil = {finVue: true, lettres: 4, dette: 0}; S.fornace = {etape: 'ouverte'}; S.chapitre = 5; S.achats.giulia = 1; S.equipe = {giulia: 'giulia'}; S.giulia = {...etatGiulia(), pas: 7}; S.suite = {giulia: 'engagee', saison: 1, tri: {etape: 'achete', jour: 1, jours: 9, paquets: 'non'}, epi: {etape: 'reprise', jour: 2, jours: 9, factures: 'avec', rivaux: 'non'}, bd: {etape: 'reste', jourReste: 3}}; S.jour = 6; nouveauJour()")
    jusqua_carte(j, "document.querySelector('#carte.ouverte h2')?.textContent === 'La petite maison'")
    assert 'mariage' in j.js("document.querySelector('#carte p').textContent")
    j.capture('suite-petite'); j.fin()

def t_avis(nav):
    """L'avis des clients : une attente courte ne coûte rien, une longue attente et un client fâché font baisser l'étoile ; la note est lissée."""
    j = Partie(nav, '?direct&neuf')
    j.ferme_cartes()
    r = j.js("""(() => { S.noteAccueil = 0; const vite = { attente: .1 * R.patienceTable, tf: 0 };
      for (let i = 0; i < 40; i++) noteClient(vite, false);
      const apresVite = S.noteAccueil, r0 = reputation();
      noteClient({ attente: R.patienceTable, tf: 0 }, true);
      const unFache = apresVite - S.noteAccueil;
      for (let i = 0; i < 40; i++) noteClient({ attente: .9 * R.patienceTable, tf: 0 }, false);
      return { apresVite, unFache, lent: S.noteAccueil, r0 }; })()""")
    assert r['apresVite'] > .13, ('une attente courte ne coûte rien', r)
    assert 0 < r['unFache'] < .05, ('un client fâché pèse, sans tout effacer', r)
    assert r['lent'] < 0, ('une vraie attente fait baisser l\'étoile', r)


def t_fiche(nav):
    """Toucher un employé ouvre sa fiche (caractère, état, moral) ; les quatre phrases ont un effet ; Bavarder fait parler Giulia."""
    j = Partie(nav, '?direct&essai-quartier')
    j.ferme_cartes(); j.attend("equipe.some(a => a.nom === 'giulia')", 15); j.p.wait_for_timeout(600)
    pos = j.js("""() => { const g = equipe.find(a => a.nom === 'giulia'); heros.x = g.x - 160; heros.y = g.y;
      return [(g.x - cam.x) * zoom, (g.y - 80 - cam.y) * zoom]; }""")
    j.p.wait_for_timeout(200)
    pos = j.js("() => { const g = equipe.find(a => a.nom === 'giulia'); return [(g.x - cam.x) * zoom, (g.y - 80 - cam.y) * zoom]; }")
    j.p.mouse.click(pos[0], pos[1])
    j.attend("!document.querySelector('#fiche').hidden", 3)
    assert j.js("document.querySelector('#fiche h3').textContent") == 'Giulia'
    assert 'Vespa' in j.js("document.querySelector('#fiche .caractere').textContent")
    assert j.js("document.querySelector('#fiche .etat').textContent"), 'pas d’état'
    assert j.js("document.querySelectorAll('#fiche .phrases button').length") == 4
    j.capture('fiche-giulia')
    # Féliciter : le moral monte, Marco et Giulia se répondent en bulles, puis il faut attendre
    j.p.click('#fiche .phrases button[data-id="felicite"]')
    r = j.js("() => [moralDe('giulia'), bullesEquipe.length, document.querySelector('#fiche .phrases button').disabled]")
    assert r == [7, 2, True], r
    j.p.wait_for_timeout(2800); j.capture('fiche-bulles')
    # une seconde fois le même jour : plus d'effet
    j.js("() => { const g = equipe.find(a => a.nom === 'giulia'); g.dernierMot = -999; }")
    j.p.wait_for_timeout(500)
    j.p.click('#fiche .phrases button[data-id="felicite"]')
    assert j.js("moralDe('giulia')") == 7
    # Recadrer : plus de distraction pendant deux minutes, le moral baisse
    j.js("() => { const g = equipe.find(a => a.nom === 'giulia'); g.dernierMot = -999; }"); j.p.wait_for_timeout(500)
    j.p.click('#fiche .phrases button[data-id="recadre"]')
    r = j.js("() => { const g = equipe.find(a => a.nom === 'giulia'); return [moralDe('giulia'), facteurDistrait(g), entrain(g) > 1]; }")
    assert r == [5, 0, True], r
    # Bavarder au calme : Giulia parle (ses fils avancent par ligneGiulia)
    e0 = j.js("() => { heureService = 15 * 60; const g = equipe.find(a => a.nom === 'giulia'); g.dernierMot = -999; return etatGiulia().echanges; }")
    j.p.wait_for_timeout(500)
    if j.js("momentParole()") == 'service': j.js("() => { S.moments = null; }")
    j.p.click('#fiche .phrases button[data-id="bavarde"]')
    assert j.js("etatGiulia().echanges") >= e0 + (1 if j.js("momentParole()") != 'service' else 0)
    # le matin suivant, le moral revient vers le neutre
    assert j.js("() => { S.moral.giulia = 9; matinMoral(); return S.moral.giulia; }") == 8
    # la croix ferme ; toucher ailleurs ferme aussi
    j.p.click('#fiche .fermer'); assert j.js("document.querySelector('#fiche').hidden")
    j.p.mouse.click(pos[0], pos[1]); j.attend("!document.querySelector('#fiche').hidden", 3)
    j.p.mouse.click(20, 400); assert j.js("document.querySelector('#fiche').hidden")
def t_soir_13dec(nav):
    """Retours du test du 13 déc. au soir : la pizza de la serveuse ne disparaît plus, pas de car de touristes en fin de service
    et un car remplit la salle, embauche de nuit pour le lendemain, pots de la rue des Acacias."""
    j = Partie(nav, '?direct&neuf')
    j.ferme_cartes()
    # la serveuse tenait la pizza d'un client que Marco a servi avant elle : elle la rapporte sur la passe
    r = j.js("""(() => { S.vus.encaisse = 1; heureService = 12 * 60; clients = []; FILE.length = 0; const g = embauche('giulia');
      S.achats.giulia = 1; (S.equipe ||= {}).giulia = 'giulia';
      const k = carteActive()[0], c = { nom: 'x', etat: 'attend', commande: k, attente: 0, place: { table: TABLES[0] || { x: 400, y: 1200 } } };
      clients.push(c); g.tient = { k: 'pizza', r: k }; reserveCommande(c, g);
      sert(c, heros); clients = clients.filter(x => x !== c);
      const avant = FOUR.passe.length;
      for (let i = 0; i < 400 && g.tient; i++) { ia(g, 1 / 30); travaille(g, 1 / 30); }
      return { tient: !!g.tient, passe: FOUR.passe.length - avant }; })()""")
    assert not r['tient'] and r['passe'] == 1, ('la pizza retourne sur la passe', r)
    # le car de touristes : jamais dans la dernière heure ; il remplit toutes les places libres d'un coup
    j.js("() => { FOUR.passe = []; equipe = []; clients = []; heureService = 21 * 60 + 15; }")
    assert not j.js("EVENEMENTS.touristes.ok()"), 'pas de car à 21 h 15'
    r = j.js("""(() => { heureService = 19 * 60; S.stock && 0; const libres = TABLES.flatMap(placesJeudi).length;
      const ok = EVENEMENTS.touristes.ok(); const avant = clients.length; lanceEvt('touristes');
      return { ok, libres, venus: clients.length - avant, touristes: clients.filter(c => c.touriste).length }; })()""")
    assert r['ok'] and r['libres'] >= 1 and r['venus'] == min(r['libres'], 6) and r['touristes'] == r['venus'], r
    # embauché la nuit : il vient le lendemain matin
    j.js("() => { finEvt(); clients = []; soir = { etape: 'nuit', t: 0 }; heureService = 23 * 60; }")
    j.js("prendPoste('enzo', () => embauche('enzo'))")
    assert not j.js("equipe.some(a => a.nom === 'enzo')"), 'pas au travail la nuit'
    j.js("() => { soir = null; heureService = 12 * 60; }")
    j.fin()
    # dans la rue des Acacias
    j = Partie(nav, '?direct&essai-quartier&olive&restaurant=trattoria')
    j.ferme_cartes()
    j.attend("rueFaceActive()", 30)
    # dans la rue des Acacias, Marco ne monte plus jusqu'au pied de la façade hors de la porte (pots de fleurs)
    j.js("() => { heros.x = -667; heros.y = SEUIL_RUE + 60; for (let i = 0; i < 30; i++) bougeMarco(0, -12); }")
    assert j.js("heros.y >= SEUIL_RUE + MARGE_FACADE - .1"), j.js("heros.y - SEUIL_RUE")
    j.fin()


def t_retours_17dec(nav):
    """Retours de Samuel du 13 déc. (fil du 17 déc.) : commis de retour de course, passe-plat de la cuisine agrandie, une serveuse
    par pizza, rassemblement face à Marco, pizzas restantes données à l'équipe, compteurs du chapitre 2, répliques accordées
    et salle réelle, toucher un meuble."""
    j = Partie(nav, '?direct&neuf')
    j.ferme_cartes()
    # le commis part par la porte, revient et reprend son poste (il restait planté à la porte)
    j.js("() => { S.vus.encaisse = 1; heureService = 12 * 60; S.argent = 500; engage('toni', 'toni'); }")
    j.p.wait_for_timeout(1200)
    assert j.js("() => courseUrgence('farine')")
    assert j.js("() => clients.some(c => c.employe && c.nom === 'toni')"), 'on ne le voit pas sortir'
    j.js("() => { S.urgence.reste = .05; }")
    j.attend("equipe.some(a => a.nom === 'toni' && a.poste === 'plan')", 15)
    # cuisine agrandie : la planche du passe-plat est un meuble, on ne la traverse plus
    j.js("() => { S.achats.cloison = 1; S.achats.cuisine2 = 1; S.achats.serveuse2 = 1; rebatir(); }")
    assert j.js("() => !libre(COMPTOIR_PASSE.x, COMPTOIR_PASSE.y) && !libre(COMPTOIR_PASSE.x - 60, COMPTOIR_PASSE.y - 20)")
    # deux serveuses, une pizza sur la passe : une seule y va
    j.js("() => { for (const n of ['giulia', 'lucia']) if (!equipe.some(a => a.nom === n)) engage(n, n); }")
    j.attend("clients.some(c => c.etat === 'attend')", 25)
    j.js("() => { const c = clients.find(c => c.etat === 'attend'); FOUR.passe.push({ r: c.commande, t: 0 }); }")
    j.p.wait_for_timeout(500)
    assert j.js("() => equipe.filter(a => metier(a) === 'serveuse' && (a.poste === 'passe' || a.client)).length") == 1
    # le prix au chapitre 2 : en francs, avec un exemple
    assert '2,50 F et 3,50 F' in j.js("CARTES.sys_prix.texte")
    # les clients servis aujourd'hui comptent tout de suite pour le chapitre 2
    assert j.js("() => { S.servisTotal = 10; journee().servis = 7; return servisCumul(); }") == 17
    # répliques accordées : une dame, un ouvrier, une jeune fille sans le sou, une cliente fâchée
    r = j.js("() => [pour({ nom: 'dame' }, REPONSES_SERVICE), pour({ nom: 'ouvrier' }, REPONSES_SERVICE), pour({ nom: 'jeunefemme' }, MOTS_MARCO), texteSansSou({ nom: 'lyceenne' }).titre, texteFache({ nom: 'mamie' }).titre, pour({ nom: 'mamie' }, HABITUES)]")
    assert 'Je suis bien installée ici.' in r[0] and 'Je suis bien installé ici.' in r[1]
    assert any('mademoiselle' in l for l in r[2]) and r[3] == 'Elle n’a pas un sou' and r[4] == 'Une cliente est partie'
    assert not any('femme va jaser' in l for l in r[5]), 'une dame ne parle pas de « sa femme »'
    # toucher la caisse : Marco y va tout seul
    j.js("() => { heros.x = 470; heros.y = 1250; }"); j.p.wait_for_timeout(400)
    pos = j.js("() => [(CAISSE.x - cam.x) * zoom, (CAISSE.y - 60 - cam.y) * zoom]")
    j.p.mouse.click(pos[0], pos[1])
    j.attend("zoneDe(heros) === 'caisse' && !allerA", 6)
    j.capture('retours-toucher')
    # le soir : l'équipe se met face à Marco (il regarde vers le haut), et reçoit les pizzas qui restent
    j.js("() => { clients = []; FILE.length = 0; FOUR.passe.push({ r: 'margherita', t: 0 }, { r: 'margherita', t: 0 }); heros.x = 520; heros.y = 1150; heros.dir = 4; heureService = 22 * 60 + 1; }")
    j.attend("soir && soir.etape === 'rassemble'", 5)
    r = j.js("() => [...soir.places.values()].map(p => p.y - soir.centre.y)")
    assert all(y < 0 for y in r), ('ils doivent être devant lui, du côté où il regarde', r)
    j.attend("journee().partagees >= 2", 5)
    assert j.js("moralDe('giulia')") == 6, j.js("[journee().partagees, moralDe('giulia'), S.moral]")
    j.p.wait_for_timeout(1500); j.capture('retours-soir')
    j.attend("CARTES.bilan && /pizzas restaient/.test(CARTES.bilan.texte)", 15)
    j.fin()
    j = Partie(nav, '?direct&essai-quartier')
    j.ferme_cartes()
    # la salle réelle (deux tables) : deux dames à une table, un vieux monsieur à l'autre
    r = j.js("""() => { const ts = [...TABLES].sort((a, b) => a.y - b.y); clients = []; for (const t of TABLES) for (const p of t.places) p.client = null;
      ts[0].places[0].client = { nom: 'dame', etat: 'attend', commande: 'margherita', attente: 0 }; ts[0].places[1].client = { nom: 'bourgeoise', etat: 'attend', commande: 'margherita', attente: 0 };
      ts.at(-1).places[0].client = { nom: 'monsieur', etat: 'mange', commande: 'margherita' };
      const l = motsSalle('serveuse'); for (const t of TABLES) for (const p of t.places) p.client = null; return [l, ts.map(zoneTable)]; }""")
    assert any(l.startswith('Les deux dames') for l in r[0]) and any('vieux monsieur' in l for l in r[0]), r[0][:6]
    assert not any(' à les ' in l or 'la 3 ' in l for l in r[0])
    j.fin()

def t_coince(nav):
    """Employé coincé (19 déc.) : chemin annulé ou but injoignable, il réessaie ; sans progrès, il repart par un autre chemin."""
    j = Partie(nav, '?direct&essai-quartier&olive&restaurant=trattoria&vitesse=3')
    j.ferme_cartes()
    # régression : cibleK déjà posé et chemin annulé (rassemblement du soir) -> il doit repartir, pas rester planté
    r = j.js("""() => { const a = equipe[0] || heros; const but = { x: 700, y: 1500 };
      Object.assign(a, { x: 300, y: 1500, chemin: null, cibleK: Math.round(but.x) + ',' + Math.round(but.y), bloc: undefined });
      let arrive = false; for (let i = 0; i < 600 && !arrive; i++) arrive = va(a, but, 1 / 30);
      return { arrive, x: Math.round(a.x), y: Math.round(a.y) }; }""")
    assert r['arrive'], r
    # autre chemin : le disque interdit est contourné, sans lui le trajet est direct
    r = j.js("""() => { const a = { x: 300, y: 1500 }, b = { x: 900, y: 1500 }, evite = { x: 600, y: 1500, r: 90 };
      const direct = trajet(a, b, true), detour = trajet(a, b, true, evite);
      const loin = p => Math.hypot(p.x - evite.x, p.y - evite.y);
      return { direct: direct.length, detour: detour && detour.length, minDetour: detour && Math.min(...detour.slice(0, -1).map(loin)) }; }""")
    assert r['direct'] == 1 and r['detour'] > 1 and r['minDetour'] >= 80, r
    # sans progrès (on le replace sans cesse) : un essai de détour est compté, puis il arrive quand on le laisse
    r = j.js("""() => { const a = equipe[0] || heros; const but = { x: 900, y: 1500 };
      Object.assign(a, { x: 300, y: 1500, chemin: null, cibleK: null, bloc: undefined });
      for (let i = 0; i < 200; i++) { va(a, but, 1 / 30); a.x = 300; a.y = 1500; }
      const essais = a.bloc.essais + (a.bloc.repos > 0 ? 3 : 0);
      let arrive = false; for (let i = 0; i < 900 && !arrive; i++) arrive = va(a, but, 1 / 30);
      return { essais, arrive }; }""")
    assert r['essais'] >= 1 and r['arrive'], r
    j.fin()


def t_assistance(nav):
    """Option Assistance (19 déc.) : activée par défaut, coupée elle éteint alertes et pastilles, persistée, guidage intact."""
    j = Partie(nav, '?neuf')
    boutons = j.js("[...document.querySelectorAll('#accueil .reglages button')].map(b => b.textContent)")
    assert 'Assistance : oui' in boutons, boutons
    j.p.click("#accueil .reglages button:has-text('Assistance')")
    assert j.js("JSON.parse(localStorage.getItem('pizzeria.reglages')).assistance === false")
    j.p.reload(); j.attend("document.querySelector('#accueil .reglages button')", 10)
    assert 'Assistance : non' in j.js("[...document.querySelectorAll('#accueil .reglages button')].map(b => b.textContent)")
    j.js("regle('assistance', true)")
    j.p.locator('#accueil .partie').first.locator('button.jouer').click(force=True)
    j.attend("document.querySelector('#carte.ouverte')"); j.ferme_cartes()
    # conditions d'alerte + pastille : réserve basse, paye impossible, pizza prête hors champ
    j.js("""() => { S.vus.encaisse = 1; S.chapitre = 2; S.jour = 10; S.systemes = { courses: 1 }; S.argent = 0; heureService = 720; reserve().farine = { maison: 0, italie: 0 };
      FOUR.dedans.push({ r: 'margherita', t: RECETTES.margherita.four + 1 }); Object.assign(heros, { x: 120, y: 1700 }); }""")
    j.p.wait_for_timeout(600)
    assert j.js("alertesDuMoment().length > 0 && ciblesHorsChamp().length > 0"), 'assistance activée : alertes et pastilles'
    j.js("regle('assistance', false)"); j.p.wait_for_timeout(600)
    assert j.js("alertesDuMoment().length === 0 && ciblesHorsChamp().length === 0 && pastillesVues === 0"), 'assistance coupée : plus rien'
    assert j.js("!!document.getElementById('objectif').textContent"), 'le guidage/envie reste'
    j.js("regle('assistance', true)"); j.p.wait_for_timeout(600)
    assert j.js("alertesDuMoment().length > 0"), 'assistance rallumée : les alertes reviennent'
    j.fin()


def t_bilan_quatre(nav):
    """Bilan du soir en 4 temps (19 déc.) : quatre cartes, argent pris une seule fois, rechargement sans double paye."""
    j = Partie(nav, '?direct&neuf&vitesse=4')
    j.ferme_cartes()
    j.js("S.vus.encaisse = 1; S.argent = 100; heureService = 1319.5")
    j.attend("!momentDuJour()", 10)
    j.js("clients.length = 0")
    titres, texte = j.lit_bilan()
    assert titres == ['La journée', 'La paye et les dettes', 'Les comptes', 'Le mot du soir'], titres
    assert 'Demain : ' in texte.splitlines()[-1] and 'Personne à payer' in texte, texte
    argent = j.js("S.argent")
    assert j.js("S.bilanFait === journee().jour"), 'bilanFait posé dès le calcul'
    j.p.goto(f'http://127.0.0.1:{PORT}/?direct'); j.attend("typeof S !== 'undefined' && !!IMG['fond-n1']", 20); j.p.wait_for_timeout(800)   # sans ?neuf : la sauvegarde doit être relue
    assert j.js("S.argent") == argent, 'rechargement pendant le bilan : pas de double paye'
    j.fin()


def t_histoire_sprites(nav):
    """Personnages d'histoire (19 déc.) : planches 8 directions branchées, Giuseppe et Rose marchent, Lefèvre/Pujol leurs portraits."""
    j = Partie(nav, '?direct&essai-quartier&vitesse=3')
    j.ferme_cartes()
    j.attend("quartierPret() && ['giuseppe','nino','pardessus','lefevre','rose','pujol'].every(n => IMG[n] && META.persos[n].rows === 8 && META.persos[n].cols === 4)", 20)
    assert j.js("LEFEVRE === 'lefevre' && PUJOL === 'pujol' && COMMERCES.find(c => c.nom === 'La fleuriste').perso === 'rose'")
    # Giuseppe patrouille devant sa boutique : il bouge vraiment, avec des cadres de marche
    j.js("Object.assign(heros, {x: 400, y: 2000})")
    x0 = j.js("quartier && COMMERCES.length && (() => { const v = quartier.cible({x: 2345, y: 1886}); return v ? v.x : null; })()")
    j.p.wait_for_timeout(2500)
    bouge = j.js("(() => { const v = quartier.cible({x: 2345, y: 1886}); return v && (v.bouge || Math.abs(v.x - 2345) > 4); })()")
    assert bouge, 'Giuseppe marche devant sa boutique'
    j.capture('histoire-rue')
    j.fin()


TESTS = {n[2:]: f for n, f in globals().items() if n.startswith('t_')}

if __name__ == '__main__':
    choisis = sys.argv[1:] or list(TESTS)
    srv = serveur(); echecs = 0
    with sync_playwright() as pw:
        exe = os.environ.get('PLAYWRIGHT_CHROMIUM_PATH')   # Chromium système ou Chrome for Testing, si le téléchargement Playwright est bloqué
        nav = pw.chromium.launch(args=['--no-sandbox', '--disable-features=BlockInsecurePrivateNetworkRequests,PrivateNetworkAccessSendPreflights,PrivateNetworkAccessRespectPreflightResults'], executable_path=exe or None)   # t_sauvegarde sert le jeu sous pizzeria.test
        for nom in choisis:
            t0 = time.time()
            try:
                TESTS[nom](nav); print(f'ok     {nom} ({time.time() - t0:.0f} s)', flush=True)
            except Exception as e:
                import traceback; ligne = [f for f in traceback.extract_tb(e.__traceback__) if f.name.startswith('t_')][-1].lineno
                echecs += 1; print(f'ÉCHEC  {nom} (ligne {ligne}) : {(str(e) or repr(e)).splitlines()[0][:300]}', flush=True)
        nav.close()
    srv.shutdown()
    print(f'{len(choisis) - echecs}/{len(choisis)} tests réussis — captures dans {CAPTURES}')
    sys.exit(1 if echecs else 0)
