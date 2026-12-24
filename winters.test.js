import test from 'node:test'
import assert from 'node:assert/strict'
import * as game from './winters.js'
import {advance, preview, restore} from './sim.js'
import {current, match, standings} from './letters.js'

const reload = s => restore(JSON.parse(JSON.stringify(s)))
const stock = s => s.barrels.map(b => b.liters)
const unchanged = (s, action) => {
  const before = structuredClone(s)
  action()
  assert.deepEqual(s, before)
}

function toFair(seed, keep, brew, firstTry = true) {
  const s = game.begin(seed)
  s.winters.taps = [1, 3, 1]
  if (!firstTry) s.winters.tries++
  game.firstBottle(s)
  game.cellar(s)
  game.decide(s, keep)
  game.winter(s, brew)
  game.wager(s, firstTry)
  game.harvestDay(s)
  game.picking(s)
  game.fair(s)
  return s
}

test('Only two pear pours and one old oak fill Mieke’s order, in any order', () => {
  const s = game.begin(12)
  const options = game.recipes([1, 3], 3)
  assert.deepEqual(options.filter(t => game.accepts(s, t)), [[1, 1, 3]])
  for (const taps of [[], [1, 3], [1, 1, 1], [1, 3, 3], [3, 3, 3], [1, 1, 2], [1, 1, 3, 3]]) {
    s.winters.taps = taps
    unchanged(s, () => assert.equal(game.firstBottle(s), false))
  }
  for (const taps of [[1, 1, 3], [1, 3, 1], [3, 1, 1]]) {
    const trial = reload(s)
    trial.winters.taps = taps
    assert.ok(game.firstBottle(trial, '  First snow  '))
    const r = trial.releases[0]
    assert.equal(r.name, 'First snow')
    assert.equal(r.bottles, 80)
    assert.equal(r.commission.person, current(s).person)
    assert.equal(trial.cash, s.cash + r.price + 150 + 50)
    assert.deepEqual(stock(trial), [200, 240, 220, 240, 0, 0])
  }
})

test('A reload and a repeated tap at each step cannot repeat a decision, advance or payment', () => {
  for (const keep of [true, false]) {
    let s = game.begin(24)
    function step(stage, action) {
      action(s)
      assert.equal(s.winters.stage, stage)
      const saved = reload(s)
      assert.deepEqual(saved, s)
      s = saved
      unchanged(s, () => action(s))
    }
    s.winters.taps = [1, 1, 3]
    step('sold', state => game.firstBottle(state))
    const cash = s.cash
    step('fork', game.cellar)
    assert.equal(s.barrels[3].liters, 240)
    assert.equal(s.barrels[3].sampled, 0)
    step('roof', state => game.decide(state, keep))
    assert.equal(s.cash, cash + (keep ? 0 : 300))
    assert.equal(s.barrels[3].liters, keep ? 240 : 0)
    unchanged(s, () => game.winter(s, 1))
    step('wager', state => game.winter(state, 2))
    assert.equal(s.turn, 4)
    assert.equal(s.barrels[4].recipe, 2)
    step('cooper', state => game.wager(state, true))
    assert.equal(s.barrels[2].liters, 160)
    step('orchard', game.harvestDay)
    assert.equal(s.turn, 6)
    const fruit = s.offer.name
    step('reveal', game.picking)
    assert.equal(s.barrels[0].fruit, fruit)
    assert.equal(s.turn, 8)
    assert.equal(s.barrels[keep ? 3 : 4].sampled, 8)
    if (keep) {
      const [first, last] = s.barrels[3].tastings
      assert.ok(last.profile[6] > first.profile[6] + 35)
    }
    step('fair', game.fair)
    s.winters.taps = s.winters.goal.toReversed()
    step('fair', game.taste)
    step('finale', state => game.prize(state, 'Ladder Day'))
    assert.equal(s.releases[0].name, 'Ladder Day')
    assert.deepEqual(s.winters.marks, [true, true, true])
    assert.deepEqual(standings(s).map(p => p.count), [1, 1, 1])
    for (let i = 0; i < 4; i++) advance(s)
    assert.equal(current(s).chapter, 2)
    assert.equal(current(s).signed, 'Mieke')
    assert.equal(current(s).done, false)
  }
})

test('Only a tasted winning glass sells beer, even after edits, retries and a reload', () => {
  const s = toFair(123, false, 0, false)
  const w = s.winters
  const before = structuredClone(s)
  for (const taps of [[1, 1], [1, 1, 1, 1, 4]]) {
    w.taps = taps
    unchanged(s, () => assert.equal(game.taste(s), false))
  }
  w.taps = [1, 5, 5, 5, 5]
  assert.equal(game.taste(s), false)
  w.taps.reverse()
  unchanged(s, () => assert.equal(game.taste(s), false))
  for (const id of [2, 5]) {
    w.taps = Array(5).fill(id)
    assert.equal(game.taste(s), false)
  }
  w.taps = w.goal.slice()
  unchanged(s, () => assert.equal(game.prize(s), false))
  assert.ok(game.taste(s))
  w.taps[0] = 5
  unchanged(s, () => assert.equal(game.prize(s), false))
  assert.deepEqual({...s, winters: before.winters}, before)
  const saved = reload(s)
  saved.winters.taps = w.goal.toReversed()
  assert.ok(game.prize(saved))
  assert.equal(saved.winters.glasses, 4)
  assert.deepEqual(saved.winters.marks, [false, false, false])
  assert.deepEqual(saved.releases.map(r => r.winterPrize), [0, 0, 0])
  assert.equal(saved.cash, s.cash + saved.releases[0].price + 200)
})

test('Clues call for more, less or the same, and a third glass still earns the prize', () => {
  assert.deepEqual(game.vote([1, 4, 5], [1, 1, 4, 4, 5], [1, 1, 1, 4, 5]), [1, -1, 0])
  const s = toFair(0, true, 2)
  for (const id of [4, 5]) {
    s.winters.taps = Array(5).fill(id)
    assert.equal(game.taste(s), false)
  }
  s.winters.taps = s.winters.goal.slice()
  assert.ok(game.taste(s))
  assert.ok(game.prize(s))
  assert.equal(s.winters.glasses, 3)
  assert.equal(s.releases[0].winterPrize, 200)
})

// Start with every tap represented. Léa asks for at least two measures of
// fruit. Among those recipes the three "more / same / less" clues from this
// first glass uniquely identify the winning blend, without reading its score.
test('Both routes and both brews give a solvable fair, with three real signed releases', () => {
  for (const keep of [false, true]) for (const brew of [0, 2]) {
    const styles = new Set(), goals = new Set()
    for (const seed of [...Array(128).keys(), 0xffffffff]) {
      const s = toFair(seed, keep, brew)
      const w = s.winters, ids = game.choices(s)
      assert.deepEqual(ids, keep ? [1, 4, 5] : [1, 2, 5])
      const options = game.recipes(ids, 5)
      assert.equal(new Set(options.map(t => t.join())).size, 21)
      const panel = game.shortlist(s)
      assert.ok(panel.some(r => game.identical(r.taps, w.goal)))
      for (const {taps, score} of panel) {
        assert.ok(taps.includes(keep ? 4 : 5))
        const mix = game.amounts(taps), trial = preview(s, mix)
        assert.ok(match(s, mix, trial).ok)
        assert.ok(score === trial.score && score >= panel[0].score - 4)
      }
      const cash = s.cash, liters = stock(s)
      w.taps = [1, 1, 1, ids[1], 5]
      if (!game.taste(s)) {
        const clue = game.vote(ids, w.taps, w.goal)
        const candidates = options.filter(t => t[1] === 1 && t[4] !== 1 &&
          game.vote(ids, w.taps, t).every((hint, i) => hint === clue[i]))
        assert.equal(candidates.length, 1)
        w.taps = candidates[0]
        assert.ok(game.taste(s))
      }
      const mix = game.amounts(w.taps)
      assert.ok(game.prize(s))
      const r = s.releases[0]
      assert.deepEqual(stock(s), liters.map((v, i) => v - (mix[i + 1] || 0)))
      assert.equal(s.cash, cash + r.price + r.commission.bonus + 200)
      assert.equal(r.bottles, 133)
      assert.equal(r.style, s.barrels[0].fruit === 'Sour cherries' ? 'Kriek' : 'Framboise')
      if (r.style === 'Framboise') assert.doesNotMatch(s.log[0], /kriek/i)
      assert.equal(current(s).done, true)
      assert.deepEqual(s.releases.map(r => r.turn), [8, 4, 0])
      assert.deepEqual(s.releases.map(r => r.commission.person), ['Léa De Vos', 'Jules Peeters', 'Mieke Van Aelst'])
      goals.add(w.goal.join())
      styles.add(r.style)
    }
    assert.ok(goals.size > 1)
    assert.deepEqual(styles, new Set(['Kriek', 'Framboise']))
  }
})

test('A gamble on autumn can still win the fair, even with an unusually dry new cask',()=>{
  const styles=new Set()
  let singles=0
  for(let i=0;i<512;i++){
    const s=game.begin(i)
    s.winters.taps=[1,3,1]
    game.firstBottle(s)
    game.cellar(s)
    game.decide(s,!!(i&1))
    game.winter(s,i&2)
    game.wager(s,true)
    game.harvestDay(s)
    game.picking(s,true)
    game.fair(s)
    s.winters.taps=s.winters.goal.slice()
    assert.ok(game.taste(s))
    assert.ok(game.prize(s))
    styles.add(s.releases[0].style)
    if(s.releases[0].sources.length===1)singles++
  }
  assert.deepEqual(styles,new Set(['Pear lambic','Plum lambic']))
  assert.ok(singles>0)
})
