import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,brew,drain,harvest,newGame,release,restore} from './sim.js'
import {bookFruit,cancelFruit,takeFruit,tasteFruit} from './orchard-promise.js'
import {remembered} from './bottle-trial.js'
import {demoBottle} from './pair-table.js'
import {beginNight,layDown,drawDawn,seal,readBook,storeBook} from './night-watch.js'
import {cellarTag,markSource} from './cellar-tag.js'

const slot='coolship-v1',evening=+new Date(2026,2,7,19)
const cherry=remembered(demoBottle())
const reload=s=>restore(JSON.parse(JSON.stringify(s)))
function spring(){
  const s=newGame(1903)
  for(let i=1;i<=5;i++){
    advance(s)
    if(i===2)harvest(s,2)
  }
  s.barrels[3].name='The Sparrow'
  bookFruit(s,cherry,4)
  return s
}
function autumn(s){
  advance(s);takeFruit(s);advance(s);tasteFruit(s)
  return s
}
function sample(s,id=4){
  const w=beginNight(s.barrels[id-1],0,evening)
  assert.equal(markSource(w,s,slot),w)
  assert.ok(layDown(w,0,evening))
  return w
}

test('The tag follows a rename and partial sale. The market crop replaces the drawing of the reserved fruit.',()=>{
  const s=spring()
  const first=cellarTag(s)
  assert.equal(first.name,'The Sparrow')
  assert.equal(first.phase,'waiting')
  assert.equal(first.label,'Cherry Sunday')
  assert.equal(first.fruit,'Sour cherries')
  release(s,{4:10},'The Wing')
  s.barrels[3].name='Swallow'
  advance(s)
  assert.equal(cellarTag(reload(s)).name,'Swallow')
  assert.equal(cellarTag(s).phase,'ready')
  harvest(s,4)
  assert.equal(cellarTag(s).phase,'resting')
  assert.equal(cellarTag(s).fruit,'Wild raspberries')
  advance(s)
  const tag=cellarTag(s)
  assert.equal(tag.phase,'taste')
  assert.equal(tag.tasteDue,s.turn)
  assert.deepEqual(Object.keys(tag).sort(),['due','fruit','id','key','label','name','phase','tasteDue'])
  tasteFruit(s)
  assert.equal(cellarTag(reload(s)).phase,'memory')
  assert.equal(cellarTag(s).fruit,'Wild raspberries')
})

test('A new valid plan takes priority. Missing the harvest, moving the plan or letting it go leaves no phantom paper.',()=>{
  const s=autumn(spring()),w=sample(s)
  const tag=()=>cellarTag(s,w,slot,evening)
  assert.equal(tag().phase,'night')
  bookFruit(s,cherry,3)
  assert.equal(tag().id,3)
  assert.equal(tag().phase,'waiting')
  bookFruit(s,cherry,1)
  assert.equal(tag().id,1)
  while(s.turn<11)advance(s)
  assert.equal(tag().id,4)
  bookFruit(s,cherry,3)
  cancelFruit(s)
  assert.equal(tag().phase,'night')
  const p=spring()
  advance(p);harvest(p,3)
  assert.equal(cellarTag(p),null)
})

test('A replaced oak, fruit, lot or fill cannot inherit a plan, tasting or dawn. Draining leaves the separate sample intact.',()=>{
  for(const change of [b=>b.oakId=9,b=>b.fills++,b=>b.lot=44,b=>b.fruit='Golden plums']){
    const s=spring(),t=autumn(spring()),w=sample(t)
    change(s.barrels[3]);change(t.barrels[3])
    assert.equal(cellarTag(s),null)
    assert.equal(cellarTag(t,w,slot,evening),null)
  }
  const s=autumn(spring()),w=sample(s)
  drain(s,4)
  assert.equal(cellarTag(s,w,slot,evening),null)
  advance(s);brew(s,[4],0)
  assert.equal(cellarTag(s,w,slot,w.waiting.due),null)
  assert.ok(drawDawn(w,w.waiting.due))
})

test('Older, unrelated, pre-fruit or unscoped samples never claim the current fill',()=>{
  const s=spring(),early=sample(s)
  autumn(s)
  const w=sample(s)
  const older=beginNight(s.barrels[3],4,evening)
  layDown(older,1,evening)
  markSource(older,s,slot)
  assert.equal(older.source,undefined)
  for(const other of [early,sample(s,1),older,null,
    ...[{seed:45},{slot:null},{key:'4/2/-'},{id:1}].map(a=>({...w,source:{...w.source,...a}}))]){
    assert.equal(cellarTag(s,other,slot,evening).phase,'memory')
  }
  assert.equal(cellarTag(s,w,'coolship-second-farm',evening).phase,'memory')
  assert.equal(cellarTag(s,w,undefined,evening).phase,'memory')
})

test('Another game year can change the taste and name without moving the night sample to a new brewery',()=>{
  const s=autumn(spring()),w=sample(s)
  const seed=s.seed
  for(let i=0;i<4;i++)advance(s)
  s.barrels[3].name='Long Winter'
  release(s,{4:10},'One more case')
  const aged=reload(s)
  assert.equal(aged.seed,seed)
  assert.notDeepEqual(aged.barrels[3].profile,w.origin.profile)
  const tag=cellarTag(aged,w,slot,evening)
  assert.equal(tag.phase,'night')
  assert.equal(tag.name,'Long Winter')
  assert.equal(w.batch,'The Sparrow')
  assert.equal(cellarTag(aged,w,slot,w.waiting.due).phase,'dawn')
  assert.equal(cellarTag({...aged,seed:seed+1},w,slot,evening).phase,'memory')
})

test('The saved night cask survives a missed week, fires at local five and leaves the brewery untouched',()=>{
  const s=autumn(spring()),initial=JSON.stringify(s)
  const db={getItem(){return this.text},setItem(_,text){this.text=text}}
  let w=sample(s)
  for(let i=1;i<=3;i++){
    const due=w.waiting.due
    assert.equal(new Date(due).getHours(),5)
    assert.ok(storeBook(db,readBook(db),w))
    w=readBook(db).active
    const snapshot=JSON.stringify(w)
    const tag=now=>cellarTag(reload(s),w,slot,now)
    assert.equal(tag(due-1).nightDue,due)
    assert.equal(tag(due-1).phase,'night')
    assert.equal(tag(due).phase,'dawn')
    const late=due+7*86400000
    assert.equal(tag(late).phase,'dawn')
    assert.equal(JSON.stringify(w),snapshot)
    assert.ok(drawDawn(w,late))
    assert.equal(w.vat.step,i)
    assert.equal(tag(late).phase,'dawn')
    w.reading=false
    assert.equal(tag(late).phase,'dawn')
    if(i<3)assert.ok(layDown(w,0,late))
    else assert.ok(seal(w,'April',late))
  }
  assert.ok(storeBook(db,readBook(db),w))
  assert.equal(cellarTag(s,readBook(db).active,slot,evening).phase,'memory')
  assert.equal(JSON.stringify(s),initial)
})

test('Missing or damaged optional notes cannot put a broken tag on the rack',()=>{
  for(const s of [null,{},newGame(),{...spring(),orchardPromise:{target:{}}}]){
    assert.equal(cellarTag(s),null)
  }
  const s=autumn(spring())
  delete s.orchardMemory.after
  assert.equal(cellarTag(s),null)
})
