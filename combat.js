// Sword arts use the simulation clock. A cast follows the rider while it gathers;
// after release each path lives in the same 3D space as the landscape.
const swordArts=(()=>{
 const skills=[
  {id:'volley',key:'KeyJ',label:'青竹峰云剑',delay:.24},
  {id:'giant',key:'KeyK',label:'巨剑术',delay:2.19},
  {id:'array',key:'KeyL',label:'大庚剑阵',delay:6.4},
  {id:'throw',key:'KeyU',label:'巨剑掷',delay:3.41}
 ];
 const fx=makeSwordFX(),paint=makeSwordPainter(fx);
 const casts=[],impacts=[],crystals=[],ray=new G.Raycaster(),hits=[],bounds=new G.Sphere();
 const approach=V();
 const gesture={hand:0,lift:0,seal:0,slice:0,fov:0,kick:0,elevation:0,array:0,stream:0};
 let pointer=null,practiceStart=null,shattered=0,lastImpactSound=-1;
 for(const skill of skills){
  skill.button=$(skill.id);skill.gauge=skill.button.querySelector('.recharge');skill.until=0;
  // Use a stroke, so updating the timer doesn't rebuild a filtered gradient.
  skill.gauge.setAttribute('aria-hidden','true');
  skill.gauge.innerHTML='<svg class="reel" viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" transform="rotate(-90 24 24)" pathLength="100" stroke-dasharray="100"/></svg><strong></strong>';
  skill.circle=skill.gauge.querySelector('circle');skill.timer=skill.gauge.querySelector('strong')
 }
 function clearHold(){pointer=practiceStart=null}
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
  let kind='',crystal=null,enemy=null,limit=len;
  if(testCrystals&&!crystals.length)for(const e of encounters.units){
   if(e.hp<=0)continue;
   for(const {point,size} of e.volumes){
    bounds.set(point,size);
    const hit=bounds.containsPoint(a)?a:ray.ray.intersectSphere(bounds,approach);
    if(hit&&hit.distanceTo(a)<=limit){limit=hit.distanceTo(a);enemy=e;kind='enemy'}
   }
  }
  if(testCrystals)for(const c of crystals){
   const point=ray.ray.intersectSphere(bounds.set(c.point,c.size),V());
   if(point&&point.distanceTo(a)<=limit){limit=point.distanceTo(a);crystal=c;kind='crystal'}
  }
  hits.length=0;
  ray.far=limit;ray.intersectObjects(solids,false,hits);
  if(hits.length){limit=hits[0].distance;kind='stone';crystal=enemy=null}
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
   return {kind:isWater(point.x,point.z)?'water':'land',point}
  }
  return kind?{kind,point:a.clone().addScaledVector(delta,limit),crystal,enemy}:null
 }
 function blocked(a,b){
  const F=b.clone().sub(a);
  return !!trace(a,b,nearby({o:a,F:F.normalize()},a.distanceTo(b)))
 }

 function practice(close=false){
  if(!ready||paused||rift.castingLocked(player))return;
  if(crystals.length){
   crystals.length=0;$('practice').setAttribute('aria-pressed','false');notify('灵晶已收起',.8);return
  }
  const f=frame(player),reach=player.hover&&(close||keys.ShiftLeft||keys.ShiftRight)?27:clamp(156+player.speed*1.6,130,450);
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
  if(!crystals.length)return encounters.targets(f,reach);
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
  else if(k===1)foley.play('draw',.48,.72);
  else if(k===3){foley.play('draw',.28,1.16);foley.play('spin',.51,1,.23)}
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
 function hit(point,f,size,type,heavy,seed,all=false,inArc=null){
  const radius=heavy?size*1.23:size*.78;
  let broken=0;
  for(let j=crystals.length-1;j>=0;j--){
   const c=crystals[j];
   const covered=inArc?inArc(c):c.point.distanceTo(point)<=(all?size*1.54:radius+c.size+.3);
   if(!covered)continue;
   impacts.push({point:c.point,f:c.f,born:T,size:c.size*1.66,type:'crystal',heavy:false,seed:seed+j*41});
   crystals.splice(j,1);shattered++;broken++
  }
  if(broken){
   if(!heavy)foley.play('hit',.17,1.13+.2*rng(seed));
   if(!crystals.length){$('practice').setAttribute('aria-pressed','false');notify('灵晶尽破　·　再按 T 试剑',1.15)}
  }
  if(type!=='air'||heavy)burstSound(heavy,type);
  if(type==='crystal'&&!heavy&&broken)return;
  const event={point,f,size,type,born:T,heavy,seed,array:all};
  impacts.push(event);
  return event
 }
 function cast(k){
  if(!ready||paused||rift.castingLocked(player)||skills[k].until>T+.00001)return;
  const p=player;
  if(!k&&casts.some(c=>!c.kind&&c.closed===null))return;
  leavePortrait(false);
  p.castPose=max(p.castPose,[.91,1.57,2.97,1.69][k]);
  skills[k].until=T+skills[k].delay;
  const c={kind:k,born:T,shots:[],stage:0,rate:1,phase:0,next:.31,serial:0,closed:null,beat:0,chimes:0};
  casts.push(c);summonSound(k);
  if(k===3){
   const f=frame(p),target=inSight(f,690)[0];
   if(target)pace(c,p,target.point,HURL.windup,.54)
  }
  if(k===2)anchorArray(c,p);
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
  c.next=DA_GENG.strike;
  c.span=clamp(d*1.12,158,555);
  c.radius=c.span*.242;
  c.center=center;c.point=dest;c.type=wall?.kind||'array';
  if(!lock)center.y+=c.radius*.12;
  center.y=max(center.y,groundAt(center.x,center.z)+c.radius*.56);
 }

 function shoot(c,p,giant=false){
  const f=frame(p),i=c.serial++,lane=i%4,reach=giant?640:568;
  const list=inSight(f,reach),target=list[giant?0:i%max(1,list.length)];
  const a=paint.spoke(c.phase,lane);
  const pose=giant?paint.throwPose(f,HURL.windup):null;
  const start=giant?pose.butt:paint.streamOrigin(f,a);
  const dest=target?target.point.clone():offset(f,0,0,reach);
  // The near set is reused only while position and aim remain valid.
  if(!c.query||f.o.distanceToSquared(c.query.o)>22**2||f.F.dot(c.query.F)<.999){
   c.query=f;c.solids=nearby(f,reach+90)
  }
  if(giant){
   const ob=trace(f.o,dest,c.solids);
   if(ob)dest.copy(ob.point).addScaledVector(f.F,.25)
  }
  const s={i,lane,a,giant,f,start,dest,target:target?.hp?target:null,generation:target?.generation,length:max(.1,start.distanceTo(dest)),born:T,tip:giant?f.o.clone():start.clone(),
    speed:max(0,p.motion.dot(f.F)*p.speed),distance:0,endTime:Infinity,solids:c.solids};
  c.shots.push(s);
  if(giant){
   s.reach=min(HURL.length,s.length);
   s.launch=pose.dir.clone();
   s.release=start.clone().addScaledVector(s.launch,s.reach);
   const direct=dest.clone().sub(s.release).multiplyScalar(1/max(.001,s.length-s.reach));
   s.swerve=s.launch.clone().sub(direct);
   foley.play('hurl',.59,.93,.29);
   foley.play('bolt',.29,.77,.45,.048);rushSound(2200,165,.84,.26);
  }
 }
 function advanceShot(s,c){
  if(s.endTime!==Infinity)return;
  const t=T-s.born;
  const delay=.17;
  if(s.target?.busy&&s.target.generation===s.generation&&s.target.hp>0&&s.target.point.distanceToSquared(s.dest)<36**2){
   s.dest.lerp(s.target.point,.32);
   s.length=max(.1,s.start.distanceTo(s.dest))
  }
  const distance=min(s.length,s.giant?s.reach+(s.speed+518)*t:s.speed*t+421*(t-delay*(1-exp(-t/delay))));
  const q=paint.flightPath(s,distance);
  const impact=trace(s.tip,q,s.solids,true);
  if(impact||distance>=s.length){
   const point=impact?impact.point:q;
   if(impact)s.distance=mix(s.distance,distance,clamp(point.distanceTo(s.tip)/max(.001,q.distanceTo(s.tip))));
   else s.distance=distance;
   s.tip.copy(point);s.endTime=T;
   if(impact?.enemy){
    encounters.damage(impact.enemy,s.giant?'throw':'volley');
    if(s.giant)for(const e of encounters.units){
     if(e!==impact.enemy&&e.point.distanceTo(point)<38&&!blocked(point,e.point))encounters.damage(e,'splash')
    }
   }
   // Separate physical contacts and coalesce minor bursts at a single
   // point, so a held stream does not fill the lake with overlapping foam.
   if(s.giant||impact?.crystal||!c.lastHit||T-c.lastHit>.104||point.distanceToSquared(c.lastPoint)>196){
    const range=point.distanceTo(player.pos);
    const size=s.giant?clamp(range*.16,2.6,22):clamp(s.distance*.025,.53,7);
    hit(point,s.f,size,impact?.kind||'air',s.giant,s.i*17+Math.floor(T*71));
    // A direct strike on a crystal discharges into its nearby companions.
    // Real obstacles interrupt the arc just as they interrupt the throw.
    if(s.giant&&impact?.crystal)for(const gem of [...crystals]){
     const d=point.distanceTo(gem.point);
     if(d>72||trace(point,gem.point,s.solids))continue;
     impacts.push({type:'chain',point:point.clone(),end:gem.point.clone(),born:T,seed:s.i+gem.side*37,size:d});
     hit(gem.point,s.f,gem.size,'crystal',false,gem.side*45)
    }
    c.lastPoint=point;c.lastHit=T
   }
   return
  }
  s.distance=distance;s.tip.copy(q)
 }
 // Sample a diagonal stroke against the same height field used by the
 // collision ray. Once hit, the furrow stays fixed even if the rider turns.
 function surfaceStroke(point,f,solids){
  const span=clamp(point.distanceTo(f.o)*1.21,5,32);
  const ahead=V().crossVectors(UP,f.R).normalize();
  const mark=[];
  for(let i=0;i<=40;i++){
   const u=i/40,v=u-.5;
   const p=point.clone().addScaledVector(f.R,-span*.93*v)
    .addScaledVector(ahead,span*(-.64*v-.29*v*v));
   p.y=groundAt(p.x,p.z);
   if(p.distanceTo(f.o)>38.01)continue;
   // Do not carry the effect through a wall. The contact itself still
   // owns the hit, so successive sprays never deal additional damage.
   if(mark.length&&solids.length&&i%5===0){
    const q=mark.at(-1);
    const block=trace(q.clone().addScaledVector(UP,.42),p.clone().addScaledVector(UP,.42),solids);
    if(block?.kind==='stone')break
   }
   mark.push(p)
  }
  return mark.length>4?{mark,span}:null
 }
 function slash(c,p){
  // The melee hit volume stops at the fist-to-tip arc. There is no distant
  // projectile. A blocked arc hits the terrain or roof in front of the rider.
  const f=frame(p),solids=nearby(f,39);
  const contact=trace(f.o,offset(f,0,-.74,38),solids,true);
  const point=contact?contact.point:offset(f,0,.09,29);
  const d=point.distanceTo(f.o);
  function inArc(gem){
   const rel=gem.point.clone().sub(f.o),along=rel.dot(f.F);
   return along>=0&&along<=38+gem.size&&abs(rel.dot(f.R))<=3.3+along*.21+gem.size&&
      abs(rel.dot(f.U))<=6+gem.size&&!trace(f.o,gem.point,solids)
  }
  const practice=crystals.length>0;
  const strike=hit(point,f,clamp(.259*d,1.03,10.7),contact?.kind||'air',true,373,false,inArc);
  if(!practice)for(const e of encounters.units)if(e.volumes.some(inArc))encounters.damage(e,'giant');
  c.grounded=strike.type==='land'||strike.type==='water';
  if(c.grounded)strike.stroke=surfaceStroke(point,f,solids);
  foley.play('bolt',.31,.91,.22,.04);rushSound(540,63,.56,.28)
 }
 // Short metal rubs and glancing contacts, alternating across the stereo
 // field. Drive from game time so pause or a released button stops new cues.
 function metal(c,t,dense){
  while(c.beat<=t){
   const j=c.chimes++,a=rng(j*7.1+c.born),b=rng(j*41+22),loud=j%4===0;
   const pan=sin(j*2.41+t)*(.26+.53*b);
   const river=c.kind===0;
   const level=(loud?.148:.078)*(dense?1:.83)*(.81+.33*b);
   foley.play('pass',level,.96+a*.54,pan);
   if(j%3===0||dense&&b>.48){
    const accent=!river&&dense&&j%5===0;
    foley.play(accent?'hit':'glance',(.049+.087*b)*(river?.67:dense?1:.76),.79+.56*b,-pan,.012+.021*a)
   }
   if(j%3===1)foley.play('friction',river?.164:.124,.86+.41*a,pan,.02);
   if(j%7===1)foley.play('draw',river?.065:.094,.88+.53*a,-pan,.027);
   c.beat+=(dense?.044:.064)+.041*b
  }
 }
 function advanceArray(c,t){
  while(c.stage<4&&t>=DA_GENG.waves[c.stage]){
   const n=c.stage++;
   foley.play('draw',.37,1.38-n*.105,n%2?.43:-.43);
   foley.play('bolt',.12+.04*n,1.25-.12*n,n%2?-.49:.49,.081);
   rushSound(560,2790,.34,.105);
  }
  if(t>=DA_GENG.gather&&c.stage===4){
   c.stage=5;foley.play('cleave',.52,.86);
   rushSound(460,2750,.86,.218)
  }
  if(t>=DA_GENG.strike&&c.stage===5){
   c.stage=6;c.rate=1;foley.play('bolt',.39,.77,.28);
   rushSound(840,140,1.16,.19)
  }
  if(t<DA_GENG.release+.08)metal(c,t,t>2.61);
  while(t>=c.next&&c.next<=DA_GENG.release){
   const j=c.serial++,isFloor=c.type==='land'||c.type==='water';
   const q=c.point.clone(),radius=c.radius;
   if(j){
    q.addScaledVector(c.f.R,.39*radius*sin(j*2.61)).addScaledVector(c.f.F,.24*radius*cos(j*4.17));
    if(isFloor)q.y=groundAt(q.x,q.z);
    else q.y+=radius*.174*cos(j*3.7)
   }
   const size=radius*(j?.15+.082*rng(j):.38);
   const kind=isFloor?(isWater(q.x,q.z)?'water':'land'):c.type;
   if(!crystals.length&&j%2===0)for(const e of encounters.units){
    if(e.hp>0&&e.volumes.some(v=>v.point.distanceTo(c.point)<radius+v.size&&!blocked(c.point.clone().addScaledVector(UP,1),v.point)))
     encounters.damage(e,'array')
   }
   hit(q,c.f,size,kind,false,251+j*7,true);
   if(j%4===0)foley.play('cleave',.29,.92+rng(j+31)*.36,.67*sin(j*3.6));
   if(j%5===2)foley.play('bolt',.168,.93+rng(j+11)*.32,.61*cos(j));
   c.next+=.146+.041*rng(j*7)
  }
  return t>DA_GENG.end
 }
 function advanceEdges(c,p,t,held){
  if(!c.kind){
   if(c.closed===null){
    if(!held&&t>=.81)c.closed=t;
    else{
     p.castPose=max(.3,p.castPose);
     while(t>=c.next){
      shoot(c,p);
      c.next+=.022+.007*rng(c.serial*71)
     }
     if(t>=.22)metal(c,t,true)
    }
   }
  }else{
   const ranged=c.kind===3;
   const rises=ranged?HURL.rises:paint.rises;
   while(c.stage<rises.length&&t>=rises[c.stage]){
    const i=c.stage++;
    foley.play(i%2?'draw':'pass',(ranged?.15:.23)+i*.036,1.28-.116*i,.15+i*.097);
    if(i===4)foley.play('cleave',.43,.86,.36)
   }
   if(ranged){
    if(t<1.02&&c.chimes<1){foley.play('friction',.12,1.12,.53,.31);c.chimes++}
    if(t>=HURL.windup&&!c.serial)shoot(c,p,true)
   }else{
    if(!c.serial&&t>=CLEAVE.hit){c.serial++;slash(c,p)}
    return t>1.62
   }
  }
  for(let i=c.shots.length-1;i>=0;i--){
   const s=c.shots[i];
   advanceShot(s,c);
   if(T-s.endTime>(s.giant?.56:.2))c.shots.splice(i,1)
  }
  return !c.shots.length&&(c.kind===3?c.serial>0:c.closed!==null&&t>c.closed+.46)
 }
 function step(p,dt){
  if(rift.castingLocked(p))return;
  const held=!!keys.KeyJ||pointer!==null;
  if(held)cast(0);
  for(let i=casts.length-1;i>=0;i--){
   const c=casts[i];
   updateRate(c,p);
   c.phase+=dt*c.rate;
   const done=c.kind===2?advanceArray(c,c.phase):advanceEdges(c,p,c.phase,held);
   if(done)casts.splice(i,1)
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
   if(c.kind===0){
    const fade=c.closed===null?1:1-ramp(0,.39,t-c.closed);
    gesture.hand=max(gesture.hand,ramp(0,.23,t)*fade);
    gesture.seal=max(gesture.seal,ramp(0,.28,t)*fade*.74);
    gesture.stream=1;
    paint.volley(c,t,f)
   }else if(c.kind===1){
    gesture.lift=ramp(.04,.74,t)*(1-ramp(CLEAVE.start,1.25,t));
    gesture.slice=ramp(CLEAVE.start,1.28,t)*(1-ramp(CLEAVE.end,1.61,t));
    gesture.fov+=4*ramp(.1,.73,t)*(1-ramp(1.21,1.57,t));
    gesture.kick+=.023*exp(-abs(t-CLEAVE.hit)*18);
    paint.melee(c,t,f)
   }else if(c.kind===3){
    gesture.seal=max(gesture.seal,ramp(0,.22,t)*(1-ramp(1.04,1.23,t)));
    gesture.hand=max(gesture.hand,ramp(.84,1.21,t)*(1-ramp(1.37,1.75,t)));
    gesture.fov+=3*ramp(.35,.95,t)*(1-ramp(1.23,1.69,t));
    gesture.kick+=.017*exp(-abs(t-HURL.windup)*21);
    paint.ranged(c,t,f)
   }else{
    const look=ramp(.35,.91,c.aim.dot(f.F));
    const span=ramp(.01,.58,t)*(1-ramp(2.62,3.55,t));
    const finish=ramp(2.54,3.34,t)*(1-ramp(5.15,5.96,t));
    gesture.seal=max(gesture.seal,ramp(0,.23,t)*(1-ramp(2.27,2.79,t)));
    gesture.hand=max(gesture.hand,ramp(2.28,2.85,t)*(1-ramp(4.7,5.52,t)));
    gesture.elevation=(.059*span+.013*finish)*look;
    gesture.fov+=(4*span+2.21*finish)*look;
    gesture.kick+=(.006*exp(-abs(t-2.62)*20)+.009*exp(-abs(t-DA_GENG.strike)*13))*look;
    const surface=c.type!=='array';
    c.visualSpan=surface?c.span:clamp(c.point.distanceTo(f.o)*1.12,min(c.span,124),c.span);
    gesture.array=1;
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
   s.button.classList.toggle('cast',d>s.delay-.21||s===skills[0]&&casts.some(c=>!c.kind&&c.closed===null));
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
 const targetButton=$('practice');
 targetButton.onpointerdown=e=>{if(!e.button)practiceStart=e.timeStamp};
 targetButton.onpointercancel=()=>{practiceStart=null};
 targetButton.oncontextmenu=e=>e.preventDefault();
 targetButton.onclick=e=>{
  const held=e.detail>0&&practiceStart!==null&&e.timeStamp-practiceStart>=440;
  practiceStart=null;practice(held||e.shiftKey)
 };
 const hasLock=p=>inSight(frame(p),640).length>0;
 return {clear,clearHold,step,draw,ui,press,gesture,casts,impacts,crystals,hasLock,fx,blocked}
})();
