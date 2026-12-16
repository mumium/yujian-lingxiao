// Sword arts use the simulation clock. A cast follows the rider while it gathers;
// after release each path lives in the same 3D space as the landscape.
const swordArts=(()=>{
 const skills=[
  {id:'volley',key:'KeyJ',label:'青竹蜂云剑',delay:.79},
  {id:'giant',key:'KeyK',label:'巨剑术',delay:3.6},
  {id:'array',key:'KeyL',label:'大庚剑阵',delay:5.8}
 ];
 const fx=makeSwordFX(),paint=makeSwordPainter(fx);
 const casts=[],impacts=[],crystals=[],ray=new G.Raycaster(),hits=[],bounds=new G.Sphere();
 const gesture={hand:0,lift:0,seal:0,slice:0,fov:0,kick:0,wide:0};
 let pointer=null,shattered=0,lastChime=-1;
 for(const skill of skills){
  skill.button=$(skill.id);skill.gauge=skill.button.querySelector('.recharge');skill.until=0;
  // Use a stroke, so updating the timer doesn't rebuild a filtered gradient.
  skill.gauge.setAttribute('aria-hidden','true');
  skill.gauge.innerHTML='<svg class="reel" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" transform="rotate(-90 24 24)" pathLength="100" stroke-dasharray="100"/></svg><strong></strong>';
  skill.circle=skill.gauge.querySelector('circle');skill.timer=skill.gauge.querySelector('strong')
 }
 function clearHold(){pointer=null}
 function clear(resetTimers=false){
  casts.length=impacts.length=crystals.length=0;shattered=0;lastChime=-1;
  clearHold();fx.hide();$('practice').setAttribute('aria-pressed','false');
  for(const key of Object.keys(gesture))gesture[key]=0;
  if(resetTimers)for(const s of skills)s.until=0
 }
 function frame(p){
  const F=FRONT.clone().applyQuaternion(p.frame),R=EAST.clone().applyQuaternion(p.frame),U=UP.clone().applyQuaternion(p.frame);
  return {o:p.pos.clone().addScaledVector(U,1.25+p.spread*.18),F,R,U}
 }
 function offset(f,x,y,z){
  return f.o.clone().addScaledVector(f.R,x).addScaledVector(f.U,y).addScaledVector(f.F,z)
 }
 // Build a short list once per launch. The palace collision mesh omits its lanterns
 // and ornaments while retaining roof shapes, walls and open passages.
 function nearby(f,range){
  const list=[],axis=new G.Ray(f.o,f.F);
  for(const m of spellSolids){
   const g=m.geometry;
   m.updateWorldMatrix(true,false);
   if(!g.boundingSphere)g.computeBoundingSphere();
   bounds.copy(g.boundingSphere).applyMatrix4(m.matrixWorld);
   if(bounds.center.distanceTo(f.o)>range+bounds.radius+60||axis.distanceToPoint(bounds.center)>bounds.radius+80)continue;
   if(!g.boundingBox)g.computeBoundingBox();
   list.push(m)
  }
  return list
 }
 function trace(a,b,solids,testCrystals=false){
  const delta=b.clone().sub(a),len=delta.length();
  if(len<.0001)return null;
  delta.multiplyScalar(1/len);ray.set(a,delta);ray.near=.001;ray.far=len;
  let kind='',crystal=null,limit=len;
  if(testCrystals)for(const c of crystals){
   const point=ray.ray.intersectSphere(bounds.set(c.point,c.size),V());
   if(point&&point.distanceTo(a)<=limit){limit=point.distanceTo(a);crystal=c;kind='crystal'}
  }
  hits.length=0;
  ray.far=limit;ray.intersectObjects(solids,false,hits);
  if(hits.length){limit=hits[0].distance;kind='stone';crystal=null}
  const gap=d=>a.y+d*delta.y-groundAt(a.x+d*delta.x,a.z+d*delta.z);
  const steps=max(1,Math.ceil(limit/2.25));
  for(let i=0;i<=steps;i++){
   let hi=limit*i/steps;
   if(gap(hi)>0)continue;
   let lo=max(0,hi-limit/steps);
   for(let j=0;j<8;j++){
    const mid=(lo+hi)*.5;
    if(gap(mid)>0)lo=mid;else hi=mid
   }
   const point=a.clone().addScaledVector(delta,lo);
   point.y=groundAt(point.x,point.z);
   return {kind:point.y<.01?'water':'land',point}
  }
  return kind?{kind,point:a.clone().addScaledVector(delta,limit),crystal}:null
 }

 function practice(){
  if(!ready||paused||rift.castingLocked(player))return;
  if(crystals.length){
   crystals.length=0;$('practice').setAttribute('aria-pressed','false');notify('灵晶已收起',.8);return
  }
  const f=frame(player),reach=clamp(156+player.speed*1.6,130,450);
  const solids=nearby(f,reach);
  const wall=trace(f.o,offset(f,0,0,reach),solids);
  const d=wall?min(reach,wall.point.distanceTo(f.o)*.76):reach;
  if(d<18){notify('前方过近，朝开阔处试剑');return}
  shattered=0;
  for(const side of [0,-1,1]){
   const dest=offset(f,side*d*.115,d*(side?.066:.017),d*(side?1.035:1));
   const hit=trace(f.o,dest,solids);
   if(hit)dest.lerpVectors(f.o,hit.point,.85);
   const size=clamp(dest.distanceTo(f.o)*.027,1,9);
   dest.y=max(dest.y,groundAt(dest.x,dest.z)+size*1.3);
   crystals.push({point:dest,size,born:T,side,f})
  }
  $('practice').setAttribute('aria-pressed','true');toastTime=0;
  chime(587,.75,.055);chime(880,1,.034,.11)
 }
 function inSight(f,reach){
  return crystals.filter(c=>{
   const dir=c.point.clone().sub(f.o),len=dir.length();
   return len<reach+c.size&&dir.dot(f.F)>len*.947
  }).sort((a,b)=>abs(a.side)-abs(b.side))
 }
 // Sample and synthesise only during playback. These layers follow the same master
 // volume, pause and mute controls as wind and music.
 let noise=null;
 function chime(freq,duration,gain,delay=0,ratio=1){
  if(!sound||paused)return;
  const t=ac.currentTime+delay;
  for(const [multiple,volume,decay] of [[1,1,1],[2.013,.28,.64],[3.83,.10,.37]]){
   const voice=ac.createOscillator(),volumeNode=ac.createGain(),end=t+duration*decay;
   voice.frequency.setValueAtTime(freq*multiple,t);
   voice.frequency.exponentialRampToValueAtTime(freq*multiple*ratio,end);
   volumeNode.gain.setValueAtTime(.00001,t);volumeNode.gain.exponentialRampToValueAtTime(gain*volume,t+.018);
   volumeNode.gain.exponentialRampToValueAtTime(.00001,end);
   voice.connect(volumeNode).connect(master);voice.start(t);voice.stop(end+.01)
  }
 }
 function rushSound(from,to,seconds,amount,delay=0){
  if(!sound||paused)return;
  if(!noise){
   noise=ac.createBuffer(1,Math.ceil(ac.sampleRate*1.8),ac.sampleRate);
   const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  const t=ac.currentTime+delay,src=ac.createBufferSource(),band=ac.createBiquadFilter(),vol=ac.createGain();
  src.buffer=noise;band.type='bandpass';band.Q.value=.91;
  band.frequency.setValueAtTime(from,t);band.frequency.exponentialRampToValueAtTime(to,t+seconds);
  vol.gain.setValueAtTime(0,t);vol.gain.linearRampToValueAtTime(amount,t+seconds*.18);
  vol.gain.exponentialRampToValueAtTime(.00001,t+seconds);
  src.connect(band).connect(vol).connect(master);src.start(t,Math.random()*.16);src.stop(t+seconds+.01)
 }
 function summonSound(k){
  const pitch=[880,330,587.33][k];
  chime(pitch,.83,.078,0,k===0?1.08:1.5);
  rushSound(390,2970,k===0?.38:.84,.17);
  if(k===2)for(let i=0;i<4;i++)chime([440,587.33,659.25,880][i],1.2,.051,i*.095)
 }
 function burstSound(heavy,type){
  if(T-lastChime<.092&&!heavy)return;
  lastChime=T;
  if(type==='water'){
   // A low splash followed by higher, shorter beads of water.
   rushSound(680,138,heavy?.92:.58,heavy?.63:.30);
   rushSound(3970,740,.69,heavy?.19:.113,.051);
   for(let i=0;i<5;i++)chime(190+rng(i+T)*410,.078+rng(i+57)*.082,.018,i*.059,1.6)
  }else if(type==='stone'||type==='land'){
   rushSound(680,65,.54,heavy?.51:.18);
   if(type==='stone')chime(644,.32,.048,0,.52)
  }else{
   rushSound(heavy?940:1490,heavy?46:134,heavy?.84:.38,heavy?.49:.12)
  }
  if(heavy){
   chime(135,.92,.185,0,.26);
   chime(type==='array'?587.3:293.66,1.35,.068,.03,1.009)
  }
 }
 function hit(point,f,size,type,heavy,seed,all=false){
  const radius=heavy?size*1.23:size*.78;
  let broken=0;
  for(let j=crystals.length-1;j>=0;j--){
   const c=crystals[j];
   const covered=all?c.point.distanceTo(point)<=size*1.54:c.point.distanceTo(point)<=radius+c.size+.3;
   if(!covered)continue;
   impacts.push({point:c.point,f:c.f,born:T,size:c.size*1.66,type:'crystal',heavy:false,seed:seed+j*41});
   crystals.splice(j,1);shattered++;broken++
  }
  if(broken){
   chime(880+shattered*73,1.2,.085);chime(1396.91,.85,.052,.06);
   if(!crystals.length){$('practice').setAttribute('aria-pressed','false');notify('灵晶尽破　·　再按 T 试剑',1.15)}
  }
  if(type!=='crystal'||heavy||!broken)impacts.push({point,f,size,type,born:T,heavy,seed});
  if(type!=='air'||heavy)burstSound(heavy,type)
 }
 function cast(k){
  if(!ready||paused||rift.castingLocked(player)||skills[k].until>T+.00001)return;
  const p=player;
  leavePortrait(false);
  p.castPose=[.59,1.22,.91][k];
  skills[k].until=T+skills[k].delay;
  const c={kind:k,born:T,shots:[],stage:0,rate:1,phase:0};
  casts.push(c);summonSound(k);
  if(k===1){
   const f=frame(p),target=inSight(f,640)[0];
   if(target)pace(c,p,target.point,1.04,.58)
  }
  if(k===2)anchorArray(c,p)
 }
 // A rider can start boosting midway through a cast. Integrate the new rate
 // from this instant rather than jumping to a different pose in the sequence.
 function pace(c,p,point,windup,keep){
  c.focus=point;c.windup=windup;
  c.margin=point.distanceTo(p.pos)*keep;
  updateRate(c,p)
 }
 function updateRate(c,p){
  if(!c.focus||c.phase>=c.windup)return;
  const distance=max(1,c.focus.distanceTo(p.pos)-c.margin);
  c.rate=clamp((c.windup-c.phase)*p.speed/distance,c.rate,2.1)
 }
 function anchorArray(c,p){
  const f=frame(p);c.f=f;
  const reach=min(665,142+p.speed*2.55);
  const lock=inSight(f,655)[0];
  const dest=lock?lock.point.clone():offset(f,0,0,reach);
  const wall=trace(f.o,dest,nearby(f,655));
  if(wall)dest.copy(wall.point);
  const d=f.o.distanceTo(dest);
  const pull=wall?min(d*.19,26):0;
  const center=dest.clone().addScaledVector(f.F,-pull);
  pace(c,p,center,2.47,.30);
  c.radius=clamp((d-pull)*.242,2,127);
  c.center=center;c.point=dest;c.type=wall?.kind||'array';
  if(!lock)center.addScaledVector(f.U,c.radius*.12);
  center.y=max(center.y,groundAt(center.x,center.z)+c.radius*.56);
  c.axis=f.U.clone().multiplyScalar(.812).addScaledVector(f.F,.584);
  c.depth=f.F.clone().multiplyScalar(.812).addScaledVector(f.U,-.584)
 }
 function release(c,i,p){
  const giant=c.kind===1,f=frame(p);
  // The heavy cleave is centred on the formation. Only the individual
  // blades of a volley alternate between separate crystal targets.
  const lock=inSight(f,640),target=lock[giant?0:i%max(1,lock.length)];
  const a=(i-4)*.402;
  const start=giant?f.o.clone():paint.fan(f,i);
  const reach=giant?515:568;
  const dest=target?target.point.clone():offset(f,giant?0:sin(a)*8,giant?0:cos(a)*4,reach);
  const length=max(.01,f.o.distanceTo(dest));
  c.solids??=nearby(f,reach+90);
  const s={i,giant,f,a,start,dest,length,born:T,tip:start.clone(),distance:0,speed:max(0,p.motion.dot(f.F)*p.speed),
   endTime:Infinity,solids:c.solids}; 
  c.shots.push(s);
  if(giant){
   s.edges=Array.from({length:12},()=>start);
   chime(147,1.22,.18,0,.27);rushSound(2860,74,.83,.49);chime(739.99,1.06,.091,.03,.71)
  }else if(i%4===0){
   rushSound(3150,390,.36,.135);chime(1174.66+i*36,.48,.043,0,.63)
  }
 }
 function sweep(s){
  const curve=paint.crescent(s,s.tip,s.distance);
  if(curve.r<.01)return 0;
  // Each part of the wave can break or skim once. A graze on one side
  // does not interrupt the portion of the crescent still over open air.
  for(let j=0;j<s.edges.length;j++){
   const previous=s.edges[j];
   if(!previous)continue;
   const next=curve.edge((j+.5)/s.edges.length);
   const contact=trace(previous,next,s.solids,true);
   if(!contact){s.edges[j]=next;continue}
   s.edges[j]=null;
   if(s.distance<4||contact.point.distanceToSquared(s.tip)<.08*curve.r**2)continue;
   const width=clamp(curve.r*.127,1.27,9.4);
   hit(contact.point,s.f,width,contact.kind,false,613+j*29)
  }
  return curve.r
 }
 function advanceShot(s){
  if(s.endTime!==Infinity)return;
  const t=T-s.born;
  const speed=s.giant?468:412;
  const delay=s.giant?.075:.16;
  const lead=s.giant?46*ramp(0,.095,t):0;
  const distance=min(s.length,lead+t*s.speed+speed*(t-delay*(1-exp(-t/delay))));
  const q=paint.flightPath(s,distance);
  const impact=trace(s.tip,q,s.solids,true);
  if(impact||distance>=s.length){
   const point=impact?impact.point:q;
   if(impact)s.distance=mix(s.distance,distance,clamp(point.distanceTo(s.tip)/max(.001,q.distanceTo(s.tip))));
   else s.distance=distance;
   s.tip.copy(point);s.endTime=T;
   // The shock front spans the width of the visible crescent, including at
   // short release distances when the rider is catching up to the target.
   const size=s.giant?max(8,sweep(s)*.68):clamp(s.distance*.035,1.15,10);
   hit(point,s.f,size,impact?.kind||'air',s.giant,s.i*17+Math.floor(T*71));
   return
  }
  s.distance=distance;s.tip.copy(q);
  if(s.giant)sweep(s)
 }
 function step(p,dt){
  if(rift.castingLocked(p))return;
  // A held J repeats. K and L are edge-triggered only.
  if(keys.KeyJ||pointer!==null)cast(0);
  for(let i=casts.length-1;i>=0;i--){
   const c=casts[i];
   updateRate(c,p);
   c.phase=c.kind===0?T-c.born:c.phase+dt*c.rate;
   const age=c.phase;
   if(c.kind===2){
    if(age>=.78&&c.stage===0){
     c.stage=1;chime(293.66,1.71,.12);chime(880,1.21,.085,.048);rushSound(430,2210,.8,.22)
    }
    if(age>=1.58&&c.stage===1){c.stage=2;rushSound(701,4210,1.08,.24);chime(658,1.24,.06,0,1.99)}
    if(age>=2.47&&c.stage===2){
     c.stage=3;hit(c.point,c.f,c.radius*.87,c.type,true,251,true);chime(988,1.33,.112)
    }
    if(age>3.17)casts.splice(i,1);
   }else{
    const giant=c.kind===1,number=giant?1:9;
    if(giant&&age>.52&&!c.stage){c.stage=1;chime(196,1.03,.13,0,2);chime(784,.8,.065)}
    while(c.shots.length<number&&age>=(giant?1.04:.345+c.shots.length*.024)){
     release(c,giant?4:[0,8,1,7,2,6,3,5,4][c.shots.length],p)
    }
    let finished=c.shots.length===number;
    for(const s of c.shots){
     advanceShot(s);
     if(T-s.endTime<.32)finished=false
    }
    if(finished)casts.splice(i,1)
   }
  }
  for(let i=impacts.length-1;i>=0;i--)if(T-impacts[i].born>1.16)impacts.splice(i,1);
  if(crystals.length&&crystals.every(c=>c.point.distanceTo(p.pos)>780)){
   crystals.length=0;$('practice').setAttribute('aria-pressed','false')
  }
 }
 function draw(p){
  for(const k of Object.keys(gesture))gesture[k]=0;
  if(rift.castingLocked(p)||(!casts.length&&!impacts.length&&!crystals.length)){fx.hide();return}
  fx.begin();
  const f=frame(p);
  for(const c of crystals)paint.crystal(c,T-c.born);
  for(const c of casts){
   const t=c.phase;
   // Open the framing briefly on tall viewports. Overlapping casts share it.
   const end=[.84,1.29,2.53][c.kind];
   gesture.wide=max(gesture.wide,ramp(0,.21,t)*(1-ramp(end,end+.51,t)));
   if(c.kind===0){
    gesture.hand=max(gesture.hand,ramp(0,.24,t)*(1-ramp(.52,.84,t)));
    paint.volley(c,t,f)
   }else if(c.kind===1){
    gesture.lift=ramp(.04,.64,t)*(1-ramp(.94,1.18,t));
    gesture.slice=ramp(.94,1.1,t)*(1-ramp(1.14,1.56,t));
    gesture.fov+=4*ramp(.1,.58,t)*(1-ramp(1.12,1.66,t));
    gesture.kick+=.021*exp(-abs(t-1.075)*18);
    paint.giant(c,t,f)
   }else{
    gesture.seal=ramp(0,.38,t)*(1-ramp(.97,1.4,t));
    gesture.fov+=3.8*ramp(0,.51,t)*(1-ramp(1.65,2.5,t));
    gesture.kick+=.012*exp(-abs(t-2.47)*17);
    paint.array(c,t,f)
   }
  }
  for(const imp of impacts)paint.impact(imp,T-imp.born);
  fx.end()
 }
 function ui(p){
  $('arts').classList.toggle('locked',rift.castingLocked(p));
  for(const s of skills){
   const d=max(0,s.until-T),busy=d>.001;
   s.gauge.classList.toggle('busy',busy);
   s.button.classList.toggle('cast',d>s.delay-.21);
   const disabled=String(busy||rift.castingLocked(p));
   if(s.button.getAttribute('aria-disabled')!==disabled)s.button.setAttribute('aria-disabled',disabled);
   if(busy)s.circle.setAttribute('stroke-dashoffset',(100*d/s.delay).toFixed(1));
   const text=busy&&s.delay>1?(d<1?d.toFixed(1):Math.ceil(d).toString()):'';
   if(s.timer.textContent!==text)s.timer.textContent=text
  }
 }
 function press(code){
  if(code==='KeyT'){practice();return}
  const k=skills.findIndex(s=>s.key===code);
  if(k!==-1)cast(k)
 }
 for(const [k,s] of skills.entries()){
  s.button.onpointerdown=e=>{
   if(!ready||paused||rift.castingLocked(player)||e.button!==0)return;
   if(!sound&&!muted)enableAudio();
   if(!k){s.button.setPointerCapture(e.pointerId);pointer=e.pointerId}
   cast(k)
  };
  s.button.onclick=e=>{if(e.detail===0)cast(k)};
  if(!k)s.button.onpointerup=s.button.onpointercancel=s.button.onlostpointercapture=e=>{if(pointer===e.pointerId)clearHold()}
 }
 $('practice').onclick=practice;
 const hasLock=p=>inSight(frame(p),640).length>0;
 return {clear,clearHold,step,draw,ui,press,gesture,casts,impacts,crystals,hasLock,fx}
})();
