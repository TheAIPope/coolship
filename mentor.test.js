import test from 'node:test'
import assert from 'node:assert/strict'
import {demoBottle} from './pair-table.js'
import {startPair,pairOptions} from './night-pair.js'
import {drawDawn,seal} from './night-watch.js'
import {invite,backGlass,rememberLesson,recall,verdict,question} from './mentor.js'

const pour=demoBottle(), time=+new Date(2026,11,20,21)
function morning(family={}){
  const w=startPair(pour,pairOptions(pour)[1],time)
  assert.ok(invite(w,pour,2,family))
  assert.equal(backGlass(w,'old',time-1),false)
  assert.ok(backGlass(w,'old',time))
  assert.equal(verdict(w),null)
  assert.equal(invite(w,pour,1,family),false)
  const due=w.waiting.due
  assert.ok(drawDawn(w,due))
  assert.equal(backGlass(w,'new',due),false)
  assert.ok(seal(w,'The second bottle',due))
  return w
}

test('The clue connects the family memory to the next ingredient without giving the new result away',()=>{
  const result=morning()
  const family=rememberLesson({},result)
  assert.ok(family[2].unpicked)
  const w=startPair(pour,pairOptions(pour)[0],time+86400000)
  assert.ok(invite(w,pour,2,family))
  assert.ok(question(w).voice.includes('The second bottle'))
  assert.doesNotMatch(question(w).voice,/You picked/)
  assert.match(recall(w),/With cherries.*Toast can mask the fruit/)
  const tip=recall(w)
  w.waiting.trial.profile.fill(0)
  assert.equal(recall(w),tip)
  assert.ok(invite(w,pour,0,family))
  assert.equal(recall(w),'')
})

test('No fabricated winner for two identical glasses, even at the limits of the profile',()=>{
  const w=startPair(pour,pairOptions(pour)[1],time)
  w.waiting.trial.profile=[...w.pair.profile]
  assert.equal(invite(w,pour,2,{}),false)
  assert.equal(w.lesson,undefined)
})
