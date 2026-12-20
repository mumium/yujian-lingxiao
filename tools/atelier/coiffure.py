"""Combed hair, face framing locks, long moving lengths and nephrite hair pin."""
from sculpt import *
PITCH=0x11141b
RAISIN=0x1d1d25
BROWN=0x2a252a
PALLADIUM=0xf8e4b1
GILT=0xdeac64
BRONZE=0x92562e
JADESTONE=0x92cab4
def lock(s,pts,widths,shade=PITCH,guide=X,twist=0,n=12,m=28,loose=False,seed=0):
    # Flattened, tapered, parallel-transported elliptical locks. Offset
    # groove phase and fibre highlights slightly from lock to lock.
    knots=[]
    for p,w in zip(pts,widths):
        a,b=w if isinstance(w,tuple) else (w,w*(.66 if loose else .55))
        knots.append((*p,a,b))
    def tint(u,v):
        waves=.8+.079*cos(tau*3*u+3.9*v+seed)+.082*sin(tau*7*u+v*6-seed)
        return val(shade,waves+.14*sin(v*4+seed)+.23*wave(v)**.32)
    s.horn(knots,tint,HAIR,n,m,guide,.063,twist)
def base(a):
    # A shallow widow's peak with short sideburns. Keep both ears exposed.
    x=abs(a)
    return 184+5.7*bell((x-.54)/.33)-43*smooth(.69,1.15,x)-21*smooth(.89,1.54,x)-51*smooth(1.36,2.32,x)-11*bell((x-1.189)/.076)+24*bell((x-1.57)/.228)+1.42*sin(6*a)
def skullcap(a,v):
    # Constant ellipsoid radii with extra volume over the parietal ridge.
    b=base(a)
    theta=lerp(math.asin(clamp((b-134)/121,-1,1)),pi*.5,v)
    r=cos(theta)
    crown=wave(v)**.61
    p=xyz((84+4*crown)*r*sin(a),134+121*sin(theta),-7+(104+2*crown)*r*cos(a))
    p.y+=5.9*crown
    return p
# Guides sweep from the widow's peak up across the crown, then over the ear.
# u traverses the hairline. v follows the natural growth of the hair.
COMB=[
 [(-1,175,82),(-2,193,91),(-2,215,79),(-2,244,55),(-3,259,14),(-4,261,-19),(-4,255,-48)],
 [(9,178,82),(14,198,93),(29,220,82),(38,233,54),(37,248,17),(32,261,-26),(24,256,-52)],
 [(18,180,80),(27,204,94),(51,216,78),(63,216,45),(59,234,-5),(40,251,-41),(31,248,-61)],
 [(29,181,76),(41,202,91),(64,201,76),(81,196,35),(74,215,-14),(50,240,-46),(29,251,-67)],
 [(37,182,70),(58,193,83),(74,183,65),(86,174,24),(82,195,-24),(59,228,-52),(28,246,-67)],
 [(50,174,65),(65,177,74),(84,164,47),(86,165,9),(87,180,-39),(62,215,-68),(17,249,-76)],
 [(56,157,62),(71,158,63),(84,152,39),(88,149,10),(84,156,-36),(68,196,-79),(16,245,-71)],
 [(63,146,51),(73,142,45),(83,138,26),(85,139,9),(79,142,-35),(64,184,-82),(10,231,-70)],
 [(72,126,27),(72,131,33),(79,132,29),(81,132,5),(76,131,-39),(59,161,-85),(4,203,-92)],
 [(72,115,22),(74,122,27),(74,131,24),(78,127,5),(73,119,-31),(59,135,-73),(7,154,-98)]]
def hairline(s,side):
    rows={}
    def point(u,v):
        if v not in rows:rows[v]=[bez(row,v) for row in COMB]
        a=u+.017*sin(7*v+11*u)*wave(v)
        x,y,z=bez(rows[v],clamp(a))
        # Asymmetric volume at the parting. Vary both the angle and depth
        # of the sweeps rather than duplicating one lock with a rigid offset.
        p=xyz(x*side+1.43*sin(13*v+7*u),y+4.89*side*wave(u)*wave(v),z)
        normal=xyz(x*side,(y-140)*.71,z+7).normalized()
        g=sin(44*a+4*v+side)+.71*sin(a*76-v*3)+.44*cos(a*139+2*side+v*7)
        p+=normal*(g*(.72+.6*wave(v)))
        p.y+=10.4*bell(p.z/22)*bell((p.y-124)/19)
        return p,normal
    def tint(u,v):
        return dye(0x17191e,0x3b3538,.18+.14*sin(41*u+3.7*v)+.05*sin(u*132-v*8))
    s.patch(s.n(133,42),s.n(47,17),lambda u,v:point(u,v)[0],tint,HAIR,side<0,
            uv=lambda u,v:(u*3.5,v*2))
    # Fine ribbons following the guides create soft edges at the silhouette.
    count=[195,64,13][s.lod]
    for j in range(count):
        u=(j+.3+.31*rnd(j*7+side))/count
        w=(.121+.71*rnd(j*14+1)**3) if j%4 else (.91+1.06*rnd(j*17))
        phase=rnd(j*4+3.4)*tau
        h=.71+1.16*rnd(j*18)+.28*w
        t0=.062*rnd(j*7);length=.68+.21*rnd(j*33)
        def strip(t,k):
            v=t0+length*k
            wiggle=.008*sin(11*v+phase)+.014*sin(7*v+2.71*phase)
            off=(2*t-1)*w*wave(k)**.446
            p,n=point(u+wiggle+off*.0067,v)
            return p+n*(.53+h*wave(k)**.61+.48*w*wave(t)+.94*sin(10*k+phase)-3*(1-smooth(0,.16,k))-3*smooth(.73,1,k))
        s.patch(2 if w>1.5 else 1,s.n(32,11),strip,
            dye(0x131318,0x45424a,rnd(j*4.77)*.63),HAIR,side<0,uv=lambda u,v:(u*w*.039,v))



    # Short translucent-looking baby hairs meet the skin before the dense
    # guide surface begins. Use fine triangles for readable grazing views.
    from portrait import point as skin
    for j in range([261,66,12][s.lod]):
        a=rnd(j*8.4+1)
        x=side*(a*60)
        y=176+5.3*sin(a*2.83)-16*smooth(.66,1,a)-rnd(j*53)*4.4
        n=skin(x,y,-.16)
        z=side*(3.3+3*rnd(j*12))
        k=skin(x+z,y+8.3,1.6)
        q=skin(x+1.62*z,y+16.4,6)
        c=Vector((z*.78,7+3.56*rnd(j*4.5),.74))
        g=[n,n+c*.5,k,q]
        w=.063+.42*rnd(j*.129)**2
        s.patch(1,7,lambda u,v:Vector(bez(g,v))+X*((u-.5)*w*wave(v)**.67),
                lambda u,v:dye(0x906762,0x191920,v**.46),HAIR,uv=lambda u,v:(u*w*.1,v))
def hair(s):
    s.patch(s.n(112),s.n(42),lambda u,v:skullcap((u-.5)*tau,v),
            lambda u,v:val(PITCH,.77+.16*sin(77*u+v*2)+.11*sin(147*u-8*v)),HAIR,
            uv=lambda u,v:(u*6,v))
    for side in SIDES:
        def mirror(points):return [(side*x,y,z) for x,y,z in points]
        def curl(knots,widths,**kwargs):lock(s,mirror(knots),widths,**kwargs)
        hairline(s,side)
        for j in range((36,20,4)[s.lod]):
            t=rnd(j*51)
            a=side*(t*1.041+.023)
            x,y,z=skullcap(a,.001);x=abs(x);y-=6
            curl([(x,y-1.6-3*rnd(j),z-3),(x+.7,y+5,z-.4),(x+2.1,y+12,z+1.8),
                  (x+5.3,y+19,z+.4),(x+7.1,y+24,z-4)],
                 [.035,.24,.43,.66,.074],shade=RAISIN,n=5,m=12,seed=j)
        for j in range((9,6,4)[s.lod]):
            t=j*.129
            h=-8*j
            curl([(74-21*t,147+h*.38,-21),(78-24*t,142+h*.44,-53),
                  (55,144+h,-90),(4,133+h,-106),(4,99,-87)],
                 [3,10,13,11,2.7],shade=RAISIN,guide=Y,n=12,m=23,seed=j)
        # Bind the nape to the knot with swept, fine underlayers. Their
        # roots follow the bottom edge of the skull, away from the ear.
        for j in range((18,10,5)[s.lod]):
            t=(j+.23)/((18,10,5)[s.lod]-.67)
            a=t*.93+.021
            w=4.44+rnd(j*7.31)*3.7
            z=-47.3+19*t*t
            curl([(45*t,39+51*t*t,z+4),
                  (54*t,53+41*t*t,z-11),(58*t,63+33*t*t,z-26),
                  (60*t,93+29*t*t,-100+35*t*t),(58*t,132+19*t*t,-107+22*t*t),
                  (51*t,175+7*t*t,-101+13*t*t),(26*t,220,-80),(18*t,247,-54)],
                [.13,w*.72,w,w*1.07,w,w*1.22,w*.77,.17],shade=PITCH if j%3 else RAISIN,
                guide=xyz(cos(a),0,sin(a)*side),twist=-.12,m=36,n=10,seed=j)
        # Individual hairs soften the neckline and cover the diagonal of the cap.
        for j in range((51,23,8)[s.lod]):
            u=rnd(j*31+.78)
            x=38+28*u
            z=-53+25*u
            y=39+35*u+9*rnd(j*23)
            w=.26+rnd(j*7)**1.68*1.08
            curl([(x-5,y-11,z+5),(x+3,y+6,z-3),(x+3,y+28,-84+38*u),
                  (x-11,y+73,-101+19*u),(29,177,-102)],
                 [.012,.79*w,w,.42*w,.01],shade=RAISIN,guide=X,n=5,m=21,seed=j)
        # Loose tapered blades at the temples. Different rhythms each side.
        fore=[(6,186,86),(21,199,94),(43,190,93),(55,163,77),(64,126,58),
              (70,89,48),(72,52,48),(70,17,41),(65,-19,31)]
        if side==1:fore=[(4,186,89),(24,190,94),(46,178,90),(54,151,78),
                         (63,126,60),(67,103,51),(69,87,47),(70,62,45),(66,36,40)]
        curl(fore,[1.5,3.16,3.76,3.17,2.49,1.79,1.1,.51,.012],shade=PITCH,m=51,n=15,twist=.47)
        for j in range((34,15,5)[s.lod]):
            w=1.07*rnd(j)+.21 if j<6 else (.073+.28*rnd(j))
            dx=(rnd(j*27)-.56)*11.51
            dy=43*rnd(j*19)-12
            pts=[(x+(dx+sin(i*.95+j*7)*2.8)*smooth(0,4,i),
                  y+dy*smooth(3,8,i), z+1.8*sin(2.1*j+i)+4*wave(i/8)) for i,(x,y,z) in enumerate(fore)]
            curl(pts,[.04,1.3*w,1.4*w,1.33*w,w,.65*w,.47*w,.31*w,.013],
                 shade=BROWN if j%4==0 else RAISIN,m=43,n=6,seed=j)
        # A small second lock at the temple hides the ear root.
        for j in range((7,4,2)[s.lod]):
            dy=rnd(j)*37
            curl([(57,163,59),(68,146,52),(71+2*sin(j),116,35+j),(70+j*.58,70+dy*.41,29+j),
                  (72+4*sin(j),24+dy,18+j)], [.9,1.3,.74,.36,.033],shade=RAISIN,m=27,n=7,seed=j)
        curl([(72,152,41),(73,126,30),(70,101,26),(67,76,25),(64,56,21)],
             [5,6.5,4,1.65,.055],shade=PITCH,guide=Z,m=23)
        # A curved lock follows the mastoid and falls over the robe collar.
        for j in range((13,8,4)[s.lod]):
            k=j/13
            curl([(65,157,-36),(69,127,-35-15*k),(71,102,-30-26*k),
                  (68-6*k,68,-28-28*k),(64-12*k,29,-25-30*k),
                  (61-15*k,-5-20*k,-32-27*k),(58-15*k,-65-51*k,-59-34*k)],
                  [1.6,4.5,5.1,4.7,3.3,1.5,.01],shade=RAISIN if j%4 else PITCH,
                  guide=Z,twist=.37,m=40,n=9,seed=j*17)
        # Wisps breaking the outer contour in side view.
        for i in range((15,6,1)[s.lod]):
            k=rnd(i+side*31)*56
            curl([(59,172+k*.59,56),(80+k*.11,168+k*.72,49),
                  (87+k*.118,139+k,9),(96-i*.86,128+k,-38),(67,172+k,-83),(26,218,-51)],
                 [.02,.21,.31,.23,.14,.03],shade=BROWN,m=32,n=4,seed=i*1.31)
    # High knot. No sphere silhouettes: the coils turn over the hair pin.
    for i in range((18,14,10)[s.lod]):
        a=tau*i/(18,14,10)[s.lod]
        def pt(t,y,r,off):return (r*sin(a+t),y,-41-off+cos(a+t)*r*1.16)
        lock(s,[pt(-.82,220,23,0),pt(-.52,255,36,0),pt(-.23,287,38,2),
                pt(0,305,31,8),pt(.24,310,23,24),pt(.51,297,19,44),pt(.79,264,17,49)],
             [3,10,11+1.7*sin(5*a),12,10,9,1.35],shade=RAISIN,m=35,n=10,guide=xyz(cos(a),0,-sin(a)),seed=i)

def lengths(s):
    # The half-up style fans out from a narrow gather, with a second layer
    # coming out from behind the ears. The wind is continuous at the pin.
    def cascade(t,layer):
        d=1-t*t
        b=1 if layer==1 else 0
        l=-530-101*b-143*d+42*sin(7*t+1.51*layer)
        z=-186-26*d-13*b
        return [(23*t,274,-59),(34*t,242,-91-7*d),
                ((61-26*b)*t,177,-105-15*d-15*b),
                ((78-30*b)*t,83,-119-26*d-12*b),
                ((87-23*b)*t,-56,lerp(z+22,-146,t*t)-9*b),
                (96*t-19*sin(t*3+layer),-199,z),
                (89*t+14*sin(t*5+layer),-343,z-13-11*sin(6*t+1)),
                (79*t+26*sin(4*t+.5*layer),-477+23*t,z-32),
                (94*t+12*cos(9*t+layer),(l-431)*.5,z-24-15*cos(t*9)),
                (72*t+13*sin(7*t+layer),l,z-50)]
    for layer in range(2):
        def core(u,v):
            t=u*2-1
            x,y,z=bez(cascade(t,layer),v)
            return x,y,z+5+7*sin(13*t+v*3)*wave(v)+32*smooth(.78,1,v)
        s.patch(s.n(44),s.n(63),core,PITCH,HAIR,uv=lambda u,v:(u*4,v*3.8))
        count=[20,13,9][s.lod]
        for i in range(count):
            t=i/(count-1)*2-1
            j=i+31*layer
            c=rnd(j+53.5)
            path=cascade(t,layer)
            pts=[(x+15*wave(k/9)*sin(k*1.46+j*4)+23*sin(j*.7)*(k/9)**4,
                  y+75*sin(j*3.67)*(k/9)**5,z-8*sin(j*.8+k*.97)*wave(k/9)-c*11+7)
                 for k,(x,y,z) in enumerate(path)]
            lock(s,pts,[5,7,8,9,13.6,13.6,10+6*c,9.3,5.8,.031],
                 shade=dye(0x191922,0x322d32,c),m=68,n=13,seed=j,twist=.84*sin(j+.5))
        for j in range([89,32,5][s.lod]):
            t=-1+2*rnd(j*54+4)
            path=cascade(t,layer)
            c=rnd(j*5+2)
            w=.07+.82*rnd(j+75)**2
            def ribbon(u,v):
                x,y,z=bez(path,v)
                k=j*4.82+12*v
                x+=(12*sin(k)+22*sin(7*v-j))*wave(v)+27*sin(j*1.67)*v**3
                z-=wave(v)*18+sin(14*v+j*5)*13*wave(v)
                y+=sin(j*7.89)*91*v**4
                return x+w*(u-.5)*wave(v)**.48,y,z
            s.patch(1,s.n(46,14),ribbon,dye(0x141318,0x555059,c),HAIR,uv=lambda u,v:(u*w*.026,v*4))
    for j in range([41,20,6][s.lod]):
        sign=(-1)**j
        t=sign*(.73+rnd(j)*.24 if j%5 else rnd(j)*.8)
        l=-526+113*sin(2.11*j)
        z=-183-21*cos(5.31*j)
        w=.41+4.3*rnd(j*41)**2
        pos=[(61*t,158,-34),(77*t,78,-58),(81*t,-49,-99),(113*t,-157,z+17),
             (119*t+17*sin(.81*j),-290,z-24),(91*t+31*sin(j),-382,z-22),
             (109*t+27*sin(j),l,z-63)]
        lock(s,pos,[3,4.5,w*2,w,w*.84,w*.45,.012],shade=RAISIN,m=46,n=7,seed=j)


    # Two dyed silk ties thread through the jade pin, curl around the
    # gathered hair, and separate into tails of unequal length.
    for side in SIDES:
        curve=[(6,260,-62),(19,251,-96),(39,216,-131),(54,147,-158),
               (72,59,-183),(67,-31,-229),(48,-135,-267),
               (43,-228,-280),(61,-311,-299),(83,-398,-306),(105,-461,-315)]
        def ribbon(u,v,h=0):
            x,y,z=bez(curve,v)
            t=u*2-1
            a=.24+sin(v*7+side*.7)*.57+side*.67*v
            r=10.3+2.71*wave(v)
            return xyz(side*(x+t*r*cos(a)+9*sin(10*v)*v),y+side*88*v*v+11*t*v**5,
                       z+t*r*sin(a)-2.7*wave(u)-h)
        s.patch(s.n(9),s.n(78),ribbon,lambda u,v:dye(0x126768,0x6ac7bf,.49+.33*wave(u)+.158*sin(17*v)),LEAF,side<0)
        for u in [0,1]:
            s.wire([ribbon(u,i/44,.06) for i in range(45)],.56,0xe1cca2,LEAF,6,69)
        for k in range(3):
            s.wire([ribbon(i/10,.912+.034*k,.08) for i in range(11)],.71,0xd5bc89,LEAF,5,11)

def crown(s):
    # Chased metal headband, jade ruyi scroll and a gilt double-ended pin.
    def circ(a,r,y):return xyz(r*sin(a),y,-43+1.18*r*cos(a))
    for y,r,w,c in [(252,43,4.6,BRONZE),(252,47,1.08,GILT),(257,45,2.3,PALLADIUM),
                    (262,44,2,BRONZE),(265,44,1.7,GILT)]:
        s.wire([circ(i*tau/28,r,y+1.5*sin(i*pi/2)) for i in range(29)],w,c,BRASS,10,62,True)
    for j in range(10):
        a=tau*j/10
        rise=9+7*(.5+.5*cos(2*a))
        for sign in SIDES:
            pts=[circ(a+sign*da,rr,yy) for da,rr,yy in
                 [(.396,46,251),(.308,49,264),(.128,51,267+rise*.21),
                  (.158,54,267+rise*.55),(.066,56,267+rise*.87),(0,54,267+rise)]]
            s.horn([(*p,w) for p,w in zip(pts,[2.41,2,2.4,1.85,1.31,.2])],
                   lambda u,v:dye(BRONZE,PALLADIUM,.7*v+.3*wave(u)),BRASS,9,24)
        p=circ(a,52,268+rise*.3)
        axes=(xyz(cos(a),0,-sin(a)),Y,xyz(sin(a),0,cos(a)))
        s.oval(p,(4.74,6.85,4.4),0x347169,JADE,14,10,axes)
        s.oval(p+axes[2]*2,(3.4,6,3.54),JADESTONE,JADE,13,9,axes)
        s.oval(circ(a,49,255),(2.41,2.41,2.41),PALLADIUM,BRASS,12,7)
    for r,z,col in [(15,26,BRONZE),(13.8,28,PALLADIUM),(9.4,29,JADESTONE)]:
        pts=[(r*sin(t),267+r*cos(t),z) for i in range(29) for t in [tau*i/28]]
        s.wire(pts,3.03 if z==29 else 1.36,col,JADE if z==29 else BRASS,9,52,True)
    for j in range(5):
        a=j*tau/5
        def pt(v,r):return (r*sin(a+v),267+r*cos(a+v),30.8)
        s.horn([(*pt(v,r),w) for v,r,w in [(-.88,10,.1),(-.64,6,1.3),(0,2.15,2.22),(.52,4.9,1.45),(.19,6,.2)]],JADESTONE,JADE,9,13)
    s.horn([(-103,258,-41,.1),(-72,258,-41,1.6),(28,258,-41,2.07),(100,258,-41,1.8),(112,258,-41,.15)],GILT,BRASS,12,32,Y)
    for i in SIDES:
        s.oval((i*90,258,-41),(8,4.86,4.2),JADESTONE,JADE)
        for j in range(6):
            a=tau*j/6
            s.horn([(i*77,258,-41,1.6),(i*91,258+7*cos(a),-41+7*sin(a),.91),
                    (i*103,258,-41,.33)],PALLADIUM,BRASS,7,13,Y)
        s.oval((i*79,258,-41),(3,4,4),GILT,BRASS)
