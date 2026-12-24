import {pourForFill} from './pan-volume.js'

// The pipe, the sheet of liquid at the strainer and the hot surface are
// separate sounds. Their sources run on the audio clock, including on
// slow phones where frames and position updates may be far apart.
const random = (a,b) => a + Math.random() * (b-a)
const ramp = x => x <= 0 ? 0 : x >= 1 ? 1 : x*x*(3-2*x)

// A wet patter in the middle of the continuous rush. Each bubble is a
// small, quickly damped rise in pitch. Wrap the tails across the seam.
// A small wavetable keeps the one-time setup cost low on phones.
function bubbles(ctx) {
  const rate = 22050
  const buf = ctx.createBuffer(1, rate*5, rate)
  const data = buf.getChannelData(0)
  const wave = Float32Array.from({length:4096}, (_,i) => Math.sin(i*Math.PI/2048))
  for (let i = 0; i < 920; i++) {
    const at = Math.floor(Math.random()*data.length)
    const hz = 280 * 14 ** Math.random()
    const decay = rate * random(.004,.013) * Math.sqrt(810/hz)
    let level = random(.04,.31)
    const speed = wave.length*hz/rate
    const chirp = .037/decay, fade = Math.exp(-1/decay)
    for (let k=0; k<decay*5; k++) {
      const tone = wave[(k*speed*(1+chirp*k)) & 4095]
      data[(at+k)%data.length] += tone*level*Math.min(1,k/15)
      level *= fade
    }
  }
  return buf
}

export function coolshipBed(ctx, noise, roomBus) {
  let spray, bed
  return state => {
    if (!state) {
      bed?.stop()
      bed = null
      return
    }
    spray ??= bubbles(ctx)
    bed ??= open(ctx, noise, spray, roomBus)
    bed.update(state)
  }
}

function open(ctx, noise, spray, roomBus) {
  const sources = []
  const cutoff = ctx.createBiquadFilter()
  cutoff.type = 'lowpass'
  cutoff.Q.value = -.9
  const gain = ctx.createGain()
  gain.gain.value = 0
  const direction = ctx.createStereoPanner?.()
  if (direction) cutoff.connect(direction).connect(gain)
  else cutoff.connect(gain)
  gain.connect(roomBus)

  // Unrelated starting points and slightly different playback rates keep
  // the screen, pipe and left/right splashes from cycling in lockstep.
  function layer(buffer, speed, pan, hz, q) {
    const src = ctx.createBufferSource()
    src.buffer = buffer
    src.loop = true
    src.playbackRate.value = speed
    let signal = src
    if (hz) {
      const shape = ctx.createBiquadFilter()
      shape.type = 'bandpass'
      shape.frequency.value = hz
      shape.Q.value = q
      signal = signal.connect(shape)
    }
    if (pan && ctx.createStereoPanner) {
      const stereo = ctx.createStereoPanner()
      stereo.pan.value = pan
      signal = signal.connect(stereo)
    }
    const volume = ctx.createGain()
    volume.gain.value = 0
    signal.connect(volume).connect(cutoff)
    src.start(0, Math.random()*buffer.duration)
    sources.push(src)
    return volume.gain
  }
  const pipe = layer(noise,.719,0,126,1.28)
  const body = layer(noise,.933,-.09,445,.74)
  const screen = layer(noise,1.153,.17,1420,.78)
  const steam = layer(noise,.877,.065,2700,.71)
  const left = layer(spray,.845,-.53)
  const right = layer(spray,1.091,.48)

  // Short, uneven metal ticks as the copper expands and later cools.
  // They travel through the same walls and distance filter as the water.
  let nextTick = ctx.currentTime + random(2.7,6.8)
  function tick(at, strength) {
    const pitch = random(.91,1.1)
    for (const [hz,level,length] of [[212,.013,.21],[472,.008,.12],[926,.005,.059]]) {
      const osc = ctx.createOscillator()
      const strike = ctx.createGain()
      osc.frequency.value = hz*pitch
      strike.gain.setValueAtTime(0,at)
      strike.gain.linearRampToValueAtTime(strength*level,at+.002)
      strike.gain.exponentialRampToValueAtTime(.00001,at+length)
      osc.connect(strike).connect(cutoff)
      osc.start(at)
      osc.stop(at+length)
    }
  }

  return {
    update({progress:p, heat, room, dist, pan = 0, pour}) {
      const t = ctx.currentTime
      const loft = room === 2, below = room === 1
      const near = 1 / Math.sqrt(1 + .23*dist*dist)
      // Reflected sound persists across the loft. On the floor below,
      // the pump carries farther through the beams than the fine spray.
      const level = loft ? .16+.84*near : below ? .34 : room === 0 ? .113 : .079
      const hz = loft ? 1620+7650*near : below ? 830 : room === 0 ? 305 : 425
      const side = loft && direction ? pan*(.35+.4*near) : 0
      // StereoPanner sums the two correlated channels as the head turns.
      // Compensate that rise so turning in place does not bring the pan closer.
      const boost = Math.sqrt(1+.91*Math.sin(Math.abs(side)*Math.PI/2))
      cutoff.frequency.setTargetAtTime(hz,t,.135)
      gain.gain.setTargetAtTime(level/boost,t,.115)
      direction?.pan.setTargetAtTime(side,t,.115)

      // Back pressure precedes the first rush. The last few drops outlast
      // the pump. The open pan stays audible even after the valve closes.
      const {flow:pressure,impact:flow,runoff:scatter} = pour??pourForFill(p)
      const hot = ramp(p/.045)*heat
      const throb = 1+.092*Math.sin(5.3*t)+.046*Math.sin(3.87*t)
      const swell = 1+.12*Math.sin(1.73*t)+.06*Math.sin(3.02*t+.9)
      const flutter = random(.86,1.14)
      pipe.setTargetAtTime(pressure*(below ? .295 : .179)*throb,t,.098)
      body.setTargetAtTime((.167*flow+.016*hot)*swell,t,.139)
      screen.setTargetAtTime(.068*scatter*(1.02-.29*p)*flutter,t,.125)
      steam.setTargetAtTime(.023*hot*(1+.16*Math.sin(t*.83)),t,.37)
      left.setTargetAtTime(.106*scatter*flutter,t,.11)
      right.setTargetAtTime(.093*scatter*(2-flutter),t,.11)
      if (t >= nextTick && hot > .12) {
        tick(t+random(.01,.11),hot*random(.47,1))
        nextTick = t + random(5.5,14) / Math.max(.3,hot)
      }
    },
    stop() {
      const t = ctx.currentTime
      gain.gain.setTargetAtTime(0,t,.025)
      for (const src of sources) src.stop(t+.14)
      sources[0].onended = () => gain.disconnect()
    }
  }
}
