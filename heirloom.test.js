import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,brew,newGame,release,restore,preview} from './sim.js'
import {beginNight,drawDawn,layDown as startNight,nextDawn} from './night-watch.js'
import {promise} from './bequests.js'
import {compareMix} from './bottle-trial.js'
import {switchTo} from './house.js'
import {birthdayCellar} from './last-case-demo.js'
import {quoteCase,sellCase,settleCase} from './last-case.js'
import {serveSupper,supperMenu,trialSupper} from './second-order.js'
import {heirDemo,heirOffer,heirTrial,heirGoal,heirState,sealHeir,finishHeir,heirMatch} from './heirloom.js'

const copy=s=>JSON.parse(JSON.stringify(s))
const reload=s=>restore(copy(s))
const pours=n=>Array(n).fill(0).concat(Array(4-n).fill(1))
const evening=+new Date(2026,2,7,22)
const week=7*86400000
function refuse(s,fn){
  const before=copy(s)
  assert.throws(fn)
  assert.deepEqual(s,before)
}
function seal(s,goal='twist',n=2,now=evening){
  const o=heirOffer(s)
  return sealHeir(s,o.key,2,goal,pours(n),now)
}
function sign(s,goal,n){
  const r=seal(s,goal,n)
  return finishHeir(s,r.key,r.due)
}
function supper(){
  const s=newGame(7)
  release(s,{1:10,2:20},'Original')
  advance(s)
  switchTo(s,2)
  const m=supperMenu(s),p=m.partners.find(p=>p.good)
  const {ticket}=trialSupper(s,p.b.id,p.trials.find(m.wins).extra)
  serveSupper(s,ticket,'The Nest')
  return s
}

test('Only a bottle Louise took home can become a family signature',()=>{
  assert.equal(heirOffer(newGame(33)),null)
  for(const hold of [true,false]){
    const s=birthdayCellar()
    assert.equal(heirOffer(s),null)
    const q=quoteCase(s,1),r=sellCase(s,q.ticket,hold,evening)
    assert.equal(heirOffer(s),null)
    settleCase(s,r.ticket,r.due)
    const o=heirOffer(s)
    if(!hold){assert.equal(o,null);continue}
    assert.equal(o.label,'Red Bell')
    assert.equal(o.number,4)
    assert.equal(o.year,1901)
    assert.equal(o.maker,'Henri')
    assert.equal(o.makerId,0)
    assert.equal(o.fruit,'Sour cherries')
    assert.deepEqual(o.heirs,[{id:1,name:'Émile'},{id:2,name:'Marie'}])
    assert.deepEqual(o.profile,s.releases[0].profile)
    s.guidance='skill'
    assert.equal(heirOffer(s),null)
  }
})

test('A supper from a pre-cooper family works once the guest has returned',()=>{
  const s=supper()
  assert.equal(heirOffer(s),null)
  advance(s)
  for(const source of s.releases[0].sources)delete source.oakId
  delete s.family
  delete s.house
  delete s.currency
  const legacy=reload(s),o=heirOffer(legacy)
  assert.equal(o.source,'supper')
  assert.equal(o.label,'The Nest')
  assert.equal(o.maker,'Marie')
  assert.equal(o.dish,legacy.releases[0].supper.dish)
  assert.ok(o.heirs.every(p=>p.id!==2))
  const r=sealHeir(legacy,o.key,1,'echo',pours(o.echo),evening)
  assert.ok(finishHeir(legacy,r.key,r.due).success)
  assert.equal(heirOffer(legacy),null)
  for(const field of ['sources','maker','name','profile']){
    const missing=reload(s)
    delete missing.releases[0][field]
    assert.equal(heirOffer(missing),null)
  }
})

test('Echo and twist make different recipes. Each preview mirrors the real bench without drawing beer',()=>{
  const s=heirDemo(),before=copy(s),o=heirOffer(s)
  assert.equal(heirTrial(s,o,[]),null)
  assert.equal(heirTrial(s,o,[0,2]),null)
  assert.equal(heirTrial(s,o,[0,1,0,1,0]),null)
  assert.equal(heirGoal(o,'echo'),4)
  assert.equal(heirGoal(o,'twist'),2)
  assert.equal(o.twist.index,3)
  assert.equal(o.twist.up,true)
  assert.equal(o.left.number,4)
  assert.equal(o.right.number,1)
  for(let n=0;n<=4;n++){
    const t=heirTrial(s,o,pours(n)),real=preview(s,t.amounts)
    assert.deepEqual(t.profile,real.profile)
    assert.equal(t.score,real.score)
    assert.equal(t.notes,real.notes)
    assert.equal(t.style,real.style)
    assert.equal(t.fit,compareMix(s,o,t.amounts).fit)
    assert.equal(t.fit,[44,58,68,73,76][n])
    assert.deepEqual(t,heirTrial(s,o,pours(n).reverse()))
    assert.equal(sign(reload(s),'echo',n).success,n===4)
    assert.equal(sign(reload(s),'twist',n).success,n===2)
    assert.equal(t.profile[3]===o.twist.target,n===2)
  }
  assert.deepEqual(s,before)
  assert.deepEqual(s,heirDemo())
})

test('Every joint closest glass wins as an echo, and no echo can also win the twist',()=>{
  const s=heirDemo()
  // Two recipes round to the same bench rating but differ in quality.
  s.releases[0].profile[1]=58
  const o=heirOffer(s)
  assert.equal(heirGoal(o,'echo'),4)
  assert.equal(heirGoal(heirOffer(reload(s)),'echo'),4)
  for(let n=0;n<=4;n++){
    const echo=sign(reload(s),'echo',n)
    const twist=sign(reload(s),'twist',n)
    assert.equal(echo.success,n===3||n===4)
    if(echo.success)assert.equal(echo.trial.fit,77)
    assert.equal(twist.success,n===o.twist.best)
    assert.ok(!echo.success||!twist.success)
  }
})

test('A confirmation is tied to this stock, maker, release, time, and four honest pours',()=>{
  const s=heirDemo(),o=heirOffer(s)
  for(const change of [
    t=>switchTo(t,2),t=>t.turn++,t=>t.seed++,t=>t.barrels[3].liters-=10,
    t=>t.barrels[3].fills++,t=>t.barrels[3].profile[3]++,t=>t.releases[0].name='other',
    t=>t.releases[0].maker='Marie',t=>t.releases[0].louise.settled=null,t=>promise(t,4,2,1)
  ]){
    const t=reload(s)
    change(t)
    refuse(t,()=>sealHeir(t,o.key,2,'echo',pours(4),evening))
  }
  for(const [id,goal,list,time=evening] of [
    [0,'echo',pours(2)],['1','echo',pours(2)],[99,'echo',pours(2)],
    [1,'sell',pours(2)],[1,'echo',[0,1]],[1,'echo',[1,1,1,null]],
    [1,'echo',pours(2),Infinity],[1,'echo',pours(2),NaN],[1,'echo',pours(2),1e22]
  ])refuse(s,()=>sealHeir(s,o.key,id,goal,list,time))
  assert.equal(heirState(s),null)
})

test('Nothing advances the family tasting before local five. A missed week preserves both independent tastings',()=>{
  for(const now of [
    evening,+new Date(2026,2,28,23),+new Date(2026,9,24,21),
    +new Date(2026,9,31,23),+new Date(2026,11,22,4,59,59),+new Date(2026,11,22,5)
  ]){
    const s=heirDemo()
    const night=beginNight(s.barrels[0],19,now)
    startNight(night,1,now)
    const untouched=structuredClone(night)
    const r=seal(s,'echo',4,now)
    assert.equal(r.phase,'waiting')
    assert.equal(r.due,nextDawn(now))
    assert.equal(new Date(r.due).getHours(),5)
    assert.equal(night.waiting.due,r.due)
    assert.equal(heirOffer(s),null)
    refuse(s,()=>sealHeir(s,r.key,1,'twist',pours(3),now))
    const today=reload(s),later=reload(s)
    assert.equal(heirState(today,r.due-1).phase,'waiting')
    refuse(today,()=>finishHeir(today,r.key,r.due-1))
    refuse(today,()=>finishHeir(today,'other',r.due))
    assert.equal(heirState(today,r.due).phase,'ready')
    const a=finishHeir(today,r.key,r.due),b=finishHeir(later,r.key,r.due+week)
    assert.equal(a.phase,'done')
    assert.deepEqual(a,{...b,settled:a.settled})
    assert.deepEqual(today.house,later.house)
    assert.deepEqual(today.barrels,s.barrels)
    assert.equal(today.cash,s.cash)
    assert.equal(today.rep,s.rep)
    assert.deepEqual(today.lastCase,s.lastCase)
    assert.deepEqual(night,untouched)
    assert.ok(drawDawn(night,r.due+week))
    assert.equal(heirOffer(reload(today)),null)
    refuse(today,()=>finishHeir(today,r.key,r.due+week))
  }
})

test('A new release with the same label cannot steal the signatures or the tasting',()=>{
  const s=heirDemo(),r=seal(s)
  switchTo(s,1)
  release(s,{3:20},'Red Bell')
  advance(s)
  const t=reload(s)
  const done=finishHeir(t,r.key,r.due)
  assert.equal(done.xp,2)
  assert.equal(t.house.active,1)
  assert.equal(t.house.leader,0)
  assert.deepEqual(t.house.people[1],s.house.people[1])
  assert.equal(t.house.people[0].xp,s.house.people[0].xp)
  assert.equal(t.house.people[2].xp,s.house.people[2].xp+2)
  for(const p of [0,2])assert.match(t.house.people[p].journal.join(' '),/Red Bell/)
  assert.equal(t.releases[0].heirloom,undefined)
  assert.deepEqual(t.releases[1].heirloom,done)
  assert.deepEqual(heirTrial(t,done,done.pours),r.trial)
  assert.deepEqual(heirMatch(t,t.releases[1].heirloom),r.trial.amounts)
  for(const change of [
    p=>p.releases[1].maker='Marie',p=>p.releases[1].profile[0]++,p=>p.house.people[2].name='Other',
    p=>p.releases[1].louise.hold=false,p=>p.releases.splice(1,1)
  ]){
    const p=reload(s)
    change(p)
    refuse(p,()=>finishHeir(p,r.key,r.due))
  }
})

test('The book preserves its exact tasting while the bench refuses changed, replaced or reserved beer',()=>{
  const s=heirDemo(),r=seal(s)
  const t=reload(s)
  release(t,{4:160},'Last drop')
  brew(t,[4],0)
  for(let i=0;i<4;i++)advance(t)
  const done=finishHeir(t,r.key,r.due)
  assert.equal(heirMatch(t,done),null)
  assert.deepEqual(heirTrial(t,done,done.pours),r.trial)
  for(const change of [
    p=>p.barrels[3].fruit='',p=>p.barrels[0].oakId=99,p=>p.barrels[0].lot=777,
    p=>p.barrels[0].liters=10,p=>promise(p,4,1,1)
  ]){
    const p=reload(s)
    change(p)
    const old=finishHeir(p,r.key,r.due)
    assert.deepEqual(old.trial,r.trial)
    assert.equal(heirMatch(p,old),null)
  }
})

test('A single oak needs no second fill to return. A miss still teaches, and a master never goes over the XP cap',()=>{
  const s=heirDemo(),r=sign(s,'echo',4)
  promise(s,1,1,1)
  assert.deepEqual(heirMatch(s,r),{4:40})
  const miss=sign(heirDemo(),'echo',0)
  assert.equal(miss.success,false)
  assert.equal(miss.xp,1)
  const master=heirDemo()
  master.house.people[2].xp=38
  assert.equal(sign(master).xp,0)
  assert.equal(master.house.people[2].xp,38)
  assert.match(master.house.people[2].journal[0],/Red Bell/)
})
