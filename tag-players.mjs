// TZ=America/New_York node tag-players.mjs 600
// Scripted decisions, not human feedback. Branch from identical saves so a
// missed season on the farm is distinguishable from a week away in real time.
import assert from 'node:assert/strict'
import {newGame,restore,advance,brew,harvest,release,fruitOffer,drain,sideWork} from './sim.js'
import {switchTo} from './house.js'
import {purchase} from './cooper.js'
import {promise} from './bequests.js'
import {remembered} from './bottle-trial.js'
import {bookFruit,takeFruit,tasteFruit,cancelFruit,orchardStatus} from './orchard-promise.js'
import {beginNight,layDown,drawDawn,seal,storeBook,readBook} from './night-watch.js'
import {cellarTag,markSource} from './cellar-tag.js'

const runs=Number(process.argv[2]??24)
assert.ok(Number.isSafeInteger(runs)&&runs>0)
const copy=x=>JSON.parse(JSON.stringify(x))
const reload=s=>restore(copy(s))
const until=(s,t)=>{while(s.turn<t)advance(s);return s}
const slot='coolship-v1',other='coolship-second-farm'
const crops=['Sour cherries','Orchard pears','Wild raspberries','Golden plums']
const counters={cellars:0,choices:0,substitutions:0,marketBetterMatch:0,marketBetterQuality:0,
  extraYearBetter:0,extraYearWorse:0,nightComparisons:0,sameWeekLate:0,replacements:0,stillReady:0,shifted:0}
function target(seed,fruit,now){
  const s=until(newGame(seed+1200),2+crops.indexOf(fruit)%2)
  s.offer=fruitOffer(s,fruit)
  harvest(s,4)
  const w=beginNight(s.barrels[3],seed,now-7*86400000)
  let when=w.started
  for(const pick of [seed%2,0,Math.floor(seed/2)%2]){
    assert.ok(layDown(w,pick,when))
    when=w.waiting.due
    assert.ok(drawDawn(w,when))
  }
  assert.ok(seal(w,'A summer in the barn',when))
  if(seed%3===0){delete w.origin;delete w.reveals;delete w.profile}
  return remembered(w)
}
function check(s,id,fruit,phase,w,now,key=slot){
  const tag=cellarTag(s,w,key,now)
  assert.equal(tag?.phase,phase,'Rack '+id+', turn '+s.turn+', '+fruit+' should be '+phase+' (got '+tag?.phase+')')
  assert.equal(tag.id,id)
  assert.equal(tag.fruit,fruit)
  assert.equal(tag.name,s.barrels[id-1].name||s.barrels[id-1].batch)
  for(const field of ['profile','after','guess','actual','waiting','vat','reveals'])assert.ok(!(field in tag))
}
function draw(s,id,now){
  const w=beginNight(s.barrels[id-1],s.seed+72,now)
  markSource(w,s,slot)
  assert.ok(layDown(w,s.seed%2,now))
  const storage={getItem:()=>storage.raw,setItem:(k,v)=>storage.raw=v}
  assert.ok(storeBook(storage,readBook(storage),w))
  return readBook(storage).active
}
function replace(s,id,w,fruit){
  const gone=reload(s)
  const {due}=w.waiting
  release(gone,{[id]:gone.barrels[id-1].liters},'The last glass')
  assert.equal(cellarTag(gone,w,slot,due),null)
  until(gone,Math.ceil(gone.turn/4)*4)
  for(const buy of [false,true]){
    const r=reload(gone)
    if(buy)purchase(r,id)
    assert.equal(cellarTag(r,w,slot,due),null)
    brew(r,[id],0)
    assert.equal(cellarTag(r,w,slot,due),null)
    const plan=bookFruit(r,{...r.orchardMemory.target,fruit},id)
    while(r.turn<plan.due){sideWork(r);advance(r)}
    takeFruit(r)
    advance(r)
    check(r,id,fruit,'taste',w,due)
    tasteFruit(r)
    check(r,id,fruit,'memory',w,due)
    const saved=copy(w)
    assert.ok(drawDawn(saved,due))
    assert.equal(saved.origin.fruit,fruit)
    counters.replacements++
  }
}
function returnAtDawn(s,id,now,fruit,plain){
  const late=7*86400000
  const expect=(phase,w,when,key)=>check(s,id,fruit,phase,w,when,key)
  // Sampling the same oak before the fruit went in, or with a v24 save,
  // does not let the player claim an unrelated dawn as an orchard tasting.
  expect('memory',plain,plain.waiting.due)
  const earlier=beginNight(s.barrels[id-1],s.seed,now)
  assert.ok(layDown(earlier,1,now))
  expect('memory',earlier,earlier.waiting.due)
  const original=JSON.stringify(s)
  const night=draw(s,id,now)
  const {due}=night.waiting
  assert.equal(new Date(due).getHours(),5)
  expect('memory',night,due,other)
  expect('memory',draw(s,id===1?2:1,now),due)
  check({...s,seed:s.seed+1},id,fruit,'memory',night,due)
  // Let a new request take the paper while the sample is resting. Missing
  // that request should uncover the same sample, still due after a week.
  const moved=reload(s),otherId=id===6?1:id+1
  const plan=bookFruit(moved,moved.orchardMemory.target,otherId)
  check(moved,otherId,plan.fruit,'waiting',night,due)
  until(moved,plan.due+1)
  check(moved,id,fruit,'dawn',night,due+late)
  counters.stillReady++
  const before=JSON.stringify(night)
  expect('night',night,due-1)
  expect('dawn',night,due)
  expect('dawn',night,due+late)
  assert.equal(JSON.stringify(night),before)
  assert.equal(JSON.stringify(s),original)
  const dawn=copy(night),week=copy(night)
  assert.equal(drawDawn(dawn,due-1),false)
  assert.ok(drawDawn(dawn,due))
  assert.ok(drawDawn(week,due+late))
  assert.deepEqual(week.vat,dawn.vat)
  expect('dawn',week,due+late)
  counters.sameWeekLate++
  for(const pick of [1,0]){
    week.reading=false
    expect('dawn',week,week.reveals.at(-1).opened)
    assert.ok(layDown(week,pick,week.reveals.at(-1).opened))
    expect('night',week,week.waiting.due-1)
    const when=week.waiting.due
    expect('dawn',week,when)
    assert.ok(drawDawn(week,when))
    expect('dawn',week,when)
  }
  week.reading=false
  expect('dawn',week,week.reveals.at(-1).opened)
  assert.ok(seal(week,'A second summer',week.reveals.at(-1).opened))
  expect('memory',null,week.sealed)
  assert.equal(JSON.stringify(s),original)
  // Handing the keys to someone else shouldn't strand a sample.
  const smaller=reload(s)
  switchTo(smaller,(smaller.house.active+1)%3)
  release(smaller,{[id]:20},'One small order')
  check(smaller,id,fruit,'dawn',night,due)
  replace(smaller,id,night,fruit)
  counters.nightComparisons++
}
function play(seed){
  const now=[+new Date(2026,2,7,22),+new Date(2026,9,31,22),+new Date(2026,11,14,4,59,59),+new Date(2026,11,14,5)][seed%4]
  const id=seed%6+1
  const old=newGame(seed)
  if(seed%3===0){delete old.house;delete old.family;delete old.currency}
  const s=reload(old)
  brew(s,[5,6],seed%3)
  while(s.turn<5){sideWork(s);advance(s)}
  s.barrels[id-1].name='Barn swallow '+seed
  const fruit=crops[Math.floor(seed/6)%4]
  const bottle=target(seed,fruit,now)
  assert.equal(cellarTag(s,null,slot,now),null)
  const {due}=bookFruit(s,bottle,id)
  check(s,id,fruit,'waiting',null,now)
  check(s,id,fruit,'waiting',null,now+7*86400000)
  const missed=until(reload(s),due+1)
  assert.equal(cellarTag(missed,null,slot,now),null)
  bookFruit(missed,bottle,id)
  check(missed,id,fruit,'waiting',null,now)
  cancelFruit(missed)
  assert.equal(cellarTag(missed,null,slot,now),null)
  // Giving the cask away or filling it with another fruit changes what
  // Léa can do, even when the number and wood are unchanged.
  const held=reload(s)
  promise(held,id,1,8)
  until(held,due)
  assert.equal(orchardStatus(held).canBuy,false)
  assert.throws(()=>takeFruit(held))
  if(due===7){
    const impatient=until(reload(s),6)
    harvest(impatient,id)
    advance(impatient)
    assert.equal(cellarTag(impatient,null,slot,now),null)
    assert.equal(orchardStatus(impatient).canBuy,false)
    counters.shifted++
  }
  const ready=until(reload(s),due)
  check(ready,id,fruit,'ready',null,now)
  const different=reload(ready),otherId=id===1?2:1
  harvest(different,otherId)
  assert.equal(cellarTag(different,null,slot,now),null)
  const gone=reload(ready)
  drain(gone,id)
  assert.equal(cellarTag(gone,null,slot,now),null)
  bookFruit(gone,bottle,otherId)
  check(gone,otherId,fruit,'ready',null,now)
  const plain=draw(ready,id,now)
  const compare=[]
  const branches=fruit===ready.offer.name?[false]:[false,true]
  for(const market of branches){
    const r=reload(ready)
    const picked=market?r.offer.name:fruit
    if(market&&seed%3===0)harvest(r,id)
    else takeFruit(r,market)
    check(r,id,picked,'resting',null,now)
    const later=until(reload(r),due+5)
    check(later,id,picked,'taste',null,now)
    const aged=tasteFruit(later).after
    advance(r)
    check(r,id,picked,'taste',null,now)
    const first=tasteFruit(r).after
    compare.push(first)
    counters.choices++
    counters.extraYearBetter+=aged.fit>first.fit
    counters.extraYearWorse+=aged.fit<first.fit
    const t=reload(r)
    check(t,id,picked,'memory',null,now)
    returnAtDawn(t,id,now,picked,plain)
    bookFruit(t,bottle,otherId)
    check(t,otherId,fruit,'waiting',null,now)
    cancelFruit(t)
    check(t,id,picked,'memory',null,now)
  }
  if(compare.length===2){
    counters.substitutions++
    counters.marketBetterMatch+=compare[1].fit>compare[0].fit
    counters.marketBetterQuality+=compare[1].quality>compare[0].quality
  }
  counters.cellars++
}
for(let i=0;i<runs;i++)play(i)
console.table(counters)
