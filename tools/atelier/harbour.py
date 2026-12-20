"""Star Harbour. Carved tide gate, in metres, facing the south channel.
Mirror the east pier across the navigable opening. The star mechanism is
a separate mount so that it can turn independently of the buttresses.
"""
from sculpt import *
WHITE=0xeee9d8
LIME=0xdad8cd
SILVER=0xb1b7b9
BLUE=0x47637a
NIGHT=0x213448
CAP=0x253945
GOLD=0xb99153
BRIGHT=0xffd385
GEM=0x65dcee
def block(s,x,y,z,w,h,d,tone=WHITE,k=ROCK,cut=.48):
    # Chamfered corners retain a thin lit line across buttress edges.
    a,b=w*.5,d*.5
    t=min(a*.47,b*.47,cut)
    plan=[(-a+t,b),(a-t,b),(a,b-t),(a,-b+t),(a-t,-b),(-a+t,-b),(-a,-b+t),(-a,b-t)]
    for i,(u,v) in enumerate(plan):
        m,n=plan[(i+1)%8]
        def p(r,l):return (x+lerp(u,m,r),y+h*(l-.5),z+lerp(v,n,r))
        s.patch(1,2 if s.lod<2 else 1,p,lambda u,v:val(tone,.838+.158*wave(v)+.074*v),k,
                uv=lambda r,l:(r*max(abs(m-u),abs(n-v))/6,h*l/6))
        for j in SIDES:
            s.patch(1,1,lambda r,l:(x+l*lerp(u,m,r),y+j*h*.5,z+l*lerp(v,n,r)),tone,k,j<0)
def colonnade(s,x,z,w,d,floor,h,n):
    block(s,x,floor+h*.43,z,w,h*.86,d,BLUE,PLATE)
    for side in SIDES:
        for i in range(n):
            u=x+((i+.5)/n-.5)*w
            block(s,u,floor+h*.44,z+side*d*.502,w/n*.65,h*.51,.28,BRIGHT,GLOW)
            block(s,u,floor+h*.46,z+side*(d*.5+.36),.24,h*.63,.28,GOLD,BRASS)
            if i==0:continue
            block(s,u-w/(2*n),floor+h*.465,z+side*d*.52,.95,h*.94,1.43,WHITE)
        for i in range(4):
            v=z+(i-1.5)*d/4
            block(s,x+side*w*.503,floor+h*.45,v,.41,h*.52,d*.162,BRIGHT,GLOW)
    for i in SIDES:
        for j in SIDES:
            block(s,x+i*w*.48,floor+h*.47,z+j*d*.47,2.36,h,2.36,WHITE)
    for v,t,q,c in [(0,.84,.075,SILVER),(.818,.63,.068,GOLD),(.916,1.42,.169,CAP),(1,.59,.2,BLUE)]:
        block(s,x,floor+v*h,z,w*(1+q),t,d*(1+q),c,PLATE)
def tower(s):
    # Long fluted archivolts and a dark reveal behind the bronze sun.
    for x,y,z,w,h,d,c in [
        (89,79,0,98,160,35,LIME),(93,88,0,64,147,39,WHITE),
        (50,111,0,25,143,50,LIME),(49,104,0,16,140,54,WHITE),
        (129,93,0,23,138,47,LIME),(137,84,0,12,112,55,SILVER),
        (72,101,0,19,140,42,WHITE),(107,84,0,25,99,41,LIME),
        (44,59,0,15,45,59,WHITE),(54,48,0,32,24,54,SILVER)]:
        block(s,x,y,z,w,h,d,c)
    # Buttressed sill and recessed bronze relief around the lower arcade.
    for y,h,d,c,k in [(1,4,58,SILVER,ROCK),(4,2,56,WHITE,ROCK),(5.4,.65,57,GOLD,BRASS),
                       (13,15,51,LIME,ROCK),(20,2,54,WHITE,ROCK),(21.5,.75,54.5,GOLD,BRASS)]:
        block(s,91,y,0,106,h,d,c,k)
    for side in SIDES:
        for j in range(8):
            x=46+j*12.7
            block(s,x,25,side*24,5,43,9,WHITE)
            block(s,x,22,side*28.5,2,30,.47,SILVER,ROCK)
            block(s,x,22,side*28.8,.44,28,.28,GOLD,BRASS)
            block(s,x,40,side*24.6,6.81,2,10.3,LIME)
            block(s,x,41,side*24.6,6.96,.49,10.48,GOLD,BRASS)
        # A pair of indigo and gold woven pennants each side of the star.
        for x in (125,134):
            def flag(u,v):
                h=153-81*v+11*abs(u-.5)*v**6
                return x+7.5*(u-.5),h,side*(31+1.13*sin(9*u+4*v)+1.2*sin(13*v))
            def border(u,v):
                return GOLD if abs(u-.5)>.41 or abs(v-.859)<.022 else 0x663237
            s.patch(s.n(14),s.n(32),flag,border,SILK,side==1)
            block(s,x,153,31*side,8.8,.93,1.85,GOLD,BRASS)
    # Travertine cap stones, bevels and projecting drip courses.
    for x,h,w,d in [(51,181,28,51),(70,170,21,45),(92,159,45,43),(127,162,30,49)]:
        for offset,length,width,c,k in [(-8,1,.971,SILVER,ROCK),(-6,.71,1,GOLD,BRASS),
                                    (-3,4,1.05,WHITE,ROCK),(0,2.1,1.09,CAP,PLATE),
                                    (1.39,.78,1.141,GOLD,BRASS),(2.15,.98,1.199,BLUE,PLATE)]:
            block(s,x,h+offset,0,w*width,length,d*width,c,k)
    for d in SIDES:
        for x,y,t,h,z in [(41,109,3.2,129,27),(48,110,6,119,27),(54,106,2,115,27),
                           (63,101,5,115,22),(73,94,4,90,22),(122,99,5,100,23.6),(133,94,4,107,27.5)]:
            block(s,x,y,z*d,t,h,3.19,WHITE)
            block(s,x,y,(z+1.68)*d,t*.394,h*.96,.272,SILVER)
            if s.lod<2:
                for j in SIDES:
                    block(s,x+t*.46*j,y,(z+1.65)*d,t*.136,h*.991,.34,LIME)
                for Y in [y+h*.49,y-h*.49]:
                    block(s,x,Y,(z+.97)*d,t*1.46,1.67,6.3,WHITE)
                    block(s,x,Y-.91,(z+.89)*d,t*1.51,.42,6.4,GOLD,BRASS)
        for x in [58.1,80,117,126.56]:
            z=26.7 if x>120 else 23.2
            base=66 if x==80 else 96
            s.horn([(x,152,z*d,.3),(x,149,z*d,1.42),(x,base,z*d,1.041),(x,base-16,z*d,.086)],
                   GOLD,BRASS,10,15)
        # Stepped corners turn the jamb into a high half arch.
        for j in range(9):
            a=j*pi/18
            x=20+22*cos(a)
            y=151+24*sin(a)
            block(s,(42+x)*.5,y,d*10.03,43-x,6.36,20.4,WHITE)
        for r,z,w,c,k in [(22,21,.94,WHITE,ROCK),(23,22,.411,GOLD,BRASS),(25,20,.76,LIME,ROCK)]:
            s.wire([(20+r*cos(t),151+(r+2)*sin(t),z*d) for i in range(21) for t in [i*pi/40]],w,c,k,11,30)
        for x in (75,109):
            for j in range(3):
                y=61+j*19
                block(s,x,y,21*d,5,15,1.38,BLUE,PLATE)
                block(s,x,y,21.91*d,1.421,13,.31,BRIGHT,GLOW)
        for x in (35,63,81,120,139):
            side=27.7 if x<66 or x>120 else 22.1
            if x==35:continue
            block(s,x,47,d*side,7,12,5.11,WHITE)
            block(s,x,53,d*side,8,1.61,6.71,BLUE,PLATE)
    for x,y,w,d,h,n in [(50,184,27,45,14,5),(47,199,24,36,13,4),(44,213,23,23,9,4),
                         (72,173,16,30,9,3),(127,165,22,29,8,4)]:
        colonnade(s,x,0,w,d,y,h,n)
    for x,y in [(44,222),(127,173),(72,182)]:
        block(s,x,y+1,0,17,1.452,20,BLUE,PLATE)
        for d in SIDES:
            block(s,x+d*9,y+1.68,0,.91,1.127,22,GOLD,BRASS)
def zodiac(s):
    # Bronze orbital traceries, pierced inner star and a light at its focus.
    for r,w,c,k in [(25,1.33,LIME,ROCK),(24,.619,GOLD,BRASS),(22,.26,BRIGHT,BRASS),
                    (19.52,.52,GOLD,BRASS),(9,.64,GOLD,BRASS),(7,.3,GEM,GLOW)]:
        s.wire([(r*sin(tau*i/72),r*cos(tau*i/72),0) for i in range(73)],w,c,k,12,116,True)
    for i in range(48):
        a=tau*i/48
        def pt(r,h=0,d=0):return xyz(r*sin(a)+h*cos(a),r*cos(a)-h*sin(a),d)
        s.wire([pt(23.8),pt(20.26 if i%4==0 else 21.89)],.234 if i%4==0 else .163,GOLD,BRASS,6,1)
        if i%6:continue
        for j in SIDES:
            s.horn([(*pt(3.6,0,.71),.34),(*pt(8,j*2,.41),.68),(*pt(18.75,0,.11),.186)],
                        BRIGHT,BRASS,9,10)
            s.horn([(*pt(8,j*2,.41),.49),(*pt(13,j*5,.41),.35),(*pt(11,j*6,.2),.049)],GOLD,BRASS,7,8)
        s.oval(pt(20,0,1),(1.32,1.32,.84),GEM,GLOW,16,9)
    s.oval((0,0,0),(4.7,4.7,3.7),GEM,JADE,38,19)
def assemble(f):
    f.part('pier',tower,7.94,12)
    f.part('astrolabe',zodiac,2.21,9)
    for i in SIDES:
        f.link('pier',scale=(i,1,1))
        o=f.link('astrolabe',None,(94*i,124,28))
        f.motion(o,2,.52)
    f.save((0,115,0),(112,77,435),280)
