"""Original layered travel hanfu. The collar wraps the nape; outside panels
and two stole ends attach independently below the silken belt."""
from tailor import *

CHEST=[(-76,160,123,0),(2,158,115,3),(84,145,108,4),(157,147,107,4),
       (240,161,114,4),(322,185,126,8),(397,204,120,7),
       (437,212,106,2),(455,203,102,-2),(473,169,93,-2),
       (496,107,78,2),(512,74,65,5),(542,59,55,10),(560,55,50,9)]
def chest(a,y,h=0):
    x,r,z=sections(CHEST,y)
    t=sin(a);c=cos(a)
    # Tension lines from waist to opposite shoulder; compressed at the belt.
    q=a*6.1-y*.015
    folds=sin(2*q+1.4*sin(a*5+y*.041))+1.1*sin(q+.26)+.56*sin(3.63*q)
    f=bell((y-198)/84)*sin(y*.116-5.82*a+1.3*sin(a*7))
    d=(1.91*folds+3.74*f)*smooth(72,158,y)*(1-smooth(404,526,y))
    d+=4.1*bell((abs(t)-.49)/.31)*bell((y-347)/73)
    return xyz((x+h+d)*t,y,z+(r+h+d)*c)
def tunic(s):
    fabric(s,134,87,lambda u,v:chest((u-.5)*tau,lerp(-24,484,v)),ECRU,
           lambda u,v:(.46+(u-.5)*2.61,.03+v*.93),
           lambda u,v:val(0xffffff,1-.23*smooth(.86,1,v)-.2*(1-smooth(.156,.312,v))))
    def neck(u,v):
        a=(u-.5)*tau
        y=lerp(417,551-73*max(0.,cos(a))**6,v)
        w,r,z=sections(CHEST,y)
        return xyz((w+3.5)*sin(a),y,z+(r+4+4*wave(v))*cos(a))
    fabric(s,95,23,neck,ECRU,lambda u,v:(2.1*u,.16+.24*v),lambda u,v:dye(0xfcffff,0x416775,smooth(.1,.82,v)))
    def band(u,v):
        a=(u-.5)*tau
        p=neck(u,.78+.22*v)
        return p+xyz(2.8*sin(a),2.7*wave(v),6.3*cos(a))
    s.patch(s.n(82),s.n(8),band,0xe6d0a9,LEAF)
    cord(s,lambda u:band(u,1),1.6,PALE,n=48,loop=True)
    # A high folded inset bridges the inner corners of the crossing collar.
    def inner(u,v):
        a=(u-.5)*(.116+.33*v)
        h=lerp(400,485+10*abs(2*u-1),v)
        return chest(a,h,8.1+4*v+1.7*wave(u))
    s.patch(s.n(34),s.n(26),inner,0xffeed1,LEAF)
    cord(s,lambda t:inner(t,1),1.7,BONE,LEAF,n=14)
    # Right-closing collar. Terminate the underlap below the crossing.
    for side in SIDES:
        def route(u,t,k=0):
            p=sections([(0,133,-1.44,.233,0),(.24,222,-.616,.213,0),
                (.53,365,.049,.176,0),(.74,450,.345,.192,-2.85),
                (.81,489,.49,.209,-7),(.86,519,.874,.17,-12.8),
                (.91,531,1.77,.05,-15),(1,536,3.145,0,-14.3)],t)
            y,a,da,dy=p
            # The right lapel overlaps its partner all the way through the waist.
            z=(u-.5)*2+k
            a+=z*da
            offset=12+(4.31*side+3.4)*(1-smooth(.68,.84,t))+2.3*wave(u)+8.4*smooth(.66,.81,t)-12.7*smooth(.87,1.,t)
            return chest(side*a,y+z*dy,offset)
        def edge(u,v,k=0):
            return route(u,lerp(.543-.023*u if side<0 else 0,1,v),k)
        def lining(u,v):
            x=2*u-1
            return edge(.5+.148*x,v,-1.242)
        s.patch(s.n(9),s.n(89),lining,0xfff8e6,LEAF,side<0)
        fabric(s,16,91,edge,INDIGO,lambda u,v:(.26*u,2.42*v),flip=side<0)
        fabric(s,6,81,lambda u,v:edge(.776+.22*u,v)+Z*.83,SCROLL,lambda u,v:(.088*u,2.95*v),flip=side<0)
        for u,w,col in [(0,1.33,NEPHRITE),(.072,.68,PALE),(.78,.91,GOLD),(1,1.32,PALE)]:
            cord(s,lambda t:edge(u,t),w,col,n=63)
        # Couched double-wave thread on the outer lapel. Keep both strands
        # on the deformed strip so the crossing follows the actor's chest.
        if not s.lod:
            for sign in (-1,1):
                cord(s,lambda t:edge(.882+sign*.072*sin(t*54),t)+Z*1.62,
                     .46,PALE if sign>0 else GOLD,n=112,a=.047,b=.962,facets=6)
        cord(s,lambda t:lining(0,t),1.08,BONE,IVORY,n=44)
        def border(u,v):
            a=.992-.19*sin(pi*v)-.356*v**4
            th=lerp(a,pi+.024,u)
            y=lerp(96,498-18*abs(sin(th)),v)
            return th,y
        def robe(u,v):
            a,y=border(u,v)
            d=a*6.69+.43*sin(v*9+u*2)+.7*v
            vol=15+8.9*wave(v)+5.6*sin(d*1.67)+2.9*sin(d*3.24)+6*bell((v-.26)/.117)*sin(13.71*u+24*v)
            return chest(side*a,y,vol)
        fabric(s,73,61,robe,ECRU,lambda u,v:(.1+u*1.12,.42+v*.67),flip=side<0)
        # Raised piping and the side seam of the outer coat.
        def folded(u,v):
            a,y=border(.012+.056*u,v)
            p=robe(.012+.056*u,v)
            return p+xyz(side*sin(a),.24,cos(a))*(4.2+5.4*wave(u))
        fabric(s,8,58,folded,ECRU,lambda u,v:(.26+.095*u,.43+v*.74),flip=side<0)
        for u,w,c in [(0,1.38,NEPHRITE),(.19,.72,PALE),(.96,.92,GOLD)]:
            cord(s,lambda t:folded(u,t),w,c,n=48)
        # Fold from the drop shoulder into the back of the neckline.
        def bridge(u,v):
            p=robe(u,1)
            a=border(u,1)[0]
            q=chest(side*(.76+(pi-.76)*u),524-13*sin(a),8)
            return p.lerp(q,v)+xyz(side*sin(a)*4,9,cos(a)*3)*wave(v)
        fabric(s,63,16,bridge,ECRU,lambda u,v:(u,.68+.16*v),flip=side<0)
        cord(s,lambda t:bridge(t,1),1.31,GOLD,n=41)

def waist(s):
    def at(a,y,h=0):
        return xyz((169+h-3*bell((y-86)/37))*sin(a),y,5+(137+h-3*bell((y-87)/28))*cos(a))
    def h(u,v):
        a=u*tau
        return at(a,34+118*v+8.4*cos(2*a)+5*cos(a)*v,3)
    fabric(s,124,23,h,INDIGO,lambda u,v:(u*3.37,v*.39))
    for k in range(3):
        def wrap(u,v):
            a=u*tau
            y=36+63*v+k*28+(1 if k==1 else -1)*12*sin(a+1.37*k)+6*cos(a*2)
            return at(a,y,8+2.44*k+4.6*wave(v))
        fabric(s,112,14,wrap,INDIGO,lambda u,v:(u*2.73,v*.25+k*.31))
        for v in [0,1]:
            cord(s,lambda u:wrap(u,v),1.24,GOLD,n=73,loop=True)
    for a in [0,pi]:
        ax=xyz(cos(a),0,-sin(a));az=xyz(sin(a),0,cos(a))
        def pin(x,y,z):return at(a,94,25)+x*ax+y*Y+z*az
        for sign in SIDES:
            for side in SIDES:
                pts=[(20,7,7,5),(40,24,4,3.4),(59,15,1,2.28),(66,6,-6,2.11),
                     (52,2,-1,2.65),(48,11,2,1.36),(52,9,3,.08)]
                s.horn([(*pin(sign*x,side*y,z),r) for x,y,z,r in pts],GOLD,BRASS,10,25)
            s.oval(pin(sign*46,0,0),(8,8,7),MOSS,JADE,15,9)
        inro(s,pin(0,0,6),1.13,ax,Y,az,False)
    for i in range(16):
        a=tau*i/16
        if i%8==0:continue
        p=at(a,93+12*sin(a*2),18)
        s.oval(p,(5.4,5.4,5.4),GOLD,BRASS,12,8)
    for side in SIDES:
        for j in range(2):
            def knots(t):return at(side*(.32+1.78*t),95-126*wave(t)-j*13+21*t,16+27*wave(t))
            cord(s,knots,1.82 if not j else 1.36,OXIDE if not j else GOLD,n=39)
def pendant(s):
    inro(s,xyz(0,0,0),.885)
    for i in range(3):
        x=(i-1)*11;y=75+25*wave(.5*i)
        cord(s,lambda t:xyz(x*t,-40-y*t,5+13*t),1.77,GOLD,n=15)
        for k in range(3):s.oval((x,-40-y+7*k,18),(4,6,4),GOLD if k!=1 else MOSS,JADE if k==1 else BRASS,11,8)
        for j in range((15,8,4)[s.lod]):
            h=-40-y
            a=tau*j/15
            s.horn([(x,h,18,1),(x+cos(a)*4,h-11,23+4*sin(a),1.73),
                    (x+cos(a)*5.6,h-53,26+sin(a)*5,1.2),(x+cos(a)*6,h-84-rnd(j)*7,29+sin(a)*6,.32)],
                    GOLD if j==0 else TURQ if j%3 else MOSS,HAIR,5,11)


def skirt(s):
    # Full pleated inner skirt. Vents start above the thigh. Split the
    # outside layers so the pleats can open under ram air independently.
    for k in range(2):
        def p(u,v,side):
            a=(u-.5)*tau
            theta=a+.17*wave(v)*sin(a*3.2)-.021
            spread=.028+v**1.29*(.32-.18*k)
            t=theta+side*spread
            q=t*8.68+2.66*v+sin(theta*4)
            r=(3+8*v)*(sin(1.44*q)+.66*sin(2.22*q+2.1))
            x=139+93*v+36*k*v+11*wave(v)+r
            y=1047-v*(877-91*k+24*cos(a*3.33)+32*sin(4*a)*v)
            z=105+139*v+29*k*v+15*wave(v)+r
            return xyz(x*sin(t),y,z*cos(t)-31*v*v)
        # Separate domains at the vent. No quad may span a moving slit.
        for j in range(2):
            fabric(s,71,66,lambda u,v:p(.5*(j+u),v,j*2-1),INDIGO if k else SCROLL,
                   lambda u,v:(u*1.34,1-v),flip=True)
            cord(s,lambda t:p(.5*(j+t),1,j*2-1),1.91,GOLD,n=51)
    def apron(u,v):
        t=2*u-1
        a=t*(.903-.151*v)-.025+.043*sin(v*5)
        x=(155+161*v)*sin(a)
        y=1052-v*(816+50*t)+11*sin(a*7)*v*v
        z=(146+169*v+6*wave(v)+6*sin(u*21+3.6*v))*cos(a)
        return xyz(x,y,z)
    fabric(s,51,79,apron,TURQUOISE,lambda u,v:(.064+.872*u,1.048-1.077*v),flip=True)
    for u in [0,.034,.974,1]:cord(s,lambda v:apron(u,v),2 if u in [0,1] else .82,GOLD,n=43)
    for v in [1,.983]:cord(s,lambda u:apron(u,v),1.49,GOLD,n=33)
def mantle(s):
    # Continuous celadon back, split into two animated side falls.
    for side in SIDES:
        def p(u,v):
            start=.853+.052*v+.056*wave(v)
            a=side*lerp(start,pi+.041-.075*v,u)
            a+=.069*sin(u*9+v*5)*v
            k=9.38*a+.97*sin(v*4.8+3.47*a)+2.55*v
            r=(7+15*v)*(.73*sin(k)+.54*cos(1.84*k)+.21*sin(3.21*k))
            x=158+216*v+13*wave(v)+r
            y=1047-v*(863+47*wave(.86*u)+27*sin(a*3.1)+21*sin(13.4*a)*v)
            z=126+197*v+21*wave(v)+r
            return xyz(x*sin(a),y,z*cos(a)-72*v*v)
        fabric(s,85,77,p,ECRU,lambda u,v:(.016+.96*u,1.61-1.56*v),lambda u,v:dye(0xffffff,0x71b2c5,.74*smooth(.24,1,v)),flip=side>0)
        def hem(u,v):return p(u,.923+.073*v)+xyz(side*3,-.5,-2.9)
        fabric(s,85,9,hem,SCROLL,lambda u,v:(1.76*u,.194*v),flip=side>0)
        for u in [0,.037,.969,1]:
            cord(s,lambda v:p(u,v),1.91 if u in [0,1] else .78,GOLD,n=46)
        for v in [.918,.943,.982,1]:cord(s,lambda u:p(u,v),1.97 if v==1 else 1.19,GOLD,n=67)
        # Contrasting return of the cloth is visible when the hem rolls up.
        fabric(s,83,8,lambda u,v:p(u,1-.055*v)+xyz(-side*v,2.4*v,2.21*v),
               SCROLL,lambda u,v:(u*1.28,v*.126),flip=side<0)
def stole(s):
    for side in SIDES:
        for back in [False,True]:
            def p(u,v):
                a=side*(2.857-.41*v if back else .694+.109*v)
                x=2*u-1
                a+=x*(.177-.054*v)+v*(.132*sin(4.7*v+side))
                r=167+157*v+23*wave(v)
                z=(143+181*v+27*wave(v))*cos(a)+(14*sin(u*8.6+v*5)-10*wave(v))*v
                if back:z-=6+151*v**1.65
                else:z+=23*smooth(0,.36,v)
                y=1044-v*((736 if back else 596)+79*side+54*x*side)
                return xyz(r*sin(a)+17*v*sin(10*v+side),y,z)
            fabric(s,16,58,p,INDIGO if back else SCROLL,
                   lambda u,v:(.307+.263*u,1.45-1.43*v),flip=True)
            for u in [0,.068,.932,1]:cord(s,lambda t:p(u,t),1.48 if u in [0,1] else .72,PALE,n=32)
            for v in [.969,1]:cord(s,lambda t:p(t,v),1.36,GOLD,n=12)

def leg(s,sign):
    def p(u,v):
        a=u*tau
        # Stance sits on a diagonal, but each hip still starts under
        # the belt. Ease the legs apart towards the ankles.
        r=57+5*wave(v)-6*v+(3.11*sin(9*a+2*v)+3.4*sin(17*a+v*4)+3.1*sin(38*v+sin(4*a)))*wave(v)
        stagger=-sign*123*(1-smooth(.02,1.32,v))
        return xyz(r*cos(a)-13-3*v,32-568*v,stagger+r*1.035*sin(a)+5*wave(v))
    fabric(s,56,51,p,INDIGO,lambda u,v:(u,1-v))
def boot(s):
    # Rear seam, toe box, welt, layered heel and folded cuff.
    def tube(a,t,h=0):
        w,z,r=sections([(0,48,-6,59),(.21,43,1,51),(.4,44,6,55),(.75,58,7,69),(1,64,2,71)],t)
        folds=bell((t-.24)/.22)*4.9*sin(t*35+cos(a*3))
        return xyz((w+h+folds)*sin(a),59+318*t+11*cos(a)*t*t,z+(r+h+folds)*cos(a))
    s.patch(s.n(59),s.n(39),lambda u,v:tube(tau*u,v),0x222330,HIDE)
    for t in [.097,.832,.872,.984]:cord(s,lambda u:tube(tau*u,t,1),1.8,GOLD,n=31,loop=True)
    for a in [-2.71,-.86,.86,2.71]:
        cord(s,lambda t:tube(a-.13*sin(3*t),t,1),1.72,OCHRE,n=31)
    for j in range(7):
        a=tau*j/7
        s.horn([(*tube(a+x,t,2),r) for x,t,r in [(-.43,.84,1.11),(-.13,.74,1.49),(0,.66,1.16),
                    (.17,.74,1.27),(.39,.84,1.15)]],GOLD,BRASS,6,14)
    upper=[(-73,4,51,7,5),(-65,32,61,40,38),(-38,46,69,63,46),
           (12,52,79,59,56),(66,56,56,41,35),(145,54,45,27,22),
           (178,40,49,25,21),(196,14,67,13,21),(205,.2,78,1.1,1.5)]
    s.loft(upper,0x292330,HIDE,42,34)
    for y,r,col in [(8,8,0x22191c),(19,7,0x714233),(24,3,0xc18f4c)]:
        def sole(u,v):
            a=(u-.5)*pi
            z=lerp(-70,193,.5+.5*sin(a))
            w=sections(upper,z)[0]+5.1
            return xyz((1-2*v)*w,y+r+9*smooth(122,196,z),z)
        s.patch(s.n(39),1,sole,col,HIDE)
        s.patch(s.n(39),1,lambda u,v:sole(u,v)-Y*r*2,col,HIDE,True)
        for k in [0,1]:
            s.patch(s.n(39),2,lambda u,v:sole(u,k)-Y*2*r*v,col,HIDE,k==1)
            cord(s,lambda t:sole(t,k),1.83,col,BRASS if y==24 else HIDE,n=29)
    for j in range(2):
        cord(s,lambda t:xyz(-45*cos(t*pi),45+(31-j*4)*wave(t),122+j*11+38*wave(t)),1.56,GOLD,n=18)


def add_portrait(f,parent):
    # Append an independent copy, including both the blink key and packed
    # skin texture. The full .blend opens without its source library.
    with bpy.data.libraries.load(str(OUT/'portrait.blend'),link=False) as (src,dst):
        dst.collections=['Portrait']
    col=dst.collections[0]
    f.collection.children.link(col)
    h=next(o for o in col.objects if o.type=='EMPTY' and not o.parent)
    h.parent=parent
    h.location=zup((0,.548,.018))
    h.empty_display_size=.08
    return h

def attach_body(f):
    root=f.link(label='Flight centre')
    chest=f.link(parent=root,p=(0,.981,0),rot=(0,.211,0),label='Breath')
    for k in ['tunic','waist']:f.link(k,chest)
    for k in ['skirt','mantle','stole']:f.link(k,root)
    for sign in SIDES:
        p=f.link('pendant',chest,(sign*.116,.059,.118),rot=(0,sign*.67,0))
        f.motion(p,2,.094,sign,2)
        mount=(sign,1,1)
        arm=f.link(parent=chest,p=(sign*.173,.435,0),scale=mount,rot=(.342,0,-.178*sign),label='Humerus')
        for k in ['sleeve','shoulder','drape']:f.link(k,arm)
        fore=f.link(parent=arm,p=(.085,-.301,0),rot=(-.441,0,.15),label='Radius')
        f.link('wrist',fore)
        hand=f.link('hand',fore,p=(.025,-.261,.078),rot=(-.137,0,.053))
        for i,(y,z,scale) in enumerate([(-81,32,.962),(-87,11,1.032),(-84,-10,.956),(-74,-29,.81)]):
            a=f.link('proximal',hand,(0,.001*y,.001*z),scale,((i-1.5)*.049,0,-.179-.055*i))
            b=f.link('middle',a,(0,-.039,0),rot=(0,0,-.24-i*.049))
            f.link('distal',b,(0,-.026,0),rot=(0,0,-.21-i*.046))
        leg=f.link('leadLeg' if sign>0 else 'rearLeg',root,(sign*.081,.881,sign*.123),mount)
        f.link('boot',leg,(-.014,-.881,0))
        f.motion(arm,0,.049,sign*.86)
        f.motion(fore,0,.092,sign*.83+.41)
    f.motion(chest,0,.029,0,2)
    f.motion(chest,1,.094,1.2)
    add_portrait(f,chest)
    return root
def fitted(piece,pattern):
    # Fit the outer layers together. Bone centres (elbow, wrist, fingers)
    # are held fixed. Only cloth ease varies around these axes.
    def cut(s):
        pattern(s)
        def adjust(x,y,z):
            if piece in ('tunic','waist'):
                n=smooth(426,521,y)
                x*=.848+.068*n
                z*=.838+.104*n
            elif piece in ('skirt','stole','mantle'):
                t=clamp(1-y/1040)
                x*=.854-.068*t
                z*=.839+.037*t
                y+=41.0*(1-1.04*t)
            elif piece=='sleeve':
                centre=85*clamp((49-y)/349)
                x=centre+.826*(x-centre)
                z*=.846
                y-=13*smooth(-150,56,y)
            elif piece=='shoulder':
                x,y,z=x*.748+y*.093-10,y*.847-x*.086-2,z*.887
            elif piece=='drape':
                t=clamp((45-y)/589)
                x*=.819-.117*t
                z*=.826
                y-=16-12*t
            elif piece=='wrist':
                t=clamp(-y/264)
                x=25*t+(x-25*t)*.917
                z=78*t+(z-78*t)*.917
            return x,y,z
        s.transform((0,0),adjust)
    return cut

def assemble(f):
    import gauntlet as g
    for name,fn,d in [
        ('tunic',tunic,24),('waist',waist,11),('pendant',pendant,6),
        ('sleeve',g.sleeve,19),('shoulder',g.shoulder,17),
        ('wrist',g.wrist,11),('drape',g.drape,11),('hand',g.palm,5),
        ('proximal',lambda s:g.finger(s,0),2),('middle',lambda s:g.finger(s,1),2),
        ('distal',lambda s:g.finger(s,2),2),('skirt',skirt,42),
        ('mantle',mantle,41),('stole',stole,23),('boot',boot,16),
        ('leadLeg',lambda s:leg(s,1),16),('rearLeg',lambda s:leg(s,-1),16)]:
        mm(f,name,fitted(name,fn),d)
    weave(f)
    attach_body(f)
    f.save((0,.953,0),(1.23,1.51,4.94),2.41)
