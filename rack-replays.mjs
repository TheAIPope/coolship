import {rackSession} from './rack-session.js'
import {play,styles} from './rack-players.mjs'
import {nextPickup,outcomes} from './rack-shift.js'
import * as sim from './sim.js'
import assert from 'node:assert/strict'
const clone = x=> JSON.parse(JSON.stringify(x))
let reloads=0
for(const practice of [true,false]) for (const style of styles){
 const farm=practice?null:sim.newGame(53)
 let q=rackSession(farm)
 function reload() {
   const s=practice?null:sim.restore(clone(q.s))
   const prev=q
   q=rackSession(s,clone(q.save()))
   assert.equal(prev.phase,q.phase)
   assert.deepEqual(prev.stacks,q.stacks)
   assert.deepEqual(prev.result,q.result)
   assert.deepEqual(prev.prediction,q.prediction)
   assert.deepEqual(prev.shift,q.shift)
   reloads++
 }
 if(style==='Family stacks')q.expand()
 for(let i=0;i<82;i++){
  assert.equal(q.phase,'load')
  const solution=play(i,style)
  for(const action of solution.history) {
    assert(q.move(action))
    reload()
  }
  const quote=q.prediction
  q.book()
  reload()
  if(!practice)sim.advance(q.s)
  assert(q.pickup())
  reload()
  for(let next; next=nextPickup(q.stacks);){
    assert(q.deliver(next.slots[0]))
    reload()
  }
  assert(q.settle())
  if(practice)reload()
  assert.deepEqual(q.result,quote)
  q=q.again(false)
  reload()
 }
}
console.log('656 sessions with',reloads,'replays across 4 player styles, rehearsal and actual main game')
