import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readRush,saveRush,newRush,actRush,bottles,houseBottle} from './saturday.js'
import {startRain,rainKey,sortRain,saveRain} from './rain.js'

test('A sample is a snapshot, independent of the farm, its stock and the next harvest',()=>{
  const orchard=startRain()
  for(const move of 'lrrllrrnlrlrlrr')assert.ok(sortRain(orchard,({l:'left',r:'right',n:'next'})[move]))
  const storage={getItem:k=>k===rainKey?saveRain(orchard):null}
  const farm={releases:[{name:'May & June',style:'Gueuze',sources:[{id:2},{id:8}],bottles:3}]}
  const before=structuredClone(farm)
  const [red,chapel,sparrow,release]=bottles(storage,farm)
  assert.deepEqual(farm,before)
  assert.deepEqual(red,houseBottle)
  assert.equal(chapel.name,'Old Chapel')
  assert.equal(chapel.note,'03 · Reserve kriek')
  assert.equal(sparrow.name,'The Sparrow')
  assert.equal(release.note,'02 + 08 · Gueuze')
  assert.equal(release.copper,true)
  const s=newRush(1907,release)
  assert.ok(actRush(s,'20'))
  const raw=saveRush(s)
  farm.releases[0].bottles=0
  farm.releases[0].name='Old name'
  release.name='New name'
  assert.equal(readRush(raw).sample.name,'May & June')
  assert.equal(readRush(raw).stock[0],2)
  assert.equal(saveRush(readRush(raw)),raw)
})

test('A broken source never hides the free pour or supplies an invalid sample',()=>{
  for(const store of [null,{getItem:()=>'{bad'},{getItem(){throw Error('blocked')}}]){
    assert.deepEqual(bottles(store,{releases:[null,{name:' '},{name:39}]}),[houseBottle])
  }
  assert.deepEqual(newRush(1,{source:'pending',name:'Due tomorrow'}).sample,houseBottle)
})

test('Corrupt tabs cannot grant an early second Saturday, more stock or a second booking',()=>{
  const initial=JSON.parse(saveRush(newRush()))
  for(const v of ['','{','{}','null'])assert.equal(readRush(v),null)
  for(const extra of [
    {seed:-1},{seed:1.3},{sample:{source:'shelf',name:''}},{actions:['next']},{actions:['peek']},
    {actions:['01','02']},{actions:['00','10','20','next','10']},{actions:['swap']},
    {actions:['02','11','20','next','01','10','22','next','02','11','20','next','next']},
    {actions:['22',null]},{actions:['29']},{actions:['00\n']}
  ])assert.equal(readRush(JSON.stringify({...initial,...extra})),null)
  const s=readRush(JSON.stringify({...initial,selected:88,previous:{win:true},stock:[5,5,5],result:{win:true}}))
  assert.deepEqual(s,newRush())
})

test('A selected last glass survives reload, but an empty one cannot come back',()=>{
  const s=newRush()
  for(const x of ['00','10'])assert.ok(actRush(s,x))
  s.selected=0
  assert.deepEqual(readRush(saveRush(s)),s)
  assert.ok(actRush(s,'20'))
  assert.ok(actRush(s,'next'))
  s.selected=0
  assert.equal(readRush(saveRush(s)).selected,-1)
})
