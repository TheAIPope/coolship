import './breeze.css'

// Brass dial. The fan and the playable sector share the same centre and scale.
const degrees = 18
const point = (angle, radius) => {
  const rad = angle*Math.PI/180
  return [180+radius*Math.sin(rad), 146-radius*Math.cos(rad)]
}
const arc = (width, radius) => `M${point(-width,radius)} A${radius} ${radius} 0 0 1 ${point(width,radius)}`

function dial(){
  const ticks = Array.from({length:35}, (_,i) => {
    const a = (i-17)*4
    return `<path d="M${point(a,126)} L${point(a,a%12?119:112)}" stroke-width="${a%12?1.1:2}"/>`
  }).join('')
  return `<svg class="breeze-gauge" viewBox="0 0 360 166" aria-hidden="true">
    <defs>
      <linearGradient id="vane-rim" x2=".93" y2=".37">
        <stop stop-color="#875222"/><stop offset=".17" stop-color="#f8d99c"/>
        <stop offset=".38" stop-color="#ad7435"/><stop offset=".62" stop-color="#784421"/>
        <stop offset=".85" stop-color="#f6ce83"/><stop offset="1" stop-color="#99602a"/>
      </linearGradient>
      <linearGradient id="vane-gold" x2="0" y2="1">
        <stop stop-color="#fff6b6"/><stop offset=".2" stop-color="#ffc956"/>
        <stop offset="1" stop-color="#c27b1b"/>
      </linearGradient>
      <radialGradient id="vane-face" cx=".49" cy="1" r=".74">
        <stop stop-color="#4a3523"/><stop offset=".5" stop-color="#252423"/>
        <stop offset="1" stop-color="#181210"/>
      </radialGradient>
      <radialGradient id="vane-pin" cx=".3" cy=".24" r=".75">
        <stop stop-color="#fff6c2"/><stop offset=".34" stop-color="#dfb569"/>
        <stop offset=".9" stop-color="#815027"/><stop offset="1" stop-color="#56301b"/>
      </radialGradient>
    </defs>
    <path d="${arc(68,141)} L348 123 Q353 126 353 132 V152 Q353 159 346 159
             H14 Q7 159 7 152 V132 Q7 126 12 123 Z" fill="url(#vane-face)" stroke="#221406" stroke-width="10"/>
    <path d="${arc(68,141)} L348 123 Q353 126 353 132 V152 Q353 159 346 159
             H14 Q7 159 7 152 V132 Q7 126 12 123 Z" stroke="url(#vane-rim)" stroke-width="7"/>
    <path d="${arc(68,135)} L346 129 V152 H14 V129 Z" stroke="#936b3f" stroke-width="1.2"/>
    <path d="${arc(68,129)} M52 111 H307" stroke="#e0bb7f" stroke-opacity=".6"/>
    <path d="${arc(degrees,130)} L${point(degrees,65)} Q180 76 ${point(-degrees,65)} Z" fill="#397351" stroke="#ffd883"/>
    <path class="breeze-sector" d="${arc(degrees,130)} L${point(degrees,99)} Q180 42 ${point(-degrees,99)} Z" fill="url(#vane-gold)"/>
    <g stroke="#e7c38b">${ticks}</g>
    <path d="M115 128H67l-7-4-7 4 7 4 7-4 M245 128h48l7-4 7 4-7 4-7-4" stroke="#99703f"/>
    <g fill="#edcc94" font-family="var(--display)" font-size="20" text-anchor="middle">
      <text x="89" y="99">W</text><text x="180" y="71" fill="#fffbd9">N</text><text x="271" y="99">E</text>
    </g>
    <g fill="url(#vane-pin)" stroke="#5e341a">
      <circle cx="28" cy="139" r="6"/><circle cx="332" cy="139" r="6"/>
    </g>
    <path d="M24 142l8-6m296 0 8 6" stroke="#4b270c" stroke-width="1.3"/>
    <g class="breeze-needle">
      <path d="M180 23 191 63 184 58 186 145H174L176 58 169 63 Z" fill="#391c0b" stroke="#1f1008" stroke-width="3"/>
      <path d="M180 23 191 63 184 58 186 145H174L176 58 169 63 Z" fill="#fff2ca" stroke="#f5cf86"/>
      <path d="M180 23 191 63 184 58 186 145H180Z" fill="#bc7744"/>
      <path d="M180 27 188 58 180 54 172 58Z" fill="#992d15"/>
    </g>
    <circle cx="180" cy="146" r="17" fill="#241207" stroke="url(#vane-rim)" stroke-width="3"/>
    <circle cx="180" cy="146" r="12" fill="url(#vane-pin)"/>
  </svg>`
}

export function breeze(host,{moving, play, onCatch, prize='Win an extra taste at the fair', reward='Good wind! +1 taste at the fair'}){
  const game = document.createElement('div')
  game.className = 'breeze'
  game.innerHTML = `${dial()}
    <div class="breeze-message" role="status"></div>
    <div class="breeze-controls">
      <button type="button" data-wind="step"></button>
      <button type="button" class="gold" data-wind="open">Open shutters</button>
      <button type="button" data-wind="continue">Skip</button>
    </div>`
  host.replaceChildren(game)
  const needle = game.querySelector('.breeze-needle')
  const message = game.querySelector('.breeze-message')
  const [step,open,skip] = game.querySelectorAll('button')
  let swing = typeof moving === 'function' ? moving() : moving
  let frame, timer, phase, hit, angle, pressed, retry = false
  const gusts = [-56,-30,6,29,54,24,-8,-35]
  let gust
  function setAngle(a) {
    angle = a
    hit = Math.abs(a)<=degrees
    needle.setAttribute('transform',`rotate(${a} 180 146)`)
    if (game.dataset.gold !== String(hit)) game.dataset.gold = hit
    if (!swing) message.textContent = hit ? 'In the gold!' : a<0 ? 'Left of the gold' : 'Right of the gold'
  }
  function start() {
    phase = 'ready'
    step.textContent = swing ? 'Step mode' : 'Next gust'
    step.disabled = false
    skip.textContent = 'Skip'
    open.dataset.wind = 'open'
    open.textContent = 'Open shutters'
    gust = 0
    setAngle(gusts[gust])
    if (!swing) return
    message.textContent = retry ? 'A slower breeze…' : prize
    let last = performance.now(), elapsed = 0
    function tick(now) {
      elapsed += Math.min(64,now-last)
      last = now
      setAngle(-56*Math.cos(Math.PI*elapsed/(retry?3160:2230)))
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  function finish(won) {
    phase = 'done'
    cancelAnimationFrame(frame)
    step.disabled = open.disabled = skip.disabled = true
    play(won ? 'discovery' : 'door')
    message.textContent = won ? reward : 'The shutters are open.'
    timer = setTimeout(()=>onCatch(won), won?1080:700)
  }
  function press(e) {
    if (e.type==='keydown' && (e.repeat || !['Enter',' '].includes(e.key))) return
    pressed = e.target === open && phase === 'ready' && hit ? angle : null
  }
  function click(e){
    const button = e.target.closest('button')
    if (!button || button.disabled || phase==='done') return
    if (button===skip) return finish(false)
    if (button===step) {
      cancelAnimationFrame(frame)
      swing = false
      step.textContent = 'Next gust'
      gust = (gust+1)%gusts.length
      setAngle(gusts[gust])
      play('tap')
      return
    }
    if (phase==='miss') return start()
    // A touch can start in the gold and end after the needle has moved on.
    if (pressed != null) setAngle(pressed)
    if (hit || retry) return finish(hit)
    cancelAnimationFrame(frame)
    phase = 'miss'
    retry = true
    play('tap')
    message.textContent = 'Just missed. One more gust?'
    step.disabled = true
    open.textContent = 'Try again'
    open.dataset.wind = 'retry'
    skip.textContent = 'Continue'
  }
  game.addEventListener('pointerdown',press)
  game.addEventListener('keydown',press)
  game.addEventListener('click',click)
  start()
  return () => {
    clearTimeout(timer)
    cancelAnimationFrame(frame)
    game.removeEventListener('pointerdown',press)
    game.removeEventListener('keydown',press)
    game.removeEventListener('click',click)
    game.remove()
  }
}
