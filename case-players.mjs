// TZ=America/New_York node case-players.mjs 600
// Fork one ready lot into two decisions. Each player resumes from a saved
// copy. These are scripted economic comparisons, not retention measurements.
import assert from 'node:assert/strict'
import {advance,brew,extend,harvest,layDown,newGame,openHouse,preview,release,restore,sideWork,storage,uncork} from './sim.js'
import {switchTo} from './house.js'
import {purchase} from './cooper.js'
import {invitation,serveSupper,supperMenu,trialSupper} from './second-order.js'
import {beginNight,layDown as planNight,nextDawn,drawDawn} from './night-watch.js'
import {caseState,quoteCase,sellCase,settleCase} from './last-case.js'
import {birthdayCellar} from './last-case-demo.js'

const count=Number(process.argv[2]??24)
assert.ok(Number.isSafeInteger(count)&&count>0)
const copy=s=>JSON.parse(JSON.stringify(s))
const reload=s=>restore(copy(s))
const week=7*24*60*60*1000
const clocks=[
  new Date(2026,2,7,21), new Date(2026,2,28,23), new Date(2026,9,24,21),
  new Date(2026,9,31,21), new Date(2026,11,14,4,59,59), new Date(2026,11,14,5)
].map(Number)
const stats={farms:0,legacy:0,sharedOak:0,otherOak:0,supper:0,reordered:0,refilled:0,duplicateOrEarly:0,
  nextDawn:0,sameAfterWeek:0,nightSamples:0,visitorThreshold:0,repCapped:0,casesBlockingRack:0,
  stillShortAtDawn:0,matchedLargeSaleRecoversCost:0,profitableNextSale:0}
const costs=[]
const names=['The Sparrow','Sundays & Rain','At the bend','One blue cup']
const year=s=>{for(let i=0;i<4;i++)advance(s)}
function rejected(s,fn){
  const before=JSON.stringify(s)
  assert.throws(fn)
  assert.equal(JSON.stringify(s),before,'Rejected visit changed stock, memory or income')
  stats.duplicateOrEarly++
}
function cellar(seed){
  const s=newGame(seed)
  brew(s,[5,6],seed%3)
  release(s,{1:10,3:10},'The Bell')
  while(s.turn<4){
    advance(s)
    if(s.turn===2&&seed%3)harvest(s,4)
  }
  if(seed%2){
    const m=supperMenu(s)
    const pair=m.partners.find(p=>p.good)
    const glass=pair.trials.find(m.wins)
    serveSupper(s,trialSupper(s,pair.b.id,glass.extra).ticket,'Under the eaves')
    stats.supper++
  }
  const guest=invitation(s).source
  const shared=b=>guest.sources.some(source=>source.id===b.id)
  const sound=s.barrels.filter(b=>preview(s,{[b.id]:50}).score>=55)
  const preferred=sound.filter(b=>shared(b)===(seed%4<2))
  const pool=preferred.length?preferred:sound
  const b=pool[seed%pool.length]
  layDown(s,{[b.id]:50+10*(seed%9)},names[seed%names.length])
  assert.equal(quoteCase(s,0),null,'Beer is not ready')
  year(s)
  if(seed%6===0){
    // Older vintages predate the cooper. They still load by the old number.
    delete s.family
    delete s.house
    delete s.currency
    for(const r of [...s.lots,...s.releases])for(const source of r.sources)delete source.oakId
    stats.legacy++
  }
  return reload(s)
}
function checkClock(s,q,hold,now){
  const record=sellCase(s,q.ticket,hold,now)
  assert.equal(record.hold,hold)
  assert.equal(record.label,q.lot.name)
  assert.equal(record.guestLabel,q.guest.name)
  assert.equal(record.due,nextDawn(now))
  assert.equal(new Date(record.due).getHours(),5)
  assert.equal(new Date(record.due).getMinutes(),0)
  assert.equal(caseState(s,now).phase,'waiting')
  assert.equal(caseState(s,record.due-1).phase,'waiting')
  assert.equal(caseState(s,record.due).phase,'ready')
  assert.equal(caseState(s,record.due+week).phase,'ready')
  rejected(s,()=>sellCase(s,q.ticket,hold,now))
  rejected(s,()=>settleCase(s,record.ticket,record.due-1))
  return record
}
function outcome(s,q,hold,now){
  const c=reload(s)
  const r=checkClock(c,q,hold,now)
  const payment=hold?q.now:q.full
  assert.equal(c.cash,s.cash+payment)
  assert.equal(c.rep,s.rep+q.lot.rep)
  assert.equal(c.releases[0].bottles,q.lot.bottles-(hold?6:0))
  assert.equal(c.releases[0].price,payment)
  assert.equal(c.releases.length,s.releases.length+1)
  assert.equal(storage(c).lots.length,0)
  assert.deepEqual(c.barrels,s.barrels)
  const cash=payment+(hold?q.thanks:0)
  const finish=when=>{
    const d=reload(c)
    settleCase(d,r.ticket,when)
    assert.equal(caseState(d,when).phase,'done')
    assert.equal(d.cash,s.cash+cash)
    assert.equal(d.rep,c.rep+(hold?q.rep:0))
    assert.equal(d.releases[0].bottles,q.lot.bottles)
    assert.equal(d.releases[0].price,cash)
    assert.deepEqual(d.barrels,s.barrels)
    assert.equal(d.releases.length,c.releases.length)
    rejected(d,()=>settleCase(d,r.ticket,when+week))
    return d
  }
  const onTime=finish(r.due),late=finish(r.due+week)
  assert.equal(late.cash,onTime.cash)
  assert.equal(late.rep,onTime.rep)
  assert.equal(late.lastCase.label,onTime.lastCase.label)
  stats.nextDawn++
  stats.sameAfterWeek++
  return {today:c,after:onTime}
}
function races(s,q,now){
  for(const change of [
    x=>advance(x),x=>openHouse(x,0),x=>{x.seed++},x=>{x.lots[0].name+=' II'}
  ]){
    const d=reload(s)
    change(d)
    rejected(d,()=>sellCase(d,q.ticket,true,now))
  }
  // A second indistinguishable bottle name still has its own stock.
  const d=reload(s)
  for(const id of [4,1,5,6])if(d.cash<1450)release(d,{[id]:d.barrels[id-1].liters},'The other buyer')
  extend(d)
  layDown(d,{2:50},q.lot.name)
  year(d)
  const a=quoteCase(d,0),b=quoteCase(d,1)
  assert.ok(a&&b)
  const r=sellCase(d,a.ticket,true,now)
  rejected(d,()=>sellCase(d,b.ticket,true,now))
  assert.equal(quoteCase(d,0),null)
  const first=d.releases[0]
  const second=uncork(d,0)
  openHouse(d,0)
  const value=d.cash
  settleCase(d,r.ticket,r.due)
  assert.equal(d.cash,value+a.thanks)
  assert.equal(d.releases[0].price,second.price)
  assert.equal(d.releases[0].bottles,second.bottles)
  assert.equal(d.releases[1].price,a.now+a.thanks)
  assert.equal(first.name,second.name)
  stats.reordered++
}
function swap(s,q,now){
  const d=reload(s)
  const r=sellCase(d,q.ticket,true,now)
  const slot=q.lot.sources[0].id
  switchTo(d,(d.house.active+1)%3)
  release(d,{[slot]:d.barrels[slot-1].liters},'Last glass')
  while(d.cash<1200||d.turn%4){if(!d.worked)sideWork(d);advance(d)}
  if(s.seed%2)purchase(d,slot)
  brew(d,[slot],0)
  year(d)
  assert.equal(caseState(d,now).phase,'waiting','A game season cannot ring the dawn bell')
  const before=JSON.stringify(d.barrels)
  const income=d.cash
  settleCase(d,r.ticket,r.due+week)
  assert.equal(d.cash,income+q.thanks)
  assert.equal(JSON.stringify(d.barrels),before)
  assert.equal(d.lastCase.number,q.number)
  stats.refilled++
}
function play(seed){
  const s=cellar(seed)
  const now=clocks[seed%clocks.length]
  const before=JSON.stringify(s)
  const q=quoteCase(s,0)
  assert.ok(q,'Missing valid lot '+seed)
  assert.equal(JSON.stringify(s),before)
  assert.equal(q.full,uncork(s,0).price)
  assert.equal(q.caseValue+q.now,q.full)
  assert.ok(q.thanks>=0&&q.thanks<q.caseValue)
  const connected=q.guest.sources.some(a=>q.lot.sources.some(b=>(a.oakId??a.id)===(b.oakId??b.id)))
  assert.equal(q.connection,connected)
  stats[connected?'sharedOak':'otherOak']++
  const w=beginNight(s.barrels[1],seed,now)
  assert.ok(planNight(w,0,now))
  const sell=outcome(s,q,false,now),hold=outcome(s,q,true,now)
  assert.equal(w.waiting.due,hold.today.lastCase.due)
  assert.ok(drawDawn(w,w.waiting.due+week))
  stats.nightSamples++
  const short=sell.after.cash-hold.after.cash
  costs.push(short)
  assert.ok(short>0)
  const rack=storage(s).nextCost
  if(sell.today.cash>=rack&&hold.today.cash<rack){
    stats.casesBlockingRack++
    if(hold.after.cash<rack)stats.stillShortAtDawn++
  }
  if([10,30,60,90,100].some(n=>sell.after.rep<n&&hold.after.rep>=n))stats.visitorThreshold++
  // Compare the same later public sale, letting reputation feed back into price.
  const prices=c=>preview(c,{1:80,2:80,3:80}).price
  const recover=prices(hold.after)-prices(sell.after)
  if(recover>=short)stats.matchedLargeSaleRecoversCost++
  if(recover>short)stats.profitableNextSale++
  if(seed%12===1)races(s,q,now)
  if(seed%9===0)swap(s,q,now)
  if(seed%10===0){
    const capped=reload(s)
    capped.rep=100
    const plan=quoteCase(capped,0)
    if(plan){
      const shared=outcome(capped,plan,true,now)
      assert.ok(shared.after.rep<=100)
      if(!plan.rep)stats.repCapped++
    }
  }
  assert.equal(JSON.stringify(s),before)
  stats.farms++
}
// The rehearsal presents two competing goals for one wagon. Check each
// ending by attempting the actual brew and then serving a second case.
function rehearsal(){
  const rows=[]
  const original=birthdayCellar()
  for(const index of [0,1])for(const hold of [false,true]){
    const s=reload(original)
    const q=quoteCase(s,index),other=quoteCase(s,1-index)
    const oldLot=copy(s.lots[1-index])
    const r=sellCase(s,q.ticket,hold,clocks[0])
    assert.equal(r.guestNumber,4)
    assert.equal(r.connection,r.label==='Red Bell')
    assert.deepEqual(s.lots,[oldLot])
    assert.equal(quoteCase(s,0),null)
    const now=s.cash
    const d=reload(s)
    const reply=settleCase(d,r.ticket,r.due+week)
    const cafe=!!reply.visitor
    assert.equal(cafe,d.rep>=10)
    assert.equal(cafe,hold&&r.connection)
    for(const farm of [s,d]){
      const branch=reload(farm)
      if(hold&&r.connection)assert.throws(()=>brew(branch,[5,6],1),/cash/)
      else{
        brew(branch,[5,6],1)
        assert.equal(branch.cash,farm.cash-600)
      }
    }
    rows.push({label:q.label,hold,now,dawn:d.cash,reputation:d.rep,cafe})
    assert.equal(quoteCase(d,0),null)
    year(d)
    const next=quoteCase(d,0)
    assert.equal(next.guestLabel,hold?q.label:q.guestLabel)
    assert.equal(next.label,other.label)
    assert.notEqual(next.ticket,other.ticket)
    assert.throws(()=>sellCase(d,other.ticket,true,reply.settled))
    const second=sellCase(d,next.ticket,true,reply.settled)
    assert.equal(caseState(d,reply.settled).phase,'waiting')
    assert.throws(()=>settleCase(d,r.ticket,second.due))
    settleCase(d,second.ticket,second.due)
    assert.equal(d.releases[1].price,r.now+r.thanks)
    assert.equal(d.releases[0].price,next.now+next.thanks)
    assert.equal(d.lots.length,0)
    assert.deepEqual(original,birthdayCellar(),'Practice must start afresh')
  }
  return rows
}

// Vary the vintage while keeping the same cash, reputation and recipe
// as the rehearsal. A familiar oak isn't necessarily the most valuable.
const strategies=['Sell all · best price','Hold six · best price','Hold six · shared oak','Hold six · other oak']
  .map(name=>({name,brewNow:0,cafe:0,both:0}))
function compareRacks(seed){
  const s=newGame(seed)
  extend(s)
  while(s.turn<2)advance(s)
  harvest(s,4)
  while(s.turn<6)advance(s)
  release(s,{4:20},'Cherry Sunday')
  layDown(s,{1:60},'Sunday Lace')
  layDown(s,{4:60},'Red Bell')
  while(s.turn<12)advance(s)
  s.cash=50
  s.rep=1
  const a=quoteCase(s,0),b=quoteCase(s,1)
  assert.ok(a&&!a.connection&&b.connection)
  const best=a.full>b.full?a:b
  for(const [i,q] of [best,best,b,a].entries()){
    const c=reload(s),r=sellCase(c,q.ticket,i!==0,clocks[seed%clocks.length])
    const canPay=c.cash>=600
    settleCase(c,r.ticket,r.due)
    const cafe=c.milestone>=10
    const scenario=strategies[i]
    if(canPay)scenario.brewNow++
    if(cafe)scenario.cafe++
    if(canPay&&cafe)scenario.both++
  }
}
for(let i=0;i<count;i++)play(i)
costs.sort((a,b)=>a-b)
console.table(stats)
console.log('Net Fr sacrificed for Louise (min, median, max)',costs[0],costs[Math.floor(count/2)],costs.at(-1))
console.table(rehearsal())
for(let i=0;i<count;i++)compareRacks(i)
console.log('Two-rack scenario outcomes across',count,'vintages')
console.table(strategies)
