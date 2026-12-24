import {coolshipBed} from './coolship-audio.js'

// A quiet six-beat air in D Dorian. The top line leaves a little space
// for the cellar itself. All sounds share one short, dark room echo.
const bars = [
  [50, 57, 65, 64, 69, 65],
  [43, 55, 62, 64, 67, 71],
  [48, 55, 64, 67, 72, 71],
  [45, 52, 60, 64, 69, 67],
  [41, 53, 60, 65, 69, 64],
  [43, 50, 59, 62, 67, 64],
  [45, 52, 60, 64, 67, 60],
  [50, 57, 62, 65, 64, 62],
]
const random = (min, max) => min + Math.random() * (max - min)
let cellar, enabled = false, space = 'home'
let transfer = null

// Positions arrive with the game clock. Never create/resume an AudioContext
// from this hook. A later unmute can pick up exactly where the player stands.
export function updateCoolshipSound(progress, heat, room, dist, pan = 0, pour) {
  const active = (progress > 0 || pour?.flow > 0) && (progress < 1 || heat > 0) && room >= 0 && room <= 3
  transfer = active ? {
    pour,
    progress: Math.min(1, progress),
    heat: Math.max(0, Math.min(1, heat || 0)),
    room, dist: Number.isFinite(dist) ? Math.max(0, dist) : 0,
    pan: Math.min(1, Math.max(-1, pan || 0))
  } : null
  if (enabled && !document.hidden) cellar.coolship(transfer)
}

// The cellar rack keeps the original mix. In Walk, the floor, draft and
// reflections change together as the player crosses a threshold.
const rooms = {
  home:    { air:310, draft:.085, echo:.28, walls:1450 },
  cellar:  { air:215, draft:.062, echo:.41, walls:1180, heel:150, sole:810 },
  hall:    { air:395, draft:.073, echo:.34, walls:1920, heel:195, sole:1060 },
  attic:   { air:535, draft:.095, echo:.20, walls:1330, heel:108, sole:490 },
  taproom: { air:240, draft:.055, echo:.15, walls:980,  heel:126, sole:610 },
}

export function ambience(room, walking) {
  const next = walking && Object.hasOwn(rooms,room) ? room : 'home'
  if (space === next) return
  space = next
  if (enabled && !document.hidden) cellar.enter()
}

export function step() {
  if (space !== 'home' && enabled && !document.hidden) cellar.step()
}

// Only called from a gesture. Muted play never allocates an audio context.
export function setSound(on) {
  if (on && !cellar) {
    const Context = window.AudioContext || window.webkitAudioContext
    if (!Context) return false
    try {
      cellar = soundscape(new Context())
    } catch {
      return false
    }
    document.addEventListener('visibilitychange', () => cellar.fade(enabled && !document.hidden))
  }
  enabled = !!on
  cellar?.fade(enabled && !document.hidden)
  return enabled
}

export function play(cue) {
  if (cue === 'tap-off') return cellar?.stopTap()
  if (enabled && !document.hidden) cellar.play(cue)
}

function soundscape(ctx) {
  const output = ctx.createGain()
  output.gain.value = 0
  output.connect(ctx.destination)
  const room = ctx.createGain()
  room.connect(output)
  const delay = ctx.createDelay()
  const walls = ctx.createBiquadFilter()
  const echo = ctx.createGain()
  delay.delayTime.value = 0.219
  walls.frequency.value = 1450
  echo.gain.value = 0.28
  room.connect(delay).connect(walls).connect(echo).connect(room)

  // Reuse one noise buffer for the breeze, fire, and splashing water.
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = random(-1, 1)
  const coolship = coolshipBed(ctx, noise, room)
  function air(hz, type) {
    const src = ctx.createBufferSource()
    src.buffer = noise
    src.loop = true
    const filter = ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.value = hz
    src.connect(filter)
    return { src, filter }
  }
  let tap
  function stopTap(){
    if (!tap) return
    const t=ctx.currentTime
    tap.gain.gain.setTargetAtTime(0,t,.012)
    tap.src.stop(t+.09)
    tap=null
  }
  const wind = air(310, 'lowpass')
  const draft = ctx.createGain()
  draft.gain.value = 0.085
  wind.filter.connect(draft).connect(output)
  wind.src.start()

  function envelope(at, volume, attack, duration, pan) {
    const amp = ctx.createGain()
    amp.gain.setValueAtTime(0, at)
    amp.gain.linearRampToValueAtTime(volume, at + attack)
    amp.gain.exponentialRampToValueAtTime(0.00005, at + duration)
    if (pan && ctx.createStereoPanner) {
      const panner = ctx.createStereoPanner()
      panner.pan.value = pan
      amp.connect(panner).connect(room)
    } else amp.connect(room)
    return amp
  }

  function rustle(at, hz, volume, duration, attack = 0.002, pan) {
    const { src, filter } = air(hz, 'bandpass')
    filter.connect(envelope(at, volume, attack, duration, pan))
    src.start(at, random(0, noise.duration))
    src.stop(at + duration)
  }

  function tone(at, hz, volume, duration, end = hz, attack = 0.009, pan) {
    const osc = ctx.createOscillator()
    osc.frequency.setValueAtTime(hz, at)
    if (end !== hz) osc.frequency.exponentialRampToValueAtTime(end, at + duration * 0.42)
    osc.connect(envelope(at, volume, attack, duration, pan))
    osc.start(at)
    osc.stop(at + duration)
  }

  function pluck(at, midi, volume, length = 2.8) {
    const hz = 440 * 2 ** ((midi - 69) / 12)
    tone(at, hz, volume, length, hz, 0.017)
    tone(at, hz * 2.004, volume * 0.38, length * 0.52)
    tone(at, hz * 3.01, volume * 0.15, length * 0.24)
  }

  function drop(at, hz, volume, pan) {
    tone(at, hz, volume, 0.18, hz * 2.05, 0.004, pan)
    tone(at + 0.028, hz * 2.1, volume * 0.3, 0.35, hz * 2.1, .009, pan)
  }

  // Slightly inharmonic partials give each object a struck, ringing sound.
  function ring(t, hz, volume, length, pan) {
    tone(t, hz, volume, length, hz, .009, pan)
    tone(t, hz * 1.006, volume * .43, length * .65, hz * 1.006, .01, pan)
    tone(t, hz * 2.39, volume * .22, length * .27, hz * 2.39, .005, pan)
  }

  let roomTimer, lastStep = -1, side = 1
  function step() {
    const t = ctx.currentTime + .01
    if (ctx.state !== 'running' || t - lastStep < .31) return
    lastStep = t
    side *= -1
    const {heel, sole} = rooms[space]
    const pitch = heel * random(.89, 1.1), pan = side * .14
    tone(t, pitch, .031, .18, pitch * .6, .012, pan)
    rustle(t, sole * random(.88, 1.13), .055, .13, .014, pan)
    rustle(t + .084, sole * .67, .035, .14, .011, pan)
    if (space === 'attic' && Math.random() < .18) {
      tone(t + .07, 255, .009, .46, random(189, 220), .062, pan)
    }
  }

  // Free-running sounds avoid the rhythm of the music. Only the current
  // room has a timer, and every sound made here has a bounded lifetime.
  function detail() {
    if (!enabled || document.hidden || space === 'home') return
    const t = ctx.currentTime + .02, chance = Math.random()
    switch (space) {
      case 'cellar':
        drop(t, random(310,475), .032, -.4)
        if (chance < .44) drop(t + random(.18,.47), random(420,540), .014, -.32)
        break
      case 'hall':
        rustle(t, random(470,630), .029, 2.7, .53, -.29)
        if (chance < .52) ring(t + .21, 220, .022, 2.9, .36)
        break
      case 'attic':
        rustle(t, random(230,415), .048, 3.7, .92, random(-.58,.58))
        if (!transfer && chance < .23) ring(t + .57, 587.33, .012, 3.6, .34)
        break
      case 'taproom':
        for (let i = 0; i < 4; i++) {
          rustle(t + random(0,1.96), random(640,1680), random(.022,.052), random(.045,.16), .005, -.36)
        }
        if (chance < .31) ring(t + .36, 880, .012, 1.04, .46)
        break
    }
    roomTimer = setTimeout(detail, space === 'taproom' ? random(2100,3050) : random(3250,5900))
  }
  function enter() {
    clearTimeout(roomTimer)
    const now = ctx.currentTime, profile = rooms[space]
    draft.gain.cancelScheduledValues(now)
    draft.gain.setTargetAtTime(profile.draft, now, .49)
    wind.filter.frequency.setTargetAtTime(profile.air, now, .7)
    echo.gain.setTargetAtTime(profile.echo, now, .32)
    walls.frequency.setTargetAtTime(profile.walls, now, .39)
    if (space !== 'home') roomTimer = setTimeout(detail, random(420,950))
  }

  let bar = 0, next = 0, timer, pause
  function schedule() {
    const at = Math.max(ctx.currentTime + 0.06, next)
    const level = space === 'home' ? random(.05,.11) : rooms[space].draft * random(.8,1.16)
    draft.gain.setTargetAtTime(level, at, 1.3)
    // Let the loft take the lead. Existing notes can die away naturally.
    const score = transfer?.room === 2 ? (transfer.progress < 1 ? .44 : 1-.48*transfer.heat)
      : transfer?.room === 1 ? .79 : 1
    bars[bar].forEach((midi, beat) => {
      if (beat > 1 && Math.random() < 0.42) return
      pluck(at + beat * 0.58 + random(0, 0.04), midi,
        score * (beat === 0 ? 0.086 : random(0.035, 0.06)), beat === 0 ? 5.8 : 3.1)
    })
    if (space === 'home') {
      for (let i = 0; i < 4; i++) {
        rustle(at + random(0, 3.4), random(650, 2600), random(0.013, 0.042), random(0.02, 0.11))
      }
      if (Math.random() < 0.3) drop(at + random(1, 3), random(420, 660), 0.035)
    }
    bar = (bar + 1) % bars.length
    next = at + 6 * 0.58
    timer = setTimeout(schedule, (next - ctx.currentTime - 0.25) * 1000)
  }

  function resume() {
    if (ctx.state !== 'running') ctx.resume().catch(() => {})
  }

  return {
    enter, step, coolship,
    fade(on) {
      clearTimeout(roomTimer)
      clearTimeout(pause)
      clearTimeout(timer)
      coolship(on ? transfer : null)
      output.gain.setTargetAtTime(on ? 0.82 : 0, ctx.currentTime, on ? 0.09 : 0.024)
      if (on) {
        resume()
        enter()
        timer = setTimeout(schedule, Math.max(0, (next - ctx.currentTime - 0.25) * 1000))
      } else {
        pause = setTimeout(() => ctx.suspend().catch(() => {}), 160)
      }
    },
    stopTap,
    play(cue) {
      resume()
      const t = ctx.currentTime + 0.012
      const phrase = (notes, step) => notes.forEach((n, i) => pluck(t + i * step, n, 0.115, 1.65))
      switch (cue) {
        case 'tap-on': {
          stopTap()
          const {src,filter}=air(680,'bandpass')
          const gain=ctx.createGain()
          gain.gain.value=.21
          filter.frequency.exponentialRampToValueAtTime(1240,t+2)
          filter.connect(gain).connect(room)
          src.start(t)
          tap={src,gain}
          tone(t,305,.075,.12,118,.003)
          for(let i=0;i<3;i++)drop(t+.05*i,298+36*i,.04)
          break
        }
        case 'tap-band': ring(t,1318,.04,.4,0); break
        case 'tap-spill':
          rustle(t,940,.21,.48)
          tone(t,260,.105,.33,108)
          break
        case 'tap-score1': case 'tap-score2': case 'tap-score3': case 'tap-score4': case 'tap-score5': {
          const pitch=[62,65,69,74,77][Number(cue.at(-1))-1]
          phrase([pitch,pitch+7],.064)
          break
        }
        case 'tap':
          rustle(t, 1300, 0.075, 0.055)
          tone(t, 345, 0.092, 0.12, 220, 0.003)
          break
        case 'open': phrase([62, 69], 0.076); break
        case 'close': phrase([64, 57], 0.068); break
        case 'bench-press':
          rustle(t,580,.1,.28,.025)
          tone(t+.26,121,.14,.11,64,.003)
          rustle(t+.28,620,.08,.12,.01)
          for(const dt of [.55,.6,.69])ring(t+dt,random(1920,2320),.023,.17,.2)
          ring(t+.86,807,.041,.43,.18)
          break
        case 'oak-full': case 'oak-hollow': {
          const full=cue==='oak-full'
          for(const dt of [0,.184]){
            rustle(t+dt,full?860:1340,.11,.049,.003)
            tone(t+dt,full?157:332,.185,full?.138:.25,full?109:309,.002)
            tone(t+dt,full?275:560,.085,full?.082:.177,full?219:490,.003)
          }
          break
        }
        case 'cask-roll':
          rustle(t,356,.079,.39,.022)
          for(const dt of [0,.095,.21]){
            tone(t+dt,132,.056,.087,63,.008)
            rustle(t+dt,980,.04,.047,.01)
          }
          ring(t+.275,743,.018,.22,.21)
          break
        case 'cask-drip':
          drop(t,365,.069)
          drop(t+.133,269,.056)
          drop(t+.61,331,.055)
          break
        case 'van-start':
          tone(t,52,.061,.44,99,.037)
          tone(t+.18,84,.049,.42,42,.058)
          rustle(t+.02,325,.075,.55,.094)
          ring(t+.51,860,.023,.32,-.3)
          ring(t+.56,1150,.024,.48,.2)
          break
        case 'cafe-chair':
          rustle(t,415,.112,.32,.022)
          tone(t+.23,195,.078,.12,105,.006)
          ring(t+.31,854,.027,.34,-.26)
          ring(t+.37,1076,.029,.33,.22)
          break
        case 'cafe-trade':
          rustle(t,585,.14,.24,.018)
          tone(t+.21,223,.084,.115,119,.003)
          phrase([57,64,66],.132)
          break
        case 'bar-slide':
          rustle(t,665,.16,.29,.028)
          rustle(t+.05,2100,.055,.18,.041)
          tone(t+.21,186,.057,.125,91,.005)
          break
        case 'inn-bell':
          ring(t,1240,.056,.67,-.36)
          ring(t+.14,1640,.036,.9,-.22)
          break
        case 'fruit-left': case 'fruit-right': {
          const side=cue==='fruit-left'?-.54:.54
          rustle(t,2700,.12,.062,.016,side)
          for(let i=0;i<3;i++)tone(t+.09+.036*i,random(216,320),.086,.094,100+18*i,.005,side)
          break
        }
        case 'rain':
          rustle(t,143,.184,2.42,.12)
          rustle(t+.29,3700,.068,2.83,.27)
          for(let i=0;i<10;i++)drop(t+i*.18,random(216,480),.033,random(-.61,.61))
          break
        case 'shutter':
          rustle(t,940,.22,.095)
          tone(t,276,.08,.15,103,.004)
          rustle(t+.085,2430,.11,.12)
          tone(t+.08,192,.057,.16,87,.004)
          break
        case 'bell':
          rustle(t,420,.106,.35)
          ring(t+.12,956,.036,1.08,-.22)
          ring(t+.31,1018,.024,1.42,-.17)
          break
        case 'valve':
          rustle(t,980,.10,.24)
          tone(t+.09,400,.016,.40,570,.06)
          ring(t+.31,390,.025,.49,.13)
          break
        case 'stream':
          rustle(t,164,.196,2.29,.38,-.21)
          rustle(t,580,.144,1.76,.36,.05)
          rustle(t,2040,.045,1.58,.41,-.08)
          for(let i=0;i<3;i++)drop(t+i*.128,random(155,280),.019,random(-.24,.22))
          break
        case 'copper':
          rustle(t,590,.124,.19)
          ring(t,random(145,188),.058,.85,.18)
          ring(t+.042,312,.017,.54,-.1)
          break
        case 'door':
          rustle(t, 945, .066, .14, .012)
          tone(t + .04, 276, .019, .44, 196, .061)
          rustle(t + .32, 390, .08, .23, .015)
          tone(t + .32, 124, .058, .32, 78, .011)
          break
        case 'discovery':
          phrase([57, 62, 69, 76], .145)
          ring(t + .58, 587.33, .032, 3.1, .18)
          break
        case 'trickle':
          rustle(t,790,.084,.177,.018)
          drop(t,random(220,415),.048)
          drop(t+.087,random(240,460),.039)
          break
        case 'measure':
          rustle(t,970,.159,.34,.044)
          for(let i=0;i<5;i++)drop(t+i*.051,208+64*i+random(-32,42),.061)
          break
        case 'uncork':
          rustle(t,1270,.06,.09)
          tone(t+.15,555,.14,.17,165,.002)
          rustle(t+.15,468,.18,.09,.002)
          rustle(t+.18,2860,.058,.55)
          break
        case 'clink':
          ring(t,934,.038,1.2,.18)
          ring(t+.072,1176,.045,1.4,-.14)
          break
        case 'pour':
        case 'brew':
          rustle(t, 780, 0.138, 1.24, 0.32)
          for (let i = 0; i < 8; i++) drop(t + i * 0.087, random(190, 500), 0.056)
          if (cue === 'brew') phrase([50, 57, 65, 69], 0.21)
          break
        case 'release': phrase([62, 69, 74, 77, 81], 0.115); break
        case 'advance':
          rustle(t, 510, 0.145, 2.2, 0.53)
          phrase([57, 64, 67, 74], 0.19)
          break
        case 'error':
          tone(t, 205, 0.135, 0.27, 128)
          tone(t + 0.115, 160, 0.12, 0.35, 104)
          break
      }
    },
  }
}
