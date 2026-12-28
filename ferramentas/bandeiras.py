# Imagem do quadro de quem só acompanha (28/12). Uso: python3 ferramentas/bandeiras.py saida.jpg, com us.png e br.png (1600x1200, de flag-icons) na pasta
# bandeiras dos EUA e do Brasil lado a lado, em tecido ondulado (desenho plano: flag-icons, licença MIT)
from PIL import Image,ImageFilter
import numpy as np, math,sys
W,H=1100,800
def pano(f,x0,w,fase):
    a=np.asarray(Image.open(f).convert('RGB')).astype(float);h0,w0,_=a.shape
    y,x=np.mgrid[0:H,0:W].astype(float);u=(x-x0)/w
    # dobras que correm na diagonal, com pregas menores por cima
    q=u*2*math.pi*1.25+y/H*1.5+fase
    d=.050*np.sin(q)+.018*np.sin(q*2.1+1)
    sx=np.clip(u+.018*np.sin(q*1.3),0,1)*(w0-1);sy=np.clip(y/H*.90+.05+d,0,1)*(h0-1)
    ix,iy=sx.astype(int),sy.astype(int);o=a[iy,ix]
    l=.70+.34*np.cos(q+.6)+.13*np.cos(q*2.1+1.7)
    return np.clip(o*l[...,None],0,255)
us=pano('us.png',-40,820,.2);br=pano('br.png',330,820,2.0)
y,x=np.mgrid[0:H,0:W].astype(float)
# o encontro acompanha a dobra: um pano passa na frente do outro, com sombra
b=560+46*np.sin(y/H*math.pi*1.5+.5)-(y-H/2)*.16
m=1/(1+np.exp(-(x-b)/3.0));som=1-.62*np.exp(-np.clip(b-x,0,None)/46.)*(x<b)
o=us*som[...,None]*(1-m[...,None])+br*m[...,None]
g=np.asarray(Image.fromarray(o.clip(0,255).astype('uint8')).filter(ImageFilter.GaussianBlur(3.2))).astype(float)
g+=np.random.default_rng(3).normal(0,4,(H,W,1))
im=Image.fromarray(np.clip(g*.86,0,255).astype('uint8')).resize((880,640),Image.LANCZOS)
im.save(sys.argv[1],quality=80,optimize=True)
