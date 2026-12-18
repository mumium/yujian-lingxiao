"""Bake tileable tangent relief and engraving masks for the Blender materials.
Run with regular Python (numpy, scipy, Pillow) rather than Blender's Python.
"""
from pathlib import Path
import numpy as np
from numpy import sin, cos, sqrt, exp, pi, maximum, minimum, abs
from scipy.ndimage import map_coordinates, gaussian_filter
from PIL import Image

ROOT=Path(__file__).resolve().parents[2]
N=512
PAD=8
W=N-2*PAD
atlas=np.zeros((4*N,4*N,4),np.uint8)
y,x=(np.mgrid[:W,:W]+.5)/W
rng=np.random.default_rng(8721)
tau=pi*2
def cloud(a,b=None):
    b=b or a
    return map_coordinates(rng.normal(size=(b,a)),[y*b,x*a],mode="grid-wrap",order=3)
def sat(a):
    return np.clip(a,0.,1.)
def sm(a,b,t):
    f=sat((t-a)/(b-a))
    return f*f*(3-2*f)
def edge(t,w=.018):
    return exp(-(t/w)**2)
def frac(t):
    return t-np.floor(t)
def store(i,height,shade,accent,strength=1.0):
    h=gaussian_filter(height,.66,mode="wrap")
    dy,dx=[(np.roll(h,1,j)-np.roll(h,-1,j))*.5*strength for j in (0,1)]
    length=sqrt(1+dx*dx+dy*dy)
    val=np.dstack((.5+.5*dx/length,.5+.5*dy/length,sat(shade),sat(accent)))
    # Reserve eight pixels on all sides so bilinear and mip samples never
    # pick up the border of the neighbouring material at normal distances.
    dst=np.pad(val,[(PAD,PAD),(PAD,PAD),(0,0)],mode='wrap')
    atlas[N*(i//4):N*(i//4+1),N*(i%4):N*(i%4+1)]=(np.rint(dst*63)*4).astype(np.uint8)
grain=cloud(163)*.07+cloud(314)*.043
grit=cloud(47)*.29+cloud(79)*.14+grain
mottle=cloud(7)*.34+cloud(14)*.21+grit*.38
marble=cloud(3)*.55+mottle*.71
brush=cloud(3,243)
hair=cloud(202,5)
# 0. Glazed ceramics with tiny depressions.
pits=sat(-grit*2-1.2)
store(0,.32*mottle+.18*grain-.47*pits,.64+.045*marble-.19*pits,.24+grit*.19)
# 1. Overlapping shields. Test the two preceding, laterally offset rows.
rows=10
X=x*8;Y=y*rows
h=np.zeros_like(X)
for k in (2,1,0):
    j=np.floor(Y)-k
    u=frac(X+.5*(j%2))-.5
    v=Y-j
    tip=1.34-1.87*u**2
    inside=(v<tip)&(abs(u)<.5)&(v>.73-1.9*(.5-abs(u))**2)
    # The bottom of the next plate covers the flat root of this one.
    a=minimum(tip-v,.5-abs(u))
    d=tip-v
    for_init=(k==2)
    if for_init:
        H,D,A=[np.zeros_like(x) for _ in range(3)]
    groove=(.5+.5*cos(142*(abs(u)+.24*v)+mottle))**2
    vein=edge(u,.04)*sm(.25,1.1,v)
    s=sm(0,.07,a)
    gloss=edge(d-.078,.032)+.44*edge(d-.148,.012)
    H=np.where(inside,4*s+2.8*gloss+1.7*vein+6*v-5*u*u+groove*.73,H)
    D=np.where(inside,.30+.18*s+.19*v+.17*gloss+.11*vein-.31*u*u,D)
    A=np.where(inside,.71*gloss+.22*vein+.1*groove,A)
store(1,H+grain*2,D+.044*marble,A,.68)
# 2. Single engraved scale or fluted bony plate. U crosses the keel.
a=abs(2*x-1)
r=y+.21*a*a
vein=cos((x+.35*y*a)*tau*23+.82*mottle)
rim=edge(r-.91,.018)+.51*edge(r-.847,.009)
spine=edge(a,.059)
store(2,4*spine+.54*vein+4.7*rim+grit,.43+.27*y+.16*spine+.15*rim+.06*mottle,.53*rim+.24*spine+.04*(1+vein))
# 3. Longitudinal cracks and growth rings in horn and ivory.
fissure=(.5+.5*cos(tau*(x*48+.91*sin(y*tau)+.19*mottle)))**6
ring=(.5+.5*cos(tau*(y*16+.23*marble)))**9
store(3,1.16*hair-.8*fissure-1.1*ring+grit,.72-.15*fissure-.15*ring+.075*marble+.044*hair,.24*ring+.22*fissure,.55)
# 4. Hammered gold. Dented brush lines and chased ornamental key meander.
def key(x,y):
    u=frac(x*6)
    v=frac(y*2)
    # Spiral rectilinear fret
    points=[(0,.17),(.77,.17),(.77,.65),(.4,.65),(.4,.48),(.58,.48),(.58,.33),(.21,.33),(.21,.82),(1,.82)]
    seg=np.ones_like(u)
    for (a,b),(c,d) in zip(points,points[1:]):
        t=sat(((u-a)*(c-a)+(v-b)*(d-b))/((c-a)**2+(d-b)**2))
        seg=minimum(seg,np.hypot((a-u+(c-a)*t)*.64,b-v+(d-b)*t))
    return edge(seg,.024)
stamp=key(x,y)
store(4,.36*grit-.51*pits+.16*brush-1.38*stamp,.69+.06*mottle-.14*stamp+.038*brush-.17*pits,.13+.5*stamp+.23*pits,.74)
# 5. Jade with cloudy inclusions and hairline veins.
swirl=sin(tau*(y*2+.58*marble+.21*mottle))
vein=edge(swirl,.064)
store(5,.33*mottle-.18*vein,.60+.15*swirl+.044*grit,.14+.46*vein+.19*marble)
# 6. Smooth luminous material with a few stars.
star=sat((cloud(62)-2.2)*2)
store(6,.08*grain,.76+.034*marble,.55+.45*star)
# 7. Vanes. Split into two combs along the quill.
f=x*2-1
ang=(y-.19*abs(f)+.045*f*f)*102
vane=cos(ang*tau+mottle*.73)
splits=sm(.72,1.,cos((ang/9+.13*mottle)*tau))*sm(.64,1.,abs(f))
rib=edge(f,.027)
store(7,vane*1.03+3.3*rib-1.74*splits,.63+.098*vane+.15*rib-.38*splits+.04*mottle,.76*rib+.15*sm(.97,1.,vane),.76)
# 8. Raised double cloud damask with woven fibres between the scrolls.
weave=sin(135*tau*(x+y))*sin(125*tau*(x-y))
u=x*4;v=y*4
motif=np.zeros_like(x)
for j in (-1,0,1):
    for k in (-1,0,1):
        U=frac(u+.5*((np.floor(v)+j)%2))-.5+k;V=frac(v)-.5+j
        for s in [-1,1]:
            p=U*s-.167;q=V+.063
            r=np.hypot(p,q);t=np.arctan2(q,p)
            z=cos(t-tau*5.6*r)*sm(.24,.125,r)*sm(0,.044,r)
            motif=maximum(motif,sm(.34,.94,z))
        shape=abs(U)**1.8*2+.39*cos(U*3.8)+.039*cos(U*19)
        motif=maximum(motif,edge(abs(V)-shape+.081,.016)*sm(.53,.43,abs(U)))
store(8,2.8*motif+.87*weave+.14*grain,.56+.18*motif+.045*weave+.033*marble,.81*motif,.59)
# 9. Swept silk and glossy hair fibres.
fib=sin(x*157*tau+sin(y*tau*3+x*7)*2+marble)
store(9,hair+.41*fib+.49*grit,.55+.092*hair+.055*fib,.48+.16*hair,.6)
# 10. Irregular leather grain.
seed=np.full_like(x,2.)
next_seed=seed.copy()
points=rng.uniform(.12,.88,(47,47,2))
for i in [-1,0,1]:
    for j in [-1,0,1]:
        a=np.floor(x*47)+i;b=np.floor(y*47)+j
        p=points[b.astype(int)%47,a.astype(int)%47]
        d=np.hypot(x*47-a-p[:,:,0],y*47-b-p[:,:,1])
        next_seed=minimum(next_seed,maximum(d,seed))
        seed=minimum(d,seed)
s=sm(0,.35,next_seed-seed)
store(10,s+grit,.52+.16*s+.055*marble,.33+.18*mottle,.65)
# 11. Fibrous membrane, branching veins.
veins=edge(next_seed-seed-.01,.095)
t=cos(85*tau*y+sin(x*tau*2)*4+mottle*2)
store(11,veins*.83+t*.26+grit,.57+.065*t+.15*marble+.12*veins,.44*veins+.24*marble,.63)
# 12. Metamorphic stone with occluded mineral seams.
strata=sin((y*5+marble*.45)*tau)
crack=edge(strata,.17)*sm(-.12,.43,mottle)
store(12,grit*1.27+mottle*1.41-1.31*crack+.6*strata,.59+.088*strata+.14*mottle+.085*grit-.31*crack,.47*crack+.14*strata,.85)
# 13. Timber.
rad=frac(32*x+.86*marble+sin(tau*y*2)*.84)
store(13,rad+hair*.53+grit*.61,.53+.12*rad+.03*hair+.13*mottle,.34*rad+.32*mottle,.67)
# 14. Veins emerge from the midrib of a leaf or petal.
s=edge(x-.5,.014)
veins=edge(sin((y*9-2.3*a+.39*a*a+.059*mottle)*tau),.19)
store(14,2.46*s+.95*veins+.63*grit,.59+.21*s+.123*veins+.06*mottle,.43*veins+.64*s,.73)
# 15. Constellations and marbling on the whale's back.
dust=sm(1.51,2.33,cloud(181))
wave=sin((x*3+.61*marble)*tau)
store(15,grit+.51*wave,.57+.12*wave+.11*mottle,.86*dust+.87*star+.14*sm(.83,1,wave),.38)
Image.fromarray(atlas).save(ROOT/'assets'/'relief.png',compress_level=9)
