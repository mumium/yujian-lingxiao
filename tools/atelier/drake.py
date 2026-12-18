"""Red chasm monarch and the jade drake. Shared anatomy and moving pivots."""
from sculpt import *

# Deep cinnabar, lacquered iron, a worn gilded rim and high-value ivory.
shadow=0x241524
root=0x501826
rust=0x932824
red=0xbc4029
ember=0xf78136
brass=0xba682f
gold=0xf6b750
pale=0xffe6a2
tooth=0xffeed4
black=0x130e1a
smoke=0x47313a
pearl=0x85eee4

def streak(a,b,c=None,band=.75):
    def shade(u,v):
        if c is None:return dye(a,b,v)
        return dye(dye(a,b,clamp(v/band)),c,smooth(band,1,v))
    return shade
def inlay(a,b,c=gold,highlight=.93):
    def shade(u,v):
        f=2*abs(u-.5)
        base=dye(a,b,.6*v+.4*bell(4*f))
        return dye(base,c,max(smooth(highlight-.12,highlight,f),smooth(.84,1,v)))
    return shade
def ridge(s,pts,a,b,c,guide=X,metal=PLATE,n=10,m=12,k=.18):
    s.leaf(pts,inlay(a,b,c),metal,guide=guide,n=n,m=m,keel=k)
def crescent(s,c,radii,axis,width,col=gold,mat=BRASS,n=27,m=7,start=0,end=tau):
    ax,ay=axis;w,h=radii
    pts=[Vector(c)+ax*w*cos(lerp(start,end,i/n))+ay*h*sin(lerp(start,end,i/n)) for i in range(n+1)]
    s.wire(pts,width,col,mat,m=m*4,n=m,loop=abs(end-start-tau)<.01)

def skull(s):
    # Flat, wide cheek bones, concave nasal bridge and flared double nostrils.
    rows=[(-1.61,.038,.22,.041,.032),(-1.28,.784,.135,.773,.667),
          (-.65,1.19,.03,1.22,.92),(.16,1.289,.083,1.26,.939),(.64,1.204,.15,1.036,.771),
          (.994,1.043,.26,.79,.534),(1.388,.797,.27,.653,.391),(1.88,.595,.25,.446,.294),
          (2.35,.597,.236,.418,.295),(2.74,.733,.246,.546,.321),(3.04,.68,.232,.514,.319),
          (3.207,.497,.267,.332,.297),(3.253,.188,.274,.153,.12),(3.26,.016,.29,.016,.013)]
    def sculpt(p,a,v):
        t=abs(sin(a));z=p.z
        upper=max(0,cos(a));lower=max(0,-cos(a))
        p.x*=1+.123*bell((z-.62)/.5)*bell((cos(a)+.34)/.26)-.151*bell((z-1.16)/.43)*bell((cos(a)-.24)/.24)
        p.y+=upper*(.127*bell(t/.163)*bell((z-.75)/1.37)-.191*bell(t/.34)*bell((z-2.91)/.32))
        p.y-=.034*lower*bell((z-1.36)/.55)
        return p
    def skin(u,v):
        a=tau*u;z=lerp(rows[0][0],rows[-1][0],v)
        c=dye(root,red,smooth(-.8,.67,cos(a)))
        c=dye(c,shadow,.76*bell((z-1.18)/.5)*bell((cos(a)-.28)/.311))
        c=dye(c,smoke,.41*smooth(2.63,3.2,z))
        return val(c,.88+.16*cos(12*a+z*3))
    s.loft(rows,skin,SCALES,100,88,sculpt,lambda u,v:(u*2.9,v*2.25))
    s.loft([(.29,.09,-.31,.07,.14),(.8,.91,-.21,.37,.47),(1.46,.748,-.135,.247,.072),
        (2.1,.546,-.125,.198,.079),(2.77,.622,-.09,.16,.061),(3.166,.014,-.071,.045,.036)],0x491228,HIDE,38,24)
    # Planar UVs on the septum avoid the end pole of the scaled bridge.
    def muzzle(u,v):
        a=u*tau;r=v*.999+.001
        x=sin(a)*r;y=cos(a)*r
        return (.709*x,.283+.328*y-.07*bell(x/.155)*max(0,y),
                2.957+.407*(1-r**2.85)**.61+.03*abs(x)-.038*bell(x/.093))
    s.patch(s.n(72,26),s.n(23,6),muzzle,
            lambda u,v:dye(0x361528,0x842921,v*.81+.14*cos(u*6*tau)),HIDE,
            uv=lambda u,v:(.5+.49*sin(u*tau)*v,.5+.46*cos(u*tau)*v))
    # A stepped glabella made from overlapping shields.
    for i,(z,y,w,l) in enumerate([(3.05,.54,.153,.49),(2.71,.629,.19,.478),(2.38,.643,.217,.514),(2.06,.69,.223,.52),(1.72,.815,.254,.57),(1.43,.93,.295,.67),(1.03,1.09,.333,.727),(.65,1.273,.45,.782),(.24,1.373,.48,.953),(-.26,1.358,.5,1.19)]):
        if s.lod==2 and i<5:continue
        v=.12 if i<4 else .19 if i<8 else .36
        ridge(s,[(0,y-.053,z,.028),(0,y+.032,z-.28*l,w*.85),(0,y+.066+v*.23,z-.702*l,w),(0,y+v,z-l,.004)],root,red,brass,metal=PLATE)
    if not s.lod:
        for i in range(4):
            z=1.68+.24*i;y=.86-i*.048
            s.wire([(0,y+.032,z),(.005,y+.065,z-.16),(0,y+.076,z-.25)],.012,brass)
    # Centre brow clasp with a bright stone.
    ridge(s,[(0,.914,1.69,.012),(0,1.211,1.055,.284),(0,1.37,.521,.313),(0,1.59,.113,.011)],shadow,0x8a3725,gold,n=18,m=23,k=.28)
    for c,w,h,raise_y in [(brass,.173,.196,.0),(gold,.143,.149,.081),(0xffbf57,.11,.123,.142)]:
        s.oval((0,1.232+raise_y,.922),(w,h,.312*w/.173),c,BRASS if c!=0xffbf57 else GLOW,22,13,
               (X,xyz(0,.871,.491),xyz(0,-.491,.871)))
    mark=s.bookmark()
    # The socket, eyelids and iris share an inclined eye frame.
    out=xyz(.736,.05,.675).normalized()
    side=(Y.cross(out)).normalized();axis=side*.957+Y*.287;up=out.cross(axis).normalized()
    c=xyz(.91,.498,1.274);axes=(axis,up,out)
    def eye(a,b,d):return c+axis*a+up*b+out*d
    s.oval(c,(.467,.307,.211),black,HIDE,32,19,axes)
    s.oval(eye(0,0,.037),(.38,.225,.203),0x37121c,GLAZE,36,22,axes)
    def iris(u,v):
        a=u*tau;r=.002+.976*v
        return eye(.288*r*cos(a),.148*r*sin(a)*(.72+.28*abs(sin(a))),.272-.077*r*r)
    s.patch(s.n(46,16),s.n(12,5),iris,lambda u,v:dye(0xffec83,0xf86815,clamp(v**1.7+.155*cos(tau*19*u))),GLOW,True)
    s.oval(eye(-.046,0,.269),(.04,.151,.026),black,GLAZE,20,12,axes)
    s.oval(eye(-.071,.055,.299),(.025,.022,.013),0xffffed,GLOW,14,8,axes)
    for sign in SIDES:
        pts=[]
        for j in range(9):
            t=j/8;h=wave(t)**.78
            pts.append((*eye((t-.5)*.801,sign*(.034+.136*h),.09+.106*h),.032+.039*h,.04+.04*h))
        s.horn(pts,streak(root,red,brass),PLATE,10,24,guide=up)
    # Expressive brow tapers into a lateral swept blade.
    s.horn([(.382,.706,1.728,.003),(.43,.699,1.74,.09),(.697,.731,1.535,.167),(.982,.819,1.212,.204),
            (1.22,.936,.879,.168),(1.536,1.235,.395,.096),(1.65,1.56,.174,.003)],
            streak(0x65252a,brass,pale),PLATE,17,37,flute=.092)
    for i in range(3):
        ridge(s,[(.39+.18*i,.724+.08*i,1.645-.24*i,.043),(.57+.236*i,.96+.097*i,1.29-.29*i,.193),
             (.872+.27*i,1.169+i*.076,.765-i*.27,.257),(1.28+i*.23,1.49+.128*i,.271-.37*i,.008)],
             root,rust,gold,guide=(.81,-.49,0))
    # Cheek plate rows wrap around the corner of the mouth.
    for j in range(6):
        z=1.589-j*.154;y=.308-j*.154
        x=.92+min(j,3)*.138
        guide=xyz(.174,.95,-.19)
        L=.77+.35*sin((j+1)*.431)
        ridge(s,[(x-.282,y,z+.022,.009),(x+.134,y-.047,z-.25*L,.162),(x+.373,y+.07,z-.77*L,.227),
                 (x+.602,y+.19-.07*j,z-L*1.351,.008)],root,red,brass,guide)
        if s.lod==0:
            s.wire([(x+.137,y+.054,z-.333*L),(x+.361,y+.161,z-.671*L),
                     (x+.572,y+.22-.07*j,z-L*1.26)],.014,gold)
    # Cartilage cups. The dark recess has an actual curved rim.
    na=xyz(.43,.55,.74).normalized();nr=Y.cross(na).normalized();nu=na.cross(nr)
    nose=xyz(.421,.571,2.983)
    s.oval(nose,(.279,.222,.161),0x802828,HIDE,29,16,(nr,nu,na))
    s.oval(nose+na*.104,(.19,.113,.066),0x1a0d1b,HIDE,27,13,(nr,nu,na))
    crescent(s,nose+na*.127,(.192,.127),(nr,nu),.036,root,HIDE)
    crescent(s,nose+na*.16,(.192,.145),(nr,nu),.013,brass,BRASS,15,6,.04,2.92)
    s.horn([(.36,.47,3.12,.087),(.62,.46,2.8,.169),(.558,.42,2.36,.096),(.64,.433,1.98,.018)],streak(red,rust,gold),SCALES,11,29)
    s.horn([(.098,.307,3.237,.041),(.383,.405,3.161,.068),(.589,.496,3.071,.049),
            (.723,.524,2.83,.003)],streak(root,brass,gold),PLATE,11,20)
    for i in range(6):
        t=i/6;x=.117+t*.496;z=3.357-.215*t*t
        s.horn([(x,.273,z-.093,.053),(x+.031,.281,z-.032,.044),(x+.113,.298,z+.014,.002)],
               streak(0x4b1f2a,red,gold),IVORY,8,7)
    # Canine, double row of teeth, upper lip and gum.
    lips=[(.013,.047,3.146,.099),(.52,.055,2.994,.109),(.648,.051,2.782,.105),(.529,.014,2.291,.11),
          (.564,.051,1.891,.128),(.831,-.021,1.452,.132),(1.137,-.159,.959,.145)]
    s.horn(lips,streak(0x331525,0x863126,shadow),HIDE,14,35,guide=Y)
    s.horn([(x,y+.033,z,.051) for x,y,z,r in lips],brass,BRASS,10,34,guide=Y)
    for i in range(15):
        x,y,z,r=bez(lips,(i+.58)/16)
        L=(.538 if i==3 else .369 if i in (0,10) else .167+.082*rnd(i+.17))
        w=.102 if i==3 else .077 if L>.29 else .056
        s.horn([(x*.942,y+.056,z-.011,w),(x*.958,y-.062,z+.025,w*.968),(x*.97,y-L*.63,z+.015,w*.638),
                (x*.917,y-L,z-.109,.002)],streak(0x8d482c,0xffe3ae,tooth,.44),IVORY,11,12,flute=.038)
    for j in range(5):
        a=1.148-.43*j
        y=sin(a);x=cos(a)
        start=xyz(.598+.556*x,.08+.962*y,.295)
        mid=xyz(.921+.72*x,.2+1.24*y,-.347)
        tip=xyz(1.166+.993*x,.26+1.77*y,-1.628-.333*cos(a))
        ridge(s,[(*start,.09),(*mid,.327),(*mid.lerp(tip,.52),.361),(*tip,.002)],
             shadow,red,brass,(y,-x,0),k=.313)
        s.horn([(*start,.063),(*mid,.136),(*mid.lerp(tip,.52),.089),(*tip,.004)],streak(root,brass,pale),IVORY,9,18)
    s.reflect(mark)

def jaw(s):
    # Hinge is (0,-.233,.708). Open wide when channelling.
    s.loft([(-.75,.051,-.112,.043,.064),(-.24,.89,-.119,.361,.493),(.38,.946,-.184,.183,.444),
        (.986,.626,-.216,.138,.302),(1.64,.554,-.26,.137,.218),(2.05,.637,-.239,.119,.259),
        (2.278,.441,-.165,.117,.216),(2.406,.007,-.108,.011,.07)],
        lambda u,v:dye(0xe1a669,root,smooth(-1,.48,cos(tau*u))),SCALES,58,46,uv=lambda u,v:(u*2,v*1.3))
    s.loft([(-.072,.03,.086,.061,.031),(.334,.53,-.034,.14,.149),(1.16,.41,-.071,.116,.164),
            (1.87,.383,-.088,.115,.147),(2.16,.012,-.109,.02,.033)],0x9c2842,HIDE,24,26,
            lambda p,t,v:p-xyz(0,.064*bell(p.x/.06)*max(cos(t),0),0))
    mark=s.bookmark()
    lip=[(.013,-.106,2.336,.086),(.357,-.095,2.255,.101),(.566,-.156,1.992,.085),
         (.506,-.163,1.579,.092),(.598,-.12,1.069,.086),(.833,-.151,.587,.103),(.973,-.127,.152,.123)]
    s.horn(lip,streak(0x963828,0x451426,root),HIDE,13,37,guide=Y)
    for i in range(13):
        x,y,z,r=bez(lip,(i+.57)/14)
        l=(.31 if i==5 else .119+.09*rnd(i+6));x*=.935
        s.horn([(x,y-.026,z,.066),(x,y+.057,z,.054),(x*.97,y+l*.76,z-.03,.026),(x*.922,y+l,z-.076,.002)],streak(0xb47248,tooth),IVORY,9,11)
    for i in range(6):
        x,y,z,r=bez(lip,.21+i*.115)
        s.horn([(x*.86,y-.159,z,.082),(x*1.07,y-.369,z-.115,.102),
                (x+.142,y-.577,z-.315,.077),(x+.106,y-.728,z-.681,.004)],streak(0x612127,0xcd8054,pale,.42),IVORY,9,17)
    s.reflect(mark)
    for i in range(5):
        ridge(s,[(0,-.198,2.397-i*.281,.152),(0,-.496,2.14-i*.346,.384+.048*i),
                (0,-.66,1.734-i*.344,.03)],brass,0xd88951,0xffce82,(1,0,0))


def antlers(s):
    anchor=s.bookmark()
    main=[(.617,.852,-.215,.411),(.793,1.241,-.485,.31),(1.056,1.623,-.894,.236),
          (1.371,1.897,-1.562,.176),(1.589,2.203,-1.962,.133),(1.631,2.735,-2.522,.003)]
    s.horn(main,streak(0x281a22,0x8d5340,tooth,.49),IVORY,28,46,flute=.079,twist=1.17,repeat=1.6)
    for pts in [[(.917,1.451,-.635,.214),(.86,1.827,-.795,.138),(.808,2.198,-1.07,.087),(.891,2.547,-1.338,.001)],
                [(1.17,1.729,-1.189,.176),(1.611,1.785,-1.391,.128),(1.971,2.003,-1.619,.081),(2.129,2.228,-1.975,.003)],
                [(1.413,1.973,-1.616,.143),(1.36,2.195,-1.939,.097),(1.26,2.464,-2.184,.004)]]:
        s.horn(pts,streak(0x562e26,0xcd8450,tooth,.42),IVORY,15,24,flute=.077,twist=.83)
    for i,t in enumerate((.101,.17,.235,.266,.68,.718)):
        x,y,z,r=bez(main,t)
        tangent=(Vector(bez(main,t+.03)[:3])-Vector(bez(main,t-.03)[:3])).normalized()
        axis=frame(tangent,X)
        crescent(s,xyz(x,y,z),(r*1.033,r*1.033),axis,r*(.22 if i==1 else .123),gold if i%3 else brass,BRASS,29,9)
        if i==1:
            for j in range(10):
                p=xyz(x,y,z)+(axis[0]*cos(j*tau/10)+axis[1]*sin(j*tau/10))*r*1.245
                s.oval(p,(.035,.035,.04),ember,JADE,9,6)
    # Armoured dorsal sail at the neck.
    for j in range(7):
        x=.116+j*.142;y=1.291-j*.051;z=-.46-j*.191
        ridge(s,[(x,y-.333,z+.45,.026),(x+.191,y+.026,z-.183,.268),
               (x+.452,y+.41,z-.763,.203),(x+.386,y+.64+sin(j)*.194,z-1.461,.003)],shadow,red,brass,(1,0,0))
    s.reflect(anchor)
    s.horn([(0,1.154,-.21,.18),(0,1.44,-.46,.152),(0,1.74,-1.03,.125),(0,2.212,-1.524,.007)],streak(rust,brass,pale),IVORY,14,24)

def whisker(s):
    path=[(-.109,.062,.035,.019),(0,0,0,.103),(.387,.011,.045,.079),(1.123,-.556,-.125,.043),
          (1.938,-.88,-.673,.037),(2.699,-.596,-1.603,.028),(3.144,.024,-2.941,.018),
          (3.813,.36,-4.155,.008),(4.163,.65,-4.662,.0006)]
    s.horn(path,streak(0xe4a058,0xffd387,0xfff1ab),IVORY,10,67)
    for j in range(5):
        x,y,z,r=bez(path,.206+.023*j)
        s.oval((x,y,z),(r*1.33,)*3,gold if j%2 else darkjade,JADE if j%2==0 else BRASS,14,9)
    for k in (-1,0,1):
        s.leaf([(2.699,-.59,-1.596,.008),(3.144+.078*k,.024+.124*k,-2.941,.09),
             (3.773+.171*k,.276+.145*k,-4.073,.071),(4.28+.185*k,.76+.47*k,-4.756,.006)],
             streak(0xc73b19,amber,pale),PLUME,guide=(.46,1,0),n=7,m=18)

darkjade=0x5d101f
amber=0xff9234
def frame_rows(z):
    t=clamp(-z/11.)
    w=.98*(1.02+.32*bell((t-.176)/.21)-.968*t**1.22)
    return t,w

def trunk(s):
    # Continuous undulating spine with interlocking ventral scutes.
    def point(u,v):
        z=.37-11.48*v;t,r=frame_rows(z)
        a=tau*u
        r*=1+.031*cos(31*pi*t+.74*cos(a))-.018*cos(14*a)
        return sin(a)*r,cos(a)*r*.89,z
    def pigment(u,v):
        c=cos(tau*u)
        base=dye(root,red,smooth(-.9,.73,c)*.846)
        return dye(base,0xee9d5e,smooth(-.42,-.87,c))
    s.patch(s.n(56,15),s.n(125,39),point,pigment,SCALES,uv=lambda u,v:(u*3.6,v*6))
    if s.lod<2:
        for j in range(24):
            z=-.176-j*.399;t,r=frame_rows(z)
            def belly(u,v):
                a=(u-.5)*1.96
                d=z-.6*v+.16*abs(sin(a))-.165
                w=frame_rows(d)[1]*(.964+.108*wave(v)**.55)
                return sin(a)*w,-.9*cos(a)*w,d
            s.patch(s.n(18),s.n(6),belly,streak(0x842920,0xea9863,0x552433),PLATE,True)
    # Hard side armour grows out of the hide. Flutes follow the taper.
    mark=s.bookmark()
    for i in range(16):
        z=-.536-.653*i;t,r=frame_rows(z)
        for j in range(3 if not s.lod else 2):
            a=.5+j*.57
            out=xyz(sin(a),cos(a)*.89,0)
            guide=(cos(a),-sin(a),0)
            def p(f,h):return out*(r*h)+Z*(z+f*r)
            ridge(s,[(*p(.71,.84),.21*r),(*p(.099,1.068),.338*r),(*p(-.341,1.126),.322*r),
                (*p(-.85,1.049),.001)],shadow,red,brass,guide,n=8,m=10,k=.277)
            if j==1 and i%2==0:
                s.horn([(*p(.2,1),.145*r),(*p(-.31,1.27),.11*r),(*p(-1.247,1.423),.005)],
                        streak(rust,brass,pale),IVORY,8,11)
    s.reflect(mark)
    for j in range(18):
        z=-.944-j*.519;t,r=frame_rows(z);h=(1+.29*sin(1+j*2.32))*r
        s.horn([(0,r*.67,z,.207*r,.236),(0,r*1.14,z-.21,.123*r,.205),
                (0,r+.47*h,z-.516,.055*r,.084),(0,r+.774*h,z-1.063,.004,.009)],
               streak(shadow,brass,pale),IVORY,12,17,guide=X,flute=.07)
        ridge(s,[(0,.79*r,z+.31,.17*r),(0,r,z-.037,.272*r),(0,1.09*r,z-.771,.003)],shadow,rust,gold,n=9,m=9)
    for i in range(11):
        a=2*i*pi/11;out=xyz(sin(a),cos(a),0)
        def tip(d,r):return out*r+Z*d
        ridge(s,[(*tip(-9.78,.149),.071),(*tip(-10.891,.324),.151),(*tip(-11.822,.699),.167),
                 (*tip(-12.633-.66*cos(a*2),.489+.281*cos(a*2)),.002)],
              root,red,gold,(cos(a),-sin(a),0),metal=PLUME,n=9,m=19)
    s.horn([(0,0,-10.86,.124),(0,0,-11.94,.213),(0,0,-13.56,.001)],streak(rust,brass,pale),IVORY,13,23)

def claw(s):
    # Scaled brachium, flexed wrist and three hooked digits.
    s.horn([(0,0,0,.33),(.421,-.476,-.085,.298),(.606,-.645,-.619,.248),
            (.714,-.97,-.446,.184),(.88,-1.46,.16,.16)],streak(root,red,shadow),SCALES,20,24)
    s.oval((.929,-1.476,.224),(.31,.192,.367),rust,SCALES,20,12)
    for j in range(3):
        p=xyz(.61+.081*j,-.773-.183*j,-.53+.212*j)
        ridge(s,[(*p,.133),(*(p+xyz(.179,.027,-.168)),.198),(*(p+xyz(.417,.143,-.826)),.003)],
             root,red,brass,(0,-1,.411),n=8,m=11)
    for i in (-1,0,1):
        w=.942+.159*i;v=.926+.354*i;z=.773-.1*i*i
        s.horn([(w,-1.412,.292,.124),(v,-1.516,z,.112),(v+.065,-1.736,z+.14,.07),(v+.035,-1.843,z+.13,.021)],streak(red,shadow),SCALES,10,14)
        s.horn([(v+.046,-1.657,z+.126,.089),(v+.063,-1.824,z+.202,.092),
                (v,-2.058,z+.151,.064),(v-.12,-2.177,z-.053,.002)],streak(0x61272c,0xe1a270,tooth,.4),IVORY,9,16)
    s.horn([(.768,-1.453,.207,.097),(.521,-1.665,.141,.107),(.418,-1.736,.427,.063),(.437,-1.884,.476,.002)],streak(rust,brass,tooth),IVORY)

def wing(s):
    # The membrane is divided by actual fingers. Their boundary splines
    # agree at each end and along the shared span, even in low detail.
    fingers=[(.29,-.75,-4.548),(1.47,-.429,-4.816),(2.864,-.17,-5.104),
             (4.163,.077,-4.963),(5.549,.236,-4.536),(6.68,.398,-3.646),(7.414,.607,-2.41)]
    wrist=xyz(2.767,2.099,-.479)
    joints=[xyz(.07,.224,-.037),xyz(.889,1.029,-.371),xyz(1.683,1.704,-.65),
            wrist,wrist,wrist,wrist]
    def finger(i,t):
        d=Vector(fingers[i])-joints[i]
        a=xyz(.25*t,-.116,0) if i<3 else xyz(.24,.321+.69*(i-3)/3,.381)
        return joints[i]+d*t+a*wave(t)
    for i in range(6):
        def sail(u,v):
            p=finger(i,v).lerp(finger(i+1,v),u)
            bend=wave(u)**.73
            p.z+=bend*(.55+.132*i)*v**2
            p.y+=bend*(.224*wave(v)+.31*v**4)+.052*sin(5*u*pi+v*1.76)*wave(u)*v
            return p
        def tint(u,v):
            f=abs(u-.5)*2
            return dye(dye(shadow,rust,.39+.49*wave(v)),ember,
                       .58*smooth(.78,1,v)+.071*sin(24*u)*v-.26*f*f)
        s.patch(s.n(20,6),s.n(23,7),sail,tint,MEMBRANE,uv=lambda u,v:(u,v*2))
        if s.lod==0:
            for j in range(1,6):
                u=j/6
                branch=[(*(sail(u*v**.438,v)+Y*.007),.021*(1.05-v)+.009) for v in [k/12 for k in range(1,13)]]
                s.horn(branch,dye(root,brass,.35),HIDE,5,14)
        hem=[(*sail(k/12,.995),.027+.023*wave(k/12)) for k in range(13)]
        s.horn(hem,brass,PLATE,8,17)
    for i in range(7):
        s.horn([(*finger(i,j/12),.098*(1.32-j/16)) for j in range(13)],streak(red,shadow,brass),SCALES,11,24)
        base=finger(i,.962);end=finger(i,1)
        tip=end+(end-base)*1.76+xyz(.041,-.15,.016)
        s.horn([(*base,.077),(*end,.061),(*tip,.002)],streak(brass,tooth),IVORY,10,9)
    s.horn([(-.38,-.17,.12,.433),(.07,.224,-.037,.376),(.889,1.029,-.371,.277),
            (1.683,1.704,-.65,.253),(*wrist,.22)],streak(root,red,brass),SCALES,22,29)
    s.horn([(*wrist,.206),(3.011,2.421,-.224,.146),(3.347,2.601,-.002,.053),
            (3.624,2.831,.013,.002)],streak(0x822f28,brass,pale),IVORY,16,18)
    for j in range(12):
        v=j/12;p=xyz(2.811*v,sin(v*1.42)*1.924+.245,-.53*v)
        ridge(s,[(*(p+xyz(-.365,-.177,0)),.037),(*(p+xyz(.071,.169,.071)),.317),
                 (*(p+xyz(.671,.461+.18*cos(j),-.112)),.004)],shadow,red,brass,(0,.076,-1),n=9,m=13)
    for j in range(8):
        v=j/9+.045;p=finger(6,v)
        ridge(s,[(*(p+xyz(-.365,-.103,0)),.04),(*(p+xyz(.031,.078,0)),.228),
                 (*(p+xyz(.756,.207+.13*cos(j),-.215)),.004)],shadow,rust,gold,(.1,0,-1),n=8,m=11)
def assemble(f):
    for name,fn,reach in [('skull',skull,.58),('jaw',jaw,.42),('crown',antlers,.58),
                          ('spine',trunk,.73),('claw',claw,.37),('tendril',whisker,.21),('wing',wing,.69)]:
        f.part(name,fn,reach)
    chest=f.link('spine')
    head=f.link('skull',chest)
    f.motion(head,0,.072)
    mouth=f.link('jaw',head,(0,-.233,.708));f.motion(mouth,0,.126)
    f.link('crown',head)
    for side in SIDES:
        m=(side,1,1)
        vane=f.link('wing',chest,(.718*side,.095,-1.6),m)
        f.motion(vane,2,.461*side,0,2)
        tendril=f.link('tendril',head,(.584*side,.165,2.824),m)
        f.motion(tendril,0,.117)
        for x,z,k in [(1.03,-1.71,1),(.809,-5.246,.845)]:
            paw=f.link('claw',chest,(x*side,-.412,z),(k*side,k,k))
            f.motion(paw,0,.221*side,.5*z,2)
    f.save((0,0,-3),(15,7,20),11)
