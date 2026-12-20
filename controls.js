// Entering or resuming from a desktop gesture requests relative pointer input.
// Tab temporarily returns the cursor to the HUD. Touch keeps its own look pad.
function bindLevel(inputId,outputId,key,set){
 const input=$(inputId);
 function read(){set(input.valueAsNumber/100);$(outputId).value=input.value+'%'}
 try{const saved=localStorage.getItem(key);if(saved!==null)input.value=saved}catch{}
 read();
 input.oninput=()=>{read();try{localStorage.setItem(key,input.value)}catch{}};
}
let steering,pitchSensitivity,flightPace;
bindLevel('pace','paceValue','lingxiao.pace',v=>flightPace=v);
bindLevel('musicLevel','musicValue','lingxiao.music',setMusicLevel);
bindLevel('sensitivity','senseValue','lingxiao.steering',v=>steering=v);
bindLevel('pitchControl','pitchValue','lingxiao.pitch',v=>pitchSensitivity=v);
function stick(pixels,span){
 const x=clamp((abs(pixels)-4)/(span-4));
 return Math.sign(pixels)*x*(.45+.55*x)
}

const inputAxis=V(),pad={id:null,x:0,z:0,baseX:0,baseY:0},finger={id:null,x:0,y:0};
let locked=false,releaseOnly=false,tracking=false,lastX=0,lastY=0;
const pointerLocked=()=>document.pointerLockElement===canvas;
function clearInput(){
 keys={};boostHeld=false;swordArts.clearHold();
 finger.id=null;pad.id=null;pad.x=pad.z=0;tracking=false;
 $('thumb').hidden=true
}
function readMovement(){
 if(keys.KeyC)return inputAxis.set(0,0,0);
 const x=(keys.KeyD?1:0)-(keys.KeyA?1:0)+pad.x;
 const z=(keys.KeyW?1:0)-(keys.KeyS?1:0)+pad.z;
 const y=(keys.KeyF?1:0)-(keys.KeyX?1:0);
 inputAxis.set(x,y,z);
 if(inputAxis.lengthSq()>1)inputAxis.normalize();
 return inputAxis
}
function steer(dt){
 orbit.yaw+=((keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0))*dt*2.46*steering;
 orbit.pitch=clamp(orbit.pitch+((keys.ArrowUp?1:0)-(keys.ArrowDown?1:0))*dt*2.1*pitchSensitivity,-maxPitch,maxPitch)
}
function turnView(dx,dy,multiplier=1){
 if(!ready||paused||rift.locked(player))return;
 orbit.yaw+=dx*.00455*steering*multiplier;
 orbit.pitch=clamp(orbit.pitch-dy*.0034*pitchSensitivity*multiplier,-maxPitch,maxPitch)
}
function setView(yaw,pitch){
 orbit.yaw=player.yaw=yaw;orbit.pitch=player.pitch=clamp(pitch,-maxPitch,maxPitch);
 face(player.frame,player.yaw,player.pitch)
}
function leavePortrait(restore){
 if(!orbit.portrait)return;
 if($('toast').textContent.includes('V 返回'))toastTime=0;
 orbit.portrait=false;orbit.range=orbit.previousDistance||1;
 if(restore)setView(orbit.previousYaw,orbit.previousPitch)
}
function portrait(){
 const p=player;if(p.warp)return;
 if(orbit.portrait){leavePortrait(true);return}
 clearInput();
 Object.assign(orbit,{portrait:true,previousYaw:p.yaw,previousPitch:p.pitch,previousDistance:orbit.range,range:.184});
 setView(p.heading+Math.PI-.401,.009);notify('滚轮调镜距　·　V 返回')
}
let lockPending=false,freeCursor=false;
function lockMouse(explicit=false){
 if(paused||!ready||freeCursor||pointerLocked()||lockPending||
    !canvas.requestPointerLock||(!explicit&&!matchMedia('(any-pointer:fine)').matches))return false;
 lockPending=true;
 try{
  canvas.requestPointerLock()?.catch(()=>{lockPending=false});
  return true
 }catch{lockPending=false;return false}
}
function roll(){
 if(player.spin||player.warp||player.hover)return;
 player.spin=.88;player.spinDir=player.turn>0?-1:1;tone(135,.64,.085,510)
}
function releaseMouse(){
 if(!pointerLocked())return;
 releaseOnly=true;document.exitPointerLock()
}
function pause(){
 if(!ready||identity.active)return;
 paused=!paused;clearInput();last=performance.now();
 if(paused){
  releaseMouse();
  $('stats').textContent=encounters.stats();
  $('menu').showModal()
 }else{ $('menu').close();freeCursor=false;lockMouse() }
 if(!paused&&!sound&&!muted)enableAudio();
 else if(ac)syncAudio()
}
function fullscreen(){(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notify('请使用浏览器全屏功能'))}
$('menu').oncancel=e=>{e.preventDefault();pause()};
$('pause').onclick=$('resume').onclick=pause;$('reset').onclick=()=>{reset();pause()};
$('full').onclick=fullscreen;$('wing').onclick=toggleWing;$('warp').onclick=warp;
$('boost').onpointerdown=e=>{boostHeld=true;e.currentTarget.setPointerCapture(e.pointerId)};
$('boost').onlostpointercapture=()=>boostHeld=false;
document.querySelectorAll('.regions button').forEach((b,i)=>b.onclick=()=>travelTo(i+1));
canvas.oncontextmenu=e=>e.preventDefault();
canvas.addEventListener('wheel',e=>{
 e.preventDefault();
 if(ready&&!paused)orbit.range=clamp(orbit.range*exp(e.deltaY*.0008),orbit.portrait?.079:.53,3.5)
},{passive:false});
document.addEventListener('pointerlockchange',()=>{
 const wasLocked=locked;locked=pointerLocked();tracking=false;lockPending=false;
 if(locked&&paused){releaseMouse();return}
 document.body.classList.toggle('mouselook',locked);
 $('mouseHint').textContent=locked?'按住左键飞射　Tab 释放鼠标':'按住左键飞射　Tab 锁定鼠标';
 if(wasLocked&&!locked&&!releaseOnly&&!paused)pause();
 releaseOnly=false
});
document.addEventListener('pointerlockerror',()=>{lockPending=tracking=false;if(!paused)notify('点击画面或按 Tab 锁定鼠标',1.6)});
document.addEventListener('mousemove',e=>{
 const on=pointerLocked();
 if(!ready||paused||e.altKey||e.ctrlKey||e.sourceCapabilities?.firesTouchEvents||(!on&&e.target!==canvas)){tracking=false;return}
 // Work in CSS pixels. A fresh entry from the system taskbar or a menu
 // should not turn the view by the distance the cursor crossed off-screen.
 const dx=on?e.movementX:e.clientX-lastX,dy=on?e.movementY:e.clientY-lastY;
 lastX=e.clientX;lastY=e.clientY;
 if(on||tracking)turnView(dx,dy);
 tracking=true
});
canvas.onmouseleave=()=>{if(!pointerLocked())tracking=false};
// Cancelling the mouse pointerdown also suppresses subsequent mousemove
// events while firing in Chromium. Handle each button on mousedown instead,
// so rolling with the right button never interrupts a held volley.
canvas.onmousedown=e=>{
 if(!ready||paused||e.altKey||e.ctrlKey||e.metaKey||e.sourceCapabilities?.firesTouchEvents)return;
 if(e.button===2){roll();return}
 if(e.button!==0)return;
 lockMouse(true);
 if(!sound&&!muted)enableAudio();
 keys.MouseLeft=true;
 swordArts.press('MouseLeft')
};
canvas.onpointerdown=e=>{
 if(!ready||paused)return;
 if(e.pointerType==='mouse'){
  if(e.button===0&&!pointerLocked()&&freeCursor)canvas.setPointerCapture(e.pointerId);
  return
 }
 if(hidden){toggleHud();return}
 e.preventDefault();canvas.setPointerCapture(e.pointerId);
 if(e.clientX<innerWidth*.47&&pad.id===null){
  pad.id=e.pointerId;pad.baseX=e.clientX;pad.baseY=e.clientY;
  const joy=$('thumb');joy.hidden=false;joy.style.left=e.clientX+'px';joy.style.top=e.clientY+'px';
  joy.firstElementChild.style.transform='translate(0,0)'
 }else if(finger.id===null)Object.assign(finger,{id:e.pointerId,x:e.clientX,y:e.clientY})
};
canvas.onpointermove=e=>{
 if(e.pointerId===pad.id){
  const dx=e.clientX-pad.baseX,dy=e.clientY-pad.baseY,k=max(1,hypot(dx,dy)/53);
  pad.x=stick(dx/k,53);pad.z=stick(-dy/k,53);
  $('thumb').firstElementChild.style.transform='translate('+dx/k+'px,'+dy/k+'px)'
 }else if(e.pointerId===finger.id){
  turnView(e.clientX-finger.x,e.clientY-finger.y,2.2);
  finger.x=e.clientX;finger.y=e.clientY
 }
};
canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
 if(e.pointerType==='mouse')delete keys.MouseLeft;
 if(e.pointerId===pad.id){pad.id=null;pad.x=pad.z=0;$('thumb').hidden=true}
 if(e.pointerId===finger.id)finger.id=null
};
function toggleHud(){hidden=!hidden;document.body.classList.toggle('hide',hidden)}
addEventListener('keydown',e=>{
 if(!ready||identity.active||e.isComposing)return;
 if(e.code==='AltLeft'||e.code==='AltRight'){
  if(!paused)e.preventDefault();
  tracking=false;return
 }
 if(e.altKey&&e.code==='Enter'&&!e.repeat){e.preventDefault();return fullscreen()}
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.code==='KeyB'&&!e.repeat)return toggleMusic();
 if(paused&&(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)&&!['Escape','KeyP'].includes(e.code))return;
 if(['Space','Escape','ArrowLeft','ArrowRight','ArrowDown','ArrowUp'].includes(e.code)||(!paused&&e.code==='Tab'))e.preventDefault();
 if(e.repeat)return;
 if(['KeyP','Escape'].includes(e.code))return pause();
 if(!paused&&!sound&&!muted&&e.code!=='KeyM')enableAudio();
 if(/^(Digit|Numpad)[1-6]$/.test(e.code))return travelTo(Number(e.code.slice(-1)));
 if(paused)return;
 if(e.code==='Tab'){
  e.preventDefault();
  freeCursor=pointerLocked();
  if(freeCursor){delete keys.MouseLeft;return releaseMouse()}
  lockMouse(true);return
 }
 if(e.code==='KeyM')return toggleAudio();
 if(e.code==='KeyH')return toggleHud();
 keys[e.code]=true;
 if(e.code==='KeyZ')return encounters.heal();
 swordArts.press(e.code);
 if(e.code==='KeyG')toggleWing();
 if(e.code==='KeyV')portrait();
 if(e.code==='KeyC'){
  leavePortrait(false);
  orbit.yaw=player.yaw+shortArc(player.heading-player.yaw);orbit.pitch=0;
  notify('镜头回正',.7)
 }
 if(e.code==='Space')warp()
});
// Pointer lock may retarget the release to the document.
addEventListener('mouseup',e=>{if(!e.button)delete keys.MouseLeft});
addEventListener('keyup',e=>delete keys[e.code]);
addEventListener('blur',clearInput);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&!paused)pause()});
