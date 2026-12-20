"""The Four Guardians. Swept antlers, interlocking flank scales and an
articulated 26-unit spine. The axial knots map to the patrol collision chain."""
from sculpt import *
from drake import ridge, inlay, streak, crescent

night=0x111934
mist=0xbbeafb
snow=0xf5faff
lacquer=0x122c50
ocean=0x1a6595
tide=0x369bd2
azure=0x80e5ff
navy=0x253669
warm=0xa27142
gold=0xe6b86e
pale=0xffeaba
gum=0x5c2138
ink=0x100f1a
bone=0xeeddc1

def head(s):
    # Long sloping equine face, sharp canine stop and an overhanging jaw.
    prof=[(-1.77,.01,.08,.02,.01),(-1.366,.84,.1,.924,.904),(-.74,1.254,.084,1.242,1.096),
       (.18,1.362,.05,1.298,1.099),(.78,1.28,.07,1.094,.859),(1.28,1.043,.23,.963,.409),
       (1.83,.774,.262,.666,.25),(2.37,.576,.228,.5,.225),(2.978,.624,.182,.524,.274),
       (3.28,.697,.204,.553,.261),(3.51,.569,.222,.456,.241),(3.608,.195,.21,.258,.15),
       (3.644,.01,.212,.01,.01)]
    def shape(p,a,v):
        y=cos(a)
        p.x*=1-.18*bell((p.z-1.16)/.49)*bell((y-.33)/.294)+.15*bell((p.z-.72)/.44)*bell((y+.193)/.23)
        p.y+=max(0,y)**13*(.135+.027*sin(p.z*16))-.27*max(0,y)**8*bell((p.z-3.273)/.54)
        return p
    def pigment(u,v):
        a=tau*u
        base=dye(lacquer,tide,smooth(-.61,.883,cos(a)))
        return dye(base,mist,smooth(.32,-.414,cos(a))*.72+.066*sin(18*a+v*24))
    s.loft(prof,pigment,SCALES,98,96,shape,lambda u,v:(u*3.74,v*2.371))
    s.loft([(.2,.07,-.272,.03,.14),(.76,1.06,-.26,.26,.46),(1.372,.892,-.141,.25,.146),
            (2.11,.624,-.068,.181,.084),(3.027,.604,-.082,.112,.059),(3.414,.091,-.068,.024,.038)],
           0x421833,HIDE,30,29)
    # Broad textured muzzle cap and the tapering nasal ridge.
    def front(u,v):
        x=sin(tau*u)*v;y=cos(tau*u)*v
        return (.661*x,.244+.351*y+.057*abs(x),3.291+.392*sqrt(max(0,1-v**3))+.051*abs(x))
    s.patch(s.n(68,19),s.n(20,8),front,lambda u,v:dye(0x152138,lacquer,.75*v+.131*cos(u*tau*4)),HIDE,
            uv=lambda u,v:(.5+.49*sin(tau*u)*v,.5+.48*cos(tau*u)*v))
    mark=s.bookmark()
    for j in range(9):
        z=3.112-.336*j
        w,y,h,_=sections(prof,z)
        top=y+h
        ridge(s,[(0,top-.023,z+.138,.01),(.157,top+.088,z-.035,.135),(.296,top+.069,z-.361,.124),
                 (.343,top+.149,z-.468,.003)],lacquer,tide,gold,(1,-.46,.34),n=9,m=9)
    na=xyz(.481,.721,.633).normalized();ax=Y.cross(na).normalized();ay=na.cross(ax)
    nose=xyz(.434,.539,3.338)
    s.oval(nose,(.333,.237,.206),ocean,HIDE,32,17,(ax,ay,na))
    s.oval(nose+na*.129,(.213,.117,.121),ink,HIDE,30,18,(ax,ay,na))
    crescent(s,nose+na*.191,(.193,.12),(ax,ay),.031,night,HIDE,22)
    crescent(s,nose+na*.204,(.215,.158),(ax,ay),.034,gold,BRASS,22,8,.113,2.938)
    s.horn([(.209,.672,3.21,.031),(.451,.806,3.09,.108),(.63,.632,2.836,.104),
            (.604,.537,2.544,.031),(.613,.612,2.346,.002)],streak(lacquer,mist,pale),PLATE,15,21)
    # Each eye is a tilted socket with a light-catching iris and narrow pupil.
    d=xyz(.711,.127,.68).normalized();x=(Y.cross(d)+Y*.248).normalized();y=d.cross(x).normalized()
    p=xyz(.978,.469,1.395);axes=(x,y,d)
    def at(a,b,c):return p+x*a+y*b+d*c
    s.oval(p,(.514,.361,.302),night,GLAZE,32,19,axes)
    s.oval(at(0,0,.028),(.446,.299,.298),0x122037,GLAZE,30,20,axes)
    def iris(u,v):
        x=.266*cos(tau*u)*v;y=.187*sin(tau*u)*v
        return at(x-.062,y,.365-.052*v**2)
    s.patch(s.n(58,19),s.n(11,6),iris,
           lambda u,v:dye(0xfdffff,0x42d6fc,smooth(.27,.97,v)+.161*sin(tau*u*19)),GLOW,True)
    s.oval(at(-.087,.001,.363),(.058,.181,.027),ink,GLAZE,18,16,axes)
    s.oval(at(-.116,.069,.392),(.026,.026,.014),snow,GLOW,14,9,axes)
    for k in SIDES:
        line=[]
        for j in range(9):
            t=j/8;f=wave(t)**.87
            line.append((*at((t-.5)*.93,k*(.024+f*(.153 if k>0 else .198)),.123+.162*f),.055+.055*f,.051+.047*f))
        s.horn(line,streak(lacquer,ocean,warm),PLATE,12,28,guide=y)
        s.wire([at((j/8-.5)*.866,k*(.03+wave(j/8)**.87*(.147 if k>0 else .197)),.219+.155*wave(j/8)) for j in range(9)],
               .014,gold if k==1 else warm,BRASS,7,21)
    # Scalloped zygomatic armour. Handed guide vectors keep ridges outside.
    for j in range(7):
        z=1.405-j*.141
        y=.239-.136*j
        x=1.048+.096*sin(.4*j)
        end=xyz(1.955+.257*sin(j*.81),.957-.374*j,-.917-.96*sin(.42*j))
        p=xyz(x+.253,y+.056,z-.453)
        q=p.lerp(end,.41)+X*.151
        ridge(s,[(x-.195,y+.02,z+.097,.043),(*p,.225),(*q,.257),(*end,.003)],
                night,tide if j%2 else ocean,mist,(0,-1,.07),k=.36,n=12,m=17)
        if s.lod==0:
            s.horn([(*(p+X*.085),.015),(*(q+X*.12),.036),(*(q.lerp(end,.86)),.002)],gold,BRASS,7,11)
    # Lift the brows into smoky, calligraphic crests.
    for j in range(6):
        p=xyz(.492+.109*j,.703+.01*j,1.956-.153*j)
        q=xyz(.893+.131*j,1.037+.071*j,1.396-.207*j)
        r=xyz(1.451+.076*j,1.314+.096*j,.631-.171*j)
        tip=xyz(1.713+.116*j,1.718+.17*sin(j*2),.489-.341*j)
        s.horn([(*p,.028),(*q,.17,.129),(*r,.128,.099),(*tip,.002,.002)],
               streak(navy,gold if not j else mist,snow),HAIR,12,25,guide=(1,-.56,0),flute=.092)
        if s.lod<2:
            s.horn([(*(p+Z*.044),.012),(*(q+Z*.107),.026),(*(r+Z*.116),.015),(*tip,.001)],pale if j%2 else gold,BRASS,7,21)
    # Teeth lie in the gum line, rear teeth lean further inward.
    lip=[(.009,.04,3.493,.129),(.414,.043,3.436,.114),(.622,.016,3.096,.133),
         (.562,.026,2.64,.12),(.612,.07,2.124,.115),(.846,.082,1.686,.13),(1.031,-.016,1.306,.15),(1.22,-.235,.787,.18)]
    s.horn(lip,streak(0xb8d8e1,ocean,navy),HIDE,16,37,guide=Y)
    s.horn([(x*.953,y-.074,z,.09) for x,y,z,r in lip],gum,HIDE,11,29)
    for i in range(17):
        x,y,z,r=bez(lip,(i+.51)/18)
        length=.649 if i==4 else .468 if i in (1,11) else .206+.12*rnd(i)
        w=.126 if i==4 else .094 if length>.432 else .065
        s.horn([(x*.964,y+.022,z,w),(x*.981,y-.108,z+.033,w*.941),
                (x*.964,y-length*.69,z+.014,w*.515),(x*.848,y-length,z-.143,.002)],
                streak(0x8b5f42,bone,snow,.42),IVORY,11,12,flute=.038)
    for i in range(7):
        t=i/7
        s.horn([(.45+.167*t,.176,3.47-.62*t,.033),(.662+.146*t,.311,3.264-.719*t,.089),
                (.8+.29*t,.372,3-.764*t,.046),(.827+.374*t,.481,2.771-.76*t,.001)],
                streak(navy,mist,snow),HAIR,11,16)
    s.reflect(mark)
    ridge(s,[(0,1.016,1.915,.042),(0,1.351,1.216,.315),(0,1.439,.407,.329),
         (0,1.781,-.336,.011)],night,tide,gold,(1,0,0),n=16,m=21,k=.29)
    for r,h,c,k in [(.245,1.362,gold,BRASS),(.198,1.416,night,GLAZE),(.14,1.498,azure,GLOW)]:
        s.oval((0,h,1.064),(r,.145,r*1.573),c,k,23,16,(X,xyz(0,.916,.4),xyz(0,-.4,.916)))

def jaw(s):
    # Mandible in local space. Hinge at (0,-.272,.78).
    s.loft([(-.778,.052,-.273,.024,.022),(-.28,.953,-.093,.409,.625),(.298,1.073,-.143,.187,.49),
            (1.213,.683,-.162,.096,.31),(1.944,.538,-.205,.101,.245),(2.39,.557,-.175,.161,.286),
            (2.641,.432,-.111,.148,.275),(2.724,.012,-.087,.043,.054)],
            lambda u,v:dye(mist,ocean,smooth(-.61,.83,cos(tau*u))),SCALES,54,39,uv=lambda u,v:(u*2.3,v*1.57))
    s.loft([(-.28,.017,.04,.051,.082),(.4,.476,.071,.184,.134),
        (1.381,.41,-.046,.085,.16),(2.263,.26,-.031,.136,.134),(2.428,.008,-.083,.011,.04)],0x913440,HIDE,36,24)
    m=s.bookmark()
    lips=[(.019,-.074,2.667,.095),(.446,-.045,2.563,.12),(.506,-.084,2.16,.098),
          (.524,-.09,1.693,.117),(.719,-.092,1.103,.092),(.947,-.105,.574,.124),(1.019,-.108,.096,.13)]
    s.horn(lips,streak(mist,tide,lacquer),HIDE,12,30,guide=Y)
    for j in range(13):
        x,y,z,w=bez(lips,(j+.56)/14)
        l=.301 if j in (1,5) else .131+.091*rnd(j)
        s.horn([(x,y-.018,z,.071),(x*.98,y+.062,z,.064),(x*.966,y+.69*l,z-.033,.041),(x*.913,y+l,z-.108,.002)],
               streak(warm,snow),IVORY,9,12)
    for j in range(8):
        k=j/7;x,y,z,w=bez(lips,.075+.81*k)
        ridge(s,[(x*.768,y-.163,z,.046),(x+.138,y-.386,z-.203,.221),(x+.206,y-.513,z-.755,.244),
            (x+.562,y-.762,z-1.58,.001)],night,tide,mist,(.13,.84,-.55),n=9,m=12)
    # Curved chin scales mask the UV pole of the lower lip.
    for j in range(6):
        d=j*.073
        ridge(s,[(d,-.095,2.739-j*.017,.043),(d+.061,-.25,2.654-j*.021,.109),
                 (d+.108,-.403,2.331-j*.014,.098),(d+.135,-.516,2.04-j*.023,.005)],
              lacquer,mist,pale,(1,.44,0),n=8,m=11)
    # Flowing beard, separate taper and wave for each lock.
    for j in range(14):
        k=j/13;x=.021+.472*k;l=1.14+1.23*rnd(j+1)
        y=-.174-.088*sin(j)
        pts=[(x,y,2.61-.198*k,.076,.076),(x*1.33,y-.489,2.225,.194,.127),
            (x*1.912,y-.874,1.781-.56*k,.149,.117),(x*2.23,y-.818-l*.211,1.586-l*.781,.104,.072),
            (x*2.187+.151*sin(j),y-.682-l*.309+.166*cos(j),1.239-l,.002,.002)]
        s.horn(pts,streak(navy,mist,snow,.51),HAIR,10,22,flute=.104,twist=.61)
    s.reflect(m)


def whisker(s):
    path=[(0,0,0,.123),(.461,-.068,.383,.081),(1.483,-.584,.217,.052),
       (2.496,-.996,-1.23,.047),(3.312,-.76,-3.577,.037),(4.178,.008,-5.44,.026),
       (4.3,.043,-7.114,.018),(3.778,-.25,-8.106,.004)]
    s.horn(path,streak(warm,pale,snow,.416),IVORY,12,73)
    for i in range(4):
        t=.118+.022*i
        x,y,z,r=bez(path,t)
        s.oval((x,y,z),(r*1.28,)*3,gold if i%2 else ocean,BRASS if i%2 else JADE,15,9)
    for j in range(6):
        k=j/5
        s.horn([(4.127,-.021,-5.337,.018),(4.22+.117*k,.32*k,-6.507,.083,.04),
           (4.12+.27*k,.281*k,-7.651,.059,.028),(3.46+.68*k,-.616+.87*k,-8.853-.449*k,.001,.001)],
           streak(navy,azure,snow),HAIR,8,19)
    if not s.lod:
        for i in range(2):
            knots=[bez(path,.021+j*.076) for j in range(13)]
            s.horn([(x*(1+i*.096),y+.17*sin(j*.92+i)*j/11,z,.021*(1-j/13)) for j,(x,y,z,r) in enumerate(knots)],gold,BRASS,7,41)

def mane(s):
    mark=s.bookmark()
    for row in range(2):
        count=[24,17,11][s.lod]
        for j in range(count):
            a=(j+.38*row)/count*pi
            w=.172+.081*rnd(j)
            def pt(d,z,b=0):return sin(a+b)*d,cos(a+b)*d,z
            u=rnd(j+31*row);b=.113*sin(j*1.573)
            guide=xyz(cos(a),-sin(a),0)
            k=1.132+.78*u+.83*row
            z=.201-row*.681
            P=[(*pt(1.03,z+.442),.081,.102),(*pt(1.433,z-.081,b),w,.181),
               (*pt(1.852+.375*u,z-.478*k,b-.079),.31,.186),(*pt(2.14+u*.32,z-1.103*k,b-.193),.219,.149),
               (*pt(2.086+.506*u,z-1.726*k,b-.086),.139,.084),(*pt(2.426+.82*u,z-2.311*k,b+.063),.002,.003)]
            base=dye(night,ocean,.19+.43*u)
            c=streak(base,mist if j%3==2 else tide,snow if j%3 else gold,.62)
            s.horn(P,c,HAIR,12,28,guide=guide,twist=.71,flute=.164)
            if not s.lod and not j%2:
                for k in SIDES:
                    flyaway=[(*(Vector(p[:3])+guide*(sin(i*.86+j)*.163*k)+xyz(sin(a),cos(a),0)*p[4]*1.128),
                              p[3]*.077) for i,p in enumerate(P)]
                    s.horn(flyaway,streak(ocean,mist,snow),HAIR,5,23)
            if s.lod<2 and (j%2 or not s.lod):
                # The narrow gilded streak is its own tapered fibre.
                locks=[(*(Vector(p[:3])+xyz(sin(a),cos(a),0)*p[4]*1.09),p[3]*.107) for p in P]
                s.horn(locks,streak(ocean,gold if not j%4 else azure,snow),BRASS if j%4 else GLOW,6,17)
    s.reflect(mark)

def crown(s,style):
    # Ice sprouts high crystal branches, fire curls back in a ram spiral.
    # The thunder crown is split and swept. Earth bears flattened jade palms.
    ice,fire,storm,earth=[style==j for j in range(4)]
    m=s.bookmark()
    paths=[
     [(.586,.787,-.248,.39),(.783,1.606,-.728,.312),(1.176,2.23,-1.591,.221),
      (1.233,2.966,-2.051,.139),(1.093,3.612,-3.022,.004)],
     [(.586,.784,-.249,.431),(1.144,1.653,-.473,.389),(1.869,1.924,-1.378,.332),
      (2.512,1.921,-1.969,.237),(2.796,1.449,-2.294,.167),(2.943,1.18,-1.673,.138),(3.198,1.802,-1.221,.003)],
     [(.604,.777,-.41,.408),(.844,1.441,-.474,.319),(1.62,1.979,-1.124,.234),
      (1.383,2.371,-1.443,.196),(2.076,2.678,-2.213,.101),(2.197,3.586,-2.791,.004)],
     [(.638,.888,-.513,.47),(.996,1.54,-.619,.437),(1.971,1.906,-1.389,.334),
      (2.574,2.188,-1.678,.282),(3.266,2.511,-1.669,.157),(3.747,2.928,-1.949,.006)]]
    P=paths[style]
    material=JADE if ice else IVORY if not fire else PLATE
    pigment=[streak(ocean,azure,snow,.49),streak(0x281727,0x523440,0xff9a34),streak(night,gold,snow),streak(0x453c24,0xbd883e,pale)][style]
    s.horn(P,pigment,material,18 if ice else 26,len(P)*9,flute=.116,twist=.853)
    for i in range([5,3,4,6][style]):
        t=.229+.093*i
        x,y,z,r=bez(P,t);k=1 if i%2 else -1
        l=.686+.39*rnd(i)+.34*ice
        if earth:
            antler=[(x,y,z,r*.673),(x+.076,y+.364,z+.301*k,r*.539),(x-.203,y+l*.79,z+.558*k,r*.422),(x-.046,y+l,z+.733*k,.004)]
        elif fire:
            antler=[(x,y,z,r*.657),(x+.199,y+.477,z-.108,r*.473),(x+.348,y+l,z-.489,r*.36),(x+.611,y+l*1.15,z-1.13,.004)]
        else:
            antler=[(x,y,z,r*.726),(x+.38*k,y+.39,z-.238,r*.53),(x+.546*k,y+l*.68,z-.434,r*.457),(x+.64*k,y+l*1.24,z-.713,.004)]
        s.horn(antler,pigment,material,13,21,flute=.12,twist=.431)
        if not earth:
            s.horn([(x+r*.7,y,z+.22*r,r*.24) for x,y,z,r in antler],azure if ice or storm else 0xff8724,GLOW,8,17)
    for i,t in enumerate((.079,.127,.178,.25,.66,.699)):
        x,y,z,r=bez(P,t);A,B=frame((Vector(bez(P,t+.021)[:3])-Vector(bez(P,t-.021)[:3])).normalized(),X)
        crescent(s,(x,y,z),(r*1.049,r*1.048),(A,B),r*(.171 if i==1 else .094),gold if i!=2 else warm,BRASS,32,10)
    for j in range(4):
        v=j/3
        s.horn([(.042,.844,1.69-.29*j,.023),(.236+.149*v,1.314,1.117-.22*j,.141),
                (.347+.141*v,1.774,.178-.133*j,.13),(.516+.247*v,2.083+.311*v,-.591-j*.39,.001)],
               streak(night,azure if j%2 else gold,snow),PLATE,11,18)
    s.reflect(m)

def axis(t):
    return max(.05,1-.84*max(0,t)**2.3)
def spine(s):
    def shape(u,t):
        a=tau*u
        r=axis(t)*(1+.026*sin(49*tau*t+.9*cos(a))+.02*cos(12*a))
        return r*sin(a),r*cos(a),-26*t
    def shade(u,v):
        c=cos(tau*u)
        pigment=dye(lacquer,tide,.6*max(0,c)+.17*cos(36*v+8*c))
        return dye(pigment,snow,smooth(-.36,-.84,c))
    s.patch(s.n(54,20),s.n(206,60),shape,shade,SCALES,uv=lambda u,v:(u*3.5,v*12))
    if s.lod<2:
        for i in range(53):
            t=i/53
            def plate(u,v):
                a=(u-.5)*1.971
                q=t+(.1+.211*abs(sin(a))+1.174*v)/53.
                r=axis(q)*(.985+.094*wave(v)**.56)
                # Recess each ventral scute behind its bevelled trailing lip.
                r+=axis(q)*(.028*bell((v-.82)*11)-.016*bell((v-.62)*11))*wave(u)
                return sin(a)*r,-cos(a)*r,-26*q
            s.patch(s.n(14),s.n(5),plate,streak(0x537798,0xe1ecdc,0xab8251,.674),PLATE,True)
    # Scale rows follow the offset between neighbouring plates and taper
    # with the spine. Side seams have raised metal sutures.
    m=s.bookmark()
    for i in range(38):
        for j in range([5,3,1][s.lod]):
            t=(i+.54*(j%2))/38
            a=(j+.44)*[.42,.623,.43][s.lod]
            R=axis(t)
            guide=xyz(cos(a),-sin(a),0)
            out=xyz(sin(a),cos(a),0)
            def pos(l,h):return out*(h*axis(t+l/26))-Z*(t*26+l)
            w=R*[.271,.386,.431][s.lod];met=gold if j==0 or i%5==3 and j==2 else azure
            ridge(s,[(*pos(-.331,.922),.125*R),(*pos(-.04,1.031),w),(*pos(.266,1.056),w*.84),(*pos(.742,1.099),.001)],
                  lacquer,ocean if j%2 else tide,met,guide,n=6,m=7,k=.224)
            if j==0 and i%2==0:
                s.horn([(*pos(-.06,1.038),.07*R),(*pos(.29,1.382),.058*R),(*pos(.983,1.537),.002)],
                       streak(ocean,gold,snow),IVORY,7,9)
    s.reflect(m)
    # Seal the last ring under the tail brush.
    s.oval((0,0,-25.982),(.173,.178,.16),navy,SCALES,16,12)
def sail(s,style):
    # One spine-length mesh per element, skinned to the same 33 transforms.
    for j in range(31):
        t=j/32;z=-t*26;w=axis(t)
        h=(.714+.64*rnd(j+.16))*w*(1.378 if style==0 else 1)
        if style in [0,3]:
            for i in [0,-1,1] if s.lod<2 else [0]:
                a=.417*i
                def pos(y,d,r):return (sin(a)*y,cos(a)*y,z-d,r,r*1.36)
                s.horn([pos(w*.767,.19,.218*w),pos(w+.336*h,.42,.284*w),
                       pos(w+.68*h,.647,.116*w),pos(w+h,.971,.001)],
                       streak(night,azure if not style else warm,snow if not style else pale),
                       JADE if not style else ROCK,7,8,flute=.137)
                if not s.lod:
                    s.horn([pos(w,.29,.064*w),pos(w+.42*h,.146,.041*w),pos(w+h,.971,.003)],
                           azure if not style else gold,GLOW,5,6)
        else:
            for i in ([-1,0,1] if s.lod<2 else [0]):
                phase=.17*i*w
                pts=[(phase,.76*w,z,.169*w,.217*w),(phase*1.37,w+.513*h,z-.441,.158*w,.233*w),
                     (phase*2+.192,w+h,z-.972,.144*w,.163*w),(phase*2.64-.102,w+h*.881,z-1.651,.074*w,.121*w),
                     (phase*3.81,w+h*1.251,z-2.137,.001,.001)]
                s.horn(pts,streak(night,tide,azure),HAIR,9,17)
                if not i:s.horn([(x,y+w*.136,z,r*.272) for x,y,z,r,d in pts],azure,GLOW,6,9)
def leg(s):
    s.horn([(.53,.053,.14,.69),(.991,-.271,-.161,.604),(1.43,-.618,-.731,.511),
            (1.646,-1.132,-1.137,.381),(1.89,-1.58,-.717,.332),(2.172,-2.257,.153,.279)],
            streak(lacquer,tide,navy),SCALES,26,38,repeat=2)
    for j in range(6):
        p=xyz(1.456+.14*j,-.88-.208*j,-.918+.157*j)
        ridge(s,[(*p,.172),(*(p+xyz(.332,.116,-.09)),.302),(*(p+xyz(.678,.193,-.761)),.196),
                 (*(p+xyz(.832,.662,-1.621+.123*j)),.003)],night,tide,gold,(0,-1,.322),k=.38)
    ang=xyz(.32,-.587,.729).normalized()
    for i in range(4):
        crescent(s,xyz(1.997,-1.861,-.338)+ang*(i*.087),(.346,.346),frame(ang,X),
                 .059 if i!=2 else .082,gold if i!=2 else lacquer,BRASS if i!=2 else JADE,21)
    s.oval((2.239,-2.257,.328),(.553,.359,.556),ocean,SCALES,22,12)
    for j in range(5):
        i=j-2
        x=2.17+.206*i;xx=2.197+.446*i;y=-2.336+.051*abs(i);z=1.212-.132*i*i
        if j==0:xx-=.092;z-=.61
        s.horn([(x,-2.184,.41,.212),((x+xx)*.5,y+.021,z-.175,.177),(xx,y,z,.137),
                (xx+.046*i,y-.292,z+.216,.101)],streak(navy,tide,pale),SCALES,12,16)
        s.horn([(xx,y-.16,z+.131,.138),(xx+.076*i,y-.397,z+.281,.101),
                (xx+.041*i,y-.771,z+.164,.061),(xx-.073*i,y-.923,z-.132,.002)],
               streak(warm,bone,snow),IVORY,11,17)
def tail(s):
    for j in range([26,16,10][s.lod]):
        a=j*tau/[26,16,10][s.lod];b=.32*cos(a*3)
        def p(t,r,d,w):return sin(t)*r,cos(t)*r,-d,w,w*.49
        pts=[p(a,.12,-.433,.128),p(a+b,.72,.51,.312),p(a+b*.71,1.11,1.71,.274),
             p(a-.226,.822,2.91+.51*sin(j),.246),p(a,1.393,4.226+1.477*abs(cos(a)),.001)]
        s.horn(pts,streak(lacquer,tide,snow),HAIR,10,26,guide=(cos(a),-sin(a),0),flute=.071)
        if j%4==0:s.horn([(x,y,z,r*.31) for x,y,z,r,d in pts],azure,GLOW,6,21)


def assemble(f):
    for name,build,ao in [('head',head,.516),('mane',mane,.471),('jaw',jaw,.49),
        ('whisker',whisker,.34),('leg',leg,.41),('tail',tail,.57),('body',spine,.366)]:
        f.part(name,build,ao)
    for j in range(4):
        f.part('crown'+str(j),lambda b:crown(b,j),.617)
        f.part('sail'+str(j),lambda b:sail(b,j),.371)
    if f.fast:return f.save()
    source=f.meshes.copy()
    for j,element in enumerate(['Rime','Cinder','Storm','Basalt']):
        f.collection=bpy.data.collections.new(element)
        f.scene.collection.children.link(f.collection)
        f.meshes=source.copy()
        if j:
            for key,model in source.items():
                if key[-1].isdigit() and key[-1]!=str(j):continue
                new=model.copy();f.meshes[key]=new
                paint=new.color_attributes['Pigment'].data
                data=np.empty(len(paint)*4,'f')
                paint.foreach_get('color_srgb',data)
                c=data.reshape(-1,4)[:,:3];cold=c[:,2]>c[:,0]
                factor=(c[cold,2]*.77+c[cold,1]*.23)[:,None]
                p0,p1,p2=[(0x250e20,0xc0320c,0xffcc62),(0x100d30,0x623fbe,0xf4ceff),(0x281b19,0xa56639,0xffdd93)][j-1]
                a,b,d=[np.array(rgb(v))/255 for v in (p0,p1,p2)]
                c[cold]=(a+(b-a)*np.clip((factor-.175)*1.85,0,1)+(d-b)*np.clip((factor-.716)*3.52,0,1))
                paint.foreach_set('color_srgb',data)
        rig=skeleton(f,element,26,32)
        for name in ('body','sail'+str(j)):
            obj=f.link(name,rig)
            skin(obj,rig,26)
        face=f.link('head')
        mount(face,rig,0)
        f.link('mane',face)
        f.link('crown'+str(j),face)
        chin=f.link('jaw',face,(0,-.272,.78))
        f.motion(chin,0,.131,1,2)
        for a in SIDES:
            barb=f.link('whisker',face,(a*.633,.244,3.117),(a,1,1))
            f.motion(barb,0,.093,.62*a)
            for k in (6,20):
                legobj=f.link('leg',None,(0,0,-26*k/32),(a*axis(k/32),axis(k/32),axis(k/32)))
                mount(legobj,rig,k)
        brush=f.link('tail',None,(0,0,-26));mount(brush,rig,31)
        rig.location.x=(j-1.5)*13
        for i,b in enumerate(rig.pose.bones):
            b.rotation_mode='XYZ'
            f.motion(b,2,.068,i*-.41)
            f.motion(b,0,.031,i*-.29+j)
    f.save((0,0,-10),(11,24,48),46)
