import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,extend,layDown,newGame,openHouse,release,restore,uncork} from './sim.js'
import {switchTo} from './house.js'
import {invitation,serveSupper,supperMenu,trialSupper} from './second-order.js'
import {beginNight,layDown as planNight,nextDawn,drawDawn} from './night-watch.js'
import {caseState,quoteCase,sellCase,settleCase} from './last-case.js'

const mix={1:20,2:20,3:20}
const evening=+new Date(2026,2,7,22,10)
const year=s=>{for(let i=0;i<4;i++)advance(s)}
const reload=s=>restore(JSON.parse(JSON.stringify(s)))
const refuse=(s,f)=>{
  const before=structuredClone(s)
  assert.throws(f)
  assert.deepEqual(s,before)
}
function cellar(seed=6,two=false){
  const s=newGame(seed)
  release(s,{1:10,2:40},'The blue plate')
  if(two)extend(s)
  layDown(s,mix,'Last Dance')
  if(two)layDown(s,mix,'Last Dance')
  year(s)
  return s
}

test('Louise must have met the family, and waits until their bottles have conditioned',()=>{
  const s=newGame(6)
  assert.equal(caseState(s),null)
  assert.equal(quoteCase(s,0),null)
  layDown(s,mix,'Under the stairs')
  year(s)
  assert.equal(quoteCase(s,0),null)
  release(s,{1:30},'The old batch')
  assert.equal(quoteCase(s,0),null)
  advance(s)
  s.guidance='season'
  assert.equal(quoteCase(s,0),null)
  delete s.guidance
  const before=structuredClone(s)
  const q=quoteCase(s,0)
  assert.deepEqual(q.lot,uncork(s,0))
  assert.deepEqual(q.guest,invitation(s).source)
  assert.equal(q.label,'Under the stairs')
  assert.equal(q.guestLabel,'The old batch')
  assert.equal(q.year,1900)
  assert.equal(q.full,q.now+q.caseValue)
  assert.ok(q.thanks>0&&q.thanks<q.caseValue)
  assert.deepEqual(s,before)
  for(const slot of [undefined,1,-1,.5,'0'])assert.equal(quoteCase(s,slot),null)
})

test('A mixed vintage remembers the most prominent shared oak, even after it has moved',()=>{
  const s=cellar()
  const guest=s.releases[0],lot=s.lots[0]
  assert.equal(quoteCase(s,0).guestNumber,2)
  guest.sources[1].oakId=14
  lot.sources[0].oakId=14
  assert.equal(quoteCase(s,0).number,14)
  assert.equal(quoteCase(s,0).slot,1)
  lot.sources[0].oakId=8
  const q=quoteCase(s,0)
  assert.equal(q.guestNumber,14)
  assert.equal(q.number,8)
  assert.equal(q.connection,false)
  assert.equal(q.rep,1)
  delete guest.sources
  assert.equal(quoteCase(s,0).guestNumber,null)
  assert.equal(quoteCase(s,0).connection,false)
  delete lot.sources
  assert.equal(quoteCase(s,0),null)
})

test('The old cork stays fixed even when the second oak is the one we can offer',()=>{
  const s=cellar(6,true)
  for(const source of s.lots[0].sources)if(source.id===2)source.oakId=8
  const first=quoteCase(s,0),second=quoteCase(s,1)
  assert.deepEqual(first.guestNumbers,[2,1])
  assert.deepEqual(first.guestNumbers,second.guestNumbers)
  assert.equal(first.number,1)
  assert.equal(second.number,2)
  sellCase(s,first.ticket,true,evening)
  assert.deepEqual(caseState(reload(s)).guestNumbers,[2,1])
})

test('Pre-cooper bottles keep their oak number. A real supper takes priority over an ordinary sale',()=>{
  const s=cellar()
  for(const r of [...s.releases,...s.lots])for(const src of r.sources)delete src.oakId
  assert.equal(quoteCase(reload(s),0).number,2)
  const m=supperMenu(s),p=m.partners.find(b=>b.good)
  const t=trialSupper(s,p.b.id,p.trials.find(m.wins).extra)
  const sale=serveSupper(s,t.ticket,'One for the cook')
  assert.equal(quoteCase(s,0),null)
  advance(s)
  release(s,{2:10},'Newest')
  const q=quoteCase(s,0)
  assert.equal(q.guestLabel,sale.name)
  assert.equal(q.dish,sale.supper.dish)
  const r=sellCase(s,q.ticket,true,evening)
  assert.equal(r.dish,sale.supper.dish)
  assert.equal(r.guestNumber,q.guestNumber)
  assert.equal(r.number,q.number)
  assert.equal(invitation(s).source,sale)
})

test('One real batch, two outcomes. Neither choice draws raw beer, repeats a lesson or doubles a sale',()=>{
  const s=cellar()
  const q=quoteCase(s,0)
  const normal=reload(s)
  openHouse(normal,0)
  for(const hold of [false,true]){
    const t=reload(s)
    const r=sellCase(t,q.ticket,hold,evening)
    assert.equal(t.lots.length,0)
    assert.deepEqual(t.barrels,s.barrels)
    assert.deepEqual(t.house,normal.house)
    assert.deepEqual(t.family,normal.family)
    assert.equal(t.releases.length,normal.releases.length)
    const sale=t.releases[0]
    assert.equal(t.cash,s.cash+r.now)
    assert.equal(t.rep,normal.rep)
    assert.equal(sale.price,r.now)
    assert.equal(sale.bottles,r.bottles-(hold?6:0))
    assert.equal(sale.louise.hold,hold)
    assert.deepEqual(sale.sources,normal.releases[0].sources)
    assert.deepEqual(sale.amounts,mix)
    assert.equal(sale.louise.thanks,0)
    assert.equal(sale.bottled,0)
    const settled=settleCase(t,r.ticket,r.due)
    assert.equal(t.cash,s.cash+(hold?q.now+q.thanks:q.full))
    assert.equal(t.rep,normal.rep+(hold?q.rep:0))
    assert.equal(sale.price,t.cash-s.cash)
    assert.equal(sale.bottles,q.bottles)
    assert.equal(sale.louise.thanks,hold?q.thanks:0)
    assert.equal(sale.louise.settled,r.due)
    assert.equal(settled.hold,hold)
    assert.equal(t.releases.length,normal.releases.length)
    assert.deepEqual(t.house,normal.house)
    assert.deepEqual(t.barrels,s.barrels)
    assert.equal(caseState(reload(t),r.due+500).phase,'done')
    refuse(t,()=>settleCase(t,r.ticket,r.due+500))
    refuse(t,()=>openHouse(t,0))
  }
})

test('An old quote cannot sell a different batch with the same name or replace a visit',()=>{
  const s=cellar(21,true),q=quoteCase(s,0)
  for(const change of [
    t=>openHouse(t,0),
    t=>switchTo(t,1),
    t=>advance(t),
    t=>t.seed++,
    t=>t.cash--,
    t=>t.lots[0].sources[0].oakId=24,
    t=>t.releases[0].name='Another guest',
    t=>t.lots[0].name='A new label'
  ]){
    const t=reload(s)
    change(t)
    refuse(t,()=>sellCase(t,q.ticket,true,evening))
  }
  for(const [ticket,hold,when] of [[null,true,evening],[q.ticket,1,evening],[q.ticket,true,NaN]])
    refuse(s,()=>sellCase(s,ticket,hold,when))
  const r=sellCase(s,q.ticket,true,evening)
  refuse(s,()=>sellCase(s,q.ticket,false,evening))
  assert.equal(quoteCase(s,0),null)
  refuse(s,()=>settleCase(s,'other',r.due))
  refuse(s,()=>settleCase(s,r.ticket,r.due-1))
  settleCase(s,r.ticket,r.due)
  assert.equal(quoteCase(s,0),null)
  year(s)
  assert.ok(quoteCase(s,0))
  refuse(s,()=>sellCase(s,q.ticket,true,r.due))
})

test('Only one birthday a year. Next year she remembers what she took home',()=>{
  for(const hold of [true,false]){
    const s=cellar(31,true),q=quoteCase(s,0)
    const r=sellCase(s,q.ticket,hold,evening)
    settleCase(s,r.ticket,r.due)
    for(let i=0;i<4;i++){
      assert.equal(quoteCase(s,0),null)
      advance(s)
    }
    const visit=quoteCase(reload(s),0)
    assert.equal(visit.guestLabel,hold?'Last Dance':'The blue plate')
  }
})

test('Later normal sales remain possible. A duplicate name, another character and game years cannot redirect or hasten collection',()=>{
  const s=cellar(32,true),q=quoteCase(s,0)
  const r=sellCase(s,q.ticket,true,evening)
  openHouse(s,0)
  year(s)
  release(s,{3:10},r.label)
  switchTo(s,2)
  const t=reload(s)
  assert.equal(caseState(t,evening+10).phase,'waiting')
  const untouched=structuredClone(t.releases.slice(0,2))
  const before=t.cash
  settleCase(t,r.ticket,r.due+86400000*7)
  assert.equal(t.cash,before+r.thanks)
  assert.deepEqual(t.releases.slice(0,2),untouched)
  assert.equal(t.releases[2].bottles,r.bottles)
  assert.equal(t.releases[2].louise.thanks,r.thanks)
  assert.equal(t.releases[2].price,r.now+r.thanks)
  assert.equal(caseState({...t,seed:t.seed+1}),null)
})

test('The local clock crosses daylight saving and a missed week without moving the separate night cask',()=>{
  for(const start of [evening,+new Date(2026,2,28,21),+new Date(2026,9,31,22),
    +new Date(2026,11,15,4,59,59),+new Date(2026,11,15,5)]){
    const s=cellar()
    const w=beginNight(s.barrels[3],6,start)
    planNight(w,0,start)
    const snapshot=structuredClone(w)
    const q=quoteCase(s,0)
    const r=sellCase(s,q.ticket,true,start)
    assert.equal(r.due,nextDawn(start))
    assert.equal(new Date(r.due).getHours(),5)
    assert.equal(caseState(s,r.due-1).phase,'waiting')
    assert.equal(caseState(s,r.due).phase,'ready')
    const t=reload(s)
    const week=r.due+86400000*7
    assert.equal(caseState(t,week).phase,'ready')
    settleCase(t,r.ticket,week)
    settleCase(s,r.ticket,r.due)
    assert.equal(t.cash,s.cash)
    assert.equal(t.rep,s.rep)
    assert.deepEqual(w,snapshot)
    assert.ok(drawDawn(w,week))
  }
})

test('Only actual reputation gained can welcome a new visitor. Never award over 100',()=>{
  const s=cellar()
  const q=quoteCase(s,0)
  s.rep=8-q.lot.rep
  const r=sellCase(s,quoteCase(s,0).ticket,true,evening)
  assert.equal(s.rep,8)
  settleCase(s,r.ticket,r.due)
  assert.equal(s.milestone,10)
  assert.match(r.visitor,/café/)
  const t=cellar()
  t.rep=99-q.lot.rep
  const cap=quoteCase(t,0)
  assert.equal(cap.rep,1)
  const receipt=sellCase(t,cap.ticket,true,evening)
  t.rep=100
  assert.equal(caseState(t,receipt.due).rep,0)
  settleCase(t,receipt.ticket,receipt.due)
  assert.equal(t.rep,100)
  assert.equal(receipt.rep,0)
  assert.equal(receipt.visitor,undefined)
})
