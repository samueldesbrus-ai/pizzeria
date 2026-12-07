"""Audit mobile et bureau, avec navigateur Playwright et scénarios reproductibles.

Usage : python outils/test_audit.py /tmp/pizzeria-audit
Définir PIZZERIA_CHROMIUM pour utiliser un Chromium déjà installé.
Le banc sert les fichiers localement via Playwright. Les fixtures de scénario
sont injectées uniquement dans le navigateur du test.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json,os,sys
root=Path(__file__).resolve().parents[1];out=Path(sys.argv[1] if len(sys.argv)>1 else '/tmp/pizzeria-audit');out.mkdir(exist_ok=True,parents=True)
host='https://lilas-audit.test/'
js="""
window.audit={
 seedReady:()=>!!IMG['fond-n1'] && TABLES.length>0,
 details:()=>({lieu:RESTAURANT,money:S.argent,flags:S.vus,n:TABLES.length,clients:clients.map(c=>[c.nom,c.etat]),stock:PLAN.stock,passe:FOUR.passe,quai:jeudi(),epicerie:S.epicerie}),
 move(x,y){Object.assign(heros,{x,y});},
 synchro(){Object.assign(heros,{x:330,y:900});},
 nearTable(){const t=tableDuJeudi();Object.assign(heros,{x:t.x+94,y:t.y+80});},
 quai(x,y){Object.assign(jeudi(),{x,y});},
 benche(){
  const p=[[1000,1060,1250,1060],[745,1310,500,1180],[790,758,1260,1080],[470,1890,1000,2200],[240,1123,1004,745],[1001,1150,1230,1420]];
  const vals=[];let count=0;
  for(let i=0;i<8;i++){const t=performance.now();for(let j=0;j<20;j++)for(const [x,y,a,b] of p) count+=!!trajet({x,y},{x:a,y:b},true); vals.push(performance.now()-t);}
  return {count,median:vals.toSorted((a,b)=>a-b)[4],n:120};
 },
 marcheCourte(){const a={x:100,y:100,pas:0,dir:0,bouge:false,chemin:[{x:101,y:100},{x:102,y:100}]};suit(a,100,.016);return [a.x,a.bouge,a.pas];},
 etatStory(scene,issue){Object.assign(histoireMarco(),{scene,issue,repas:10,prochain:10});},
 garde(){Object.assign(jeudi(),gardienQuai());expositionQuai=.64;marcheAuQuai(.02);},
 rue(){const p=positionRue();heros.x+=DEVANTURES.trattoria+PORTE.x-p.x;heros.y=1864;},
 forceEvent(id){lanceEvt(id);}, event:()=>EVT?.id,
 autonomie(){window.temoin={four:false,service:false};const f=()=>{temoin.four ||= !!FOUR.dedans.length;temoin.service ||= clients.some(c=>c.etat==='mange');requestAnimationFrame(f)};f();}
};"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get('PIZZERIA_CHROMIUM'),args=['--no-sandbox'])
 def page(w=390,h=730):
  p=b.new_page(viewport={'width':w,'height':h},has_touch=w<500,is_mobile=w<500)
  p.errors=[]
  p.on('pageerror',lambda e:p.errors.append(str(e)))
  def route(r):
   f=root/(r.request.url.split('?')[0].removeprefix(host) or 'index.html')
   if f.name=='jeu.js':r.fulfill(content_type='application/javascript',body=f.read_text()+js)
   elif f.is_file():r.fulfill(path=f)
   else:r.fulfill(status=404,body='')
  p.route(host+'**',route)
  return p
 def click(p,n):p.get_by_role('button',name=n,exact=False).first.click(timeout=6500)
 def saved(p,name,params):
  p.goto(host+params);p.wait_for_function('window.audit?.seedReady()',timeout=15000);p.wait_for_timeout(650);p.screenshot(path=str(out/(name+'.png')))
 p=page();saved(p,'01-accueil','')
 p.get_by_role('button',name='Nouvelle partie').first.click(force=True)
 p.screenshot(path=str(out/'02-intro.png'));click(p,'C’est parti')
 p.keyboard.down('ArrowDown');p.wait_for_timeout(400);p.keyboard.up('ArrowDown');assert p.evaluate('JEU.S.vus.bouge')
 p.close()
 p=page();p.goto(host+'?direct&neuf&pilote&vitesse=10')
 p.wait_for_function('JEU.S.vus.encaisse',timeout=31000)
 print('Première pizza et encaissement',flush=True)
 p.wait_for_function('!JEU.dbg.carte',timeout=12000)
 p.locator('#btn-carnet').click()
 assert p.get_by_role('button',name='Revendre',exact=True).first.is_disabled()
 click(p,'Reprendre le jeu')
 finished= not p.errors
 p.screenshot(path=str(out/'03-premier-service.png'));p.close()
 p=page();saved(p,'04-trattoria','?direct&essai-quartier&olive&restaurant=trattoria&vitesse=5')
 pas=p.evaluate('audit.marcheCourte()')
 assert 101.59<=pas[0]<=101.61 and pas[1] and pas[2]>0
 print('Mesure des trajets',json.dumps(p.evaluate('audit.benche()')),flush=True)
 p.evaluate('audit.synchro()')
 click(p,'Rapprocher')
 p.get_by_role('button',name='Dézoomer',exact=True).wait_for()
 click(p,'Dézoomer')
 p.evaluate('audit.autonomie()');p.wait_for_function('temoin.four && temoin.service',timeout=17000)
 p.locator('#btn-carnet').click();p.screenshot(path=str(out/'05-carnet.png'));click(p,'Reprendre le jeu')
 p.evaluate("audit.forceEvent('pluie')");p.wait_for_timeout(780);p.screenshot(path=str(out/'06-averse.png'))
 assert not p.errors,p.errors
 p.close()
 p=page(1366,800);saved(p,'07-quartier','?direct&essai-quartier&olive&promenade')
 p.evaluate('audit.rue()');p.keyboard.down('ArrowUp');p.wait_for_function('JEU.RESTAURANT==="trattoria" && JEU.heros.y<1510');p.keyboard.up('ArrowUp')
 print('Continuité quartier et salles',flush=True);assert not p.errors,p.errors;p.close()
 p=page();saved(p,'08-epicerie','?direct&essai-quartier&olive&epicerie&restaurant=trattoria&vitesse=5')
 p.locator('#btn-carnet').click();click(p,'Affaires');click(p,'Préparer le panier')
 click(p,'Reprendre le jeu')
 p.reload();p.wait_for_function('window.audit?.details().epicerie?.panier')
 print('Stock et panier persistants',flush=True);assert not p.errors,p.errors;p.close()
 for choix in ('rupture','pacte'):
  p=page();saved(p,'09-jeudi','?direct&essai-quartier&olive&jeudi&restaurant=trattoria')
  p.evaluate('audit.nearTable()');click(p,'Parler à Nino');click(p,'Écouter ce qu’il a à dire')
  p.evaluate('audit.move(470,1660)');click(p,'Aller au quai')
  p.keyboard.down('ArrowUp');p.wait_for_timeout(350);p.keyboard.up('ArrowUp')
  p.screenshot(path=str(out/'10-quai.png'))
  if choix=='pacte':p.evaluate('audit.garde()')
  p.evaluate('audit.quai(194,444)');click(p,'Examiner la caisse');click(p,'Garder le feuillet')
  p.reload();p.wait_for_function('window.audit?.details().quai?.phase==="parler"')
  p.evaluate('audit.quai(419,590)');click(p,'Parler au client')
  click(p,'Rompre l’accord' if choix=='rupture' else 'Garder l’accord')
  p.evaluate('audit.quai(309,765)');click(p,'Rentrer à la Trattoria');click(p,'C’est parti')
  assert p.evaluate('audit.details().quai.issue')==choix
  print('Quai',choix,flush=True)
  assert not p.errors,p.errors;p.close()
 assert finished
 b.close()
