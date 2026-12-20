// Analytic 3D choreography. Every effect is rebuilt from simulation time in
// world coordinates, so slow frames cannot change the order of the strikes.
// Finish growing one full revolution before release so the roll is visible
// at full scale, without extending the cast or delaying the impact.
const ART_STRETCH=1.3;
const HURL={windup:1.264,length:33,turns:4,rises:[.175,.345,.515,.685,.855]};
const CLEAVE={start:1.025,hit:1.205,end:1.385};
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
   // The release pose defines the first blade length. The flight then
   // eases in from the shoulder to the selected point.
   // A target already inside the blade is hit immediately. It does
   // not pull the hilt off axis as the sword leaves the shoulder.
   if(s.length<=s.reach)return q.lerpVectors(s.start,s.dest,u);
   if(d<=s.reach)return q.copy(s.start).addScaledVector(s.launch,d);
   const span=s.length-s.reach,v=d-s.reach;
   const t=v/max(.001,span);
   return q.lerpVectors(s.release,s.dest,t)
     .addScaledVector(s.swerve,v*exp(-v/39)*(1-t)**2)
  }
  // Tight curves close to the ring; a long sweeping bend, then an unbroken
  // tangent into the selected target. The launch azimuth is sampled once.
  q.lerpVectors(s.start,s.dest,u);
  // Invert the launch acceleration near the wheel. Collision tests and every
  // trail vertex sample the same path. Inherited motion decays after release.
  if(s.drift){
   const t=2*d/(s.speed+sqrt(s.speed*s.speed+4953*d)+.00001);
   q.addScaledVector(s.drift,t*exp(-t*3.1)*(1-u)**2)
  }
  const fan=(1-u)**1.47;
  const radius=(1.6+(.178-.047*(s.moving||0))*d/(1+d/192))*fan;
  const angle=s.a+1.06*(1-exp(-d/15))+3.39*u+.23*sin(9*u+s.lane*1.57)*ramp(0,.035,u);
  q.addScaledVector(s.f.R,-1.6*cos(s.a)*(1-u)+radius*cos(angle));
  q.addScaledVector(s.f.U,-1.6*sin(s.a)*(1-u)+radius*(.81+.19*exp(-d/9))*sin(angle));
  q.addScaledVector(s.f.R,(.085+.034*sin(10*u+s.a))*d*(1-u)**2);
  return q
 }
 function wheel(c,t,f){
  const opacity=ramp(.015,.21,t)*(1-ramp(0,.46,c.closed===null?0:t-c.closed));
  if(opacity<.01)return;
  const o=ringCenter(f),{R:X,U:Y,F:Z}=f;
  const open=ramp(0,.39,t),r=1.58*(.61+.39*open),turn=t*.45;
  const glow=(.55+.45*sin(t*5)**2)*opacity;
  // Four travelling highlights follow the actual emission angles. Only
  // a newly released braid touches the ring. Older shots stay in the world.
  const emit=[];
  for(let j=c.shots.length-1;j>=0;j--){
   const shot=c.shots[j],age=T-shot.born;
   if(age>.124)break;
   const v=age/.124,charge=(1-v)**.7*opacity;
   const origin=o.clone().addScaledVector(radial(X,Y,shot.a),r);
   const lead=origin.clone().addScaledVector(Z,.53*v);
   arc(lead,X,Y,.041+.25*sqrt(v),.018*(1-v),ivory,charge*.9,shot.a+v*2.14,5.81,swell);
   spark(lead,Z,.021*charge,.14*charge,ivory,charge);
   emit.push([shot.a,charge])
  }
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
   let flare=0;
   for(const [angle,strength] of emit)flare=max(flare,strength*ramp(.973,.999,cos(a-angle)));
   const lean=dir.clone().addScaledVector(Z,.095+.049*cos(t*2+a*6)+.24*flare).normalize();
   // Edge-on guards allow the jade blades to be densely packed.
   blade(p,lean,Z,h,.46*flare,show,.48+.25*sin(i*.71+t*7)+1.22*flare,.94+.16*sin(t+i*.35));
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
     thunder.restrike([tip,tip.clone().lerp(tip2,.5).addScaledVector(dir,.09),tip2],
       .006,.17,t,113+i,(.61+.39*flare)*glow,1,3,3)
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
  const d=s.distance,life=1-ramp(0,.23,T-s.endTime);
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
  const sep=(.087+min(2.2,.026*d))*(1-.73*ramp(.74,1,d/s.length));
  // Interleave a second row between the long leaders. The shorter
  // reflections fill the bend without widening the core near the target.
  // At impact fade the secondary copies first. The leading blade and
  // shared spine continue through the full dissipating trail.
  const n=life<.36?1:life<.72?3:d<275?8:6;
  for(let j=0;j<n;j++){
   const second=j>=5;
   const delay=j?(second?.29+(j-5)*.62+.49*rng(81*s.i+j):.44+.43*j+.52*rng(s.i+j))*h:0;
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
   path(wake,len*(second?.019:.031),j%4?jade:ivory,.93*strength,taper);
   if(!j||j===3)spark(riverEnd.copy(pt).addScaledVector(heading,.52*len),heading,.025*len*life,.12*len,ivory);
  }
  path(tail,h*.105,jade,.58*strength,taper);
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
 const rises=[.24,.44,.65,.86,CLEAVE.start];
 function growth(t,sizes,beats=rises){
  let n=1.34;
  for(let i=0;i<beats.length;i++)n=mix(n,sizes[i],ramp(beats[i],beats[i]+.113,t));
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
 function cleavePose(f,t,floor=groundAt(f.o.x,f.o.z)){
  const h=growth(t,[1.91,2.84,4.46,11.1,37.5]);
  const raise=ramp(.10,.78,t),align=ramp(.74,CLEAVE.start,t),cut=ramp(CLEAVE.start,CLEAVE.end,t);
  // Swing in a tilted plane, from high right to low left. The small bias
  // brings the off-centre grip's blade across the aim ray at contact.
  const angle=.96*(1-2*cut)-.047;
  const side=mix(.73+.14*raise,.8*sin(angle),align);
  const windup=-.77+1.08*raise;
  const up=mix(cos(windup),.6*sin(angle),align);
  const forward=mix(sin(windup),cos(angle),align);
  // When looking down, delay the dip of the point until the physical
  // contact frame. Otherwise much of the upswing can occur underground.
  const dip=clamp(Math.asin(clamp((floor-f.o.y)/37,-1,0))-Math.asin(clamp(f.F.y,-1,1)),0,1.27);
  const clearance=dip*ramp(.34,CLEAVE.start,t)*(1-ramp(CLEAVE.hit,CLEAVE.end,t));
  const dir=axis(f,side,up,forward).normalize().applyAxisAngle(f.R,clearance);
  // Raise the grip first. Carry it forward as the sword grows, then
  // follow through below the aim point to finish the diagonal stroke.
  const butt=at(f,.71+.66*raise+.82*align-1.46*cut,-.39+1.43*raise+.14*align-1.63*cut,
    -.62+1.4*raise+1.55*align+2.96*cut);
  butt.y=max(butt.y,floor+.59,groundAt(butt.x,butt.z)+.83);
  // Lift the full plane of the finishing stroke just enough to clear the
  // highest triangle under its edge, including an upslope beyond contact.
  if(h>3&&dir.y<.73){
   // Keep the stroke in front even if a steep dive carries the tip past vertical.
   const groundDir=V().crossVectors(UP,f.R).multiplyScalar(max(.52,forward)).addScaledVector(f.R,side).normalize();
   const reach=h*.99;
   let slope=-1.55;
   for(let i=1;i<=9;i++){
    const d=i*reach/9;
    const y=groundAt(butt.x+d*groundDir.x,butt.z+d*groundDir.z);
    const margin=.22+.022*h*(1-i/10);
    slope=max(slope,atan2(y+margin-butt.y,d))
   }
   const lift=ramp(0,.07,slope-Math.asin(clamp(dir.y,-1,1)))*ramp(.72,.96,t);
   if(lift>0){
    groundDir.multiplyScalar(cos(slope)).addScaledVector(UP,sin(slope));
    dir.lerp(groundDir,lift).normalize()
   }
  }
  const center=butt.clone().addScaledVector(dir,.452*h);
  const tip=butt.clone().addScaledVector(dir,.99*h);
  return {butt,center,dir,h,tip}
 }
 function melee(c,t,f){
  const v=ramp(.0,.115,t)*(1-(c.grounded?ramp(1.227,1.435,t):ramp(1.255,1.61,t)));
  if(v<.008)return;
  const floor=groundAt(f.o.x,f.o.z);
  const pose=cleavePose(f,t,floor),{dir,h,center,tip}=pose;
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
   const history=u=>cleavePose(f,clamp(t-.36*u,.79,CLEAVE.end),floor);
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
   fx.cut(middle,axis(f,-.8,-.6,.09),axis(f,.6,-.8,.2),36,1.55,progress,.06,v);
   if(t>1.19)for(let j=0;j<3;j++){
    const end=at(f,(j-1.5)*1.04,-.85,j*8+9);
    const a=radial(f.R,f.U,3.8+j*.11);
    fx.cut(end,a,perpendicular(f.F,a),6+j*3,.25+.08*j,(t-1.19-j*.017)/.35,j%2,v)
   }
  }
 }
 // The local Y axis runs from pommel to point. Keep it parallel to the
 // aim ray. Offsetting the grip reveals the blade in shoulder perspective.
 function throwPose(f,t){
  const h=growth(t,[1.96,2.65,3.52,6.66,HURL.length],HURL.rises);
  const charge=ramp(.18,1.19,t),lift=ramp(.12,.68,t);
  const range=clamp(orbit.range,.53,1.42);
  const lateral=range*min(1,cam.aspect/.86);
  const butt=at(f,(3.95+1.94*charge)*lateral,
   (1.78+.33*lift+.82*charge)*range,(-1.53+1.78*ramp(.81,HURL.windup,t))*range);
  const dir=f.F;
  const center=butt.clone().addScaledVector(dir,h*.46);
  return {center,h,dir,butt}
 }
 function throwSpin(t){
  const u=t/HURL.windup;
  // Carry the same angular velocity across release, without a phase reset.
  return .42+TAU*HURL.turns*(u<=1?u*(.79+.21*u):1+1.21*(u-1))
 }
 function spinWake(o,dir,side,depth,h,t,v){
  // The two quillons describe short arcs around the long axis. Turquoise
  // and gold stay on opposite sides, so the roll reads even from the rear.
  const angle=throwSpin(t);
  const giant=ramp(2,HURL.length,h);
  const radius=mix(.073,.062,giant);
  const guard=o.clone().addScaledVector(dir,(-.233-.227*.69*giant)*h);
  // A jade centre with a gilded rim marks the rear of the rotating grip.
  const pommel=o.clone().addScaledVector(dir,-.464*h);
  if(giant>.021){
   arc(pommel,side,depth,h*.012,h*.00077,gold,giant*v*.66);
   for(let j=0;j<3;j++){
    const a=-angle+j*TAU/3;
    arc(pommel,side,depth,h*.015,h*.00058,mint,giant*v*.79,a,.97,swell)
   }
  }
  const hand=(a,r)=>radial(side,depth,-a).multiplyScalar(r);
  for(let i=0;i<2;i++){
   const a=angle+i*Math.PI,c=i?ivory:jade;
   const track=curve(19,u=>guard.clone().add(hand(a-1.92*u,h*(radius+.012*u))));
   path(track,h*.0056,c,.98*v,taper);
   path(track,h*.012,i?gold:cold,.33*v,taper);
   spark(track[0],hand(a+Math.PI*.5,1),.0041*h*v,.011*h,c);
   for(let j=0;j<8;j++){
    const u=(t*2.84+rng(j+51*i))%1;
    const radialDir=hand(a-u*2.39,1);
    const p=guard.clone().addScaledVector(radialDir,h*(radius+u*(.031+.027*rng(j+19))))
     .addScaledVector(dir,h*(rng(j+7)-.52)*u*.17);
    spark(p,hand(a-u*2.39+.5*Math.PI,1),h*.0018*(1-u)*v,h*.0072*(1-u),c,v)
   }
   const helix=curve(34,u=>guard.clone().addScaledVector(dir,((.748+.157*giant)*u-.013)*h)
    .add(hand(a-u*8.36,h*((radius+.004)*(1-u)+.024*swell(u)))));
   path(helix,h*.004,i?gold:mint,.76*v,swell);
   if(i===0)thunder.restrike([helix[0],helix[9],helix[17],helix[26],helix[34]],h*.0024,h*.037,
      t,47,.91*v,1,4,5)
  }
 }
 // Each growth beat draws a ring of sparks inward. Their paths are
 // deterministic so retiming the wind-up also retimes the infall.
 function drawCharge(butt,dir,R,U,h,t,opacity){
  const base=.33+h*.092;
  for(let i=0;i<HURL.rises.length;i++){
   const phase=(t-HURL.rises[i]+.065)/.325;
   if(phase<0||phase>=1)continue;
   const center=butt.clone().addScaledVector(dir,h*(.084+.69*phase));
   const rad=base*(1.67-.87*phase);
   const life=opacity*swell(phase);
   const along=t*2.17+i*1.67;
   const goldBeat=i%2===0;
   for(let j=0;j<3;j++){
    const a=along+j*TAU/3-i*phase;
    arc(center,R,U,rad,h*.0017+.005,goldBeat?gold:cold,life*.67,a,1.84,swell);
   }
   for(let j=0;j<13;j++){
    const key=i*89+j*3,a=along+.79*phase+2.39996*j;
    const outward=radial(R,U,a);
    const p=center.clone().addScaledVector(outward,rad*(.72+.64*rng(key)))
     .addScaledVector(dir,(rng(key+1)-.5)*base*2);
    const drop=dir.clone().addScaledVector(outward,-.47);
    const w=base*(.006+.015*rng(key+2))*life;
    spark(p,drop,w,w*5.7,j%3?ivory:jade,life)
   }
  }
 }
 // The launch leaves two rolled fronts at the casting point and a series
 // of subtler wakes downstream. Their anchors do not follow the camera.
 function breakAir(s,d,age,remain){
  const {R,U}=s.f,dir=s.launch;
  if(age<.74){
   const fade=1-ramp(.065,.74,age);
   const size=min(1,s.length/36);
   for(let i=0;i<2;i++){
    const q=(age-i*.084)/(.64-i*.115);
    if(q<0||q>=1)continue;
    const u=1-(1-q)**3;
    const o=s.start.clone().addScaledVector(dir,(5+i*5+14*u)*size);
    const r=(.94+u*(8.61-2.16*i))*size;
    fx.pressure(o,dir,r,r*.76,q,i?.82:.06,(1-.44*i)*1.14*(1-q*q)*remain);
    for(let k=0;k<3;k++){
     const a=k*TAU/3+q*.9+i;
     arc(o,R,U,r*(.91-.08*i),r*.009,k===i?gold:mint,fade*.84,a,1.41,swell)
    }
   }
   // The eye can follow a brief echo while the real blade has already
   // travelled tens of metres. This fades before reaching the first wake.
   if(age<.265&&d>35&&age>.001){
    const a=age/.265;
    const center=s.start.clone().addScaledVector(dir,HURL.length*.46+11*a*a);
    fx.phantom(center,dir,HURL.length,1.28,.58*(1-a)**2,.085,U,throwSpin(HURL.windup+age*.32),5.94)
   }
   for(let k=0;k<62;k++){
    const u=(age-.105*rng(k*3+1))*(1.57+.92*rng(k+15));
    if(u<=0||u>=1)continue;
    const dirOut=radial(R,U,2.39996*k+u*.63);
    const offset=(1.22+(.21+.93*rng(k+41))*9.4*(1-(1-u)**2))*size;
    const m=dirOut.clone().addScaledVector(dir,1.4+u*5).normalize();
    const p=s.start.clone().addScaledVector(dir,size*(3+u*(7+32*rng(11*k))))
     .addScaledVector(dirOut,offset);
    const width=(.009+.039*rng(k+67))*(1-u)*size;
    spark(p,m,width,width*(4+19*u),k%4?mint:gold,fade);
    if(k%7===0)path([p,p.clone().addScaledVector(m,-.41-2.9*u)],width*1.36,ivory,fade,taper)
   }
  }
  for(const [i,at] of [56,129,245,412,565].entries()){
   if(d<at)break;
   const q=(age-(at-s.reach)/(518+s.speed))/.53;
   if(q<0||q>=1)continue;
   const origin=flightPath(s,at),forward=flightPath(s,at+1).sub(origin).normalize();
   const r=(.076+.23*sqrt(q))*at;
   fx.pressure(origin,forward,r,r*.92,q,.12+.19*(i%2),.92*remain*(1-q));
  }
 }
 function ranged(c,t,f){
  if(!c.shots.length){
   const {center,dir,h,butt}=throwPose(f,t);
   const appear=ramp(0,.112,t),turn=throwSpin(t);
   blade(center,dir,f.U,h,0,appear,5+ramp(.24,1.13,t),turn,.64*appear);
   illuminate(at(f,.97,.9,.22),mint,4.5*appear);
   spinWake(center,dir,f.R,f.U,h,t,appear);
   drawCharge(butt,dir,f.R,f.U,h,t,appear);
   const trace=appear*(1-ramp(.77,1.014,t));
   if(trace>0){
    const p=butt.clone().addScaledVector(dir,h*.32);
    const r=.46+.176*h;
    fx.sealDisc(p,f.R,f.U,r,.51*trace,turn*.19,.28);
    for(let j=0;j<3;j++){
     arc(p,f.R,f.U,r*(1.1-.144*j),r*.022,j?jade:ivory,.79*trace,-turn+j*TAU/3,1.61,swell)
    }
   }
   return
  }
  const s=c.shots[0],d=s.distance,h=HURL.length,remain=1-ramp(0,.74,T-s.endTime);
  if(remain<.01||d<.01)return;
  const orientation=v=>flightPath(s,v).sub(flightPath(s,max(0,v-h))).normalize();
  const dir=s.length<=h?s.launch:orientation(d);
  const side=perpendicular(dir,s.f.U),depth=perpendicular(side,dir);
  const core=s.tip.clone().addScaledVector(dir,-h*.54);
  const a=1-ramp(0,.12,T-s.endTime),age=T-s.born;
  if(a>.01&&d>31){
   const time=HURL.windup+age/ART_STRETCH;
   blade(core,dir,depth,h,.076,a,6,throwSpin(time),.84*a);
   spinWake(core,dir,side,depth,h,time,.89*a)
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
   fx.phantom(point,tangent,h*(.85+.15*k),h*.041*k,remain*(.05+.55*k),.07,s.f.U,throwSpin(HURL.windup+(age-(d-head)/(518+s.speed))/ART_STRETCH),5.5)
  }
  for(let i=0;i<3;i++){
   const strand=curve(36,u=>edge(u).addScaledVector(radial(side,depth,i*TAU/3+u*9+t*5.4),(.49+u*2.19)*swell(u)));
   path(strand,.13,i%2?mint:cold,.68*remain,swell);
   thunder.restrike(strand.filter((p,k)=>k%6===0),.073,min(3.79,.023*l),age,414+i,remain*.87,i%2,4,6)
  }
  breakAir(s,d,age,remain)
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
 function drawStroke(stroke,t,seed){
  const {mark,span}=stroke,n=mark.length;
  const lead=ramp(0,.174,t),end=min(n,2+Math.floor(lead*(n-2)));
  const fade=1-ramp(.19,.84,t);
  const scale=min(span,6+.9*mark[n>>1].distanceTo(player.pos));
  if(fade>.01){
   const track=[];
   for(let i=0;i<end;i++){
    const p=mark[i];
    const rise=p.y<.01?.089:.14;
    track.push(p.clone().addScaledVector(UP,rise+.13*fade))
   }
   path(track,scale*.023,0x064f64,.84*fade,swell);
   path(track,scale*.0119,mint,fade,swell);
   path(track,scale*.005,ivory,fade,swell);
   if(t<.24)flash(track[end-1],EAST,UP,scale*.109*(1-t/.24),ivory,fade);
   if(t<.49){
    const points=track.filter((p,i)=>!(i%7));
    points.push(track[end-1].clone().addScaledVector(UP,.18));
    thunder.arc(points,scale*.0028,scale*.078,seed+Math.floor(t*8),fade*.88,1,4,5)
   }
   for(let i=0;i<46;i++){
    const u=rng(seed+i*19),age=(t-.167*u)*1.84;
    if(age<=0||age>=1)continue;
    const p=mark[Math.floor((n-1)*u)],dir=radial(EAST,FRONT,i*2.4);
    const lift=.04+.23*rng(i+11);
    const v=dir.multiplyScalar(.035+.12*rng(i+32)).addScaledVector(UP,lift);
    const q=p.clone().addScaledVector(v,scale*(1-(1-age)**3));
    q.y+=.15-scale*.19*age*age;
    v.multiplyScalar(3*(1-age)**2).addScaledVector(UP,-age*.38);
    spark(q,v,scale*.0027*(1-age),scale*.015*(1-age),i%4?ivory:mint)
   }
  }
  for(let j=0;j<=6;j++){
   const u=(j+.3)/6.6,age=(t-.165*u)/.83;
   if(age<=0||age>=1||j===3)continue;
   const p=mark[Math.floor((n-1)*u)],id=seed+j*17;
   const size=scale*(.067+.046*rng(id));
   if(p.y<.01)splash(p,size,age,id);
   else fx.ground.burst(p,size,age,id,region(p))
  }
 }
 function impact(effect,t){
  if(effect.type==='chain'){
   if(t<.43)thunder.arc([effect.point,effect.end],effect.size*.011,effect.size*.16,effect.seed+Math.floor(t*12),1-t/.43,1,5,6);
   return
  }
  const {point:p,f,heavy,seed,type}=effect;
  if(effect.stroke)drawStroke(effect.stroke,t,seed);
  // The hit radius stays physical. Keep local spray and flash readable
  // even when the player casts straight down at their feet.
  const r=effect.array?min(effect.size,1.4+.21*p.distanceTo(player.pos)):effect.size;
  const water=type==='water',gem=type==='crystal',earth=type==='land'||type==='stone';
  const zone=type==='land'?region(p):0;
  if(zone)fx.ground.burst(p,min(r*(heavy?1.12:1.23),1.13+.196*p.distanceTo(player.pos)),
    t/(heavy?1.16:effect.array?1.04:.9),seed,zone);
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
  // Small, distant volley bursts share the same flash and expanding
  // arcs. Avoid building subpixel debris trails behind the flash.
  const distant=!heavy&&!effect.array&&!gem&&p.distanceToSquared(cam.position)>225**2;
  const amount=distant?(water?22:9):heavy?157:water?84:gem?57:23;
  for(let i=0;i<amount;i++){
   const id=seed+i*13,dir=radial(X,Y,i*2.4+seed*.238);
   dir.multiplyScalar(.42+rng(id)*1.13);
   if(water)dir.addScaledVector(UP,1.89*rng(id+27)+.26);
   else dir.addScaledVector(f.F,(rng(id+27)-.72)*1.2);
   const q=o.clone().addScaledVector(dir,size*burst);
   if(water||earth||gem)q.y-=size*(water?2.55:.65)*t1*t1;
   if(q.y<0)continue;
   const w=size*k*(.004+.014*rng(id+7))*(heavy?.59:1),color=i%4===0?ivory:i%5===1?white:accent;
   if((type==='stone'||zone===2||(gem&&!heavy))&&i<(heavy?38:20)){
    const up=radial(X,Y,i*2.27+t*(9+rng(id)*7)).addScaledVector(f.F,sin(i+t*12)).normalize();
    jewel(q,up,w*(earth?2.12:1.45),w*(earth?3.1:4.6),t*14+i*.17,earth)
   }
   if(water){
    // Spray follows the instantaneous velocity as it falls back to the lake.
    const tangent=dir.clone().multiplyScalar(3*k*k).addScaledVector(UP,-5.1*t1);
    spark(q,tangent,w*1.26,w*(2.4+min(4,tangent.length())),color,strength)
   }else spark(q,dir,w,w*(gem?2:7),color,strength);
   if(i<(distant?3:water?17:heavy?24:12)&&t1<.63){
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
