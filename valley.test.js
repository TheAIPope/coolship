import test from 'node:test'
import assert from 'node:assert/strict'
import {goal,houses,newRosa} from './rosa.js'
import {readDoors,doorsKey,play} from './doors.js'
import {inherit,sameStart,newValley,rider,harvest,options,preview,playValley,readValley,tourSlot} from './valley.js'
import {companion,valleyTour} from './valley-tour.js'

const route=(g,...steps)=>steps.reduce((s,a)=>{
  const next=playValley(s,a)
  assert.notEqual(s,next,a)
  return next
},g)
const fresh=()=>newValley()
const replay=detour=>route(fresh(),'rosa',detour,'next','rosa','home','next','jan','home')
const decode=g=>readValley(JSON.stringify(g))

test('Only a finished Sunday changes the opening tables. Keep the actual vintage',()=>{
  const sunday={...newRosa(),seats:goal-1,shared:houses,lesson:'seat'}
  const snapshot=structuredClone(sunday)
  assert.deepEqual(inherit(sunday),inherit())
  const start=inherit({...sunday,phase:'result'})
  assert.deepEqual(start,{lot:sunday.lot,jan:1,rosa:0,lesson:'seat'})
  assert.ok(!sameStart(start,inherit()))
  assert.equal(rider(newValley(start),2).likes,'cherry')
  assert.deepEqual(sunday,snapshot)
})
test('One early detour can save the village, even with the same later stops',()=>{
  const lesson=replay('cellar'),harvest=replay('orchard')
  assert.deepEqual([lesson.rosa,lesson.jan,lesson.won],[5,3,false])
  assert.deepEqual([harvest.rosa,harvest.jan,harvest.won],[6,4,true])
  assert.equal(valleyTour(lesson),null)
  assert.equal(harvest.bottle,true)
  assert.equal(companion(harvest).name,'Nina')
})
test('Cherries reward patience only on the following drive, both houses when a drinker loves kriek',()=>{
  const now=route(fresh(),'rosa'),night=route(now,'orchard')
  assert.equal(harvest(night),false)
  assert.deepEqual([night.rosa,night.jan],[now.rosa,now.jan])
  assert.deepEqual(preview(night,'next'),{rosa:1,jan:1})
  const next=route(night,'next')
  assert.equal(harvest(next),true)
  assert.deepEqual(preview(next,'jan'),{rosa:0,jan:2})
  assert.deepEqual(preview(next,'rosa'),{rosa:2,jan:0})
  assert.ok(!options(route(next,'jan')).includes('orchard'))
  assert.equal(harvest(route(next,'jan','home','next')),false)
  assert.deepEqual(preview(route(newValley(inherit(),2),'rosa','orchard'),'next'),{rosa:1,jan:0})
})
test('A bottle can only be shared once. An introduction needs a friend',()=>{
  const next=route(fresh(),'rosa','jan','next','jan')
  assert.deepEqual(options(next),['orchard','home'])
  assert.equal(playValley(next,'cellar'),next)
  assert.equal(playValley(next,'rosa'),next)
  const happy=route(next,'home','next','jan')
  assert.deepEqual(preview(happy,'rosa'),{rosa:1,jan:0})
  const end=route(happy,'rosa')
  assert.equal(companion(end).name,'Ella')
  assert.ok(end.won)
})
test('Undo stops or retry after loss can rescue the day',()=>{
  const lost=replay('cellar')
  const late=route(lost,'undo','rosa')
  assert.equal(late.jan,3)
  const better=route(lost,'undo','undo','undo','undo','undo','jan','home','next','jan','rosa')
  assert.equal(better.won,true)
  assert.deepEqual(route(lost,'again'),fresh())
  assert.deepEqual(route(lost,'new'),newValley(inherit(),1))
  assert.equal(playValley(better,'next'),better)
})
test('Rebuild all positions and reject impossible trips and lots',()=>{
  let g=replay('orchard')
  while(g.history.length){
    assert.deepEqual(decode({...g,rosa:45,bottle:false,taught:true,won:!g.won}),g)
    g=route(g,'undo')
  }
  assert.deepEqual(g,fresh())
  assert.equal(decode({...g,trip:4}),null)
  assert.equal(decode({...g,history:['rosa','jan','next','rosa','cellar']}),null)
  assert.equal(decode({...g,origin:{...g.origin,lot:{...g.origin.lot,name:'Missing'}}}),null)
  assert.equal(readValley('{'),null)
})
test('A sealed tasting invites the last passenger back. Save and replay a whole tour',()=>{
  const g=replay('orchard')
  const {key,create,seed}=valleyTour(g)
  assert.notEqual(key,doorsKey)
  assert.equal(key,tourSlot(decode(g)))
  assert.notEqual(key,tourSlot({...g,origin:{...g.origin,lot:{...g.origin.lot,parts:2}}}))
  const day=create(seed)
  assert.deepEqual(day.tables.map(t=>t[0].year),[1991,1994,1996])
  assert.equal(day.tables[2][0].plus,2)
  for(const a of ['pour0','pour0','send','pour1','pour1','send','pour2','pour2']){
    assert.ok(play(day,a))
    assert.deepEqual(readDoors(JSON.stringify(day),create).s,day)
  }
  assert.ok(day.result.win)
  assert.equal(day.result.served,6)
})
test('Teaching changes real preferences. A tour remembers the family note',()=>{
  const g=route(fresh(),'rosa','cellar','next','rosa','home','next','jan','home')
  const end=route(g,'undo','undo','undo','undo','undo','jan','home','next','jan','rosa')
  assert.equal(companion(end),null)
  const {create,seed}=valleyTour(end)
  const {tables}=create(seed)
  assert.ok(tables.every(t=>t[0].likes.includes(0)&&t[0].plus===null))
  const taught=valleyTour({...end,origin:{...end.origin,lot:{...end.origin.lot,note:'Wild honey'}}})
  assert.notEqual(taught.key,tourSlot(end))
  assert.ok(taught.create(seed).tables.every(t=>t[0].likes.includes(2)))
})
