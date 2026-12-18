"""Flight sword and articulated wind / storm wings. Wing-local +Z points aft."""
from tailor import *
from plumes import feather
from jian import jian
PEARL=0xe9fff4
DEW=0x93ffdb
TEAL=0x249d94
MALACHITE=0x15475a
VIOLET=0x714cca

def vane(s,i,j,root,tip,curve,w,m=31,accent=False):
    axis=(tip-root).normalized()
    normal=xyz(axis.y,-axis.x,0).normalized()
    seed=i*25.71+j*3.23
    def tint(u,v):
        x=abs(2*u-1)
        dark=dye(0x174054,0x0a5861,.43+.26*sin(seed))
        mid=dye(0x249687,0x5ed5b3,.35+.33*cos(i*5.39))
        k=clamp(.14*j+.21-.066*wave(v)+.98*v-.123*j*v)
        c=dye(dark,mid,smooth(0,.7,k-.08*j+.08*x))
        c=dye(c,PEARL,smooth(.52,1.23,k+.111*x-.084*j))
        c=dye(c,0xffefbe,.61*bell(15*x))
        return val(c,.92+.09*cos(u*6))
    feather(s,root,tip,curve,w,normal,tint,seed,GOLD if j<2 else None,
            segments=m,n=16 if j==0 else 12,split=.393+.089*rnd(seed),notch=.39)
    if s.lod>1:return
    # Raised luminous filament and short separated barbs, varying by feather.
    cross=normal.cross(axis).normalized()
    def rachis(t):
        return root.lerp(tip,t)+curve*wave(t)+normal*(.105*w*sin(t*tau+seed)*wave(t))
    def rib(t):
        thick=w*wave(t**.785)**.713
        return rachis(t)+cross*(.54*thick)
    r=w*.045
    if j<2:
        s.horn([(*rib(t),r*(1.16-t)) for t in [0,.14,.34,.54,.76,.9,.988]],
               0x88fbd2 if i%4 else PALE,GLOW if j==0 else BRASS,5,22)
    if accent and not s.lod:
        for h in range(4):
            for sign in SIDES:
                t0=.15+.095*h
                pts=[]
                for a in [0,.24,.57,.91]:
                    t=t0+a*.204
                    a*=sign
                    off=w*wave(t**.785)**.713
                    p=rachis(t)+normal*(a*off*(.83 if sign<0 else 1.09))+cross*(off*.451*(1.-a*a))
                    pts.append((*p,w*.011*(1.2-abs(a))))
                s.horn(pts,PALE if h%2 else NEPHRITE,BRASS,5,6)
    if j==0:
        for bar in range(2 if s.lod else 6):
            t=.56+.38*rnd(bar*27+i+12)
            d=1 if bar%2 else -1
            side=w*wave(t**.785)**.713*(.94 if d>0 else .71)*d
            pts=[(*(rachis(min(1,t+v*.168))+normal*side*(.41+.73*v)+cross*(.28*w*(1-v))),w*.022*(1-v)) for v in [0,.41,.76,1.]]
            s.horn(pts,PEARL if bar%3 else DEW,PLUME,5,7)
def span(s):
    # Overlapping hand primaries, secondaries and three rows of coverts.
    for j,count in enumerate([16,16,16,14,12]):
        if s.lod==2 and j in (1,3):continue
        for i in range(count):
            t=(i+.38*(j%2))/(count-1+.38*(j%2))
            y=1.32*t+1.33*t*t-1.33
            base=xyz(-.084+.997*t,.021+.296*t,.028+.083*t+.102*j)
            tip=xyz(.162+2.274*t,y+.083*sin(2.55*i)*wave(t),.926+.374*t)
            tip.x+=.14*sin(t*pi)-.075*wave(t)*cos(i*3.81)
            tip=base.lerp(tip,[1,.832,.665,.498,.339][j])
            tip.z+=.098*j
            bend=xyz(-.125+.04*cos(i),-.129-.064*t,.05+.03*sin(i))
            vane(s,i,j,base,tip,bend,[.163,.157,.141,.117,.091][j],42 if not j else 26,j<2 and i%2==0)
def rootplume(s):
    for j,count in enumerate([14,13,11]):
        for i in range(count):
            t=(i+.31*j)/(count-1+.31*j)
            base=xyz(.019+.77*t,.023+.436*t,.069+.113*t+.056*j)
            tip=xyz(.148+1.079*t,-.494+.506*t-.137*wave(t),.545+.38*t)
            tip=base.lerp(tip,1-.227*j);tip.z+=.132*j
            vane(s,i,j+1,base,tip,xyz(-.018,-.082,.087),.102-.009*j,26,not j)
    # Exposed shoulder yoke. Gold spines follow a shallow ascending arc.
    def rail(u):return xyz(.786*u,.435*u+.082*wave(u),.167+.177*u)
    s.horn([(*rail(t),.091+.037*wave(t),.067) for t in [0,.17,.44,.68,.83,1]],MALACHITE,PLATE,19,33,Y)
    for side in SIDES:
        cord(s,lambda t:rail(t)+xyz(0,side*.063,.044),.0116,PALE,n=29)
    for i in range(10):
        t=(i+.5)/10
        q=rail(t)+Z*.069
        s.oval(q,(.035,.052,.023),NEPHRITE if i%3 else DEW,JADE,13,8)
        s.horn([(*(q+xyz(-.054,-.041,0)),.007),(*(q+xyz(-.004,.073,.031)),.011),
                (*(q+xyz(.062,.038,.018)),.008),(*(q+xyz(.043,.023,.029)),.001)],GOLD,BRASS,6,12)
    inro(s,xyz(.066,.073,.272),.0049,X,Y,Z,False)
def hinge(s):
    origin=xyz(.012,.036,.433)
    def p(a,r,h):return origin+xyz(r*cos(a),r*sin(a),h)
    s.oval(origin,(.165,.165,.088),PINE,PLATE,34,16)
    # Offset circular flanges and the open halo behind the core stone.
    for r,z,w,col in [(.105,.084,.013,PALE),(.144,.061,.015,GOLD),(.197,-.017,.007,GOLD),(.247,-.024,.0036,NEPHRITE)]:
        cord(s,lambda t:p(t*tau,r,z),w,col,BRASS,n=42,loop=True)
    for i in range(12):
        a=tau*i/12
        def mark(t,w=0):return p(a+.46*t+.06*sin(pi*t)+w,.116+.168*t,.025+.049*wave(t))
        s.leaf([(*mark(t),w) for t,w in [(0,.013),(.25,.041),(.53,.029),(1,0)]],
               lambda u,v:dye(TEAL,NEPHRITE,v),JADE,guide=xyz(-sin(a),cos(a),0),n=9,m=14)
        for sign in SIDES:
            s.horn([(*mark(t,sign*h),r) for t,r,h in [(0,.003,.014),(.26,.008,.194),(.55,.006,.138),(.86,.004,.043),(1,.0003,0)]],GOLD,BRASS,6,15)
        s.oval(p(a,.146,.081),(.014,.014,.017),PALE,BRASS,12,7)
    for k,(w,c,mat) in enumerate([(.099,OXIDE,BRASS),(.085,DEW,JADE),(.065,0x7affdb,GLOW)]):
        s.oval(origin+Z*(.067+.018*k),(w,w,w*.73),c,mat,25,15)
    for i in range(5):
        a=i*tau/5
        s.horn([(*p(a+t*.47,.068*(1-t),.131+t*.022),.0043*(1-t)) for t in (0,.34,.68,.85)],GOLD,BRASS)
def crown(s):
    # Upturned leading spar, hooks, tiny ruyi curls and warm metal inlays.
    pts=[(-.13,.021,.173),(.11,.12,.265),(.42,.19,.298),(.82,.316,.399),
         (1.16,.462,.461),(1.45,.595,.493),(1.77,.81,.559)]
    def rail(t):return Vector(bez(pts,t))
    for k,(col,mat,w) in enumerate([(PINE,PLATE,.079),(GOLD,BRASS,.035),(DEW,GLOW,.012)]):
        s.horn([(*(rail(t)+Y*(.021*k)+Z*(.028*k)),w*(1-t**2),w*.63*(1-t**2)) for t in [0,.19,.43,.64,.81,.96,.999]],col,mat,15,42,Y)
    for i in range(9):
        u=(i+.21)/9
        width=.061*(1-u*.54)
        q=rail(u)
        s.leaf([(*q,.011),(*(q+xyz(.115,.083,.013)),width),
                (*(q+xyz(.239,.115,.031)),width*.52),(*(q+xyz(.333,.227,.043)),.0)],
                lambda x,v:dye(TEAL,NEPHRITE,v),JADE,Y,10,15)
        s.horn([(*(q+xyz(.021,.047,.043)),.013),(*(q+xyz(.13,.147,.044)),.0093),
               (*(q+xyz(.239,.156,.047)),.006),(*(q+xyz(.333,.226,.049)),.0003)],GOLD,BRASS)
def assemble(f):
    mm(f,'jian',jian,8)
    for name,fn in [('span',span),('primaries',rootplume),('hinge',hinge),('spar',crown)]:
        f.part(name,fn,.076,7)
    f.link('jian',p=(0,.002,.236),scale=4.139,rot=(pi*.5,0,0))
    for side in SIDES:
        root=f.link(p=(.146*side,1.27,0),scale=(side,1,-1),label='Wind' if side<0 else 'Thunder')
        f.link('primaries',root)
        fore=f.link(parent=root,p=(.77,.48,.16),label='Carpal')
        for k in ['span','hinge','spar']:f.link(k,fore)
        f.motion(root,2,.16,.31,2)
        f.motion(fore,2,.21,-.64,2)
        f.motion(fore,1,.125,-.33,2)
    f.save((0,1.51,0),(.21,2.77,-11.87),5.87)
