"""Poses assises fabriquées à partir des poses debout d'un personnage (essai : rocker).
Le haut du corps est repris tel quel ; jambes pliées en texture du pantalon ; main à la bouche + part de pizza pour l'image « mange ».
Usage : python3 outils/assis_compose.py atlas   (repartir de l'atlas d'avant si le personnage y est déjà)
"""
import json, numpy as np
from pathlib import Path
RACINE = str(Path(__file__).resolve().parents[1]) + '/'
from PIL import Image, ImageDraw, ImageFilter
nom='rocker'
m=json.load(open(RACINE+'a/sprites.json'))['persos'][nom]
A=Image.open(RACINE+f'a/{nom}.webp').convert('RGBA'); w,h=m['w'],m['h']
cell=lambda r,c=0: A.crop((c*w,r*h,(c+1)*w,(r+1)*h))
W=w+30; SS=4
front=cell(0); contour=np.array([38,22,14.])
def matiere(size, sens):
    t=front.crop((40,146,56,170)).convert('RGB')
    if sens=='h': t=t.rotate(90,expand=True)
    return np.array(t.resize(size,Image.LANCZOS)).astype(float)
def calque(formes):
    """formes : (x0,y0,x1,y1), sens 'h'/'v', rayon, (lumière haut, lumière bas). Texture du pantalon, ombrée, cernée."""
    M=Image.new('L',(W*SS,h*SS)); d=ImageDraw.Draw(M); col=np.zeros((h,W,3))
    for (x0,y0,x1,y1),sens,r,(lh,lb) in formes:
        d.rounded_rectangle((x0*SS,y0*SS,x1*SS,y1*SS),radius=r*SS,fill=255)
        col[y0:y1,x0:x1]=matiere((x1-x0,y1-y0),sens)*np.linspace(lh,lb,y1-y0)[:,None,None]
    M=M.resize((W,h),Image.LANCZOS)
    trait=np.array(M.filter(ImageFilter.MaxFilter(3))).astype(float)/255; dedans=np.array(M).astype(float)/255
    out=np.zeros((h,W,4)); out[...,3]=trait*255
    out[...,:3]=contour*(1-dedans[...,None])+col*dedans[...,None]
    return Image.fromarray(out.clip(0,255).astype(np.uint8))
def face(r=0, seat=140):
    src=cell(r); out=Image.new('RGBA',(W,h))
    tibias=calque([((38,150,55,164),'v',5,(.72,.62)),((59,150,76,164),'v',5,(.72,.62))])
    genoux=calque([((33,134,58,156),'v',10,(1.25,.85)),((56,134,81,156),'v',10,(1.25,.85))])
    out.alpha_composite(tibias); out.alpha_composite(src.crop((30,170,84,186)),(30,158))
    out.alpha_composite(genoux); out.alpha_composite(src.crop((0,0,w,seat)),(0,0))
    return out
def dos(r=4, seat=144):
    src=cell(r); out=Image.new('RGBA',(W,h))
    # de dos, les jambes partent sous la table : on ne voit que l'assise et les talons
    tibias=calque([((39,144,55,152),'v',4,(.55,.5)),((58,144,74,152),'v',4,(.55,.5))])
    talons=np.array(src.crop((30,176,84,186))).astype(float); talons[...,:3]*=.75
    out.alpha_composite(tibias); out.alpha_composite(Image.fromarray(talons.astype(np.uint8)),(30,149))
    out.alpha_composite(src.crop((0,0,w,seat)),(0,0))
    return out
def profil(r=2):
    src=cell(r); out=Image.new('RGBA',(W,h))
    jambe=lambda: calque([((82,126,100,168),'v',8,(.9,.8)),((40,122,101,143),'h',10,(1.2,.85))])
    chaussure=src.crop((60,164,98,186))
    loin=np.array(jambe()).astype(float); loin[...,:3]*=.7
    out.alpha_composite(Image.fromarray(loin.astype(np.uint8)),(-7,-2)); out.alpha_composite(chaussure,(63,160))
    out.alpha_composite(jambe()); out.alpha_composite(chaussure,(72,162))
    out.alpha_composite(src.crop((0,0,w,136)),(0,0))
    return out

# ---------- image « mange » : la main monte à la bouche avec une part ----------
from scipy import ndimage
def segment(tex, p0, p1, epais, taille):
    """Pose la texture (manche verticale) le long de p0→p1."""
    p0=np.array(p0,float); p1=np.array(p1,float); L=np.linalg.norm(p1-p0); u=(p1-p0)/L; n=np.array([-u[1],u[0]]); mid=(p0+p1)/2
    kx=tex.width/epais; ky=tex.height/L; cx,cy=tex.width/2,tex.height/2
    a,b=n*kx; c=cx-mid@n*kx; d_,e=u*ky; f=cy-mid@u*ky
    return tex.transform(taille,Image.AFFINE,(a,b,c,d_,e,f),Image.BILINEAR)
def cerne(im):
    al=np.array(im.getchannel('A')).astype(float)/255
    big=ndimage.grey_dilation(al,size=3); arr=np.array(im).astype(float)
    out=np.zeros_like(arr); out[...,:3]=contour; out[...,3]=big*255
    out[...,:3]=out[...,:3]*(1-al[...,None])+arr[...,:3]*al[...,None]
    return Image.fromarray(out.clip(0,255).astype(np.uint8))
def part(l=17,hh=21,angle=0):
    s=6; im=Image.new('RGBA',(l*s+12,hh*s+12)); d=ImageDraw.Draw(im); o=6
    d.polygon([(o+l*s/2,o),(o,o+hh*s*.8),(o+l*s,o+hh*s*.8)],fill=(38,22,14,255))
    d.polygon([(o+l*s/2,o+10),(o+8,o+hh*s*.8-4),(o+l*s-8,o+hh*s*.8-4)],fill=(246,196,72,255))
    d.rounded_rectangle((o,o+hh*s*.72,o+l*s,o+hh*s),radius=4*s,fill=(38,22,14,255))
    d.rounded_rectangle((o+6,o+hh*s*.72+6,o+l*s-6,o+hh*s-6),radius=3*s,fill=(200,128,52,255))
    for px,py in ((.5,.35),(.38,.58),(.64,.6)):
        d.ellipse((o+l*s*px-2.2*s,o+hh*s*py-2.2*s,o+l*s*px+2.2*s,o+hh*s*py+2.2*s),fill=(196,58,36,255))
    im=im.resize((im.width//s,im.height//s),Image.LANCZOS).filter(ImageFilter.SMOOTH)
    return im.rotate(angle,expand=True,resample=Image.BICUBIC)
def masque_main(src, boite):
    """Pixels de peau (et leur liseré) dans la boîte."""
    a=np.array(src).astype(float); x0,y0,x1,y1=boite
    r,g,b=a[...,0],a[...,1],a[...,2]
    peau=(r>170)&(g>110)&(b>70)&(r-b>45)&(a[...,3]>80)
    z=np.zeros(peau.shape,bool); z[y0:y1,x0:x1]=True; peau&=z
    lab,nb=ndimage.label(peau); 
    if nb: peau=lab==(np.argmax(ndimage.sum(peau,lab,range(1,nb+1)))+1)
    peau=ndimage.binary_fill_holes(ndimage.binary_dilation(peau,iterations=2))&z
    return peau
import cv2
def bouche_trou(src, m):
    """Retire la main ; le ventre qu'elle cachait est repeint à partir de ses voisins (le reste devient transparent)."""
    a=np.array(src).copy(); trou=m.copy(); trou[:, 76:]=False
    trou&=ndimage.binary_fill_holes((a[...,3]>80)|m)
    rgb=cv2.inpaint(a[...,:3].copy(), (trou*255).astype(np.uint8), 3, cv2.INPAINT_TELEA)
    a[trou,:3]=rgb[trou]; a[m&~trou,3]=0
    return Image.fromarray(a)
def isole(src, m):
    a=np.array(src).copy(); a[~m,3]=0; return Image.fromarray(a)
def efface(src, m):
    a=np.array(src).copy(); a[m,3]=0; return Image.fromarray(a)
def face_mange(seat=140):
    src=cell(0); out=Image.new('RGBA',(W,h))
    base_=face(); legs=np.array(base_).copy()
    up=src.crop((0,0,w,seat)); upa=np.array(up)
    mg=masque_main(up,(16,122,38,144)); md=masque_main(up,(76,122,98,144))
    mainG=isole(up,mg); mainD=isole(up,md)
    # avant-bras : effacés sous le coude, hors du buste
    upa[116:,:34,3]=0; upa[116:,81:,3]=0; upa[mg|md,3]=0
    manche=src.crop((22,98,34,122))
    out.alpha_composite(face_jambes()); out.alpha_composite(Image.fromarray(upa))
    bras=Image.new('RGBA',(W,h))
    bras.alpha_composite(segment(manche,(28,112),(46,98),11,(W,h)))
    bras.alpha_composite(segment(manche.transpose(Image.FLIP_LEFT_RIGHT),(86,112),(68,98),11,(W,h)))
    ba=np.array(cerne(bras)).astype(float); ba[...,:3]*=.82; out.alpha_composite(Image.fromarray(ba.astype(np.uint8)))
    p=part(20,26); out.alpha_composite(p,(57-p.width//2,64))
    mainG=mainG.crop((16,122,38,144)); mainD=mainD.crop((76,122,98,144))
    out.alpha_composite(mainG,(33,84)); out.alpha_composite(mainD,(59,84))
    return out
def face_jambes():
    src=cell(0); out=Image.new('RGBA',(W,h))
    tibias=calque([((38,150,55,164),'v',5,(.72,.62)),((59,150,76,164),'v',5,(.72,.62))])
    genoux=calque([((33,134,58,156),'v',10,(1.25,.85)),((56,134,81,156),'v',10,(1.25,.85))])
    out.alpha_composite(tibias); out.alpha_composite(src.crop((30,170,84,186)),(30,158)); out.alpha_composite(genoux)
    return out
def profil_mange():
    src=cell(2); base_=profil()
    up=src.crop((0,0,w,136)); m=masque_main(up,(64,112,90,138)); main=isole(up,m).crop((64,112,90,138))
    # on refait la vue de profil sans la main posée
    out=Image.new('RGBA',(W,h)); jamb=np.array(base_).copy()
    full=profil_sans_haut(); out.alpha_composite(full); out.alpha_composite(bouche_trou(up,m))
    manche=src.crop((46,100,60,116))
    out.alpha_composite(cerne(segment(manche,(60,112),(78,92),13,(W,h))))
    p=part(19,24,-25); out.alpha_composite(p,(84-p.width//2,58))
    out.alpha_composite(main,(68,80))
    return out
def profil_sans_haut():
    src=cell(2); out=Image.new('RGBA',(W,h))
    jambe=lambda: calque([((82,134,100,168),'v',8,(.9,.8)),((40,122,101,143),'h',10,(1.2,.85))])
    chaussure=src.crop((60,164,98,186))
    loin=np.array(jambe()).astype(float); loin[...,:3]*=.7
    out.alpha_composite(Image.fromarray(loin.astype(np.uint8)),(-7,-2)); out.alpha_composite(chaussure,(63,160))
    out.alpha_composite(jambe()); out.alpha_composite(chaussure,(72,162))
    return out
def profil():
    out=profil_sans_haut(); out.alpha_composite(cell(2).crop((0,0,w,136))); return out
vues={'face':face(),'face_mange':face_mange(),'profil':profil(),'profil_mange':profil_mange(),'dos':dos()}
S=3; planche=Image.new('RGBA',((W*S+20)*len(vues),h*S),(244,238,226,255)); x=0
for k,im in vues.items():
    big=im.resize((im.width*S,im.height*S),Image.NEAREST); planche.alpha_composite(big,(x,0)); x+=big.width+20; im.save(f'/tmp/assis-{k}.png')
planche.save('/tmp/assis-essai.png')

def dos_mange():
    im=np.array(dos()); out=im.copy(); out[2:86]=im[0:84]; out[:2]=0   # la tête plonge vers l'assiette
    return Image.fromarray(out)
# ---------- intégration dans l'atlas a/assis.webp (unités du monde = pixels du sprite / d) ----------
import sys
if 'atlas' in sys.argv:
    R=RACINE+'a/'
    J=json.load(open(R+'assis.json')); At=Image.open(R+'assis.webp').convert('RGBA')
    poses={'dos':(dos(),dos_mange(),56),'profil':(profil(),profil_mange(),50),'face':(face(),face_mange(),57)}
    SEAT=143; k=1/m['d']; y0=At.height+4; x=0; cases={}; imgs=[]
    for v,(a,b,axp) in poses.items():
        cases[v]=[]
        for im in (a,b):
            bb=im.getbbox(); c=im.crop(bb); c=c.resize((round(c.width*k),round(c.height*k)),Image.LANCZOS)
            cases[v].append([x,y0,c.width,c.height,round((axp-bb[0])*k),round((SEAT-bb[1])*k)]); imgs.append((c,x)); x+=c.width+4
    H=max(c.height for c,_ in imgs)
    N=Image.new('RGBA',(max(At.width,x),y0+H)); N.alpha_composite(At)
    for c,xx in imgs: N.alpha_composite(c,(xx,y0))
    N.save(R+'assis.webp',quality=90,method=6); J[nom]=cases; open(R+'assis.json','w').write(json.dumps(J,separators=(',',':')))
    print(N.size, cases)
