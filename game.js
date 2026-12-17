let pixelRatio=1,quality=1,frameMean=.017,adaptTime=0;
// Use coverage samples only when both colour and depth can resolve them.
// Dynamic resolution, high pixel counts and touch-first devices keep the
// lighter path. The world-space strand filter is independent of MSAA.
const edgeSamples=(()=>{
 if(!renderer.capabilities.isWebGL2||matchMedia('(pointer:coarse)').matches)return 0;
 const gl=renderer.getContext();
 const supported=format=>gl.getInternalformatParameter(gl.RENDERBUFFER,format,gl.SAMPLES)||[];
 const rgba=supported(gl.RGBA8),depth=supported(gl.DEPTH_COMPONENT24);
 return [4,2].find(n=>rgba.includes(n)&&depth.includes(n))||0
})();
$('native').onchange=()=>{quality=1;resize()};
function resize(){
 const w=innerWidth,h=innerHeight;
 pixelRatio=min(devicePixelRatio,2,sqrt(8294400/(w*h)))*quality;
 renderer.setPixelRatio(pixelRatio);renderer.setSize(w,h,false);
 const samples=$('native').checked&&canvas.width*canvas.height<=2359296?edgeSamples:0;
 if(mainTarget.samples!==samples){mainTarget.dispose();mainTarget.samples=samples}
 mainTarget.setSize(canvas.width,canvas.height);
 for(let a of [bloomA,bloomB])a.setSize(Math.ceil(canvas.width/4),Math.ceil(canvas.height/4));
 reflection.setSize(Math.round(w*pixelRatio*.42),Math.round(h*pixelRatio*.42));
 finalGrade.uniforms.pixel.value.set(1/canvas.width,1/canvas.height);
 finalGrade.uniforms.quality.value=quality;
 if(lake)renderer.getDrawingBufferSize(lake.material.uniforms.res.value);
 cam.aspect=w/h;cam.updateProjectionMatrix();
 if(ready&&paused)draw(0)
}
addEventListener('resize',resize);
function ui(p){
 swordArts.ui(p);identity.place(p);
 $('realm').textContent=regionName(p);
 $('toast').style.opacity=clamp(toastTime*3);
 $('toast').classList.toggle('portraitNote',orbit.portrait);
 $('speed').textContent=p.warp?'∞':Math.round(p.speed*3.6);
 $('alt').textContent=Math.round(p.pos.y-groundAt(p.pos.x,p.pos.z));$('dist').textContent=(p.distance/1000).toFixed(2);
 $('mode').textContent=p.warp?'跃迁':p.hover?'悬停':p.wing?'风雷翅':'御剑';
 $('gauge').style.width=(p.warp?100:clamp(p.speed/180)*100)+'%';
 $('cool').textContent=p.cd>0?Math.ceil(p.cd):''; 
 $('boost').classList.toggle('on',p.boost>.35);
 const crystals=swordArts.crystals,trial=crystals.length>0;
 const total=trial?3:9,attained=trial?3-crystals.length:p.score;
 if($('goalTotal').textContent!==String(total)){
  $('goalTotal').textContent=total;
  $('goalName').textContent=trial?'试剑灵晶':'穿越灵环';
  $('gems').classList.toggle('trial',trial)
 }
 if($('score').textContent!==String(attained))$('score').textContent=attained;
 gems.forEach((gem,i)=>gem.classList.toggle('lit',i<attained));
 let best=Infinity,target=null;
 const f=FRONT.clone().applyQuaternion(p.frame);
 for(const candidate of trial?crystals:gates){
  if(!trial&&!candidate.g.visible)continue;
  const center=trial?candidate.point:candidate.g.position;
  const v=tmpV.subVectors(center,p.pos),d=v.length(),cosine=v.normalize().dot(f);
  const cost=d+min(480,d+214)*(1-cosine);
  if(cost<best){target=candidate;best=cost}
 }
 $('target').style.opacity=(!target||p.warp)?0:1;
 if(target){
  const dir=(trial?target.point:target.g.position).clone().sub(p.pos),m=dir.length();
  let lock=false;
  if(trial)lock=swordArts.hasLock(p);
  else{
   const plane=f.dot(target.normal),len=dir.dot(target.normal)/plane;
   lock=abs(plane)>.001&&len>0&&tmpV.copy(f).multiplyScalar(len).distanceTo(dir)<11.8
  }
  dir.applyQuaternion(cam.quaternion.clone().invert());
  $('arrow').classList.toggle('lock',lock);
  $('arrow').style.transform='rotate('+(lock?0:atan2(dir.x,dir.z>0?-abs(dir.z):dir.y))+'rad)';
  $('meters').textContent=(lock&&trial?'锁定　':dir.z>0?'后方  ':'')+Math.ceil(m)+' m'
 }
 $('flash').style.opacity=p.flash*.8
}
function draw(dt){
 clockU.value=T;thunder.clear();
 mixScore(player);landFrame(player);swordArts.draw(player);pose(player,T);cameraPose(player);flow(player,T,dt);thunder.end();particles(player,T,dt);
 rushU.value=clamp(player.boost*.81+player.hit*.34+player.dive*.44+rift.camera.warp*.68);
 renderWorld();ui(player)
}
function frame(now){
 if(!paused){
  let dt=min(.124,max(0,(now-last)/1000)),remaining=dt;
  frameMean=mix(frameMean,dt,.052);
  if(!$('native').checked&&now-adaptTime>1400&&T>1){
   const next=clamp(quality+(frameMean>1/28?-.15:frameMean<1/53?.05:0),.6,1);
   if(abs(next-quality)>.01){quality=next;resize()}
   adaptTime=now
  }
  while(remaining>.00001){const d=min(remaining,1/90);step(d);remaining-=d}
  draw(dt)
 }
 last=now;requestAnimationFrame(frame)
}
async function start(){
 // Compile the spell materials while the landscape and character are loading.
 renderer.setRenderTarget(mainTarget);
 const readyArts=Promise.all([swordArts.fx.group,thunder.field,rift.group].map(g=>renderer.compileAsync(g,cam,scene)));
 renderer.setRenderTarget(null);
 try{
  await Promise.all([weather(),swordsmanReady,readyArts,foley.ready]);
  loading.update(83,'正在凝聚云海');
  await new Promise(requestAnimationFrame)
 }finally{
  G.DefaultLoadingManager.onProgress=undefined
 }
 // Upload both sets of sky textures before the first day/night leap.
 // The night panoramas would otherwise stall the very first impact frame.
 for(const panorama of skies)renderer.initTexture(panorama);
 thunder.net.visible=true;
 swordArts.fx.prime();
 thunder.clear();
 makeLand();makeWorld();modelRider();forgeEffects();reset();resize();rift.prime();
 loading.update(94,'正在展开仙境');
 await new Promise(requestAnimationFrame);
 draw(0);ready=true;last=performance.now();
 loading.update(100,'仙境已就绪');$('loader').style.opacity=0;
 identity.open();requestAnimationFrame(frame)
}
start().catch(e=>{
 loading.error('场景加载失败，请检查网络和硬件加速后刷新');
 console.error(e)
})
