// Fixed sample boundaries in tools/sounds.py. Decode once without opening
// a live output device. Input still unlocks audio through enableAudio().
const foley=(()=>{
 const cues={draw:0,pass:1,cleave:2,hit:3,wing:4,bolt:5,jump:6,friction:10,glance:11,spin:12,hurl:13};
 let bank;
 const ready=(async()=>{
  if(!window.OfflineAudioContext)return;
  try{
   const bytes=await (await loading.asset('assets/foley.mp3?v=jade1')).arrayBuffer();
   bank=await new OfflineAudioContext(2,1,48000).decodeAudioData(bytes)
  }catch(e){console.warn('音效未能载入',e)}
 })();
 function play(name,level=1,rate=1,pan=0,delay=0){
  if(!bank||!sound||paused)return;
  const src=ac.createBufferSource(),gain=ac.createGain();
  src.buffer=bank;src.playbackRate.value=rate;gain.gain.value=level;
  src.connect(gain);
  if(pan&&ac.createStereoPanner){
   const stereo=ac.createStereoPanner();stereo.pan.value=pan;
   gain.connect(stereo).connect(master)
  }else gain.connect(master);
  const span={jump:4.48,friction:.72,glance:.82,pass:.89}[name]||1.245;
  src.start(ac.currentTime+delay,cues[name]*1.25,span)
 }
 return {ready,play,get loaded(){return !!bank}}
})();
// The public provider resolves a changing URL at playback time. Keep that
// audio in a native media element. No CORS-dependent sample access,
// third-party scripts or bundled recordings are needed for the online songs.
const score={
 tracks:{bufan:1465288702,instrumental:1465290471,yunwai:0},
 choice:'bufan',current:'',level:0,previous:.6,loading:false,
 source:null,channel:null,tone:null,scene:'',generation:0,
 timer:0,fade:0,retry:false
};
function scoreStatus(){
 $('songInfo').title=score.retry?'网络恢复后按 B 关闭再开启，可重试在线曲目':'';
 $('songInfo').textContent=!score.level?'已关闭':score.retry?'离线替补':
  score.choice==='yunwai'?'本地':score.loading?'连接中':'在线';
 $('songLink').href='https://music.163.com/song?id='+(score.tracks[score.choice]||score.tracks.bufan);
}
function releaseScore(){
 ++score.generation;
 clearTimeout(score.timer);
 cancelAnimationFrame(score.fade);
 if(score.source){
  if(score.channel){
   score.source.stop();score.source.disconnect();score.tone.disconnect();score.channel.disconnect()
  }else{
   const audio=score.source;
   audio.onplaying=audio.onwaiting=audio.onerror=audio.onloadedmetadata=null;
   audio.pause();audio.removeAttribute('src');audio.load()
  }
 }
 Object.assign(score,{source:null,channel:null,tone:null,loading:false,current:'',scene:''});
}
function selectScore(choice){
 if(!Object.hasOwn(score.tracks,choice))return;
 releaseScore();
 score.choice=choice;score.retry=false;
 $('songChoice').value=choice;
 try{localStorage.setItem('lingxiao.score',choice)}catch{}
 syncScore()
}
$('songChoice').onchange=e=>selectScore(e.target.value);
try{
 const saved=localStorage.getItem('lingxiao.score');
 if(Object.hasOwn(score.tracks,saved))score.choice=saved
}catch{}
$('songChoice').value=score.choice;
function musicPlaying(){return !!(ac&&sound&&!paused&&score.level)}
function syncScore(){
 scoreStatus();
 if(!musicPlaying()){
  if(score.source&&!score.channel){
   clearTimeout(score.timer);cancelAnimationFrame(score.fade);score.source.pause();
   score.source.volume=0
  }
  if(score.channel)mixScore(player,true);
  return
 }
 if(!score.current){
  const online=score.choice!=='yunwai'&&navigator.onLine;
  score.retry=!online&&score.choice!=='yunwai';
  score.current=online?score.choice:'yunwai';
  if(!online){startLocalScore();return}
  const audio=score.source=new Audio();
  audio.loop=true;audio.volume=0;
  audio.preload='none';
  audio.onwaiting=()=>watchStream(audio);
  audio.onerror=()=>localFallback(audio);
  audio.onloadedmetadata=()=>{
   if(audio.duration<150)localFallback(audio)
  };
  audio.onplaying=()=>{
   if(audio!==score.source)return;
   clearTimeout(score.timer);score.loading=false;scoreStatus();mixScore(player,true)
  };
  audio.src='https://music.163.com/song/media/outer/url?id='+score.tracks[score.choice]+'.mp3'
 }
 const audio=score.source;
 if(audio&&!score.channel&&audio.paused){
  // Synchronous with the entry / resume gesture on touch browsers.
  watchStream(audio);
  audio.play().catch(e=>{
   if(e.name!=='AbortError'&&musicPlaying())localFallback(audio)
  })
 }
 mixScore(player,true)
}
function watchStream(audio){
 if(audio!==score.source||!musicPlaying())return;
 score.loading=true;scoreStatus();clearTimeout(score.timer);
 score.timer=setTimeout(()=>localFallback(audio),9250)
}
function localFallback(audio){
 if(audio!==score.source)return;
 releaseScore();score.retry=true;score.current='yunwai';
 if(!paused&&score.level)notify('暂时连不上《不凡》，已切换至《云外行舟》');
 startLocalScore()
}
async function startLocalScore(){
 const ticket=score.generation;
 score.loading=true;scoreStatus();
 try{
  const data=await (await fetch('assets/yunwai.mp3?v=wind2')).arrayBuffer();
  const track=await ac.decodeAudioData(data);
  if(ticket!==score.generation)return;
  const src=ac.createBufferSource();
  src.buffer=track;src.loop=true;
  score.channel=ac.createGain();score.channel.gain.value=0;
  score.tone=ac.createBiquadFilter();score.tone.type='lowpass';score.tone.Q.value=-3;
  src.connect(score.tone).connect(score.channel).connect(master);
  score.source=src;src.start();mixScore(player,true)
 }catch(error){
  if(ticket!==score.generation)return;
  score.current='';
  console.warn('配乐加载失败',error);notify('音乐暂时无法播放，按 B 重新开启')
 }finally{
  if(ticket===score.generation){score.loading=false;scoreStatus()}
 }
}
function mixScore(p,force=false){
 if(!score.source||!p)return;
 const mode=p.warp?'portal':p.hover?'still':p.night?'night':'day';
 if(!force&&score.scene===mode)return;
 score.scene=mode;
 const [gain,freq]=({portal:[.43,1450],still:[.89,8500],night:[.94,10000],day:[1,16000]})[mode];
 const fade=!score.level?.055:p.warp?.085:.29;
 if(score.channel){
  score.tone.frequency.setTargetAtTime(freq,ac.currentTime,fade);
  score.channel.gain.setTargetAtTime(.68*score.level*gain,ac.currentTime,fade);
  return
 }
 cancelAnimationFrame(score.fade);
 const audio=score.source;
 if(!musicPlaying()||audio.paused||score.loading)return;
 const from=audio.volume,target=score.level*.53*gain,start=performance.now();
 function ramp(t){
  if(audio!==score.source||!musicPlaying())return;
  const u=clamp((t-start)/(fade*1940));
  audio.volume=clamp(from+(target-from)*u*u*(3-2*u));
  if(u<1)score.fade=requestAnimationFrame(ramp)
 }
 score.fade=requestAnimationFrame(ramp)
}
function setMusicLevel(v){
 if(!score.level&&v>0&&score.retry&&navigator.onLine){releaseScore();score.retry=false}
 score.level=v;
 if(v>0)score.previous=v;
 syncScore()
}
function toggleMusic(){
 const input=$('musicLevel');
 input.value=score.level?0:Math.round(score.previous*100);
 input.oninput();
 if(paused)return;
 if(!sound&&!muted)enableAudio();
 const name={bufan:'不凡',instrumental:'不凡 · 伴奏',yunwai:'云外行舟'}[score.current||score.choice];
 notify(score.level?(muted?'背景音乐已开启　·　按 M 解除静音':name+'　·　音乐已开启'):'背景音乐已关闭')
}
// Stay on the local track after a transient network change. Retry the
// selected stream on a deliberate B toggle or a new selection, so a
// flapping connection never restarts the music in the middle of a fight.
