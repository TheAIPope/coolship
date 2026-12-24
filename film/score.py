"""The last lamp • Original 25 s Coolship cue. All sounds synthesized here."""
from pathlib import Path
import wave
import numpy as np
from scipy.signal import butter, sosfilt, iirpeak, lfilter, fftconvolve

sr = 48000
N = sr * 25
rng = np.random.default_rng(1900)
u = rng.uniform
pi = np.pi
def time(d):
    return np.arange(int(round(d * sr))) / sr

def freq(note):
    return 440 * 2 ** ((note - 69) / 12)

def noise(d, low, high):
    a = sosfilt(butter(2, [low, high], btype='bandpass', fs=sr, output='sos'), rng.standard_normal(round(sr*d)))
    return a / np.std(a)

def ramp(t, length):
    return np.sin(.5*pi*np.clip(t/length, 0, 1))**2

def space():
    return np.zeros((N,2))

guitar, strings, objects, air = [space() for _ in range(4)]

def place(stem, a, at, pan=0, gain=1):
    offset = int(round(at*sr))
    size = min(len(a), N-offset)
    azimuth = (pan+1)*pi/4
    stem[offset:offset+size] += np.outer(a[:size], gain*np.array([np.cos(azimuth),np.sin(azimuth)]))

# Dispersive plucked strings with a movable plucking point. The initial tension
# relaxes after the stroke. High partials decay faster than the open string.
def pluck(at, note, level, sustain, pan, position, detune):
    f = freq(note + detune)
    t = time(sustain+.080)
    p = 2*pi*f*(t + .00016*(1-np.exp(-t/.032)) + .000006*np.sin(2*pi*u(2.3,4.4)*t))
    y = np.zeros_like(t)
    tau = (1.45 if f<170 else 1.13) * u(.89,1.11)
    inharm = 1.25e-5*(1+f/400)
    for n in range(1, min(40,int(8000/f))+1):
        amp = (np.sin(n*pi*position)/np.sin(pi*position)) * n**-1.42
        amp *= u(.90,1.10)/(1+(n*f/3390)**1.62)
        decay = 1/tau + .46*(n-1)**.83 + .00037*n*f
        phase = n*np.sqrt(1+inharm*(n*n-1))*p
        y += amp*np.sin(phase + u(-.15,.15))*np.exp(-decay*t)
    y *= ramp(t, u(.0025,.0048)) * ramp(t[-1]-t, .08)
    hit = time(.09)
    y[:len(hit)] += ramp(hit,.001)*(
        .105*noise(.09,730,4350)*np.exp(-hit/.010)
        + .062*noise(.09,240,1140)*np.exp(-hit/.018))
    place(guitar, y, at, pan, level)

# 6/8, two bars per shot. Each event is eighth, MIDI note, touch, ring time.
# The low open D returns out of the C chord under the last title.
parts = [
 [(0,38,.84,3.8),(.09,57,.68,2.24),(1,50,.42,2.6),(2,53,.48,2.1),(3,62,.92,.97),(4.55,65,.78,.76),(5.52,64,.46,.48)],
 [(0,48,.73,2.15),(.04,64,.83,2.18),(1,55,.48,2.08),(2,60,.46,1.8),(3,62,.72,1.55),(4.03,55,.42,1.52),(5,57,.55,1.36)],
 [(0,47,.85,2.3),(.11,62,.85,2.05),(1,50,.42,2.4),(1.95,55,.52,1.8),(2.92,59,.82,1.4),(4,62,.70,1.6),(5,64,.61,.62)],
 [(0,45,.90,2.35),(.1,67,.90,1.32),(.98,52,.49,1.86),(2,55,.52,2),(3,64,.81,1.65),(4.03,60,.56,1.43),(5.38,62,.63,1.2)],
 [(0,41,.80,2.25),(.055,48,.60,2.4),(.134,53,.53,2.17),(.177,57,.42,2.35),(.238,64,.64,1.7),(.277,69,.92,1.8),(3.96,67,.59,.98),(5,65,.54,.51)],
 [(0,48,.73,2.1),(.06,64,.87,2.1),(1.55,55,.44,1.58),(2.98,59,.63,1.27),(3.92,62,.52,1.7),(5,60,.42,.7)],
 [(.03,38,.73,3.4),(.15,57,.66,2),(.99,50,.45,2.1),(2.07,53,.45,1.7),(3.09,62,.78,1.39),(4.62,65,.66,.73),(5.52,64,.43,.38)],
 [(0,47,.81,2.17),(.08,62,.8,2.2),(1,50,.44,1.99),(1.99,55,.48,1.7),(3,59,.74,1.23),(3.99,62,.60,1.33),(4.99,67,.66,1.44)],
 [(0,48,.78,2.21),(.09,64,.82,1.4),(1,55,.47,2.2),(2,60,.56,1.32),(3,67,.72,.78),(4,64,.65,.76),(5,60,.46,.6)],
 [(0,38,.84,3.28),(.063,45,.52,3.16),(.14,50,.45,3.01),(.24,53,.43,2.99),(.33,57,.62,2.82),(.47,62,.83,2.88)]
]
for i, events in enumerate(parts):
    for sub, note, vol, dur in events:
        at = .088 + i*2.5 + sub*5/12 + u(-.011,.011)
        pan = -.22 + (note-38)*.012 + u(-.046,.046)
        pluck(at, note, vol*u(.94,1.07), dur, pan, u(.155,.252), u(-.023,.022))
    if i in (1,3,4,6,7,9):
        # Finger passing over the wound lower courses.
        t = time(.14)
        rub = noise(.14,770,2240) * (.028+.024*np.sin(2*pi*(52*t+172*t*t)))
        place(guitar,rub*ramp(t,.046)*ramp(.14-t,.072), i*2.5-.085,-.32,.83)
for center,Q,boost in [(108,3,.41),(202,3.5,.41),(276,5,.24),(441,7,.15),(636,4,.34),(1030,4,.14)]:
    guitar += boost*lfilter(*iirpeak(center,Q,fs=sr),guitar,axis=0)

# Breath in the low strings, not a loop. Independent bow vibrato, friction and
# loose detuning model two players in slightly different parts of the room.
def bow(at,note,dur,vol,pan):
    t = time(dur)
    vphase = 2*pi*u(4.05,5.0)*t + u(0,2*pi) + .33*np.sin(2*pi*1.15*t)
    wavering = .0019*np.sin(vphase)*ramp(t,.8) + .00064*noise(dur,.65,3.6)
    f = freq(note+u(-.043,.043))
    p = 2*pi*f*np.cumsum(1+wavering)/sr
    y = np.zeros_like(t)
    for n in range(1, min(28,int(4850/f))):
        h = n*f
        strength = (1+.55*np.exp(-((h-425)/125)**2)+.42*np.exp(-((h-1040)/170)**2))
        y += strength*u(.65,1.19)*np.sin(p*n+u(0,2*pi))/n**1.23
    y += .046*noise(dur,340,1500)
    y *= ramp(t, min(dur*.43,.81))*ramp(t[-1]-t,min(dur*.47,1.02))*(1+.082*noise(dur,1,4))
    place(strings,y,at,pan,vol)

for at,note,dur,g in [(0,38,3.32,.58),(2.06,43,3.31,.47),(4.69,43,2.9,.62),(7.2,45,3.44,.58),(9.54,41,3.64,.76),(12.14,48,3.62,.58),(14.88,38,3.28,.41),(17.15,43,3.51,.59),(19.64,48,3.51,.55),(22.11,38,2.75,.64)]:
    bow(at,note,dur,g,.29)
for at,note,dur,g in [(.39,57,3.12,.37),(2.44,55,3.1,.36),(4.96,50,3.31,.40),(7.22,52,3.40,.42),(9.49,57,3.86,.50),(12.15,55,3.34,.46),(16.87,50,3.9,.39),(19.94,52,3.21,.43),(22.08,53,2.70,.44)]:
    bow(at,note,dur,g,-.36)
for at,note,dur,g in [(7.14,64,3.48,.19),(9.38,65,2.7,.29),(11.17,64,2.31,.25),(12.57,62,2.94,.25),(18.75,59,2.15,.17),(20.03,60,2.95,.25),(22.08,62,2.85,.28)]:
    bow(at,note,dur,g,.51)

# Tiny foreground cues and barely audible, shifting ambient spaces.
def ring(at,pan,f0,partials,gain):
    for multiple,amp,tau in partials:
        t = time(5*tau)
        a = np.sin(2*pi*f0*multiple*t)*np.exp(-t/tau)*ramp(t,.003)
        place(objects,a,at,pan,gain*amp)
for at in [.59,1.11,16.84]:
    t = time(.27)
    wet = np.sin(2*pi*u(365,424)*(t+.95*(t-.033*(1-np.exp(-t/.033)))))
    place(objects,(wet+.025*noise(.27,470,2800))*np.exp(-t/.048)*ramp(t,.004),at,-.47,.064)

# A soft knock on a copper pot and a pair of glasses at the inn.
ring(5.095,.41,220,[(1,1,.63),(1.009,.75,.45),(2.37,.4,.44),(4.14,.23,.33),(5.92,.18,.19),(9.23,.09,.12)],.18)
for at,ratio,level in [(20.29,1,.098),(20.439,1.25,.05)]:
    ring(at,.34,1046.5*ratio,[(1,1,.19),(1.008,.71,.18),(2.67,.47,.12),(3.89,.34,.061)],level)
for at in [15.135,15.36]:
    t=time(.18)
    hollow = noise(.18,230,1530)*np.exp(-t/.011)+1.3*np.sin(2*pi*(204*t-230*t**2))*np.exp(-t/.039)
    place(objects,hollow*ramp(t,.001),at,-.29,.097)
for at in 20+np.sort(u(0,4,26)):
    t = time(.10)
    a = noise(.10,670,1820)*ramp(t,.0013)*np.exp(-t/u(.005,.019))
    place(objects,a,at,-.56,u(.012,.058))
# Diffuse room tone and a draft crossing the slats in the coolship shot.
for az in [-.75,.75]:
    t = time(25)
    bed = .37*noise(25,62,172) + .25*noise(25,165,425)
    for start,stop,lo,hi,g in [(4,10.25,220,1140,.42),(9.0,15.56,125,560,.81),(19.55,25,110,430,.54)]:
        sw = ramp(t-start,1.41)*ramp(stop-t,1.2)
        bed += sw*g*noise(25,lo,hi)*(1+.31*noise(25,.2,1))
    place(air, bed, 0, az)

# Early reflections of a timber room and a diffuse tail with soaked-up treble.
def impulse(rt, c):
    t = time(rt)
    ir = np.exp(-6.9*t/rt)*noise(rt,120,5100)*ramp(t-.026,.051)
    ir += .72*np.exp(-8*t/rt)*noise(rt,280,2390)*ramp(t-.045,.051)
    ir /= np.linalg.norm(ir)
    for ms,g in [(16,.34),(23,.29),(32,-.22),(47,.18),(61,.18),(88,-.15)]:
        ir[round((ms+u(-1.7,1.7))*sr/1000)] += g
    return ir/np.linalg.norm(ir)

def rms(x):
    return np.sqrt(np.mean(x*x))

ir = np.stack([impulse(2.36,c) for c in range(2)], axis=-1)
def room(x,amount):
    reverb = fftconvolve(ir,x.mean(axis=1)[:,None],axes=0)[:N]
    return x + reverb * (amount*rms(x)/rms(reverb))

mix = space()
for group,db,amt in [(guitar,0,.32),(strings,-9.7,.54),(objects,-19,.53),(air,-27,.04)]:
    mix += room(group,amt)*10**(db/20)/rms(group)
mix = sosfilt(butter(2,49,'highpass',fs=sr,output='sos'),mix,axis=0)
t=time(25)
mix *= (ramp(t,.077)*ramp(25-t,1.64))[:,None]
mix *= .169/rms(mix)
mix = .815*np.tanh(mix/.89)
print('stereo RMS (dBFS)',20*np.log10(np.sqrt(np.mean(mix**2,axis=0))))
print('peak (dBFS)',20*np.log10(np.max(np.abs(mix))))
print('mono compatibility',np.corrcoef(mix.T)[0,1])
print('shot RMS (dBFS)',[round(float(20*np.log10(rms(x))),2) for x in np.split(mix,5)])
assert mix.shape==(25*48000,2) and np.all(np.isfinite(mix)) and np.abs(mix).max()<1
# Dither on conversion to 24 bit little endian PCM.
ints = np.rint(mix*8388607 + u(-.5,.5,mix.shape) + u(-.5,.5,mix.shape)).astype('<i4')
pcm=ints.reshape(-1).view('u1').reshape((-1,4))[:,:3].tobytes()
with wave.open(str(Path(__file__).with_name('score.wav')),'wb') as out:
    out.setparams((2,3,sr,N,'NONE','NONE'))
    out.writeframes(pcm)
