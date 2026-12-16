// Analytic 3D choreography. Every effect is rebuilt from simulation time in
// world coordinates, so slow frames cannot change the order of the strikes.
function makeSwordPainter(fx){
 const {path,blade,spark,veil,illuminate,jewel,splash,pulse}=fx;
 const jade=0x12e7ab,mint=0x8dffde,cold=0x56dcff,amber=0xff9624,gold=0xffcd49,ivory=0xffefbe,white=0xf3fffc;
 const swell=u=>pow(max(.0001,sin(Math.PI*u)),.55);
 const taper=u=>max(.001,(1-u)**.74);
 const axis=(f,x,y,z)=>V().addScaledVector(f.R,x).addScaledVector(f.U,y).addScaledVector(f.F,z);
 const move=(pt,a,x,b,y,c,z)=>pt.clone().addScaledVector(a,x).addScaledVector(b,y).addScaledVector(c,z);
 const at=(f,x,y,z)=>move(f.o,f.R,x,f.U,y,f.F,z);
 const radial=(a,b,angle)=>a.clone().multiplyScalar(cos(angle)).addScaledVector(b,sin(angle));
 const perpendicular=(a,b)=>V().crossVectors(a,b).normalize();
 function curve(segments,fn){
  const points=[];
  for(let j=0;j<=segments;j++)points.push(fn(j/segments));
  return points
 }
 function arc(o,X,Y,r,width,hue,alpha,from=0,span=TAU,profile=null){
  if(alpha<.01||r<=0)return;
  const n=max(10,Math.ceil(96*abs(span)/TAU));
  path(curve(n,u=>o.clone().addScaledVector(radial(X,Y,from+u*span),r)),width,hue,alpha,profile)
 }
 function flash(o,X,Y,r,c,opacity){
  if(opacity<=.01||r<=0)return;
  for(let i=0;i<4;i++){
   const a=radial(X,Y,i*TAU/8),l=i===0?r:i===2?r*.68:r*.28;
   path([o.clone().addScaledVector(a,-l),o,o.clone().addScaledVector(a,l)],r*(i%2?.017:.035),c,opacity,swell)
  }
 }
 function lightning(chain,R,U,strength,seed,width,energy){
  thunder.gold(chain,R,U,strength,seed,width,energy)
 }
 function fan(f,i){
  const a=(i-4)*.402;
  return at(f,sin(a)*3.33,.19+cos(a)*2.06,.26+.28*cos(a))
 }
 function flightPath(s,d){
  const t=clamp(d/s.length);
  const point=s.start.clone().lerp(s.dest,t);
  if(s.giant)return point;
  const fanOut=.206*d*(1-t)**1.46;
  const radialAngle=s.a+sin(t*5.6+s.i*.21)*.32;
  point.addScaledVector(s.f.R,sin(radialAngle)*fanOut);
  point.addScaledVector(s.f.U,(cos(radialAngle)*.82+.18)*fanOut);
  return point
 }
 function volley(c,t,f){
  illuminate(at(f,.6,1.08,-1.23),jade,4.2*ramp(0,.17,t)*(1-ramp(.35,.66,t)));
  // Nine points in a staggered jade fan, released from the outside inward.
  for(let i=0;i<9;i++){
   const s=c.shots.find(shot=>shot.i===i),a=(i-4)*.402,side=i<4?-1:1;
   if(!s){
    const appear=.012*abs(i-4);
    if(t<appear)continue;
    const u=ramp(appear,appear+.155,t);
    const release=.345+(i===4?8:i<4?2*i:2*(8-i)+1)*.024;
    const snap=ramp(release-.092,release,t);
    const sleeve=at(f,side*.31,-.12,.2);
    const p=fan(f,i).lerp(sleeve,1-u);
    p.addScaledVector(f.U,.075*sin(t*13+i)*u);
    const dir=axis(f,sin(a)*.55,.83+.17*cos(a),.24).normalize().lerp(f.F,snap).normalize();
    const size=(1.55+.15*cos(a))*u;
    blade(p,dir,f.F,size,0,1,u*.56,-.17+.27*sin(i*7+t*4));
    const heel=p.clone().addScaledVector(dir,-size*.45),tip=p.clone().addScaledVector(dir,size*.52);
    path([heel,p,tip],.161*u,jade,.36,swell);
    const v=ramp(appear+.025,appear+.26,t);
    path(curve(12,x=>heel.clone().lerp(sleeve,v*x).addScaledVector(f.U,-.2*sin(Math.PI*x)*v)),.035,jade,.74*(1-v),taper);
    if(u>.8){
     flash(tip,f.R,f.U,.12+.063*cos(t*25+i),white,.85);
     lightning(curve(10,x=>heel.clone().lerp(tip,x).addScaledVector(f.R,.105*sin(x*8+t*14+i))),f.R,f.F,.112,31*i,.009,.88)
    }
   }else{
    const fade=1-ramp(0,.26,T-s.endTime);
    if(fade<=0)continue;
    const F=s.f.F,R=s.f.R,U=s.f.U,d=s.distance,head=s.tip;
    const dir=flightPath(s,d+.5).sub(flightPath(s,max(0,d-.65))).normalize();
    const run=T-s.born,size=(1.65+min(8,d*.081))*fade;
    if(s.endTime===Infinity)blade(head,dir,R,size,0,1,.88,run*6);
    const length=min(d,12+.57*d,max(.1,d-run*s.speed+1.5)),width=.083+min(1.5,d*.0096);
    if(length>.001){
     const chain=curve(19,x=>flightPath(s,d-length*x));
     const falloff=u=>taper(u)*(1-.56*u);
     path(chain,width*2.06,jade,.32*fade,falloff);
     path(chain,width*.97,jade,1.24*fade,falloff);
     path(chain,width*.33,white,fade,falloff);
     const swirl=chain.map((p,j)=>{
      let a=j*.63+s.i+t*9;
      return p.clone().addScaledVector(radial(R,U,a),width*1.16*sin(Math.PI*j/19))
     });
     path(swirl,width*.175,i%2?mint:gold,.97*fade,taper);
     for(let k=0;k<7;k++){
      const x=(rng(i*37+k)+run*1.55)%1,q=flightPath(s,d-length*x);
      q.addScaledVector(radial(R,U,k*2.415),width*x*(2+3*rng(i+3*k)));
      spark(q,F,width*.125*fade,width*1.09*fade,k%2?gold:mint)
     }
    }
    flash(head,R,U,width*2.15,mint,fade)
   }
  }
 }

 // A heavy, tilted blade forms above the flight line. The last part of the
 // swing draws an oblique crescent that continues to travel independently.
 const cleaveRadius=d=>min(79,18+.245*d);
 // A single definition of the forward edge drives both rendering and grazing
 // impacts. The tips curl behind the centre in depth as well as in height.
 function crescent(s,center,d){
  const f=s.f,chord=axis(f,.8,-.6,0),normal=axis(f,.6,.8,0);
  const r=cleaveRadius(d)*ramp(0,.086,T-s.born);
  const edge=(u,lag=0)=>{
   const x=u*2-1,sweep=lag*(1-x*x);
   return move(center,chord,x*r,f.F,-x*x*r*.54-sweep,normal,r*(.14-.51*x*x)-.68*sweep)
  };
  return {r,normal,edge}
 }
 function giant(c,t,f){
  const s=c.shots[0],launch=1.04;
  illuminate(at(f,-.81,1.38,-1.07),gold,5*ramp(.05,.72,t)*(1-ramp(1.06,1.47,t)));
  const base=s?s.f:f;
  const {R,U,F}=base;
  const growth=ramp(.28,.64,t),swing=ramp(.876,1.15,t);
  const angle=.82+(1-ramp(.62,.925,t))*.3-1.43*swing;
  const vertical=axis(base,sin(angle),cos(angle),.11-.24*swing).normalize();
  const across=perpendicular(vertical,F);
  const extent=1-ramp(launch,1.29,t);
  const depth=8+38*growth+(s?s.distance:0);
  const focus=at(base,(-.072+.117*swing)*depth,depth*(.17-.19*swing),depth);
  const h=depth*.92*growth;
  if(t<.64){
   for(let i=0;i<18;i++){
    const side=i%2?-1:1,phase=i*2.4,form=ramp(i*.005,.32+i*.004,t),fall=ramp(.255+i*.005,.53+i*.005,t);
    const a=phase+t*3.4;
    const p=at(base,side*(.4+form*(2.15+.71*cos(a))),.36+form*(.85+1.38*sin(a)),form*(1.8+1.12*cos(a)));
    const q=p.clone().lerp(focus,fall);
    q.addScaledVector(radial(R,U,a+fall*3),3.27*swell(fall));
    const dir=axis(base,.27*side,.9,.12).lerp(F,ramp(.16,.42,t)).normalize();
    blade(q,dir,R,(1.47+5.25*fall)*form*(1-fall),0,1,.84,i*.7);
    if(fall>0&&fall<1){
     path(curve(16,x=>{
      const b=fall*(1-x);
      return p.clone().lerp(focus,b).addScaledVector(radial(R,U,a+b*3),3.27*swell(b))
     }),.16+.28*fall,i%3?jade:gold,1-fall*.67,taper)
    }
   }
  }
  if(growth>0&&extent>0){
   const size=h*extent;
   const dir=vertical.clone().negate();
   const front=F.clone().negate();
   const handle=focus.clone().addScaledVector(vertical,size*.46);
   const tip=focus.clone().addScaledVector(vertical,-size*.54);
   blade(focus,dir,front,size,0,1,.33,cos(t*4)*.32,1.17*growth*extent);
   path([handle,focus,tip],size*.109,cold,.25,swell);
   // Thin fields of light on both sides preserve the dark central engraving.
   for(let side of [-1,1]){
    const edge=curve(20,u=>handle.clone().lerp(tip,u).addScaledVector(across,side*size*.049*swell(u)));
    path(edge,size*.023,jade,.46,swell);
    path(edge,size*.0055,mint,.85,swell)
   }
   for(let j=0;j<5;j++){
    const arcPoints=curve(33,u=>{
     const a=t*(j%2?6:-5)+u*(8+j*.75)+j*2.31;
     return handle.clone().lerp(tip,u).addScaledVector(radial(across,F,a),size*(.054+.025*(j%3))*swell(u))
    });
    lightning(arcPoints,across,F,size*.106,j*113,size*(j%2?.005:.0039),growth)
   }
   flash(tip,R,U,size*(.123+.029*sin(t*22)),white,.87);
   const circleCenter=focus.clone().addScaledVector(vertical,size*.272);
   const Y=F.clone().lerp(vertical,.31).normalize();
   for(let j=0;j<4;j++){
    arc(circleCenter,across,Y,size*(.171+.013*j),size*.004,j%2?gold:mint,.93,j*1.71+t*3,1.27,swell)
   }
   for(let i=0;i<92;i++){
    const u=(rng(i+111)+t*1.19)%1,a=i*2.41+t*1.7;
    const q=handle.clone().lerp(tip,u).addScaledVector(radial(across,F,a),size*(.06+.13*rng(i+65))*swell(u));
    const k=size*(.0006+.0017*rng(i+903))*swell(u);
    spark(q,vertical,k,k*6,i%3?mint:gold)
   }
  }
  if(t>.86&&t<1.27){
   // Slices of the swept volume are left in space behind the moving edge.
   for(let j=0;j<10;j++){
    const radius=(.17+j*.038)*h;
    const wave=curve(24,u=>{
     const a=.84-1.83*u*swing;
     return at(base,-4+sin(a)*radius,5+cos(a)*radius*.53,depth-6+u*7)
    });
    path(wave,h*(j===9?.014:.007),j===9?white:j%3?cold:jade,(1-ramp(1.06,1.27,t))*.63,swell)
   }
  }
  if(!s||T-s.endTime>.26)return;
  const fade=1-ramp(0,.26,T-s.endTime);
  const {r,normal,edge}=crescent(s,s.tip,s.distance);
  if(!r)return;
  for(let j=10;j>=0;j--){
   const hue=j===0?white:j===1?mint:j===10?gold:j%2?cold:jade;
   path(curve(40,u=>edge(u,j*r*.032)),r*(j===0?.022:j===10?.009:.041),hue,fade*(j<2?1.04:j===10?.88:.54-j*.036),swell)
  }
  for(let j=0;j<4;j++){
   const trail=curve(32,u=>edge(u,r*(.29+.06*j+.051*sin(u*16.+4*j+t*9.))));
   path(trail,r*(j%2?.004:.011),j%2?ivory:jade,.84*fade,swell)
  }
  lightning(curve(45,u=>edge(u,.055*r)),F,normal,r*.21,177,r*.012,fade);
  for(let j=0;j<32;j++){
   const u=rng(j*71+9),a=(t*2+rng(j))%1;
   const q=edge(u,r*a*.87).addScaledVector(normal,r*.12*sin(j*78));
   spark(q,F,.007*r*fade,.106*r*(1-a)*fade,j%2?mint:ivory)
  }
 }

 // Three dozen true blades divide into 108 glints, vanish and weave a
 // contracting, multi-axis cage. X/Y/N form a tilted plane fixed in the world.
 function array(c,t,f){
  const X=c.f.R,Y=c.axis,N=c.depth,H=c.radius;
  const O=c.center.clone().lerp(c.point,ramp(1.73,2.47,t));
  illuminate(at(f,.9,1.1,-1.09),gold,4.6*ramp(0,.16,t)*(1-ramp(.54,.99,t)));
  const turn=.55*t+1.45*ramp(.37,1.08,t),spread=ramp(.12,.79,t);
  const close=ramp(1.52,2.48,t),fade=1-ramp(2.37,2.84,t);
  const r=H*(1-.90*close);
  const place=(a,b,z)=>O.clone().addScaledVector(radial(X,Y,a),b).addScaledVector(N,z);
  const vanish=1-ramp(1.27,1.66,t);
  if(vanish>0){
   for(let i=0;i<36;i++){
    const a=TAU*i/36+turn,side=i%2?-1:1;
    const lift=ramp(0,.23,t),fly=ramp(.11+(i%6)*.032,.802+(i%6)*.028,t);
    const from=at(f,side*.4,.11,.1);
    const p=at(f,side*(2.36+.91*sin(a*3)),1.18+1.36*cos(a*2),1.6+.68*sin(a));
    const orbitPoint=from.lerp(p,lift);
    const shape=u=>{
     const angle=a-1.55*(1-u)*side;
     const pt=orbitPoint.clone().lerp(O,u);
     return pt.addScaledVector(radial(X,Y,angle),H*u*(1+.38*sin(u*Math.PI)))
      .addScaledVector(N,.072*H*u*sin(6*a+turn))
    };
    const q=shape(fly);
    const radialDir=radial(X,Y,a),outward=radialDir.clone().multiplyScalar(-1).addScaledVector(N,.18).normalize();
    const dir=axis(f,.18*side,.93,.17).normalize().lerp(c.f.F,ramp(.08,.42,t)).lerp(outward,ramp(.39,1,fly)).normalize();
    const len=mix(1.03*lift,H*.356,fly);
    blade(q,dir,X.clone().lerp(N,ramp(.3,.7,fly)).normalize(),len*vanish,1,1,.51,.235*sin(t*5+i));
    if(fly>0&&fly<1){
     path(curve(18,u=>shape(fly*(1-u*.77))),.10+H*.013*fly,gold,.92*(1-ramp(.83,1,fly)),taper)
    }
    if(fly>.9){
     const echo=ramp(.75,1.22,t)*vanish;
     const tip=q.clone().addScaledVector(dir,len*.51*vanish);
     flash(tip,X,Y,H*.056*vanish,ivory,.95);
     for(let s of [-1,1]){
      const mate=place(a+s*.045*echo,H*(1+.16*echo),.117*H*s*echo);
      blade(mate,outward,N,len*.58*echo,1,.52*echo,.28,.45*s)
     }
    }
   }
  }
  const seal=ramp(.45,.93,t)*fade;
  veil(O,H*(1.52-.38*close),seal*.93);
  if(seal>0){
   const R=H*(.61+.39*spread)*(1-.16*close);
   // Framed outer halo with twelve moving pairs of chevrons and broken seals.
   for(let j=0;j<4;j++){
    arc(O,X,Y,R*[1.24,1.18,.83,.80][j],R*[.011,.0057,.012,.0055][j],j%2?ivory:gold,seal*(j===2?1.18:.93))
   }
   for(let j=0;j<12;j++){
    const a=j*TAU/12-.29*t;
    arc(O,X,Y,R*1.32,.0055*R,gold,.98*seal,a+.063,.395,swell);
    for(let k=0;k<3;k++){
     const start=a+TAU/24,rad=R*(1.26+.02*k),split=(j>>k)&1;
     if(split)for(let s of [-1,1])arc(O,X,Y,rad,R*.005,ivory,.94*seal,start+.016*s,.044*s);
     else arc(O,X,Y,rad,R*.005,ivory,.94*seal,start-.06,.12)
    }
    const four=[[0,1.14],[-.042,1.23],[0,1.36],[.042,1.23],[0,1.14]];
    path(four.map(([da,scale])=>place(a+da,scale*R,0)),.008*R,ivory,seal);
    spark(place(a,R*1.235,0),radial(X,Y,a),R*.017,R*.071,gold);
    for(let sign of [-1,1]){
     const phi=j*TAU/12+.33*t;
     const petal=curve(16,u=>place(phi+sign*.33*swell(u),R*(.36+.438*u),R*.088*sin(u*Math.PI)));
     path(petal,.006*R,amber,.82*seal,swell)
    }
   }
   const lattice=ramp(.74,1.29,t)*(1-ramp(1.41,1.75,t));
   if(lattice>0){
    for(let j=0;j<12;j++){
     const a=j*TAU/12+turn;
     path([place(a,.79*R,0),place(a+TAU*5/12,.79*R,0)],.0039*R,gold,.87*lattice)
    }
    arc(O,X,Y,.225*R,R*.007,ivory,lattice);
    arc(O,X,Y,.245*R,R*.004,gold,lattice)
   }
  }
  const weave=ramp(1.19,1.74,t)*(1-ramp(2.41,2.56,t));
  if(weave>0){
   // A filament is a swept chord of a shrinking sphere, not a screen overlay.
   for(let i=0;i<108;i++){
    const spin=(i%3)*TAU/6+.56*t+(i%7)*.012;
    const along=radial(X,Y,spin),across=radial(X,Y,spin+TAU/4);
    const phase=TAU*rng(i+24)+t*(i%2?1.3:-1.8);
    const reach=.84*r*sqrt(rng(63+i)),len=sqrt(max(0,r*r-reach*reach));
    const center=O.clone().addScaledVector(radial(across,N,phase),reach);
    const shimmer=.12+.95*pow(.5+.5*cos(t*15+i*23.84),2);
    const alpha=weave*shimmer*(1-.60*close);
    const wire=curve(5,u=>center.clone().addScaledVector(along,len*(u*2-1)).addScaledVector(across,.032*r*sin(Math.PI*u+phase)));
    path(wire,H*(i%9?.0061:.0104),i%3?gold:ivory,alpha,swell);
    const q=center.clone().addScaledVector(along,len*sin(t*4+i*8.3));
    spark(q,along,H*.006*alpha,H*.053*alpha,ivory)
   }
   for(let j=0;j<6;j++){
    const a=j*TAU/6+t*1.21;
    const x=radial(X,Y,a),y=radial(radial(X,Y,a+TAU/4),N,1.1);
    arc(O,x,y,r*1.05,H*.0065,j%2?amber:gold,weave,.23+t*j,TAU*.82,swell)
   }
  }
  if(t>2.18&&t<2.95){
   const flashAmt=ramp(2.17,2.49,t)*(1-ramp(2.49,2.90,t));
   // The final golden spokes spiral inward instead of whitening the screen.
   for(let j=0;j<12;j++){
    const a=j*TAU/12-.28+t*.45;
    const coil=curve(22,u=>place(a+.54*u,H*(.05+1.23*u),H*.25*u*sin(a*3)));
    path(coil,H*(j%3?.008:.016),j%3?amber:ivory,flashAmt,swell);
    const k=(t-2.18)/.77;
    const q=place(a+.54*(1-k),H*(.05+1.23*(1-k)),H*.25*(1-k)*sin(a*3));
    spark(q,radial(X,Y,a),H*.016*flashAmt,H*.108*flashAmt,ivory)
   }
  }
 }
 function crystal(c,t){
  const {point:p,f}=c;
  const radius=c.size*ramp(0,.25,t);
  if(radius<=.001)return;
  const tilt=.62*sin(t*1.5+c.side);
  const a=radial(f.R,f.U,tilt),b=radial(f.R,f.U,tilt+TAU/4);
  // A dark amethyst seed with a rotating twelve-petal cage.
  jewel(p,b,radius*.68,radius*1.09,t*1.2+c.side);
  for(let j=0;j<12;j++){
   const angle=j*TAU/12+t*.87+c.side;
   const d=radial(a,b,angle);
   const outer=p.clone().addScaledVector(d,radius);
   const q=outer.clone().addScaledVector(f.F,sin(angle*3)*.41*radius);
   jewel(q,d,radius*.159,radius*(j%3?.37:.56),-t*1.5+j);
   path([p,q],radius*.038,0xff83dd,.71);
  }
  arc(p,a,b,radius*1.38,radius*.057,ivory,.91);
  arc(p,a,radial(b,f.F,.9),radius*1.62,radius*.047,0xc273ff,.95);
  flash(p.clone().addScaledVector(f.F,-radius),a,b,radius*.65,0xffc5ff,.86)
 }
 function impact(effect,t){
  const {point:p,f,size:r,heavy,seed,type}=effect;
  const water=type==='water',gem=type==='crystal',earth=type==='land'||type==='stone';
  const t1=t/(heavy?1.15:water?.94:.65);
  if(t1>=1)return;
  const k=1-t1,burst=1-k**3;
  const X=water?EAST:f.R,Y=water?FRONT:f.U;
  const accent=water?cold:heavy?(type==='array'?gold:mint):gem?0xe997ff:jade;
  const size=r*(type==='air'&&!heavy?.47:1);
  const strength=type==='air'&&!heavy?.59:1;
  const o=p.clone().addScaledVector(water?UP:f.F,water?.083:-.11);
  if(water)splash(p,size,t1,seed);
  else{
   const age=t1/(heavy?.78:.65);
   const style=type==='array'?1:gem&&!heavy?2:0;
   pulse(o,size*(.044+(heavy?.74:.9)*sqrt(burst)),age,seed,style);
   if(t1<.69&&(type!=='air'||heavy)){
    const loops=heavy?5:gem?2:1;
    for(let j=0;j<loops;j++){
     const bearing=seed+j*2.47;
     const along=radial(X,Y,bearing),across=radial(radial(X,Y,bearing+TAU/4),f.F,.34+j*.77);
     const sweep=.83+3.7*rng(seed+j*7);
     arc(o,along,across,size*burst*(1.47-.13*j),size*(heavy?.021:.026),j%2?ivory:accent,
         k*strength,bearing+t*3,sweep,swell)
    }
   }
  }
  const shine=(1-ramp(0,.31,t1))*strength;
  if(shine>0)flash(o,f.R,f.U,size*(.22+burst*(heavy?.78:1.14)),ivory,.71*shine);
  const amount=heavy?157:water?84:gem?57:23;
  for(let i=0;i<amount;i++){
   const id=seed+i*13,dir=radial(X,Y,i*2.4+seed*.238);
   dir.multiplyScalar(.42+rng(id)*1.13);
   if(water)dir.addScaledVector(UP,1.89*rng(id+27)+.26);
   else dir.addScaledVector(f.F,(rng(id+27)-.72)*1.2);
   const q=o.clone().addScaledVector(dir,size*burst);
   if(water||earth||gem)q.y-=size*(water?2.55:.65)*t1*t1;
   if(q.y<0)continue;
   const w=size*k*(.004+.014*rng(id+7))*(heavy?.59:1),color=i%4===0?ivory:i%5===1?white:accent;
   if((earth||(gem&&!heavy))&&i<(heavy?38:20)){
    const up=radial(X,Y,i*2.27+t*(9+rng(id)*7)).addScaledVector(f.F,sin(i+t*12)).normalize();
    jewel(q,up,w*(earth?2.12:1.45),w*(earth?3.1:4.6),t*14+i*.17,earth)
   }
   if(water){
    // Spray follows the instantaneous velocity as it falls back to the lake.
    const tangent=dir.clone().multiplyScalar(3*k*k).addScaledVector(UP,-5.1*t1);
    spark(q,tangent,w*1.26,w*(2.4+min(4,tangent.length())),color,strength)
   }else spark(q,dir,w,w*(gem?2:7),color,strength);
   if(i<(water?17:heavy?24:12)&&t1<.63){
    const tail=curve(7,u=>{
     const s=t1*(1-.83*u);
     const b=o.clone().addScaledVector(dir,size*(1-(1-s)**3));
     if(water||earth||gem)b.y-=size*(water?2.55:.65)*s*s;
     return b
    });
    path(tail,size*(water?.027:.016),color,k*strength,water?swell:taper)
   }
  }
  if(heavy&&t1<.56){
   for(let j=0;j<5;j++){
    const a=j*TAU/5+seed;
    const d=radial(f.R,f.U,a);
    lightning(curve(18,u=>o.clone().addScaledVector(d,u*size*burst*1.59)),f.U,f.R,size*.26,j+seed,size*.012,k)
   }
  }
 }
 return {fan,flightPath,crescent,volley,giant,array,crystal,impact}
}
