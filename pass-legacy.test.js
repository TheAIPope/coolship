import test from 'node:test'
import assert from 'node:assert/strict'
import {newGame,advance,apprentice,legacy,succeed,sample,brew,release,restore,extend,layDown} from './sim.js'
import {assign,switchTo,spend} from './house.js'
import {promise,pending,unseal} from './bequests.js'
import {order,deliver} from './regular.js'
import {play} from './rack-players.mjs'
import {book} from './rack-shift.js'
import {newPass,playPass} from './pass-game.js'
import {passContext,sealPass,activePass,pendingPass} from './pass-legacy.js'

const reload=s=>restore(JSON.parse(JSON.stringify(s)))
const years=(s,t)=>{while(s.turn<t)advance(s)}
function unchanged(s,f){
  const before=structuredClone(s)
  assert.throws(f)
  assert.deepEqual(s,before)
}
function win(s,keep=false,round=0){
  const {id}=passContext(s)
  let g=newPass(round,id)
  function act(a){
    const next=playPass(g,a)
    assert.notEqual(g,next)
    g=next
  }
  act('c'+(id-1))
  act('key')
  const pair=(a,b)=>{
    for(const n of [a,b])act('c'+g.order.indexOf(n))
    act('serve')
  }
  const notes=t=>g.order.filter(n=>g.after[n]===t)
  const other=notes(g.shared).find(n=>n!==id)
  const [a,b]=notes(g.end)
  pair(notes(g.start)[0],keep?a:id)
  pair(other,b)
  assert.equal(g.won,true)
  assert.equal(g.kept,keep)
  return g
}
function teach(s,keep=false,round=0){
  return sealPass(s,passContext(s).stamp,win(s,keep,round))
}
function pour(s,scale=1){
  const d=order(s)
  const {a,b,n}=d.options.find(o=>d.sample(o.a,o.b,o.n,scale)?.close)
  const t={turn:s.turn,a,b,n,scale,index:0}
  const q=d.sample(a,b,n,scale),cash=s.cash
  const sale=deliver(s,t)
  assert.equal(sale.price,q.taste.price+q.bonus)
  assert.equal(s.cash,cash+sale.price)
  return sale
}

test('A vintage borrows a label, the leader and a favourite cask without taking the career’s keys',()=>{
  const s=newGame(67)
  assert.deepEqual([passContext(s).to,passContext(s).enrolled,passContext(s).oak],['Marie',false,'Old Chapel'])
  release(s,{1:20},'Market <Snow>')
  assert.equal(passContext(s).vintage,'Market <Snow>')
  pour(s)
  release(s,{3:20},'Fair Day')
  assert.equal(passContext(s).vintage,'Market <Snow>')
  s.barrels[3].name='Oak & Winter'
  assert.equal(passContext(s).oak,'Oak & Winter')
  s.barrels[1].heart=true
  const c=passContext(s)
  assert.equal(c.id,2)
  assert.equal(c.oak,s.barrels[1].batch)
  switchTo(s,1)
  assert.deepEqual(passContext(s),c)
  const before=structuredClone(s)
  unchanged(s,()=>teach(s))
  assert.deepEqual(s,before)
  apprentice(s,'Marie')
  const start=structuredClone(s)
  assert.match(teach(s,true,4),/Fresh eyes/)
  assert.equal(s.house.passLessons.length,1)
  assert.match(s.log[0],/Henri taught Marie/)
  delete s.house.passLessons
  s.log.shift()
  assert.deepEqual(s,start)
})

test('Wrong slot, new apprentice, oak swap, changed label, false win, replay and duplicate claim are refused',()=>{
  const s=newGame(49)
  apprentice(s,'Émile')
  s.barrels[0].name='Applewood'
  const {stamp}=passContext(s,'left'),g=win(s)
  unchanged(s,()=>sealPass(s,stamp,g,'right'))
  for(const bad of [null,{},newPass(),{...g,id:3},{...g,mark:0},{...g,kept:true},{...g,won:false},{...g,history:['key']}]){
    unchanged(s,()=>sealPass(s,stamp,bad,'left'))
  }
  for(const update of [
    a=>a.seed++,a=>a.family.generation++,a=>apprentice(a,'Marie'),
    a=>a.house.people[1].name='Changed',a=>a.barrels[0].oakId=10,
    a=>a.barrels[0].fills++,a=>release(a,{2:20},'New')
  ]){
    const a=reload(s)
    update(a)
    unchanged(a,()=>sealPass(a,stamp,g,'left'))
  }
  sealPass(s,stamp,g,'left')
  unchanged(s,()=>sealPass(s,stamp,g,'left'))
  apprentice(s,'Marie')
  unchanged(s,()=>teach(s,true))
  switchTo(s,2)
  assert.equal(activePass(s),null)
  assert.equal(passContext(s).taught.to,'Émile')
})

test('Familiar glass follows its apprentice, pays once on a successful sale and never scales up with the order',()=>{
  let s=newGame(17)
  apprentice(s,'Émile De Smet')
  teach(s)
  assert.equal(order(s).lesson,null)
  assert.equal(pendingPass(s).name,'Familiar glass')
  assert.equal(pour(s).adel.lesson,undefined)
  years(s,s.regular.due)
  pour(s)
  years(s,s.regular.due)
  s=reload(s)
  switchTo(s,1)
  assert.equal(activePass(s).name,'Familiar glass')
  const base=reload(s)
  delete base.house.passLessons
  for(const scale of [1,2])for(const index of [0,1,2]){
    const d=order(s,index),normal=order(base,index)
    for(const {a,b,n} of d.options){
      const quote=d.sample(a,b,n,scale),ref=normal.sample(a,b,n,scale)
      assert.equal(quote?.close,ref?.close)
      if(quote)assert.equal(quote.bonus-ref.bonus,quote.close?60:0)
    }
  }
  const miss=order(s).options.find(o=>!order(s).sample(o.a,o.b,o.n)?.close)
  assert.ok(miss)
  unchanged(s,()=>deliver(s,{...miss,index:0,turn:s.turn,scale:1,bonus:10000}))
  assert.equal(activePass(s).used,null)
  const now=s.turn,sale=pour(s,2)
  assert.equal(sale.adel.lesson.bonus,60)
  assert.equal(sale.adel.lesson.name,'Familiar glass')
  assert.equal(sale.adel.lesson.to,'Émile De Smet')
  s=reload(s)
  assert.equal(passContext(s).taught.used,now)
  assert.equal(activePass(s),null)
  unchanged(s,()=>teach(s))
  years(s,s.regular.due)
  assert.equal(pour(s).adel.lesson,undefined)
})

test('Fresh eyes finds a blend Adèle usually declines, with one Fr 20 payment and no counterfeit faithful premium',()=>{
  const s=newGame(12)
  apprentice(s,'Marie')
  switchTo(s,2)
  const base=structuredClone(s)
  teach(s,true)
  const o=order(s),before=order(base)
  let escape
  for(const {a,b,n,distance} of o.options){
    const q=o.sample(a,b,n),old=before.sample(a,b,n)
    assert.equal(q.close,distance<=Math.max(7.15,o.best.distance)+3)
    if(old.close)assert.equal(q.bonus,old.bonus+20)
    if(q.discovery){
      assert.equal(q.faithful,false)
      assert.equal(q.bonus,65)
      assert.equal(old.close,false)
      escape={a,b,n,turn:s.turn,scale:1,index:0}
    }
  }
  assert.ok(escape)
  unchanged(base,()=>deliver(base,escape))
  const r=deliver(s,escape)
  assert.equal(r.adel.lesson.name,'Fresh eyes')
  assert.equal(r.adel.lesson.bonus,20)
  assert.equal(r.adel.bonus,65)
  assert.equal(passContext(s).taught.used,0)
  assert.equal(activePass(s),null)
  unchanged(s,()=>teach(s,true))
})

test('An earned 15-year succession keeps letters, rack bookings, house lots, duties and the playable founder',()=>{
  for(const heir of ['Émile','Aline <De Smet>']){
    let s=newGame(8)
    apprentice(s,heir)
    sample(s,4)
    brew(s,[5,6],0)
    spend(s,0)
    release(s,{2:60,3:60},'A family reserve')
    layDown(s,{1:20,2:20,3:20},'Bottle room')
    years(s,8)
    sample(s,4)
    years(s,59)
    s.cash+=3000
    extend(s)
    book(s,play(0,'Plan with cart'))
    s.barrels[3].name='Spring below'
    assign(s,1,1)
    promise(s,4,2,1,'Our spring')
    switchTo(s,2)
    const before=structuredClone(s)
    teach(s,true)
    assert.equal(activePass(s),null)
    assert.equal(s.family.heir,heir)
    assert.equal(legacy(s).canPass,false)
    unchanged(s,()=>succeed(s))
    assert.deepEqual(s.house.people,before.house.people)
    assert.deepEqual(s.barrels,before.barrels)
    assert.deepEqual(s.family,before.family)
    assert.deepEqual(s.rackVisit,before.rackVisit)
    assert.equal(s.house.people.length,3)
    advance(s)
    assert.equal(legacy(s).canPass,true)
    const founder=structuredClone(s.house.people[0])
    succeed(s)
    s=reload(s)
    assert.equal(s.house.leader,heir==='Émile'?1:3)
    assert.equal(passContext(s).taught,null)
    assert.equal(activePass(s).name,'Fresh eyes')
    assert.equal(activePass(s).to,heir)
    assert.deepEqual(s.rackVisit,before.rackVisit)
    assert.deepEqual(s.lots,before.lots)
    assert.equal(s.house.people[1].duty,1)
    assert.equal(pending(s)[0].name,'Spring below')
    switchTo(s,0)
    assert.deepEqual(s.house.people[0],founder)
    assert.equal(activePass(s),null)
    switchTo(s,2)
    assert.equal(unseal(s,4).note.author,'Henri')
    switchTo(s,s.house.leader)
    assert.equal(pour(s).adel.lesson.bonus,20)
    apprentice(s,'Marie')
    teach(s)
    assert.equal(s.house.passLessons.length,2)
    assert.equal(passContext(s).taught.to,'Marie')
  }
})

test('Older restored saves can rehearse with an alternate heir without enrolment or new state',()=>{
  const s=newGame(5)
  delete s.house
  delete s.family
  delete s.currency
  const restored=reload(s)
  assert.equal(restored.house.leader,2)
  const before=structuredClone(restored)
  const c=passContext(restored)
  assert.equal(c.from,'Marie')
  assert.equal(c.to,'Émile')
  assert.equal(c.taught,null)
  assert.equal(activePass(restored),null)
  assert.equal(pendingPass(restored),null)
  unchanged(restored,()=>sealPass(restored,c.stamp,win(restored)))
  assert.deepEqual(restored,before)
})
