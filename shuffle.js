import {glass} from './glass.js'
import {icon} from './icons.js'
import './shuffle.css'

const places = ['left', 'middle', 'right']
const names = {2:'Stone Lane', 3:'Old Chapel', 5:'your new brew'}
const choose = list => list[Math.floor(Math.random()*list.length)]
const position = slot => slot === 1 ? 'in the middle' : 'on the '+places[slot]

// Adjacent passes and a sweep where the outside glass circles two others.
// Each permutation gives the next position of the left, middle and right glass.
const passes = [[1,0,2], [0,2,1], [2,0,1], [1,2,0]]
function plan(start, retry, moving) {
  const swaps = []
  let slot = start
  const count = moving ? retry ? 3 : 5 : retry ? 1 : 2
  for (let i = 0; i < count; i++) {
    let choices = moving && !retry && i > 0 ? passes : passes.slice(0,2)
    // Move Old Chapel on the first pass. Avoid immediately undoing a swap.
    if (!i) choices = choices.filter(p => p[slot] !== slot)
    const last = swaps.at(-1)
    if (last) choices = choices.filter(p => p[last[0]] !== 0 || p[last[1]] !== 1)
    const pass = choose(choices)
    swaps.push(pass)
    slot = pass[slot]
  }
  return swaps
}

export function shuffle(host, {moving, play, onPick, missed=false, onMiss}) {
  const animate = typeof moving === 'function' ? moving() : moving
  const game = document.createElement('div')
  game.className = animate ? 'clara clara-motion' : 'clara'
  game.innerHTML = `
    <div class="clara-board">
      <div class="clara-cups">${[2,3,5].map(id => `
        <button type="button" disabled data-shuffle="${id}">
          <canvas aria-hidden="true"></canvas><span aria-hidden="true"></span>
        </button>`).join('')}</div>
    </div>
    <div class="clara-controls">
      <div class="clara-note" role="status" aria-atomic="true"></div>
      <button type="button" data-shuffle="start" class="clara-go gold"></button>
    </div>`
  host.replaceChildren(game)
  const row = game.querySelector('.clara-cups')
  const cue = game.querySelector('.clara-note')
  const action = game.querySelector('.clara-go')
  const cups = [...row.children].map(node => {
    const sample = glass(node.querySelector('canvas'))
    sample.update({liters:90, fruit:45, oak:56, moving:false})
    sample.dispose()
    return {node, id:Number(node.dataset.shuffle), mark:node.querySelector('span')}
  })
  const chapel = cups[1]
  let phase, mistakes = Number(missed), frame, finish, keyboard
  function place(cup, slot, depth = 0) {
    cup.node.style.transform = `translate3d(${100*slot}%,${22*depth}%,0) scale(${1+.10*depth})`
    cup.node.style.zIndex = Math.round(10+depth*10)
  }
  function label() {
    for (const {node, id, slot, mark} of cups) {
      const reveal = phase === 'ready' || phase === 'hit' || phase === 'miss'
      node.disabled = phase !== 'pick'
      node.classList.toggle('clara-target', reveal && id === 3)
      mark.textContent = reveal ? '0'+id : '?'
      node.setAttribute('aria-label', places[slot]+' glass'+(reveal?', '+names[id]:''))
    }
  }
  function ready() {
    phase = game.dataset.phase = 'ready'
    const slots = [0,1,2]
    for (const cup of cups) {
      cup.slot = slots.splice(Math.floor(Math.random()*slots.length),1)[0]
      place(cup, cup.slot)
    }
    label()
    cue.textContent = 'Old Chapel is '+position(chapel.slot)+'.'
    action.dataset.shuffle = 'start'
    action.textContent = animate ? (mistakes ? 'Shuffle slowly' : 'Let Clara shuffle') : 'I remember'
    action.hidden = false
  }
  function start() {
    phase = game.dataset.phase = 'watch'
    action.hidden = true
    const moves = plan(chapel.slot, mistakes > 0, animate)
    label()
    play('open')
    function ask(){
      phase = game.dataset.phase = 'pick'
      if (mistakes >= 2) {
        cue.textContent = 'Clara winks at the glass '+position(chapel.slot)+'.'
      } else if (animate) {
        cue.textContent = 'Tap Old Chapel.'
        const memory = document.createElement('span')
        memory.className = 'clara-memory'
        memory.textContent = ' Follow the glass. ' + moves.map(p =>
          p[0] === 2 ? 'Move left glass to far right.' : p[2] === 0 ? 'Move right glass to far left.' :
            p[0] ? 'Swap left and middle.' : 'Swap middle and right.').join(' ')
        cue.append(memory)
      } else {
        const directions = moves.map(p => p[0] ? 'left and middle' : 'middle and right')
        cue.textContent = 'Clara swaps '+directions.join(', then ')+'. Tap Old Chapel.'
      }
      // Tab order follows the actual glasses, even after they trade places.
      const order = [...cups].sort((a,b) => a.slot-b.slot)
      row.replaceChildren(...order.map(cup => cup.node))
      label()
      if (keyboard) order[0].node.focus({preventScroll:true})
    }
    function settle(pass) {
      for (const cup of cups) {
        cup.slot = pass[cup.slot]
        place(cup, cup.slot)
      }
    }
    if (!animate) {
      moves.forEach(settle)
      ask()
      return
    }
    cue.textContent = 'Follow Old Chapel…'
    let index = 0, elapsed = -375, last = performance.now()
    const front = moves.map(() => Math.random()<.5 ? 1 : -1)
    function tick(now) {
      // A background tab or a slow frame must never skip an entire pass.
      elapsed += Math.min(55,now-last)
      last = now
      const pass = moves[index]
      const duration = mistakes ? 775 : 595-60*index
      const t = Math.min(1, Math.max(0,elapsed/duration))
      const arc = Math.sin(Math.PI*t), along = .5-.5*Math.cos(Math.PI*t)
      for (const cup of cups) {
        const shift = pass[cup.slot]-cup.slot
        place(cup, cup.slot+shift*along, front[index]*Math.sign(shift)*arc)
      }
      if (t === 1) {
        settle(pass)
        play(index === moves.length-1 ? 'clink' : 'tap')
        if (++index === moves.length) return ask()
        elapsed = -70
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  function pick(cup) {
    const won = cup === chapel
    phase = game.dataset.phase = won ? 'hit' : 'miss'
    label()
    if (won) {
      cue.innerHTML = icon('star')+' You found Old Chapel!'
      play('discovery')
      finish = setTimeout(() => onPick({firstTry:mistakes === 0}), 960)
    } else {
      play('error')
      mistakes++
      cue.textContent = `You picked ${names[cup.id]}. Old Chapel was ${position(chapel.slot)}.`
      action.dataset.shuffle = 'retry'
      action.textContent = 'One more round'
      action.hidden = false
      if (keyboard) action.focus({preventScroll:true})
      onMiss?.()
    }
  }
  function click(e) {
    const button = e.target.closest('button[data-shuffle]')
    if (!button || button.disabled) return
    keyboard = e.detail === 0
    if (button === action) {
      if (phase === 'ready') start()
      else if (phase === 'miss') ready()
    } else if (phase === 'pick') pick(cups.find(c => c.node === button))
  }
  game.addEventListener('click', click)
  ready()
  return () => {
    clearTimeout(finish)
    cancelAnimationFrame(frame)
    game.removeEventListener('click', click)
    game.remove()
  }
}
