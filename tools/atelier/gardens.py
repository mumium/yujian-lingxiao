"""Wind-shaped trees for the valley, sea gardens and western snow line.
Each level shares the branch endpoints. Game units are multiples of height.
"""
from sculpt import *
from random import Random

def axis(a):return xyz(cos(a),0,sin(a))
def bark(s,points,seed,major=False):
    def tone(u,v):
        n=.41+.17*cos(33*u+6*v+seed)+.12*sin(67*u-5*v+2.1*seed)
        n+=.19*v+.091*sin(116*u+4*sin(7*v))
        return dye(0x291c23,0xa28863,clamp(n))
    s.horn(points,tone if s.lod<2 else 0x564237,WOOD,23 if major else 10,
           39 if major else 12,flute=.084,twist=seed*.0007,repeat=4 if major else 2)
    if major and not s.lod:
        # Root fluting and seams winding up the trunk.
        for i in range(15):
            pts=[]
            for j in range(20):
                t=.024+.663*(j/19)
                x,y,z,r=bez(points,t);a=i*tau/15+.29*sin(t*13+seed+i)
                p=xyz(x,y,z)+axis(a)*r*.965
                pts.append((*p,.00012+.112*r*wave(j/19)**.43))
            s.horn(pts,tone,WOOD,5,33)
def spray(s,origin,up,side,roll,width,length,kind,level=1):
    # Canted and curved leaf or flower fans. Separate bends in the petiole,
    # fan and tips prevent a flat edge when passing across a branch.
    front=up.cross(side).normalized()
    direction=side*cos(roll)+front*sin(roll)
    ortho=up.cross(direction).normalized()
    def shape(u,v):
        x=2*u-1
        depth=.186*sin(3.4*v+.88*x)+.187*x*x+.137*x*sin(2.67*v)-.194
        return origin+direction*(x*width*(.658+.342*v))+up*length*v+ortho*(length*depth)
    def tex(u,v):
        return .5*(kind%2)+.006+.488*u,.5*(1-kind//2)+.006+.488*v
    def tint(u,v):return val(0xffffff,level*(.786+.246*v+.102*wave(u)))
    s.patch((4,2,1)[s.lod],(3,2,1)[s.lod],shape,tint,MEMBRANE,uv=tex)

def foliage(s,p,r,idx,pink):
    count=(13,7,4)[s.lod]
    a=idx*1.618
    for i in range(count):
        q=Random(idx*549+i)
        tilt=[.922,-.15,.38,.74,.16,.95,-.37][i%7]
        tilt+=q.uniform(-.2,.14)
        span=r*q.uniform(1.25,1.69)*[1,1.1,1.19][s.lod]
        u=a+i*2.39996;d=axis(u)
        normal=(d+Y*tilt).normalized()
        pos=p-d*r*.42-Y*(.38+tilt*.15)*r
        roll=[.3,1.41,-.88,.05,1.2,-.53,-1.28][i%7]+q.uniform(-.3,.3)
        length=span*(1.04 if pink else .994)
        spray(s,pos,normal,axis(u+.5*pi),roll,span*.63,length,int(not pink),q.uniform(.784,1.12))

def branchlets(s,p,r,idx,pink):
    foliage(s,p,r,idx,pink)
    if s.lod>0:return
    # Flowering shoots extend over the edges of the main cloud, at several
    # depths. Individual petals form shallow cups around a carmine centre.
    for j in range(9 if s.lod==0 else 5):
        q=Random(idx*1356+j)
        a=q.random()*tau;d=q.uniform(.32,1.04);v=q.uniform(-.14,.43)+.29*(1-d)
        limb=axis(a)
        origin=p+r*(d*limb+v*Y)
        width=r*q.uniform(.309,.576)
        q.uniform(.79,1.13)
        if s.lod==0 and j%2==1:
            tip=origin+limb*width*1.36+Y*width*.51
            s.horn([(*(p-Y*r*.37),.0034),(*origin,.0018),(*tip,.0001)],0x683937,WOOD,4,4)
        count=11
        for k in range(count):
            a=tau*(k*.38197+.04*j)
            radial=axis(a);side=axis(a+pi/2)
            t=q.uniform(.25,1.14)
            pos=origin+width*(radial*t+Y*(.52*sqrt(max(0,1-.69*t*t))+q.uniform(-.17,.32)))
            face=(radial*q.uniform(.29,1.32)+Y*q.uniform(.09,1.43)).normalized()
            right=face.cross(side).normalized()
            length=width*q.uniform(.09,.246)*(1+.6*s.lod)
            if pink and k%5!=1:
                col=val(dye(0xff8498,0xffedcf,q.uniform(.14,1)),q.uniform(.86,1.06))
                if not s.lod and k%3==0:
                    # Five curled, heart-shaped petals.
                    for j2 in range(5):
                        b=tau*j2/5+k
                        f=right*cos(b)+side*sin(b)
                        g=side*cos(b)-right*sin(b)
                        def lobe(u,v):
                            l=u*2-1
                            return pos+length*(f*(.095+v*(.96-.27*l*l))+g*(l*(.03+.51*v))+
                                    face*(.18*l*l+.25*v*v+.06*wave(u)))
                        s.patch(2,1,lobe,lambda u,v:dye(0xb5394c,col,v),LEAF)
                    if j%2==0:
                        s.patch(3,1,lambda u,v:pos+(side*cos(tau*u)+right*sin(tau*u))*length*.18+face*(v*length*.53),0xffda7b,LEAF)
                else:
                    def cup(u,v):
                        b=u*tau
                        return pos+length*((right*cos(b)+side*sin(b))*(v+.06)+face*(.33+.12*sin(7*b))*v)
                    s.patch(5,1,cup,lambda u,v:dye(0xc44861,col,v),LEAF)
            else:
                col=dye(0x39644b,0x9fb460,q.uniform(.0,.86)) if not pink else dye(0x8d3743,0xe8996e,q.random())
                tip=radial+Y*q.uniform(.08,1.32)
                def leaf(u,v):
                    return pos+length*(tip*(v*2.1-.3)+side*(2*u-1)*(.04+.55*wave(v))+Y*.3*wave(v))
                s.patch(1,2,leaf,lambda u,v:val(col,.76+v*.48),LEAF)

def tree(s,pink):
    r=Random(15 if pink else 45)
    knots=[(0,-.149,0,.084),(-.018,.034,.002,.067),(.011,.121,-.006,.048),
           (.078,.239,-.004,.041),(.034,.353,.012,.039),(-.042,.435,0,.028),
           (-.051,.546,-.03,.022),(-.016,.63,-.012,.018),(.066,.71,-.023,.014),
           (.091,.782,-.018,.009),(.043,.879,-.049,.0014)]
    bark(s,knots,27,True)
    if s.lod<2:
        for i in range(7):
            v=axis(tau*i/7)
            s.horn([(*(Y*.12),.031),(*(v*.048+Y*.038),.027),
                    (*(v*.13+Y*.012),.018),(*(v*.216-Y*.05),.0003)],0x625043,WOOD,9,16,flute=.072)
    for i in range(11):
        a=i*2.399+.341*sin(7*i);dir=axis(a);cross=axis(a+pi*.5)
        r.uniform(-.019,.04)
        j=3+i*.576;anchor=xyz(*bez(knots,j/10)[:3])
        reach=(.47-.034*i)*r.uniform(.78,1.13)
        end=dir*reach+Y*(.488+i*.046+r.uniform(-.023,.056))
        limb=[(*anchor,.024-i*.0014),
            (*anchor.lerp(end,.24)+cross*.043-Y*.013,.018-i*.00092),
            (*anchor.lerp(end,.66)+cross*.032-Y*.079,.0124-.00043*i),
            (*anchor.lerp(end,.84)-cross*.009-Y*.041,.008),(*end,.0018)]
        bark(s,limb,31+i)
        for j in range(4):
            b=j*2.399+i+.217
            origin=end+axis(b)*(.096+j*.014)+Y*r.uniform(-.057,.089)
            radius=r.uniform(.078,.14)*(1-.0128*i)
            if s.lod<2:
                start=Vector(bez(limb,.51+j*.109)[:3])
                s.horn([(*start,.0079),(*start.lerp(origin,.51)-Y*.049,.0051),
                        (*origin,.0029),(*origin+axis(b)*.06+Y*radius*.367,.0004)],0x533630,WOOD,6,8)
            branchlets(s,origin,radius,i*4+j,pink)

def pine(s,fir=False,snow=False):
    # A crag pine reaches into the wind. The fir has a straight leader,
    # shorter branches and a denser cover of freshly settled snow.
    def top(t):
        if fir:return xyz(.009*sin(5*t),t,.004*t)
        return xyz(.073*sin(7*t)-.231*t,t,.029*sin(8*t))
    pts=[(*top(t),.001+(.029 if fir else .046)*(1-t)**.91) for t in [-.144,0,.119,.246,.371,.511,.65,.81,.92,1]]
    bark(s,pts,59,True)
    count=32 if fir else 12
    for i in range(count):
        r=Random(643+i)
        t=.202+.765*i/count if fir else .31+.63*i/count
        a=i*2.4+.32*sin(i)
        direction=axis(a);side=axis(a+.5*pi)
        width=(.264*(1.2-t) if fir else .45-.282*t)*r.uniform(.83,1.23)
        root=top(t)
        tip=root+(direction-Y*(.304 if fir else -.196))*width
        mid=root.lerp(tip,.57)-Y*(.028 if fir else .053)
        if s.lod<2:
            s.horn([(*root,.009 if fir else .015),(*mid,.0072),(*tip,.0003)],0x5b4233,WOOD,7,8)
        for j in range((7,4,2)[s.lod] if fir else (14,8,4)[s.lod]):
            q=Random(i*971+j)
            u=(j*.61)%1
            cen=mid.lerp(root,.54)-direction*.117*width+side*(.43*(u-.5)*width)
            up=(direction+side*(1.56*(u-.5))+Y*q.uniform(-.45 if fir else -.24,.52)).normalized()
            right=Y.cross(up).normalized()
            scale=width*q.uniform(.78,1.211)
            spray(s,cen,up,right,q.uniform(-.57,.57)+.91*(j%3-1),
                  scale*(.46 if fir else .63),scale,3 if snow else 2,q.uniform(.808,1.22))
        if s.lod:continue
        for j in range(3):
            q=Random(i*971+j)
            base=root.lerp(tip,.704)+side*(width*.25*(j-1))
            d=width*.351
            col=dye(0x1b5441,0x509159,q.random()*.63)
            for k in range(12):
                q=Random(311*i+23*j+k)
                b=k*2.4+q.uniform(-.21,.18)
                v=axis(b);z=axis(b+.5*pi)
                size=d*q.uniform(.21,.456)
                cen=base+(v*q.uniform(.41,.96)+Y*q.uniform(-.285,.365))*d
                tilt=q.uniform(.16,.84)
                tone=dye(col,0xa5ba5b,q.random()*.49)
                if snow and tilt>.489:tone=dye(0xadcbd3,0xfff8ef,q.random())
                strips=3 if not s.lod else 1
                for l in range(strips):
                    rise=.63*tilt+.26*l
                    def twig(u,w):
                        return cen+size*(v*(.09+w)+z*(l*.44-.49+(u*2-1)*(.051+.41*wave(w)))+
                                         Y*(rise*w-.27*wave(w)-.11*abs(2*u-1)))
                    s.patch(2 if not s.lod else 1,2,twig,lambda u,v:val(tone,.776+.29*v),LEAF)
def anemone(s):
    # Near meadow layer. A rising stem, lobed sepals, pleated petals,
    # spiral pollen cup, arching leaves and a second unopened bud.
    if s.lod:return
    def stalk(t):return xyz(.032*sin(4.4*t),t,.056*t*t)
    s.horn([(*stalk(i/4),.0067-i*.00055) for i in range(5)],0x688536,WOOD,5,9)
    for i in range(5):
        h=.146+.114*i;base=stalk(h)
        a=i*2.4;up=axis(a);right=axis(a+.5*pi)
        length=.27-.013*i
        def leaf(u,v):
            x=2*u-1
            return base+length*(right*x*wave(v)**.713*(.181-.03*cos(16*v))+up*v+
                                Y*(v*.343+.297*wave(v)+.057*abs(x)*wave(v)))
        s.patch(2,5,leaf,lambda u,v:dye(0x326432,0x90a643,v*.69+.23*wave(u)),WOOD)
    origin=stalk(1)
    for i in range(11):
        a=i*tau/11
        f=axis(a);r=axis(a+.5*pi);h=.054+.024*sin(i*7.73)
        def petal(u,v):
            x=u*2-1
            return origin+f*(.011+.12*v-.02*x*x*v*v)+r*x*(.008+.033*wave(.94*v)**.48)+Y*(
                h*v+.014*wave(v)+.014*x*x+.004*sin(14*u+2)*v+.041*v*dot)
        dot=sin(a+.34)
        s.patch(4,4,petal,lambda u,v:dye(0xffca63,0xfff3d7,.07+.93*v**.39),LEAF)
    s.oval(origin+Y*.019,(.034,.017,.034),0xfba320,BRASS,8,5)
    for i in range(22):
        a=2.4*i;j=sqrt((i+1)/22)
        pos=origin+axis(a)*j*.031+Y*(.021+.011*(1-j*j))
        s.horn([(*pos,.004),(*pos+Y*.008,.0052)],0xffdb5d,BRASS,4,2)
    bud=stalk(.87)+X*.121
    s.horn([(*stalk(.47),.0049),(*stalk(.65)+X*.079,.0049),(*bud,.003)],0x74973e,WOOD,5,7)
    s.oval(bud,(.029,.04,.033),lambda u,v:dye(0x97af52,0xffe4a5,v),LEAF,7,5)
def assemble(f):
    for j,(name,build) in enumerate([('peach',lambda s:tree(s,True)),('camphor',lambda s:tree(s,False)),
                                    ('cragPine',pine),('snowPine',lambda s:pine(s,False,True)),
                                    ('fir',lambda s:pine(s,True,True))]):
        f.part(name,build,.048,8)
        f.link(name,None,((j-2)*1.31,0,-.31*(j%2)))
    f.part('anemone',anemone,.018,6)
    f.link('anemone',None,(.31,0,1.07),.29)
    if not f.fast:
        mat=MATS[MEMBRANE];mat.name='Spring blossom and winter boughs'
        graph=mat.node_tree;link=graph.links.new
        bs=next(n for n in graph.nodes if n.type=='BSDF_PRINCIPLED')
        a=next(n for n in graph.nodes if n.type=='VERTEX_COLOR')
        for node in list(graph.nodes):
            if node.type not in ('OUTPUT_MATERIAL','VERTEX_COLOR','BSDF_PRINCIPLED'):graph.nodes.remove(node)
        tex=graph.nodes.new('ShaderNodeTexImage');tex.location=(-700,-86)
        tex.image=bpy.data.images.load(str(ASSETS/'arbour.png'),check_existing=True)
        if not tex.image.packed_file:tex.image.pack()
        blend=graph.nodes.new('ShaderNodeMixRGB');blend.location=(-308,209)
        blend.blend_type='MULTIPLY';blend.inputs[0].default_value=1
        link(a.outputs[0],blend.inputs[1]);link(tex.outputs[0],blend.inputs[2])
        link(blend.outputs[0],bs.inputs['Base Color']);link(tex.outputs['Alpha'],bs.inputs['Alpha'])
        bs.inputs['Roughness'].default_value=.74
    f.save((0,.55,0),(1.05,2.36,6.96),4)
