"""Curved feather with a separate rachis, tip breaks and scallop markings.
The guide vector is projected onto the plane perpendicular to the shaft."""
from sculpt import *

def feather(s,base,tip,bow,width,guide,col,seed=1,quill=None,segments=21,
            split=.47,notch=.33,n=10,eye=False):
    base,tip,bow=map(Vector,[base,tip,bow])
    t=(tip-base).normalized()
    across=frame(t,guide)[0]
    normal=across.cross(t).normalized()
    n=s.n(n,4);n+=n%2
    m=s.n(segments,6)
    def centre(v):
        return base.lerp(tip,v)+bow*wave(v)+across*(.105*width*sin(v*tau+seed)*wave(v))
    def span(v):
        w=width*max(.002,wave(v**.785))**.713
        return w*(.67+.94*bell((v-.793)/.133)) if eye else w
    def point(u,v):
        r=u*2-1;w=span(v)
        side=1.
        cut=round(v*m)+(3 if r<0 else 0)+int(seed*15)
        if abs(r)>.98 and v>.27 and cut%5==1 and s.lod<2:
            side-=notch*(.42+.58*rnd(cut))
        bend=(.39*(1-r*r)+.17*bell(21*r))+.16*r*sin(3.76*v+seed)
        if not s.lod:
            # Oblique barb bundles and paired grooves along the shaft.
            bend+=.039*wave(v)*sin(37*v-6*abs(r)+seed)*abs(r)
            bend-=.071*bell((abs(r)-.214)*13)
        return centre(v)+across*(side*r*w*(2-2*split if r>0 else 2*split))+normal*(bend*w)
    s.patch(n,m,point,col,PLUME)
    if quill!=None and s.lod<2:
        pts=[(*point(.5,.931*i/12),width*(.052-.049*i/12)) for i in range(13)]
        s.horn(pts,quill,BRASS,n=6,m=segments)
    if eye:
        # The eyespot follows the curvature of the vane, including the
        # central roll, and keeps its silhouette as the tail flexes.
        for i,(c,mat,du,dv) in enumerate([(0xe49a48,BRASS,.354,.097),(0x0a4265,JADE,.302,.083),
                  (0x44d9c8,JADE,.238,.069),(0x212359,GLAZE,.171,.056),(0xffe79b,GLOW,.061,.029)]):
            def spot(u,v):
                a=u*tau;l=.786+.004*i
                return point(.5+sin(a)*v*du,l+cos(a)*v*dv)+normal*width*(.079+.029*i+.036*(1-v*v))
            s.patch(s.n(28,10),s.n(5,2),spot,c,mat)
