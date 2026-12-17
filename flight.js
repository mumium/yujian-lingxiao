// The view, the rider and the velocity are independent. F/R in frame are the
// camera navigation axes; banking and the impact kick are purely visual.
let player,T=0,last=0,paused=false,ready=false,hidden=false,keys={},boostHeld=false,toastTime=0;
const gems=Array.from({length:9},()=>$('gems').appendChild(document.createElement('i')));
const orbit={yaw:0,pitch:0,range:1,portrait:false};
const maxPitch=1.46,FLIGHT_CEILING=1260;
const shortArc=a=>atan2(sin(a),cos(a));
const orientation=new G.Euler(0,0,0,'YXZ');
function face(q,yaw,pitch){return q.setFromEuler(orientation.set(pitch,-yaw,0,'YXZ'))}
function atRest(p,yaw){
 Object.assign(p,{yaw,pitch:0,heading:yaw,tilt:0,bank:0,turn:0,roll:0,spin:0,hover:true,speed:0,
  boost:0,extra:0,dive:0,hit:0,castPose:0,combo:0,coast:0,warp:0,flash:0,lookSide:0,wingAt:-20,wingBeat:0,wingEffort:0});
 face(p.frame,yaw,0);p.avatar.copy(p.frame);p.motion.copy(FRONT).applyQuaternion(p.frame);
 Object.assign(orbit,{yaw,pitch:0,range:1,portrait:false});
 clearInput();clearTrails();motes.length=petals.length=sparks.length=0;
 rift.clear();thunder.clear();thunder.detach()
}
function reset(){
 swordArts.clear(true);
 selectOcean(false);
 player={displayName:identity.name,pos:V(0,36,208),frame:new G.Quaternion(),avatar:new G.Quaternion(),motion:V(),
  distance:0,wing:false,spread:0,cd:0,night:0,score:0,round:0};
 atRest(player,0);
 for(const cell of [mainland,starSea])for(const g of cell.gates)g.cool=0;
 T=0;toastTime=0;lightRealm(0);updateControls();$('realm').textContent='云阙仙洲';wrapWorld(player.pos);
}
function travelTo(n){
 const p=player;if(!ready)return;
 swordArts.clear();toastTime=0;
 selectOcean(n===6);
 const [x,z,y,yaw]=[[0,208,36,0],[-1660,385,242,0],[0,1336,356,Math.PI],[1640,234,4.8,0],[1640,-1220,26,0],[0,770,58,0]][n-1];
 p.pos.set(x,n>=4?groundAt(x,z)+y:max(groundAt(x,z)+12,y),z);
 atRest(p,yaw);
 wrapWorld(p.pos);avoidTerrain(p.pos);wrapWorld(p.pos);testGates(p,p.pos,0);
 updateControls();if(paused)pause();
}
function updateControls(){
 let p=player;
 $('wing').classList.toggle('on',p.wing);$('mode').textContent=p.wing?'风雷翅':'御剑';
 $('wingText').textContent=p.wing?'御剑':'风雷翅';
}
function notify(txt,span=1.6){$('toast').textContent=txt;toastTime=span}
function toggleWing(){
 if(paused||player.warp)return;
 player.wing=!player.wing;player.wingAt=player.wing?T:-20;
 updateControls();
 if(player.wing)foley.play('wing',.59);
 else foley.play('pass',.21,.75,-.36)
}

function warp(){
 const p=player;
 if(!ready||paused||p.warp||p.cd>0)return;
 swordArts.clear();
 leavePortrait(false);
 rift.jump(p);
 updateControls();toastTime=0;
}
let ac,master,wind,filter,wingBreeze,sound=false,muted=false;
let suspendTimer;
function syncAudio(){
 clearTimeout(suspendTimer);
 const audible=sound&&!paused;
 if(audible)ac.resume();
 master.gain.setTargetAtTime(audible?.58:0,ac.currentTime,.05);
 if(!audible)suspendTimer=setTimeout(()=>{if(paused||!sound)ac.suspend()},300)
}
function enableAudio(){
 if(!window.AudioContext)return;
 if(!ac){
  ac=new AudioContext();master=ac.createGain();master.gain.value=0;
  // Keep simultaneous sword, thunder and impact peaks within headroom.
  const limiter=ac.createDynamicsCompressor();
  limiter.threshold.value=-4;limiter.knee.value=3;limiter.ratio.value=10;
  limiter.attack.value=.002;limiter.release.value=.086;
  master.connect(limiter).connect(ac.destination);
  const buffer=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),d=buffer.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const src=ac.createBufferSource();src.buffer=buffer;src.loop=true;filter=ac.createBiquadFilter();
  wind=ac.createGain();wind.gain.value=0;filter.type='lowpass';src.connect(filter).connect(wind).connect(master);src.start();
  const gust=ac.createBiquadFilter();gust.type='bandpass';gust.frequency.value=1440;gust.Q.value=.82;
  wingBreeze=ac.createGain();wingBreeze.gain.value=0;src.connect(gust).connect(wingBreeze);
  if(ac.createStereoPanner){
   const left=ac.createStereoPanner();left.pan.value=-.66;wingBreeze.connect(left).connect(master)
  }else wingBreeze.connect(master);
 }
 sound=true;muted=false;syncAudio();startScore();$('audio').classList.remove('silent')
}
function toggleAudio(){
 if(!sound){enableAudio();tone(659,.7,.08);return}
 sound=false;muted=true;syncAudio();$('audio').classList.add('silent')
}
$('audio').classList.add('silent');$('audio').onclick=toggleAudio;
addEventListener('pointerdown',e=>{if(!paused&&!sound&&!muted&&!$('audio').contains(e.target))enableAudio()});
function tone(freq,dur,vol,end=freq){
 if(!sound)return;
 const s=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime;
 s.frequency.setValueAtTime(freq,t);s.frequency.exponentialRampToValueAtTime(end,t+dur);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vol,t+.035);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 s.connect(g).connect(master);s.start(t);s.stop(t+dur)
}

function hitGate(g){
 let p=player;
 g.cool=12;p.score++;p.combo++;p.extra=1.62;p.hit=1;
 burst(p.pos);tone([523.25,587.33,659.26,783.99,880][(p.combo-1)%5],1.55,.14);
 if(p.score===9){
  p.round++;p.score=0;p.cd=0;notify('九环圆满　·　跃迁已就绪',2.4);tone(1046,2,.1);tone(784,1.8,.1)
 }else notify(p.combo>1?'灵环连穿　× '+p.combo:'灵环入阵　·　遁速提升',1.15)
 updateControls()
}
function testGates(p,prev,dt){
 for(const g of gates){
  g.cool=max(0,g.cool-dt);
  g.g.visible=g.cool<=0&&g.g.position.distanceTo(p.pos)<935;
  // positionBefore was taken after any instantaneous jump. Only physical
  // movement since arrival can cross a gate during the camera recoil.
  if(!g.g.visible)continue;
  let a=tmpA.subVectors(prev,g.g.position).dot(g.normal),b=tmpV.subVectors(p.pos,g.g.position).dot(g.normal);
  if(a*b<=0&&a!==b&&tmpV.lerpVectors(prev,p.pos,a/(a-b)).distanceTo(g.g.position)<12)hitGate(g)
 }
}
const moveIntent=V(),positionBefore=V(),rightAxis=V(),lookAxis=V();
function step(dt){
 const p=player;T+=dt;toastTime-=dt;
 const chase=(x,y,k)=>smooth(x,y,k,dt);
 const axes=readMovement();
 if(orbit.portrait&&axes.lengthSq()>.0001)leavePortrait(false);
 const previousYaw=p.yaw;
 if(!rift.locked(p))steer(dt);
 p.yaw=chase(p.yaw,orbit.yaw,29);
 p.pitch=chase(p.pitch,orbit.pitch,25);
 if(abs(p.yaw-orbit.yaw)<1e-5)p.yaw=orbit.yaw;
 if(abs(p.pitch-orbit.pitch)<1e-5)p.pitch=orbit.pitch;
 face(p.frame,p.yaw,p.pitch);
 lookAxis.copy(FRONT).applyQuaternion(p.frame);
 rightAxis.copy(EAST).applyQuaternion(p.frame);
 // D and A are horizontal strafes even if looking almost straight up. The
 // direction of W/S includes the vertical pitch, without auto-levelling.
 moveIntent.copy(lookAxis).multiplyScalar(axes.z).addScaledVector(rightAxis,axes.x).addScaledVector(UP,axes.y);
 const amount=min(1,axes.length());
 p.hover=amount<.001||moveIntent.lengthSq()<.000001;
 const fast=!p.hover&&(keys.ShiftLeft||keys.ShiftRight||boostHeld);
 p.boost=chase(p.boost,fast?1:0,fast?5.9:10);
 p.spread=chase(p.spread,p.wing?1:0,7.8);
 // Integrate the beat instead of multiplying elapsed time by the current
 // speed. Switching boost never moves the wings to a different stroke.
 p.wingEffort=chase(p.wingEffort,p.boost,4.6);
 p.wingBeat=(p.wingBeat+dt*3.91*(1+.091*p.wingEffort))%TAU;
 p.extra=max(0,p.extra-dt);p.cd=max(0,p.cd-dt);p.hit=max(0,p.hit-dt*1.48);
 p.castPose=max(0,p.castPose-dt);
 p.turn=chase(p.turn,clamp((p.yaw-previousYaw)/max(dt,.0001),-1.8,1.8),10);
 if(p.spin>0){p.spin=max(0,p.spin-dt);p.roll=p.spinDir*TAU*ease(1-p.spin/.88)}else p.roll=0;
 positionBefore.copy(p.pos);
 if(!p.hover){
  p.motion.copy(moveIntent).normalize();
  const descent=clamp(-p.motion.y);
  p.dive=chase(p.dive,descent,3.5);
  const targetSpeed=(p.wing?64:46.67)+p.boost*(p.wing?104:88)+24*clamp(p.extra)+p.dive*53;
  p.speed=chase(p.speed,amount*targetSpeed,11.2);
  p.pos.addScaledVector(p.motion,p.speed*dt);
  p.pos.y=clamp(p.pos.y,groundAt(p.pos.x,p.pos.z)+.65,FLIGHT_CEILING);
  avoidTerrain(p.pos);
  p.pos.y=max(p.pos.y,groundAt(p.pos.x,p.pos.z)+.65);
  const moved=p.pos.distanceTo(positionBefore);
  p.distance+=moved;
  if(moved<.12*p.speed*dt)p.speed*=.76;
  wrapWorld(p.pos)
 }else{
  // No cruise, drift or invented travel after the controls are released.
  p.speed=0;p.dive=chase(p.dive,0,10);
  updateLevels(p.pos,false)
 }
 p.coast=chase(p.coast,clamp(p.speed/64),p.hover?7:10);
 const aiming=p.castPose>0||p.warp>.35;
 let heading=p.heading,tilt=0;
 if(aiming){heading=p.yaw;tilt=p.pitch*.72}
 else if(!p.hover){
  if(hypot(p.motion.x,p.motion.z)>.005)heading=atan2(p.motion.x,-p.motion.z);
  tilt=Math.asin(clamp(p.motion.y,-1,1));
  const low=(p.pos.y-groundAt(p.pos.x,p.pos.z)-.65)/4;
  if(tilt<0)tilt*=clamp(low);
  if(tilt>0)tilt*=clamp((FLIGHT_CEILING-p.pos.y)/13);
 }
 const delta=shortArc(heading-p.heading);
 p.heading+=delta*(1-exp(-(aiming?22:13.4)*dt));
 p.tilt=chase(p.tilt,tilt,aiming?19:11);
 face(p.avatar,p.heading,p.tilt);
 p.bank=chase(p.bank,p.hover?0:clamp(-.25*p.turn-.38*delta,-.65,.65),7.9);
 p.lookSide=chase(p.lookSide,p.hover&&!orbit.portrait?clamp(shortArc(p.yaw-p.heading),-.5,.5):0,6);
 rift.step(p,dt);
 testGates(p,positionBefore,dt);swordArts.step(p,dt);
 if(sound){
  filter.frequency.setTargetAtTime(320+p.speed*4.4+(p.pos.y<3?780:0)+p.warp*1480,ac.currentTime,.08);
  wingBreeze.gain.setTargetAtTime(p.spread*(.012+.048*clamp(p.speed/140))*(.82+.18*sin(p.wingBeat)),ac.currentTime,.08);
  wind.gain.setTargetAtTime(.009+.126*clamp(p.speed/140)+p.warp*.25+(p.pos.y<3?.09*p.coast:0),ac.currentTime,.08)
 }
}
// Keep the orbit clear when the pilot skims a ridge, turns inside the gate,
// or looks underneath a bridge. Group collision meshes by their world cell
// so only the nearby roofs or rock faces ever need a ray/triangle test.
const cameraRay=new G.Raycaster(),boom=V(),probe=V(),cameraHits=[];
const cameraSolids=new Map(),cameraSites=new Set();
function clearCameraArm(center){
 const eye=cam.position;
 const length=boom.subVectors(eye,center).length();
 if(length<.001)return;
 if(!cameraSolids.size){
  for(const m of spellSolids){
   let g=m.parent;
   while(g&&!g.userData.origin)g=g.parent;
   if(!g)continue;
   if(!cameraSolids.has(g))cameraSolids.set(g,[]);
   cameraSolids.get(g).push(m)
  }
 }
 // Sample the segment as well as its end. A tall lip in the middle can
 // hide the rider even when both the eye and the feet are above ground.
 const steps=max(2,Math.ceil(length/.87));
 let lift=0;
 for(let j=1;j<=steps;j++){
  const k=j/steps;
  probe.lerpVectors(center,eye,k);
  lift=max(lift,(groundAt(probe.x,probe.z)+.38-probe.y)/k)
 }
 if(lift>0){
  // An upward look close to water has very little space behind it. Trade
  // a little distance for pitch before letting the ground limit the camera.
  if(eye.y<center.y&&length>4.6){
   const pull=clamp(lift/(center.y-eye.y),0,1-4.6/length);
   eye.lerp(center,pull);lift*=1-pull
  }
  eye.y+=lift
 }
 const reach=boom.subVectors(eye,center).length();
 cameraSites.clear();
 for(const o of obstacles){
  const g=o.g;if(!g.visible||cameraSites.has(g))continue;
  const a=g.position,dh=center.y-a.y;
  if(dh<o.y-reach-4||dh>o.top+reach+4)continue;
  const r=reach+o.r*(o.mountain?1.82:1.36)+3;
  if(abs(center.x-a.x-o.x)>r||abs(center.z-a.z-o.z)>(o.box?reach+o.depth+3:r))continue;
  if(cameraSolids.has(g))cameraSites.add(g)
 }
 if(cameraSites.size&&reach>.35){
  cameraRay.set(center,boom.normalize());cameraRay.near=.045;cameraRay.far=reach+.21;
  cameraHits.length=0;
  for(const g of cameraSites){
   g.updateWorldMatrix(true,true);
   cameraRay.intersectObjects(cameraSolids.get(g),false,cameraHits)
  }
  if(cameraHits.length){
   const d=clamp(cameraHits[0].distance-.23,.32,reach);
   eye.copy(center).addScaledVector(boom,d)
  }
 }
 return lift>0
}
function cameraPose(p){
 const close=orbit.portrait,a=max(.85,cam.aspect);
 const cast=swordArts.gesture,cinema=rift.camera;
 const f=FRONT.clone().applyQuaternion(p.frame),u=UP.clone().applyQuaternion(p.frame),r=EAST.clone().applyQuaternion(p.frame);
 const center=p.pos.clone().addScaledVector(UP,close?1.45+p.spread*.205+.169*(1-ramp(.13,.24,orbit.range)):1.04+p.spread*.10);
 // Temporarily frame the cut for the shockwave. Keep the player's wheel
 // setting, including any new zoom input during the recoil.
 const range=p.warp?mix(clamp(orbit.range,.86,1.16),orbit.range,ramp(.27,.74,rift.age(p))):orbit.range;
 const d=(6.25+.63*p.boost+1.42*p.spread)*range*max(1,1.05/a)*cinema.distance;
 // A fixed shoulder line in the camera's horizontal frame, independent
 // of banking, attack direction, and the rider's movement or facing.
 const baseFov=close?57:clamp(360/Math.PI*Math.atan(.51/cam.aspect),57,96);
 const field=baseFov+15*p.boost+5*p.dive+6*p.hit;
 const halfWidth=d*Math.tan(field*Math.PI/360)*cam.aspect;
 const shoulder=min(d*.38,halfWidth*(close?.18:.31-.063*p.spread));
 const height=d*(close?.007:.14);
 cam.position.copy(center).addScaledVector(f,-d).addScaledVector(u,height+cinema.lift).addScaledVector(r,cinema.sway+shoulder);
 if(clearCameraArm(center)){
  cam.up.copy(UP);
  const dist=cam.position.distanceTo(center);
  const offset=min(height,.14*dist);
  cam.lookAt(probe.copy(center).addScaledVector(u,offset).addScaledVector(r,min(shoulder,dist*shoulder/d)))
 }else cam.quaternion.copy(p.frame);
 cam.rotateZ(.14*p.bank+.036*sin(p.roll)+cinema.roll+.38*cast.kick);
 cam.rotateX(cast.elevation-cast.kick+cinema.pitch);
 cam.fov=field+min(cast.fov,5)+cinema.fov;
 cam.updateProjectionMatrix();cam.updateMatrixWorld();
 // Fast flight can overtake the long tail of the last volley. Keep the
 // ring just behind the shoulders while clearing the space up to the lens.
 const depth=boom.subVectors(center,cam.position).dot(cam.getWorldDirection(probe));
 riderDepth.value=cast.array?depth:cast.stream?max(0,depth-1.14):0
}
