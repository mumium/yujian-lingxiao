// Encounters follow simulation time. Only progression, never active opponents
// or timers, is stored. Each browser has one local cultivation record.
const encounters=(()=>{
 const units=[],pool=[],bolts=[],spent=[],numbers=[];
 const config=[
  ['碧鳞翼蛟',235,2.08,5.3,16,24,19],
  ['御剑邪修',172,1.55,4.1,14,22,15],
  ['赤渊蛟王',1180,5.5,13,85,95,28],
  ['寒晶蜈蚣',121,1.18,3.1,10,18,12],
  ['流霞翎鸟',198,1.88,4.6,16,24,16],
  ['巨星鲸鲲',4200,1,68,360,380,34],
  ['霜天冰龙',1980,1,14,178,175,23],
  ['赤霄火龙',2160,1,14,200,184,30],
  ['紫霆雷龙',2050,1,14,220,201,26],
  ['玄岳土龙',2700,1,17,212,197,36]
 ];
 const damageTable={volley:5,giant:325,throw:215,splash:96,array:84};
 const state={xp:0,stones:0,kills:0,count:0,bosses:0,whales:0,dragons:0};
 const key='lingxiao.hunt.v1',toggle=$('hunting');
 try{
  const save=JSON.parse(localStorage.getItem(key)||'{}');
  for(const k of Object.keys(state))if(Number.isSafeInteger(save[k])&&save[k]>=0)state[k]=save[k];
  state.count=min(state.count,5);toggle.checked=save.active!==false
 }catch{}
 function persist(){try{localStorage.setItem(key,JSON.stringify({...state,active:toggle.checked}))}catch{}}
 const level=()=>min(30,1+Math.floor(state.xp/100)),capacity=()=>100+12*(level()-1);
 let hp=capacity(),next=0,grace=0,healAt=0,lastBattle=-99,redAt=-99,spawnId=0;
 const returns=new Map();
 const active=()=>toggle.checked&&!swordArts.crystals.length&&!player.warp;
 const choice=(a,b)=>a+Math.random()*(b-a);
 const point=V(),dir=V(),aim=V(),to=V(),line=new G.Line3(),closest=V();
 function remove(e){
  e.group.visible=false;e.tag.hidden=true;e.busy=false
 }
 function clear(){
  for(const e of units)remove(e);
  for(const b of bolts){b.mesh.visible=false;spent.push(b.mesh)}
  for(const n of numbers)n.el.remove();
  units.length=bolts.length=numbers.length=0
 }
 function enter(reset=false){
  clear();
  if(reset){hp=capacity();healAt=0;redAt=lastBattle=-99;returns.clear()}
  next=T+.72;grace=T+3
 }
 // Screen-door coverage keeps the normal depth test, including the gaps
 // between feathers. Share the original textures and animated uniforms.
 function arrival(group){
  const coverage={value:0},variants=new Map();
  group.traverse(node=>{
   const src=node.material;
   if(!src?.isShaderMaterial)return;
   if(!variants.has(src)){
    const mat=new G.ShaderMaterial({
     vertexShader:src.vertexShader,defines:src.defines,
     uniforms:{...src.uniforms,coverage},
     fragmentShader:'uniform float coverage;\n'+src.fragmentShader.replace(/void\s+main\s*\(\s*\)\s*\{/,m=>m+`
      if(coverage<1.&&fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))>=coverage)discard;
     `),
     side:src.side,depthTest:src.depthTest,depthWrite:src.depthWrite,
     transparent:src.transparent,blending:src.blending,toneMapped:src.toneMapped
    });
    variants.set(src,mat)
   }
   node.material=variants.get(src)
  });
  group.userData.arrival=coverage;
  return coverage
 }
 function actor(kind){
  let e=pool.find(a=>!a.busy&&a.kind===kind);
  if(e)return e;
  const model=kind>=6?skyDragon(kind):kind===5?starWhale():kind>=3?wildSpirit(kind):makeAdversary(kind);
  const tag=document.createElement('div');
  tag.className='foetag';tag.innerHTML='<span></span><i><b></b></i>';
  $('hostiles').appendChild(tag);tag.hidden=true;
  scene.add(model.group);
  e={...model,kind,tag,coverage:arrival(model.group),point:model.group.position,home:V(),velocity:V(),look:V(),axis:V(),goal:V()};
  // Damage is credited once per creature. The leviathan has a chain
  // of tapering hit volumes so a broadside also hits the head or tail.
  e.volumes=model.volumes||[{point:e.point,size:0}];
  pool.push(e);return e
 }
 function spawn(kind,where){
  const e=actor(kind),[name,life,scale,size]=config[kind];
  const factor=kind>=5||kind===2?1:choice(.87,1.18);
  const maxHp=Math.round(life*(1+.041*(level()-1)));
  Object.assign(e,{generation:(e.generation||0)+1,busy:true,name,maxHp,hp:maxHp,size:size*factor,born:T,seed:choice(0,6.28),
   angry:false,blocked:false,check:T,flash:0,wind:0,fire:T+choice(2,3.7),dead:0,sum:0,show:T,scale:scale*factor});
  e.coverage.value=0;e.ready=false;e.offset=0;e.inbound=false;
  e.tag.className='foetag'+(kind===2||kind>=5?' master':'');
  e.tag.firstChild.textContent=name;e.point.copy(where);e.home.copy(where);
  if(kind<5)e.volumes[0].size=e.size;
  e.axis.set(-1,0,0);e.velocity.set(0,0,0);e.group.visible=true;e.group.scale.setScalar(e.scale);
  units.push(e);return e
 }
 function distribute(p,boss){
  const f=FRONT.clone().applyQuaternion(p.frame),right=EAST.clone().applyQuaternion(p.frame);
  const zone=region(p.pos);
  const kinds=[[0,4],[4,0],[3,4],[4,3],[3,0],[0,4]][zone-1];
  const first=!units.some(e=>e.kind<5&&e.hp>0);
  const kind=boss?2:spawnId%3===1?1:kinds[Math.floor(Math.random()*2)];
  // Seed the far airspace, then fly across the player's route. Never
  // relax separation on a failed search, even in a narrow gorge.
  const q=V(),clear= (boss?720:560)+min(236,p.speed*1.28);
  const flank=spawnId%2?-1:1;
  for(let i=0;i<16;i++){
   const lead=(first||boss||!p.hover&&i<5)&&i<11;
   const range=clear+choice(48,174);
   const a=lead?flank*choice(.20,.45):flank*choice(1.24,2.91);
   q.copy(p.pos).addScaledVector(f,range*cos(a)).addScaledVector(right,range*sin(a));
   q.y=clamp(max(q.y+choice(-.07,.15)*range,groundAt(q.x,q.z)+choice(32,100)),16,1220);
   avoidTerrain(q);
   const distance=q.distanceTo(p.pos);
   if(distance<clear||distance>1270||units.some(e=>e.point.distanceTo(q)<e.size+135))continue;
   if(boss&&inTown(q,110))continue;
   const e=spawn(inTown(q,80)&&[0,4].includes(kind)?1:kind,q);spawnId++;
   // Aim for a patrol station, not a moving spawn point glued to the camera.
   const reach=boss?95:lead?choice(212,342):choice(290,462);
   e.home.lerpVectors(p.pos,q,reach/distance);
   if(lead)e.home.addScaledVector(right,-flank*reach*.18);
   e.home.y=max(e.home.y,groundAt(e.home.x,e.home.z)+42);
   if(boss&&inTown(e.home,96))e.home.copy(q);
   e.inbound=true;e.blocked=true;
   if(boss)notify('远方传来赤渊蛟王的咆哮',2);
   return
  }
 }
 function targets(f,reach,speed=0){
  if(!active())return [];
  const out=[];
  for(const e of units){
   if(e.hp<=0||e.blocked||!e.ready)continue;
   dir.subVectors(e.point,f.o);
   const d=dir.length(),front=dir.dot(f.F)/max(.01,d);
   if(d>reach+e.size||front<.962-.065*ramp(6,94,speed))continue;
   e.cost=(1-front)*3100+d*.19;out.push(e)
  }
  return out.sort((a,b)=>a.cost-b.cost)
 }
 function number(pos,label,cls){
  if(numbers.length>18)return;
  const el=document.createElement('b');el.className='wound '+cls;el.textContent=label;
  $('hostiles').appendChild(el);numbers.push({el,pos:pos.clone(),born:T})
 }
 function heal(){
  if(paused||!active())return;
  if(hp===capacity()||state.stones<15||T<healAt){
   notify(hp===capacity()?'气血充盈':state.stones<15?'回气需十五灵石':'调息中',.86);return
  }
  state.stones-=15;hp=min(capacity(),hp+capacity()*.5);healAt=T+8;persist();
  notify('回气　·　恢复五成气血');foley.play('draw',.26,1.46)
 }
 $('heal').onclick=heal;
 function stats(){return '修为 '+level()+' 阶　·　斩敌 '+state.kills+'　·　首领 '+state.bosses+'　·　灵石 '+state.stones}
 toggle.onchange=()=>{persist();enter();$('stats').textContent=stats()};
 function damage(e,skill){
  if(!active()||!e.busy||e.hp<=0||!e.ready)return;
  const n=Math.round(damageTable[skill]*(1+.085*(level()-1)));
  e.hp=max(0,e.hp-n);e.flash=.135;e.angry=true;e.sum+=n;lastBattle=T;
  if(e.show<=T||!e.hp){
   number(e.point,'−'+e.sum,skill==='volley'?'':'heavy');e.sum=0;e.show=T+.155;
   foley.play('glance',.14,.91+Math.random()*.31)
  }
  if(e.hp)return;
  e.dead=T+.59;
  const old=level(),[,,,,stones,xp]=config[e.kind];
  state.stones+=stones;state.xp+=xp;state.kills++;
  if(e.kind===2){state.count=0;state.bosses++}
  else if(e.kind>=5){state[e.kind===5?'whales':'dragons']++;returns.set(e.kind,T+120)}
  else state.count=min(5,state.count+1);
  hp=min(capacity(),hp+(level()>old?capacity():12));persist();
  notify(e.name+'　灵石 +'+stones+'　修为 +'+xp+(old<level()?'　突破 '+level()+' 阶':''),2.3);
  burst(e.point);foley.play('hit',.43,.68);foley.play('draw',.26,1.37,0,.18);
  next=T+1.58
 }
 function fire(e,angle){
  let m=spent.pop();
  if(!m){
   m=root(dynamic);
   const mat=flat(0xffc382);
   mesh(m,ballGeo,mat).scale.set(.46,.46,1.5);
   const tail=mesh(m,new G.ConeGeometry(.59,10,12),glowMaterial(0xff5f33,.96),0,0,-5);
   tail.rotation.x=-Math.PI/2;
   mesh(m,ballGeo,glowMaterial(0xff7737,.76)).scale.set(1.1,1.1,2)
  }
  m.visible=true;m.position.copy(e.point);
  if(e.muzzle&&e.muzzle.visible&&e.point.distanceTo(e.goal)>e.size*1.57){
   e.muzzle.getWorldPosition(m.position);
   if(m.position.distanceTo(e.point)>min(e.size*(e.kind===5?3.61:2.9),e.point.distanceTo(e.goal)*.72))m.position.copy(e.point)
  }
  const v=e.goal.clone().sub(m.position).normalize().applyAxisAngle(UP,angle);
  const giant=e.kind>=5;
  m.scale.setScalar(giant?4:e.kind===2?1.9:1);
  const ice=e.kind===6,rock=e.kind===9;
  m.children[0].scale.set(rock?1.28:ice?.35:.52,rock?1.28:ice?.35:.52,ice?3.6:1.5);
  const color=[0x75ffdc,0xff8ac5,0xff8426,0x8bbaff,0xffdd82,0x85faff,0xb8efff,0xff941d,0xce97ff,0xffcd6b][e.kind];
  m.children[0].material.color.set(color);
  for(let i=1;i<3;i++)m.children[i].material.uniforms.hue.value.set(color).convertLinearToSRGB();
  if(rock)m.children[0].material.color.set(0x97572d);
  m.quaternion.setFromUnitVectors(V(0,0,1),v);
  bolts.push({mesh:m,dir:v,life:giant?6:3.2,speed:e.kind===8?318:rock?121:ice?228:giant?185:e.kind===1?113:84,
   amount:config[e.kind][6],radius:rock?9:giant?6:2.24,source:e.kind})
 }
 function attacks(p,dt){
  for(let i=bolts.length-1;i>=0;i--){
   const b=bolts[i],m=b.mesh;
   line.start.copy(m.position);m.position.addScaledVector(b.dir,b.speed*dt);
   line.end.copy(m.position);line.closestPointToPoint(p.pos,true,closest);
   b.life-=dt;
   const hit=closest.distanceTo(p.pos)<b.radius;
   if(!hit&&b.life>0&&m.position.y>groundAt(m.position.x,m.position.z))continue;
   bolts.splice(i,1);spent.push(m);m.visible=false;
   if(hit&&T>grace&&(!(b.source===2||b.source>=5)||!inTown(p.pos))){
    p.hit=.3;
    lastBattle=redAt=T;hp=max(0,hp-b.amount);grace=T+.42;
    foley.play('hit',.43,.71);
    if(!hp){
     const zone=region(p.pos);
     travelTo(zone);hp=capacity();grace=T+7;
     notify('重塑肉身　·　已回到此境入口，修为与灵石保留',2.7);return
    }
   }
  }
 }
 function update(e,p,dt){
  const giant=e.kind>=5,t=T-e.born+e.offset;
  if(e.kind>=6){
   e.patrol(e.home,t,e.route);
   e.point.copy(e.volumes[0].point)
  }else if(e.kind===5){
   const phase=t*.046;
   e.point.set(e.home.x-480*sin(phase),e.home.y+32*sin(t*.17),e.home.z-480*cos(phase));
   e.axis.set(-cos(phase),.08*cos(t*.17),sin(phase)).normalize();
   e.swimAt(t+e.seed,e.axis,.07*sin(t*1.5+e.seed));
  }
  const d=dir.subVectors(p.pos,e.point).length();
  if(!giant&&d>1510||giant&&e.home.distanceTo(p.pos)>3260)return false;
  e.coverage.value=ramp(0,giant?1.6:1.28,T-e.born)*(1-ramp(giant?1910:1170,giant?2400:1480,d));
  e.ready=e.coverage.value>.72;
  if(e.kind===2&&(inTown(p.pos)||inTown(e.point,76))||[0,4].includes(e.kind)&&inTown(e.point))return false;
  if(giant&&inTown(p.pos))e.angry=false;
  if(e.check<=T){
   e.blocked=d>920||swordArts.blocked(p.pos,e.point);e.check=T+.24+Math.random()*.09
  }
  if(!giant){
   if(!e.blocked&&e.ready&&T>grace&&(d<74||e.kind===2&&d<442))e.angry=true;
   if(e.angry||e.point.distanceTo(e.home)<26)e.inbound=false;
   const range=e.kind===1?76:e.kind===4?56:e.kind===2?52:24;
   if(e.angry&&d<450){
    e.look.copy(p.pos).addScaledVector(dir,-range/max(.01,d));
    e.look.y+=2.2;e.look.x+=sin(T+e.seed)*min(5,range*.12)
   }else{
    e.angry=false;
    e.look.copy(e.home);e.look.x+=sin(t*.34+e.seed)*11;e.look.z+=cos(t*.25)*9;e.look.y+=sin(t*.61)*3
   }
   const speed=e.kind===2?72:e.inbound?52:e.kind===3?34:23;
   e.velocity.subVectors(e.look,e.point).multiplyScalar(e.angry?.97:.51).clampLength(0,speed);
   e.point.addScaledVector(e.velocity,dt*(e.wind?.08:1));
   e.point.y=max(e.point.y,groundAt(e.point.x,e.point.z)+e.size+2);
   avoidTerrain(e.point);
   if(e.inbound)to.copy(e.velocity);
   else if(e.angry||e.kind===1)to.subVectors(p.pos,e.point);
   else to.set(cos(t*.34+e.seed),.17*cos(t*.61),-.74*sin(t*.25));
   e.axis.lerp(to.normalize(),t<.06?1:1-exp(-dt*5)).normalize()
  }
  const ready=e.ready&&e.angry&&T>grace&&d<(giant?840:229)&&!e.blocked;
  if(!ready){e.wind=0;e.fire=max(e.fire,T+1.22)}
  else if(e.fire-T<1.1){
   if(e.wind===0){e.goal.copy(p.pos);foley.play('draw',.13,.69)}
   e.wind=clamp(1-(e.fire-T)/1.1);
   if(T>=e.fire){
    // A telegraphed shot commits to its old aim, so a sidestep can dodge it.
    if(!swordArts.blocked(e.point,e.goal)){
     fire(e,0);
     if([2,4,5,6,7].includes(e.kind))for(const s of [-1,1]){
      fire(e,s*(e.kind===7?.056:.122));if(e.kind===6)fire(e,s*.063)
     }
     foley.play('pass',.25,.83)
    }
    e.wind=0;e.fire=T+(e.kind===8?2.65:e.kind===9?4.8:giant?3.9:e.kind===2?2.66:choice(3.1,4.6))
   }
  }
  return true
 }
 function step(p,dt){
  if(!active()){
   if(units.length||bolts.length)enter();
   return
  }
  if(T-lastBattle>7)hp=min(capacity(),hp+dt*4);
  for(let i=units.length-1;i>=0;i--){
   const e=units[i];e.flash=max(0,e.flash-dt);
   if(e.hp?update(e,p,dt):e.dead>T)continue;
   units.splice(i,1);remove(e)
  }
  if(T>=next||!units.length)for(const route of wildRoutes){
   const [kind,zone,x,y,z]=route;
   if((zone===6)!==Boolean(oceanU.value)||T<returns.get(kind)||units.some(e=>e.kind===kind))continue;
   const home=V(p.pos.x+localAxis(x-p.pos.x),y,p.pos.z+localAxis(z-p.pos.z));
   if(home.distanceTo(p.pos)>2860)continue;
   const e=spawn(kind,home);e.route=route;
   // An arrival or respawn can coincide with a patrol. Test the whole
   // creature, including the tail, at successive points along the orbit.
   const period=kind===5?TAU/.046:TAU*route[5]/route[6];
   let safe=false;
   for(let j=0;j<12;j++){
    e.offset=((j*5)%12)*period/12;
    e.check=Infinity;update(e,p,0);
    if(e.volumes.every(v=>v.point.distanceTo(p.pos)>v.size+365+min(126,p.speed))){
     safe=true;break
    }
   }
   if(!safe){units.pop();remove(e);continue}
   e.check=T;update(e,p,0)
  }
  if(T>=next){
   const boss=state.count===5&&!inTown(p.pos,45)&&!units.some(e=>e.kind===2);
   if(boss||units.filter(e=>e.kind<5).length<5)distribute(p,boss);
   next=T+choice(2.1,3.6)
  }
  attacks(p,dt)
 }
 function project(node,v){
  const visible=v.z>=-1&&v.z<=1&&abs(v.x)<.975&&abs(v.y)<.91;
  node.hidden=!visible;
  if(visible){node.style.left=(50+50*v.x)+'%';node.style.top=(50-50*v.y)+'%'}
 }
 function draw(p){
  const live=active();
  for(const b of bolts){
   b.mesh.visible=live;
   if(live&&b.source===8){
    const p=b.mesh.position;
    thunder.arc([p,p.clone().addScaledVector(b.dir,-54)],.41,8,Math.floor(T*18),1,0,4,5)
   }
  }
  for(const e of units){
   e.group.visible=live&&e.coverage.value>.002;
   if(!e.group.visible){e.tag.hidden=true;continue}
   const t=T-e.born,k=e.hp?1:clamp((e.dead-T)/.59);
   e.group.scale.setScalar(e.scale*max(.001,k));
   if(e.kind<6){
    e.group.lookAt(to.copy(e.point).add(e.axis));
    e.group.rotateZ(.07*sin(t*1.5+e.seed)+(e.hp?0:2*(1-k)))
   }
   // Projected size governs mesh detail, not the apparent size of the tag.
   const d=cam.position.distanceTo(e.point)/e.size;
   const lod=e.kind===1?(d<5.2?0:d<17?1:2):(d<10?0:d<38?1:2);
   e.animate(t+e.seed,e.wind,e.flash,lod);
   const tagRange=e.kind>=5?705:e.kind===2?575:422;
   const opacity=ramp(.72,1,e.coverage.value)*(1-ramp(tagRange-124,tagRange,e.point.distanceTo(p.pos)));
   e.tag.style.opacity=opacity;
   if(e.blocked||!e.hp||!opacity){e.tag.hidden=true;continue}
   point.copy(e.point);point.y+=e.size*1.35;
   project(e.tag,point.project(cam));
   e.tag.lastChild.firstChild.style.width=(100*e.hp/e.maxHp)+'%';
   e.tag.classList.toggle('danger',e.wind>0);
   e.tag.firstChild.textContent=(e.wind?'⚠ ':'')+e.name
  }
  for(let i=numbers.length-1;i>=0;i--){
   const n=numbers[i],age=T-n.born;
   if(age>.76){n.el.remove();numbers.splice(i,1);continue}
   point.copy(n.pos).project(cam);point.y+=.063+age*.22;
   project(n.el,point);n.el.style.opacity=clamp(1.6-2*age)
  }
 }
 function ui(p,trial){
  const flag=toggle.checked;
  $('vitals').hidden=!flag;
  $('hurt').style.opacity=flag?clamp(1-(T-redAt)*2.4):0;
  $('blood').style.width=hp/capacity()*100+'%';
  $('hp').textContent=level()+' 阶　气血 '+Math.ceil(hp)+' / '+capacity();
  $('cultivation').firstChild.style.width=(level()===30?100:state.xp%100)+'%';
  $('wealth').textContent='灵石 '+state.stones;
  $('heal').lastElementChild.textContent=healAt>T?Math.ceil(healAt-T)+'s':'Z';
  const boss=state.count===5;
  $('goalName').textContent=trial?'试剑灵晶':!flag?'逍遥游':boss?(inTown(p.pos,45)?'出城讨伐蛟王':'讨伐蛟王'):'斩妖除邪';
  $('score').textContent=trial?3-swordArts.crystals.length:state.count;
  $('goalTotal').textContent=trial?3:5;
  $('goalName').parentNode.classList.toggle('scenic',!flag&&!trial);
  aim.copy(FRONT).applyQuaternion(p.frame);
  const lock=trial?swordArts.hasLock(p):targets({o:p.pos,F:aim},640,swordArts.gesture.stream?p.speed:0)[0];
  const visible=units.filter(e=>e.hp>0&&!e.blocked&&e.ready);
  const target=trial?swordArts.crystals[0]:lock||visible.sort((a,b)=>a.point.distanceTo(p.pos)-b.point.distanceTo(p.pos))[0];
  for(const e of units)e.tag.classList.toggle('aimed',e===lock);
  $('target').style.opacity=target&&!p.warp?1:0;
  if(!target)return;
  dir.subVectors(target.point,p.pos);const m=dir.length();
  dir.applyQuaternion(cam.quaternion.clone().invert());
  $('arrow').classList.toggle('lock',!!lock);
  $('arrow').style.transform='rotate('+(lock?0:atan2(dir.x,dir.z>0?-abs(dir.z):dir.y))+'rad)';
  $('meters').textContent=(lock?'锁定　':dir.z>0?'后方  ':'')+(trial?'':target.name+'　'+target.hp+' / '+target.maxHp+'　')+Math.ceil(m)+' m'
 }
 return {enter,step,draw,ui,targets,damage,heal,stats,units,bolts,state,get hp(){return hp}}
})();
