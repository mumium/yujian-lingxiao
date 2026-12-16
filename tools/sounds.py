"""Render the stereo sound bank for the game. All waveforms are generated here."""
from pathlib import Path
import subprocess
import numpy as np
from scipy import signal
from imageio_ffmpeg import get_ffmpeg_exe

SR = 48000
rand = np.random.default_rng(97)
out = np.zeros((SR*12, 2))
pi = np.pi

def clock(d):
    return np.arange(round(SR*d))/SR

def band(x, lo, hi):
    return signal.sosfilt(signal.butter(2,[lo,hi],fs=SR,btype='bandpass',output='sos'),x)

def noise(t, lo, hi):
    x = band(rand.normal(size=len(t)),lo,hi)
    return x/max(x.std(),.001)

def put(start,x,level,pan=0):
    i=round(SR*start)
    x = level*x
    out[i:i+len(x),0]+=x*np.sqrt(1-pan)
    out[i:i+len(x),1]+=x*np.sqrt(1+pan)

def osc(f):
    return np.sin(np.cumsum(f)*(2*pi/SR))

def pulse(t,peak,decay):
    return np.exp(-np.maximum(0,t-peak)/decay)*np.minimum(1,t/peak)**2

def passby(start,d,low,high,level,pan=0,attack=.28):
    t=clock(d)
    x=t/d
    u=(x-attack)/.145
    rush=1/(1+u*u)
    y=noise(t,low,high)*(.38+.48*rush)
    y+=noise(t,high*.83,high*1.93)*(.4-.3*np.tanh(u))*.71
    y+=noise(t,low*.48,low*1.32)*(.6+.32*np.tanh(u))
    y*=rush*np.minimum(1,x*23)*np.minimum(1,(1-x)*6)
    put(start,y,level,pan)

def metal(start,scale,gain,length,pan=0):
    # Inharmonic bending modes and closely spaced pairs, excited by a short strike.
    t=clock(length)
    y=np.zeros_like(t)
    for j,hz in enumerate([524,1132,1914,2871,2890,3760,4690,4731,6210,7897,9174]):
        amp=[.24,.18,.33,.31,.23,.28,.72,.39,.24,.17,.13][j]
        tau=(.09+.2*rand.random())*length
        phase=2*pi*scale*hz*(t+.00008*(1-np.exp(-t/.009)))
        y+=amp*np.sin(phase+rand.uniform(0,6.28))*np.exp(-t/tau)
    y+=noise(t,1200,12500)*np.exp(-t/.009)*1.6
    y+=noise(t,230,870)*np.exp(-t/.019)
    put(start,y*np.minimum(t/.001,1)*np.minimum((length-t)/.052,1),gain,pan)

def scrape(start,d,k,gain,pan):
    t=clock(d)
    x=t/d
    # Friction breaks into short irregular contacts on the leading edge.
    rubbed=.78+.14*noise(t,36,270)+.17*np.sin(105*x+13*x**2)
    y=(noise(t,1200,11200)*.46+noise(t,2300,5300)*.22)*rubbed
    for f in [1850,2650,3780,3900,5400,7220]:
        motion=k*f*(.7+.42*x+.048*noise(t,35,190))
        y+=osc(motion)*(.25+.21*noise(t,105,620))
    y*=np.sin(x*pi)**.49*(.45+.72*x)
    put(start,y,gain,pan)

def thunder(start,length,gain,pan):
    t=clock(length)
    y=noise(t,37,126)+.47*noise(t,91,360)*np.exp(-t*4)
    y*=np.minimum(1,t/.019)*np.exp(-t*4.45/length)*(.8+.23*noise(t,6,18))
    put(start,y,gain,pan)
    for i in range(23):
        dt=rand.exponential(.089)
        z=clock(rand.uniform(.016,.102))
        p=noise(z,390,11700)*np.exp(-z/.008)+noise(z,170,1280)*np.exp(-z/.018)
        put(start+dt,p,gain*rand.uniform(.31,.99)*np.exp(-dt*4),pan)

# Draw, short passing blade, heavy cleave and hard impact.
metal(.012,.74,.42,.25)
scrape(.044,.238,1,.58,-.04)
metal(.245,1.03,.58,.87)
passby(.085,.615,225,2200,.48,.13,.30)
passby(1.264,.465,244,2710,.85,0,.22)
scrape(1.271,.146,1.08,.33,0)
metal(1.361,1.08,.15,.42)
passby(2.51,.96,98,1110,.95,0,.21)
scrape(2.514,.198,.68,.56,.19)
metal(2.63,.63,.57,.96)
passby(2.53,.59,341,4310,.54,-.33,.25)
metal(3.765,.49,.84,.89)
metal(3.78,.81,.46,.63,-.05)
thunder(3.77,1,.62,.05)
# Wing unfurl and the short feather discharge.
passby(5.013,.82,141,760,.76,-.72,.21)
passby(5.06,.96,620,4240,.41,-.58,.21)
thunder(5.115,.86,.36,.73)
thunder(6.266,.82,.72,.82)
# Aperture collapse: converging air, 3 staggered cracks, gusts and a long pressure tail.
passby(7.509,.143,409,6360,.52,-.63,.68)
passby(7.511,.138,130,1240,.84,.49,.64)
for i in range(3):
    t=clock(.28)
    x=noise(t,126,10460)*pulse(t,.001,.012)+noise(t,112,785)*pulse(t,.005,.044)
    put(7.617+i*.017,x,.74-i*.12,(i-1)*.83)
t=clock(2.42)
put(7.621,(osc(42+103*np.exp(-t*27))+.66*noise(t,32,114))*pulse(t,.019,.38),.98)
thunder(7.664,2.32,.54,.71)
passby(7.63,1.38,86,1630,.6,-.77,.13)
passby(7.71,1.18,355,4280,.32,.68,.15)
for i in range(21):
    at=rand.uniform(.145,.83)
    passby(7.5+at,.13+rand.random()*.36,1300,6420,.092*np.exp(-at),(-1)**i*.86,.27)
for i in range(7):
    metal(7.65+rand.uniform(.01,.43),rand.uniform(.8,1.29),.047,.76,(-1)**i*.88)
# Distant stereo diffusion. Leave a margin before each following sample.
for start,end in [(0,1.25),(1.25,2.5),(2.5,3.75),(3.75,5),(5,6.25),(6.25,7.5),(7.5,12)]:
    seg=out[round(start*SR):round(end*SR)]
    dry=seg.mean(axis=1)
    for channel in range(2):
        t=clock(2.7 if start==7.5 else .76)
        ir=noise(t,140,6920)*np.exp(-6*t/t[-1])*np.clip((t-.019)*31,0,1)
        seg[:,channel]+=signal.oaconvolve(dry,ir/np.linalg.norm(ir))[:len(seg)]*(.42 if start==7.5 else .26)
    seg[-4800:]*=np.linspace(1,0,4800)[:,None]
    seg[:]=np.tanh(seg/np.quantile(abs(seg),.998)*.84)*.87
    print(start,seg.std(axis=0))
subprocess.run([get_ffmpeg_exe(),'-y','-v','error','-f','f32le','-ar',str(SR),'-ac','2','-i','pipe:0',
                '-b:a','256k',str(Path(__file__).resolve().parents[1]/'assets'/'foley.mp3')],
               input=out.astype('<f4').tobytes(),check=True)
