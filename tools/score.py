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

def band(n, lo, hi):
    filt = signal.butter(2, [lo, hi], fs=SR, btype="bandpass", output="sos")
    a = signal.sosfilt(filt, rng.standard_normal(n))
    return a / (a.std() + 1e-9)

def put(at, wave, pan=0):
    # Wrap all decays (including reverb) over the bar line.
    start = round(SR * tick * at) % N
    size = min(N - start, len(wave))
    for dest, scale in zip(out, np.sqrt([.5 - pan*.5, .5 + pan*.5])):
        dest[start:start + size] += scale * wave[:size]
        if size < len(wave):
            dest[:len(wave)-size] += scale * wave[size:]

def env(t, a, b):
    return np.sin(np.clip(t / a, 0, 1) * np.pi / 2)**2 * np.sin(np.clip((t[-1]-t)/b, 0, 1) * np.pi / 2)**2

def string(at, key, vol=1, pan=-.34, slide=0):
    # Movable-bridge zither: short nail contact, detuned partials and left hand pressure.
    f = hz(key + rng.normal(0,.025))
    t = time(4.0 if f < 300 else 2.9)
    decay = .71 * (320/f)**.37
    bend = slide * .05946 * np.clip((t-.12)/.19,0,1)**1.4
    phase = tau*f*np.cumsum(1 + bend + .004*np.exp(-t*32) + .0016*np.sin(t*31)*(t>.22))/SR
    y = np.zeros_like(t)
    point = rng.uniform(.128,.22)
    for k in range(1, min(15, int(13600 / f))):
        length = decay / (1 + .27*(k-1)**1.28)
        gain = np.sin(np.pi*point*k) / (k**1.24 * np.sin(np.pi*point))
        y += gain * np.sin(k * phase * np.sqrt(1+.000108*k*k) + .1*k) * np.exp(-t / length)
    y += .17 * np.sin(phase * 1.002) * np.exp(-t/(decay*1.36))
    y += .103 * band(len(t), 1250,5600) * np.exp(-t * 90)
    put(at+rng.normal(0,.022), y * env(t,.002,.4) * .227 * vol,pan)

def flute(at,key,length,vol=1,scoop=0,pan=.09):
    dur = tick*length
    t = time(dur+.085)
    f = hz(key + rng.normal(0,.015))
    slow = np.interp(t,np.arange(0,t[-1]+.12,.11),rng.normal(0,.0016,len(np.arange(0,t[-1]+.12,.11))))
    vib = np.sin(2*np.pi*(rng.uniform(4.67,5.34)*t+.075*np.sin(t*6))) * np.minimum(t*2,1)
    breath = (.62*band(len(t),680,2600) + .36*band(len(t),2600,7000))
    drift = 1+slow+.0049*vib+(.059*scoop-.0075)*np.exp(-t*23)-.008*np.exp((t-t[-1])*16)
    phase = tau*f*np.cumsum(drift)/SR + breath*.015
    level = env(t, min(.105,dur*.26), min(.22,dur*.43)) * (.97+.032*vib+.042*np.sin(t*9.4))
    y = np.sin(phase) + .25*level*np.sin(2*phase+.6)+.145*np.sin(3*phase-.3)+.036*np.sin(4*phase)+.017*np.sin(5*phase)
    y += (.063+.15*np.exp(-t*18))*breath
    put(at, y*level*.198*vol,pan)

def bowed(at, key, length, vol, pan):
    # Independent bow attacks, vibrato and slow drift across the string section.
    t = time(length * tick + 1.52)
    f = hz(key)
    for i in range(4):
        drift = .0028*np.sin(t*rng.uniform(23,33)+i) + .0022*np.sin(t*2.4+i*4)
        ph = (tau*f/SR)*np.cumsum(1 + (i-1.5)*.0036 + drift) + 4*i
        y = np.zeros_like(t)
        for k,gain in enumerate([1,.53,.27,.21,.11,.086,.056,.034,.02],1):
            y += gain*np.sin(ph*k+i*.3*k)
        put(at-1.4+rng.uniform(-.3,.3),y*env(t,1.23,1.79)*vol*.042,pan+(i-1.5)*.22)

def gong(at, key, volume):
    t = time(5.9)
    y = sum(a*np.sin(tau*r*hz(key)*t)*np.exp(-t*r*.62)
            for r,a in [(1,1),(1.004,.5),(2.02,.33),(2.71,.23),(4.09,.14),(5.43,.057)])
    put(at,y*env(t,.012,.83)*.062*volume,.51)

def drum(at,vol):
    t = time(2.4)
    phase = tau*(55*t + .91*(1-np.exp(-t*65)))
    y = np.sin(phase) + .37*np.sin(phase*1.54) + .18*np.sin(phase*2.13)
    y += .23*band(len(t),104,802)*np.exp(-t*22)
    put(at, y*env(t,.004,.4)*np.exp(-t*3.8)*.34*vol,-.04)

# D gong pentatonic with occasional IV and suspended dominant harmonies.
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
for part, bars in enumerate(sections):
    heat = [.25,.50,.62,.82,1,.94,.76,.61,.30][part]
    for j,c in enumerate(bars):
        bar = part*8+j
        t = bar*6
        notes = chords[c]
        if j%2==0 or bars[j-1]!=c:
            length = 12 if j%2==0 and bars[j+1]==c else 6
            for k,pan,vol in [(0,-.18,1.49),(1,.33,.68),(3,-.12,.83),(4,.06,.59)]:
                bowed(t, notes[k],length,vol*heat,pan)
            if part in (3,4,5,6):
                bowed(t+1,notes[5],length,.52*heat,.31)
        if part==0 and j<4 or part==8 and j>=4:
            string(t,notes[0]+12,.85)
            if j%2==0:
                string(t+.18,notes[4],.68)
                string(t+2,notes[5],.4)
            continue
        line = patterns[(j+part)%4] if part not in (4,5) or j%2 else patterns[3]
        for beat,k in line:
            string(t+beat,notes[k],(.82 if beat==0 else .42)*rng.uniform(.82,1.11),-.45 + .09*(k%2))
        if part in (3,4,5,6):
            drum(t,heat*(.96 if j%2==0 else .69))
            if j%2 or part==4:
                drum(t+3,heat*.46)
            if j in (3,7):
                drum(t+5,heat*.32)
                drum(t+5.5,heat*.18)
        if part in (4,5) and j%2==0:
            for pos,index in enumerate([2,3,4,5,6,7]):
                string(t+pos*.51,notes[index]+12,.21,.61)
    if part in (0,3,4,6,8):
        gong(part*48+.12,78 if part in (0,4) else 81,1 if part!=6 else .58)
    if part in (1,3,4,6,8):
        for i,key in enumerate([50,54,57,59,62,64,66,69,71,74,76]):
            string(part*48-1.43+i*.126,key,.31-i*.008,.65-i*.089)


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
for section, phrase in enumerate(theme):
    for onset,key,length,*ornament in phrase:
        at = section*48+onset
        if section in (0,3):
            string(at,key,.95,.12,2 if length>=4 and key in (62,69) else 0)
            if length>=3:
                string(at+.13,key+12,.33,.33)
        else:
            flute(at,key,length,rng.uniform(.81,.98)*(.83 if key>=78 else 1),*ornament)
            if section in (4,5,6) and length>=3:
                string(at-.04,key-12,.77,.26)
    if section in (1,2,5,7):
        for dt,key in [(21,74),(22,71),(22.7,69),(23.2,64)]:
            string(section*48+dt,key,.43,.55)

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
    ir *= .34/np.linalg.norm(ir)
    mix[channel] += cyclic((out[channel]+out[1-channel])*.5,ir.astype(np.float32))
    filt = signal.butter(2,[34,14100],fs=SR,btype="bandpass",output="sos")
    mix[channel] = signal.sosfilt(filt,np.r_[mix[channel,-SR:],mix[channel]])[SR:]
mix = np.tanh(mix*.151/mix.std())
mix *= .89 / np.max(np.abs(mix))
root = Path(__file__).resolve().parents[1]
print("Peak and RMS",np.max(np.abs(mix)),mix.std(),flush=True)
subprocess.run([get_ffmpeg_exe(),'-v','error','-y','-f','f32le','-ar',str(SR),'-ac','2','-i','pipe:0',
                '-codec:a','libmp3lame','-b:a','192k','-metadata','title=云外行舟','-metadata','album=御剑凌霄',
                str(root/'assets'/'yunwai.mp3')],input=mix.T.astype('<f4').tobytes(),check=True)

