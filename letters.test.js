import test from 'node:test'
import assert from 'node:assert/strict'
import * as sim from './sim.js'
import { current, fulfill, match, standings } from './letters.js'

const trial = (s, amounts) => match(s, amounts, sim.preview(s, amounts))
function until(s, turn) {
  while (s.turn < turn) sim.advance(s)
}
function reject(s, offer) {
  const before = structuredClone(s)
  assert.throws(() => fulfill(s, offer))
  assert.deepEqual(s, before)
}

test('the first request is a small puzzle all year, including on old saves', () => {
  const s = sim.newGame(3)
  const first = current(s)
  assert.equal(first.due, 3)
  assert.equal(first.done, false)
  assert.equal(first.chapter, 1)
  for (let turn = 0; turn <= first.due; turn++) {
    until(s, turn)
    const before = structuredClone(s)
    assert.deepEqual(current(s), first)
    assert.ok(match(s, {}, null).goals.every(g => !g.met && g.detail === '—'))
    assert.equal(trial(s, {1:60}).ok, false)
    assert.equal(trial(s, {1:20,2:30}).ok, false)
    assert.equal(trial(s, {1:10,3:50}).ok, false)
    assert.equal(trial(s, {1:30,2:30}).ok, true)
    assert.deepEqual(s, before)
  }
  until(s, 4)
  assert.notEqual(current(s).person, first.person)
  assert.ok(trial(s, {2:60}).ok)
  until(s, 8)
  assert.equal(current(s).patron, 2)
  assert.equal(trial(s, {4:60}).ok, false)
  until(s, 10)
  sim.harvest(s, 4)
  assert.ok(trial(s, {4:60}).ok)
  until(s, 12)
  assert.equal(current(s).title, first.title)
  assert.notEqual(current(s).id, first.id)
  assert.ok(standings(s).every(p => p.count === 0))
})

test('the premium uses original cask data and cannot be claimed twice', () => {
  const s = sim.newGame(4)
  const offer = current(s)
  reject(s, offer)
  const order = {1:240, 2:240}
  assert.ok(trial(s, order).ok)
  sim.release(s, order, 'For the inn')
  const { cash, rep } = s
  assert.equal(s.barrels[0].age, 0)
  const commission = fulfill(s, { ...offer, bonus: 100000, rep: 70 })
  assert.equal(s.cash, cash + offer.bonus)
  assert.equal(s.rep, rep + offer.rep)
  assert.equal(commission, s.releases[0].commission)
  assert.equal(commission.title, offer.title)
  assert.match(s.log[0], /For the inn/)
  reject(s, offer)
  sim.release(s, {3:10}, 'One more')
  reject(s, offer)
  const restored = sim.restore(JSON.parse(JSON.stringify(s)))
  assert.deepEqual(current(restored), { ...offer, done:true })
  const result = match(restored, {}, null)
  assert.ok(result.goals.every(g => g.met))
  assert.equal(result.ok, false)
  assert.equal(standings(restored)[0].count, 1)
  until(restored, 12)
  assert.equal(current(restored).chapter, 2)
  assert.equal(current(restored).done, false)
})

test('nonmatching sales, last season’s sales, stale letters and poor beer earn no premium', () => {
  const s = sim.newGame(5)
  const oldOffer = current(s)
  sim.release(s, {1:60}, 'Just one')
  reject(s, oldOffer)
  sim.release(s, {1:30,2:30}, 'Too late')
  sim.advance(s)
  reject(s, oldOffer)
  until(s, 4)
  sim.release(s, {2:80}, 'Dry')
  reject(s, oldOffer)
  assert.equal(s.releases[0].commission, undefined)
  until(s, 8)
  sim.brew(s, [5], 0)
  until(s, 10)
  sim.harvest(s, 5)
  const poor = trial(s, {5:100})
  assert.equal(poor.ok, false)
  assert.equal(poor.goals.at(-1).label, '40+ points')
  sim.release(s, {5:100}, 'Too young')
  reject(s, current(s))
})

test('a house batch is judged on its bottled sources and reputation caps at 100', () => {
  const s = sim.newGame(5)
  sim.layDown(s, {2:240}, 'For Jules')
  until(s, 4)
  const offer = current(s)
  const ready = sim.uncork(s, 0)
  assert.ok(match(s, ready.amounts, ready).ok)
  sim.openHouse(s, 0)
  s.rep = 99
  const commission = fulfill(s, offer)
  assert.equal(commission.rep, 1)
  assert.equal(s.rep, 100)
})

test('a complete 15-year game can earn every reply and three standing orders', () => {
  let s = sim.newGame(1)
  const plans = [
    {1:30,2:30}, {2:60}, {5:60}, {5:80}, {1:40,2:40},
    {2:60,5:40}, {3:40,4:40,5:40}, {2:50,4:50}, {5:90}, {1:40,3:40,6:40},
    {2:90}, {5:60,6:60}, {4:50,6:50}, {2:80}, {5:100},
  ]
  const replies = new Set()
  for (const [year, amounts] of plans.entries()) {
    until(s, year * 4)
    const offer = current(s)
    assert.equal(offer.standing, year >= 12)
    assert.equal(offer.chapter, Math.min(4, Math.floor(year / 3) + 1))
    // Turn over two casks every winter to maintain three vintages.
    const renew = () => {
      const ids = [[5,6],[2,3],[1,4]][year % 3]
      for (const id of ids) {
        const liters = s.barrels[id - 1].liters
        if (liters) sim.release(s, { [id]: liters }, 'The village table')
      }
      sim.brew(s, ids, year % 2)
    }
    if (year === 0 || year % 3 === 2) renew()
    if (year % 3 === 2) {
      until(s, year * 4 + 2)
      sim.harvest(s, 5)
      if (year === 11) {
        sim.advance(s)
        sim.harvest(s, 6)
      }
    }
    assert.ok(trial(s, amounts).ok, offer.title)
    sim.release(s, amounts, offer.title)
    replies.add(fulfill(s, offer).reply)
    if (year && year % 3 !== 2) renew()
    s = sim.restore(JSON.parse(JSON.stringify(s)))
    assert.equal(current(s).done, true)
    assert.equal(standings(s)[offer.patron].count, Math.floor(year / 3) + 1)
  }
  assert.equal(replies.size, 15)
  assert.ok(standings(s).every(p => p.trust === p.chapters && p.count === 5))
})
