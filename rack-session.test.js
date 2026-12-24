import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,advance,extend,restore,storage} from './sim.js'
import {rackSession} from './rack-session.js'
import {rackContents} from './bond.js'
import {nextPickup} from './rack-shift.js'

const copy=s=>JSON.parse(JSON.stringify(s))
const reload=r=>rackSession(r.practice?null:restore(copy(r.s)),copy(r.save()))
function load(r,...steps){
  for(const step of steps)assert.ok(r.move(step),step)
}
function first(r){
  assert.equal(r.move('favour'),false)
  load(r,'load0','load0','load0','park','load1','cart1','load1')
  r.book()
  if(!r.practice)advance(r.s)
  return settle(r)
}
function settle(r){
  assert.ok(r.pickup())
  for(let p;(p=nextPickup(r.stacks));)assert.ok(r.deliver(p.slots[0]))
  assert.ok(r.settle())
  assert.equal(r.settle(),false)
  return r.result.pay
}
for(const practice of [true,false])test('A returning regular lends a hand, or pays the bonus • '+(practice?'rehearsal':'farm'),()=>{
  let r=rackSession(practice?null:newGame(171))
  assert.equal(first(r),60)
  r=r.again(false)
  load(r,'load0','favour')
  assert.equal(r.favour,0)
  r=reload(r)
  assert.equal(r.move('favour'),false)
  load(r,'undo')
  assert.equal(r.favour,undefined)
  assert.deepEqual(r.shift.queue,[0,1,0,2,1])
  load(r,'favour','load0','load0','load1','load1','load1')
  assert.equal(r.prediction.pay,80)
  r.book()
  if(!practice)advance(r.s)
  r=reload(r)
  assert.equal(r.favour,0)
  assert.equal(settle(r),80)
  if(!practice)return
  r=reload(r).again(true)
  load(r,'load0','load0','park','load0','load1','load1','cart1')
  r.book()
  assert.equal(settle(r),90)
})
test('The house lot, guest and carpenter each occupy their own physical bay',()=>{
  const farm=newGame(174)
  const all=()=>[0,1,2].map(i=>rackContents(farm,i))
  assert.deepEqual(all(),['empty','build','build'])
  extend(farm)
  const q=rackSession(farm)
  load(q,'load0','load0','load0','park','load1','cart1','load1')
  q.book()
  farm.lots=[{name:'Snow',due:4}]
  assert.deepEqual(all(),['guests',0,'build'])
  assert.equal(storage(farm).free,0)
  advance(farm)
  settle(q)
  assert.deepEqual(all(),[0,'empty','build'])
})
test('A farm’s new draft rejects a prior brewery, a forged favour and a stale round',()=>{
  const s=newGame(3),q=rackSession(s)
  load(q,'load0')
  const saved=copy(q.save())
  assert.equal(rackSession(newGame(4),saved).shift.history.length,0)
  const f=copy(saved)
  f.shift.favour=0
  assert.equal(rackSession(s,f).shift.history.length,0)
  s.rackRuns=1
  assert.equal(rackSession(s,saved).shift.history.length,0)
})
