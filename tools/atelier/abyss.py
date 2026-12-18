"""Abyss monarch. Batoid silhouette with lacquer scutes and bioluminescent canals."""
from sculpt import *
ink=0x120e22
black=0x251930
red=0xab232e
copper=0xc34f24
fire=0xff8127
mid=0x672140
gold=0xf7b651
cream=0xffe7b0
aqua=0x5ffff3

def burn(a,b,c):
    return lambda u,v:dye(dye(a,b,smooth(0,.76,v)),c,smooth(.64,1,v))
def plate(u,v):
    k=abs(u-.5)*2
    return dye(dye(black,red,.17+.76*bell(2*k)),gold,max(smooth(.89,1,k),smooth(.86,1,v)))
def body(s):
    def hide(u,v):
        d=cos(tau*u)
        c=dye(ink,mid,smooth(-.93,.92,d))
        return dye(c,copper,.52*smooth(.83,1,v)+.12*bell(d*4))
    s.loft([(-5.88,.025,0,.04,.04),(-4.24,.54,.12,.52,.36),(-2,1.89,.19,1.12,.83),
        (-.5,2.21,.24,1.28,1.09),(.74,1.99,.19,1.17,1.02),(1.32,1.83,.24,.95,.83),
        (1.96,1.59,.38,.61,.41),(2.42,1.13,.41,.45,.29),(2.61,.15,.41,.09,.09)],hide,SCALES,86,77)
    # Gaping throat, fluted upper lip and hooked teeth, facing +Z.
    s.oval((0,-.18,1.74),(1.59,.82,.47),0x240c21,HIDE,48,22)
    s.oval((0,-.14,1.961),(1.38,.627,.35),0x100918,HIDE,48,19)
    for i in range(-12,13):
        x=i/12;v=abs(x)
        y=.245-.253*v**2;z=2.57-.53*v**2
        length=.145+.133*(i%2)+.431*bell((v-.59)/.095)
        s.horn([(1.37*x,y+.19,z-.16,.092),(1.37*x,y,z,.081),
          (1.33*x,y-length*.56,z+.05,.052),(1.27*x,y-length,z-.094,.002)],burn(copper,cream,0xfffbed),IVORY,9,12)
    for side in SIDES:
        s.horn([(0,.47,2.49,.26),(.84*side,.36,2.36,.234),(1.47*side,.065,2.02,.246),(1.87*side,.02,1.25,.14)],
               burn(copper,red,ink),PLATE,14)
        s.wire([(0,.236,2.548),(.77*side,.18,2.421),(1.41*side,-.146,2.12),(1.87*side,-.15,1.25)],.041,gold)
        # Three hooded eyes below overlapping supraorbital armour.
        for i in range(3):
            x,y,z=1.26+.26*i,.654-.052*i,2.12-.38*i
            r=.264-.061*i
            s.oval((x*side,y,z),(r*1.61,r*1.14,r),ink,PLATE)
            s.oval(((x+.1)*side,y,z+.124),(r*1.26,r*.388,r*.88),aqua,GLOW,24,12,(xyz(.87*side,.49,0),xyz(-.49,.87*side,0),Z))
            s.oval(((x+.183)*side,y,z+.319-i*.04),(.047,.109-.023*i,.056),black,GLAZE)
            s.leaf([((x-.46)*side,y-.035,z+.238,.032),(x*side,y+.259,z+.117,.33),
                   ((x+.67)*side,y+.423,z-.364,.243),((x+1.08)*side,y+.49,z-1.22,.003)],plate,PLATE,guide=(.3*side,1,0),keel=.12)
        for i in range(5):
            j=i/4
            s.leaf([((1.35-.22*j)*side,.66,1.3-1.75*j,.121),((2.24-.33*j)*side,.38,.55-1.84*j,.513),
               ((3.62-.42*j)*side,.18-.54*j,-.42-2.25*j,.009)],plate,PLATE,guide=Z,keel=.19)
        # Lobes at the corners of the mouth.
        s.horn([(1.43*side,-.01,1.19,.51,.36),(2.04*side,-.31,1.98,.291,.29),
                (2.32*side,-.48,2.82,.21,.236),(2.06*side,-.225,3.26,.11,.162),
                (1.76*side,.19,3.52,.002,.003)],burn(ink,copper,cream),IVORY,20,34,flute=.082)
        for i in range(7):
            j=i/6
            s.leaf([(.27*side,1.29-.34*j,1.57-j*4.36,.01),
                    ((.78+.43*sin(pi*j))*side,1.33-.48*j,1.08-j*4.36,.51),
                    ((1.62-.58*j)*side,1.38-.59*j,.23-j*4.47,.01)],plate,PLATE,guide=Z)
    for i in range(11):
        j=i/10;z=2.52-6.49*j;y=1.42-.67*j**3-.83*exp(-j*14)
        s.leaf([(0,y-.29,z,.08),(0,y+.17,z-.38,.73-.38*j),(0,y+.24,z-.84,.61-.35*j),
                (0,y+.18,z-1.28,.01)],plate,PLATE,keel=.26)
        if i>1:
            s.horn([(0,y+.06,z,.18),(0,y+.42,z-.31,.101),(0,y+.41+sin(j*pi)*.91,z-1.02,.002)],burn(red,copper,cream),IVORY,9)
    for k in SIDES:
        s.leaf([(.012*k,.446,2.73,.016),(.55*k,.67,2.59,.317),(1.08*k,1.03,2.28,.35),
                (1.75*k,1.64,1.51,.003)],plate,PLATE,guide=Y,keel=.16)
        s.horn([(1.39*k,.28,2.09,.232),(1.39*k,-.18,2.29,.16),(1.21*k,-.632,2.61,.101),
                (.97*k,-1.02,2.57,.003)],burn(copper,cream,0xffffff),IVORY,16)
    s.oval((0,1.04,2.036),(.26,.21,.372),gold,BRASS)
    s.oval((0,1.15,2.108),(.172,.186,.32),aqua,GLOW)

def jaw(s):
    s.oval((0,-.19,.8),(1.58,.34,1.13),mid,SCALES,48,28)
    s.oval((0,.038,.81),(1.414,.152,.945),0x9a1841,HIDE)
    for side in SIDES:
        pts=[(side*1.54*sin(a),-.14,1.79-.97*(1-cos(a)),.157-.047*cos(a)) for a in [i*pi/16 for i in range(10)]]
        s.horn(pts,burn(gold,red,ink),PLATE,12,32)
        for i in range(11):
            a=.075+.123*i;x=side*1.48*sin(a);z=1.76-.83*(1-cos(a))
            s.horn([(x,-.18,z,.087),(x,.012,z+.031,.065),(x*.93,.16+.103*(i%2)+.53*bell((i-5)*.8),z-.05,.002)],burn(copper,cream,0xffffff),IVORY,8,9)

def wing(s):
    def pt(u,v):
        x=7.93*u
        z=1.59-3.21*u-2.44*u**3-(5.98*(1-u**1.52)+.35*sin(9*pi*u)**2*(1-u))*v
        y=.82*sin(2.24*pi*u)+1.81*u**4+.4*sin(pi*v)-.221*v+.103*cos(18*u*pi)*v
        return xyz(x,y,z)
    def vein(u,v):
        a=.4+.26*sin(18*pi*u+v*2.5)+.19*sin(42*u+13*v)
        return dye(dye(ink,red,a+.14*v),fire,max(.92*smooth(.86,1,v),smooth(.93,1,u)))
    s.patch(s.n(112),s.n(23),pt,vein,MEMBRANE)
    for j in range(3):
        s.horn([(*pt(i/17,j*.091),(.247-j*.055)*(1-i/18)) for i in range(18)],burn(black,copper,gold),PLATE,12,64)
    for i in range(9):
        u=(i+.41)/9
        s.horn([(*pt(u,v/9),.083*(1-v/10)) for v in range(10)],burn(black,red,gold),PLATE,8,20)
        s.leaf([(*pt(u,.0),.054),(*(pt(u,.27)+Y*.155),.53*(1-.39*u)),
                (*(pt(u,.56)+Y*.053),.34*(1-.31*u)),(*(pt(u,.89)+Y*.051),.004)],plate,PLATE,guide=X,keel=.12)
        for j in range(4):
            p=pt(u+.034,.61+j*.073)
            r=(.084-.012*j)*(1-.42*u)
            s.oval(p,(r,.054,r*1.34),aqua if j==0 else gold,GLOW,9,6)
    for i in range(14):
        u=(i+.43)/14
        p=pt(u,.81)
        s.leaf([(*p,.03),(*pt(u,.96),.3),(*(pt(u,1)+xyz(.32,.19,-1.13*(1-u)+.04)),.005)],plate,PLATE,guide=X)

def streamer(s):
    def blade(v):
        return xyz(sin(v*pi)*1.72,-.75*sin(v*tau),-9*v)
    s.horn([(*blade(i/18),.19*(1-i/19)+.019) for i in range(19)],burn(ink,red,gold),SCALES,12,65)
    for i in range(19):
        s.oval(blade(i/19),(.229-.009*i,)*3,fire if i%3 else aqua,GLOW,10,6)
    s.leaf([(*blade(.77),.02),(*blade(.95),.445),(-.85,.671,-10,.002)],plate,PLATE)

def assemble(f):
    for name,fn in [('body',body),('jaw',jaw),('wing',wing),('streamer',streamer)]:
        f.part(name,fn,.43,9)
    core=f.link('body')
    jawbone=f.link('jaw',core,(0,-.635,.72))
    f.motion(jawbone,0,.102)
    for k in SIDES:
        fin=f.link('wing',core,(1.031*k,.21,-.35),(k,1,1))
        f.motion(fin,2,.213*k,0,2)
        tail=f.link('streamer',core,(.54*k,.03,-3.58),(k,1,1))
        f.motion(tail,1,.219*k)
    f.save((0,0,-1.5),(9,6,21),14)
