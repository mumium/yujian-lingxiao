"""Frost centipede. Glacial carapace, paired forcipules, six veined wings."""
from sculpt import *
from drake import inlay,streak,crescent,ridge

blue=0x3467a6
ice=0xb4f6ff
pearl=0xe9fdff
jade=0x298eae
slate=0x243a5c
black=0x0e1020
steel=0x607cac
opal=0x6dedfe
teeth=0xcee1dd
red=0xfa2149
bronze=0xb58b69

def head(s):
    s.loft([(-1.206,.135,.05,.101,.157),(-.564,.893,.094,.667,.588),(.492,1.109,.068,.831,.854),
            (1.132,1.074,.016,.659,.772),(1.472,.911,-.044,.546,.539),(1.85,.586,-.153,.217,.34),
            (1.949,.021,-.147,.052,.041)],streak(slate,black,slate),HIDE,54,33)
    s.oval((0,-.353,1.791),(.587,.455,.277),0x290f29,HIDE,32,22)
    # The paired kites over the eyes share a raised medial suture.
    mark=s.bookmark()
    for j in range(5):
        a=1.554-j*.092;w=.371-j*.021
        x=.04+j*.149;y=.38-j*.073
        ridge(s,[(x,y,a,.028),(x+.169,y+.381,a-.461,w*.65),(x+.321,y+.488,a-.924,w),
                 (x+.522,y+.591,a-1.462,w*.748),(x+.712,y+.873,a-2.488,.002)],
              black,steel if j%2 else blue,ice,guide=(.943,-.42,0),k=.377)
        if not s.lod:
            s.horn([(x,y,a,.011),(x+.169,y+.455,a-.461,.027),(x+.341,y+.635,a-.924,.029),
                   (x+.531,y+.731,a-1.462,.015),(x+.712,y+.873,a-2.488,.002)],
                   opal,GLOW,7,19)
    for i in range(4):
        x=.246+.247*i;y=.161+.058*sin(i);z=1.821-.058*i-.035*i*i
        r=.147 if i==1 else .129 if i==2 else .097
        facing=xyz(.3+.184*i,.062,1-.146*i).normalized()
        ax=Y.cross(facing).normalized();up=facing.cross(ax)
        for add,rad,col,k in [(0,1.63,slate,PLATE),(.07,1.322,black,GLAZE),(.107,1.05,red,GLOW)]:
            p=xyz(x,y,z)+facing*add
            s.oval(p,(r*rad,r*.916*rad,r*rad*.744),col,k,19,14,(ax,up,facing))
        s.oval(p+facing*r*.678+Y*r*.29,(r*.153,)*3,0xfffff3,GLOW,10,7)
        s.horn([(x-.146,y+.173,z,.014),(x+.062,y+.216,z-.031,.079),(x+.281,y+.413,z-.389,.002)],
                streak(black,blue,ice),PLATE,10,15)
    for j in range(6):
        t=j/5;x=.61-.507*t;y=-.147-.316*t
        s.horn([(x,y,1.65,.107),(x,y-.137,2.02,.076),
            (.778*x,y-.328,2.257,.056),(.58*x,y-.416,2.389,.002)],streak(slate,ice,teeth),IVORY,9,13)
    for j in range(4):
        s.horn([(.646,-.32-.107*j,1.381,.171),(1.106,-.399-.099*j,.963,.193),
               (1.317,-.29-.125*j,.463,.116),(1.381,-.157-.216*j,.156-.131*j,.002)],
               streak(black,blue,ice),PLATE,12,15)
    s.reflect(mark)
    s.horn([(0,.207,1.899,.084),(0,.864,1.075,.224),(0,1.039,.231,.272),
        (0,1.331,-.714,.075),(0,1.324,-1.416,.002)],streak(nightblue,blue,pearl),JADE,9,19,flute=.093)

nightblue=0x17172e
def pincer(s):
    s.oval((0,0,0),(.266,.31,.244),slate,PLATE,22,16)
    main=[(0,.024,.099,.236,.278),(.406,-.057,.37,.205,.251),(.598,-.179,.871,.197,.287),
       (.479,-.073,1.312,.149,.226),(.158,.008,1.73,.124,.19),(-.359,.104,2.016,.064,.117),
       (-.736,.129,2.12,.002,.002)]
    s.horn(main,streak(black,steel,ice),PLATE,19,36,guide=X,flute=.179)
    s.horn([(x-w,y+.079,z,r*.24) for x,y,z,w,r in main],streak(blue,ice,pearl),JADE,8,24)
    for j in range(7):
        x,y,z,r,d=bez(main,.302+.076*j)
        s.horn([(x-.064,y+.084,z,.084),(x-.187,y+.091,z+.087,.048),(x-.354,y+.095,z+.097,.003)],
            streak(black,ice),IVORY,7,9)
    for j in range(4):
        x,y,z,r,d=bez(main,.163+.094*j)
        s.horn([(x+.071,y+.063,z,.096),(x+.263,y+.121,z-.032,.041),(x+.372,y+.185,z-.236,.005)],ice,JADE,7,9)

def antenna(s):
    P=[(0,0,0,.103),(.39,.525,.51,.067),(.724,1.118,1.316,.036),
       (1.132,1.191,2.019,.029),(1.68,.948,2.754,.017),(2.127,.861,3.17,.003)]
    s.horn(P,streak(slate,steel,ice),PLATE,9,48)
    for i in range(21 if not s.lod else 11):
        t=(i+.171)/(21 if not s.lod else 11)
        x,y,z,r=bez(P,t)
        s.oval((x,y,z),(r*1.316,)*3,blue if i%3 else opal,PLATE if i%3 else GLOW,9,6)
        if not s.lod:
            s.horn([(x,y,z,.017),(x+.124,y+.073,z-.027,.011),(x+.271,y+.193,z-.048,.001)],steel,IVORY,6,5)
def segment(s):
    # Dark flexible intersegment with a vaulted saddle and tucked pleura.
    s.loft([(-.817,.261,0,.169,.277),(-.523,.821,0,.503,.654),(.033,.991,.017,.679,.702),
       (.448,.913,0,.62,.559),(.751,.413,0,.331,.213)],streak(slate,black,slate),HIDE,24,10)
    def dome(u,v):
        a=(u-.5)*3.731
        r=1.079-.174*v+.143*wave(v)+.047*cos(5*a)
        return sin(a)*r,.137+cos(a)*r*.69,-.817+.274*abs(sin(2*a))+1.078*v
    s.patch(s.n(27,11),s.n(9,4),dome,inlay(steel,blue,ice),PLATE,True)
    if not s.lod:
        for h in (.016,.133):
            s.wire([dome(i/24,h) for i in range(25)],.027,ice if h<.11 else steel,JADE,5,24)
    s.horn([(0,.663,.186,.117),(0,.963,-.023,.203),(0,1.173,-.336,.158),
            (0,1.361,-.946,.002)],streak(blue,ice,pearl),JADE,7,10)
    m=s.bookmark()
    s.horn([(.658,.393,.206,.152),(.943,.777,-.043,.249),(1.267,.903,-.446,.13),
       (1.461,1.204,-.916,.004)],streak(slate,blue,ice),JADE,7,10)
    if s.lod<2:
        s.horn([(.774,.571,-.079,.094),(1.056,.827,-.331,.074),(1.305,1.002,-.607,.002)],opal,GLOW,6,8)
        s.oval((1.014,.116,.122),(.113,.172,.195),nightblue,HIDE,9,7)
    s.reflect(m)
def leg(s):
    s.horn([(-.146,-.01,.0,.164),(.303,.144,-.052,.133),(.744,.431,-.163,.101),
            (.879,.306,-.374,.073)],streak(black,blue,ice),PLATE,9,11)
    s.horn([(.721,.421,-.157,.133),(.81,.527,-.295,.141),
        (1.173,.936,-.871,.002)],streak(slate,steel,ice),PLATE,7,7)
    s.horn([(.787,.414,-.228,.118),(.946,.031,-.47,.09),(1.203,-.551,-.714,.056),
       (1.157,-.916,-.894,.03),(.883,-1.211,-1.09,.001)],streak(blue,black,pearl),IVORY,8,14)
    if s.lod<2:
        for j in range(3):
            s.horn([(.957+j*.103,.047-.246*j,-.461-.093*j,.056),
               (1.251+.069*j,.027-.179*j,-.81-.162*j,.002)],ice,JADE,6,4)
def fork(s):
    m=s.bookmark()
    P=[(.034,.06,.084,.26),(.674,.241,-.804,.253),(1.137,.583,-1.771,.198),
       (1.091,1.141,-2.463,.124),(.623,1.721,-2.88,.101),(.13,1.943,-2.722,.002)]
    s.horn(P,streak(black,blue,ice),PLATE,14,27,flute=.18)
    for j in range(7):
        x,y,z,r=bez(P,.24+j*.085)
        s.horn([(x,y,z,.104),(x-.211,y+.172,z-.013,.068),(x-.361,y+.38,z+.23,.003)],
               streak(slate,ice),IVORY,9,9)
    s.reflect(m)
def surface(u,v):
    # Corrugated crystalline lamina with a scalloped posterior margin.
    w=.056+wave(u**.93)**.726
    return xyz(u*6.527,1.344*sin(1.91*u)+.444*w*wave(v)+.037*w*cos(v*9*tau)*u,
           .689*u+w*(.511-v)*(3.161+.173*cos(6*tau*u))-.812*u*u)

def sheet(s):
    s.patch(s.n(64,19),s.n(46,11),surface,lambda u,v:dye(blue,ice,.174+.79*u+.188*sin(v*18.8)),MEMBRANE)
def veins(s):
    for j in range(8):
        v=j/7
        pts=[(*surface(i/20,v),(.041 if j%7 else .063)*(1-i/26)) for i in range(21)]
        s.horn(pts,streak(slate,jade,ice),PLATE,7,24)
    if s.lod<2:
        for i in range(3,14):
            for j in range(7):
                t=i/14+.025*(j%2)
                pts=[(*surface(t+.027*cos(pi*v), (j+v)/7),.014) for v in (0,.5,1)]
                s.horn(pts,opal if j%3==2 else ice,GLOW if j%3==2 else PLATE,5,3)
    s.horn([(-.013,0,0,.107),(*surface(.23,.134),.091),(*surface(.51,.032),.049),
            (*surface(.883,.05),.036),(*surface(1.,.496),.003)],streak(slate,opal,pearl),JADE,10,21)
def assemble(f):
    for name,fn,r in [('head',head,.371),('pincer',pincer,.22),('sensor',antenna,.08),
                       ('joint',segment,.31),('leg',leg,.126),('tail',fork,.11),('sheet',sheet,0),('veins',veins,.069)]:
        f.part(name,fn,r)
    h=f.link('head')
    for side in SIDES:
        a=f.link('sensor',h,(side*.641,.343,1.376),(side,1,1));f.motion(a,2,.153*side,0,2)
        b=f.link('pincer',h,(side*.854,-.279,1.259),(side,1,1));f.motion(b,1,.16*side,0,3)
    for i in range(18):
        r=1.09-.039*i
        joint=f.link('joint',None,(0,0,-.541-.884*i),(r,r,1))
        for side in SIDES:
            limb=f.link('leg',joint,(side*.877,-.106,0),(side,1,r))
            f.motion(limb,0,.26,.51*i+side,2)
            if i in (0,2,4):
                web=f.link('veins',joint,(side*.611,.384,0),(side,1,1),(0,.149*i,0))
                f.link('sheet',web);f.motion(web,2,side*.618,i*.41,5)
        if i==17:f.link('tail',joint,(0,0,-.37),(1.68,1.68,1))
    f.save((0,.1,-6.2),(21,9,13),16)
