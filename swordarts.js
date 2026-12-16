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
 // The wheel is a reservoir, not an ammunition counter. Its spokes keep
 // turning while a separate set of copies peels off in four braids.
 function spoke(t,lane){return lane*TAU/4+t*.45+.27*sin(1.97*t+.74*lane)+.58}
 function ringCenter(f){return at(f,-.28,.42,-.53)}
 function streamOrigin(f,a){
  return ringCenter(f).addScaledVector(radial(f.R,f.U,a),1.6)
 }
 function flightPath(s,d,q=V()){
  const u=clamp(d/s.length);
  if(s.giant){
   // The first 32.65 metres coincide with the blade held just before
   // release. Continue on its tangent, then turn in towards the lock.
   if(d<=s.reach)return s.start.clone().addScaledVector(s.launch,d);
   const span=s.length-s.reach,v=d-s.reach;
   const t=v/max(.001,span);
   return q.lerpVectors(s.release,s.dest,t)
     .addScaledVector(s.swerve,v*exp(-v/39)*(1-t)**2)
  }
  // Tight curves close to the ring; a long sweeping bend, then an unbroken
  // tangent into the selected target. The launch azimuth is sampled once.
  q.lerpVectors(s.start,s.dest,u);
  const fan=(1-u)**1.47;
  const radius=(1.6+.62*d/(1+d/192))*fan;
  const angle=s.a+1.06*(1-exp(-d/15))+3.39*u+.23*sin(9*u+s.lane*1.57)*ramp(0,.035,u);
  q.addScaledVector(s.f.R,-1.6*cos(s.a)*(1-u)+radius*cos(angle));
  q.addScaledVector(s.f.U,-1.6*sin(s.a)*(1-u)+radius*(.81+.19*exp(-d/9))*sin(angle));
  q.addScaledVector(s.f.R,(.32+.16*sin(10*u+s.a))*d*(1-u)**2);
  return q
 }
 function wheel(c,t,f){
  const opacity=ramp(.015,.21,t)*(1-ramp(0,.46,c.closed===null?0:t-c.closed));
  if(opacity<.01)return;
  const o=ringCenter(f),{R:X,U:Y,F:Z}=f;
  const open=ramp(0,.39,t),r=1.58*(.61+.39*open),turn=t*.45;
  const glow=(.55+.45*sin(t*5)**2)*opacity;
  illuminate(at(f,.08,.2,-.36),jade,opacity*(2.1+glow));
  fx.sealDisc(o,X,Y,r*.96,.78*opacity,t*.62,.70);
  for(const [depth,radius,color,width] of [[-.01,.65,gold,.011],[.01,.77,mint,.019],[.065,.91,jade,.043],
    [.10,.929,ivory,.011],[.05,1.02,gold,.014],[-.035,1.15,jade,.019],[-.02,1.163,ivory,.007]]){
   arc(o.clone().addScaledVector(Z,depth),X,Y,r*radius,width,color,opacity*.91)
  }
  for(let i=0;i<72;i++){
   const a=turn+TAU*i/72,dir=radial(X,Y,a),long=i%3===0;
   const show=opacity*ramp((i%12)*.013,.21+(i%12)*.014,t);
   if(show<.01)continue;
   const h=(long?1.12:.83)*(.36+.64*show),float=.036*sin(t*3+i*TAU/9);
   const p=o.clone().addScaledVector(dir,r*(long?1.069:1.023)+float*.52)
    .addScaledVector(Z,float+(long?.105:0));
   const lean=dir.clone().addScaledVector(Z,.095+.049*cos(t*2+a*6)).normalize();
   // Edge-on guards allow the jade blades to be densely packed.
   blade(p,lean,Z,h,0,show,.48+.25*sin(i*.71+t*7),.94+.16*sin(t+i*.35));
   const root=o.clone().addScaledVector(dir,r*.647).addScaledVector(Z,-.068);
   path([root,p],.009,long?ivory:gold,.83*show);
   if(long){
    spark(root,dir,.021*opacity,.047,ivory);
    const tip=p.clone().addScaledVector(lean,h*.55);
    const end=tip.clone().addScaledVector(lean,.15+.27*glow);
    path([tip,end],.019,mint,.69*show,taper);
    if(!(i%12)){
     flash(tip,X,Y,.12+.05*glow,ivory,.73*show);
     const tip2=o.clone().addScaledVector(radial(X,Y,a+.46),r*1.27);
     thunder.arc([tip,tip.clone().lerp(tip2,.5).addScaledVector(dir,.09),tip2],
       .006,.17,Math.floor(t*11)*37+i,.56*glow,1,3,2)
    }
   }
  }
  for(let i=0;i<12;i++){
   const a=TAU*i/12-turn*.67;
   const place=(s,q,z=.03)=>o.clone().addScaledVector(radial(X,Y,a+s),q*r).addScaledVector(Z,z);
   for(const side of [-1,1]){
    const fillet=curve(10,u=>place(side*(.014+.14*swell(u)),.645+.126*u,-.045));
    path(fillet,.009,gold,.88*opacity,swell)
   }
   const q=place(0,.766,-.056);
   spark(q,Z,.023*opacity,.053,gold);
   arc(o,X,Y,r*1.324,.011,i%2?mint:gold,.65*opacity,a,.39,swell);
   for(let j=0;j<4;j++){
    const dist=(t*.69+rng(i*8+j))%1;
    const pt=place(j*.135+dist*.26,1.03+.43*dist,.052+dist*dist*.49);
    spark(pt,pt.clone().sub(o),.011*opacity*swell(dist),.052,mint,.78)
   }
  }
 }
 // Each path is copied to the GPU buffer before the next cluster starts.
 // Keep these vectors for the lifetime of the renderer, including long holds.
 const spinePoints=Array.from({length:9},()=>V()),wakePoints=Array.from({length:5},()=>V());
 const riverPoint=V(),riverAxis=V(),riverShift=V(),riverEnd=V();
 function river(s){
  const d=s.distance,life=1-ramp(0,.19,T-s.endTime);
  if(life<.01||d<.01)return;
  // A common spine per cluster makes terrain collision affordable even
  // during long casts. Copies have individual separation, roll and delay.
  const h=min(23,1.21+.099*d),span=min(d,11+.267*d);
  const tail=spinePoints;
  for(let i=0;i<9;i++)flightPath(s,d-span*i/8,tail[i]);
  const q=tail[0];
  const dir=q.clone().sub(tail[1]).normalize();
  const normal=perpendicular(dir,s.f.U),across=perpendicular(normal,dir);
  const taperIn=ramp(0,2,d),strength=life*(.33+.67*taperIn);
  const sep=(.15+min(5.5,.062*d))*(1-.73*ramp(.74,1,d/s.length));
  // Interleave a second row between the long leaders. The shorter
  // reflections fill the bend without widening the core near the target.
  const n=d<275?10:8;
  for(let j=0;j<n;j++){
   const second=j>=6;
   const delay=j?(second?.29+(j-6)*.62+.49*rng(81*s.i+j):.44+.43*j+.52*rng(s.i+j))*h:0;
   if(delay>d)continue;
   const pt=flightPath(s,d-delay,riverPoint);
   const a=s.a*1.72+j*2.4+.029*d+s.i*.44;
   const shift=riverShift.copy(normal).multiplyScalar(cos(a)).addScaledVector(across,sin(a)).multiplyScalar(j?sep*((second?1.23:.68)+.47*rng(s.i*8+j)):0);
   pt.add(shift);
   const heading=riverAxis.subVectors(pt,flightPath(s,max(0,d-delay-h*.35),riverEnd).addScaledVector(shift,.94)).normalize();
   const len=h*(j?(second?.72:.88)+.47*rng(s.i*5+j):1.42);
   if(!j&&d<40)blade(pt,heading,s.f.U,len,0,strength,.82,s.i*.8+T*4);
   else fx.phantom(pt,heading,len,len*.052,strength,0,s.f.U,j*1.7+T*3.1,.89);
   const wake=wakePoints;
   for(let k=0;k<=4;k++){
    const u=k/4;
    flightPath(s,max(0,d-delay-len*(.24+3.1*u)),wake[k]).addScaledVector(shift,1-u*.31)
   }
   path(wake,len*(second?.028:.045),j%4?jade:ivory,.93*strength,taper);
   if(!j||j===3)spark(riverEnd.copy(pt).addScaledVector(heading,.52*len),heading,.025*len*life,.12*len,ivory);
  }
  path(tail,h*.147,jade,.67*strength,taper);
  path(tail,h*.028,white,.85*strength,taper);
  if(d>2&&s.i%3===0)thunder.arc([q,tail[3],tail[6],tail[8]],h*.014,h*.35,
     s.i*31+Math.floor(T*14)*113,strength*.96,1,3,4)
 }
 function volley(c,t,f){
  wheel(c,t,f);
  for(const s of c.shots)river(s)
 }
 // Both techniques begin with the same physical blade. The short holds
 // between growth pulses are intentional, including at a low frame rate.
 const rises=[.24,.44,.65,.86,1.025];
 function growth(t,sizes){
  let n=1.34;
  for(let i=0;i<rises.length;i++)n=mix(n,sizes[i],ramp(rises[i],rises[i]+.113,t));
  return n
 }
 function bladeAura(o,dir,side,depth,h,time,light,seed){
  const a=seed+Math.floor(time*12)*97;
  for(let j=0;j<3;j++){
   const line=curve(10,u=>{
    const theta=time*6.2+j*2.094+u*6.86;
    return o.clone().addScaledVector(dir,(u*.91-.35)*h)
     .addScaledVector(radial(side,depth,theta),h*(.015+.059*swell(u)))
   });
   path(line,h*.003,j?cold:ivory,.79*light,swell);
   if(j<2)thunder.arc([line[0],line[3],line[7],line[10]],h*.0028,h*.046,a+j*13,.74*light,j?1:0,4,4)
  }
 }
 function cleavePose(f,t){
  const h=growth(t,[1.91,2.84,4.46,11.1,37.5]);
  const raise=ramp(.10,.78,t),align=ramp(.74,1.075,t),cut=ramp(1.043,1.387,t);
  const phi=-.77+1.08*raise+.815*align+.973*cut;
  const side=.73+.14*raise-.25*align-1.20*cut+.067*sin(cut*Math.PI);
  const dir=axis(f,side,cos(phi),sin(phi)).normalize();
  // Raise the grip first. Carry it forward as the sword grows, then
  // follow through below the aim point to finish the diagonal stroke.
  const butt=at(f,.71+.66*raise+.50*align-.57*cut,-.39+1.43*raise-.24*align-.78*cut,
    -.62+1.4*raise+1.8*align+2.46*cut);
  const center=butt.clone().addScaledVector(dir,.452*h);
  const tip=butt.clone().addScaledVector(dir,.99*h);
  return {butt,center,dir,h,tip}
 }
 function melee(c,t,f){
  const v=ramp(.0,.115,t)*(1-ramp(1.255,1.61,t));
  if(v<.008)return;
  const pose=cleavePose(f,t),{dir,h,center,tip}=pose;
  const edge=perpendicular(dir,f.R),right=perpendicular(edge,dir);
  const heat=ramp(.24,1.07,t),turn=.2+1.02*ramp(.7,1.05,t);
  blade(center,dir,edge,h,.061,v,3+heat,turn,.74*v);
  bladeAura(center,dir,right,edge,h,t,.65*v,71);
  illuminate(at(f,.55,.39,.76),cold,v*(2.88+heat*3.34));
  for(let i=0;i<5;i++){
   const age=(t-rises[i])/.32;
   if(age<0||age>=1)continue;
   const o=center.clone().addScaledVector(dir,h*(age*.78-.31));
   arc(o,right,edge,h*(.055+.118*age),.01*h*(1-age),i%2?mint:ivory,(1-age)*v);
   flash(tip,right,edge,h*.19*(1-age),ivory,v)
  }
  if(t>.81){
   const history=u=>cleavePose(f,clamp(t-.328*u,.79,1.387));
   const sweep=v*ramp(.84,1.117,t);
   fx.crescent(history,sweep);
   for(let j=0;j<5;j++){
    const pts=curve(18,u=>{
     const p=history(u);
     return p.butt.clone().lerp(p.tip,.50+.125*j)
    });
    path(pts,h*(j===4?.011:.004),j===4?ivory:j%2?cold:jade,sweep*(j===4?.94:.54),taper)
   }
   const progress=(t-1.11)/.485;
   const middle=at(f,.28,.12,15);
   fx.cut(middle,axis(f,-.83,-.72,.09),axis(f,.42,-.84,.2),28,1.55,progress,.06,v);
   if(t>1.19)for(let j=0;j<3;j++){
    const end=at(f,(j-1.5)*1.04,-.85,j*8+9);
    const a=radial(f.R,f.U,3.8+j*.11);
    fx.cut(end,a,perpendicular(f.F,a),6+j*3,.25+.08*j,(t-1.19-j*.017)/.35,j%2,v)
   }
  }
 }
 function throwPose(f,t){
  const h=growth(t,[1.96,2.65,3.52,6.66,33]);
  const amount=ramp(.92,1.264,t);
  // Four complete revolutions, then the point pitches out of the plane
  // of the spin. Align towards the target before the final growth step.
  const spin=.51+TAU*4*clamp(t/1.03);
  const pitch=.831*ramp(.89,1.208,t);
  const dir=axis(f,cos(spin)*cos(pitch),sin(spin)*cos(pitch),sin(pitch)).normalize();
  const butt=at(f,1.34+.81*ramp(.21,.81,t)-.69*amount,.73+.87*ramp(.13,.81,t)-1.16*amount,-.77+3.97*amount);
  const center=butt.clone().addScaledVector(dir,h*(.454*ramp(.91,1.127,t)));
  return {center,h,dir,butt}
 }
 function ranged(c,t,f){
  if(!c.shots.length){
   const {center,dir,h}=throwPose(f,t);
   const appear=ramp(0,.112,t);
   const face=radial(f.F,f.R,ramp(.85,1.1,t)*1.57);
   const side=perpendicular(dir,face),depth=perpendicular(side,dir);
   blade(center,dir,face,h,0,appear,3+ramp(.24,1.13,t),t*4.32,.72*appear);
   illuminate(at(f,.97,.9,.22),mint,4.5*appear);
   bladeAura(center,dir,side,depth,h,t,appear,47);
   const trace=appear*(1-ramp(.88,1.094,t));
   if(trace>0){
    for(let j=0;j<8;j++){
     const u=(j+1)/9,pose=throwPose(f,t-.088*u);
     fx.phantom(pose.center,pose.dir,pose.h,pose.h*.037,trace*.43*(1-u),.08,face,0,.72)
    }
    for(const sign of [-1,1]){
     const spiral=curve(26,u=>{
      const q=throwPose(f,t-.158*u);
      return q.center.clone().addScaledVector(q.dir,sign*q.h*.529)
     });
     path(spiral,h*.019,sign<0?jade:ivory,.91*trace,taper);
     path(spiral,h*.048,cold,.27*trace,taper);
     spark(spiral[0],dir,h*.033*trace,h*.066,ivory)
    }
    const p=center.clone().addScaledVector(f.F,-.16);
    arc(p,f.R,f.U,h*.61,.013*h,ivory,.49*trace,t*5,TAU*.87,swell);
    fx.sealDisc(p,f.R,f.U,h*.574,.41*trace,t*1.5);
   }
   return
  }
  const s=c.shots[0],d=s.distance,h=33,remain=1-ramp(0,.55,T-s.endTime);
  if(remain<.01||d<.01)return;
  const orientation=v=>flightPath(s,v).sub(flightPath(s,max(0,v-32.65))).normalize();
  const dir=orientation(d);
  const side=perpendicular(dir,s.f.U),depth=perpendicular(side,dir);
  const core=s.tip.clone().addScaledVector(dir,-h*.54);
  const a=1-ramp(0,.12,T-s.endTime),age=T-s.born;
  if(a>.01&&d>31){
   blade(core,dir,depth,h,.076,a,4,age*5.7+.81,.84*a);
   bladeAura(core,dir,side,depth,h,t,.76*a,42)
  }
  // Each echo lags by a fixed travelled distance. Its point and guard
  // follow the same arc the solid blade swept a moment earlier.
  const l=min(305,d);
  const edge=u=>flightPath(s,d-l*u);
  const pts=curve(32,edge);
  path(pts,1.12,cold,.48*remain,taper);
  path(pts,.235,ivory,.82*remain,taper);
  for(let j=0;j<14;j++){
   const head=d-12.7-j*21.9;
   if(head<31)break;
   const tangent=orientation(head),k=1-j/14;
   const point=flightPath(s,head).addScaledVector(tangent,-h*.54);
   fx.phantom(point,tangent,h*(.85+.15*k),h*.041*k,remain*(.05+.55*k),.07,s.f.U,j*.41,1.17)
  }
  for(let i=0;i<3;i++){
   const strand=curve(36,u=>edge(u).addScaledVector(radial(side,depth,i*TAU/3+u*9+t*5.4),(.49+u*2.19)*swell(u)));
   path(strand,.13,i%2?mint:cold,.68*remain,swell);
   thunder.arc(strand.filter((p,k)=>k%6===0),.068,min(2.48,.016*l),Math.floor(t*12)*139+i,remain*.76,i%2,4,4)
  }
  if(age<.52){
   const launchSide=perpendicular(s.launch,s.f.U),launchUp=perpendicular(launchSide,s.launch);
   for(let i=0;i<3;i++){
    const o=s.start.clone().addScaledVector(s.launch,6+i*2.8+age*16);
    arc(o,launchSide,launchUp,(.81+age*17)*(1-i*.13),.044,i?cold:ivory,.69*(1-age/.52),age*7+i,5.62,swell)
   }
  }
 }
 const array=makeDaGeng(fx,{axis,at,radial,curve,arc,flash,swell,taper});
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
  if(effect.type==='chain'){
   if(t<.43)thunder.arc([effect.point,effect.end],effect.size*.011,effect.size*.16,effect.seed+Math.floor(t*12),1-t/.43,1,5,6);
   return
  }
  const {point:p,f,heavy,seed,type}=effect;
  // The hit radius stays physical. Keep local spray and flash readable
  // even when the player casts straight down at their feet.
  const r=effect.array?min(effect.size,1.4+.21*p.distanceTo(player.pos)):effect.size;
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
 return {spoke,streamOrigin,flightPath,volley,melee,ranged,cleavePose,throwPose,rises,array,crystal,impact}
}
