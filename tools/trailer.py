"""Offline director's cut. python tools/trailer.py test | film | mix
Needs the current offline HTML, Edge, playwright, imageio-ffmpeg, numpy and scipy.
Optional shot IDs after test/film. A full film pass also captures the game's sound bus.
"""
from record_demo import SETUP, FF, CREATION_FLAGS
from pathlib import Path
import sys, subprocess, base64, time, os
from playwright.sync_api import sync_playwright

os.chdir(Path(__file__).resolve().parents[1])
OUT = Path("work/skyline")
OUT.mkdir(parents=True,exist_ok=True)
RATE = 30
# At 72 dotted quarters per minute, each 6/8 bar lasts 50 frames.
timeline=[
    ('across',1,0,1680,[(5.54,'+W'),(5.84,'+Shift'),(9.5,'G'),(17.85,'-Shift'),
      (18.13,'+MouseLeft'),(19.12,'+D'),(20.35,'-D'),(21.63,'-MouseLeft'),(21.8,'+Shift'),
      (37.18,'-Shift'),(35.56,'E'),(37.15,'+D'),(38.46,'-D'),(38.7,'+Shift'),
      (54.87,'-Shift'),(53.63,'G'),(54.13,'+D'),(53.05,'+MouseLeft'),(55.54,'-D'),(55.67,'-MouseLeft')],'云阙仙洲','御剑穿云'),
    ('red',5,0,660,[(.03,'+W'),(.08,'+Shift'),(4.85,'-Shift'),(5.2,'+A'),(7.78,'-A'),(8.44,'+W'),
      (9.43,'+Shift'),(12.85,'-Shift'),(13.12,'E'),(13.79,'+D'),(14.68,'-D'),
      (16.6,'Q'),(19.48,'+MouseLeft'),(21.82,'-MouseLeft')],'鸣沙古关','赤霄火龙'),
    ('tide',6,0,960,[(.05,'+W'),(.52,'+Shift'),(3.91,'G'),(16.41,'-W'),(16.43,'-Shift'),(18.61,'Space'),(19.65,'+W'),(21.19,'R'),(21.82,'+A'),(24.22,'-A'),(25.8,'+D'),(26.06,'+MouseLeft'),(27.36,'-MouseLeft'),(28.38,'-D'),(28.4,'+W')],'乱星海','天星城')
]
for s in timeline:s[4].sort()
N = sum(s[3] for s in timeline)
assert N == 3300
def run(*args):
    subprocess.run([FF,'-hide_banner','-v','error','-y',*map(str,args)],check=True,creationflags=CREATION_FLAGS)

def capture(mode, ids):
    film = mode=='film'
    size = 1920 if film else 800
    sound = film and not ids
    # Reuse the keyboard, timer, shot controls and Web Audio renderer of the demo recorder.
    setup = SETUP.replace("muted=false;", "setMusicLevel(0);muted=false;").replace("归舟","清砚")
    setup = setup.replace('reset();travelTo(area)',"$('hunting').checked=false;reset();travelTo(area)")
    setup = setup.replace('updateControls();wrapWorld','route.start(id);updateControls();wrapWorld')
    setup = setup.replace('   step(dt);','   route.fly(sceneId,T);route.roll(step,dt);')
    setup = setup.replace('return canvas.toDataURL','return director.paint(sceneId,to,base).toDataURL')
    start = time.monotonic()
    errors=[]
    with sync_playwright() as tool:
        b=tool.chromium.launch(channel=os.getenv('GAME_BROWSER','msedge'),headless=True,args=['--js-flags=--random-seed=567'])
        p=b.new_page(viewport={'width':size,'height':size*9//16})
        p.on('pageerror',lambda e:errors.append(str(e)[:500]))
        p.on('console',lambda msg:errors.append(msg.text[:400]) if msg.type=='error' else None)
        p.context.set_offline(True)
        p.goto(Path('御剑凌霄.html').absolute().as_uri())
        p.wait_for_function('ready',timeout=60000)
        p.evaluate(setup,{'duration':N/RATE,'audio':sound})
        p.evaluate(Path('tools/trailer.js').read_text(encoding='utf8'),timeline)
        p.evaluate('window.route=('+Path('tools/journey.js').read_text(encoding='utf8')+')()')
        print('Canvas',p.evaluate('[canvas.width,canvas.height]'),flush=True)
        assert not errors,errors
        offset=0
        for shot in timeline:
            key,zone,night,n,actions,title,caption=shot
            base=offset/RATE
            offset+=n
            if ids and key not in ids:continue
            p.evaluate('s=>playScene(s)',shot)
            if film:
                enc=subprocess.Popen([FF,'-v','error','-y','-f','image2pipe','-framerate','30','-vcodec','mjpeg','-i','-',
                  '-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p',
                  '-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',
                  '-c:v','libx264','-threads','6','-preset','veryfast','-crf','15','-g','90',
                  str(OUT/(key+'.mp4'))],stdin=subprocess.PIPE,creationflags=CREATION_FLAGS)
            marks=list(range(15,n,30))
            for f in range(1,n+1) if film else sorted(set(range(4,n,4))|set(marks)|{n}):
                data=p.evaluate('c=>captureFrame(c)',dict(to=f/RATE,base=base,snap=film or f in marks,info=False))
                if film and f%180==0:print(key,f,'/',n,flush=True)
                if data:
                    buf=base64.b64decode(data)
                    if film:enc.stdin.write(buf)
                    elif f in marks:(OUT/f'{key}-{marks.index(f)}.jpg').write_bytes(buf)
            if film:
                enc.stdin.close()
                assert enc.wait()==0
            (OUT/(key+'.log')).write_text('\n'.join(map(str,p.evaluate('journeyLog'))))
            print('clearance',p.evaluate('clearance'),flush=True)
            print(round(time.monotonic()-start,1),key,offset,p.evaluate('[encounters.state.kills,renderer.getContext().getError(),player.distance|0]'),flush=True)
            assert not errors,errors
        if sound:
            audio=p.evaluate('dumpAudio()')
            (OUT/'game.pcm').write_bytes(base64.b64decode(audio.pop('data')))
            print(audio)
        b.close()

if __name__=='__main__':
    mode=sys.argv[1]
    if mode in ('test','film'):capture(mode,sys.argv[2:])
    elif mode=='mix':
        from trailer_mix import master
        master(OUT,timeline,FF,run)
