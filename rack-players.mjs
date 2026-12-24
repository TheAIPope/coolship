// node rack-players.mjs
// Scripted decisions over every wagon at the door. None reads browser saves.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {startShift,move,readShift,nextPickup,give,outcomes,book,collect} from './rack-shift.js'
import {newGame,advance,extend,restore,storage} from './sim.js'

export const styles = ['Left first','Match the top','Plan with cart','Family stacks']

// Independent solver over the raw delivery sequence. A stack cannot grow
// again above a case with an earlier pickup if all six must leave on time.
export function plan(queue,allowCart = true) {
  function search(remaining,stacks,cart,actions) {
    if (!remaining.length && cart === null) return actions
    for (const useCart of [false,true]) {
      const item = useCart ? cart : remaining[0]
      if (item == null) continue
      for (let i = 0; i < 2; i++) {
        const stack = stacks[i]
        if (stack.length === 3 || stack.at(-1) < item) continue
        const result = search(useCart ? remaining : remaining.slice(1),
          stacks.map((s,j) => i === j ? [...s,item] : s),useCart ? null : cart,
          [...actions,(useCart ? 'cart' : 'load')+i])
        if (result) return result
      }
    }
    if (allowCart && cart === null && remaining.length > 1)
      return search(remaining.slice(1),stacks,remaining[0],[...actions,'park'])
    return null
  }
  return search(queue,[[],[]],null,[])
}

function choose(style,q) {
  if (style === 'Family stacks') return 'load'+q.queue[0]
  const candidates = [0,1].filter(i => q.stacks[i].length < 3)
  if (style === 'Match the top') {
    const top = i => q.stacks[i].at(-1) ?? 3
    const safe = candidates.filter(i => top(i) >= q.queue[0]).sort((a,b) => top(a)-top(b))
    if (safe.length) return 'load'+safe[0]
  }
  return 'load'+candidates[0]
}

function deliveries(stacks,last) {
  const log = []
  for (let next; (next = nextPickup(stacks));) {
    log.push(next.guest)
    stacks = give(stacks,last ? next.slots.at(-1) : next.slots[0])
  }
  assert.equal(stacks.flat().length,0)
  return log
}
export function play(seed,style) {
  let q = startShift(seed)
  const solution = style === 'Plan with cart' ? plan(q.queue) : null
  const bays = style === 'Family stacks' ? 2 : 1
  assert(styles.includes(style))
  if (style === 'Plan with cart') assert(solution)
  while (q.queue.length || q.cart !== null) {
    const action = solution ? solution[q.history.length] : choose(style,q)
    const next = move(q,action,bays)
    assert.notEqual(next,q)
    assert.deepEqual(readShift(JSON.parse(JSON.stringify(next)),bays),next)
    q = next
  }
  const sent = q.stacks.flatMap(stack =>
    stack.filter((tag,i) => stack.slice(i+1).every(other => other <= tag))).sort()
  assert.deepEqual(deliveries(q.stacks,true),sent)
  assert.deepEqual(deliveries(q.stacks,false),sent)
  return q
}

function arrangements(queue = []) {
  return queue.length === 6 ? [queue] :
    [0,1,2].filter(i => queue.filter(x => x === i).length < 2).flatMap(i => arrangements([...queue,i]))
}
export function verifyDeck() {
  const all = arrangements()
  const one = all.filter(q => plan(q))
  const deck = one.map((_,i) => startShift(i).queue)
  const key = seq => seq.join('')
  assert.deepEqual(one.map(key).sort(),deck.map(key).sort())
  assert.deepEqual(startShift(deck.length).queue,deck[0])
  const simple = one.filter(q => plan(q,false)).length
  const twice = one.filter(q => plan(q).filter(a => a === 'park').length > 1)
  return {possible:all.length,deal:deck.length,noCart:simple,needCart:deck.length-simple,
    needRepeatedCart:twice.filter(q => !onePark(q)).length}
}
// Check all single removals of a case and insertions later in that queue.
function onePark(queue) {
  for (let i=0;i<queue.length-1;i++) for (let j=i+1;j<queue.length;j++) {
    const q = queue.slice()
    q.splice(j,0,q.splice(i,1)[0])
    if (plan(q,false)) return true
  }
  return false
}
function seasons(style,count) {
  let s = newGame(77)
  if (style === 'Family stacks') extend(s)
  let perfect = 0, onTime = 0, income = 0, repeated = 0, cart = 0
  for (let seed = 0; seed < count; seed++) {
    const q = play(seed,style)
    cart += Number(q.history.includes('park'))
    const expected = outcomes(q.stacks,s.rackRegulars)
    book(s,q)
    advance(s)
    s = restore(JSON.parse(JSON.stringify(s)))
    const before = s.cash
    const receipt = collect(s)
    assert.deepEqual(receipt,expected)
    assert.equal(s.cash,before+expected.pay)
    assert.equal(storage(s).used,0)
    assert.equal(s.rackRuns,seed+1)
    perfect += Number(receipt.onTime === 6)
    repeated += receipt.guests.filter(g => g.bonus).length
    onTime += receipt.onTime
    income += receipt.pay
  }
  return {style,perfect,onTime,cart,repeated,income}
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const deck = verifyDeck()
  console.log('Scripted runs. Unique stowage orders',deck)
  console.table(styles.map(style => seasons(style,deck.deal)))
}
