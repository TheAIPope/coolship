// TZ=America/New_York node heir-players.mjs 600
// Fixed decision rules on identical family releases. These comparisons
// exercise the game model. They cannot measure human enjoyment or retention.
import assert from 'node:assert/strict'
import {advance,brew,harvest,layDown,newGame,preview,release,restore,sideWork} from './sim.js'
import {compareMix} from './bottle-trial.js'
import {switchTo} from './house.js'
import {purchase} from './cooper.js'
import {serveSupper,supperMenu,trialSupper} from './second-order.js'
import {beginNight,layDown as rest,nextDawn,drawDawn} from './night-watch.js'
import {quoteCase,sellCase,settleCase} from './last-case.js'
import {heirOffer,heirTrial,sealHeir,heirState,finishHeir,heirMatch,heirDemo} from './heirloom.js'

const count=Number(process.argv[2]??20)
assert.ok(Number.isSafeInteger(count)&&count>0)
const copy=s=>JSON.parse(JSON.stringify(s))
const reload=s=>restore(copy(s))
const week=7*24*60*60*1000
const evenings=[
  new Date(2026,2,7,20),new Date(2026,2,28,22),new Date(2026,9,24,23),
  new Date(2026,9,31,18),new Date(2026,11,14,4,59,59),new Date(2026,11,14,5)
].map(Number)
const names=['Crow & Vine','À la cave','The Sparrow','A pear <1942>']
const counters={farms:0,legacy:0,supper:0,case:0,available:0,missing:0,oldOakAvailable:0,
  recipes:0,makerHenri:0,makerÉmile:0,makerMarie:0,weekLate:0,nightSamples:0,
  rebrews:0,newOaks:0,refusals:0,sharedSuccess:0}
const mixes=[0,1,2,3,4]
const pours=n=>Array(4-n).fill(1).concat(Array(n).fill(0))
const year=s=>{for(let i=0;i<4;i++)advance(s)}
const refused=(s,fn)=>{
  const before=JSON.stringify(s)
  assert.throws(fn)
  assert.equal(JSON.stringify(s),before,'A failed attempt touched a save')
  counters.refusals++
}

// Build both real routes. Vintages, maker, fruit, and how much of the old
// cask is still in the cellar vary independently of the chosen strategy.
function family(seed,now){
  let s=newGame(seed)
  const maker=seed%3
  const source=seed%4===0?'supper':'case'
  const name=names[Math.floor(seed/4)%names.length]
  brew(s,[5,6],Math.floor(seed/3)%3)
  release(s,{1:10,3:10},'The first glass')
  while(s.turn<4){
    advance(s)
    if(s.turn===2&&Math.floor(seed/6)%2)harvest(s,4)
  }
  switchTo(s,maker)
  if(source==='supper'){
    const menu=supperMenu(s)
    const path=menu.partners.find(p=>p.good)
    const extra=path.trials.find(menu.wins).extra
    serveSupper(s,trialSupper(s,path.b.id,extra).ticket,name)
    while(s.turn<s.releases[0].supper.due)advance(s)
  }else{
    const good=s.barrels.filter(b=>preview(s,{[b.id]:60}).score>=55)
    const from=good[Math.floor(seed/4)%good.length]
    let amounts={[from.id]:60}
    if(seed%4===2&&good.length>1){
      const other=good.find(b=>b!==from)
      const mix={[from.id]:40,[other.id]:20}
      if(preview(s,mix).score>=55)amounts=mix
    }
    layDown(s,amounts,name)
    year(s)
    const q=quoteCase(s,0)
    if(seed%10===1){
      const merchant=reload(s)
      const sale=sellCase(merchant,q.ticket,false,now-week)
      settleCase(merchant,sale.ticket,now)
      assert.equal(heirOffer(merchant),null,'The merchant took every bottle')
    }
    const sale=sellCase(s,q.ticket,true,now-week)
    assert.equal(heirOffer(s),null,'An uncollected order is still waiting')
    settleCase(s,sale.ticket,now)
  }
  const original=s.releases[0]
  if(seed%5===0){
    delete s.family
    delete s.house
    delete s.currency
    for(const r of s.releases)for(const b of r.sources)delete b.oakId
    counters.legacy++
  }
  s=reload(s)
  switchTo(s,(maker+1)%3)
  if(seed%7===0){
    // This sale drains the original oak. A duplicate label is still a
    // different release, even when a different relative signs it.
    const id=original.sources[0].id
    release(s,{[id]:s.barrels[id-1].liters},name)
  }
  counters[source]++
  counters.farms++
  return {s,source,name,maker:original.maker,profile:original.profile}
}

const goals=['echo','twist']
const table=goals.map(goal=>({goal,equalParts:0,allLeft:0,oldOak:0,followCue:0,compareAll:0,oppositeGoal:0}))
const spread=goals.map(goal=>({goal,...Object.fromEntries(mixes.map(n=>[n,0]))}))
const observed=goals.map(()=>new Set())
const journals=s=>s.house.people.map(p=>p.journal.join(' · '))
const savings=s=>({cash:s.cash,turn:s.turn,rep:s.rep,inventory:s.barrels,lots:s.lots,
  bill:s.lastCase,active:s.house.active,leader:s.house.leader,receipts:s.releases.map(r=>[r.price,r.bottles,r.rep])})
function recipes(s,o){
  const empty=heirTrial(s,o,[])
  assert.ok(!empty)
  return mixes.map(n=>{
    const t=heirTrial(s,o,pours(n))
    assert.deepEqual(t,heirTrial(s,o,pours(n).reverse()),'Order of pours changed a recipe')
    const check=preview(s,t.amounts)
    assert.deepEqual(t.profile,check.profile)
    assert.equal(t.fit,compareMix(s,o,t.amounts).fit,'Bench and tasting fit disagree')
    assert.equal(Object.values(t.amounts).reduce((a,b)=>a+b,0),40)
    assert.equal(t.amounts[o.left.id]??0,n*10)
    assert.equal(t.amounts[o.right.id]??0,(4-n)*10)
    assert.ok(t.fit>=0&&t.fit<=100)
    counters.recipes++
    return t
  })
}
function collect(waiting,o,when){
  const t=reload(waiting)
  const keep=structuredClone(savings(t))
  const before=journals(t)
  const ready=heirState(t,when)
  assert.equal(ready.phase,'ready')
  const done=finishHeir(t,o.key,when)
  assert.equal(done.phase,'done')
  assert.equal(heirState(t,when).phase,'done')
  assert.deepEqual(savings(t),keep,'The family sample changed a bill, stock or leader')
  const journal=journals(t)
  const elder=t.house.people.findIndex(p=>p.name===o.maker)
  assert.notEqual(journal[elder],before[elder])
  assert.notEqual(journal[done.heirId],before[done.heirId])
  refused(t,()=>finishHeir(t,o.key,when+week))
  assert.ok(!heirOffer(t),'Already signed note prompted a repeat')
  const receipt=t.releases[t.releases.length-done.sale]
  assert.equal(receipt.heirloom.heir,done.heir)
  assert.equal(receipt.heirloom.maker,done.maker)
  assert.equal(receipt.heirloom.number,o.number)
  return {done,t}
}
function changedCellar(waiting,o,n,seed){
  // Sell every litre of a required component, change the active character
  // and brew into the slot again. Even an identical oak cannot stand in
  // for a different fill when recalling a blend on the real bench.
  const t=reload(waiting)
  const record=t.heirloom
  const id=n?o.left.id:o.right.id
  switchTo(t,(t.house.active+1)%3)
  release(t,{[id]:t.barrels[id-1].liters},o.label)
  while(t.turn%4||t.cash<1300){
    if(!t.worked)sideWork(t)
    advance(t)
  }
  if(seed%2){
    purchase(t,id)
    counters.newOaks++
  }
  brew(t,[id],0)
  year(t)
  const {done,t:after}=collect(t,o,record.due+week)
  assert.deepEqual(done.trial,waiting.heirloom.trial)
  assert.ok(!heirMatch(after,done),'Replaced fill reached the bench')
  counters.rebrews++
}
function strategy(o,trials,idx,results){
  const row=table[idx],goal=goals[idx]
  const best=results[idx][0].best
  const variants=results[idx]
  const win=i=>Number(variants[i].success)
  assert.notEqual(best,results[1-idx][0].best,'Different goals need different measures')
  assert.ok(mixes.includes(best)&&win(best),'Goal cannot be reached')
  assert.ok(variants.some(r=>!r.success),'Every recipe wins')
  assert.ok(variants.every(r=>r.best===best))
  spread[idx][best]++
  const {index,up,target}=o.twist
  const known=o.left.number===o.number?4:o.right.number===o.number?0:null
  if(known!==null)row.oldOak+=win(known)
  row.equalParts+=win(2)
  row.allLeft+=win(4)
  // Follow the direction in the tasting clue, taking 3 of the more
  // promising sample and 1 of its partner. Keep the same rule on misses.
  const closer=goal==='twist'?
    (up?1:-1)*(o.left.profile[index]-o.right.profile[index])>0:trials[4].fit>trials[0].fit
  row.followCue+=win(closer?3:1)
  const distance=n=>goal==='echo'?100-trials[n].fit:Math.abs(trials[n].profile[index]-target)
  const candidates=goal==='echo'?mixes:[1,2,3]
  const pick=candidates.reduce((a,b)=>distance(a)<=distance(b)?a:b)
  row.compareAll+=win(pick)
  row.oppositeGoal+=win(results[1-idx][0].best)
  observed[idx].add(variants.map(r=>Number(r.success)).join(''))
}
function play(seed){
  const now=evenings[seed%evenings.length]
  const {s,source,name,maker,profile}=family(seed,now)
  const saved=JSON.stringify(s)
  const o=heirOffer(s)
  if(!o){counters.missing++;return}
  assert.equal(o.source,source)
  assert.equal(o.maker,maker)
  assert.equal(o.label,name)
  assert.deepEqual(o.profile,profile)
  assert.ok(o.heirs.length&&o.heirs.every(h=>h.name!==maker))
  counters.available++
  if(seed%15===0){
    const old=reload(s)
    advance(old)
    refused(old,()=>sealHeir(old,o.key,o.heirs[0].id,'echo',pours(2),now))
    refused(s,()=>sealHeir(s,o.key,o.makerId,'twist',pours(2),now))
  }
  counters['maker'+maker]++
  if(o.left.number===o.number||o.right.number===o.number)counters.oldOakAvailable++
  const trials=recipes(s,o)
  const heir=o.heirs[Math.floor(seed/3)%o.heirs.length]
  const night=beginNight(s.barrels[o.left.id-1],seed,now)
  rest(night,seed%2,now)
  const frozen=JSON.stringify(night)
  const checks=goals.map((goal,idx)=>mixes.map(n=>{
    const t=reload(s)
    const r=sealHeir(t,o.key,heir.id,goal,pours(n),now)
    assert.equal(r.heirId,heir.id)
    assert.equal(r.phase,'waiting')
    assert.equal(r.due,nextDawn(now))
    assert.equal(new Date(r.due).getHours(),5)
    assert.equal(r.due,night.waiting.due)
    assert.equal(r.label,name)
    assert.equal(heirState(t,r.due-1).phase,'waiting')
    assert.deepEqual(r.trial,trials[n])
    assert.deepEqual(savings(t),savings(s))
    if(n===(seed+idx)%5){
      refused(t,()=>finishHeir(t,r.key,r.due-1))
      refused(t,()=>sealHeir(t,o.key,heir.id,goal,pours(n),now))
      const {done,t:a}=collect(t,o,r.due)
      const {done:later,t:b}=collect(t,o,r.due+week)
      assert.equal(done.success,later.success)
      assert.deepEqual(done.trial,later.trial)
      assert.deepEqual(a.house,b.house)
      assert.equal(done.xp,done.success?2:1)
      assert.deepEqual(heirMatch(a,done),trials[n].amounts)
      assert.deepEqual(heirMatch(b,later),trials[n].amounts)
      counters.weekLate++
      if(idx===1&&seed%9===0)changedCellar(t,o,n,seed)
    }
    return r
  }))
  if(mixes.some(n=>checks.every(list=>list[n].success)))counters.sharedSuccess++
  goals.forEach((_,idx)=>strategy(o,trials,idx,checks))
  assert.equal(JSON.stringify(s),saved)
  assert.equal(JSON.stringify(night),frozen)
  assert.ok(drawDawn(night,night.waiting.due+week))
  counters.nightSamples++
}
function rehearsal(){
  const base=heirDemo(),o=heirOffer(base)
  const rows=[]
  for(const heir of o.heirs)for(const goal of goals)for(const n of mixes){
    const s=reload(base)
    const record=sealHeir(s,o.key,heir.id,goal,pours(n),evenings[0])
    const {done}=collect(s,o,record.due)
    if(done.success)rows.push({heir:heir.name,goal,left:n,fit:done.trial.fit,xp:done.xp})
  }
  assert.deepEqual(base,heirDemo())
  console.table(rows)
}
for(let i=1;i<=count;i++){
  try{play(i)}catch(e){console.error('Seed',i);throw e}
}
rehearsal()
assert.equal(counters.available,count,'Missing eligible lesson')
assert.equal(counters.sharedSuccess,0,'A single recipe fits both promises')
assert.ok(table.every(r=>r.compareAll===count&&r.oppositeGoal===0))
console.table(counters)
console.table(table)
console.table(spread)
console.log('Winning recipes by left pours 0 through 4',observed.map(o=>[...o]))
