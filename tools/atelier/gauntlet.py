"""Draped sleeves and articulated hands. Rest pose is the wearer's left arm
(as seen from in front). Mirror it about the chest for the opposite side."""
from tailor import *

def shoulder(s):
    # Curved continuous cloth yoke. The upper sheet laps the sleeve bell
    # and the stitch lines run tangentially, like a tailored shoulder.
    def panel(u,v,lift=0):
        a=(u-.5)*pi*1.67
        roll=.036+v*(2.069-.22*sin(2*a)+.071*sin(5*a))
        w=sin(roll)
        f=(3.53*sin(6*a+v*.72)+1.94*sin(11*a+v*1.21))*w
        r=89+v*11.8+f+lift
        z=r*sin(a)*w-6.0*v
        x=-4+31*v+cos(a)*r*w
        y=-23+(96+lift+f*.3)*cos(roll)+8.5*cos(a)*w+6.3*wave(v)
        return xyz(x,y,z)
    fabric(s,82,43,panel,ECRU,lambda u,v:(u*1.18,.92-.57*v),
           lambda u,v:val(0xedffff,.94+.048*wave(v)))
    def selvage(u,v):return panel(u,.831+.16*v,1.6+.83*wave(v))
    fabric(s,82,8,selvage,INDIGO,lambda u,v:(u*1.35,.08*v))
    for v,w,col in [(0,1.37,PALE),(.83,.79,NEPHRITE),(1,1.15,GOLD)]:
        cord(s,lambda t:selvage(t,v),w,col,n=59)
    # Hand-stitched bamboo. Group the leaves in threes on each stem.
    for sign in SIDES:
        def silk(u,v,d=0):return panel(.5+sign*u,v,1.16+d)
        for k in [0,1]:
            def vein(t):return silk(.031+t*(.346-.06*k),.79-(.31+.11*k)*wave(.78*t)-.14*k*t,.55)
            cord(s,vein,.68,PALE if k else NEPHRITE,LEAF,n=43)
            for i in range(4):
                t=.117+i*.215
                for d in SIDES:
                    u=.031+t*(.346-.06*k); v=.79-(.31+.11*k)*wave(.78*t)-.14*k*t
                    def leaf(x,y):
                        w=.0083*wave(y)**.85*(2*x-1)
                        return silk(u+.046*y+.008*wave(y)+w,v+.083*d*y+.042*wave(y)-1.84*d*w,1)
                    s.patch(s.n(4),s.n(11),leaf,NEPHRITE if k else PALE,LEAF)
    # Small openwork fastening at the shoulder seam.
    eye=panel(.5,.538,3.1)
    a=xyz(.37,-.934,0).normalized()
    b=xyz(.93,.365,0).normalized()
    inro(s,eye,.7,Z,a,b,False)

def sleeve(s):
    # Shoulder to elbow. Air is caught beneath the wide outer sleeve.
    def core(a,v,h=0):
        r=57+16.12*wave(v)+6.34*sin(a*7.14+v*3.71)+3.48*cos(11*a-v*2.1)
        b=v+.047*cos(4*a+2.81*v)*wave(v)
        return xyz(86*b+(r+h)*cos(a),47-376*v+10*wave(v)*cos(a*3.6),-1+(r+h)*sin(a))
    fabric(s,66,54,lambda u,v:core(u*tau,v),INDIGO,lambda u,v:(u*1.21,1-v))
    def outer(u,v):
        a=u*tau
        d=1-smooth(-1.03,.89,sin(a))
        f=sin(9*a+1.63*v)+.58*sin(a*16-2*v)
        rr=65+16*wave(v)+28*v+f*(5.2+3.75*v)
        x=74*v+rr*cos(a)*(1-.072*v)+17*v*v
        z=rr*sin(a)+3.1*cos(6*a+11*v)-47*v**1.72
        y=53-(295+147*d+26.4*cos(a))*v+12*wave(v)*sin(5*a+12*v)+9*v**3*sin(7*a)
        return xyz(x,y,z)
    fabric(s,92,59,outer,ECRU,lambda u,v:(1.2*u+.07,1-.69*v))
    # Turn under the open pattern at the shoulder. Keep the full cap
    # when either arm rotates away from the chest during a spell.
    def join(u,v):
        a=u*tau
        p=outer(u,0)
        return xyz(p.x*cos(1.57*v)-24*v,p.y+12.9*sin(1.57*v),p.z*cos(1.57*v))
    fabric(s,92,16,join,ECRU,lambda u,v:(1.2*u+.07,1-.232*v),flip=True)
    # Dark facing and amber couched lines below the elbow.
    def cuff(u,v):
        a=u*tau
        return outer(u,.905+.095*v)+xyz(cos(a),-.32,sin(a))*(2+wave(v))
    fabric(s,92,8,cuff,INDIGO,lambda u,v:(1.6*u,.37*v))
    for v,w,c in [(.906,1.32,NEPHRITE),(.937,.87,PALE),(.998,1.92,GOLD)]:
        cord(s,lambda u:outer(u,v),w,c,n=62,loop=True)
    fabric(s,88,12,lambda u,v:outer(u,1-.196*v)+xyz(-3*v-5*v*cos(u*tau),1.4,-6*v*sin(u*tau)),
           INDIGO,lambda u,v:(u*1.45,.32*v),flip=True)
def drape(s):
    # An open fall from the outer side of the upper arm. Wrist movement is
    # independent so hand seals never have to pass through a closed cone.
    def point(u,v):
        a=lerp(.21,-1.9,u)+.12*sin(v*4.53+u*3)
        w=wave(v)
        f=sin(17*u+3*v)+.56*cos(34*u+1.2*v)
        x=1+115*v+(54+42*smooth(.03,.49,v)+10*f)*cos(a)+7*w+19*v*u
        y=25-(465+231*wave(.98*u)+52*u)*v+13*w*f
        z=(54+61*smooth(.06,.48,v)+7*f)*sin(a)-2-(71+31*u)*v-20*v*v
        return xyz(x,y,z)
    fabric(s,47,49,point,ECRU,lambda u,v:(.07+.85*u,.98-1.36*v),flip=True)
    for u in [0,.047,.967,1]:
        cord(s,lambda t:point(u,t),1.9 if u in [0,1] else .91,GOLD,n=32)
    for v in [.934,.98,1]:
        cord(s,lambda t:point(t,v),1.87 if v==1 else .83,GOLD,n=37)

def wrist(s):
    def p(a,v,d=0):
        t=v
        r=lerp(62,32,v)+6.36*cos((v-.32)*7.16)+4.9*bell((v-.97)/.066)
        return xyz(25*t+(r+d)*cos(a),36-298*t+13*cos(a)*wave(v),78*t+(r+d)*sin(a))
    fabric(s,68,39,lambda u,v:p(u*tau,v),SCROLL,lambda u,v:(u,1-v*.83))
    s.oval((24,-246,72),(31,23,32),0x2e2224,HIDE,26,16)
    for t in [.33,.74,.946]:
        width=.06 if t==.74 else .11
        def band(u,v):
            a=u*tau
            return p(a,lerp(t-width*.5,t+width*.5,v),3.9+2.16*wave(v))
        fabric(s,54,7,band,INDIGO,lambda u,v:(u,.09*v))
        for v in [0,1]:cord(s,lambda u:band(u,v),1.57,GOLD,n=31,loop=True)
    for j in range(3):
        a=j*tau/3
        for d in SIDES:
            s.horn([(*p(a+da*d,t,h),w) for da,t,h,w in [(.52,.4,4,1.64),(.23,.52,4,1.69),
                    (.16,.61,5,1.27),(.28,.64,4,.72),(.33,.577,4,.1)]],GOLD,BRASS,7,19)
        s.oval(p(a,.747,6),(4,6,4),NEPHRITE,JADE,11,7)
    inro(s,p(0,.672,7),.66,-Z,Y,X,False)


def palm(s):
    def p(u,v):
        a=tau*u
        w,x,z,r=sections([(0,26,0,2,29),(.26,23,0,1,31),(.6,21,-1,2,43),(.85,17,0,5,46),
                          (1,11,0,7,39)],v)
        tendons=.95*wave(v)*bell((cos(a)-1)/.42)*cos(4.9*pi*sin(a))
        muscle=4.8*bell((sin(a)-.44)/.53)*bell((v-.59)/.34)
        return x+(w+2*wave(v))*cos(a)+tendons-muscle,-112*v+23+v**5*sin(a)*1.74,z+r*sin(a)
    s.patch(s.n(51),s.n(31),p,lambda u,v:dye(0xefbdac,0xffe1d2,.43+.33*wave(v)+.18*cos(tau*u)),IVORY)
    # Thenar and hypothenar pads. Knit the metacarpals into the knuckles.
    s.oval((-10,-40,22),(16,32,21),0xf8d2c1,IVORY)
    for i,(y,z) in enumerate([(-81,32),(-87,11),(-84,-10),(-74,-29)]):
        s.oval((1,y+5,z),(13,17.9,11.4),0xf6c7b8,IVORY,17,11)
        if s.lod==0:
            s.horn([(19,-12,z*.51,.19),(20,-38,z*.74,.96),(16.8,y+13,z,.77),(12.6,y,z,.05)],0xf4cfbf,IVORY,6,9,Z)
    s.horn([(-9,-19,26,15),(-16,-38,42,13.9),(-18,-49,51,11.75),
            (-23,-69,59,10.89),(-26,-83,60,8.6),(-27,-88,58,.3)],0xfbd3c5,IVORY,18,31)
    s.oval((-18,-77,66),(3.5,10.1,5.6),0xffdfd6,GLAZE,12,9)
def finger(s,j):
    # Three independently posed phalanges with broad joint heads and nail beds.
    profile=[[(0,4),(.13,10.4),(.35,10.7),(.72,9.91),(.87,10.14),(1,8.57)],
             [(0,6.3),(.26,9.8),(.49,9.57),(.85,8.74),(1,7.14)],
             [(0,4),(.19,8.5),(.44,8.67),(.72,8.26),(.9,6.91),(1,.23)]][j]
    length=[48,33,29][j]
    def p(u,v):
        a=tau*u;r=sections(profile,v)[0]-.47*bell((v-.334)/.042)
        return r*1.06*cos(a)-1.73*v*v,7-length*v,r*.927*sin(a)
    s.patch(s.n(21),s.n(17),p,lambda u,v:dye(0xecb5a8,0xffe0d1,.62+.17*cos(u*tau)-.36*bell((v-.31)/.068)),IVORY)
    if j==2:
        def nail(u,v):
            t=2*u-1
            return xyz(7.98-1.36*t*t-wave(v)*.43,-3.9-13.42*v,5.76*t*(.66+.34*wave(v)**.42))
        s.patch(s.n(12),s.n(9),nail,lambda u,v:dye(0xf1b7b0,0xffe3d8,smooth(.65,.89,v)),GLAZE)
    else:
        for v in [.215,.284]:
            cord(s,lambda t:p(.394+.21*t,v+.051*wave(t)),.32,0xc98675,IVORY,6,facets=4)
