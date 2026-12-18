"""Offline director's cut. python tools/trailer.py test | film | mix
Needs the current offline HTML, Edge, playwright, imageio-ffmpeg, qrcode, numpy and scipy.
Optional shot IDs after test/film. A full film pass also captures the game's sound bus.
"""
from record_demo import SETUP, FF, CREATION_FLAGS, TOUR, SHOTS
from pathlib import Path
import sys, subprocess, base64, time, os, qrcode
from playwright.sync_api import sync_playwright

os.chdir(Path(__file__).resolve().parents[1])
OUT = Path("work/trailer")
OUT.mkdir(parents=True,exist_ok=True)
RATE = 30
# At 72 dotted quarters per minute, each 6/8 bar lasts 50 frames.
events = {s[0]:s[4] for s in SHOTS+TOUR}
sprint = [(.03,'+W'),(.76,'+Shift')]
timeline = [
 ('wake',1,0,75,sprint,'',''),
 ('portrait',2,0,85,[],'',''),
 ('vesture',4,0,140,[],'',''),
 ('skate',1,0,100,events['skate'],'云阙仙洲','御剑凌风'),
 ('crags',2,0,100,sprint,'雾隐千峰','穿云入谷'),
 ('snow',3,0,100,sprint,'玉龙雪岭','俯冲雪线'),
 ('petals',4,0,100,events['petals'],'锦花原','掠地飞花'),
 ('gate',5,0,100,events['gate'],'鸣沙古关','逐日穿沙'),
 ('harbour',6,0,150,events['harbour'],'乱星海','飞越天星城'),
 ('summit',6,0,75,events['summit'],'',''),
 ('moon',6,1,75,events['moon'],'风雷翅','左风右雷'),
 ('warp',6,1,100,[(.03,'+W'),(.14,'+Shift'),(.82,'Space')],'破空','空间跃迁'),
 ('leviathan',6,0,140,[],'巨星鲸鲲','海天游灵'),
 ('earth',2,0,70,[],'玄岳土龙',''),
 ('ice',3,0,70,[],'霜天冰龙',''),
 ('fire',5,0,70,[],'赤霄火龙',''),
 ('bolt',6,1,70,[],'紫霆雷龙',''),
 ('drake',2,0,90,[],'赤渊蛟王','野外首领'),
 ('raider',2,0,90,[],'御剑邪修',''),
 ('hunt',2,0,175,[(1.12,'+J'),(4.49,'-J')],'斩妖除邪','灵石与修为'),
 ('river',2,1,125,events['river'],'青竹峰云剑','剑雨连发'),
 ('slash',5,0,75,events['slash'],'巨剑术','近身重斩'),
 ('cast',3,0,100,events['cast'],'巨剑术','掷剑追雷'),
 ('dome',2,1,250,events['dome'],'大庚剑阵','分光化影'),
 ('finale',6,1,175,[],'','')
]
N = sum(s[3] for s in timeline)
assert N == 2700
URL = 'https://mumium.github.io/yujian-lingxiao/'
def run(*args):
    subprocess.run([FF,'-hide_banner','-v','error','-y',*map(str,args)],check=True,creationflags=CREATION_FLAGS)

def capture(mode, ids):
    film = mode=='film'
    size = 1920 if film else 800
    sound = film and not ids
    # Reuse the keyboard, timer, shot controls and Web Audio renderer of the demo recorder.
    setup = SETUP.replace("muted=false;", "setMusicLevel(0);muted=false;").replace("归舟","清砚")
    setup = setup.replace('reset();travelTo(area)',"$('hunting').checked=id==='hunt';reset();travelTo(area)")
    setup = setup.replace('updateControls();wrapWorld','director.start(id);updateControls();wrapWorld')
    setup = setup.replace('   step(dt);','   director.fly(sceneId,T);step(dt);')
    setup = setup.replace('return canvas.toDataURL','return director.paint(sceneId,to,base).toDataURL')
    # Slow the fracture inside the jump. Keep the sound bus on the edit clock.
    setup=setup.replace("const start=T;", '''
        const reel=to,warpShot=sceneId==='warp';
        if(warpShot)to-=Math.min(Math.max(0,reel-.82),1.5)*.62;
        const clock=t=>base+t+(warpShot?Math.min(Math.max(0,t-.82)/.38,1.5)*.62:0);
        const start=T;''').replace("audioTime=base+T","audioTime=clock(T)").replace("audioTime=base+to","audioTime=base+reel").replace("paint(sceneId,to,base)","paint(sceneId,reel,base)")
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
        qr=qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_M,border=4)
        qr.add_data(URL)
        p.evaluate(Path('tools/trailer.js').read_text(encoding='utf8'),[timeline,qr.get_matrix()])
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
            marks=[int(n*f) for f in (.19,.47,.79)]
            for f in range(1,n+1) if film else sorted(set(range(4,n,4))|set(marks)|{n}):
                data=p.evaluate('c=>captureFrame(c)',dict(to=f/RATE,base=base,snap=film or f in marks,info=False))
                if data:
                    buf=base64.b64decode(data)
                    if film:enc.stdin.write(buf)
                    elif f in marks:(OUT/f'{key}-{marks.index(f)}.jpg').write_bytes(buf)
            if film:
                enc.stdin.close()
                assert enc.wait()==0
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
