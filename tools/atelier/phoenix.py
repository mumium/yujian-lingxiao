"""Sunset plume. Graceful raptor anatomy, a pheasant's train and peacock eyes."""
from sculpt import *
from plumes import feather
from drake import inlay, streak, crescent, ridge
teal=0x117975
reef=0x0d3757
mint=0x76e0c3
sea=0x20989d
ink=0x102039
opal=0xeafff3
cream=0xffebc3
saffron=0xf9b442
copper=0x994021
verm=0xb33420
rose=0xf46537
amber=0xff9824

def face(s):
    s.loft([(-1.051,.021,.04,.029,.028),(-.628,.376,.073,.297,.36),(-.221,.496,.049,.449,.486),
            (.214,.472,.039,.393,.434),(.492,.31,.024,.214,.266),(.631,.01,.028,.076,.014)],
           lambda u,v:dye(cream,teal,smooth(-.21,.74,cos(tau*u))),HAIR,58,36)
    # Skin of the cere swells over the hooked upper bill.
    s.loft([(.297,.181,.009,.185,.116),(.436,.264,.011,.195,.072),(.691,.216,.019,.179,.081),
      (.978,.136,-.029,.147,.046),(1.169,.082,-.113,.083,.047),(1.323,.002,-.311,.008,.002)],
      lambda u,v:dye(dye(copper,saffron,1-v*.49),ink,smooth(.56,.98,v)),IVORY,32,31)
    s.loft([(.389,.209,-.078,.054,.117),(.671,.178,-.104,.067,.107),(.987,.103,-.131,.053,.062),
        (1.165,.016,-.19,.026,.024)],streak(copper,saffron,ink),IVORY,25,17)
    s.loft([(.351,.06,-.049,.024,.053),(.644,.184,-.046,.067,.111),(.973,.104,-.085,.051,.051),
               (1.149,.014,-.128,.034,.018)],0x57212b,HIDE,16,12)
    m=s.bookmark()
    s.wire([(.175,-.064,.311),(.263,-.078,.49),(.182,-.074,.776),(.114,-.089,.992),(.055,-.143,1.19)],.015,0x521415,HIDE,8,22)
    s.oval((.189,.139,.58),(.018,.018,.057),0x522122,HIDE)
    N=xyz(.818,.036,.594).normalized()
    a=(Y.cross(N)+Y*.21).normalized()
    b=N.cross(a);eyes=(a,b,N)
    p=xyz(.383,.094,.281)
    for col,k,w,h,z,d in [(teal,HAIR,.226,.167,.0,.089),(saffron,BRASS,.193,.131,.033,.068),
                          (ink,GLAZE,.172,.112,.058,.071),(amber,GLOW,.089,.094,.088,.061),
                          (ink,GLAZE,.059,.087,.136,.021),(opal,GLOW,.017,.021,.153,.011)]:
        c=p+N*d
        if w<.11:c-=a*.041
        if w<.02:c+=b*.039+a*.016
        s.oval(c,(w,h,z),col,k,22,14,eyes)
    s.horn([(.16,.129,.474,.014),(.341,.214,.348,.056),(.466,.233,.087,.049),
            (.615,.296,-.48,.003)],streak(cream,saffron,copper),PLATE,10,19)
    # Feather puffs frame the cheeks and taper toward the nape.
    for j in range(9):
        h=.082-.047*j
        l=1.041+.32*rnd(j*31)
        feather(s,(.281,h,.333),(.613+.076*sin(j),h-.316+j*.061,-l+.245),
              (.13,-.08,0),.123,(0,-1,.21),
              inlay(ink if not j else copper if j<3 else teal,opal if j>2 else rose,saffron),j,
              saffron if j%2 else None,segments=14,notch=.21,n=8)
    for j in range(6):
        l=.783+.622*rnd(7+j);t=j/5
        feather(s,(.016+.071*j,.217,.174-.059*j),(.121+.87*t,.923-.637*t,-l*1.84),
                (.086,.074+.253*wave(t),.017),.155+.075*wave(t),(1,-.336,0),
                inlay(verm if j<3 else reef,amber if j<3 else mint,cream),j+11,
                saffron if j%2==0 else None,segments=25)
    s.reflect(m)
    # Forehead plume and a pear-shaped set stone.
    for j in range(3):
        feather(s,(0,.173,.49),(0,1.281-j*.16,-2.412+.425*j),(0,.224,.109),
            .196-.033*j,X,inlay(verm,rose,cream) if j==0 else inlay(teal,opal,saffron),
            j,cream,segments=32)
    s.oval((0,.317,.361),(.091,.108,.117),saffron,BRASS)
    s.oval((0,.342,.39),(.061,.092,.094),0xdf3824,JADE)
    for i in range(7):
        angle=(i-3)*.351;x=.314*sin(angle);y=-.112-.079*cos(angle)
        feather(s,(x,y,.309),(x*1.92,-.819+.137*abs(i-3),.172-.17*abs(i-3)),
                (0,-.024,.165),.119,(1,0,-x),inlay(cream,opal,saffron),i+6,segments=13,n=8)

def body(s):
    def shade(u,v):
        return dye(dye(cream,opal,v),teal,smooth(-.45,.49,cos(tau*u)))
    s.loft([(-2.699,.029,.113,.018,.022),(-2.217,.359,.132,.417,.382),(-1.44,.754,.019,.627,.631),
        (-.61,.974,.017,.817,.868),(.138,.812,.021,.745,.735),(.674,.564,.139,.561,.547),
        (.908,.384,.332,.447,.353),(1.071,.067,.511,.077,.116)],shade,PLUME,56,45)
    s.horn([(.0,.124,.407,.593),(.0,.418,.835,.471),(.0,.816,.931,.373),(.0,1.153,1.267,.339),
       (.0,1.249,1.594,.278)],lambda u,v:dye(cream,teal,smooth(-.387,.964,sin(tau*u))),HAIR,47,39)
    m=s.bookmark()
    for j in range(6):
        t=j/5;y=.576+.707*t;z=.891+.51*t**2
        for i in range(4):
            a=.462+i*.666
            out=xyz(sin(a),.03,cos(a))
            base=xyz(0,y,z)+out*(.302+.051*(1-t))
            tip=base+out*(.156+.102*sin(j*1.96))+xyz(.076,-.371,-.46+.19*cos(a))
            feather(s,base,tip,(.085,-.087,.021),.183,(cos(a),0,-sin(a)),inlay(cream,opal if i<2 else mint,saffron),i+j,
                segments=11,n=8)
    for i in range(6):
        for j in range(6):
            a=.131+j*.471;u=i/5
            vec=xyz(sin(a),cos(a),0)
            base=vec*(.631+.221*wave(u))+Z*(.616-1.784*u)
            tip=base+vec*(.246-.12*u)-Z*(.912+.341*rnd(i*21+j))
            feather(s,base,tip,vec*.128,.257,(cos(a),-sin(a),0),
              inlay(teal if j<3 else cream,sea if j<3 else opal,mint if j<3 else saffron),i+j,segments=14,n=8)
    # A breast of small overlapping contour feathers follows the
    # neckline and wraps into the sternum, including the centre seam.
    for j in range(8):
        t=j/7
        h=.944-.173*j
        z=1.45-.52*t-.411*t*t
        for i in range(5 if not s.lod else 3):
            k=(i+.33*(j%2))/(5 if not s.lod else 3)
            p=xyz(k*(.453+.33*t),h+.117*k-.038*rnd(j*41+i),z-.41*k*k)
            q=xyz(p.x*(1.21+.121*wave(t)),h-.41-.146*wave(t)+.183*k,z-.3-.42*k*k-.218*t)
            feather(s,p,q,(.058*k,-.011,.126+.069*wave(t)),.157+.016*t,(-1,.11,-.25),
                inlay(dye(cream,mint,.36*wave(k)*rnd(j+i)),opal,cream),i+j,
                segments=12,notch=.127,n=8)
    # Folded scaled feet below the tail.
    s.horn([(.31,-.237,-.848,.183),(.496,-.709,-1.31,.114),(.584,-.682,-2.008,.067)],
           streak(teal,copper,saffron),SCALES,16,19)
    for j in [-1,0,1]:
        x=.589+j*.124
        s.horn([(.58,-.689,-1.921,.046),(x,-.726,-2.273,.031),
                (x,-.822,-2.35,.027),(x,-.874,-2.236,.002)],streak(saffron,ink),IVORY,8,13)
    for j in range(7):
        u=j/6
        feather(s,(.011+.35*u,.176,-1.515),(.262+1.63*u,.219+.25*u,-4.467+.76*u),(.04,.283,.14),.312,X,
                inlay(reef,mint,saffron),j,cream if j%2 else None,segments=18)
    s.reflect(m)

def wing(s):
    # Leading edge from the scapula to the wrist. Separate greater coverts
    # overlap the elbow, avoiding a visible hinge at full extension.
    s.horn([(-.164,.085,.006,.461),(.715,.222,.112,.39),(1.524,.641,-.176,.312),
       (2.341,.862,.141,.284),(2.769,1.093,.532,.164)],streak(reef,teal,mint),PLUME,24,34,guide=Z)
    for row in range(3):
        for i in range(12):
            t=i/11
            x=-.246+2.39*t;h=.134+.762*t+.072*row
            z=.238+.337*t-.38*wave(t)+.13*row
            a=xyz(x,h,z-.31)
            b=xyz(x+.711,h-.513+.196*row+.065*sin(i),z+.134*row-.258*t)
            feather(s,a,b,(.01,-.164,.314),.286,
                     (-.56,-.62,.17),inlay(reef if not row else teal,teal if not row else sea,
                     cream if row==2 else mint),row+i,segments=13,notch=.154,n=9)
    for j in range(3):
        for i in range(12):
            t=i/11
            base=xyz(.09+2.535*t,.116+.922*t+.171*j,.084+.573*t-.256*wave(t)+.119*j)
            tip=xyz(.266+3.761*t,.028+.614*t+.426*j+.138*sin(t*pi),-2.99+.56*t+1.082*j)
            if j==2:tip.z+=.261
            def shade(u,v):
                edge=max(abs(2*u-1)**4,smooth(.81,.995,v))
                return dye(dye([reef,sea,teal][j],[mint,opal,mint][j],v),[cream,amber,cream][j],edge*.74)
            feather(s,base,tip,(.113,.207,-.076),.472-.069*j,X,shade,i*3+j,
                    cream if j==1 or i%2==1 else None,segments=21-j*2)
    for j in range(10):
        u=j/9
        feather(s,(.047+u*2.317,.154+.971*u,.243+ .157*u),(.667+u*2.914,.611+1.23*u,-.631+.612*u),
                (.037,.248,.061),.279,(.873,-.289,.285),inlay(teal,mint,cream),j,segments=15)

def fingers(s):
    # Cambered, split-tipped primaries in a broad fan. Long iridescent
    # lead feathers extend well beyond the silhouette of the short coverts.
    for j in range(3):
        for i in range(14):
            t=i/13
            p=xyz(-.271+.675*t,.108+.36*t+.142*j,-.198+.687*t)
            tip=xyz(.83+5.813*t**.81, -.727+1.653*t+1.166*t*t,-3.778+.9*t*t+.994*t**4)
            tip=p.lerp(tip,[1,.76,.467][j]);tip.y+=j*.341;tip.z+=.218*j
            guide=xyz(1.-.84*t,-.17,t+.12)
            def shade(u,v):
                f=abs(2*u-1)
                pigment=dye([reef,teal,reef][j],[sea,mint,opal][j],smooth(0,.866,v))
                edge=max((f**3)*.7,smooth(.78,.99,v))
                band=bell((v+.046*f-.67)/.034)
                c=dye(pigment,[mint,cream,mint][j],edge)
                return dye(c,saffron,.68*band+.23*f**7)
            feather(s,p,tip,(-.041,-.319+.345*j,.21+.35*t),.469-.091*j,
                    guide,shade,11*j+i,cream if not j or i%2 else None,segments=32-5*j,n=12,notch=.38,split=.37)
    for i in range(7):
        feather(s,(.03,.387,.093),(1.19+.507*i,1.287+.224*i,.129-.1*i),(.241,.322,.218),
                .263,(0,.261,1),inlay(reef,teal,cream),i,copper,segments=21)

def plume(s):
    feather(s,(0,0,0),(0,-.039,-10.156),(.157,.157,.017),.56,X,
            inlay(reef,teal,saffron),4,cream,segments=76,n=17,eye=True,notch=.187)
    for side in SIDES:
        s.horn([(0,0,0,.008),(.19*side,.133,-2,.019),(.36*side,.113,-5,.027),
              (.71*side,.056,-7.471,.011),(.279*side,.15,-9.664,.002)],
              streak(cream,saffron,mint),BRASS,7,42)
def stream(s):
    feather(s,(0,0,0),(0,0,-8.67),(.286,.061,-.017),.241,X,inlay(verm,rose,cream),14,
            saffron,segments=54,n=12,notch=.09)
def assemble(f):
    for name,func,r in [('bird',body,.36),('head',face,.143),('inner',wing,.381),('outer',fingers,.402),
        ('tail',plume,.218),('ribbon',stream,.147)]:
        f.part(name,func,r)
    chest=f.link('bird')
    skull=f.link('head',chest,(0,1.28,1.6))
    f.motion(skull,1,.214)
    for side in SIDES:
        inner=f.link('inner',chest,(.54*side,.295,.09),(side,1,1))
        f.motion(inner,2,side*.426,0,2)
        outer=f.link('outer',inner,(2.421,.806,.251))
        f.motion(outer,2,.416,-1.362,2)
        for i in range(3):
            tail=f.link('ribbon',chest,(side*.32,.08,-1.92),1.53-.107*i,(0,-side*(.338-.111*i),0))
            f.motion(tail,0,.138,i*.71+.49*side)
    for i in range(-4,5):
        plume_obj=f.link('tail',chest,(i*.08,.12,-1.876),1.07-.058*abs(i),(0,-i*.131,0))
        f.motion(plume_obj,0,.158,.383*i)
    f.save((0,.41,-3),(14,6,21),14)
