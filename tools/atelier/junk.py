"""Three-masted sea junk. Stern to +Z. Unit metres.
The bulwarks, deck and hull share stations. The outhauls are sewn into
the actual furled profile, so rigging and spars follow the same camber.
"""
from sculpt import *
from eaves import rect
CEDAR=0x603127
PINE=0xb16d42
DARK=0x411d18
RUST=0x973222
GOLD=0xd9a051
SUN=0xfdda92
LIGHT=0xffb557
BLUE=0x19505a
TEAL=0x35838a
HEMP=0x674031
RED=0xd14320
ECRU=0xffdea0
MASTS=[(-8.45,7.43,23.2,8.43,7),(1.5,7.31,32.85,13.04,9),(11.21,10.61,20.8,6.94,6)]
def rail(t,d=1,h=1):
    a=abs(t)
    breadth=(1-.151*t*t-(.603-.118*t)*a**2.6)*(2.34+2.31*h)
    y=-2.59+h*(6.11+(.28+2.64*a**3.32)*(1.015+.058*t))
    return xyz(d*breadth,y,t*(14.83+h*3.32))
def hull(s):
    near=s.lod<2
    ns=s.n(48,16)
    # Timber strakes meet the keel beneath the water. Plank courses get
    # independent grain directions and a small shadow along every joint.
    for d in SIDES:
        for j in range(10 if near else 2):
            k=10 if near else 2
            c=[0x402321,0x59271e,0x743329,0x531e18,0x813228][j%5]
            def plank(u,v):
                h=(v+j)/k
                p=rail(2*u-1,d,h)
                if near:p.x+=d*(.031+.042*wave(v))
                return p
            s.patch(ns,2 if near else 3,plank,c,WOOD,d>0,lambda u,v:(u*7,v*.286))
        for h,r,col in [(.63,.149,DARK),(.672,.074,GOLD),(.899,.119,RUST),(1,.146,GOLD)]:
            if h==.899 and not near:continue
            s.wire([rail(i/8-1,d,h)+X*d*.07 for i in range(17)],r,col,BRASS if col==GOLD else WOOD,8,36)
        s.patch(s.n(6,2),s.n(14,2),lambda u,v:rail(d,u*2-1,v),CEDAR,WOOD,d<0)
        def edge(t,h=1):
            return rail(t,d)+xyz(.146*d*h,1.15*h,0)
        for h,r,col in [(1,.091,GOLD),(.273,.067,RUST)]:
            if not near and h<1:continue
            s.wire([edge(i/8-1,h) for i in range(17)],r,col,BRASS if col==GOLD else WOOD,7,42)
        for i in range(17 if near else 9):
            t=i/(8 if near else 4)-1
            a,b=edge(t,0),edge(t,1)
            s.wire([a,b],.092,CEDAR,WOOD,7,1)
            if near:s.oval(b,(.109,.164,.109),GOLD,BRASS,7,5)
        for h in (0,1):
            s.wire([rail(d,k)+xyz(.146*k*h,1.15*h,0) for k in SIDES],.124,GOLD,BRASS,8,2)
    # The deck has raised joints, an access hatch and binding rails.
    s.patch(ns,s.n(8,2),lambda u,v:rail(2*u-1,2*v-1),PINE,WOOD,False,lambda u,v:(u*5,v*2))
    s.patch(ns,2,lambda u,v:rail(2*u-1,2*v-1,0),DARK,WOOD,True)
    if near:
        for j in range(-8,9):
            s.wire([rail(i/8-1,j/9)+Y*.016 for i in range(17)],.016,DARK,WOOD,5,28)
        rect(s,(0,4.03,-3.64),3.3,.44,4.28,DARK)
        for i in range(13):
            rect(s,(.242*(i-6),4.29,-3.64),.133,.107,4.12,PINE)
        for d in SIDES:
            rect(s,(d*1.62,4.26,-3.64),.121,.207,4.25,GOLD,BRASS)
    for z,y,h,w,k in MASTS:
        s.horn([(0,3.61,z,.279),(0,5.4,z,.271),(0,h-2,z,.207),(0,h+3.01,z,.122)],CEDAR,WOOD,13,9)
        for a in ([4.39,5.22,y-1,y,h-1,h+1.62,h+2.88] if near else [y,h+2.88]):
            s.wire([(0,a-.14,z),(0,a+.14,z)],.295 if a<7 else .228,GOLD,BRASS,9,1)
        s.oval((0,h+3.19,z),(.237,.42,.237),GOLD,BRASS,11,7)
        # Shrouds on the lee side of the mast do not cut through the sails.
        for d in SIDES:
            a=xyz(0,h+.32,z+.17)
            b=rail((z+3.3)/18.15,d)
            s.wire([a,b],.047,HEMP,WOOD,5,1)
            if near:
                c=rail((z+5.33)/18.15,d)
                s.wire([a,c],.04,HEMP,WOOD,5,1)
                if z==1.5 and s.lod==0:
                    for j in range(22):
                        v=.39+.02645*j
                        s.wire([a.lerp(b,v),a.lerp(c,v)],.023,PINE,WOOD,5,1)
    # Stern rudder and shallow steering platform.
    rect(s,(0,3.36,18.45),.411,8.81,.583,DARK)
    def rudder(t,v,d):
        y=lerp(-1.55,5.36,t)
        span=2.61-.49*t-1.61*t**4-.16*(1-t)**6
        return xyz(d*(.159-.112*v*v),y,18.45+span*v)
    for d in SIDES:
        s.patch(s.n(15),4,lambda u,v:rudder(u,v,d),CEDAR,WOOD,d<0)
        for v in (0,1):
            s.wire([rudder(i/10,v,d) for i in range(11)],.067,GOLD if v else DARK,BRASS,7,16)
        for t in [.41,.53,.668]:
            s.wire([rudder(t,i/6,d) for i in range(7)],.074,GOLD,BRASS,7,7)
    s.patch(s.n(15),1,lambda u,v:rudder(u,1,v*2-1),DARK,WOOD)
    for d in (0,1):s.patch(3,2,lambda u,v:rudder(d,u,v*2-1),DARK,WOOD)
    for y in (1.4,3.31,5.93):rect(s,(0,y,18.47),.46,.17,.735,GOLD,BRASS)
    for d in SIDES:
        s.horn([(d*1.5,6.1,-16.16,.209),(d*.95,7.23,-18.78,.193),
                (d*.39,8.411,-20,.154),(d*.08,9.2,-20.38,.032)],GOLD,BRASS,9,10)
        # A painted lucky eye mounted to the curved fore strakes.
        if near:
            c=rail(-.831,d,.821)+X*(.115*d)
            axes=[xyz(d*.741,0,-.671),Y,xyz(d*.671,0,.741)]
            for r,t,col,kind in [(.65,0,BLUE,PLATE),(.562,.075,SUN,BRASS),(.382,.151,DARK,GLAZE),(.197,.194,TEAL,JADE)]:
                s.oval(c+axes[0]*t,(.157,r*.78,r),col,kind,17,12,axes)
    s.wire([(0,6.1,-18),(0,8.22,-20.1),(0,9.57,-20.61)],.154,RUST,WOOD,9,9)
    s.oval((0,9.55,-20.61),(.296,.379,.296),TEAL,JADE,15,10)
    cabin(s)

def cabin(s):
    near=s.lod<2
    # Stern deckhouse with a moon door and papered lattice panels.
    rect(s,(0,6.132,10.8),5.7,3.93,7.72,RUST)
    rect(s,(0,5.24,10.8),5.98,.33,7.92,DARK)
    rect(s,(0,5.436,10.8),6.13,.115,7.97,GOLD,BRASS)
    rect(s,(0,8.293,10.8),6.37,.43,8.14,TEAL,PLATE)
    for d in SIDES:
        for i in range(6):
            z=7.696+1.22*i
            rect(s,(d*2.88,6.69,z),.138,1.731,1.05,LIGHT,GLOW)
            if near:
                rect(s,(d*2.981,6.69,z),.071,1.77,.052,CEDAR)
                for y in [6.12,7.26]:
                    rect(s,(d*2.984,y,z),.072,.074,1.071,DARK)
                if s.lod==0:
                    for f in SIDES:
                        s.wire([(d*3,7.23,z+f*.498),(d*3,7.571,z)],.036,DARK,WOOD,5,1)
        for f in SIDES:
            z=10.8+f*3.806
            s.wire([(d*2.91,4.63,z),(d*2.91,8.73,z)],.144,RUST,WOOD,9,2)
            if near:
                for y in [7.814,5.48]:s.wire([(d*2.91,y,z),(d*2.91,y+.148,z)],.181,GOLD,BRASS,10,1)
            z=10.8+f*3.867
            rect(s,(d*1.933,6.65,z),1.162,1.607,.131,LIGHT,GLOW)
            if near:
                for x in (1.681,2.18):rect(s,(d*x,6.65,z+f*.086),.063,1.72,.052,DARK)
        z=10.8+d*3.92
        rect(s,(0,6.267,z),2.04,3.32,.17,BLUE,PLATE)
        if near:
            s.oval((0,6.294,z+.113*d),(.773,.773,.04),TEAL,PLATE,22,14)
            s.wire([(sin(tau*i/26)*.864,6.294+cos(tau*i/26)*.864,z+.123*d)
                     for i in range(27)],.056,GOLD,BRASS,7,32,True)
            rect(s,(0,6.295,z+.17*d),.078,3.24,.084,GOLD,BRASS)
        # Cambered canopy in two halves. The flying eaves carry silk lights.
        def eave(u,v):
            return xyz(d*3.843*v,8.47+(1-v)**2*1.361+v**2*.19+.679*(2*u-1)**6*v**2,
                       10.8+(2*u-1)*(4.26+.439*v))
        s.patch(s.n(24,8),s.n(13,4),eave,BLUE,GLAZE,d<0,lambda u,v:(5*u,2*v))
        s.wire([eave(i/18,1) for i in range(19)],.144,GOLD,BRASS,8,24)
        cols=[0,1]
        if near:cols.extend(i/19 for i in range(1,19))
        for j in cols:
            s.wire([eave(j,i/6) for i in range(7)],.157 if j in (0,1) else .062,
                   GOLD if j in (0,1) else TEAL,GLAZE,7,11)
            if j in (0,1):
                a=eave(j,1)
                s.wire([a,a-Y*1.481],.045,GOLD,BRASS,5,1)
                s.oval(a-Y*1.01,(.336,.441,.336),LIGHT,GLOW,15,11)
                if near:
                    for h in (.597,1.424):
                        s.oval(a-Y*h,(.219,.096,.219),GOLD,BRASS,11,7)
                    for k in (-1,0,1):
                        s.wire([a-Y*1.42,a-Y*1.961+X*(k*.079)],.039,RED,SILK,5,1)
    s.wire([(0,10.28,5.98),(0,9.911,8.04),(0,9.911,13.56),(0,10.28,15.62)],.163,GOLD,BRASS,11,19)
def canvas(s):
    # Each cloth panel has a different depth: the foot of the sail bears
    # the most wind. Span through the mast stays behind the shrouds.
    for z,b,h,w,k in MASTS:
        near=s.lod<2
        def sheet(u,v):
            length=w*(.896+.247*sin(v*3.401)-.331*v**4)
            x=(u-.438)*length-.821*v*v
            y=b+v*(h-b)+(.17+.83*v)*(u-.21)*3.42-.511*wave(u)*(.48+.52*v)
            luff=sin(pi*u)**.82
            end=v*k
            fold=(.21+.29*luff)*wave(end%1)**1.31
            return xyz(x,y,z-.328-x*.026-1.419*luff-fold*(1.13-.4*v))
        def colour(u,v):
            light=wave((v*k)%1)
            return val(dye(0xaa2813,0xe16023,.58*wave(u)+.19*v),.831+.196*light)
        s.patch(s.n(24,8),k*(6 if s.lod==0 else 4 if near else 2),sheet,colour,MEMBRANE,
                True,lambda u,v:(u,v))
        for j in range(k+1):
            edge=j in (0,k)
            tone=GOLD if edge else CEDAR
            s.wire([sheet(i/10,j/k) for i in range(11)],.108 if edge else .076,
                   tone,BRASS if edge else WOOD,7,16)
            if near:
                for d in (0,1):s.oval(sheet(d,j/k),(.157,.119,.118),SUN,BRASS,7,5)
        for d in (0,1):
            s.wire([sheet(d,i/k) for i in range(k+1)],.081,GOLD,BRASS,7,k*3)
            s.wire([xyz(0,h+2.806,z),sheet(d,1)],.044,HEMP,WOOD,5,2)
        # Swallow-tail signal pennants in the same wind as the sail.
        for d in SIDES:
            def pt(u,v):
                return (u*(6.02-.83*v),h+2.86-.714*u-.69+(1-v)*.69*d,
                        z+(.246+.245*u)*sin(9*u)*u)
            s.patch(s.n(21,6),2,pt,RED,PLUME,d>0)
            if near:s.wire([pt(i/19,0) for i in range(20)],.026,GOLD,BRASS,5,22)
def assemble(f):
    f.part('keel',hull,1.12,10)
    f.part('rig',canvas,.581,9)
    group=f.link(label='乘风 · 三桅楼船')
    f.link('keel',group)
    f.link('rig',group)
    f.motion(group,2,.037,.71)
    f.motion(group,0,.014,.042,2)
    f.save((0,14.31,0),(46,24,-36),41)
