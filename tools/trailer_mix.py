"""Music edit, Foley accents, loudness control and chaptered video exports."""
import subprocess
import numpy as np
from scipy import signal

SR=48000
N=93*SR
sample=lambda t:round(t*SR)
tau=2*np.pi

def music(FF):
    data=subprocess.check_output([FF,'-v','error','-i','assets/yunwai.mp3','-f','f32le','-ar','48000','-ac','2','-'])
    src=np.frombuffer(data,'<f4').reshape(-1,2)
    # Preserve whole phrases. Bridge to the last eight measures of the original coda.
    bed=np.zeros((N,2),'f')
    for start,end,src_bar in [(0,8,0),(8,48,16),(48,56,64)]:
        at=start*80000
        lead=0 if not at else 7200
        length=(end-start)*80000+lead
        i=src_bar*80000-lead
        x=src[i:i+length].copy()
        if lead:
            f=np.linspace(0,1,lead)[:,None]
            x[:lead]*=f
            bed[at-lead:at]*=1-f
        bed[at-lead:at-lead+len(x)]+=x[:N-at+lead]
    bed*=.102/bed.std()
    return bed

def accents():
    rng=np.random.default_rng(1123)
    layer=np.zeros((N,2),'f')
    def clock(d):
        return np.arange(sample(d))/SR
    def noise(t,lo,hi):
        y=signal.sosfilt(signal.butter(3,[lo,hi],fs=SR,btype='bandpass',output='sos'),rng.normal(size=t.size))
        return y/y.std()
    def add(at,y,pan=0):
        a=sample(at)
        n=min(len(y),N-a)
        for c in range(2):
            layer[a:a+n,c]+= (y*np.sqrt(1+(-1 if c==0 else 1)*pan))[:n]
    def drum(at,v,root=64,pan=0):
        t=clock(1.82)
        phi=tau*root*(t+.014*(1-np.exp(-42*t)))
        skin=np.sin(phi)+.38*np.sin(phi*1.542+.1)+.14*np.sin(phi*2.17)
        impact=.57*noise(t,114,1660)*np.exp(-41*t)+.14*noise(t,77,311)*np.exp(-6*t)
        env=np.exp(-4.7*t*root/64)*np.minimum(t*740,1)
        add(at,(skin*env+impact*np.minimum(t*1900,1))*v,pan)
    def sweep(at,v,span=.85,side=1,high=1820):
        t=clock(span)
        u=t/span
        env=np.sin(u*np.pi)**3
        y=(noise(t,100,390)+.45*noise(t,560,high)*u)*env
        add(at-span*.59,y*v,side*(u-.5)*1.84)
    def strike(at,hz,v):
        t=clock(4.75)
        modes=[1,2.006,2.43,3.1,4.04,5.74,6.24]
        y=sum(np.sin(t*tau*hz*p)*np.exp(-t*(.86+i*.58))/(i+1) for i,p in enumerate(modes))
        add(at,v*y*np.minimum(t*150,1),-.22)
    # Firmer downbeats from the first flight through the sea gate, then a breath before the whale.
    for i in [0,2.4,6,8,10.2,12,14,16,20,22,24,25.8,28.2,29.6,32.4,34.2,36,36.6,38.5,41,47.5,49,51,52.5,54]:
        at=i*5/3
        drum(at,.29 if i in (2.4,10.2,25.8,36.6,47.5,51,54) else .19,55 if i<24 else 61.74)
        if i not in (0,24,54):
            sweep(at,.044 if i<24 else .068,.92 if i in (2.4,16,32.4) else .66,1 if i%4 else -1)
    for beat in range(53,106):
        if 84<=beat<=95 or beat in (55,57,59,62,65,66,70,71,72,79,80,84,87,91,99):continue
        v=.117 if beat%2==0 else .082
        drum(beat*5/6,v,78 if beat%2==0 else 112,(-1)**beat*.33)
        if beat%4==1 or beat>=92:
            drum((beat+2/3)*5/6,v*.82,137,.45)
    for at in [2.5,13.30,22.07,44.93,55.77,57.93,64.35,79.36,85.23,87.58]:
        sweep(at,.054,.63,1,4730)
        drum(at,.21,49)
    for at in [4.2,10,36.94,61.23,89.84]:
        strike(at,293.66,.078)
        strike(at+.24,440,.038)
    # A distant call, a descending harmonic glissando with a second, delayed answer.
    t=clock(4.25)
    freq=104+39*np.exp(-((t-.77)/.58)**2)-9*t+1.51*np.sin(12*t)
    phase=tau*np.cumsum(freq)/SR
    call=(np.sin(phase)+.43*np.sin(2.01*phase)+.27*np.sin(3*phase)+.12*noise(t,135,420))
    call*=np.sin(np.pi*t/t[-1])**1.65
    add(73.07,.101*call,-.38);add(73.45,.048*call,.64)
    for i,at in enumerate([20.42,38.40,47.33,81.14,55.22]):
        t=clock(2.05)
        env=np.minimum(1,t*5)*np.exp(-1.8*t)*np.minimum(1,(2.05-t)*8)
        rumble=noise(t,37,128)+noise(t,180,1400)*.27
        grr=np.sin(tau*(49*t+2*np.sin(4*t))+.31*noise(t,60,87))
        add(at,.095*(rumble+grr)*env,(-1)**i*.27)
        if i==3:
            for j in range(6):
                add(at+j*.087,.057*noise(t,114,4210)*np.exp(-17*t)*np.minimum(1,t*950),rng.uniform(-.6,.6))
    for c in range(2):
        t=clock(2.74)
        ir=noise(t,93,5280)*np.exp(-t*2.36)*np.clip((t-.031)*18,0,1)
        layer[:,c]+=.31*signal.oaconvolve(layer[:,c],ir/np.linalg.norm(ir))[:N]
    return layer

def sound(out,FF):
    bed=music(FF)
    fx=np.fromfile(out/'game.pcm','<i2').reshape(-1,2)[:N].astype('f')/32768
    # Keep the impact transients and the low wind floor, ease the loudest sustained sword bursts.
    pwr=np.sqrt((fx.reshape(-1,480,2)**2).mean(axis=(1,2)))
    print('Game sound peak, RMS per 5s',np.max(abs(fx)),np.round(fx[:90*SR].reshape(18,-1).std(axis=1),4))
    avg=signal.fftconvolve(pwr,signal.windows.hann(35)/17,mode='same')
    fx*=np.interp(np.arange(N)/480,np.arange(len(avg)),1.26/(1+(avg/.081)**2)**.41)[:,None]
    t=np.arange(N)/SR
    bed*=np.interp(t,[0,.34,2.18,2.54,5,10,32,46,48,51,54,60,64,72,78.65,79.22,79.36,80.81,89.86,92.96],
                   [.36,.84,.95,1.13,1.03,1,1,.9,.83,1,.9,.92,1,.81,.78,.36,.31,.92,.98,0])[:,None]
    mix=bed+fx+accents()
    mix=signal.sosfilt(signal.butter(2,34,btype='highpass',fs=SR,output='sos'),mix,axis=0)
    mix*=np.interp(t,[0,.06,91.31,92.96],[0,1,1,0])[:,None]
    mix=np.tanh(mix*1.34)*.92
    print('Master peak / RMS',abs(mix).max(),mix.std())
    mix.astype('<f4').tofile(out/'master.f32')


def master(out,timeline,FF,run):
    sound(out,FF)
    (out/'shots.txt').write_text(''.join(f"file '{s[0]}.mp4'\n" for s in timeline),encoding='utf8')
    chapters=[';FFMETADATA1','title=御剑凌霄 · 一剑游六境',
              'comment=Music 云外行舟. Adapted samples by Zhen Li, Hao Zhou, Shusong Xing and Binhui Wang (CC BY 4.0) https://doi.org/10.5281/zenodo.8012071 https://creativecommons.org/licenses/by/4.0/']
    sections=[(0,'御剑入花原'),(510,'雪岭与千峰'),(1290,'古关战蛟王'),(1830,'乱星海破空'),(2790,'')]
    assert sum(s[3] for s in timeline)==N*30//SR
    for (a,name),(b,_) in zip(sections,sections[1:]):
        chapters.extend(['[CHAPTER]','TIMEBASE=1/30',f'START={a}',f'END={b}',f'title={name}'])
    (out/'chapters.txt').write_text('\n'.join(chapters)+'\n',encoding='utf8')
    master=out/'yujian-1080p.mp4'
    run('-f','concat','-safe','0','-i',out/'shots.txt','-f','f32le','-ar',48000,'-ac',2,'-i',out/'master.f32',
        '-i',out/'chapters.txt','-map','0:v:0','-map','1:a:0','-map_metadata',2,'-map_chapters',2,
        '-c:v','copy','-c:a','aac','-b:a','256k','-movflags','+faststart',master)
    print('Finished master',master.stat().st_size,flush=True)
    run('-ss',91.45,'-i',master,'-frames:v',1,'-q:v',1,'previews/trailer.jpg')
    # Constrain bandwidth at the busiest particle shots. Both editions remain full HD.
    run('-i',master,'-map','0:v:0','-map','0:a:0','-map_metadata',0,'-map_chapters',0,
        '-c:v','libx264','-preset','fast','-threads',10,'-crf',20,'-maxrate','7400k','-bufsize','12000k',
        '-g',60,'-c:a','copy','-movflags','+faststart','previews/trailer.mp4')
    print('Finished web encode',flush=True)
