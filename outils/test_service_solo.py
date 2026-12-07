"""Test mobile du service en solo et de la reprise d’une ancienne Trattoria.

Exécuter avec Playwright. PIZZERIA_CHROMIUM peut désigner un navigateur installé.
Le banc place Marco aux postes retenus et utilise les vrais boutons tactiles.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]; origin='https://trattoria-qa.test/'
probe="""
window.qa={
 get pret(){return !!IMG['trattoria-olive'] && TABLES.length===3},
 poste(k){Object.assign(heros,POSTES[k][0]);},
 cote(s){Object.assign(heros,{x:PLAN.x+s*93,y:PLAN.y-26});},
 solo(){prochaineArrivee=999;const t=TABLES.find(t=>t.modele==='trattoria');const p=t.places[1];const c={nom:'dame',etat:'attend',commande:'margherita',attente:0,place:p,x:p.x,y:p.y,t:0};p.client=c;clients=[c];},
 table(s){const t=TABLES.find(t=>t.modele==='trattoria');const e=empreinte(t.m);Object.assign(heros,s==='nord'?{x:t.x,y:e.y0-24}:s==='est'?{x:e.x1+28,y:t.y-80}:{x:t.x,y:e.y1+26});},
 etat(){return {stock:PLAN.stock,passe:FOUR.passe,four:FOUR.dedans,h:heros,clients:clients.map(c=>[c.nom,c.etat]),progr:PLAN.prog,caisse:FILE.length,argent:S.argent,places:TABLES.map(t=>t.places.length),montage:libre(855,925),portes:postesAccessibles(POSTES.caisse[0])};}
};"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('PIZZERIA_CHROMIUM'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':390,'height':730},has_touch=True,is_mobile=True)
 errors=[]
 p.on('pageerror',lambda e: errors.append(str(e)))
 def route(r):
  f=base/(r.request.url.split('?')[0].removeprefix(origin) or 'index.html')
  if f.name=='jeu.js':r.fulfill(content_type='application/javascript',body=f.read_text()+probe)
  elif f.is_file():r.fulfill(path=f)
  else:r.fulfill(status=404,body='')
 p.route(origin+'**',route)
 p.goto(origin+'manifest.json')
 p.evaluate("""localStorage.setItem('pizzeria.essai-olive.trattoria',JSON.stringify({argent:40,versionLilasLarge:2,achats:{cloison:1,renovation:1},vus:{c_intro:1,c_four:1,encaisse:1,bouge:1},meubles:[{type:'table',modele:'tablee',x:711,y:1291,cout:130},{type:'table',modele:'lilas2',x:263,y:842},{type:'table',modele:'lilas2',x:403,y:1049}]}));""")
 p.goto(origin+'?direct&essai-quartier&olive&restaurant=trattoria&vitesse=1.5')
 try:
  p.wait_for_function('window.qa?.pret')
  assert p.evaluate("qa.etat().places.join()==='4,2,2' && !qa.etat().montage && qa.etat().portes")
  p.evaluate('qa.solo();qa.cote(-1)')
  p.wait_for_function('qa.etat().stock.length===1')
  p.evaluate('qa.cote(1)')
  p.wait_for_function('qa.etat().stock.length===3')
  assert p.evaluate('!qa.etat().h.tient')
  print("Trois pâtons, deux côtés",flush=True)
  p.get_by_role('button',name='Prendre un pâton',exact=False).tap()
  p.evaluate("qa.poste('four')")
  p.wait_for_function('qa.etat().four.length>0')
  p.wait_for_function('qa.etat().h.tient?.k==="pizza"')
  p.evaluate("qa.table('nord')")
  p.get_by_role('button',name='Servir · Margherita',exact=True).tap()
  p.wait_for_function('qa.etat().clients.some(c=>c[1]==="mange")')
  p.wait_for_function('qa.etat().caisse===1')
  p.evaluate("qa.poste('caisse')")
  p.wait_for_function('qa.etat().argent>40')
  assert not errors,errors
  print("Prise, four, service tactile, encaissement",flush=True)
 except Exception:
  print(p.evaluate('window.qa?.etat()'),errors,flush=True)
  raise
 finally:p.close();b.close()
