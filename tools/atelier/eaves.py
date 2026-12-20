"""Glazed chiwen, lotus columns and pagoda crown.
Widths are expressed in units of one eave. A ridge beast faces +Z.
"""
from sculpt import *
BRONZE=0xa05d29
GOLD=0xe5a14c
CREAM=0xffda8b
PEARL=0xffedc5
PATINA=0x367372
AZURE=0x1a5960
STEEL=0x143c4c
ENAMEL=0x0d2738
RED=0x87291a
RUST=0x4a1c19
CINNABAR=0xb3381b
ROCKWHITE=0xa3b3b0

def rect(s,p,w,h,d,c,kind=WOOD):
    p=Vector(p);x=X*w*.5;y=Y*h*.5;z=Z*d*.5
    for a,b,t in [(x,y,z),(y,z,x),(z,x,y)]:
        for i in SIDES:s.patch(1,1,lambda u,v:p+t*i+a*(2*u-1)+b*(2*v-1),c,kind,i<0)
def ring(s,r,y,w,col,kind=BRASS,cx=0,cz=0,n=32):
    s.wire([(cx+r*sin(tau*i/n),y,cz+r*cos(tau*i/n)) for i in range(n+1)],w,col,kind,8,n,True)
def lathe(s,sections,col,kind=BRASS,n=36,k=0):
    def pt(u,v):
        y,r=bez(sections,v)
        a=u*tau;r*=1+k*cos(a*12)
        return r*sin(a),y,r*cos(a)
    s.patch(s.n(n,10),s.n(len(sections)*3,len(sections)-1),pt,col,kind)
def arch(s,x,y,z,w,h,d,q,c,kind=BRASS):
    pts=[(x+w*sin(a),y+h*cos(a),z) for i in range(33) for a in [i*pi/16]]
    s.wire(pts,d,c,kind,7,q,True)
def ridge(s):
    # Fan tail curves up at the ridge. The glazed scales are overlapped
    # from gill to ear, each outlined by a chased metal border.
    s.loft([(-.332,.006,.022,.007,.007),(-.22,.039,.017,.035,.028),
        (-.122,.045,.03,.057,.04),(-.072,.059,.046,.064,.062),
        (0,.053,.078,.056,.065),(.051,.042,.083,.049,.041),
        (.113,.035,.088,.031,.029),(.151,.032,.103,.026,.021),
        (.172,.019,.108,.019,.018),(.181,.001,.111,.004,.004)],PATINA,GLAZE,36,48)
    # Lower jaw and ridge moustache.
    s.horn([(-.001,.055,-.024,.05,.03),(0,.044,.047,.039,.026),
            (0,.037,.1,.03,.013),(0,.051,.142,.031,.013),(0,.061,.154,.008,.005)],GOLD,BRASS,18,22,X)
    s.horn([(0,.021,-.196,.027),(0,.096,-.158,.033),(0,.17,-.169,.029),
            (0,.195,-.218,.018),(0,.188,-.248,.003)],GOLD,BRASS,16,31,flute=.071)
    # Sickle-shaped finlets.
    for j in range(6):
        z=-.175+j*.032
        y=.052+.013*j
        s.leaf([(0,y,z,.016),(.001,y+.036,z-.003,.023),
                (0,y+.075,z-.023,.015),(0,y+.098,z-.062,.001)],
               lambda u,v:dye(AZURE,CREAM,.17+.8*v),PLATE,X,8,12)
    s.oval((0,.069,.139),(.019,.018,.019),0xfda848,GLOW,14,9)
    mark=s.bookmark()
    s.oval((.046,.098,.05),(.016,.021,.023),BRONZE,BRASS)
    s.oval((.057,.1,.053),(.012,.014,.014),CREAM,BRASS)
    s.oval((.065,.1,.058),(.007,.01,.01),0x154c45,JADE)
    s.oval((.069,.104,.061),(.004,.004,.004),PEARL,GLOW,9,7)
    for j in range(3):
        x=.035+j*.003;z=.042-.027*j
        s.horn([(x,.098,z+.033,.002),(x+.016,.125,z+.009,.011),
                (x+.021,.143,z-.029,.014),(x+.021,.178,z-.079,.008),
                (x+.023,.216-.016*j,z-.137,.0006)],CREAM if j==0 else GOLD,BRASS,10,15)
        s.horn([(.052,.072,-.057*j,.012),(.079,.093,-.03-.057*j,.015),
                (.086,.116,-.073-.057*j,.01),(.078,.122,-.103-.057*j,.001)],GOLD,BRASS,10,13)
    s.horn([(.021,.085,.158,.004),(.042,.103,.13,.007),(.065,.089,.089,.005),
            (.071,.05,.09,.004),(.083,.038,.126,.003),(.091,.051,.139,.001)],GOLD,BRASS,9,26)
    s.horn([(.03,.078,.136,.007),(.03,.069,.142,.005),(.028,.053,.14,.0004)],PEARL,IVORY,8,9)
    if s.lod<2:
        for j in range(3):
            for i in range(7):
                z=-.173+.025*i+.012*(j%2);x=.048+j*.004+.009*i/7
                y=.035+(j-1)*.022+.019*i/7
                s.horn([(x-.007,y+.013,z-.004,.002),(x,y+.008,z,.003),
                        (x+.001,y,z-.006,.003),(x-.004,y-.009,z-.016,.001)],GOLD,BRASS,5,8)
    s.reflect(mark)
def crown(s):
    lathe(s,[(-.19,.01),(-.153,.104),(-.124,.147),(-.084,.164),(-.036,.113),
             (0,.094),(.021,.107),(.037,.105),(.064,.068),(.141,.044),(.242,.004)],PATINA,PLATE,48,.063)
    for j in range(2):
        for i in range(12):
            a=i*tau/12+.19*j
            f=xyz(sin(a),0,cos(a));w=Y.cross(f)
            def pt(r,h):return f*r+Y*(h-.093*j)
            s.leaf([(*pt(.072,-.037),.017),(*pt(.098,-.011),.038),
                    (*pt(.137,.031),.034),(*pt(.134,.072),.016),(*pt(.11,.095),.0002)],
                    lambda u,v:dye(BRONZE,CREAM,.67*v+.33*wave(u)),BRASS,w,9,18)
    for i in range(6):
        ring(s,.086-i*.009,.051+.029*i,.009 if i else .013,GOLD)
    if s.lod==0:
        # Cloisonne beads between the two rings of lotus petals.
        for i in range(12):
            a=tau*(i+.5)/12
            s.oval((.137*sin(a),.007,.137*cos(a)),(.012,.018,.012),0x52b8ae,JADE,9,6)
    s.oval((0,.263,0),(.052,.067,.052),0xffc75e,GLOW,26,18)
    for i in range(8):
        a=tau*i/8
        s.horn([(r*sin(a),y,r*cos(a),w) for r,y,w in [
                  (.031,.189,.008),(.059,.228,.009),(.054,.294,.007),(.023,.33,.006),
                  (.005,.36,.008),(.001,.419,.0001)]],GOLD,BRASS,8,19)
def column(s):
    # Weathered jade plinth and gold lotus at the springing of the arch.
    for y,w in [(.149,.246),(.17,.228),(.185,.202)]:
        rect(s,(0,y,0),w,.018,w,ROCKWHITE,ROCK)
    lathe(s,[(.185,.09),(.2,.094),(.22,.106),(.244,.099),(.257,.074),(.293,.068)],AZURE,PLATE,37)
    lathe(s,[(.281,.068),(.296,.071),(.311,.069),(.682,.068),(1.131,.069),(1.163,.081)],RED,WOOD,36)
    for i in range(12):
        a=tau*i/12
        radial=xyz(sin(a),0,cos(a));t=Y.cross(radial)
        s.leaf([(*(radial*.08+Y*.207),.014),(*(radial*.106+Y*.227),.031),
                (*(radial*.103+Y*.254),.023),(*(radial*.073+Y*.31),.0001)],
               GOLD,BRASS,t,7,12)
        s.wire([radial*.069+Y*y for y in [.337,.514,.922,1.082]],.00106,BRONZE,BRASS,5,5)
    for h in [.344,.789,1.071]:
        for y,r,w,c in [(0,.074,.009,BRONZE),(.013,.075,.005,GOLD),
                        (.04,.077,.006,CREAM),(.05,.073,.005,BRONZE)]:
            ring(s,r,y+h,w,c)
        for j in range(16):
            a=tau*j/16
            s.oval((.072*sin(a),h+.026,.072*cos(a)),(.008,.011,.008),
                   PATINA if j%2 else GOLD,PLATE if j%2 else BRASS,9,6)
    # Four intertwined dragon paths embracing the vermilion column.
    def at(a,t,r=.073):return xyz(r*sin(a+3.7*t),.407+.598*t,r*cos(a+3.7*t))
    for i in range(4):
        a=i*pi*.5
        s.horn([(*at(a,j/19),.0017+.009*wave(j/19)**.48) for j in range(20)],
               GOLD if i%2 else AZURE,BRASS if i%2 else PLATE,8,38,flute=.072)
        for q in range(5):
            t=.1734*q+.083
            for d in SIDES:
                path=[(*at(a+b*d,t+v,.074+r),w) for b,v,r,w in [
                    (.01,0,.004,.0041),(.31,.043,.011,.0047),(.54,.057,.009,.0037),
                    (.61,.03,.003,.0023),(.44,.016,.005,.0004)]]
                s.horn(path,CREAM,BRASS,5,12)
    for h,w in [(1.169,.173),(1.209,.217),(1.252,.277),(1.286,.314)]:
        rect(s,(0,h,0),w,.048,w,PATINA,PLATE)
        rect(s,(0,h+.018,0),w+.012,.017,w+.012,GOLD,BRASS)
    for i in SIDES:
        for j in SIDES:
            for k in range(3):
                p=xyz(i*.083,1.08+.061*k,j*.075)
                s.horn([(*p,.018),(*(p+xyz(i*.05,.036,j*.039)),.022),
                        (*(p+xyz(i*.087,.079,j*.087)),.018),(*(p+xyz(i*.164,.082,j*.117)),.005)],
                       RED,WOOD,9,13)


def assemble(f):
    for name,fn,d in [('chiwen',ridge,.034),('baoding',crown,.032),
                      ('column',column,.024)]:
        f.part(name,fn,d,8)
    for side in SIDES:
        f.link('column',None,(side*.966,0,0))
        f.link('chiwen',None,(side*1.102,1.51,.02),.91,(0,side*1.36,0))
    f.link('baoding',None,(0,1.65,0))
    f.save((0,1.106,0),(.649,1.26,3.84),2.61)
