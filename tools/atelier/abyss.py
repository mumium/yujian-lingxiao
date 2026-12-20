"""Red abyss sovereign. A crowned, pelagic serpent with folding gill sails."""
from sculpt import *

ink,blue,sea=0x101125,0x1c3046,0x277578
wine,ochre,ruby=0x471632,0xbe612d,0xd83229
bronze,gold,pearl=0x865133,0xe6ab54,0xffe7b4
lamp,coal=0xff7334,0x090716

def fade(a,b,c):
    return lambda u,v:dye(dye(a,b,smooth(0,.63,v)),c,smooth(.58,1,v))

def enamel(u,v):
    k=abs(2*u-1)
    return dye(dye(ink,sea,.23+.58*wave(v)),gold,max(.47*bell(k*10),smooth(.79,1,k),smooth(.85,1,v)))

def body(s):
    # Swept brow, long snout and a tapered, high-backed chest.
    rows=[(-4.52,.61,-.34,.67,.53),(-3,1.04,-.16,1.07,.94),(-1.5,1.41,.08,1.32,1.21),
      (-.31,1.49,.18,1.29,1.19),(.83,1.32,.23,1.04,.84),(1.49,1.04,.31,.66,.54),
      (2.32,.69,.26,.42,.323),(2.98,.62,.21,.36,.231),(3.37,.47,.18,.32,.21),(3.53,.02,.18,.023,.02)]
    def hide(u,v):
        h=cos(tau*u)
        return dye(dye(blue,sea,.57*bell((h-.29)/.47)),0xd7b076,smooth(-.43,-.98,h))
    def relief(p,a,v):
        p.y+=.13*bell(sin(a)/.19)*max(cos(a),0)*bell((p.z-1.4)/1.6)
        return p
    s.loft(rows,hide,SCALES,76,90,relief)
    s.oval((0,.014,2.37),(.636,.133,1.05),wine,HIDE)
    # Median crown and a glowing garnet in its brow.
    s.horn([(0,.85,1.27,.35),(0,1.39,.94,.31),(0,2.14,.18,.185),(0,2.71,-.83,.003)],
           fade(bronze,gold,pearl),BRASS,18,31,flute=.069)
    s.oval((0,1.01,1.61),(.189,.32,.181),bronze,BRASS)
    s.oval((0,1.01,1.704),(.119,.236,.139),lamp,GLOW)
    for i in range(8):
        z=1.42-i*.707
        w,y,h,d=sections(rows,z)
        s.leaf([(0,y+h-.12,z,.102),(0,y+h+.36,z-.26,.48),
            (0,y+h+.27,z-.87,.254),(0,y+h-.15,z-1.24,.005)],enamel,PLATE,keel=.25)
    for side in SIDES:
        def mirror(ps):return [(side*x,y,z,*w) for x,y,z,*w in ps]
        # Two long recurved, ridged ivory blades, with chased brass bases.
        crest=[(.68,.81,.38,.45),(.96,1.39,.29,.415),(1.49,1.91,-.32,.39),
          (2.21,2.37,-1.13,.284),(2.39,2.99,-1.96,.181),(2.09,3.84,-2.33,.004)]
        s.horn(mirror(crest),fade(blue,bronze,pearl),IVORY,22,49,flute=.112,twist=.92)
        for j in range(6):
            t=.164+.081*j
            knots=[]
            for du,scale in [(-.018,1),(-.009,1.15),(.008,1.16),(.018,1)]:
                a,b,c,r=bez(crest,t+du);knots.append((a,b,c,r*scale))
            s.horn(mirror(knots),gold if j%2 else bronze,BRASS,14,6,flute=.06)
        # Recessed eye, a narrow ember iris below the raised brow.
        axes=(xyz(.67*side,.28,-.687),xyz(-.16*side,.958,.2),xyz(.696*side,-.023,.718))
        for p,r,col,mat in [((.929,.59,1.555),(.599,.239,.211),coal,PLATE),
          ((.991,.58,1.675),(.403,.106,.115),lamp,GLOW),
          ((1.047,.58,1.746),(.109,.101,.056),pearl,GLOW),
          ((1.068,.58,1.771),(.032,.097,.035),coal,GLAZE)]:
            s.oval((side*p[0],*p[1:]),r,col,mat,28,13,axes)
        s.horn(mirror([(.29,.626,2.54,.074),(.701,.71,1.99,.136),(1.184,.868,1.54,.193),
                (1.61,1.08,.78,.127),(2.24,1.39,-.12,.006)]),fade(bronze,gold,pearl),BRASS,12,32,flute=.06)
        s.horn(mirror([(.32,.238,3.36,.106),(.586,.165,3.04,.126),(.699,.135,2.42,.097),
           (.93,.133,1.79,.106),(1.33,.318,1.02,.164),(1.74,.57,-.11,.01)]),fade(bronze,gold,blue),BRASS)
        s.oval((side*.336,.434,3.115),(.117,.075,.161),coal,HIDE)
        for i in range(10):
            k=i/9;z=3.17-1.61*k;x=.52+.324*k*k
            l=.118+.055*(i%2)+.57*bell((i-1)/.76)
            s.horn(mirror([(x,.16,z,.073),(x,.03,z,.071),(x-.022,-l*.52,z-.012,.039),
              (x-.038,-l,z-.136,.002)]),fade(bronze,pearl,0xfff6dc),IVORY,8,10)
        # Flattened cheek shields sweep back in a stepped rhythm.
        for i in range(7):
            v=i/6
            s.leaf(mirror([(1.01,.51-v*.73,1.38-i*.24,.05),(1.65,.38-v*.97,.41-i*.34,.47),
                   (2.28,.22-v*1.12,-.37-i*.41,.358),(2.59-v*.49,.68-1.91*v,-1.38-i*.39,.003)]),
                   enamel,PLATE,Y,12,23,.22)
        # Gilded lateral seams and overlapping rows of neck scales.
        for i in range(13):
            z=.61-i*.337
            for j in range(6):
                a=.47+.351*j
                def sc(d,r,w):
                    u=z-d;rw,y,h,b=sections(rows,u)
                    return (side*(rw+r)*sin(a),y+((h if a<pi/2 else b)+r)*cos(a),u,w)
                s.leaf([sc(0,-.046,.055),sc(.29,.052,.277),sc(.52,.14,.177),sc(.69,.144,.001)],
                       enamel,PLATE,guide=xyz(side*cos(a),-sin(a),0),n=6,m=7,keel=.089)
        # Paired ribbon-shaped chin barbels.
        s.horn(mirror([(.83,.013,1.95,.087),(1.56,-.42,1.89,.079),(2.31,-.86,1.34,.032),
                   (2.72,-.98,-.23,.046),(2.61,-1.37,-2.29,.007)]),fade(gold,ruby,gold),BRASS,10,42)

def jaw(s):
    s.loft([(-.69,.173,.08,.21,.31),(-.05,.872,.041,.24,.48),(.79,.72,.087,.142,.342),
            (1.86,.503,.065,.12,.223),(2.32,.336,.118,.096,.148),(2.37,.021,.143,.033,.051)],
            fade(blue,sea,bronze),SCALES,44,35)
    for side in SIDES:
        for i in range(9):
            x=side*(.443+.293*(i/9)**2);z=2.06-.181*i
            s.horn([(x,.108,z,.061),(x,.18,z,.054),(x*.94,.318+.04*(i%2),z-.098,.003)],pearl,IVORY,7,7)
        s.leaf([(side*.46,-.09,1.5,.106),(side*.84,-.32,.3,.29),(side*1.27,-.59,-1.24,.013)],enamel,PLATE,Y)

def sail(s):
    # Lobed radial fins with channels visible from either side.
    def ray(u,v):
        a=.73-1.31*u-.14*sin(u*pi)
        l=3.41+1.68*cos(u*3.49)+.29*cos(u*tau*7)
        return xyz(.13+v*l*cos(a)+.34*wave(v),.3-u*.58+v*l*sin(a)*.77+.33*wave(v),
          -.86*u-v*(5.13+1.36*u+1.15*cos(7*tau*u)*v)+.59*sin(3.56*v)+.096*cos(u*tau*14)*v)
    def pigment(u,v):
        rib=cos(u*tau*7)
        c=dye(ink,wine,smooth(.05,.51,v))
        c=dye(c,ruby,smooth(.27,.82,v)*(.81+.19*rib))
        return dye(c,gold,.52*bell((rib-1)/.125)+.46*smooth(.86,1,v))
    s.patch(s.n(112,56),s.n(31,11),ray,pigment,MEMBRANE)
    for i in range(8):
        u=i/7
        s.horn([(*ray(u,v),.023+.155*(1-v)) for v in [0,.22,.44,.72,.89,1]]+
               [(*(ray(u,1)+xyz(.19,.29-.59*u,-.51)),.003)],fade(blue,bronze,gold),PLATE,11,23,flute=.067)
        if i<7:
            for j in (1,2,3):
                x=u+j/28
                s.horn([(*ray(x,v),.013*wave(v)+.003) for v in [.21,.44,.67,.84,1]],ochre,BRASS,5,13)
    for i in range(3):
        a=[ray(j/112,.72+.055*i+.033*sin(j*pi/8)) for j in range(113)]
        s.wire(a,.019 if i else .038,gold if i!=1 else ruby,BRASS,6,134)
    for i in range(7):
        p=ray((i+.5)/7,.62)
        s.oval(p,(.072,.069,.067),lamp,GLOW,10,7)

def tail(s):
    def pt(t):return xyz(3.71*sin(t*5.8)*t,-2.71*sin(t*3.78),-10.53*t)
    s.horn([(*pt(i/22),.73*(1-i/24)**1.17+.048) for i in range(23)],fade(sea,blue,ink),SCALES,37,89)
    for i in range(17):
        v=i/19
        p=pt(v);r=.69*(1-v)
        s.leaf([(*(p+Y*r),.081),(*(p+Y*(r+.53)+Z*(-.36)),.249),
            (*(p+Y*(r+.61)+Z*(-1.18)),.014)],enamel,PLATE,guide=Z,n=7,m=10)
    for i in range(9):
        a=i*.37-1.48
        p=pt(.849)
        s.leaf([(*p,.068),(*(p+xyz(.45,1.3*sin(a),-1.2)),.45),
                (*(p+xyz(1,3.22*sin(a),-3.12+.54*cos(a*3))),.012)],fade(wine,ruby,gold),MEMBRANE,Y,keel=.096)

def assemble(f):
    for name,fn in [('body',body),('jaw',jaw),('sail',sail),('tail',tail)]:
        f.part(name,fn,.32,10)
    core=f.link('body')
    f.motion(f.link('jaw',core,(0,-.268,1.05)),0,.162)
    for k in SIDES:
        fin=f.link('sail',core,(1.04*k,.31,-.46),(k,1,1))
        f.motion(fin,1,.18*k,0,2)
    f.motion(f.link('tail',core,(0,-.34,-4.29)),1,.25)
    f.save((0,.12,-2),(11,5,23),16)
