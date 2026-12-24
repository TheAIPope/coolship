import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,advance,drain} from './sim.js'
import {beginNight,drawDawn,seal,status,layDown,predict,nextDawn,inviteFruit,familyReply,readBook,storeBook,bookKey,validNight} from './night-watch.js'

function storage(){
  const map=new Map()
  return {getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)}
}
const start=+new Date(2026,11,19,22)
function cycle(w,choice,time,delay=0){
  assert.ok(layDown(w,choice,time))
  const due=w.waiting.due
  assert.equal(new Set(w.waiting.scents).size,2)
  assert.equal(status(w,due-1),'resting')
  assert.equal(status(w,due),'ready')
  assert.equal(drawDawn(w,due-1),false)
  assert.ok(drawDawn(w,due+delay))
  assert.equal(drawDawn(w,due+delay),false)
  return due+delay
}
function bottle(b){
  const w=beginNight(b,252,start)
  let t=start
  for(const i of [0,1,0])t=cycle(w,i,t)
  assert.ok(seal(w,'Morning star',t))
  return w
}
test('5 AM is local, strictly later and never runs a second night unattended',()=>{
  for(const d of [new Date(2026,2,7,23),new Date(2026,9,24,23),new Date(2026,1,28,5),new Date(2026,11,31,23)]){
    const due=new Date(nextDawn(+d))
    assert.equal(due.getHours(),5)
    assert.equal(due.getMinutes(),0)
    assert.equal(+due,+new Date(d.getFullYear(),d.getMonth(),d.getDate()+1,5))
    assert.equal(nextDawn(+due-1),+due)
    assert.ok(nextDawn(+due)>+due)
  }
  const g=newGame(8),before=JSON.stringify(g)
  const w=beginNight(g.barrels[3],2,start)
  cycle(w,1,start,14*86400000)
  assert.equal(w.vat.step,1)
  assert.equal(status(w,nextDawn(start)+30*86400000),'choose')
  assert.equal(JSON.stringify(g),before)
})
test('An independent tasting survives a name change, an emptied parent cask, stale tabs and reloads',()=>{
  const g=newGame(7),b=g.barrels[0],db=storage()
  b.name='Wood & <summer>'
  b.chalk=[[2,3,5,6]]
  const w=beginNight(b,314,start),book=readBook(db)
  assert.ok(layDown(w,0,start))
  assert.equal(predict(w,0,start-1),false)
  assert.ok(predict(w,0,start))
  const t=w.waiting.due
  assert.equal(predict(w,1,t),false)
  storeBook(db,book,w)
  assert.equal(storeBook(db,book,w),null)
  b.chalk[0][0]=92
  drain(g,1);advance(g)
  const saved=readBook(db).active
  assert.ok(drawDawn(saved,t))
  assert.equal(saved.batch,'Wood & <summer>')
  assert.equal(saved.mark[0][0],2)
  assert.equal(saved.reveals[0].guess,w.waiting.scents[0])
  assert.equal(g.barrels[0].liters,0)
})
test('A letter unlocks pears in time for a second sample begun immediately after the first bottling',()=>{
  const g=newGame(8),b=g.barrels[2],db=storage()
  const first=bottle(b)
  const t=first.sealed
  const due=nextDawn(t)
  assert.equal(familyReply(first,due-1).memory,undefined)
  assert.ok(familyReply(first,due).memory)
  assert.ok(storeBook(db,readBook(db),first))
  const book=readBook(db)
  const w=beginNight(b,99,t)
  assert.equal(inviteFruit(book,w,t),false)
  assert.equal(layDown(w,2,t),false)
  cycle(w,1,t)
  assert.equal(layDown(w,2,due),false)
  assert.equal(inviteFruit(book,w,due-1),false)
  assert.ok(inviteFruit(book,w,due))
  assert.ok(layDown(w,2,due))
  assert.ok(storeBook(db,book,w))
  const fresh=readBook(db),sample=fresh.active
  assert.equal(sample.waiting.choice,2)
  assert.equal(sample.vat.pearGift,true)
  assert.ok(drawDawn(sample,nextDawn(due)))
  assert.equal(sample.vat.fruit,'Orchard pears')
  assert.equal(layDown(sample,2,nextDawn(due)),false)
  const end=cycle(sample,0,nextDawn(due))
  assert.equal(seal(sample,'  ',end),false)
  assert.ok(seal(sample,'Second summer',end))
  assert.ok(storeBook(db,fresh,sample))
  assert.deepEqual(readBook(db).shelf.map(w=>w.label),['Second summer','Morning star'])
})
test('A broken night record cannot strand the main game or discard previous bottles',()=>{
  const db=storage()
  const w=bottle(newGame(2).barrels[0])
  const bad=structuredClone(w)
  bad.vat.choices[0]=22
  assert.equal(validNight(bad),false)
  db.setItem(bookKey,JSON.stringify({rev:2,active:bad,shelf:[null,w]}))
  assert.equal(readBook(db).active,null)
  assert.equal(readBook(db).shelf.length,1)
  db.setItem(bookKey,'{')
  assert.equal(readBook(db).count,0)
})
