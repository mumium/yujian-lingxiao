"""Hunters of the black sun. Carved iron raven, inlaid fire opals,
suspended temple drops, articulated gorget and blade-feather tassets.
The common layered garments and plumes are linked from the wardrobe.
"""
from tailor import *
CARBON=0x131522
WINE=0x65152f
LACQUER=0x94253a
CRIMSON=0xcb3846
COPPER=0xb46a3b
GARNET=0x650f32
FIRE=0xff4439
STEEL=0x41364b
ELECTRUM=0xefba75
EMBER=0xff986d

def mask(s):
    # Smoothly cambered backplate and curled lower cheeks. The beak,
    # eyelids, crown and ear guards stand proud of this surface.
    sections_y=[(0,26,83,13),(19,38,95,13),(48,57,99,9),(77,69,97,6),
                (106,79,98,2),(128,83,98,4),(152,79,96,3),
                (184,72,89,-3),(204,58,76,-9),(216,32,48,-9)]
    def plane(u,v,extra=0):
        h=210*v+42*(1-v)*abs(u)**1.9+7*wave(v*1.4)*abs(u)
        a=u*1.372
        width,r,z=sections(sections_y,h)
        d=17.7*bell(u/.127)*bell((v-.426)/.304)
        d+=5.4*bell((abs(u)-.482)/.29)*bell((v-.36)/.16)
        d+=4.5*bell((abs(u)-.318)/.33)*bell((v-.69)/.099)
        d+=3.66*bell(u/.162)*bell((v-.11)/.13)
        return xyz((width+extra)*sin(a),h,z+(r+extra+d)*cos(a))
    s.patch(s.n(87),s.n(77),lambda u,v:plane(2*u-1,v),
        lambda u,v:dye(CARBON,STEEL,.38+.23*wave(u)+.26*sin(v*5+u*8)),PLATE)
    s.oval((0,104,-4),(76,115,81),CARBON,HIDE,45,38)
    for t in [0,.027,.932]:
        cord(s,lambda u:plane(2*u-1,t,1),2.12 if not t else 1.24,
             ELECTRUM if t else COPPER,n=43)
    mark=s.bookmark()
    # Raised nasal keel and individual cheek flutes.
    def spine(u,v):
        a=.016+.044*wave(v)+.114*bell((v-.87)/.19)
        return plane(u*a,.069+.91*v,1.36+11*wave(v)*(1-u))
    s.patch(s.n(11),s.n(49),spine,lambda u,v:dye(COPPER,GOLD,1-u*.92),BRASS)
    cord(s,lambda v:spine(1,v),.91,PALE,n=23)
    for i in range(4):
        def cheek(u,v):
            a=lerp(.047+i*.037,.861+.123*wave(v),v)
            h=.067+.094*i+.181*v+.066*v*v-.076*wave(v)
            return plane(a,h+(u-.5)*.085*wave(v)**.68,2.1+wave(u)*wave(v)*5.+i*.42)
        s.patch(s.n(9),s.n(31),cheek,lambda u,v:dye(CARBON,STEEL,.22+u*.77),PLATE)
        for k,col in [(0,COPPER),(.891,ELECTRUM)]:
            cord(s,lambda t:cheek(k,t),1.1 if not k else .71,col,n=27)
    # Recessed, tapered opening edged with a fine molten filament.
    def eye(t,v,layer=0):
        x=.109+.628*t
        yy=.524+.073*t+.031*t*t-.032*wave(t)
        w=wave(t)**.71
        return plane(x,yy+v*w*.056,2.88+layer+2.36*w)
    s.patch(s.n(38),s.n(9),lambda u,v:eye(u,v*2-1),0x0c091a,HIDE)
    s.patch(s.n(32),s.n(6),lambda u,v:eye(u,(v*2-1)*.412,.83),
            lambda u,v:dye(CRIMSON,EMBER,wave(v)*wave(u)),GLOW)
    s.oval(eye(.346,0,1.6),(3.17,6.1,3.2),0xffca76,GLOW,14,13)
    for k in [-1,1]:
        cord(s,lambda t:eye(t,k,1.7),1.62 if k==1 else .93,GOLD,n=37)
        cord(s,lambda t:eye(t,k*1.38,1.5),.72,COPPER,n=37)
    # The two gilt brows flare towards the curled points of the helmet.
    for k in range(3):
        def plume(v):
            a=lerp(.043+k*.066,.99-k*.12,v)
            h=.558+.086*k+.183*v+.033*v*v-.048*wave(v)+.036*sin(v*6.2)
            return plane(a,h,3.6+wave(v)*6.)
        s.horn([(*plume(t),r,r*.67) for t,r in [(0,.54),(.17,4.38),(.42,6.1),(.81,3.81),(1,.28)]],
               lambda u,v:dye(COPPER,PALE,.38+.32*wave(v)+.19*wave(u)),BRASS,10,31,Y,.042)
        cord(s,lambda t:plume(t)+xyz(.3,4.13,2.6),.92,PALE,n=25)
    for i in range(12):
        a=.148+i*.065
        p=plane(a,.422+.018*i+sin(i*.6)*.013,4.58)
        s.oval(p,(1.28,1.32,1.06),ELECTRUM if i%3 else FIRE,BRASS if i%3 else GLOW,9,6)
    # Temple wings and the hooked outer quills.
    for j in range(4):
        pts=[(63,126-j*7,57,14,14),(87-j*2,155-j*9,35,15,8),
             (101+.4*j,182-j*13,6,11.4,5),(111+7*j,212-j*18,-27,5,3),
             (119+j*12,237-21*j,-57-6*j,.061,.053)]
        s.horn(pts,lambda u,v:dye(CARBON,0xbc7c4c,.1+.45*v+.12*cos(u*24)),PLATE,12,21,X,.04,.24)
        s.horn([(x+5*wave(i/4),y,z+r*.63,r*.169) for i,(x,y,z,r,_) in enumerate(pts)],GOLD,BRASS,7,20)
    s.oval((77,105,6),(17,28,23),WINE,JADE,25,22)
    inro(s,xyz(87,108,9),1.23,-Z,Y,X,False)
    for i in range(2):
        def drop(v):return xyz(86+i*6+2*sin(4*v),87-(76+i*25)*v,6-21*i+7*v)
        cord(s,drop,.74,ELECTRUM,n=12)
        for j in range(5):
            r=3.37 if j==3 else 2.21
            s.oval(drop(.44+.108*j),(r,r*1.7,r),FIRE if j==3 and not i else COPPER,GLOW if j==3 and not i else BRASS,10,9)
        q=drop(1)
        s.horn([(*q,1.2),(*(q-Y*9),4,3),(*(q-Y*21),.13,.22)],LACQUER,JADE,10,12)
    s.reflect(mark)
    # Red bindi, chased bezel and three tines on the high brow.
    for r,h,k in [(1,2,BRASS),(.78,6,JADE),(.4,9,GLOW)]:
        s.oval((0,151,110+h),(11*r,21*r,4),{BRASS:GOLD,JADE:GARNET,GLOW:FIRE}[k],k,22,18)
    for side in [0,-1,1]:
        s.horn([(12*side,162,98,4),(21*side,194,96,9.17,4.6),(28*side,223,79,5,2.6),
                (27*side,253-19*abs(side),54,.16,.081)],lambda u,v:dye(COPPER,PALE,v),BRASS,13,27,X,.089)
    # Armour rises around the throat, covering the rear lower edge.
    s.horn([(0,-104,1,59,63),(0,-25,0,56,51),(0,42,2,53,52),(0,63,4,49,50)],CARBON,HIDE,47,18)

def collar(s):
    for j in range(4):
        def fall(u,v):
            a=(u-.5)*tau
            w=wave(v)
            y=541-j*25+36*v-22*cos(a)+6*sin(a*4+j)*v
            x=87+22*j-12*v+6*w
            z=87+15*j-8*v+9*w+5*cos(a*7)
            return xyz(x*sin(a),y,z*cos(a))
        fabric(s,89,12,fall,SCROLL,lambda u,v:(u*2,v*.27))
        cord(s,lambda t:fall(t,.02),2.31,ELECTRUM,n=53,loop=True)
        cord(s,lambda t:fall(t,.23),1.16,COPPER,n=53,loop=True)
    for side in SIDES:
        for j in range(8):
            a=side*(.13+.375*j)
            v=xyz(sin(a),0,cos(a))
            p=v*138+Y*(437-18*cos(a))
            s.horn([(*(p+18*Y),2),(*p,13,5),(*(p+v*17-Y*19),8,4),(*(p+v*31-Y*76),.3,.12)],
                lambda u,t:dye(COPPER,GOLD,t),BRASS,9,21,xyz(v.z,0,-v.x))
    inro(s,xyz(0,427,144),1.64)
    s.oval((0,426,159),(7.8,11.4,6.1),FIRE,GLOW)


def shoulder(s):
    s.oval((13,-12,1),(88,81,94),CARBON,PLATE,36,25)
    for j in range(4):
        def scale(u,v):
            a=(u-.5)*pi*1.42
            x=(80+21*v+6*j)*cos(a)
            y=54+29*v-43*j+22*cos(a)+5*sin(6*a)
            z=(94-7*j+8*v)*sin(a)
            return xyz(6+j*10+x,y,z)
        s.patch(s.n(61),s.n(13),scale,lambda u,v:dye(0x0b1124,0x7a3444,.24+.37*wave(v)+.14*cos(u*42)),PLATE)
        for v,r,col in [(0,1.46,GOLD),(.112,.93,COPPER),(.983,2.13,GOLD)]:
            cord(s,lambda u:scale(u,v),r,col,n=41)
    for j in range(9):
        a=(j-4)*.319
        q=xyz(63*cos(a),57,78*sin(a))
        v=xyz(1.22*cos(a),.53+.28*cos(a),1.19*sin(a)-.24).normalized()
        flank=xyz(-sin(a),0,cos(a))
        h=71+56*cos(a)
        axis=xyz(cos(a),-1,sin(a))*.77
        def blade(t):
            return q+v*(h*t)+Y*(25*t*t-6*wave(t))-Z*(48*t**2)
        times=[0,.18,.46,.77,1]
        s.horn([(*blade(t),r,r*.61) for t,r in zip(times,[9,19,15,7,.06])],
           lambda u,t:dye(0x251e34,0xc74c38,.19+.29*t+.21*sin(5*u*tau)),PLATE,12,24,flank,.042)
        s.horn([(*(blade(t)-axis*r),w) for t,r,w in zip(times,[6,11,9,4,0],[1.62,2.1,1.78,.84,.06])],GOLD,BRASS,6,16)
    inro(s,xyz(137,19,1),2.13,-Z,Y,X,False)

def glove(s):
    from gauntlet import palm
    k=s.bookmark()
    palm(s)
    for i in range(k[0],len(s.p)):
        x,y,z=s.p[i]
        s.c[i]=dye(CARBON,STEEL,.36+.21*sin(.114*y))
        s.kind[i]=HIDE
    for j,h in enumerate([0,1,2,3]):
        z,y=32-20*j,[-81,-87,-84,-74][j]
        p=xyz(0,y,z)
        tuck=1 if h>1 else .09
        for k in range(3):
            direction=xyz(-sin((k+1)*tuck*.75),-cos((k+1)*tuck*.75),.048*(1.5-h))
            q=p+direction*[36,24,20][k]
            r=(10.1-k*.93)*(1-.043*h)
            s.horn([(*(p-direction*4),r*.91),(*p,r),(*(p.lerp(q,.58)),r*.96),(*q,r*.82)],STEEL,HIDE,11,11,Z)
            s.oval(q,(r*.86,r*.92,r*.83),CARBON,HIDE,11,9)
            s.horn([(*(p+direction*4),r),(*(p+direction*6),r*1.12),(*(p+direction*9),r*.97)],GOLD,BRASS,11,5,Z)
            p=q
        s.oval((13,y+11,z),(6,16,7.61),COPPER,BRASS,13,9)
    inro(s,xyz(25,-42,2),1.12,-Z,Y,X,False)

def ribbon(s):
    # Double return, longitudinal pleats and a toothed border at the end.
    def stream(u,v):
        x=2*u-1
        return xyz(45*v+53*wave(v)-13*sin(v*11)+x*(46+26*v+15*sin(v*4)),
                   -764*v+32*sin(3.11*v+x*4.64)+76*x*v*v,
                   -296*v-76*sin(v*6.1)-2.1*x+18*sin(9*u-7*v))
    fabric(s,26,62,stream,ECRU,lambda u,v:(u*.42,v*1.54))
    for k in [0,.037,.86,.92,1]:
        cord(s,lambda v:stream(k,v),1.42 if k in (0,1) else .79,PALE,n=44)
    for k in range(4):
        cord(s,lambda u:stream(u,.991-.027*k),1.46,PALE,n=21)

def assemble(f):
    for name,fn in [('obsidian',mask),('gorget',collar),('quills',shoulder),('glove',glove),('train',ribbon)]:
        mm(f,name,fn,9)
    weave(f)
    chest=f.link(label='Breath')
    h=f.link('obsidian',chest,(0,.532,.016))
    f.link('gorget',chest)
    for sign in SIDES:
        shoulderRoot=f.link('quills',chest,(.176*sign,.415,0),scale=(sign,1,1))
        a=f.link('train',chest,(.061*sign,.49,-.094),scale=(sign,1,1))
        f.motion(a,0,.13,sign,2)
        f.link('glove',chest,(.242*sign,-.128,.121),scale=(sign,1,1))
        f.motion(shoulderRoot,0,.084,sign)
    f.motion(h,1,.402)
    f.save((0,.399,.04),(.564,.68,2.454),1.09)
