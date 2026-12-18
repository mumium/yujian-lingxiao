"""A flying rorqual with the paired sails and courtship fins of a kun.
All dimensions in metres. The snout and flukes occupy about half a kilometre.
The lower pouch, mouth lining, brow ridges and outer fins have separate
topology so the swim cycle and the open mouth can be driven independently.
"""
from sculpt import *
MIDNIGHT=0x0b1942
BLUE=0x154578
REEF=0x138594
LAGOON=0x38adbd
CRYSTAL=0x7de5eb
ICE=0xcfedec
CREAM=0xe0dfc9
GOLD=0xf5c978
OCHRE=0xa2703c
WHITE=0xfff3c2
INK=0x071124
FIN_ROOT=(51,-16,73)
VENT_ROOT=(19,2,-97)
TAIL_ROOT=(0,21,-204)
# Distinct rise above and below the lateral line. The shoulder carries more
# mass than the crown and the caudal peduncle narrows into the flukes.
PROFILE=[
 (-244,1.5,24,2,1),(-231,9,23,6,5),(-213,12,22,9,8),
 (-181,13,19,14,12),(-157,15,16,17,14),(-122,21,13,21,19),
 (-75,31.3,10,29,26),(-27,45,6,44,38),(22,58,2,56,49),
 (78,69,1,64,60),(118,73.8,2,66.1,60),(146,70.5,2,62,56.3),
 (168,63.2,1,56.7,50),(188,54,-1,46,43),(204,43,-3,33,32),
 (213,31,-5,22,23),(218.5,18,-6,12.7,14.4),(220.45,8,-6,5,7),
 (221,.35,-6,.27,.26)]
@functools.lru_cache(None)
def dims(z):return sections(PROFILE,z)
def where(v):
    # Allocate rings to the large-radius nose without a pole in the flank.
    return -244+465*sin(v*pi*.5)
def mouth(z):
    return 1.923-.221*bell((z-109)/28)+.36*bell((z-177)/36)-.437*bell((z-224)/14)
def body(a,z,h=0):
    width,y,high,low=dims(z)
    c=cos(a);k=sin(a)
    d=bell((z-151)/8.7)*bell((abs(a)-1.64)/.16)
    shell=sin(a*17+z*.037)+.44*sin(27*a-z*.12)
    w=h-2.41*d+shell*.19*smooth(18,52,width)
    return xyz(k*(width+w),y+c*((high if c>0 else low)+w),z)
def pearl(s,p,r=1,col=WHITE,kind=GLOW):
    s.oval(p,(r,.954*r,1.04*r),col,kind,10 if r<1.5 else 16,8)
def thread(s,path,w,col,kind=BRASS,n=31,a=0,b=1):
    s.wire([path(lerp(a,b,i/(n-1))) for i in range(n)],w,col,kind,7,n*2)
def upper(s):
    def p(u,v):
        z=where(v);a=(2*u-1)*mouth(z)
        return body(a,z)
    def hue(u,v):
        z=where(v);a=abs(2*u-1)*mouth(z)
        a+=.046*sin(z*.11+sin(z*.031)*3.2)
        patch=.42+.24*cos(a*7-z*.022)+.13*cos(a*13+.053*z)+.12*sin(a*26-.086*z)
        c=dye(MIDNIGHT,BLUE,patch)
        c=dye(c,REEF,.59*bell((a-1.08)/.47)+.27*bell((a-1.89)/.31))
        return val(c,.81+.15*wave(v)+.084*sin(21*a+z*.09))
    s.patch(s.n(152,51),s.n(147,53),p,hue,STAR,True,
            uv=lambda u,v:(8*u,(where(v)+244)*.025))
    # The interior extends to the hinge so an open mouth never reveals sky.
    def palate(u,v):
        z=lerp(105,220.93,v)
        t=2*u-1
        corner=body(mouth(z),z)
        return xyz(t*corner.x,corner.y+(1.-t*t)*(5.8*wave(v)+2.2),z)
    s.patch(s.n(36),s.n(55),palate,lambda u,v:dye(INK,0x3f4f77,.48+.18*cos(u*72)),HIDE)
    mark=s.bookmark()
    def rim(t,dy=0):
        z=lerp(109,221,sin(t*pi*.5))
        q=body(mouth(z),z,.49)+Y*dy
        q.x*=1.-smooth(.971,1,t)
        return q
    s.horn([(*rim(j/27),1.48+1.57*wave(j/27)**.53) for j in range(28)],MIDNIGHT,HIDE,13,64,Y)
    thread(s,lambda t:rim(t,1.91)+X*(1.82*(1.-smooth(.91,1,t))),.45,GOLD,n=49)
    # The baleen is held by the palate. Each lamina tapers and twists.
    n=(62,37,16)[s.lod]
    for j in range(n):
        t=(j+.5)/n
        p=rim(t)-X*(1.36+2.4*wave(t))
        h=2.+6.6*wave(t)+1.25*sin(t*49)
        r=(.63+.37*wave(t))*(1+(.28*s.lod))
        s.horn([(*(p+Y*1.72),r,r*.72),(*(p-Y*(.43*h)),r*.83,r*.6),
                (*(p-Y*h-X*.37-Z*.41),.068,.08)],
                lambda u,v:dye(0x38617f,ICE,v),IVORY,7,7,Z)
    s.reflect(mark)

def pouch(s):
    def p(u,v,h=0):
        z=where(v)
        a=pi+(2*u-1)*(pi-mouth(z))
        q=body(a,z,h)
        opening=smooth(102,167,z)*(1-smooth(216,222,z)*.73)
        q.y-=(1.77+2.41*wave(v))*opening
        return q
    def groove(u,v):
        z=where(v)
        a=u*36+sin(z*.034+sin(tau*u)*4)*.167
        pleat=wave(a%1)**.72
        return p(u,v,(1.77*pleat-.98)*smooth(2,112,z)*wave(u)**.36)
    def shade(u,v):
        z=where(v)
        k=abs(u*2-1);w=sin(z*.061+u*18)
        off=smooth(.58,.992,k+.039*w)
        c=dye(0x8cbabf,CREAM,.6+.28*w)
        c=dye(c,0x205586,off)
        return dye(c,REEF,(1-smooth(-184,-12,z))*.6)
    s.patch(s.n(218,73),s.n(119,49),groove,shade,IVORY,True,
            uv=lambda u,v:(u*11.44,where(v)*.045))
    def tongue(u,v):
        t=2*u-1;z=lerp(109,220.99,v)
        q=body(mouth(z),z)
        return xyz(t*q.x,q.y-(2.+8.4*(1-t*t)*wave(v)),z)
    s.patch(s.n(47),s.n(48),tongue,0x122941,HIDE,True)
    mark=s.bookmark()
    def edge(t):
        v=lerp(.518,.999,t)
        q=p(0,v,1.01)
        q.x*=1.-smooth(.934,1,t)
        return q
    s.horn([(*edge(i/28),1.17+1.91*wave(i/28)**.57) for i in range(29)],
           lambda u,v:dye(INK,LAGOON,.41*wave(u)),SCALES,13,86,Y)
    # Fluted longitudinal folds are rounded at the chin and shallower aft.
    for j in range(0,18,2 if s.lod==2 else 1):
        u=(j+.44)/36
        def ridge(t):
            z=lerp(-22+29*cos(j*.61),216.7-j*.12,t)
            v=2/pi*math.asin((z+244)/465)
            return p(u+.0031*sin(z*.036+u*27),v,.12+.8*wave(t))
        thread(s,ridge,.55 if j>3 else .73,0x769ba4 if j>2 else LAGOON,IVORY,n=29)
    s.reflect(mark)

def gaze(s):
    mark=s.bookmark()
    # Rotate each almond-shaped socket into the actual normal of the flank.
    origin=body(1.647,152,.76)
    right=xyz(-.308,.088,.948).normalized()
    up=xyz(-.054,1.,-.088).normalized()
    out=up.cross(right).normalized()
    def eye(dx=0,dy=0,d=0):return origin+right*dx+up*dy+out*d
    def globe(r,y,w,col,k,d):
        s.oval(eye(0,0,d),(r,y,w),col,k,31,23,(right,up,out))
    # Build the iris on the curved sclera. Radial amber fibres end at
    # a dark limbus and the pupil sits just beneath two tiny highlights.
    globe(14.6,9.79,4.96,BLUE,SCALES,-2.79)
    globe(10.5,6.36,4.35,0x0b1d36,GLAZE,.16)
    def lens(u,v):
        a=u*tau
        return eye(5.68*cos(a)*v,5.29*sin(a)*v,6.17-2.61*v*v)
    def fibres(u,v):
        a=tau*u
        f=sin(a*61+1.92*sin(a*27)+1.1*v)+.67*sin(a*113+.81*v)
        c=dye(0xac511c,0xffec99,.66+.157*f-.182*sin(a))
        c=dye(c,0x5c361d,smooth(.82,.99,v))
        c=dye(0x07142a,c,smooth(.401,.504,v+.042*sin(a*7)))
        return c
    s.patch(s.n(148,62),s.n(28,13),lens,fibres,GLAZE,False)
    globe(2.22,2.65,.75,0x021123,GLAZE,5.81)
    for dx,dy,d,r in [(-1.17,1.77,6.12,.447),(-.49,2.08,6.01,.236),(2.01,-1.91,5.46,.18)]:
        pearl(s,eye(dx,dy,d),r)
    for sign in [-1,1]:
        def fold(t):
            return eye(11.84-26.8*t,sign*(5.36*wave(t)**.73)+1.77*(t-.45),
                       .77+3.06*wave(t)-2.76*t*t)
        def lid(u,v):
            a=fold(u)
            height=wave(u)**.582
            return a+up*(sign*(5.8*v+.97*wave(v))*height)+out*(height*(1.18*wave(v)-6.26*v*v))
        s.patch(s.n(49),s.n(16),lid,lambda u,v:dye(MIDNIGHT,REEF,.47+.38*v),SCALES,sign>0)
        s.horn([(*fold(t),1.65*wave(t)**.54+.04) for t in [0,.14,.31,.48,.72,.88,1]],
               lambda u,v:dye(BLUE,0x1e7792,.14+.6*v),SCALES,13,37)
        thread(s,lambda t:fold(t)+out*(1.64*wave(t)**.54),.374,GOLD,n=27)
    # Embossed bronze gill curls and climbing lower whisker.
    for j in range(3):
        def route(t):
            z=147-6*j-72*t+7*wave(t)
            a=1.81-.1*j-.13*t-.207*wave(t)**1.4+.044*sin(t*7.3)
            return body(a,z,.57+j*.244)
        s.horn([(*route(t),w,w*.69) for t,w in [(0,.02),(.19,2.11),(.52,2.98),(.82,1.54),(1,.02)]],
               lambda u,v:dye(OCHRE,WHITE,.24+.68*wave(v)),BRASS,11,34,Y)
        thread(s,lambda t:route(t)+X*1.68,.325,CRYSTAL,GLOW,n=24)
    for j in range(14):
        t=(j+.37)/14
        pearl(s,body(1.824-.154*t-.071*wave(t),143-t*79,1.),.4+.71*wave(t),
              CRYSTAL if j%4 else GOLD)
    s.reflect(mark)


def starlight(s):
    mark=s.bookmark()
    # Celestial cartography on the back. Long gold lines follow the skin,
    # short arcs join raised nacre pearls like sparse constellations.
    for k in range(7):
        a=.09+.192*k
        def line(t,h=1):
            z=197.-k*2.54-(302+16*k)*t
            theta=a+.065*sin(14*t+k*.69)+.029*sin(27*t+k*.57)+.21*bell((z-38)/56)*sin(k*2)
            return body(theta,z,h)
        pts=[(*line(i/35),(.21+.36*wave(i/35))*(.35+wave(i/35))) for i in range(36)]
        s.horn(pts,GOLD if k%2 else CRYSTAL,BRASS if k%2 else GLOW,7,117)
        for i in range(7):
            u=(i+.16+.73*rnd(i+27*k))/7
            p=line(u,1.31)
            r=.61+1.19*rnd(91*i+2*k)**1.6
            pearl(s,p,r,GOLD if i%3 else ICE)
            if i%3:continue
            theta=a+.065*sin(14*u+k*.69)
            q=xyz(cos(theta),-sin(theta),0)
            tang=xyz(sin(theta),cos(theta),0)
            for j in range(4):
                d=q*sin(.5*pi*j)+Z*cos(.5*pi*j)
                s.horn([(*(p+tang*.27),r*.49),(*(p+1.37*r*d),r*.237),
                        (*(p+(5.13 if j%2==0 else 3.37)*d*r),.014)],WHITE,GLOW,6,7)
    # Tight pearl clusters and broken light along the sides.
    for j in range([207,79,26][s.lod]):
        t=rnd(j*2.74);z=lerp(-155,201,t)
        a=.14+1.448*rnd(j*4.238)
        p=body(a,z,.59)
        v=(.26+1.11*rnd(j)**3)*(.62+.49*t)
        pearl(s,p,v,CRYSTAL if j%4 else GOLD,JADE if j%5 else GLOW)
    s.reflect(mark)

def crest(s):
    # The high sail is anchored to a series of bony rays whose lengths
    # change towards the flukes. Scalloped membrane spans the rays.
    def point(u,t):
        z=136-303*u
        p=body(0,z,-1.3)
        h=(16+43*bell((u-.61)/.219)+21*bell((u-.27)/.18))*wave(u)**.56
        d=.14*wave((19*u)%1)**1.1
        b=t*h*(1.-d)
        return p+xyz(sin(u*8.7)*b*.119,b,-b*(.66+1.22*t)+7*t*wave(u))
    def tint(u,v):return dye(BLUE,CRYSTAL,v**1.68*.88+.12*wave(19*u%1))
    s.patch(s.n(147),s.n(19),point,tint,MEMBRANE,uv=lambda u,v:(u*5.9,v*2.3))
    for i in range(1,19):
        u=i/19
        pts=[(*point(u,t),r*(.57+.43*wave(u))) for t,r in [(0,4.33),(.23,3.81),(.66,2.02),(.89,1.02),(1.14,.056)]]
        s.horn(pts,lambda a,v:dye(BLUE,ICE,v),JADE,11,20,X,.061)
        for side in SIDES:
            thread(s,lambda t:point(u,t)+side*X*(2.84-2.77*t)*wave(u)**.45,.344,GOLD,BRASS,14)
    thread(s,lambda t:point(t,1),.621,CRYSTAL,GLOW,93)
    # A recurved pair of cloud horns frames the central blowhole.
    mark=s.bookmark()
    path=[(14,36,184,9.7,8),(17,49,168,11,10),(25,64,152,9.1,8.11),
          (39,80,141,5.66,6.41),(44,93,125,3.79,4),(39,106,111,2.19,2.37),
          (37,119,89,.19,.09)]
    s.horn(path,lambda u,v:dye(0x225571,0xfff0bf,v**.83),IVORY,21,41,X,.074,.62,4)
    for j in range(8):
        t=.169+j*.082;pts=[]
        for i in range(4):
            r=bez(path,t+i*.009)
            pts.append((*r[:3],r[3]*(1.03+.16*wave(i/3)),r[4]*(1.02+.13*wave(i/3))))
        s.horn(pts,GOLD if j%3 else CRYSTAL,BRASS if j%3 else GLOW,17,6,X,.04)
    for i in range(3):
        x,y,z,r,_=bez(path,.24+.161*i)
        s.horn([(x,y,z,r*.779),(x+10,y+9,z-8,4.7-i*.53),(x+18,y+13,z-19,2.86),
                (x+21+5*i,y+24,z-45+6*i,.031)],lambda u,v:dye(OCHRE,WHITE,v),BRASS,11,22,Y)
    for j in range(4):
        def arc(t):
            a=.28+.108*j+.093*sin(6.1*t)
            return body(a,lerp(204-j*4,116-6*j,t),1.27+2*wave(t))
        s.horn([(*arc(t),r) for t,r in [(0,.1),(.18,1.91),(.58,4.01),(.88,1.91),(1,.038)]],
               lambda u,v:dye(OCHRE,GOLD,v),BRASS,12,28,X)
        thread(s,lambda t:arc(t)+Y*3.14*wave(t),.59,ICE,GLOW,n=28)
    s.reflect(mark)
    p=body(0,142,1.6)
    s.oval(p,(7.1,1.78,15.51),BLUE,SCALES,24,16)
    s.oval(p+Y*1.12,(4.2,1.67,9.7),INK,HIDE,24,15)
    for j in range(2):
        thread(s,lambda t:p+xyz((4.1+j*2.11)*sin(t*tau),2.11-j*.82,(9.6+4.7*j)*cos(t*tau)),
               .49,GOLD if j else CRYSTAL,BRASS if j else GLOW,25)

def streamers(s):
    mark=s.bookmark()
    for j in range(3):
        p=body(1.67+j*.117,202-j*7,1.27)
        s.oval(p,(6.8,5.47,9.7),REEF,SCALES,25,15)
        p.x-=3.2
        trail=[(*p,4.3,2.61),(61+j*7,-9-j*5,198,3.4,2.63),(84+j*9,-18-j*9,178,2.61,2),
               (100+j*12,-27-j*13,143,1.87,1.31),(118+j*11,-26-13*j,95-j*8,1.23,1.1),
               (147+j*7,-19-16*j,54-j*8,1.09,.66),(171+j*13,-16-17*j,13-j*11,.22,.086)]
        s.horn(trail,lambda u,v:dye(OCHRE if j==1 else BLUE,0x96f6f2,.42+.5*v),
               BRASS if j==1 else JADE,12,66,Y,.029,1.6)
        thread(s,lambda t:Vector(bez(trail,t)[:3])+Y*(1.46-1.21*t),.35,CRYSTAL,GLOW,n=34)
        for k in range(7):
            q=Vector(bez(trail,.081+.118*k)[:3])
            pearl(s,q,(2.7-2.39*k/7)*1.38,GOLD if k%2 else LAGOON,BRASS if k%2 else JADE)
        p=Vector(bez(trail,.766)[:3])
        s.leaf([(*p,.7),(*(p+xyz(6,-3,-11)),4.6),(*(p+xyz(12,-4,-25)),3.3),
                (*(p+xyz(28,6,-48)),.01)],CRYSTAL,MEMBRANE,Y,9,21)
    s.reflect(mark)

def sail(s,index):
    # Each leading edge rolls back on itself. A mounting cuff and dozens
    # of shaped rays are solid meshes; there are no flat sprite fins.
    L,W,N=[(187,117,16),(102,57,11),(137,96,15)][index]
    def point(u,v,depth=0):
        tip=wave(.89*u)**.67
        margin=wave((N*u)%1)
        if index==2:
            x=L*(u+.088*wave(u)*v)
            z=L*(-.06+.166*wave(u)-.668*u**2)-W*(v-.27)*(1-u**1.74)**.66
            y=L*(.034*wave(u*1.7)+.177*u*u)-6*v
        else:
            x=L*(u-.137*wave(u)*v)
            z=L*(.067-.513*u-.626*u*u)-W*(v-.32)*max(.0,1-u)**.51
            y=L*(.146*wave(u*1.46)-.11*u*u)-17*wave(u)*v
        y+=wave(v)*(.049*L+.014*L*cos(2*pi*N*u+2*v))*(1.-u)+depth
        z+=(8.4 if not index else 5.1)*v**3*margin*tip+11*sin(v*3.1)*wave(u)
        return xyz(x,y,z)
    def shade(u,v):
        a=float((N*u)%1)
        base=dye(0x102a56,0x23869c,.174+.57*v+.216*u)
        return dye(base,0x86e0de,.17*wave(a)+.57*v*v+.24*u*u)
    s.patch(s.n(138 if not index else 88,39),s.n(38),point,shade,MEMBRANE,
            uv=lambda u,v:(u*6.6,v*3.4))
    for j in range(N):
        a=j/N
        def ray(t):return point(a,t)
        s.horn([(*ray(t),w*(1-.88*a),w*(1-.88*a)*.64) for t,w in [(0,4.12),(.21,2.97),(.58,2.1),(.91,.84),(1,.236)]],
               lambda u,v:dye(BLUE,ICE,v),SCALES,10,23,X,.076)
        thread(s,lambda t:point(a,t,(2.71-2.37*t)*(1-.88*a)),.424,
               GOLD if j%3 else CRYSTAL,BRASS if j%3 else GLOW,n=19)
        if j%2==1 or j<4:continue
        p=point(a,.72);q=point(a,1)
        reach=(1-a*.611)*(1 if index!=1 else .6)
        vec=xyz(14*reach,5*sin(j*.69),-49*reach)
        s.leaf([(*p,1),(*q,7.57*reach),(*(q+vec*.74),5.94*reach),(*(q+vec*1.55),.04)],
               lambda u,v:dye(BLUE,CRYSTAL,.7*v+.25*wave(u)),MEMBRANE,X,12,25,.092)
        s.horn([(*p,1.27),(*q,1.52),(*(q+vec),.83),(*(q+vec*2.7),.06)],CRYSTAL,GLOW,7,26)
    s.horn([(*point(t,.011),r,r*.69) for t,r in [(0,11.5),(.17,12.4),(.42,9.16),(.79,4.76),(.93,2.8),(1,.24)]],
           lambda u,v:dye(BLUE,CRYSTAL,.22+.5*v+.147*wave(u)),STAR,24,65,Z,.032)
    for i in range(4):
        thread(s,lambda t:point(t,.04+.033*i,(3.6+i*1.76)*(1.-t**1.8)),.41+i*.14,GOLD if i<3 else CRYSTAL,
               BRASS if i<3 else GLOW,n=43)
    for j in range(18):
        t=(j+.46)/18
        pearl(s,point(t,.14,7.7*(1.-t)),1.49-.94*t,CRYSTAL if j%2 else WHITE)

def assemble(f):
    for name,fn,reach in [('mantle',upper,9),('pouch',pouch,6),('gaze',gaze,3),
        ('constellation',starlight,3),('crown',crest,5),('barbels',streamers,4),
        ('pectoral',lambda s:sail(s,0),4),('ventral',lambda s:sail(s,1),4),('fluke',lambda s:sail(s,2),4)]:
        f.part(name,fn,reach,8)
    trunk=f.link(label='Swim')
    for k in ['mantle','gaze','constellation','crown','barbels']:f.link(k,trunk)
    mouth=f.link(parent=trunk,p=(0,-5,108),label='Gape')
    f.link('pouch',mouth,(0,5,-108))
    for k,q in enumerate([FIN_ROOT,VENT_ROOT,TAIL_ROOT]):
        for side in SIDES:
            x,y,z=q
            fin=f.link(['pectoral','ventral','fluke'][k],trunk,(side*x,y,z),scale=(side,1,1))
            f.motion(fin,2,[.196,.224,.097][k]*side,-k,1)
            f.motion(fin,0,[.106,.12,.29][k],-k-.29,1)
    f.motion(trunk,0,.083,.41)
    f.save((0,1,-12),(817,306,691),521)
