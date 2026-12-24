// The Last Rack. The loads are the neighbours' property. One season of
// cool storage costs us space, never beer from a cask, release or dawn.
import {seasons,storage} from './sim.js'

const names = ['Mieke','Victor','Léa']
const count = n => Number.isSafeInteger(n) && n >= 0
const deck = []
// Of the 90 arrangements of the six cases, only eight require more than
// one handcart on a single rack. Exclude them even for an expanded room.
// rack-players.mjs independently solves the entire deck.
const unsolved = new Set(['112233','112323','112332','113223','113232','113322','131223','311223'])
function deal(order = '') {
  if (order.length === 6) {
    if (!unsolved.has(order)) deck.push(Array.from(order, n => Number(n)-1))
    return
  }
  for (const tag of '123') if (order.indexOf(tag) === order.lastIndexOf(tag)) deal(order + tag)
}
deal()

export function startShift(seed = 0) {
  if (!count(seed)) throw Error('Choose a round.')
  // Begin with 321 | 231. A stride coprime to 82 visits every wagon
  // exactly once, without long runs of the same guest arriving first.
  const queue = deck[(67 + (seed % deck.length)*71) % deck.length].slice()
  return {seed,queue,cart:null,stacks:[[],[],[],[]],history:[]}
}

// A repeat customer can shift a case to the back of the arriving wagon.
// The family forgoes that customer's bonus. No one changes pickup time.
export function canAsk(shift,regulars) {
  const first = shift.queue[0]
  return shift.favour == null && regulars?.[first] === true && shift.queue.some(n => n !== first)
}
export function move(shift, action, freeBays = 1, regulars = []) {
  if (!count(freeBays) || !freeBays || typeof action !== 'string') return shift
  const {seed,queue,cart,stacks,history} = shift
  if (action === 'undo') {
    if (!history.length) return shift
    return replay(seed,history.slice(0,-1),freeBays,regulars) || shift
  }
  if (action === 'favour') {
    if (!canAsk(shift,regulars)) return shift
    return {...shift,queue:[...queue.slice(1),queue[0]],favour:queue[0],history:[...history,action]}
  }
  if (action === 'park') {
    if (cart !== null || !queue.length) return shift
    return {...shift,cart:queue[0],queue:queue.slice(1),history:[...history,action]}
  }
  if (!/^(load|cart)[0-3]$/.test(action)) return shift
  const slot = Number(action[4])
  const fromCart = action.startsWith('cart')
  const item = fromCart ? cart : queue[0]
  if (slot >= freeBays*2 || stacks[slot].length >= 3 || item == null) return shift
  return {...shift,queue:fromCart ? queue : queue.slice(1),cart:fromCart ? null : cart,
    stacks:stacks.map((stack,i) => i === slot ? [...stack,item] : stack),history:[...history,action]}
}

function replay(seed,history,freeBays,regulars) {
  if (!count(seed) || !Array.isArray(history) || history.length > 13) return null
  let shift = startShift(seed)
  for (const action of history) {
    if (action === 'undo') return null
    const next = move(shift,action,freeBays,regulars)
    if (next === shift) return null
    shift = next
  }
  return shift
}

// Verify the exact manifest, including the cart, when resuming a draft.
export function readShift(value,freeBays = 1,regulars = []) {
  const shift = value && replay(value.seed,value.history,freeBays,regulars)
  if (!shift || shift.favour !== value.favour || shift.cart !== value.cart ||
      JSON.stringify(shift.queue) !== JSON.stringify(value.queue) ||
      JSON.stringify(shift.stacks) !== JSON.stringify(value.stacks)) return null
  return shift
}

// Bottom to top. Once a later pickup exposes an earlier case, the earlier
// wagon has gone. Put that case aside for the evening van, freeing the top.
// The forecast and the actual hands-on collection use this same rule.
export function nextPickup(stacks) {
  const tops = stacks.map(stack => stack.at(-1) ?? Infinity)
  const guest = Math.min(...tops.filter(Number.isInteger))
  if (!Number.isFinite(guest)) return null
  return {guest,slots:tops.flatMap((g,i) => g === guest ? [i] : [])}
}
export function give(stacks,slot) {
  const next = nextPickup(stacks)
  if (!next?.slots.includes(slot)) return stacks
  const stack = stacks[slot].slice(0,-1)
  while (stack.length && stack.at(-1) < next.guest) stack.pop()
  return stacks.map((other,i) => i === slot ? stack : other)
}
export function outcomes(stacks,regulars = [],favour) {
  const guests = names.map(() => ({onTime:0,pay:0,bonus:0}))
  for (let next; (next = nextPickup(stacks));) {
    guests[next.guest].onTime++
    stacks = give(stacks,next.slots[0])
  }
  let pay = 0, onTime = 0
  guests.forEach((g,i) => {
    g.bonus = i !== favour && regulars?.[i] === true && g.onTime === 2 ? 10 : 0
    g.pay = g.onTime*10 + g.bonus
    pay += g.pay
    onTime += g.onTime
  })
  return {guests,pay,onTime}
}

function note(s,message) {
  s.log?.unshift(seasons[s.turn%4]+' '+(1900 + Math.floor(s.turn/4))+' · '+message)
}
export function book(s,shift) {
  if (s.rackVisit) throw Error('The neighbours already have cases here.')
  const {free,lots} = storage(s)
  if (!free) throw Error('Free a rack or fit another one first.')
  const checked = readShift(shift,free,s.rackRegulars)
  if (!checked || checked.seed !== (s.rackRuns || 0)) throw Error('The wagon has changed. Check the cases again.')
  if (checked.cart !== null || checked.queue.length) throw Error('Put all six cases on the racks first.')

  // Keep physical positions fixed through changes to adjacent house lots.
  // Leave a whole unused rack available for the family's own beer.
  const start = checked.stacks[0].length || checked.stacks[1].length ? 0 : 1
  const end = checked.stacks[2].length || checked.stacks[3].length ? 2 : 1
  s.rackVisit = {start:lots.length+start,used:end-start,stacks:checked.stacks.slice(start*2,end*2),due:s.turn+1}
  if (checked.favour != null) s.rackVisit.favour = checked.favour
  note(s,'Made room for Mieke, Victor and Léa. Six cases until '+seasons[(s.turn+1)%4].toLowerCase()+'.')
  return s.rackVisit
}

export function collect(s) {
  const v = s.rackVisit
  if (!v || !count(v.due) || s.turn < v.due) throw Error('No wagon is due yet.')
  const {used,start,stacks} = v
  if (![1,2].includes(used) || !count(start) || start+used > storage(s).slots ||
      !Array.isArray(stacks) || stacks.length !== used*2 ||
      stacks.some(stack => !Array.isArray(stack) || stack.length > 3) ||
      stacks.flat().length !== 6 || names.some((_,i) => stacks.flat().filter(g => g === i).length !== 2))
    throw Error('Check the six cases before settling the bill.')
  const result = outcomes(stacks,s.rackRegulars,v.favour)
  s.cash += result.pay
  s.rackRegulars = result.guests.map(g => g.onTime === 2)
  s.rackRuns = (s.rackRuns || 0) + 1
  delete s.rackVisit
  const invited = names.filter((_,i) => s.rackRegulars[i]).join(', ')
  note(s,result.onTime+' of 6 cases on time. Earned Fr '+result.pay+'. Back next time · '+invited+'.')
  return result
}
