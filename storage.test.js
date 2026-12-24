import test from 'node:test'
import assert from 'node:assert/strict'
import * as sim from './sim.js'
import {current, match, fulfill} from './letters.js'

const wait = (s, n) => {for(let i=0;i<n;i++)sim.advance(s)}
const clone = s => sim.restore(JSON.parse(JSON.stringify(s)))
const refuses = (s, f) => {
  const initial=structuredClone(s)
  assert.throws(f)
  assert.deepEqual(s,initial)
}
const mix={1:40,2:90,3:110}

test('A private release uses stock immediately but pays once after a full year, even across saves',()=>{
  const s=sim.newGame(43)
  const preview=sim.preview(s,mix)
  const start=s.cash
  const quote=sim.offerToKeep(s,preview)
  assert.equal(quote.reason,'')
  assert.equal(sim.storage(s).slots,1)
  sim.layDown(s,mix,'Under the stairs')
  assert.equal(s.cash,start-quote.cost)
  assert.equal(s.releases.length,0)
  assert.equal(s.rep,0)
  assert.equal(s.barrels[0].liters,200)
  assert.equal(sim.storage(s).full,true)
  refuses(s,()=>sim.layDown(s,mix,'No room'))
  wait(s,3)
  refuses(s,()=>sim.openHouse(s,0))
  sim.advance(s)
  const saved=clone(s)
  const bottle=sim.uncork(s,0)
  assert.deepEqual(bottle,sim.uncork(saved,0))
  assert.deepEqual(s,saved)
  assert.equal(sim.storage(saved).ready,1)
  wait(saved,4)
  assert.deepEqual(bottle,sim.uncork(saved,0))
  const cash=saved.cash
  sim.openHouse(saved,0)
  assert.equal(saved.cash,cash+bottle.price)
  assert.equal(saved.releases[0].name,'Under the stairs')
  assert.equal(saved.releases[0].turn,8)
  assert.equal(saved.releases[0].bottled,0)
  assert.equal(saved.barrels[0].liters,200)
  refuses(saved,()=>sim.openHouse(saved,0))
})
test('Insufficient cash, stock, quality and minimum quantity prevent a private release atomically',()=>{
  const s=sim.newGame(6)
  for(const amounts of [{},{1:250},{4:240},{3:10}])refuses(s,()=>sim.layDown(s,amounts,'No'))
  s.cash=0
  refuses(s,()=>sim.layDown(s,mix,'No'))
  refuses(s,()=>sim.extend(s))
})
test('Two expansions add real capacity and persist across saves',()=>{
  const s=sim.newGame(7)
  s.cash=5000
  sim.extend(s)
  sim.extend(s)
  assert.equal(s.cash,800)
  refuses(s,()=>sim.extend(s))
  for(let i=0;i<3;i++)sim.layDown(s,{1:20,2:20,3:20},'Batch '+i)
  assert.equal(sim.storage(clone(s)).lots.length,3)
  refuses(s,()=>sim.layDown(s,{1:20,2:20,3:20},'Extra'))
  wait(s,4)
  sim.openHouse(s,1)
  assert.deepEqual(s.lots.map(l=>l.name),['Batch 0','Batch 2'])
  assert.equal(sim.storage(s).ready,2)
})
test('A ready batch can satisfy a patron even if the original barrel is now empty',()=>{
  const s=sim.newGame(5)
  sim.layDown(s,{2:240},'Beersel')
  wait(s,4)
  const o=current(s), lot=sim.uncork(s,0)
  assert.ok(match(s,lot.amounts,lot).ok)
  sim.openHouse(s,0)
  fulfill(s,o)
  assert.equal(s.releases[0].commission.person,o.person)
  assert.equal(current(s).done,true)
})
test('The chalk reminder survives an early taste and reload, and clears on tasting or emptying',()=>{
  const s=sim.newGame(555)
  const b=s.barrels[3]
  sim.sample(s,4)
  sim.revisit(s,4,8)
  wait(s,1)
  sim.sample(s,4)
  assert.equal(b.remind,8)
  wait(s,7)
  assert.equal(clone(s).barrels[3].remind,8)
  sim.sample(s,4)
  assert.equal(b.remind,undefined)
  assert.ok(b.tastings[1].profile[6]>b.tastings[0].profile[6]+35)
  sim.revisit(s,4,1)
  sim.drain(s,4)
  assert.equal(b.remind,undefined)
  assert.equal(b.tastings,undefined)
  refuses(s,()=>sim.revisit(s,4,1))
})
