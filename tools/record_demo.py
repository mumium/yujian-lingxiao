"""Capture the WebGL game under a frame clock, including its own Web Audio graph."""
import base64
import argparse
import os
import time
import subprocess
from contextlib import ExitStack
import imageio_ffmpeg
from playwright.sync_api import sync_playwright
from pathlib import Path

FF = imageio_ffmpeg.get_ffmpeg_exe()
CREATION_FLAGS = getattr(subprocess, "CREATE_NO_WINDOW", 0)
# Combat and movement use the same mouse and keyboard actions as live gameplay.
SHOTS = [
 ('jade',1,0,2.1,[],[.13,.67,1.28,2]),
 ('skate',1,0,2.65,[(.28,'+W'),(.75,'G'),(1.26,'+Shift')],[.2,.96,1.58,2.27,2.59]),
 ('river',2,1,4.78,[(.22,'T'),(.48,'+MouseLeft'),(3.53,'-MouseLeft')],[.88,1.31,1.93,2.57,3.12,3.61,4.13]),
 ('slash',5,0,2.68,[(.11,'+Shift'),(.12,'T'),(.16,'-Shift'),(.47,'Q')],[.72,1.14,1.38,1.55,1.62,1.76,1.93,2.43]),
 ('cast',3,0,4.11,[(.36,'E')],[.68,1.05,1.54,1.71,1.92,2.23,2.69,3.23,1.39,1.50,1.75,1.84]),
 ('dome',2,1,8.69,[(.18,'T'),(.49,'R')],[1.14,1.69,2.09,2.61,3,3.64,4.28,4.79,5.32,5.81,6.31,6.84,7.47,8.21,2.77,2.84,3.96,4.11,4.42]),
 ('ripples',1,0,2.45,[(.20,'Q')],[.84,1.26,1.39,1.49,1.62,1.75,1.86,2.04,2.28]),
 ('blossom',4,0,3.12,[(.16,'E')],[.54,1.18,1.34,1.53,1.65,1.77,1.91,2.08,2.27]),
 ('petals',4,0,2.6,[(.05,'+W'),(.77,'G'),(1.41,'+Shift')],[.43,.94,1.31,1.75,2.21,2.56]),
 ('gate',5,0,3.27,[(.03,'+W'),(.14,'+Shift')],[.08,.82,1.33,1.74,2.39,3.13]),
 ('airflow',1,0,4.1,[(.03,'G'),(.06,'+W'),(.8,'+Shift'),(2.04,'-W'),(2.04,'-Shift'),(2.24,'Space')],[.7,1.24,1.87,2.43,2.56,2.68,3.2,4.05]),
]
TOUR = [
 ('portrait',2,0,4.2,[],[1.16,2.12,3.74]),
 ('vesture',4,0,3.7,[],[1.1,2.34,3.54]),
 ('harbour',6,0,5.3,[(.51,'+W'),(1.15,'+Shift'),(3.84,'-Shift'),(4.31,'-W')],[.39,1.36,2.54,3.19,3.58,4.24,5.07]),
 ('moon',6,1,3.86,[(.07,'G'),(.49,'+W'),(1.22,'+Shift')],[.07,.99,1.61,2.39,3.73]),
 ('summit',6,0,3.8,[(.05,'+D')],[.29,1.71,2.88,3.61]),
 ('leviathan',6,0,5.6,[],[.36,1.88,2.57,3.89,5.43]),
 SHOTS[2],SHOTS[5],
]
SETUP = """
async ({audio,duration})=>{
 frame=()=>{};
 await new Promise(requestAnimationFrame);
 muted=true;$('playerName').value='归舟';$('nameForm').requestSubmit();
 selectScore('yunwai');muted=false;paused=false;$('hunting').checked=false;reset();toggleHud();
 window.audioTime=0;
 if(audio){
  const off=new OfflineAudioContext(2,Math.round((duration+.02)*48000),48000);
  Object.defineProperty(off,'currentTime',{get(){return audioTime}});
  off.resume=()=>Promise.resolve();
  window.AudioContext=function(){return off};
  enableAudio();
 }else{muted=true}
 window.cue=(action)=>{
  const end=action.startsWith('-'),held=end||action.startsWith('+');
  const label=held?action.substring(1):action;
  if(label==='MouseLeft'){
   if(!end){keys.MouseLeft=true;swordArts.press('MouseLeft')}
   if(!held||end)delete keys.MouseLeft;
   return
  }
  const code=label==='Shift'?'ShiftLeft':label==='Space'?'Space':'Key'+label;
  function key(ev){window.dispatchEvent(new KeyboardEvent(ev,{code,key:label,bubbles:true}))}
  if(!end)key('keydown');
  if(!held||end)key('keyup')
 };
 window.playScene=([id,area,night,length,schedule])=>{
  window.schedule=schedule;window.sceneId=id;
  reset();travelTo(area);player.night=night;lightRealm(night);
  if(window.beast){scene.remove(beast.group);flight.visible=true}
  if(id==='portrait'||id==='vesture'){
   portrait();orbit.range=id==='portrait'?.097:.46;setView(Math.PI-.58,.006)
  }
  if(id==='moon'){player.pos.y=28;setView(.045,.095)}
  if(id==='summit'){player.pos.set(-48,330,677);setView(.017,-.177)}
  if(id==='leviathan'){
   player.pos.set(-195,710,1270);flight.visible=false;
   window.beast=starWhale();scene.add(beast.group);beast.group.position.copy(player.pos)
  }
  if(id==='jade'){portrait();orbit.range=.163;setView(Math.PI-.62,.073)}
  if(id==='ripples'){player.pos.y=6;setView(.072,-.4)}
  if(id==='blossom'){player.pos.y=groundAt(player.pos.x,player.pos.z)+4.2;setView(.048,-.35)}
  if(id==='petals'){player.pos.y=groundAt(player.pos.x,player.pos.z)+1.64;setView(0,-.064)}
  if(id==='airflow'){player.pos.y=2.17;setView(0,-.077)}
  updateControls();wrapWorld(player.pos);clearTrails();
  window.description=[];draw(.001);
 };
 window.captureFrame=({to,base,snap,info})=>{
  const start=T;
  while(T+1e-7<to){
   window.audioTime=base+T;
   while(schedule.length&&T+.000001>=schedule[0][0])cue(schedule.shift()[1]);
   const dt=Math.min(to-T,1/120);
   if(sceneId==='portrait'){
    orbit.yaw=Math.PI-.58+.786*ramp(-1.21,5.38,T);
    orbit.range=.097+.017*ramp(1.64,4.66,T)
   }
   if(sceneId==='vesture')orbit.yaw=Math.PI-.58+.981*ramp(-.68,4.38,T);
   if(sceneId==='harbour')orbit.pitch=.092*ramp(1.02,2.35,T)-.094*ramp(2.93,4.68,T);
   if(sceneId==='summit')orbit.yaw=-.049-.126*T;
   if(sceneId==='jade'){
    orbit.yaw=Math.PI-.62+.47*ramp(-.29,2.72,T);
    orbit.range=.163+.057*ramp(.05,2.68,T)
   }
   if(sceneId==='skate')orbit.pitch=-.064*ramp(.01,1.12,T)+.127*ramp(1.41,2.75,T);
   if(sceneId==='river')orbit.yaw=.114*ramp(1.41,2.51,T)-.2*ramp(2.74,4.4,T);
   if(sceneId==='ripples')orbit.pitch=-.4+.108*ramp(1.38,2.4,T);
   if(sceneId==='blossom')orbit.pitch=-.35+.163*ramp(1.42,2.55,T);
   if(sceneId==='petals')orbit.pitch=-.064+.163*ramp(1.39,2.66,T);
   if(sceneId==='dome')orbit.yaw=.065*ramp(.86,2.22,T)-.1*ramp(2.33,4.4,T);
   if(sceneId==='airflow')orbit.pitch=-.078+.18*ramp(1.18,2.4,T)-.21*ramp(3.29,4.95,T);
   step(dt);
   if(info&&swordArts.impacts.length){
    for(const effect of swordArts.impacts)if(!description.some(i=>i[0]===effect.born&&i[1]===effect.type))
      description.push([effect.born,effect.type])
   }
  }
  window.audioTime=base+to;
  draw(Math.min(.033,to-start));
  if(sceneId==='leviathan'){
   beast.animate(T+1.42,0,0,0);beast.group.updateMatrixWorld(true);
   const a=.52+.151*T;
   cam.position.copy(beast.group.position).add(V(606*Math.sin(a),122+12*T,606*Math.cos(a)));
   cam.up.copy(UP);cam.lookAt(beast.group.position);
   cam.fov=34;cam.updateProjectionMatrix();cam.updateMatrixWorld();renderWorld()
  }
  if(!snap)return null;
  return canvas.toDataURL('image/jpeg',.962).split(',')[1]
 };
 window.dumpAudio=async()=>{
  const buf=await ac.startRendering(),left=buf.getChannelData(0),right=buf.getChannelData(1);
  const n=left.length;
  const out=new Int16Array(n*2);let peak=0,square=0;
  for(let i=0;i<n;i++){
   peak=Math.max(peak,Math.abs(left[i]),Math.abs(right[i]));
   square+=.5*(left[i]**2+right[i]**2)
  }
  const gain=Math.min(3,.90/Math.max(.001,peak));
  for(let i=0;i<n;i++){
   out[2*i]=Math.round(left[i]*gain*32767);
   out[2*i+1]=Math.round(right[i]*gain*32767);
  }
  const bytes=new Uint8Array(out.buffer);
  let result='';
  for(let i=0;i<bytes.length;i+=32768)result+=String.fromCharCode(...bytes.subarray(i,i+32768));
  return {data:btoa(result),rms:Math.sqrt(square/n),peak,gain}
 }
}
"""


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["film","photos","test","audio"], nargs="?", default="test")
    parser.add_argument("shots", nargs="*", help="Optional selection of shots by name")
    parser.add_argument("--arts", action="store_true", help="Record just the four full casts at 720p30")
    parser.add_argument("--tour", action="store_true", help="Portrait, Star Harbour, whale and spells")
    options = parser.parse_args()
    if options.arts and options.tour:
        parser.error("Choose one shot list.")
    shots = TOUR if options.tour else SHOTS
    if options.arts:
        options.shots = ["river", "slash", "cast", "dome"]
    mode = options.mode
    seq = [s for s in shots if not options.shots or s[0] in options.shots]
    if not seq or set(options.shots) - {s[0] for s in shots}:
        parser.error("Choose from " + ", ".join(s[0] for s in shots))
    os.chdir(Path(__file__).resolve().parents[1])
    film=mode=='film'
    sound=mode in ('film','audio')
    size=1920 if mode in ('film','photos') else 800 if mode=='test' else 480
    if options.arts: size=1280
    if options.tour and film: size=1440
    fps=30 if options.arts or options.tour else 60
    output=Path('work/tour' if options.tour else 'work/arts' if options.arts else 'work')
    output.mkdir(exist_ok=True,parents=True)
    duration=sum(round(s[3]*fps) for s in seq)/fps
    errors=[]
    started=time.monotonic()
    def log(*text):print(round(time.monotonic()-started,2),*text,flush=True)
    with sync_playwright() as tool, ExitStack() as stack:
        browser=tool.chromium.launch(channel=os.getenv('GAME_BROWSER','msedge'),headless=True)
        page=browser.new_page(viewport={'width':size,'height':size*9//16})
        page.on("pageerror",lambda e:errors.append(str(e)[:340]))
        page.on('console',lambda msg:errors.append(msg.text[:450]) if msg.type=='error' else None)
        page.context.set_offline(True)
        page.goto(Path('御剑凌霄.html').absolute().as_uri())
        page.wait_for_function('ready',timeout=60000)
        page.evaluate(SETUP,{'duration':duration,'audio':sound})
        if sound:page.wait_for_function('score.source!==null',timeout=20000)
        log("setup",duration,page.evaluate('[canvas.width,canvas.height,paused,sound]'))
        assert not errors,errors
        if film:
            encoder=stack.enter_context(subprocess.Popen([
             FF,'-y','-v','error','-f','image2pipe','-framerate',str(fps),'-vcodec','mjpeg','-i','-',
             '-an','-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
             '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
             '-c:v','libx264','-threads','5','-preset','fast','-crf','17','-maxrate','19M','-bufsize','26M',
             '-g','120','-movflags','+faststart',str(output/'jade-video.mp4')
            ],stdin=subprocess.PIPE,creationflags=CREATION_FLAGS))
        current=0
        chapters=[';FFMETADATA1']
        labels=dict(portrait='青衫照影',vesture='云鹤长袍',harbour='天星城',moon='风雷入夜',summit='星宫云海',leviathan='巨星鲸鲲',jade='玉冠剑修',skate='云阙仙洲',river='青竹峰云剑',slash='巨剑斩',cast='巨剑掷',dome='大庚剑阵',ripples='一剑分浪',blossom='剑起飞花',petals='锦花原',gate='鸣沙古关',airflow='风雷破空')
        for idx,shot in enumerate(seq):
            name,area,night,length,schedule,stills=shot
            page.evaluate("x=>playScene(x)",shot)
            count=round(length*fps)
            marks={round(t*fps):k+1 for k,t in enumerate(stills)}
            if film:
                frames=range(1,count+1)
            elif sound:
                frames=range(4,count+5,4)
            else:
                frames=sorted(set(marks)|set(range(6,count,6))|{count})
            for f in frames:
                b64=page.evaluate('cfg=>captureFrame(cfg)',dict(to=min(f,count)/fps,base=current,snap=film or (not sound and f in marks),info=True))
                if b64:
                    data=base64.b64decode(b64)
                    if film:
                        encoder.stdin.write(data)
                    if mode=='test' and f in marks:
                        (output/f'{name}{marks[f]}.jpg').write_bytes(data)
                    if mode in ('film','photos') and f in marks:
                        (output/f'photo-{name}{marks[f]}.jpg').write_bytes(data)
                if film and f%180==0:log('rendered',name,f,count)
            first=round(current*fps)
            chapters.extend(['[CHAPTER]',f'TIMEBASE=1/{fps}',f'START={first}',f'END={first+count}',f'title={labels[name]}'])
            current+=count/fps
            log('completed',name,page.evaluate("""[+T.toFixed(2),+player.speed.toFixed(1),swordArts.crystals.length,
                    description.map(x=>x[1]).join(' '),renderer.getContext().getError()]"""))
            assert not errors,errors
        if film:
            encoder.stdin.close()
            if encoder.wait()!=0:raise RuntimeError('Video encoding failed')
        if sound:
            info=page.evaluate("dumpAudio()")
            audio=base64.b64decode(info.pop('data'))
            log('audio',info,len(audio))
            (output/'jade.pcm').write_bytes(audio)
        browser.close()
    if sound:
        args=[FF,'-v','error','-y']
        if film:args+=['-i',str(output/'jade-video.mp4')]
        args += ['-f','s16le','-ar','48000','-ac','2','-i',str(output/'jade.pcm'),
        ]
        if film:
            chapter_file=output/'jade-chapters.txt'
            chapter_file.write_text('\n'.join(chapters)+'\n',encoding='utf8')
            args += ['-i',str(chapter_file),'-map','0:v:0','-map','1:a:0','-map_chapters','2']
        args += ['-af',f'afade=t=in:st=0:d=0.14,afade=t=out:st={duration-.65}:d=0.62',
                 '-c:a','aac','-b:a','224k','-t',str(duration)]
        if film:
            args+=['-c:v','copy','-movflags','+faststart',
                   '-metadata','title=御剑凌霄 · 青衫入星海' if options.tour else 'title=御剑凌霄 · 金雷剑影 · 四式剑诀',
                   '-metadata','comment=Music 云外行舟. Adapted samples from Zhen Li, Hao Zhou, Shusong Xing and Binhui Wang (CC BY 4.0) https://doi.org/10.5281/zenodo.8012071. https://creativecommons.org/licenses/by/4.0/',
                   str(output/'jade-final.mp4')]
        else:args+=[str(output/'jade-audio.m4a')]
        subprocess.run(args,check=True,creationflags=CREATION_FLAGS)
        if film and (output/'jade-final.mp4').stat().st_size >= 100*1024*1024:
            raise RuntimeError("Demo exceeds the individual GitHub file limit.")
    log("done",mode)

if __name__=='__main__':main()
