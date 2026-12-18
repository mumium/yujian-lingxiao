"""Gold thread, silk yardage and jade settings. All measurements in mm."""
from sculpt import *
ECRU,TURQUOISE,INDIGO,SCROLL=0,1,2,3
GOLD=0xe2b671
PALE=0xf9dfaa
OXIDE=0x80502b
BONE=0xfff4de
BLUE=0x103b49
TURQ=0x217874
PINE=0x144345
MOSS=0x72c2aa
NEPHRITE=0xbfe2c5
NACRE=0xfff7dd
DARK=0x1a1a2c
OCHRE=0x6b3a26
def reg(x):return 1-abs((x%2)-1)
def stitch(k,u,v):
    # Reflected boundaries only where the panel goes beyond the woven repeat.
    return .5*(k%2)+.004+.492*reg(u),.5*(1-k//2)+.004+.492*reg(v)
def fabric(s,n,m,point,k,pattern=None,shade=0xffffff,flip=False):
    def uv(u,v):
        a,b=pattern(u,v) if pattern else (u,v)
        return stitch(k,a,b)
    s.patch(s.n(n,5),s.n(m,4),point,shade,SILK,flip,uv)
def path(fn,n=21,a=0,b=1):return [fn(lerp(a,b,i/n)) for i in range(n+1)]
def cord(s,fn,w=1.4,c=GOLD,kind=BRASS,n=17,a=0,b=1,loop=False,facets=7):
    s.wire(path(fn,max(5,s.n(n)),a,b),w,c,kind,facets,max(7,n*2),loop)
def knots(s,fn,n,w=1.2,col=GOLD,kind=BRASS):
    if s.lod==2:return
    for i in range(n):
        p=fn((i+.5)/n)
        s.oval(p,(w,w,w),col,kind,8,5)
def braid(s,fn,r=1.5,n=27,c=GOLD):
    cord(s,fn,r*.86,OXIDE,BRASS,n=n)
    if s.lod<2:
        for side in SIDES:
            def wire(u):
                t=(fn(min(1,u+.001))-fn(max(0,u-.001))).normalized()
                a,b=frame(t,Z)
                return fn(u)+(a*cos(u*tau*n)+b*sin(u*tau*n))*(r*.58*side)
            cord(s,wire,r*.52,c,BRASS,n=n*6,facets=5)
def inro(s,base,scale=1,ax=X,ay=Y,az=Z,drop=True):
    # Pierced nephrite bi, orbiting ruyi cloud tips and an inset gold button.
    def p(x,y,z):return Vector(base)+(ax*x+ay*y+az*z)*scale
    def arc(a,r,z):return p(r*sin(a),r*cos(a),z)
    for r,z,w,col,mat in [(21,0,2.3,OXIDE,BRASS),(19.5,2,2.6,GOLD,BRASS),
                           (15,4,4.5,MOSS,JADE),(16,6,2.91,NEPHRITE,JADE),
                           (8,5,1.28,PALE,BRASS)]:
        cord(s,lambda t:arc(t*tau,r,z),w*scale,col,mat,n=34,loop=True)
    if s.lod<2:
        for i in range(6):
            a=tau*i/6
            pts=[(*arc(a+da,r,z),w*scale) for da,r,z,w in
                 [(-.97,19,6,.25),(-.53,18,8,1.37),(-.19,13,8,1.68),(.26,10,7,1.2),(.08,14,8,.22)]]
            s.horn(pts,NACRE,JADE,8,17)
            s.oval(arc(a,20,4),[1.8*scale]*3,PALE,BRASS,11,7)
    s.oval(p(0,0,4),[5.7*scale]*3,GOLD,BRASS)
    s.oval(p(0,0,7),[4.35*scale]*3,NEPHRITE,JADE)
    if not drop:return
    s.horn([(*p(0,-16,1),1.4*scale),(*p(0,-26,1),3*scale),(*p(0,-33,2),1.5*scale)],PALE,BRASS,8,9)
    s.horn([(*p(0,-28,1),.3*scale),(*p(0,-41,3),4.6*scale),(*p(0,-46,2),2.5*scale),(*p(0,-48,1),.08*scale)],MOSS,JADE)
def mm(f,name,fn,d=18,samples=9):
    def build(s):
        fn(s)
        s.transform((0,0),lambda x,y,z:(x*.001,y*.001,z*.001))
    f.part(name,build,d*.001,samples)
def weave(f):
    if f.fast:return
    mat=MATS[SILK];mat.name='Clouds and cranes / silk'
    nodes=mat.node_tree.nodes;link=mat.node_tree.links.new
    bs=next(n for n in nodes if n.type=='BSDF_PRINCIPLED')
    attr=next(n for n in nodes if n.type=='VERTEX_COLOR')
    for n in list(nodes):
        if n.type not in ('OUTPUT_MATERIAL','VERTEX_COLOR','BSDF_PRINCIPLED'):nodes.remove(n)
    tex=nodes.new('ShaderNodeTexImage')
    img=bpy.data.images.load(str(ASSETS/'yunhe.png'),check_existing=True)
    img.colorspace_settings.name='sRGB'
    if not img.packed_file:img.pack()
    tex.image=img;tex.location=(-762,131)
    product=nodes.new('ShaderNodeMixRGB');product.location=(-353,330)
    product.blend_type='MULTIPLY';product.inputs[0].default_value=1
    link(attr.outputs['Color'],product.inputs[1]);link(tex.outputs['Color'],product.inputs[2])
    link(product.outputs[0],bs.inputs['Base Color'])
    normal=nodes.new('ShaderNodeBump');normal.location=(-311,-117)
    normal.inputs['Strength'].default_value=.29
    normal.inputs['Distance'].default_value=.00072
    link(tex.outputs['Color'],normal.inputs['Height'])
    link(normal.outputs[0],bs.inputs['Normal'])
    bs.inputs['Roughness'].default_value=.51
    bs.inputs['Sheen Weight'].default_value=.17
    bs.inputs['Anisotropic'].default_value=.43
