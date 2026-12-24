import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,release,advance,brew,harvest,preview} from './sim.js'
import {promise} from './bequests.js'
import {match,current,fulfill} from './letters.js'
import {amounts} from './winters.js'
import {serveable} from './service.js'

test('Quick pours offer real solutions through successive years of changing stock',()=>{
  const s=newGame(4)
  for(let year=0;year<3;year++){
    const original=structuredClone(s)
    const t=serveable(s)
    assert.deepEqual(s,original)
    assert.deepEqual(t.offer,current(s))
    assert.ok(t.ids.length<=3)
    assert.ok(t.goal.every(id=>t.ids.includes(id)))
    const mix=amounts(t.goal,t.unit)
    assert.ok(match(s,mix,preview(s,mix)).ok)
    release(s,mix,'Quick pour')
    fulfill(s,t.offer)
    assert.equal(serveable(s),null)
    if(!year)brew(s,[5,6],0)
    for(let i=0;i<4;i++){
      advance(s)
      if(s.turn===6)harvest(s,6)
    }
  }
})

test('No letter puzzle can spend a protected, empty or exhausted barrel',()=>{
  const s=newGame(1)
  promise(s,1,1,4)
  assert.equal(serveable(s),null)
  s.barrels[0].promise=null
  s.barrels[0].liters=10
  assert.equal(serveable(s),null)
  s.barrels[0].liters=240
  assert.ok(serveable(s))
})
