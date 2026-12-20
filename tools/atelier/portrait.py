"""The jade swordsman's head. Landmarks in millimetres, Y up, looking +Z.
The two lids have matching topology in both poses, independently of the eye.
No projected portrait or transparent face card is needed.
"""
from sculpt import *

# Horizontal contour sections of the skull, from gnathion to vertex.
FORM=[
 (3,1.8,60,55),(5,14.5,71.1,40),(10,24.6,81.7,18),(17,33.6,86.2,-4),(27,42.1,87.3,-25),
 (39,51.3,85.6,-40),(53,58.2,86.6,-50),(71,64,87.1,-60),(94,69,86.4,-73.6),
 (105,71.4,86.5,-81),(122,72.4,85,-89),(141,74.8,87.7,-94),(156,75.3,88.2,-96.8),
 (177,74,85,-96),(194,70,79,-92),(212,61,64,-81),(227,46,43,-61),
 (237,27,21,-36),(241,.4,-6,-7)]
CREAM=0xffe5d6
def lip(x):return 51.65+.72*bell((x-7.6)/4.56)-.29*(x/23)**2+.52*bell((x-22)/2.85)
# Eye corners sit on the wet line of the lid. Keep the upper lid
# asymmetric, with its apex shifted slightly towards the inner corner.
EYE=[(17.45,118.08,118.08),(19,120.43,118.27),(22,123.45,118.59),
     (26,126.07,118.11),(31,127.08,117.94),(35,127.23,118.02),
     (40,126.62,118.57),(44,124.78,119.77),(46.6,123.39,121.16),
     (47.94,122.16,122.16)]
def eyeline(x):return 120.25+.116*(x-28)
def spread(u):return wave(u)**.75
def foldline(x):return sections(EYE,x)[0]
def browline(x):
    return 133.9+.167*(x-13)+.81*bell((x-47)/11)-1.84*bell((x-63)/6)
def relief(x,y):
    a=abs(x)
    def g(u,v,w,h):return bell((a-u)/w)*bell((y-v)/h)
    # Planes of the temples, malar pad, mouth and chin.
    d=5.39*g(44,95,22,25)-.96*g(55,68,14,24)+2.1*g(28,77,21,19)
    d-=.59*g(62,131,14,18)
    d+=2.04*g(0,23,24,11)-1.19*g(0,39,18.7,5.5)
    d+=1.65*g(0,55,25,13.8)-1.59*g(24,52.3,4.82,3.27)
    # Lip vermilion, philtrum and orbicularis oris.
    h=y-lip(a)
    d+=3.24*bell(a/16.8)*bell((h-2.87-.91*bell((a-5.6)/3.57))/3.85)+3.83*bell(a/15.1)*bell((h+3.74)/4.71)
    d-=1.21*bell(a/18)*bell(h/1.28)
    d+=.78*g(3.27,64,2.7,7.1)-.46*g(0,64,2.4,6.9)
    # Nose. Bridge tapers into a defined tip, columella and alar furrow.
    d+=13.08*g(0,101,10.61,33.3)+8.11*g(0,83.1,10.48,13.64)-1.63*g(0,126,12.7,10.84)
    d+=4.09*g(0,76.3,5.31,6.72)+6.73*g(11.1,79.8,6.18,7.62)
    d-=2.59*g(8.94,74.14,3.84,2.23)+1.25*g(16.72,77.2,2.46,5.33)
    d-=.82*g(18.64,68.9,3.71,6.14)
    # Bony ridge, inner orbit and lower lid fat pad.
    d+=3.26*g(34,browline(a)+1.06,25,9.62)
    d-=5.63*g(32,124,22.9,12.21)+1.78*g(19,120,9,11)
    d+=3.59*g(33,eyeline(a),14.3,9.42)+1.36*g(34,eyeline(a)-8.58,17.4,4.84)
    d-=.81*g(34,foldline(a)+2.77,18.5,1.37)
    return d
def skull(a,y):
    r,z,b=sections(FORM,y)
    mid=(z+b)*.5;c=cos(a);x=r*sin(a)
    front=lerp(.71,.94,smooth(122,188,y))
    # Broader cheek plane meets the jaw at the angle of the mandible.
    return xyz(x,y,mid+((z-mid)*abs(c)**front+relief(x,y)*smooth(.06,.55,c) if c>=0 else (b-mid)*abs(c)**.9))
def point(x,y,d=0):
    w,_,_=sections(FORM,y)
    return skull(math.asin(clamp(x/w,-1,1)),y)+Z*d
def flush(x,y,z):
    a=abs(x)
    def g(u,v,w,h):return bell((a-u)/w)*bell((y-v)/h)
    c=dye(0xffddcd,CREAM,smooth(1,80,z)*(.92+.08*smooth(8,75,y)))
    c=dye(c,0xae645d,.46*g(32,126,26,14)+.15*g(56,106,26,19)+.17*g(0,77,18,12))
    c=dye(c,0xd27968,.24*g(38,94,24,17)+.17*g(2,63,16,12)+.15*g(3,22,18,11))
    c=dye(c,0x5c3038,.44*g(32,foldline(a)+3.3,17,1.55)+.88*g(9.1,74.33,4.47,1.89))
    c=dye(c,0x964949,.27*g(15.5,77.8,2.46,5.68)+.14*g(29,102,8,15))
    h=y-lip(a)
    c=dye(c,dye(0xdf8478,0xb45a58,smooth(-2,2,h)),(1-smooth(14,25,a))*(1-smooth(3,7.3,abs(h))))
    c=dye(c,0x682c35,(1-smooth(18,24,a))*bell(h/1.4))
    c=dye(c,0x894c43,.22*g(32,browline(a),27,5.8)+.13*g(48,165,21,14))
    return val(c,1-.28*smooth(152,202,y)-.085*smooth(51,73,a))
def nape(a,y):
    # The sternal heads rise on either side of the larynx.
    shape=[(-93,64,66,-74),(-60,47,50,-55),(-23,44.3,45,-48),
           (0,42.3,42,-48),(22,44.1,44,-49),(47,46,46,-51)]
    r,z,b=sections(shape,y);h=cos(a)
    depth=3.6*bell((y+11)/14)*bell(a/.32)+3.15*bell((abs(a)-.87-y*.011)/.24)
    return xyz(r*sin(a),y,(z+b)*.5+(z-b)*h*.5+depth*max(h,0))

def face(s):
    # One continuous surface from the clavicles up over the underside of
    # the jaw and the lips to the crown. The chin curves back into the
    # throat, the same rings meet the ramus higher below each ear.
    lower={}
    def p(u,v):
        t=u*2-1
        a=pi*(t*.486+t**3*.514)
        side=smooth(.07,1.91,abs(a))
        rear=smooth(1.55,2.9,abs(a))
        margin=17+39*side+12*rear
        if v<.245:
            if u not in lower:
                curve=skull(a,margin-8)
                jaw=curve.lerp(nape(a,14),.27+.17*rear)
                jaw.y=5.1+32.2*side+10*rear
                jaw.z-=1.52*(1-side)
                jaw.x*=1+.048*side
                tuck=nape(a,2.93+16.6*side+10.69*rear)
                under=jaw.lerp(tuck,.58)
                under.y=4.16+24.6*side+11.4*rear
                under.z-=1.7*side
                lower[u]=[nape(a,-92),nape(a,-65),nape(a,-38),nape(a,-14+17*side),
                          tuck,under,jaw,curve,skull(a,margin),skull(a,margin+7)]
            return xyz(*bez(lower[u],v/.245*8/9))
        w=(v-.245)/.755
        # Allocate more rings to the face and in particular the mouth.
        y=margin+(241-margin)*(w*.63+w**3*.37)
        return skull(a,y)
    def tint(u,v):
        pt=p(u,v)
        head=dye(0xf6cfc1,flush(*pt),smooth(-1,41,pt.z))
        return dye(0xe6af98,head,smooth(-91,-27,pt.y))
    n,m=s.n(214),s.n(233)
    s.patch(n,m,p,tint,IVORY,uv=lambda u,v:(u*3,v*2))
    # Relax the underside of the chin and the neck over a physical distance,
    # without touching the lips or the surface used to register the eyes.
    grid=np.array(s.p).reshape(m+1,n+1,3)
    area=grid[:,:n]
    x,y,z=area.transpose(2,0,1)
    def ramp(a,b,x):
        t=np.clip((x-a)/(b-a),0,1)
        return t*t*(3-2*t)
    strength=ramp(-76,-34,y)*ramp(80,29,y)*ramp(91,47,z)
    strength=np.maximum(strength,.11*ramp(22,4,y)*ramp(-58,-15,y))
    strength[[0,-1],:]=0
    k=strength[...,None]
    for _ in range(max(3,int(98*(m/233)**2))):
        a=area.copy()
        a[1:-1]=.5*(area[2:]+area[:-2])
        b=.5*(np.roll(area,1,axis=1)+np.roll(area,-1,axis=1))
        area+=k*(.609*a+.214*b-.823*area)
    grid[:,-1]=grid[:,0]
    # Detect fold-over before baking any of the three mesh levels.
    if np.max(np.abs(area[1:,:,1]-area[:-1,:,1]))>10*233/m:
        raise ValueError('Unexpected jump in the mandibular rings')
    s.p=list(map(tuple,grid.reshape(-1,3)))
    start=s.bookmark()
    # The helix rolls back into the head. Its size falls away towards
    # the lobe. Sculpt the tragus and the fork as folds of the pinna.
    def pinna(u,v,paint=False):
        r=v*1.158
        k=u*tau
        a=r*cos(k);b=r*sin(k)
        def g(x,y,w,h):return bell((a-x)/w)*bell((b-y)/h)
        fold=bell((r-.88)/.138)*smooth(-.92,-.38,b)
        fork=g(.4-.76*(b+.03)**2,.01,.193,.54)
        ridge=g(.11-.57*b,.44,.17,.226)+g(.061+.59*b,.51,.19,.217)
        tragus=g(-.69,-.137,.273,.179)+.81*g(-.019,-.393,.297,.139)
        basin=g(-.32,-.11,.29,.229)
        lobe=g(.0,-.72,.49,.317)
        if paint:
            shade=.474+.24*a-.172*b+.38*fold-.51*basin
            shade+=.33*fork+.26*ridge+.34*tragus+.39*lobe-.37*smooth(1.,1.1,r)
            return dye(0xb46762,0xffd5c4,clamp(shade))
        z=-3.4-(16.71+2.7*b-3.6*lobe)*a-5.9*b
        h=105.6+b*28.74+.91*a
        w=72.03+3.92*a+2.13*b+1.96*wave(v)+6.33*fold+4.16*fork+2.74*ridge
        w+=6.34*tragus+5.91*lobe-1.39*basin+1.38*(1-smooth(.5,.94,r))-12.6*smooth(.93,1.14,r)
        return xyz(70+(w-70)*.86,106+(h-106)*.91,z*.84-6.1)
    s.patch(s.n(84,37),s.n(39,15),pinna,lambda u,v:pinna(u,v,True),IVORY,True)
    s.reflect(start)
def widths(u):
    return EYE[0][0]+(EYE[-1][0]-EYE[0][0])*u,spread(u)
def eye(u,v):
    x,e=widths(u)
    top,bottom=sections(EYE,x)
    y=lerp(bottom,top,v)
    dome=bell((x-32.29)/7.2)*bell((y-123.4)/6.9)
    return point(x,y,.42+e*(1.18+.53*wave(v))+.77*dome)
def ocular(s):
    # Retain wet margins at the caruncle. No baked shadows under the
    # eyelashes: those follow the movement of the upper lid in real time.
    mark=s.bookmark()
    s.patch(s.n(64,31),s.n(26,12),eye,0xc6a795,GLAZE)
    s.reflect(mark)
def lids(s,shut):
    mark=s.bookmark()
    for top in [True,False]:
        def rim(u):
            p=eye(u,lerp(int(top),.234 if top else .282,shut))
            p.z+=shut*spread(u)*(.74 if top else .47)
            return p
        def edge(u,v):
            p=rim(u)
            x,r=widths(u)
            y=lerp(*sections(EYE,x),.5)+(1 if top else -1)*(12.4 if top else 11.2)*r
            # Keep the moving lid on the curved path of the globe.
            meet=lerp(p.y,y,v)
            base=point(x,meet)
            z=point(x,p.y).z
            d=(p.z-z+.23)*(1-smooth(.11,.89,v))
            if top:d+=shut*r*.49*bell((v-.31)/.36)
            if top:d+=r*(.46*bell((v-.176)/.22)-.31*bell((v-.48)/.145))*(1-shut*.78)
            else:d+=r*(.215*bell((v-.24)/.193)-.15*bell((v-.67)/.19))
            base.z+=d+.16-v**7*.47
            return base
        def shade(u,v):return flush(*edge(u,v))
        s.patch(s.n(62,26),s.n(15,8),edge,shade,IVORY,not top)
        def eyeliner(u,v):
            p=rim(u)
            r=spread(u)
            h=(.27+.76*u)*r**.68*(1+shut*.49)
            p.y+=(1 if top else -1)*v*h*(1 if top else .33)
            p.z+=.31+.45*v*r
            return p
        s.patch(s.n(59,26),2,eyeliner,0x29171b if top else 0xc48778,HAIR,not top)
        n=[47,29,11][s.lod] if top else [20,11,3][s.lod]
        for j in range(n):
            u=.084+.91*(j+.17*rnd(j))/n
            base=eyeliner(u,.53)
            length=(2.14+1.86*rnd(j+8))*wave(u)**.46*(1 if top else .55)
            tip=xyz(.75*u,.46-1.14*shut if top else -.53,.85)*length
            mid=base+tip*.56-Y*.37
            width=.137 if top else .062
            s.horn([(*base,width),(*mid,width*.7),(*(base+tip),.009)],0x2b1818 if top else 0x844936,HAIR,4,4)
    s.reflect(mark)
def brows(s):
    # Separate warm root shadow, tapered mass and crossing individual hairs.
    for side in SIDES:
        def p(u,v):
            x=11.2+49.7*u
            w=(2.21-.63*u)*wave(u**.774)**.432
            y=browline(x)+w*(v*2-1)+side*(u-.24)*.51
            return point(x*side,y,.42+.54*wave(v)*wave(u))
        count=[150,60,12][s.lod]
        for i in range(count):
            u=.89*(i+rnd(i))/count;v=rnd(i+3)

            a=p(u,.94*v-.033);b=p(u+.052,v+.34*(1-u)-.1);c=p(u+.103,v+.88*(1-u)-.29)
            w=(.039+.057*rnd(i*81))*(1+.31*s.lod)
            s.horn([(*(a+Z*.43),w*.52),(*(b+Z*.9),w),(*(c+Z*1.12),.009)],0x231819 if i%4 else 0x453031,HAIR,4,4)

def assemble(f):
    from coiffure import hair,lengths,crown
    # Small asymmetries preserve alignment among the lids, globe and brow.
    def metric(fn):
        def build(s):
            fn(s)
            def pose(x,y,z):
                side=x/57
                x+=.58*bell((y-28)/29)*bell(x/31)
                # Lift the outer canthus by less than a millimetre.
                y+=.69*bell((abs(x)-46)/14)*bell((y-123)/19)*smooth(29,56,z)
                y+=(.72+.24*side)*bell((abs(x)-21)/9.4)*bell((y-52)/11)*smooth(48,77,z)
                y+=side*(.84*bell((y-139)/38)-.71*bell((y-46)/27))
                z+=.88*side*bell((y-112)/78)
                # A slightly shorter lower third and a lower crown. Apply
                # once to the entire rig so the lids still fit the globe.
                y=8.1+.948*y
                knot=smooth(221,272,y)
                x*=1-.19*knot
                return x*.001,y*.001,z*.001
            from complexion import uv_face
            if fn in (ocular,face) or fn.__name__=='<lambda>':
                for i,(x,y,z) in enumerate(s.p):
                    if s.kind[i]!=HAIR:s.uv[i]=uv_face(x,y)
            s.transform((0,0),pose)
        return build
    for name,fn,d in [('visage',face,0),('eye',ocular,0),
            ('lid',lambda s:lids(s,0),0),('shut',lambda s:lids(s,1),0),
            ('brow',brows,0),('fringe',hair,19),('lengths',lengths,28),('coronet',crown,8)]:
        f.part(name,metric(fn),d*.001,9)
    from complexion import shade_skin
    shade_skin(f)
    head=f.link(label='Crown pivot')
    for k in ['visage','eye','brow','fringe','coronet']:f.link(k,head)
    blink=f.link('lid',head)
    blink.shape_key_add(name='Rest')
    key=blink.shape_key_add(name='Blink')
    for j,v in enumerate(f.meshes['shut'].vertices):key.data[j].co=v.co
    for frame,t in [(1,0),(60,0),(63,1),(68,0),(121,0)]:
        key.value=t;key.keyframe_insert(data_path='value',frame=frame)
    f.motion(f.link('lengths',head),0,.088,0,2)
    f.motion(head,1,.22)
    f.save((0,.118,0),(.26,.152,1.016),.51)
