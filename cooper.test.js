import test from 'node:test'
import assert from 'node:assert/strict'
import * as sim from './sim.js'
import { current, fulfill } from './letters.js'
import { offer, stores, identity, effect, purchase, swap } from './cooper.js'

const reload = s => sim.restore(JSON.parse(JSON.stringify(s)))
function reject(s, fn) {
  const before = structuredClone(s)
  assert.throws(fn)
  assert.deepEqual(s, before)
}

test('Jules visits eight suppliers on a route that survives saves', () => {
  const s = sim.newGame(1234567)
  const names = new Set()
  for (let i=0; i<8; i++) {
    const before = structuredClone(s)
    const item = offer(s)
    names.add(item.name)
    assert.equal(item.oakId, 7)
    assert.equal(item.oakEffect.length, sim.traits.length)
    assert.ok(item.oakEffect.some(v => v > 0) && item.oakEffect.some(v => v < 0))
    assert.deepEqual(offer(reload(s)), item)
    assert.deepEqual(s, before)
    sim.advance(s)
  }
  assert.equal(names.size, 8)
})

test('Invalid purchases and swaps preserve the entire cellar', () => {
  const s = sim.newGame(44)
  for (const id of [0,1,2,3,4,5.5,7]) reject(s, () => purchase(s,id))
  reject(s, () => swap(s,5,0))
  s.cash = offer(s).cost - 1
  reject(s, () => purchase(s,5))
  s.cash++
  purchase(s,5)
  assert.equal(s.cash,0)
  assert.equal(offer(s),null)
  reject(s, () => swap(s,2,0))
  for (const i of [-1,0.5,1]) reject(s, () => swap(s,6,i))
  s.cash = 10000
  reject(s, () => purchase(s,6))
  sim.advance(s)
  assert.equal(offer(s).oakId,8)
})

test('The oak and its memories travel together between empty slots', () => {
  let s = sim.newGame(0)
  const item = offer(s)
  const original = s.barrels[4]
  original.name = 'Wren'
  original.memo = 'For a December release'
  const money = s.cash - item.cost
  purchase(s,5)
  assert.equal(stores(s)[0],original)
  assert.equal(s.cash,money)
  const oak = s.barrels[4]
  assert.equal(identity(oak),7)
  assert.equal(oak.name,item.name)
  assert.deepEqual(effect(oak),item.oakEffect)
  assert.ok(oak.history.some(line => line.includes(item.story)))
  sim.brew(s,[5],0)
  reject(s, () => swap(s,5,0))
  sim.drain(s,5)
  swap(s,5,0)
  assert.equal(effect(s.barrels[4]),null)
  assert.equal(s.barrels[4].name,'Wren')
  assert.equal(s.barrels[4].memo,original.memo)
  s = reload(s)
  const cash = s.cash
  swap(s,6,0)
  assert.equal(s.cash,cash)
  assert.equal(identity(stores(s)[0]),6)
  assert.equal(identity(s.barrels[5]),7)
  assert.equal(s.barrels[5].fills,1)
  assert.deepEqual(effect(s.barrels[5]),item.oakEffect)
  assert.ok(s.barrels[5].history.some(line => line.includes('Meadow Gold')))
  swap(s,5,0)
  assert.equal(identity(s.barrels[4]),6)
  assert.equal(identity(stores(s)[0]),5)
  assert.deepEqual(s.barrels.map(b=>b.id),[1,2,3,4,5,6])
})

test('Returning customers keep their discount on the same seasonal cask', () => {
  const s = sim.newGame(41)
  for (let i=0;i<4;i++) sim.advance(s)
  const before = offer(s)
  const letter = current(s)
  sim.release(s,{2:60},'For Jules')
  fulfill(s,letter)
  const item = offer(reload(s))
  assert.equal(item.name,before.name)
  assert.equal(item.discount,30)
  assert.equal(item.cost,before.cost-30)
  const cash = s.cash
  purchase(s,5)
  assert.equal(s.cash,cash-item.cost)
})

test('A replacement with the same fill count cannot finish an old apprentice lesson', () => {
  const s = sim.newGame(3)
  sim.apprentice(s,'Clara')
  sim.brew(s,[5],0)
  sim.sample(s,5)
  sim.drain(s,5)
  purchase(s,5)
  sim.brew(s,[5],1)
  for (let i=0; i<8; i++) sim.advance(s)
  sim.sample(s,5)
  assert.equal(sim.legacy(s).earned[1],false)
  for (let i=0; i<8; i++) sim.advance(s)
  sim.sample(s,5)
  assert.equal(sim.legacy(s).earned[1],true)
})

test('Forty-one seasonal purchases can build a collection including No. 47', () => {
  let s = sim.newGame(47)
  s.cash = 100000
  for (let i=0; i<41; i++) {
    purchase(s,5)
    s = reload(s)
    assert.equal(offer(s),null)
    swap(s,6,i)
    sim.advance(s)
  }
  assert.equal(identity(s.barrels[4]),47)
  const numbers = [...s.barrels,...stores(s)].map(identity).sort((a,b)=>a-b)
  assert.deepEqual(numbers,Array.from({length:47},(_,i)=>i+1))
})
