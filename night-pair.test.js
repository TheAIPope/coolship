import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame} from './sim.js'
import {mature,notes} from './night-oak.js'
import {beginNight,layDown,drawDawn,predict,nextDawn,seal,readBook,storeBook,bookKey,validNight} from './night-watch.js'
import {pairOptions,startPair,pairDifference} from './night-pair.js'

const evening=+new Date(2026,11,19,22)
const copy=w=>JSON.parse(JSON.stringify(w))
function cellar(){
  const data=new Map()
  return {getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)}
}
function bottle(recipe=[0,1,0],seed=1,crop){
  const b=newGame(seed).barrels[3]
  if(crop)b.fruit=crop
  b.chalk=[[10,15,21,29]]
  const w=beginNight(b,seed,evening)
  const start=copy(w.vat)
  assert.notEqual(w.origin.profile,w.vat.profile)
  let now=evening
  for(const [i,c] of recipe.entries()){
    if(i===1&&c===2)w.vat.pearGift=true
    assert.ok(layDown(w,c,now))
    now=w.waiting.due
    assert.ok(drawDawn(w,now))
  }
  assert.ok(seal(w,'The first snow',now))
  assert.deepEqual(w.origin,start)
  return copy(w)
}

test('One choice changes. The age, yeast, starting beer and remaining decisions stay put',()=>{
  for(const oak of [0,1])for(const fruit of [0,1,2])for(const blend of [0,1]){
    const b=bottle([oak,fruit,blend])
    const saved=copy(b)
    const menu=pairOptions(b,true)
    assert.equal(menu.length,4)
    for(const pick of menu){
      const w=startPair(b,pick,b.sealed,true)
      assert.equal(w.pair.legacy,false)
      assert.equal(w.pair.previous,b.reveals[pick.stage].action)
      assert.notEqual(w.pair.name,w.pair.previous)
      assert.equal(w.waiting.due,nextDawn(b.sealed))
      assert.equal(pairDifference(w),'')
      assert.equal(drawDawn(w,w.waiting.due-1),false)
      assert.ok(drawDawn(w,w.waiting.due))
      const choices=b.vat.choices.slice()
      choices[pick.stage]=pick.choice
      const expected=choices.reduce(mature,{...b.origin,pearGift:true})
      assert.deepEqual(w.vat,expected)
      assert.equal(w.reveals.length,1)
      assert.equal(w.reveals[0].before,notes(b.vat))
      assert.equal(w.reveals[0].after,notes(expected))
      assert.ok(pairDifference(w))
      assert.equal(layDown(w,0,b.sealed),false)
      assert.notEqual(w.mark[0],b.mark[0])
      assert.notEqual(w.pair.mark[0],b.mark[0])
      assert.notEqual(w.pair.profile,b.vat.profile)
    }
    assert.deepEqual(b,saved)
  }
})

test('Only unlocked choices may be laid down. A pear bottle remembers its orchard',()=>{
  const b=bottle()
  assert.equal(pairOptions(b).length,3)
  const pear=pairOptions(b,true).find(o=>o.choice===2)
  assert.equal(startPair(b,pear,b.sealed),null)
  assert.equal(startPair(b,{stage:1,choice:1},b.sealed),null)
  assert.equal(startPair(b,{stage:2,choice:2},b.sealed,true),null)
  assert.equal(startPair(b,pear,NaN,true),null)
  const w=startPair(b,pear,b.sealed,true)
  const due=w.waiting.due
  drawDawn(w,due)
  assert.equal(w.vat.fruit,'Orchard pears')
  seal(w,'Autumn',due)
  assert.equal(pairOptions(w).length,4)
  const second=startPair(w,pairOptions(w)[0],due)
  drawDawn(second,second.waiting.due)
  assert.equal(second.vat.choices[1],2)
  assert.equal(second.pair.label,'Autumn')
  for(const key of ['pair','origin','vat','waiting','reveals'])assert.ok(!(key in second.pair))
})

test('A pear blend with a red first crop keeps its original colour in the left glass',()=>{
  for(const crop of ['Wild raspberries','Sour cherries']){
    const b=bottle([1,2,1],1,crop)
    assert.equal(b.vat.fruit,'Orchard pears')
    const w=startPair(b,pairOptions(b)[0],b.sealed)
    assert.equal(w.pair.fruit,crop)
  }
})

test('The same two glasses survive reload, a late return, a preference, sealing and stale tabs',()=>{
  const b=bottle(),db=cellar()
  assert.ok(storeBook(db,readBook(db),b))
  const book=readBook(db)
  const [first,other]=pairOptions(b)
  const w=startPair(b,first,b.sealed)
  const rival=startPair(b,other,b.sealed)
  const {due,scents,trial}=w.waiting
  assert.equal(new Set(scents).size,2)
  const right=scents.indexOf(notes(trial).split(' and ').at(-1))
  assert.ok(predict(w,right,b.sealed))
  assert.ok(storeBook(db,book,w))
  assert.equal(storeBook(db,book,rival),null)
  assert.equal(storeBook(db,readBook(db),rival),null)
  const morning=readBook(db)
  const s=morning.active
  assert.equal(predict(s,1-right,due),false)
  const late=due+10*86400000
  assert.ok(drawDawn(s,late))
  assert.equal(s.reveals[0].matched,true)
  assert.deepEqual(s.vat,copy(trial))
  assert.equal(drawDawn(s,late),false)
  s.favorite='old'
  assert.ok(storeBook(db,morning,s))
  const back=readBook(db)
  assert.ok(back.active.reading)
  assert.ok(seal(back.active,'First light',late))
  assert.ok(storeBook(db,back,back.active))
  const archive=readBook(db)
  assert.equal(archive.active,null)
  assert.equal(archive.shelf[0].favorite,'old')
  assert.equal(pairDifference(archive.shelf[0]),pairDifference(s))
  assert.deepEqual(archive.shelf[1],b)
  assert.equal(storeBook(db,archive,back.active),null)
  assert.equal(readBook(db).count,2)
})

test('Legacy bottles with partial notes get one extra season from the finished glass',()=>{
  const b=bottle([0,0,1])
  delete b.origin
  for(const rows of [undefined,[],[null,b.reveals[0]],b.reveals.slice(0,2)]){
    const db=cellar()
    db.setItem(bookKey,JSON.stringify({rev:4,shelf:[{...b,reveals:rows}]}))
    const old=readBook(db).shelf[0]
    assert.equal(old.reveals.length,rows?.filter(Boolean).length??0)
    const saved=copy(old)
    assert.equal(pairOptions(old).length,2)
    assert.equal(pairOptions(old,true).length,3)
    for(const pick of pairOptions(old,true)){
      const w=startPair(old,pick,b.sealed,true)
      assert.equal(w.origin,undefined)
      assert.equal(w.pair.legacy,true)
      assert.equal(w.pair.notes,notes(old.vat))
      assert.deepEqual(w.vat,old.vat)
      assert.ok(validNight(w))
      assert.ok(drawDawn(w,w.waiting.due))
      assert.equal(w.vat.age,b.vat.age+1)
      assert.equal(w.reveals.length,1)
      assert.equal(w.reveals[0].action,pick.name)
      assert.equal(w.reveals[0].before,notes(b.vat))
      assert.ok(pairDifference(w))
      assert.ok(validNight(w))
    }
    assert.deepEqual(old,saved)
  }
})

test('An active cask begun before the update keeps its place. A broken comparison cannot erase a bottle',()=>{
  const b=bottle(),db=cellar()
  const original=beginNight(newGame(2).barrels[2],2,b.sealed)
  delete original.origin
  layDown(original,1,b.sealed)
  db.setItem(bookKey,JSON.stringify({rev:8,active:original,shelf:[b]}))
  const w=startPair(b,pairOptions(b)[0],b.sealed)
  assert.equal(storeBook(db,readBook(db),w),null)
  assert.deepEqual(readBook(db).active,copy(original))
  w.waiting.trial.profile.pop()
  assert.equal(validNight(w),false)
  db.setItem(bookKey,JSON.stringify({rev:9,active:w,shelf:[b]}))
  assert.equal(readBook(db).active,null)
  assert.deepEqual(readBook(db).shelf,[b])
})

test('Flavour comparisons emphasize the biggest differences and acknowledge close matches',()=>{
  const b=bottle(),w=startPair(b,pairOptions(b)[0],b.sealed)
  drawDawn(w,w.waiting.due)
  w.pair.profile=w.vat.profile.slice()
  w.pair.profile[1]+=1
  assert.match(pairDifference(w),/close match/)
  w.pair.profile[0]-=12
  w.pair.profile[4]+=7
  w.pair.profile[6]-=4
  assert.equal(pairDifference(w),'More bite, less sweetness.')
})
