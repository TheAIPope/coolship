import test from 'node:test'
import assert from 'node:assert/strict'
import {career, styles, summarize} from './careers.mjs'

test('Matched careers are repeatable regardless of run order', () => {
  const run = style => career(style, 1901, 6)
  const results = styles.map(run)
  assert.deepEqual([...styles].reverse().map(run).reverse(), results)
  for (const r of results) {
    assert.ok(r.rep >= 0 && r.rep <= 100)
    assert.ok(r.stock >= 0 && r.stock <= 1440)
    assert.ok(r.firstBlend === null || (r.firstBlend >= 1 && r.firstBlend <= 24))
    assert.ok(r.blocked >= 0 && r.blocked <= 24)
    assert.equal(r.cash - r.cashChange, 2400)
  }
})

test('Different policies take different paths through the opening stock', () => {
  const keeper = career('keeper', 0, 1)
  const blender = career('blender', 0, 1)
  const neighbour = career('neighbour', 0, 1)
  assert.equal(keeper.firstBlend, null)
  assert.ok(keeper.waitingBottles > 0)
  assert.equal(blender.firstBlend, 1)
  assert.equal(blender.letters, 0)
  assert.equal(neighbour.letters, 1)
  assert.equal(career('wait', 0, 15).gifts, 0)
})

test('Switching spreads experience and training respects individual skill paths', () => {
  const shared = career('keeper', 3, 5, {train:true})
  const solo = career('keeper', 3, 5, {solo:true, train:true})
  assert.ok(shared.firstLevels.every(season => season >= 1))
  assert.deepEqual(shared.skills.map(path => path[0]), [0, 2, 4])
  assert.deepEqual(solo.firstLevels.slice(1), [null,null])
  assert.deepEqual(solo.skills.slice(1), [[],[]])
  assert.throws(() => summarize([shared, solo]), /policy/)
})

test('Pacing excludes unreached milestones from medians and reports reach separately', () => {
  const run = career('keeper', 42, 1)
  const summary = summarize([run, {...run, firstBlend:2}, {...run, firstBlend:3}])
  assert.equal(summary['first blend'], 2.5)
  assert.equal(summary['blended %'], 67)
  assert.equal(summarize([run])['first blend'], null)
})

test('Reject invalid runs and incomparable cohorts', () => {
  assert.throws(() => career('unknown', 0, 2), /style/)
  assert.throws(() => career('blender', -1, 2), /seed/)
  assert.throws(() => career('newcomer', 0, NaN), /years/)
  assert.throws(() => summarize([]), /Compare/)
  assert.throws(() => summarize([career('keeper', 1, 1), career('keeper', 2, 2)]), /duration/)
})
