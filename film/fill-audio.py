"""Generate a stereo acoustic setting from noise, impulses and damped modes."""
from pathlib import Path
import numpy as np
from scipy.io.wavfile import write
from scipy.signal import butter,sosfilt,fftconvolve
from scipy.interpolate import CubicSpline
rng=np.random.default_rng(1900)
S=48000
N=S*14
pi=2*np.pi
t=np.arange(N)/S
mix=np.zeros((2,N))
def air(lo,hi,n=N):
    a=sosfilt(butter(2,[lo,hi],fs=S,output='sos',btype='band'),rng.normal(size=n))
    return a/a.std()
def drift(rate):
    steps=np.linspace(0,14,int(rate*14))
    return CubicSpline(steps,rng.uniform(-1,1,len(steps)),bc_type='natural')(t)
def roll(a,b):
    x=((t-a)/(b-a)).clip(0,1)
    return x*x*(3-2*x)
def position(a,pan,start=0):
    n=min(len(a),N-start)
    for side,j in enumerate([-1,1]):
        mix[side,start:start+n]+=a[:n]*np.sqrt(1+j*pan)
# Warm low draft and soft slats of high air. Mostly diffuse and steady.
for i in range(2):
    mix[i]+=.025*air(85,290)*(1+.28*drift(.91))+.008*air(340,1140)+.005*air(1200,4300)
position(.022*air(38,152)*(1+.24*drift(1.47)),0)
# Irregular pipe vibration and slight pressure modulation.
pan=.17+.43*roll(5.3,11.1)
press=roll(.48,1.24)*(1-roll(11.60,12.56))
pump=np.cumsum((1.72+.19*drift(2.23))*pi/S)
vib=(1+.14*np.sin(pump)+.11*np.sin(2*pump-.42)+.18*drift(10))
position(press*vib*(.115*air(53,124)+.064*air(142,272)),.06)
position(press*(.024*air(120,141)+.017*air(226,239)),.08)
rush=roll(.85,1.62)*(1-roll(11.67,12.86))
close=roll(0,5.45)*(1-roll(6.24,11.4))
sluice=rush*(.775+.25*close)*(.95+.11*drift(5.4)+.074*drift(15))
# Main rush is centred on the spout, moving off right as the view turns.
position(sluice*(.157*air(219,602)+.128*air(506,1134)+.065*air(1030,2353)),pan)
for sign in [-1,1]:
    exchange=roll(1.16,1.95)*(1-roll(11.8,13.23))*(.59+.41*close)
    riffle=(1+.2*drift(28)+.087*drift(104))
    position(exchange*riffle*(.055*air(1810,4600)+.027*air(3610,6812)+.063*air(392,1700)),pan*.78+sign*.33)
# Fine jets striking the screen and many tiny entrained bubbles. Each is a
# short filtered impulse or a rapidly damped chirp with independent pan.
for at in np.sort(rng.uniform(1.09,13.89,6300)):
    start=int(at*S)
    strength=sluice[start]
    if at>12.6 and rng.random()>.958:strength=rng.uniform(.14,.36)
    if not strength:continue
    freq=np.exp(rng.uniform(np.log(275),np.log(4300)))
    tau=.0094*(850/freq)**.49*rng.uniform(.42,1.18)
    u=np.arange(int(5.7*tau*S))/S
    shape=np.exp(-u/tau)*np.minimum(u/.00072,1)
    direct=np.sin(pi*freq*u*(1+.037*u/tau))
    drop=shape*(direct+.29*rng.normal(size=len(u)))
    position(drop*strength*rng.uniform(.003,.133),pan[start]*.8+rng.uniform(-.43,.43),start)
# Valve pin, wood creak and a handful of quiet, irregular pressure taps.
def knock(at,peak,pitch,pan):
    u=np.arange(S//2)/S
    note=.55*air(220,1260,len(u))*np.exp(-u/.008)
    for f,decay,vol in [(181,.022,.41),(366,.036,.26),(651,.056,.25),(1191,.064,.157),(1902,.046,.115),(3123,.033,.064)]:
        note+=np.sin(pitch*f*u*pi)*np.exp(-u/decay)*vol
    position(note*peak*np.minimum(1,u/.0008),pan,int(at*S))
for args in [(.407,.202,.97,.29),(.494,.104,.96,.29),(.946,.125,1.12,.35),(1.12,.19,.97,.34),(3.79,.18,1.13,.2),(7.42,.235,.98,.52),(10.23,.21,1.12,.61),(12.295,.276,.85,.66),(12.352,.118,.91,.65),(13.158,.077,1.08,.29)]:
    knock(*args)
for at,length,vol in [(.419,.515,.123),(12.004,.276,.094)]:
    u=t-at
    phase=pi*np.cumsum(221+68*np.sin(u*5.71)+46*drift(15))/S
    creak=(np.sin(phase)*.45+np.sin(2.091*phase)*.067+.46*air(189,440))
    position(creak*vol*roll(at,at+.091)*(1-roll(at+.095,at+length))*(.7+.39*drift(64)),.31)
# Binaural early reflections and diffuse timber loft reverb.
dry=mix.copy()
for side in [0,1]:
    for ms,amp in [(7,.073),(12,.116),(21,.102),(33,.083),(44,.057)]:
        delay=int((ms+rng.uniform(-1.3,1.3))*S*.001)
        mix[side,delay:]+=amp*(.4*dry[side,:-delay]+.6*dry[1-side,:-delay])
    u=t[:S]
    ir=(air(112,3870,S)*np.exp(-u/.079)+air(79,1140,S)*np.exp(-u/.139))*np.minimum(u/.043,1)
    mix[side]+=.232*fftconvolve(ir/np.linalg.norm(ir),dry.mean(axis=0))[:N]
mix=sosfilt(butter(2,38,btype='highpass',fs=S,output='sos'),mix,axis=1)
mix*=roll(0,.159)*(1-roll(13.30,13.999))
mix*=.46/np.max(np.abs(mix))
db=lambda v:20*np.log10(v)
print('peak dBFS',db(abs(mix).max()),'RMS',db(mix.std()),'stereo',np.corrcoef(mix)[0,1])
print('RMS per sec',db(mix.reshape(2,14,S).std(axis=(0,2))).round(1))
write(Path(__file__).with_name('fill-audio.wav'),S,np.int16(mix.T*32767))
