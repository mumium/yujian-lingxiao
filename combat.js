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
 const approach=V();
 const gesture={hand:0,lift:0,seal:0,slice:0,fov:0,kick:0,wide:0,elevation:0,shoulder:0,overlook:0,formation:null};
 let pointer=null,shattered=0,lastImpactSound=-1;
 for(const skill of skills){
  skill.button=$(skill.id);skill.gauge=skill.button.querySelector('.recharge');skill.until=0;
  // Use a stroke, so updating the timer doesn't rebuild a filtered gradient.
  skill.gauge.setAttribute('aria-hidden','true');
  skill.gauge.innerHTML='<svg class="reel" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" transform="rotate(-90 24 24)" pathLength="100" stroke-dasharray="100"/></svg><strong></strong>';
  skill.circle=skill.gauge.querySelector('circle');skill.timer=skill.gauge.querySelector('strong')
 }
 function clearHold(){pointer=null}
 function clear(resetTimers=false){
  casts.length=impacts.length=crystals.length=0;shattered=0;lastImpactSound=-1;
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
  foley.play('draw',.105,1.27)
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
  if(k===0)foley.play('draw',.36,1.13+.09*rng(T));
  else if(k===1)foley.play('draw',.51,.72);
  else for(let i=0;i<3;i++)foley.play('draw',.31-i*.03,1.08-.126*i,(i-1)*.63,i*.126)
 }
 function burstSound(heavy,type){
  if(T-lastImpactSound<.092&&!heavy)return;
  lastImpactSound=T;
  if(type==='water'){
   // A low splash followed by higher, shorter beads of water.
   rushSound(680,138,heavy?.92:.58,heavy?.63:.30);
   rushSound(3970,740,.69,heavy?.19:.113,.051);
  }else if(type==='stone'||type==='land'){
   rushSound(680,65,.54,heavy?.51:.18);
   if(type==='stone'&&!heavy)foley.play('hit',.16,1.28)
  }else{
   rushSound(heavy?940:1490,heavy?46:134,heavy?.84:.38,heavy?.49:.12)
  }
  if(heavy)foley.play('hit',.56,.78)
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
   if(!heavy)foley.play('hit',.17,1.13+.2*rng(seed));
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
  // Only motion towards the formation should shorten the sequence.
  const range=approach.subVectors(c.focus,p.pos).length();
  const speed=c.kind===2?p.speed*max(0,approach.dot(p.motion)/max(.001,range)):p.speed;
  const distance=max(1,range-c.margin);
  c.rate=clamp((c.windup-c.phase)*speed/distance,c.rate,c.kind===2?2.85:2.1)
 }
 function anchorArray(c,p){
  const f=frame(p);c.aim=f.F;
  // Use yaw alone for the formation. The original view ray only selects the hit.
  c.f={o:f.o,R:f.R,U:UP.clone(),F:V().crossVectors(UP,f.R).normalize()};
  const reach=min(665,142+p.speed*2.55);
  const lock=inSight(f,655)[0];
  c.lock=lock;
  const dest=lock?lock.point.clone():offset(f,0,0,reach);
  const wall=trace(f.o,dest,nearby(f,655));
  if(wall)dest.copy(wall.point);
  const d=f.o.distanceTo(dest);
  const center=dest.clone();
  pace(c,p,dest,DA_GENG.strike,.30);
  c.span=clamp(d*1.12,158,555);
  c.radius=c.span*.242;
  c.center=center;c.point=dest;c.type=wall?.kind||'array';
  if(!lock)center.y+=c.radius*.12;
  center.y=max(center.y,groundAt(center.x,center.z)+c.radius*.56);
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
   foley.play('cleave',.69,.86)
  }else{
   // The two edges of each pair arrive from opposite sides in the stereo field.
   const pair=4-abs(i-4);
   foley.play('pass',i===4?.39:i%2?.11:.21,.94+.36*rng(71*i+T),.18*(i-4),.014*pair)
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
    if(age>=.54&&c.stage===0){
     c.stage=1;foley.play('cleave',.25,.82);rushSound(430,1610,.93,.11)
    }
    if(age>=1.43&&c.stage===1){
     c.stage=2;
     for(let j=0;j<7;j++)foley.play('pass',j%2?.11:.24,.76+.49*rng(j+33),.76*cos(j*2.66),j*.097/c.rate);
     rushSound(701,4210,1.1/c.rate,.22)
    }
    if(age>=2.13&&c.stage===2){
     c.stage=3;foley.play('draw',.29,1.24);rushSound(3700,640,.53/c.rate,.21)
    }
    if(age>=2.53&&c.stage===3){
     c.stage=4;foley.play('cleave',.53,.85);
     foley.play('pass',.29,.64,-.23,.33/c.rate)
    }
    if(age>=DA_GENG.strike&&c.stage===4){
     c.stage=5;c.rate=1;hit(c.point,c.f,c.radius*.87,c.type,true,251,true);
     foley.play('bolt',.42,.67,-.22,.048);rushSound(388,47,1.17,.33)
    }
    if(age>DA_GENG.end)casts.splice(i,1);
   }else{
    const giant=c.kind===1,number=giant?1:9;
    if(giant&&age>.52&&!c.stage){c.stage=1;foley.play('draw',.39,.91,.27)}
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
  if(crystals.length&&crystals.every(c=>c.point.distanceTo(p.pos)>780)&&
     !casts.some(c=>c.lock&&c.phase<DA_GENG.strike&&crystals.includes(c.lock))){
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
   const end=[.84,1.29,DA_GENG.strike][c.kind];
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
    const look=ramp(.35,.91,c.aim.dot(f.F));
    const span=ramp(.01,.58,t)*(1-ramp(1.4,2.14,t));
    const finish=ramp(2.51,2.9,t)*(1-ramp(3.07,3.65,t));
    gesture.seal=ramp(0,.23,t)*(1-ramp(.95,1.48,t));
    gesture.hand=max(gesture.hand,ramp(2.2,2.58,t)*(1-ramp(3.23,3.62,t)));
    gesture.elevation=(.098*span+.117*finish)*look;
    gesture.shoulder=ramp(.04,.87,t)*(1-ramp(3.3,4.11,t))*look;
    gesture.fov+=(5.4*span+3.2*ramp(1.28,1.91,t)*(1-ramp(2.18,2.48,t))
      +7.8*exp(-abs(t-2.57)*9)+6.5*finish+6.3*exp(-abs(t-DA_GENG.strike)*9))*look;
    gesture.kick+=(.009*exp(-abs(t-2.54)*20)+.026*exp(-abs(t-DA_GENG.strike)*13))*look;
    const surface=c.type!=='array';
    c.visualSpan=surface?c.span:clamp(c.point.distanceTo(f.o)*1.12,min(c.span,124),c.span);
    const near=1-ramp(.64,.99,c.point.distanceTo(f.o)/c.visualSpan);
    const pitch=surface?ramp(.08,.48,-c.aim.y):0;
    gesture.overlook=max(near,pitch)*ramp(.02,.69,t)*(1-ramp(3.48,4.14,t))*look;
    gesture.formation=c;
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
