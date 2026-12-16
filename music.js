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
// Keep a single loop across realm changes and fades. Decode only after audio is enabled.
const score={level:0,previous:.6,loading:false,source:null,channel:null,tone:null,scene:''};
async function startScore(){
 if(!ac||!score.level||score.loading||score.source)return;
 score.loading=true;
 try{
  const data=await (await fetch('assets/yunwai.mp3?v=wind2')).arrayBuffer();
  const track=await ac.decodeAudioData(data);
  const src=ac.createBufferSource();
  src.buffer=track;src.loop=true;
  score.channel=ac.createGain();score.channel.gain.value=0;
  score.tone=ac.createBiquadFilter();score.tone.type='lowpass';score.tone.Q.value=-3;
  src.connect(score.tone).connect(score.channel).connect(master);
  score.source=src;src.start();mixScore(player,true)
 }catch(error){
  console.warn('配乐加载失败',error);notify('音乐暂时无法播放，按 B 重新开启')
 }finally{score.loading=false}
}
function mixScore(p,force=false){
 if(!score.channel||!p)return;
 const mode=p.warp?'portal':p.hover?'still':p.night?'night':'day';
 if(!force&&score.scene===mode)return;
 score.scene=mode;
 const [gain,freq]=({portal:[.41,1450],still:[.78,5600],night:[.91,8200],day:[1,16000]})[mode];
 const fade=!score.level?.055:p.warp?.085:.29;
 score.tone.frequency.setTargetAtTime(freq,ac.currentTime,fade);
 score.channel.gain.setTargetAtTime(.68*score.level*gain,ac.currentTime,fade)
}
function setMusicLevel(v){
 score.level=v;
 if(v>0)score.previous=v;
 if(ac&&sound)startScore();
 mixScore(player,true)
}
function toggleMusic(){
 const input=$('musicLevel');
 input.value=score.level?0:Math.round(score.previous*100);
 input.oninput();
 if(paused)return;
 if(!sound&&!muted)enableAudio();
 notify(score.level?(muted?'背景音乐已开启　·　按 M 解除静音':'云外行舟　·　音乐已开启'):'背景音乐已关闭')
}
