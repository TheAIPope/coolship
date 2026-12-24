import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,brew,newGame,release} from './sim.js'
import {cancel,promise} from './bequests.js'
import {demoBottle} from './pair-table.js'
import {remembered,blendTrial} from './bottle-trial.js'
import {fairCellar,saveTrial,savedTrial,counterPour} from './trial-recipe.js'

const slot='coolship-v1',other='coolship-v1-second',key='coolship-trials-1'
const copy=o=>JSON.parse(JSON.stringify(o))
const sample=demoBottle(),target=remembered(sample)
const lastPour=[1,2,2,4,4,4]
function pages(){
  const data=new Map()
  return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)}
}
function start(ids=lastPour.slice()){
  const storage=pages(),s=fairCellar()
  assert.ok(saveTrial(storage,slot,s,sample,target,ids))
  return {storage,s,load:()=>savedTrial(storage,slot,s,sample,target)}
}

test('Cherry Sunday rehearsal trades its last ten litres for a closer match or a better sale',()=>{
  const s=fairCellar(),before=copy(s)
  assert.equal(s.turn,4)
  assert.equal(s.barrels[3].fruit,'Sour cherries')
  assert.equal(s.barrels[3].liters,30)
  const close=blendTrial(s,target,lastPour)
  assert.equal(close.fit,94)
  assert.equal(close.preview.bottles,80)
  assert.equal(close.preview.price,320)
  assert.equal(close.amounts[4],30)
  const trade=counterPour(s,target,lastPour)
  assert.equal(trade.saves,true)
  assert.deepEqual([trade.from,trade.to],[4,1])
  assert.equal(trade.mix.fit,91)
  assert.equal(trade.mix.preview.price,364)
  assert.equal(trade.mix.amounts[4],20)
  assert.equal(trade.mix.total,close.total)
  assert.deepEqual(trade.mix,blendTrial(s,target,[1,1,2,2,4,4]))
  const restore=counterPour(s,target,trade.ids)
  assert.ok(!restore.saves)
  assert.deepEqual(restore.mix,close)
  const merchant=blendTrial(s,target,[1,2,2,3,3,4])
  assert.ok(merchant.preview.price>trade.mix.preview.price)
  assert.ok(merchant.fit<trade.mix.fit)
  assert.equal(blendTrial(s,target,[4,2,1,4]).fit,95)
  assert.deepEqual(copy(s),before)
  assert.deepEqual(lastPour,[1,2,2,4,4,4])
  assert.deepEqual(copy(fairCellar()),before)
})

test('Counterpour can favour price, never uses a promised barrel, and declines an impossible swap',()=>{
  const s=fairCellar(),starter=[4,2,1,4]
  const trade=counterPour(s,target,starter)
  assert.ok(!trade.saves)
  assert.ok(trade.mix.preview.price>blendTrial(s,target,starter).preview.price)
  assert.equal(trade.to,3)
  promise(s,3,1,4)
  const alternate=counterPour(s,target,starter)
  if(alternate)assert.ok(!alternate.ids.includes(3))
  assert.equal(counterPour(s,target,[3]),null)
  assert.equal(counterPour(s,target,[]),null)
  assert.equal(counterPour(s,target,[4,4,4,4]),null)
  promise(s,2,1,4)
  promise(s,1,1,4)
  assert.equal(counterPour(s,target,[4]),null)
  assert.equal(counterPour(s,target,[4,4,4]),null)
})

test('A saved trial preserves the old flavour score while the living stock changes',()=>{
  const ids=[4,2,1,4],{storage,s,load}=start(ids)
  const saved={ids:ids.slice(),fit:95,turn:s.turn}
  const raw=storage.getItem(key)
  ids[0]=3
  assert.deepEqual(load(),saved)
  load().ids[0]=3
  advance(s)
  const before=copy(s)
  const restored=load()
  assert.deepEqual(restored,saved)
  assert.ok(blendTrial(s,target,restored.ids).fit<restored.fit)
  assert.deepEqual(copy(s),before)
  assert.equal(storage.getItem(key),raw)
  release(s,{4:10},'One case to the inn')
  assert.deepEqual(load(),saved)
  release(s,{4:10},'Another case to the inn')
  assert.deepEqual(load(),{unavailable:true,short:{id:4,need:20,left:10}})
  // The page cannot refill the last ten litres.
  assert.equal(s.barrels[3].liters,10)
  assert.equal(storage.getItem(key),raw)
})

test('An earlier save cannot recall a future recipe, including on the original fill',()=>{
  const storage=pages(),s=newGame(1900),firstWinter=copy(s)
  assert.ok(saveTrial(storage,slot,s,sample,target,[1]))
  assert.equal(savedTrial(storage,slot,s,sample,target).turn,0)
  advance(s)
  assert.ok(saveTrial(storage,slot,s,sample,target,[1,2]))
  const raw=storage.getItem(key)
  assert.equal(savedTrial(storage,slot,firstWinter,sample,target),null)
  assert.equal(storage.getItem(key),raw)
  assert.deepEqual(savedTrial(storage,slot,s,sample,target).ids,[1,2])
  advance(firstWinter)
  assert.deepEqual(savedTrial(storage,slot,firstWinter,sample,target).ids,[1,2])
})

test('A changed fill, a replacement cask or a family promise never silently reroutes a pin',()=>{
  const {s,load}=start()
  promise(s,2,1,1)
  assert.deepEqual(load(),{unavailable:true})
  cancel(s,2)
  assert.ok(load().ids)
  const b=s.barrels[3]
  b.oakId=41
  assert.deepEqual(load(),{unavailable:true})
  delete b.oakId
  assert.ok(load().ids)
  b.lot=22
  assert.deepEqual(load(),{unavailable:true})
  delete b.lot
  release(s,{4:30},'Last cherries')
  brew(s,[4],0)
  assert.ok(b.liters>=30)
  assert.deepEqual(load(),{unavailable:true})
})

test('Slot, farm, label, sample identity and serving vote keep recipe pages apart',()=>{
  const {storage,s,load}=start()
  const old=load()
  assert.equal(savedTrial(storage,other,s,sample,target),null)
  assert.equal(savedTrial(storage,slot,newGame(s.seed+1),sample,target),null)
  for(const edit of [{label:'Other'},{started:0},{seed:0},{id:3},{favorite:'old'}]){
    assert.equal(savedTrial(storage,slot,s,{...sample,...edit},target),null)
  }
  assert.ok(saveTrial(storage,other,s,sample,target,[2]))
  assert.deepEqual(savedTrial(storage,other,s,sample,target).ids,[2])
  assert.deepEqual(load(),old)
  assert.ok(saveTrial(storage,slot,s,sample,target,[1,4]))
  assert.deepEqual(load().ids,[1,4])
  assert.deepEqual(savedTrial(storage,other,s,sample,target).ids,[2])
  assert.equal(JSON.parse(storage.getItem(key)).length,2)
  for(let i=0;i<48;i++)assert.ok(saveTrial(storage,slot,s,{...sample,started:i},target,[2]))
  assert.equal(JSON.parse(storage.getItem(key)).length,48)
  assert.equal(load(),null)
})

test('Rejected overwrites and unreadable pins leave saved beer and other game data alone',()=>{
  const {storage,s,load}=start()
  const raw=storage.getItem(key)
  const farm=JSON.stringify(s),shelf=JSON.stringify(sample)
  storage.setItem(slot,farm)
  storage.setItem('coolship-night-cellar-1',shelf)
  for(const ids of [[],[99],[4,4,4,4],[1,1,1,1,1,1,1]])assert.equal(saveTrial(storage,slot,s,sample,target,ids),false)
  assert.equal(saveTrial(storage,null,s,sample,target,[1]),false)
  assert.equal(saveTrial(null,slot,s,sample,target,[1]),false)
  const quota={getItem:storage.getItem,setItem:()=>{throw Error('Quota exceeded')}}
  assert.equal(saveTrial(quota,slot,s,sample,target,[1]),false)
  assert.equal(storage.getItem(key),raw)
  const pin=JSON.parse(raw)[0]
  for(const bad of [null,0,'{','{}','[{}]','[null]']){
    storage.setItem(key,bad)
    assert.equal(load(),null)
  }
  for(const edit of [{fit:-5},{fit:101},{fit:'90'},{turn:'1'},{turn:-1},{turn:s.turn+1},{ids:[]},{ids:[4.1]},{ids:['1']},{ids:Array(7).fill(1)}]){
    storage.setItem(key,JSON.stringify([{...pin,...edit}]))
    assert.equal(load(),null)
  }
  storage.setItem(key,JSON.stringify([{...pin,marks:null}]))
  assert.ok(!load()?.ids)
  assert.equal(storage.getItem(slot),farm)
  assert.equal(storage.getItem('coolship-night-cellar-1'),shelf)
  assert.equal(JSON.stringify(s),farm)
  assert.equal(JSON.stringify(sample),shelf)
})

test('Half a batch is offered only when the same proportions still fit the barrels',()=>{
  const {storage,s,load}=start([1,2,2,4,4,1])
  const before=storage.getItem(key)
  release(s,{4:20},'At the inn')
  const short=load()
  assert.deepEqual(short,{unavailable:true,short:{id:4,need:20,left:10},half:[1,2,4]})
  const m=blendTrial(s,target,short.half)
  assert.equal(m.fit,91)
  assert.equal(m.preview.bottles,40)
  assert.equal(storage.getItem(key),before)
  promise(s,2,1,1)
  assert.equal(load().half,undefined)
  cancel(s,2)
  s.barrels[1].oakId=41
  assert.equal(load().half,undefined)
})
