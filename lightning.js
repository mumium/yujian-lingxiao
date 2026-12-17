// Branched gas discharge. Each channel is a world-space tube, with a hot
// conductive core, a blue (or gold) corona and a fainter ionized envelope.
// Branches stay on the same path throughout a leader/return-stroke cycle.
const thunder=(()=>{
 const field=root(scene);
 field.name='风雷 · 放电';
 const geometry=new G.BufferGeometry();
 const capacity=21000,sides=5;
 const buffer=(name,n)=>{
  const attr=new G.BufferAttribute(new Float32Array(capacity*sides*n),n).setUsage(G.DynamicDrawUsage);
  geometry.setAttribute(name,attr);return attr
 };
 const center=buffer('position',3),radial=buffer('normal',3),course=buffer('course',3),amps=buffer('amps',3);
 const links=new G.BufferAttribute(new Uint32Array((capacity-1)*sides*6),1).setUsage(G.DynamicDrawUsage);
 geometry.setIndex(links);geometry.setDrawRange(0,0);
 const material=shader(`
  attribute vec3 course,amps;
  varying vec3 offset,direction,eye;
  varying float gain,warmth,fade;
  void main(){
   eye=cameraPosition-position;
   float distanceToEye=length(eye);
   // Preserve narrow streamers at distance and reduce their flux as they shrink.
   float radius=max(amps.x,distanceToEye*.00076);
   gain=amps.y*pow(min(1.,amps.x/max(.00001,radius)),.55);
   warmth=amps.z;
   fade=smoothstep(.27,1.6,distanceToEye);
   direction=course;
   offset=normal;
   vec3 q=position+radius*3.76*normal;
   gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
  }`,`
  varying vec3 offset,direction,eye;
  varying float gain,warmth,fade;
  uniform float riderDepth;
  void main(){
   vec3 lat=cross(direction,eye);
   float d=abs(dot(offset,lat))/max(.00001,length(lat));
   float edge=clamp(fwidth(d)*.56,.01,.26);
   float core=1.-smoothstep(.115-edge,.30+edge,d);
   float aura=exp(-d*2.78)*(1.-smoothstep(.72,1.,d));
   float sheath=exp(-d*5.3);
   float power=clamp(gain,0.,1.65);
   vec3 blue=mix(vec3(.26,.095,.99),vec3(.18,.79,1.),sheath*1.18);
   vec3 gold=mix(vec3(1.,.36,.02),vec3(1.,.83,.18),sheath);
   vec3 tint=mix(blue,gold,warmth);
   vec3 c=mix(tint,mix(vec3(.87,.974,1.),vec3(1.,.97,.71),warmth),core*.94);
   c+=vec3(.13,.12,.17)*core*power;
   float a=(.46*aura+.52*sheath+.97*core)*power*fade;
   if(warmth>.5&&riderDepth>.01)a*=smoothstep(riderDepth*.84,riderDepth+1.,1./gl_FragCoord.w);
   gl_FragColor=vec4(c,clamp(a,0.,1.));
  }`,{riderDepth},{side:G.DoubleSide,transparent:true,forceSinglePass:true,depthWrite:false});
 const net=mesh(field,geometry,material);net.frustumCulled=false;net.renderOrder=6;
 const cosines=Array.from({length:sides},(_,k)=>cos(k*TAU/sides));
 const sines=Array.from({length:sides},(_,k)=>sin(k*TAU/sides));
 const normal=V(),tangent=V(),u=V(),v=V();
 let count=0,index=0;
 function channel(path,width,power,gold,seed,tip,reach=1){
  const n=path.length;
  if(n<2||power<.018||count+n*sides>center.count)return;
  const first=count;
  for(let j=0;j<n&&j<=(n-1)*reach+1;j++){
   const p=path[j];
   tangent.subVectors(path[min(j+1,n-1)],path[max(0,j-1)]);
   if(tangent.lengthSq()<1e-10)continue;
   tangent.normalize();
   if(count===first||abs(tangent.dot(v))>.975)v.copy(abs(tangent.y)>.90?EAST:UP);
   u.crossVectors(tangent,v).normalize();v.crossVectors(u,tangent);
   const progress=j/(n-1);
   const fluct=.78+.42*rng(seed+23*j);
   const head=reach>=1?1:1-ramp(reach-.05,reach+.06,progress);
   const radius=width*fluct*(tip?pow(max(.004,1-progress),.54):.8+.29*sin(Math.PI*progress));
   const intensity=power*head*(.8+fluct*.28)*(tip?(1-.66*progress):1);
   const start=count;
   for(let k=0;k<sides;k++){
    normal.copy(u).multiplyScalar(cosines[k]).addScaledVector(v,sines[k]);
    center.setXYZ(count,p.x,p.y,p.z);
    radial.setXYZ(count,normal.x,normal.y,normal.z);
    course.setXYZ(count,tangent.x,tangent.y,tangent.z);
    amps.setXYZ(count,radius,intensity,gold);
    if(start!==first){
     const next=start+(k+1)%sides,i=links.array;
     i[index++]=next-sides;i[index++]=count-sides;i[index++]=count;
     i[index++]=count;i[index++]=next;i[index++]=next-sides;
    }
    count++
   }
  }
 }
 // Irregular midpoint subdivision: each new step is displaced in a plane
 // across the previous segment. The endpoints remain pinned to the feathers.
 const binormal=V(),lateral=V(),direction=V();
 function split(out,a,b,displacement,id,depth){
  if(!depth){out.push(b);return}
  direction.subVectors(b,a);
  const length=direction.length();
  if(length<.0001)return;
  direction.multiplyScalar(1/length);
  lateral.crossVectors(direction,abs(direction.y)>.92?EAST:UP).normalize();
  binormal.crossVectors(direction,lateral);
  const angle=TAU*rng(id+.13);
  const r=min(length*.29,displacement)*(.23+.79*rng(id+39));
  const p=a.clone().lerp(b,.36+.28*rng(id+15))
    .addScaledVector(lateral,r*cos(angle)).addScaledVector(binormal,r*sin(angle));
  split(out,a,p,displacement*.54,id*1.91+1,depth-1);
  split(out,p,b,displacement*.53,id*1.91+73,depth-1)
 }
 function branch(path,j,length,width,power,gold,seed,levels,reach){
  if(levels<1||width<.0006||reach<.005)return;
  const p=path[j];
  const d=path[min(path.length-1,j+3)].clone().sub(path[max(0,j-2)]).normalize();
  const side=V().crossVectors(d,abs(d.y)>.93?EAST:UP).normalize();
  const up=V().crossVectors(d,side),angle=rng(seed+46)*TAU;
  const f=d.multiplyScalar(.54+rng(seed+55)*.74).addScaledVector(side,cos(angle)).addScaledVector(up,sin(angle)).normalize();
  const b=p.clone().addScaledVector(f,length);
  const a=[p];split(a,p,b,length*.25,seed+17,levels>1?4:3);
  channel(a,width,power,gold,seed,true,reach);
  if(levels>1&&a.length>5){
   for(let m=0;m<2;m++){
    let j2=Math.floor((.2+.47*rng(seed+m*9))*a.length);
    branch(a,j2,length*(.22+.28*rng(seed+8+m)),width*.55,power*.74,gold,seed*3+m*17,levels-1,clamp((reach-j2/a.length)*2.7))
   }
  }
 }
 // Controls define only contact points. They are never a smoothed spline.
 function arc(controls,width,strength,seed,energy,gold=0,depth=4,forks=6,reach=1,endInAir=false){
  if(energy<=.018||reach<=0||width<.00025)return;
  let path=[controls[0]],span=0;
  for(let n=1;n<controls.length;n++){
   const a=controls[n-1],b=controls[n],d=a.distanceTo(b);
   split(path,a,b,min(strength,d*.32),seed+n*193,depth);
   span+=d
  }
  if(path.length<4)return;
  for(let n=0;n<forks;n++){
   const key=seed+159.71*n;
   const phase=.064+.852*(n+rng(key))/forks;
   if(phase>reach)continue;
   const j=clamp(Math.floor(phase*(path.length-1)),1,path.length-2);
   const thick=n%3===1;
   branch(path,j,span*(thick?.225:.108)*(.77+rng(key+15)*.81),width*(thick?.66:.44),energy*(thick?.86:.7),gold,key,thick?2:1,clamp((reach-phase)*5))
  }
  channel(path,width,energy,gold,seed,endInAir,reach)
 }
 // One leader lights up in 25ms, then two return strokes reuse the same
 // channel. A subsequent discharge has its own shape, delay and brightness.
 function pulse(age,seed){
  const flash=(a,fall)=>a<0?0:exp(-a*fall);
  const strobe=1.34*flash(age-.019,20)+.92*flash(age-.095-rng(seed)*.046,22)
   +.60*flash(age-.191-rng(seed+32)*.055,24);
  const leader=age<.027?.34:0;
  return leader+strobe+.18*(1-ramp(.13,.38,age))
 }
 // Moving contacts transport the channel. Sample new forks only after
 // the return strokes so the leader is legible during fast rolls.
 function restrike(points,width,spread,clock,id,energy,warmth=1,depth=4,forks=4){
  const period=.21+.068*rng(67+id);
  const now=clock+period*rng(19+id);
  const cycle=Math.floor(now/period),age=now-period*cycle;
  const key=997*cycle+id;
  const glow=.24+.77*pulse(age,key);
  arc(points,width,spread,key,glow*energy,warmth,depth,forks,clamp(age/.027))
 }
 function wake(curve,t,i,power){
  const span=i===11?.283:.354;
  const clock=t+(i===11?0:.114),age=clock%span;
  const k=Math.floor(clock/span)+i*751;
  const intensity=power*pulse(age,k)*(1-ramp(.096,.21,age));
  if(intensity<.07)return;
  const end=40+Math.floor(rng(k)*24);
  arc([curve[0],curve[16],curve[30],curve[end]],.014,.47,k*31,intensity,0,4,6,clamp(age/.038),true)
 }
 function gold(chain,up,side,strength,seed,width,energy){
  const small=chain.length<=12;
  const beat=Math.floor((T+seed*.073)*(small?10:8.6));
  const key=seed+beat*997;
  const widthScale=small?.92:.73;
  const anchors=[];
  const step=small?4:chain.length>=28?6:4;
  for(let j=0;j<chain.length-1;j+=step){
   const k=key+71*j,t=j/(chain.length-1),r=strength*sqrt(sin(Math.PI*t));
   anchors.push(chain[j].clone().addScaledVector(up,(rng(k)-.5)*r).addScaledVector(side,(rng(k+.33)-.5)*r))
  }
  anchors.push(chain[chain.length-1]);
  const flare=.64+.59*pow(max(0.,cos(T*47+seed)),2)+rng(key+31)*.24;
  arc(anchors,width*widthScale,strength*.62,key,energy*flare,1,small?3:4,small?3:10)
 }
 const lamps=[-1,1].map(s=>{
  const light=new G.PointLight(s<0?0x68ffce:0x8e99ff,0,8.4,1.7);scene.add(light);return light
 });
 // A leader from a low feather leaves a contact point on the real surface.
 // The contact doesn't follow the wing. Fast passes stretch and break the
 // channel long before its reflected light and small rings have dissipated.
 const contacts=[0,1].map(()=>({point:V(),born:-10,next:0,seed:0}));
 function detach(){
  for(const hit of contacts){hit.born=-10;hit.next=0}
  for(const h of dischargeU.value)h.set(0,0,0,0)
 }
 function groundStroke(i,p,t,start,tangent,open){
  const c=contacts[i],side=wings[i].s;
  const low=p.pos.y-groundAt(p.pos.x,p.pos.z)<6.6;
  if(open>.61&&low&&t>=c.next){
   const seed=Math.floor(t*134.48)*71+109*i;
   c.next=t+.63+.65*rng(seed+21);
   const q=c.point.copy(start).addScaledVector(tangent,side*(.47+1.27*rng(seed+27)))
    .addScaledVector(p.motion,p.speed*.027+1.32*rng(seed+4));
   q.y=groundAt(q.x,q.z)+.053;
   if(start.y<q.y+.6||start.distanceTo(q)>11){c.born=-10;return 0}
   c.seed=seed;c.born=t;
   if(side>0)rift.crackle((.18+.16*p.boost)*open)
  }
  const age=t-c.born;
  if(age<0||age>.63)return 0;
  // Left downwash lifts a ring of water without producing an arc.
  if(side<0){
   dischargeU.value[i].set(c.point.x,c.point.z,open*(1-ramp(.1,.62,age)),age);
   return 0
  }
  const seed=c.seed,hit=c.point,len=start.distanceTo(hit),reach=clamp(age/.024);
  const power=pulse(age,seed)*open*(1-ramp(6.,13.,len));
  if(age>.017)dischargeU.value[i].set(hit.x,hit.z,power*1.29+.74*exp(-age*7.45),age);
  if(power<.065||age>.32)return 0;
  const knee=start.clone().lerp(hit,.37+.21*rng(seed+15))
   .addScaledVector(tangent,side*(.32+rng(seed+41)*.72));
  arc([start,knee,hit],.023,min(.84,len*.17),seed,power*1.16,0,5,10,reach);
  if(reach>=.95){
   for(let j=0;j<5;j++){
    const id=seed+131*j,a=TAU*(j+.45*rng(id))/5;
    const radius=.27+1.15*rng(id+37);
    const edge=hit.clone().add(V(cos(a)*radius,0,sin(a)*radius));
    edge.y=groundAt(edge.x,edge.z)+.065;
    const mid=hit.clone().lerp(edge,.5);
    mid.y+=.06+.16*rng(id+13);
    arc([hit,mid,edge],.013,.095,id+124,power*.94,0,3,2,clamp((age-.019)*29),true)
   }
  }
  return power
 }
 // Stable per-cycle contacts travel with the articulated wing. Outer forks
 // run into open air instead of tracing another copy of its silhouette.
 function step(p,t,tips){
  if(p.spread<.33){detach();return}
  const boost=p.boost,phase=p.warp?rift.age(p):9;
  const open=ramp(.33,.83,p.spread);
  const surge=clamp(max(1-ramp(.12,.75,phase),1-ramp(.1,.54,t-p.wingAt)));
  const tangent=EAST.clone().applyQuaternion(flight.quaternion);
  const up=UP.clone().applyQuaternion(flight.quaternion);
  const forward=FRONT.clone().applyQuaternion(flight.quaternion);
  for(let i=0;i<2;i++){
   const wing=wings[i],s=wing.s;
   const base=wing.shoulder.localToWorld(V(.09,.07,.14));
   const joint=wing.elbow.localToWorld(V(.035,.12,.28));
   const tip=tips[i];
   const contact=wing.elbow.localToWorld(V(.84,-.41,1.26));
   const shock=groundStroke(i,p,t,contact,tangent,open);
   if(s<0){
    lamps[i].position.copy(joint).addScaledVector(forward,-.5);
    lamps[i].intensity=open*(.82+.21*sin(t*5)+1.93*surge);
    continue
   }
   let brightest=.75*shock;
   for(let j=0;j<3;j++){
    const period=[.429,.624,.89][j]+i*.057;
    const offset=j*.146+i*.208;
    const tick=Math.floor((t+offset)/period),age=(t+offset)%period;
    const seed=1843*i+531*j+tick*128.3+27;
    const glow=(j===0?.19:0)+pulse(age,seed)*(j===0?.79:j===1?.96:.69);
    const amp=open*glow*(.89+.35*boost+.38*surge);
    const show=clamp(age/.026);
    if(amp<.048)continue;
    if(j===0){
     // A charged line between two moving physical contacts.
     const knee=joint.clone().addScaledVector(up,.23+.18*rng(seed));
     knee.addScaledVector(forward,-.13-.10*rng(seed+1));
     const fork=wing.elbow.localToWorld(V(1.27,.82+.67*rng(seed+4),.84));
     arc([base,knee,fork,tip],.018,.40,seed,amp,0,4,8,show);
     brightest=max(brightest,amp)
    }else if(j===1){
     const out=rng(seed+74)>.42?-1:1;
     const outer=tip.clone().addScaledVector(tangent,s*(.81+1.06*rng(seed)))
      .addScaledVector(up,out*(.17+.95*rng(seed+71))).addScaledVector(forward,-.39-.38*boost);
     const end=outer.clone().addScaledVector(tangent,s*(.83+1.9*rng(seed+48)))
      .addScaledVector(up,out*(.84+1.88*rng(seed+36))).addScaledVector(forward,.9+1.95*rng(seed+34));
     arc([tip,outer,end],.02,.49,seed,amp,0,4,9,show,true);
     brightest=max(brightest,amp*.76)
    }else if(shock<.12){
     const from=wing.elbow.localToWorld(V(.9+.4*rng(seed+37),-.4,1.12));
     const out=from.clone().addScaledVector(tangent,s*(1.11+rng(seed)))
      .addScaledVector(up,-1.19+rng(seed+23)*2.06).addScaledVector(forward,-.15-.31*boost);
     const end=out.clone().addScaledVector(up,-.25-rng(seed+17)*2.4)
      .addScaledVector(tangent,s*(1+boost*2.8)).addScaledVector(forward,-.39-.51*boost);
     arc([from,out,end],.016,.58,seed,amp,0,5,10,show,true)
    }
   }
   if(surge>.025||boost>.55){
    const key=1511+Math.floor(t*4.45)*251+i*212;
    const far=tip.clone().addScaledVector(tangent,s*(2+2.7*rng(key)))
       .addScaledVector(up,-1.42+2.5*rng(key+1)).addScaledVector(forward,1.7+1.5*surge);
    const end=far.clone().addScaledVector(tangent,s*(6.4+7*rng(key+8)))
      .addScaledVector(forward,6+surge*7).addScaledVector(up,(rng(key+3)-.48)*10);
    const flash=surge*1.33+boost*.72*pulse(t%(1/4.45),key);
    arc([tip,far,end],.024,1.24,key,flash*open,0,5,8,1,true)
   }
   lamps[i].position.copy(joint).addScaledVector(forward,-.51);
   lamps[i].intensity=open*(.16+2.42*brightest+3.1*surge)
  }
 }
 function clear(){
  for(const hit of dischargeU.value)hit.z=0;
  count=index=0;net.visible=false;geometry.setDrawRange(0,0);
  for(const l of lamps)l.intensity=0
 }
 function end(){
  geometry.setDrawRange(0,index);net.visible=index>0;
  if(!index)return;
  for(const a of [center,radial,course,amps,links]){
   a.clearUpdateRanges();a.addUpdateRange(0,a===links?index:count*a.itemSize);a.needsUpdate=true
  }
 }
 clear();
 return {arc,restrike,step,clear,end,gold,field,net,detach,wake}
})();
