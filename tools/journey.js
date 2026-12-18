// Four continuous takes. Script routes, inputs and encounter timing in an
// isolated session. The desert take starts its boss wave with the required
// five credits. Movement, hits and rewards use the normal game simulation.
()=>{
 let log,last,seed;
 const hunt=()=>{$('hunting').checked=true;encounters.enter()};
 const foe=kind=>encounters.units.find(e=>e.kind===kind&&e.hp);
 const target=()=>encounters.units.find(e=>e.kind<5&&e.hp&&!e.blocked);
 function start(id){
  last=-1;log=window.journeyLog=[];seed=674;
  if(id==='across'){player.pos.y=2.2;setView(0,-.024)}
  if(id==='pass'){player.pos.set(372,568,1186);setView(-2.79,.32);hunt()}
  if(id==='red'){hunt()}
  if(id==='tide'){encounters.state.count=0;hunt()}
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
   if(t<5.6)aim(1.59*ramp(1.68,5.21,t),-.024+.464*ramp(.78,2.26,t)-.51*ramp(2.6,5.6,t),7);
   else if(t<12.2)aim(1.6,-.16+.124*ramp(9.6,12,t));
   if(t>11.48&&!$('hunting').checked)hunt();
   if(t>12.2){
    const e=target();
    if(e){track(e,0,0,6);coast(e,t<15?59:22)}
    else {keys.KeyW=true;keys.KeyS=false}
   }
  }
  if(id==='pass'){
   const ice=foe(6),rock=foe(9);
   if(t<6.25){
    track(ice,-.08,0,4);
    if(t>3.1)coast(ice,174)
   }else if(t<19.4){
    keys.KeyW=true;keys.KeyS=false;
    track(rock||V(-2130,521,-190),0,-.143*sin((t-6.25)*.47),2.5)
   }else if(rock){track(rock,-.037);coast(rock,142)}
  }
  if(id==='red'){
   const fire=foe(7);
   if(t<2.46)aim(0,.19*ramp(.91,2.18,t));
   else if(t<8.48){
    track(fire,.09,.02);coast(fire,183)
   }else if(t<10.4){
    aim(1.12,-.16,2.6);
    if(encounters.state.count!==5&&!foe(2)){
     encounters.state.count=5;encounters.enter()
    }
   }else if(foe(2)){
    track(foe(2),0,0,6);
    coast(foe(2),t<13.44?88:t<15.48?27:62)
   }
  }
  if(id==='tide'){
   if(t<3.85)aim(0,.116*ramp(1.16,2.6,t));
   else if(t<6.5)aim(-1.65,.814,2.71);
   else if(t<15.54){
    const whale=foe(5);
    track(whale,.044,.116);
    if(whale&&o.distanceTo(whale.point)<425)keys.ShiftLeft=false
   }else if(t<18.3){
    const dest=V(1542,496,493);
    track(dest,0,0,5)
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
