import assert from 'node:assert/strict'
import test from 'node:test'
import {morningState,morningDemo} from './morning.js'
import {beginNight,layDown,predict,drawDawn,seal,nextDawn} from './night-watch.js'
import {startPair,pairOptions} from './night-pair.js'
import {settleCase} from './last-case.js'
import {finishHeir} from './heirloom.js'

const ids=s=>s.visits.map(v=>v.id)
const read=d=>morningState(d.farm,d.sample,d.now)
test('The morning table borrows the recorded name, chalk and predicted aroma without peeking or mutating',()=>{
  const d=morningDemo(),w=d.sample
  assert.equal(new Date(d.now).getHours(),5)
  assert.equal(read({...d,now:d.now-1}).visits.length,0)
  const expected=w.batch
  w.mark=[[.1,.2,.3,.4]]
  d.farm.barrels[3].name='An unrelated refill'
  d.farm.heirloom.trial.notes='SECRET'
  d.farm.lastCase.visitor='SECRET'
  predict(w,1,d.now-1)
  const before=JSON.stringify(d)
  const s=read(d)
  assert.deepEqual(ids(s),['watch','case','signature'])
  assert.equal(s.art.name,expected)
  assert.deepEqual(s.art.mark,w.mark)
  assert.equal(s.rows.length,0)
  assert.ok(s.visits[0].cue.includes(w.waiting.guess))
  assert.doesNotMatch(JSON.stringify(s),/SECRET|unrelated|trial|success|thanks/)
  assert.equal(JSON.stringify(d),before)
})
test('No farm, an unopened cask, rehearsal retries and already read glass are distinct',()=>{
  const d=morningDemo(),w=d.sample
  assert.deepEqual(ids(morningState(null,null)),[])
  assert.deepEqual(ids(morningState(null,w,d.now)),['watch'])
  assert.ok(drawDawn(w,d.now))
  const after=read(d)
  assert.deepEqual(ids(after),['case','signature'])
  assert.equal(after.resume,'Finish tasting 04')
  assert.equal(after.rows[0].title,'Last Leaves')
  assert.ok(!after.rows[0].note.includes('guessed'))
  w.reading=false
  assert.match(read(d).resume,/fruit/)
  layDown(w,1,d.now)
  assert.equal(read(d).resume,'')
  assert.equal(read(d).rows.length,1)
  const fresh=morningDemo()
  assert.equal(fresh.sample.reveals.length,0)
  assert.equal(read(fresh).visits.length,3)
})
test('Late handoffs appear on the actual tasting day until the next local 5 a.m.',()=>{
  const d=morningDemo()
  d.now=+new Date(2027,2,13,21,59)
  const {farm,sample,now}=d
  settleCase(farm,farm.lastCase.ticket,now)
  assert.deepEqual(ids(read(d)),['watch','signature'])
  finishHeir(farm,farm.heirloom.key,now)
  drawDawn(sample,now)
  assert.equal(read(d).rows.length,3)
  assert.equal(read({...d,now:nextDawn(now)-1}).rows.length,3)
  assert.equal(read({...d,now:nextDawn(now)}).rows.length,0)
  assert.equal(sample.reveals.length,1)
  assert.equal(farm.heirloom.xp,2)
})
test('A sealed bottle is still on today’s page even if its successor is resting',()=>{
  const d=morningDemo(),w=d.sample
  drawDawn(w,d.now)
  for(const i of [0,1]){
    layDown(w,i,d.now)
    d.now=nextDawn(d.now)
    drawDawn(w,d.now)
  }
  seal(w,'Heron',d.now)
  const next=beginNight(d.farm.barrels[0],25,d.now)
  layDown(next,0,d.now)
  const s=morningState(null,next,d.now,w)
  assert.equal(s.rows[0].number,'04')
  assert.equal(s.rows.length,1)
  for(const legacy of [false,true]){
    if(legacy)delete w.origin
    const pair=startPair(w,pairOptions(w)[0],d.now)
    assert.equal(morningState(null,pair,nextDawn(d.now)).art.name,'Heron')
    drawDawn(pair,nextDawn(d.now))
    const p=morningState(null,pair,nextDawn(d.now))
    assert.equal(p.rows[0].title,'Heron')
    assert.deepEqual(ids(p),[])
    assert.equal(p.resume,'Finish tasting 04')
  }
})
