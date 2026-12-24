import test from 'node:test'
import assert from 'node:assert/strict'
import {
  advance, apprentice, brew, brews, canBrew, drain, harvest, legacy, newGame, overhead,
  preview, release, restore, sample, seasons, sideWork, succeed, tasting, traits,
} from './sim.js'

function pass(s, turns) {
  for (let i = 0; i < turns; i++) advance(s)
}
function rejected(s, action) {
  const copy = structuredClone(s)
  assert.throws(action, Error)
  assert.deepEqual(s, copy, 'rejected action changed the cellar')
}

test('the farm starts in winter with four different vintages to taste', () => {
  const s = newGame(1)
  assert.equal(seasons[s.turn], 'Winter')
  assert.equal(s.cash, 2400)
  assert.equal(s.rep, 0)
  assert.equal(s.barrels.length, 6)
  assert.deepEqual(s.barrels.map(b => b.age), [4, 8, 12, 2, 0, 0])
  assert.deepEqual(s.barrels.map(b => b.liters), [240, 240, 240, 240, 0, 0])
  rejected(s, () => sample(s, 5))
  rejected(s, () => drain(s, 42))
  rejected(s, () => harvest(s, 1))
})

test('a coolship night charges per fill and splits a vintage into unique casks', () => {
  const s = newGame(2)
  for (const ids of [[], [5, 5], [6, 1], [6, 7]]) rejected(s, () => brew(s, ids, 0))
  rejected(s, () => brew(s, [5], -1))
  brew(s, [5, 6], 2)
  assert.equal(s.cash, 2400 - 2 * brews[2].cost)
  const [a, b] = s.barrels.slice(4)
  assert.equal(a.batch, b.batch)
  assert.equal(a.vintage, b.vintage)
  assert.notDeepEqual(a.profile, b.profile)
  advance(s)
  assert.equal(s.cash, 2400 - 2 * brews[2].cost - overhead)
  assert.equal(a.age, 1)
  assert.equal(a.liters, 240)
  assert.equal(canBrew(s), false)
  drain(s, 5)
  rejected(s, () => brew(s, [5], 1))
  pass(s, 2)
  assert.equal(canBrew(s), s.weather === 'Early frost')
  advance(s)
  assert.equal(canBrew(s), true)
  s.cash = 10
  rejected(s, () => brew(s, [5], 0))
})

test('a JSON save reproduces weather, offers and each development arc', () => {
  const s = newGame(3)
  brew(s, [5, 6], 2)
  pass(s, 5)
  const restored = JSON.parse(JSON.stringify(s))
  for (let i = 0; i < 20; i++) {
    sample(s, 5)
    advance(s)
    advance(restored)
    assert.equal(s.weather, restored.weather)
    assert.deepEqual(s.offer, restored.offer)
    for (const [index, b] of s.barrels.entries()) {
      assert.deepEqual(b.profile, restored.barrels[index].profile)
      assert.equal(b.profile.length, traits.length)
      assert.ok(b.profile.every(n => n === Math.round(n) && n >= 0 && n <= 100))
    }
  }
})

test('sampling records memories once per season and rewards a long wait', () => {
  const s = newGame(4)
  const b = s.barrels[3]
  const before = sample(s, b.id)
  const history = b.history.length
  assert.equal(before, tasting(b))
  assert.equal(sample(s, b.id), before)
  assert.equal(b.history.length, history)
  assert.ok(preview(s, {4: 100}).score < 40)
  const old = preview(s, {3: 100}).score
  pass(s, 8)
  assert.notEqual(sample(s, b.id), before)
  assert.equal(b.history.length, history + 1)
  assert.ok(b.history[1].includes(before))
  assert.equal(b.sampled, s.turn)
  assert.ok(preview(s, {4: 100}).score > 90)
  assert.ok(preview(s, {3: 100}).score < old)
})

test('blending is reversible until release and rewards adjusting the proportions', () => {
  const s = newGame(5)
  const initial = structuredClone(s)
  assert.equal(preview(s, {}), null)
  assert.equal(preview(s, {1: 0, 5: 0}), null)
  const equal = preview(s, {1: 80, 2: 80, 3: 80})
  assert.ok(equal.score > preview(s, {3: 240}).score)
  assert.ok(equal.hint)
  const amounts = {1: 40, 2: 90, 3: 110}
  const result = preview(s, amounts)
  assert.equal(result.style, 'Gueuze')
  assert.ok(result.score > equal.score)
  assert.equal(result.bottles, 320)
  assert.deepEqual(s, initial)
  release(s, amounts, 'Winter bells')
  amounts[1] = 0
  assert.equal(s.releases[0].name, 'Winter bells')
  assert.equal(s.releases[0].amounts[1], 40)
  assert.equal(s.releases[0].sources[2].age, 12)
  assert.equal(s.cash, initial.cash + result.price)
  assert.equal(s.rep, initial.rep + result.rep)
  assert.ok(s.milestone >= 10)
  assert.deepEqual(s.barrels.map(b => b.liters), [200, 150, 130, 240, 0, 0])
  assert.match(s.barrels[2].history[0], /Winter bells/)
  const poor = preview(s, {4: 240})
  assert.ok(poor.rep < 0)
  release(s, {4: 240}, '')
  assert.equal(s.rep, result.rep + poor.rep)
  assert.equal(s.releases[0].name, 'Single barrel')
})

test('invalid releases never affect stock or reputation', () => {
  const s = newGame(6)
  for (const amounts of [{}, {1: 5}, {1: -20}, {1: 250}, {1: 0, 3: 0},
    {1: NaN}, {8: 10}, {1: 100, 5: 10}, {1: 200, '01': 200}]) {
    rejected(s, () => release(s, amounts, 'Oops'))
  }
})

test('fruit changes an existing cask, expires with the season and earns trust', () => {
  const s = newGame(7)
  pass(s, 2)
  const { cost, name } = s.offer
  assert.equal(name, 'Sour cherries')
  const b = s.barrels[2]
  const originalFruit = b.profile[2]
  rejected(s, () => harvest(s, 6))
  const cash = s.cash
  s.cash = 0
  rejected(s, () => harvest(s, 3))
  s.cash = cash
  sample(s, 3)
  harvest(s, 3)
  assert.ok(b.profile[2] > originalFruit)
  assert.equal(b.sampled, -1)
  assert.equal(s.cash, cash - cost)
  assert.equal(s.offer, null)
  assert.equal(s.orchard, 1)
  assert.equal(preview(s, {3: 80}).style, 'Kriek')
  rejected(s, () => harvest(s, 2))
  advance(s)
  assert.ok(s.offer)
  rejected(s, () => harvest(s, 3))
  const stranger = newGame(7)
  pass(stranger, 3)
  assert.ok(s.offer.cost < stranger.offer.cost)
  advance(s)
  assert.equal(s.offer, null)
})

test('refilling preserves a cask’s name and history after release or sacrifice', () => {
  const s = newGame(8)
  const b = s.barrels[0]
  b.name = 'Wren'
  const first = b.batch
  sample(s, 1)
  release(s, {1: 240}, 'Barn door')
  assert.equal(b.previous, first)
  assert.equal(b.liters, 0)
  assert.equal(b.sampled, -1)
  brew(s, [1], 2)
  pass(s, 2)
  harvest(s, 1)
  const second = b.batch
  drain(s, 1)
  assert.equal(b.previous, second)
  assert.equal(b.fruit, '')
  assert.equal(b.age, 0)
  rejected(s, () => drain(s, 1))
  pass(s, 2)
  brew(s, [1], 1)
  assert.equal(b.name, 'Wren')
  for (const event of ['Barn door', 'Sour cherries', first, second])
    assert.ok(b.history.some(line => line.includes(event)))
})

test('an empty farm always recovers, and side work cannot repeat in the same season', () => {
  const s = newGame(9)
  sideWork(s)
  rejected(s, () => sideWork(s))
  assert.equal(s.cash, 2570)
  advance(s)
  assert.equal(s.worked, false)
  for (const b of s.barrels) if (b.liters) drain(s, b.id)
  s.cash = -500
  for (let i = 0; i < 20 && !(canBrew(s) && s.cash >= brews[0].cost); i++) advance(s)
  brew(s, [1], 0)
  assert.equal(s.barrels[0].liters, 240)
})

test('the 1900 calendar preserves names and prose when upgrading old saves', () => {
  const s = newGame(10)
  assert.match(s.log[0], /^Winter 1900 · /)
  assert.match(s.barrels[3].history[1], /^Summer 1899 · /)
  brew(s, [5, 6], 1)
  pass(s, 5)
  release(s, {5: 50}, 'Autumn Y12')
  drain(s, 5)
  delete s.family
  delete s.currency
  s.barrels[0].history = [
    'Spring · Year 2 · My note — Winter Y3',
    'Handover · “Inherit me.”',
    '12 months before handover · Filled with 240 L of First Light.',
  ]
  s.barrels[0].memo = 'Winter Y3'
  s.barrels[4].previous = s.barrels[5].batch = s.releases[0].sources[0].batch = 'Old Rafters · Winter Y1'
  s.log[0] = 'Spring Y2 · #05 · Let go of 190 L of Old Rafters · Winter Y1.'
  s.log[1] = 'Spring Y2 · Released 66 bottles of “Autumn Y12” for €0.'
  const migrated = restore(s)
  assert.equal(migrated, s)
  assert.equal(s.log[0], 'Spring 1901 · #05 · Let go of 190 L of Old Rafters · Winter 1900.')
  assert.equal(s.log[1], 'Spring 1901 · Released 66 bottles of “Autumn Y12” for Fr 0.')
  assert.equal(s.barrels[0].history[0], 'Spring 1901 · My note — Winter Y3')
  assert.equal(s.barrels[0].history[1], 'Winter 1900 · “Inherit me.”')
  assert.match(s.barrels[0].history[2], /^Winter 1899 · /)
  assert.equal(s.barrels[0].memo, 'Winter Y3')
  assert.equal(s.barrels[4].previous, 'Old Rafters · Winter 1900')
  assert.equal(s.barrels[5].batch, s.barrels[4].previous)
  assert.equal(s.releases[0].sources[0].batch, s.barrels[4].previous)
  assert.equal(s.releases[0].name, 'Autumn Y12')
  assert.equal(legacy(s).generation, 1)
  assert.deepEqual(restore(structuredClone(s)), s)
  advance(s)
  assert.match(s.log[0], /^Summer 1901 · /)
})

test('franc labels replace old money in game records and leave personal notes alone', () => {
  const s = newGame(13)
  assert.match(brew(s, [5], 0), /Spent Fr 240/)
  assert.match(sideWork(s), /Earned Fr 170/)
  assert.match(advance(s), /Paid Fr 110/)
  advance(s)
  assert.match(harvest(s, 1), /Spent Fr 160/)
  assert.match(s.barrels[0].history[0], /orchard, Fr 160/)
  assert.match(release(s, {2: 240}, 'Stone'), /for Fr 1,/)
  apprentice(s, 'Anna')
  delete s.currency
  s.log = [
    'Winter 1901 · Mended fences on the next farm. Earned €170. Paid €110 in upkeep.',
    'Autumn 1900 · Released 320 bottles of “Paid €5” for €1804.',
    'Summer 1900 · Sour cherries now rest in #01. Spent €160 at Léa’s orchard.',
  ]
  s.barrels[0].history = [
    'Summer 1900 · My note — Paid €5',
    'Summer 1900 · Sour cherries from Léa’s orchard, €160.',
  ]
  const cash = s.cash
  restore(s)
  assert.equal(s.cash, cash)
  assert.equal(legacy(s).heir, 'Anna')
  assert.match(s.log[0], /Earned Fr 170. Paid Fr 110/)
  assert.match(s.log[1], /“Paid €5” for Fr 1,804/)
  assert.match(s.log[2], /Spent Fr 160/)
  assert.match(s.barrels[0].history[0], /Paid €5/)
  assert.match(s.barrels[0].history[1], /orchard, Fr 160/)
})

test('training is optional and a refill cannot inherit the previous tasting date', () => {
  const s = newGame(11)
  brew(s, [5], 0)
  release(s, {1: 40, 2: 90, 3: 110}, 'The old label')
  assert.deepEqual(legacy(s).earned, [false, false, false])
  rejected(s, () => succeed(s))
  for (const name of [null, '  ', 'a'.repeat(33)]) rejected(s, () => apprentice(s, name))
  apprentice(s, '  Elise  ')
  assert.equal(legacy(s).heir, 'Elise')
  sample(s, 4)
  drain(s, 4)
  brew(s, [4], 0)
  apprentice(s, 'Elise De Smet')
  assert.deepEqual(legacy(s).earned, [true, false, false])
  release(s, {1: 10, 5: 10}, 'Too soon')
  pass(s, 8)
  sample(s, 4)
  assert.deepEqual(legacy(s).earned, [true, false, false])
  assert.match(legacy(s).status, /Winter 1904/)
  assert.ok(preview(s, {1: 10}).score >= 85)
  release(s, {1: 10}, 'A single')
  assert.equal(legacy(s).earned[2], false)
  pass(s, 7)
  sample(s, 4)
  assert.equal(legacy(s).earned[1], false)
  advance(s)
  sample(s, 4)
  assert.equal(legacy(s).earned[1], true)
  pass(s, 45)
  rejected(s, () => succeed(s))
})

test('a family can pass the same cellar on for generations without resetting its history', () => {
  let s = newGame(20)
  apprentice(s, 'Els')
  sample(s, 4)
  brew(s, [5, 6], 1)
  release(s, {1: 200, 2: 200, 3: 200}, 'New beginnings')
  assert.deepEqual(legacy(s).earned, [true, false, true])
  pass(s, 4)
  sample(s, 1)
  assert.match(legacy(s).status, /#04.*Winter 1902/)
  s = restore(JSON.parse(JSON.stringify(s)))
  pass(s, 4)
  sample(s, 4)
  assert.ok(s.barrels[3].history.some(line => line.includes('Els') && line.includes('Winter 1900')))
  assert.deepEqual(legacy(s).earned, [true, true, true])
  assert.match(legacy(s).status, /Winter 1915/)
  while (s.turn < 59) {
    if (s.cash < 2000) sideWork(s)
    advance(s)
  }
  rejected(s, () => succeed(s))
  advance(s)
  assert.equal(legacy(s).canPass, true)
  const before = structuredClone(s)
  assert.match(succeed(s), /Els.*#04/)
  assert.equal(legacy(s).generation, 2)
  assert.equal(legacy(s).master, 'Els')
  assert.equal(legacy(s).training, false)
  assert.deepEqual(legacy(s).earned, [false, false, false])
  assert.deepEqual(s.log.slice(1), before.log)
  for (const key of ['turn', 'cash', 'rep', 'barrels', 'releases', 'orchard', 'weather'])
    assert.deepEqual(s[key], before[key])

  apprentice(s, 'Hélène')
  for (const id of [1, 2, 3]) drain(s, id)
  brew(s, [3], 1)
  sample(s, 3)
  pass(s, 4)
  brew(s, [2], 1)
  pass(s, 4)
  brew(s, [1], 0)
  sample(s, 3)
  pass(s, 4)
  release(s, {1: 50, 2: 110, 3: 120}, 'The second hand')
  assert.deepEqual(legacy(s).earned, [true, true, true])
  assert.match(legacy(s).status, /Winter 1930/)
  rejected(s, () => succeed(s))
  pass(s, 51)
  assert.equal(legacy(s).master, 'Els')
  succeed(s)
  assert.equal(legacy(s).generation, 3)
  assert.equal(legacy(s).master, 'Hélène')
  assert.match(s.log[0], /^Autumn 1930 · Els passed the keys to Hélène/)
})
