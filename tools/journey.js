// Three continuous takes. Script routes, inputs and encounter timing in an
// isolated session. The desert take starts its boss wave with the required
// five credits. Movement, hits and rewards use the normal game simulation.
()=>{
 let log,last,seed;
 // Monitor the actual collision resolver at every physics step. Never bypass it.
 const resolve=avoidTerrain,arm=clearCameraArm,prev=V();
 avoidTerrain=pos=>{
  if(pos!==player.pos)return resolve(pos);
  prev.copy(pos);resolve(pos);
  if(prev.distanceToSquared(pos)>.000001){
   clearance.contacts++;clearance.start??=T;clearance.last=T
  }
 };
 clearCameraArm=center=>{
  const before=cam.position.distanceTo(center),res=arm(center);
  if(before-cam.position.distanceTo(center)>.22){
   clearance.arm++;clearance.firstArm??=T;clearance.lastArm=T
  }
  return res
 };
 // Pull back from the portrait into the normal over-shoulder lens before takeoff.
 const pose=cameraPose,closePos=V();
 cameraPose=p=>{
  pose(p);
  if(!orbit.portrait||T<=4.18)return;
  const weight=ramp(4.18,5.4,T),fov=cam.fov;
  closePos.copy(cam.position);
  orbit.portrait=false;
  try{pose(p)}finally{orbit.portrait=true}
  cam.position.lerp(closePos,1-weight);
  cam.fov=mix(fov,cam.fov,weight);
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
 };
 const hunt=()=>{$('hunting').checked=true;encounters.enter()};
 const foe=kind=>encounters.units.find(e=>e.kind===kind&&e.hp);
 const target=()=>encounters.units.find(e=>e.kind<5&&e.hp&&!e.blocked);
 function start(id){
  // The three timed routes were staged at full cruising speed.
  flightPace=1;
  window.clearance={contacts:0,arm:0};last=-1;log=window.journeyLog=[];seed=674;
  if(id==='across'){
   player.pos.y=4.6;portrait();orbit.range=.105;setView(Math.PI-.56,.009)
  }
  if(id==='red'){hunt()}
  if(id==='tide'){player.pos.y=34;setView(0,.394);encounters.state.count=0;hunt()}
 }
 function fly(id,t){
  const p=player,o=p.pos;
  function aim(y,x,k=3.85){
   const rate=k/120;
   orbit.yaw+=clamp(shortArc(y-orbit.yaw)*rate,-.013,.013);
   orbit.pitch+=clamp((x-orbit.pitch)*rate,-.008,.008)
  }
  function track(e,side=0,up=0,k=4){
   if(!e)return;
   const a=e.point||e,d=a.clone().sub(o);
   aim(atan2(d.x,-d.z)+side,atan2(d.y-1,hypot(d.x,d.z))+up,k);
  }
  function coast(e,r){
   if(!e)return;
   const d=o.distanceTo(e.point);
   keys.KeyW=d>r+7;keys.KeyS=d<r-6
  }
  if(id==='across'){
   const u=t-5.5;
   if(t<5.43){
    orbit.yaw=(Math.PI-.56+.61*ramp(-.5,2.43,t))*(1-ramp(1.97,5.34,t));
    orbit.range=.105+.33*ramp(.68,3.05,t)+.565*ramp(2.83,5.43,t);
    orbit.pitch=.009-.08*ramp(2.5,5,t)
   }else if(u<5.6){
    leavePortrait(false);
    aim(1.59*ramp(1.58,5.03,u),-.038+.69*ramp(.76,2.26,u)-.75*ramp(2.58,5.6,u),7)
   }else if(u<12.4)aim(1.6,-.22+.214*ramp(9,12.5,u));
   else if(t<21.81){
    const e=target();
    if(e){track(e,0,0,5);coast(e,85)}
    else {keys.KeyW=true;keys.KeyS=false}
   }else if(t<38.7){
    const ice=foe(6);
    track(ice||V(160,805,1950),-.045,0,2.85);
    keys.KeyS=false;keys.KeyW=true;
    if(ice&&t>32)coast(ice,212)
   }else{
    const rock=foe(9);
    keys.KeyW=true;keys.KeyS=false;
    track(rock||V(-2160,550,-175),-.04,-.08*sin((t-38.7)*.47),2.4);
    if(rock&&t>49)coast(rock,188)
   }
   if(u>8.01&&!$('hunting').checked)hunt()
  }
  if(id==='red'){
   const fire=foe(7);
   if(t<2.46)aim(0,.19*ramp(.91,2.18,t));
   else if(t<8.48){
    track(fire,.09,.02);coast(fire,235)
   }else if(t<10.25){
    aim(.71,.02,3.5);keys.KeyW=true;keys.KeyS=false;
   }else if(foe(2)){
    track(foe(2),0,0,3.64);
    keys.ShiftLeft=o.distanceTo(foe(2).point)>304;
    coast(foe(2),t<16.3?98:t<19.1?26:66)
   }
   if(t>4.12&&encounters.state.count!==5&&!foe(2))encounters.state.count=5
  }
  if(id==='tide'){
   if(t<4.88)aim(0,.394+.254*ramp(.02,.81,t)-.541*ramp(3.33,4.38,t));
   else if(t<6.95)aim(-1.65,.43,2.71);
   else if(t<16.45){
    const whale=foe(5);
    track(whale,.044,.116);
    if(whale&&o.distanceTo(whale.point)<425)keys.ShiftLeft=false
   }else if(t<18.31){
    const dest=V(1542,480,609);
    track(dest,0,0,7)
   }else if(!p.warp){
    const bolt=foe(8);
    track(bolt,-.027,0,4);
    if(bolt)coast(bolt,t<21?211:254);
    else if(t>26){keys.KeyS=false;keys.KeyW=true;aim(1.04,.06,1.55)}
   }
  }
  if(Math.floor(t)!==last){
   last=Math.floor(t);
   log.push([last,...o.toArray().map(Math.round),region(p.pos),Math.round(p.speed),encounters.hp,
    ...encounters.units.filter(e=>o.distanceTo(e.point)<900).map(e=>e.kind+'@'+Math.round(o.distanceTo(e.point))+'/'+e.hp)])
  }
 }
 function roll(liveStep,dt){
  // Isolate the game's random spawner from cosmetic particles in preview renders.
  const old=Math.random;
  Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  try{liveStep(dt)}finally{Math.random=old}
 }
 return {start,fly,roll}
}
