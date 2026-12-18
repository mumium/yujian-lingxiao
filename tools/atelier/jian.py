"""A convex double-ground jian. Length coordinates agree with the spells.
The player stands on the spine; the long edge terminates at Y=540 mm."""
from tailor import *
EMERALD=0x39c7ad
DEEP=0x075454
SILVER=0xe4fff2
AQUA=0xa0ffeb
def jian(s):
    profile=[(-289,42,11.3),(-262,44.7,11),(-218,37,9.9),(-171,36.7,9.6),
             (45,35,9.2),(274,30.8,8.1),(425,24.46,6.34),
             (488,15.6,4.79),(527,5.8,2.36),(540,.08,.04)]
    cross=[(0,1),(.057,1.04),(.154,.884),(.263,.74),(.42,.699),(.695,.46),(.783,.46),(.913,.297),(1,.008)]
    def blade(x,y,h=0):
        w,d=sections(profile,y)
        return xyz(x*w,y,sections(cross,abs(x))[0]*d+h)
    def tint(u,v):
        x=abs(2*u-1)
        c=dye(0x05333e,0x39cfc4,smooth(.17,.86,x))
        c=dye(c,EMERALD,.32*bell(v/.35))
        return dye(c,SILVER,.83*bell(x/.083))
    start=s.bookmark()
    s.patch(s.n(46,24),s.n(65,25),lambda u,v:blade((2*u-1)*.784,lerp(-286,540,v)),
            tint,JADE,uv=lambda u,v:(u,4*v))
    for side in SIDES:
        s.patch(s.n(7),s.n(71,23),lambda u,v:blade((.783+u*.217)*side,lerp(-285,540,v)),
                lambda u,v:dye(0x78b5bf,SILVER,wave(u*.92)**.61),BRASS,side<0)
        for x,w,c,mat,a,b in [(.92,.72,AQUA,GLOW,-245,537),(.775,.81,GOLD,BRASS,-264,484),
                           (.142,.78,PALE,BRASS,-234,420),(.22,.63,0x61fdd4,GLOW,-227,339)]:
            cord(s,lambda t:blade(x*side,lerp(a,b,t),.17),w,c,mat,33,facets=6)
        # Recessed bamboo leaves grow from alternating nodes along the fuller.
        for j in range(7):
            y=-211+j*84+17*(side>0)
            scale=1-.114*j
            def leaf(t):
                x=side*(.19+.45*wave(.66*t))
                return blade(x,y+68*t,.54)
            if s.lod<2:
                s.horn([(*leaf(t),r*scale,scale*.66) for t,r in [(0,.17),(.29,2.75),(.57,3.63),(.79,2.21),(1,.04)]],
                       lambda u,v:dye(MOSS,PALE,wave(v)),BRASS,9,14)
            cord(s,lambda t:leaf(t)+Z*.48,.35*scale,PALE,n=9)
            s.horn([(*blade(side*a,y+dy,.54),r) for a,dy,r in [(.21,1,.71),(.39,-2,.68),(.54,-12,.06)]],
                   GOLD,BRASS,6,7)
    cord(s,lambda t:blade(0,lerp(-262,505,t),.26),.99,0x88ffe0,GLOW,n=39)
    # A raised chape and folded leaf at the ricasso.
    for side in SIDES:
        for j in range(3):
            pts=[(*blade(x*side,y+6*j,h),w*(1-.21*j)) for x,y,h,w in
                [(.12,-274,5,2.2),(.49,-252,4,3.17),(.61,-233,3,1.65),(.29,-216,2,1.18),(.066,-168,1,.04)]]
            s.horn(pts,PALE if j==1 else GOLD,BRASS,8,18)
    s.oval((0,-253,11),(14,36,6),OXIDE,BRASS,21,17)
    s.oval((0,-251,15),(11,30,6),0x14746f,JADE,19,16)
    # Mirror the blade faces about the transverse plane.
    a,b=start
    s.transform(start,lambda x,y,z:(z,y,-x))
    s.reflect(start)
    s.transform(start,lambda x,y,z:(-z,y,x))
    # The grip is wrapped in crossed silk rope, held by bamboo-node ferrules.
    s.horn([(0,-462,0,15),(0,-432,0,12),(0,-365,0,13),(0,-291,0,15)],DEEP,HIDE,24,38)
    def grip(a,y,r):return xyz(r*cos(a),y,r*sin(a))
    for j in range(3):
        for side in SIDES:
            cord(s,lambda t:grip(j*tau/3+side*tau*3.88*t,-441+141*t,13.31+sin(7*t+1.7)),
                 1.17 if j==0 else 1.74,GOLD if j==0 else 0x428587,BRASS if j==0 else HAIR,n=77,facets=6)
    for j,y in enumerate([-450,-437,-419,-391,-355,-328,-310,-301]):
        w=1.24 if j in [2,3,4,5] else 2.41
        for off in SIDES:
            cord(s,lambda t:grip(t*tau,y+w*.8*off,15.43+w*.16),w*.78,GOLD if off>0 else OXIDE,n=21,loop=True)
    # Layered wings mounted around the guard, with hollow gold tendrils.
    for side in SIDES:
        def p(x,y,z):return xyz(side*x,y,z)
        for j in range(3):
            points=[(12,-293,22),(42,-282,16.77),(68,-259,12.11),(97,-252,8.12),(129,-250,4.3),(156,-225,.043)]
            def loc(v):
                x,y,r=bez(points,v)
                return p(x*(1-.112*j),y-19*j+13*j*wave(v*.75),0),r*(1-j*.12)
            pts=[(*loc(t)[0],loc(t)[1],loc(t)[1]*.76) for t in (0,.19,.4,.62,.83,1)]
            s.horn(pts,lambda u,v:dye(PINE,MOSS,.33+.52*wave(v)),JADE,15,37,Y,.026)
            for axis in [Y,Z,-Y,-Z]:
                def line(t):
                    q,r=loc(t)
                    return q+axis*r*(.79 if abs(axis.z)>.5 else .96)
                s.horn([(*line(t),w) for t,w in [(0,2.34),(.25,2.36),(.71,1.44),(.887,1.),(1,.12)]],
                       GOLD if axis!=Z else PALE,BRASS,7,22)
        for face in SIDES:
            def pt(x,y,z):return p(x,y,z*face)
            for x,y in [(53,-263),(97,-253)]:
                scroll=[(-31,-6,7,.76),(-21,6,14,1.67),(-3,14,14,1.97),(10,5,12,1.66),
                        (6,-3,12,1.53),(-4,-.3,13,1.28),(1,4,14,.11)]
                s.horn([(*pt(x+dx,y+dy,z),w) for dx,dy,z,w in scroll],PALE,BRASS,7,25)
    s.oval((0,-286,0),(46,28,23),OXIDE,BRASS)
    for side in SIDES:
        inro(s,xyz(0,-280,21*side),1.34,X,Y,Z*side,False)
        s.oval((0,-280,34*side),(6.8,8.5,4.91),AQUA,GLOW,14,11)
    # Carved lotus with a pierced milky jade centre on the end of the pommel.
    s.oval((0,-446,0),(23,15,23),PINE,JADE,32,14)
    inro(s,xyz(0,-456,0),1.08,X,Z,-Y,False)
    for j in range(9):
        a=tau*j/9
        pts=[(*grip(a+da,y,r),w,w*.46) for da,y,r,w in
             [(0,-423,13,.02),(.04,-437,19,4.61),(.14,-449,23,5.31),(.25,-462,20,.27)]]
        s.horn(pts,GOLD,BRASS,10,13,xyz(-sin(a),0,cos(a)))
    s.oval((0,-468,0),(6.2,5.68,6.2),EMERALD,GLOW)
