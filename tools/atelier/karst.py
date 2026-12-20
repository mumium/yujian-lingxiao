"""Eroded limestone crags with asymmetric shoulders, sloping caps and vertical joints."""
from sculpt import *

def form(s,i):
    # The last quarter of the grid is a rounded cap, with dense loops on the rim.
    wall=(.81,.77,.85,.73,.82,.79)[i]
    breadth=(.66,.58,.69,.62,.55,.73)[i]
    aspect=(.81,1.08,.77,.92,1.05,.79)[i]
    phase=i*2.72
    def at(u,v):
        a=tau*u
        q=min(1,v/.75)
        k=max(0,(v-.75)*4)
        theta=k*pi*.5
        shoulder=wall*q
        y=shoulder+(1-wall)*(1-(1-sin(theta))**(1.22+.13*i))
        fault=a+.08*sin(y*5+phase)+.03*sin(11*y+phase)
        strata=y*27+sin(3*a+phase)+1.6*cos(a)
        split=sin(5*fault+phase)*.068+cos(8*fault+phase)*.049+.024*sin(18*fault+y*9)
        split-=.081*max(0,cos(11*fault+phase+sin(y*6)*.41))**6
        shelf=.026*sin(strata)+.011*sin(strata*2.11)+.014*sin(4*a-strata)
        rad=(breadth+.21*(1-q)+.34*(1-q)**5+split+shelf)*max(0,cos(theta))**.88
        x=sin(a)*rad
        z=cos(a)*rad*aspect
        # Tilt the upper bedding planes. All terms vanish at the common pole.
        dy=rad*(.037*sin(a+phase)+.019*sin(3*a-.46*phase)+.013*sin(7*a+y*2))
        y+=dy*q+.014*sin(a*4+phase)*wave(k)
        return x+.094*sin(phase+2*y)*y,4*y,z+.074*cos(phase+y*4)*y
    def mineral(u,v):
        return dye(0x425762,0x9dada0,.47+.22*cos(v*37+sin(u*tau*3))+.17*sin(phase+u*57))
    s.patch([52,32,22][s.lod],[36,24,16][s.lod],at,mineral,ROCK,uv=lambda u,v:(u*3,v*2))

def talus(s,i):
    # Broken beds around the talus apron. Superelliptical facets and tilted
    # cleavage planes stay legible in silhouette even on the distant mesh.
    def facet(u,v):
        a=u*tau
        phi=(v-.5)*pi
        def ledge(t):return math.copysign(abs(t)**(.64+.17*rnd(i)),t)
        r=max(0,cos(phi))**.66
        r*=.94+.088*sin(a*3+i+1.7*v)+.075*cos(a*7-i)+.065*sin(13*v+2*a)
        x=ledge(sin(a))*r
        z=ledge(cos(a))*r
        y=ledge(sin(phi))+.32*x*sin(i+2)+.17*z+.076*sin(6*a+i)*r
        return x+v*.24-.12,y,z+.13*sin(11*v+i)*r
    s.patch([32,16,10][s.lod],[18,9,6][s.lod],facet,0x729393,ROCK)

def assemble(f):
    for i in range(7):
        name='talus'+str(i)
        f.part(name,lambda s:talus(s,i),.27,10)
        f.link(name,p=((i-3)*1.16,.31,1.54),scale=(.81,.55,.62))
    for i in range(6):
        name='fault'+str(i)
        f.part(name,lambda s:form(s,i),.32,12)
        f.link(name,p=((i%3-1)*2.48,0,-2.7*(i//3)),scale=(1,1+.36*(i//3),1))
    f.save((0,2.25,-1),(4.2,6.2,12),6)
