"""云外行舟 · 72 bars of 6/8. Render with numpy, scipy and imageio-ffmpeg."""
from pathlib import Path
import subprocess
import numpy as np
from scipy import signal
from imageio_ffmpeg import get_ffmpeg_exe

SR = 44100
tick = 60 / (72 * 3)
N = SR * 120
out = np.zeros((2, N), np.float32)
rng = np.random.default_rng(73)
tau = np.pi * 2
hz = lambda note: 440 * 2 ** ((note - 69) / 12)
time = lambda dur: np.arange(round(SR * dur)) / SR

# Source performances and adaptation credits in notes/README.md.
from scipy.io import wavfile
bank = {}
for path in sorted(Path(__file__).with_name('notes').glob('*.wav')):
    name, key = path.stem.split('_')
    sr, y = wavfile.read(path)
    assert sr == SR
    bank.setdefault(name, {})[float(key)] = y.astype(float)/32768

def sustain(y, length, key, decay):
    # Overlap at a whole number of periods. Keep the pick and breath transient.
    period = SR/hz(key)
    hop = round(round(.38*len(y)/period)*period)
    cross = min(hop//2, round(.068*SR))
    loop = y[-hop-cross:]
    blend = np.sin(np.linspace(0,np.pi/2,cross))**2
    while len(y)<length+1:
        extra = loop*decay
        y[-cross:] += blend*(extra[:cross]-y[-cross:])
        y = np.concatenate((y, extra[cross:]))
        loop = extra
    return y

def play(inst, beat, note, length, vol, pan, scoop=0):
    start = round(SR*(tick*beat + rng.uniform(-.012,.012)))
    key = min(bank[inst], key=lambda k:abs(note-k))
    data = bank[inst][key].copy()
    flute = inst in ('dizi','dongxiao')
    dur = length*tick
    t = time(dur)
    # Late vibrato, breath intonation, slides and pressing the zheng string.
    bend = rng.normal(0,.022)+.043*np.sin(tau*t*rng.uniform(4.4,5.5))*np.clip((t-.13)*3,0,1)
    if flute:
        bend += scoop*np.exp(-t*29)-.21*np.exp(-t*32)-.15*np.exp(-(dur-t)*18)
    elif scoop:
        bend += scoop*np.minimum(np.maximum(0,(t-.12)*4),1)
    pos = np.cumsum(2**((note-key+bend)/12))
    data = sustain(data,int(pos[-1])+1,key,1 if flute else .45)
    y = np.interp(pos,np.arange(len(data)),data)
    if flute:
        y /= max(.11,np.std(y))
        attack = min(.085 if inst=='dongxiao' else .049,dur*.24)
        env = np.sin(1.57*np.clip(t/attack,0,1))*np.sin(1.57*np.clip((dur-t)/min(.14,dur*.33),0,1))
        y *= env*(.88+.12*np.sin(3.13*t/dur))*.53
    else:
        y *= (1.39 if inst=='pipa' else 1.52)/max(.13,np.std(y[:5600]))
        y *= np.exp(-t*(1.64 if inst=='pipa' else .74))*np.minimum(1,(dur-t)/min(.085,dur*.36))
    # Small placement and dynamics differences between successive fingers.
    pan += rng.uniform(-.06,.06)
    y *= vol*rng.uniform(.9,1.06)
    out[:,(np.arange(len(y))+start)%N] += np.array([[np.sqrt(1-pan)],[np.sqrt(1+pan)]])*y

def zheng(t,n,v,bend=0):
    play('guzheng',t,n,6 if n<68 else 3.5,v,-.39,bend)

def lute(t,n,v,roll=1):
    for finger in range(roll):
        delay = finger*.23+rng.uniform(-.018,.018)
        play('pipa',t+delay,n,1.64 if finger==roll-1 else .51,v*(1 if finger%5==0 else .58),.43)

chords = {
'D':(38,45,52,54,57,62,64,69), 'B':(35,42,50,54,57,62,66,69),
'G':(31,38,47,50,57,59,62,69), 'A':(33,40,47,50,52,57,64,71),
'E':(40,47,50,55,59,64,67,71), 'F':(30,37,45,50,54,57,62,66)}
sections = [
 'DDGGAADD', 'BBGGDDAA', 'BBGGEAAD', 'GGAABBFD', 'GGAABBDD',
 'GGAABBAA', 'DDFFGGBB', 'GGAADDBA', 'GGAA DDDD'.replace(' ','')]
patterns = [
 [(0,0),(2,3),(3,5),(5,4)],
 [(0,1),(1,3),(2,4),(4,6),(5,5)],
 [(0,0),(1.5,2),(2,3),(3,4),(4.5,5)],
 [(0,1),(1,3),(2,4),(3,6),(4,5),(5,4)]]
# Each phrase lasts eight measures. Silence between figures leaves space for wind.
theme = [
 [(0,62,3),(3.5,66,1),(5,69,3),(10.5,71,1),(12,74,4),(17,71,1),(18,69,4),
  (24,64,1.5),(26,66,1),(27,69,4),(32,64,1),(33,62,1.5),(36,66,4),(43,62,2)],
 [(1,66,3,-2),(4,69,1),(5,71,5),(10,69,1),(12,74,4,-2),(16,71,1),(17,69,1),
  (18,66,4),(24,64,2),(26,66,1),(27,69,4),(32,71,1),(33,69,2),(36,64,6,-1),(45,62,1),(46,64,1)],
 [(0,66,4),(4,69,1),(5,71,1),(6,74,4),(11,76,1),(12,78,4,-2),(16,76,1),(17,74,1),
  (18,71,3),(22,69,1),(24,71,4,-2),(29,66,1),(30,64,3),(34,69,1),(36,66,3),(39,64,2),(42,62,4)],
 [(0,71,4),(5,74,1),(6,76,3),(10,74,1),(12,69,3),(15,71,1),(16,69,2),
  (18,64,3),(22,66,1),(24,71,4),(28,74,1),(29,76,1),(30,78,4),(36,74,3),(40,69,2),(43,71,2)],
 [(0,74,5,-2),(5,76,1),(6,78,3),(9,76,1),(10,74,1),(12,81,5,-2),(17,78,1),(18,76,4),
  (24,71,2),(26,74,1),(27,78,4),(32,76,1),(33,74,2),(36,69,5,-2),(42,66,2),(45,69,2)],
 [(0,71,4),(4,69,1),(5,71,1),(6,74,5,-2),(12,76,3),(15,74,1),(16,71,2),(18,69,4),
  (23,66,1),(24,71,4),(28,74,1),(29,76,1),(30,78,3),(33,76,1),(34,74,1),(36,76,7,-2)],
 [(0,78,4),(5,81,1),(6,78,3),(10,76,1),(12,74,4),(16,71,1),(18,69,4),
  (24,66,3),(28,69,1),(29,71,1),(30,74,4),(35,76,1),(36,78,4),(42,74,3)],
 [(0,71,5,-2),(6,69,2),(8,66,1),(9,64,2),(12,69,4),(16,71,1),(17,69,1),(18,64,4),
  (24,62,2),(26,64,1),(27,66,4),(31,69,1),(32,71,1),(33,69,2),(36,66,4),(42,64,4)],
 [(0,59,3),(3,62,1),(5,66,4),(11,64,1),(12,69,5),(18,64,3),(22,66,1),(23,64,1),(24,62,6)]]

# A free opening, antiphonal bamboo flutes and a livelier middle section.
for section, phrase in enumerate(theme):
    for j, c in enumerate(sections[section]):
        t=section*48+j*6
        notes=chords[c]
        zheng(t,notes[0]+(12 if notes[0]<38 else 0),.48)
        if section==8 and j>4:continue
        figure=patterns[(j+section)%4]
        for pos,idx in figure[1:]:
            if section in (0,8) and idx==4:continue
            zheng(t+pos,notes[idx],.25 if idx!=3 else .36)
        if j%2==1:
            lute(t+.5, notes[5],.34,5 if j==3 else 1)
            lute(t+3.35, notes[4],.29)
        if section in (2,3,4,5,6):
            lute(t+.07,notes[2],.29)
            lute(t+2,notes[5],.26)
            lute(t+4,notes[6],.33,6 if j%3==1 else 1)
        if j==7 and section not in (7,8):
            for k,n in enumerate([50,54,57,59,62,64,66,69,71,74,76,78]):
                zheng(t+4.36+k*.132,n,.17+k*.008)
    for onset,key,length,*ornament in phrase:
        at=section*48+onset
        if section==0 and onset==0:
            for k,n in enumerate([50,57,62,66,69]): zheng(.18+k*.21,n,.42)
            continue
        if section==3 or section==8 and onset>=23:
            zheng(at,key,.69,2 if length>=4 and key==62 else 0)
            lute(at+.12,key,.32,8 if length>=4 else 1)
            continue
        high = (section in (2,4,5,6) or section==0 and onset>=24 or section==1 and onset>33)
        n=key+(12 if high and section in (0,1,2) else 0)
        if length>=3 and high:
            play('dizi',at-.25,n+2,.25,.45,.09)
        play('dizi' if high else 'dongxiao',at,n,length+.07,.75 if high else 1.01,
             .12 if high else -.07,ornament[0]*.55 if ornament else 0)
        if length>=3.5:
            lute(at+length-.69,key-12,.32,5 if high else 1)
# Reflections from opposite sides of a valley, followed by a diffuse stereo tail.
def cyclic(a, impulse):
    c = signal.oaconvolve(a,impulse)
    c[:len(c)-N] += c[N:]
    return c[:N]

mix = out.copy()
for channel in (0,1):
    mix[channel] += .116*np.roll(out[1-channel],round(SR*tick*1.5))+.067*np.roll(out[channel],round(SR*tick*3))
    t = time(5.5)
    ir = rng.normal(size=len(t))*np.exp(-t*1.43)*np.minimum(t*16,1)
    ir = signal.sosfilt(signal.butter(2,[195,5750],fs=SR,btype="bandpass",output="sos"),ir)
    ir[:round(.036*SR)] = 0
    ir *= .49/np.linalg.norm(ir)
    mix[channel] += cyclic((out[channel]+out[1-channel])*.5,ir.astype(np.float32))
    filt = signal.butter(2,[34,14100],fs=SR,btype="bandpass",output="sos")
    mix[channel] = signal.sosfilt(filt,np.r_[mix[channel,-SR:],mix[channel]])[SR:]
mix = np.tanh(mix*.134/mix.std())
mix *= .89 / np.max(np.abs(mix))
root = Path(__file__).resolve().parents[1]
print("Peak and RMS",np.max(np.abs(mix)),mix.std(),flush=True)
subprocess.run([get_ffmpeg_exe(),'-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','pipe:0',
                '-codec:a','libmp3lame','-b:a','192k','-metadata','title=云外行舟','-metadata','album=御剑凌霄',
                str(root/'assets'/'yunwai.mp3')],input=mix.T.astype('<f4').tobytes(),check=True)
