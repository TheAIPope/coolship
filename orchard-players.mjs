// TZ=America/New_York node orchard-players.mjs 120
// Scripted strategies. Each strategy starts from the same seasonal save. The
// player can know a barrel's current match but cannot see the future score.
import assert from 'node:assert/strict'
import {newGame,restore,advance,brew,harvest,fruitOffer,release,sideWork} from './sim.js'
import {beginNight,layDown,drawDawn,seal,readBook,bookKey} from './night-watch.js'
import {pairOptions,startPair} from './night-pair.js'
import {promise} from './bequests.js'
import {remembered,compareMix} from './bottle-trial.js'
import {demoBottle} from './pair-table.js'
import {fruitCost} from './house.js'
import {weigh,basket,bestPick} from './harvest.js'

const iterations=Number(process.argv.slice(2).find(v=>v!=='--baseline')||20)
assert.ok(Number.isSafeInteger(iterations)&&iterations>0)
const baseline=process.argv.includes('--baseline')
// The baseline models a hypothetical offered basket via the public harvest
// function. The integrated run checks actual bookings against those outcomes.
const model=baseline?null:await import('./orchard-promise.js')
const copy=x=>JSON.parse(JSON.stringify(x))
const reload=s=>restore(copy(s))
const litres=s=>s.barrels.reduce((sum,b)=>sum+b.liters,0)
const best=(rows,key)=>rows.reduce((a,b)=>b[key]>a[key]?b:a)
const berry='Wild raspberries',cherry='Sour cherries',pear='Orchard pears',plum='Golden plums'
const season=name=>[cherry,berry].includes(name)?2:3
const until=(s,t)=>{while(s.turn<t)advance(s);return s}
const due=(s,name)=>s.turn+((season(name)+4-s.turn%4)%4||4)
const compare=(s,t,id)=>{
  const m=compareMix(s,t,{[id]:s.barrels[id-1].liters})
  return {fit:m.fit,quality:m.preview.score,price:m.preview.price}
}

function spring(){
  const s=until(newGame(1903),2)
  harvest(s,2)
  return until(s,5)
}

// A real three-morning experiment, sometimes missing the journal or with a
// voted-for glass that has already rolled off the 48-bottle shelf.
function savedBottle(seed,fruit){
  // Archive fixture with a specific crop, independent of today's offer.
  const source=until(newGame(seed*3+1),season(fruit))
  source.offer=fruitOffer(source,fruit)
  const id=1+(seed-1)%4
  harvest(source,id)
  const b=source.barrels[id-1]
  const date=+new Date(2026,10,2,21)
  let w=beginNight(b,seed+30,date)
  let now=date
  for(const choice of [seed%2,0,Math.floor(seed/2)%2]){
    assert.ok(layDown(w,choice,now))
    now=w.waiting.due
    assert.ok(drawDawn(w,now))
  }
  assert.ok(seal(w,'The Willow '+seed,now))
  if(seed%3===0){
    delete w.reveals;delete w.profile;delete w.origin
  }else if(seed%3===1){
    w=startPair(w,pairOptions(w)[0],now+1000)
    now=w.waiting.due+604800000
    assert.ok(drawDawn(w,now))
    assert.ok(seal(w,'The other glass',now))
    w.favorite='old'
  }
  const active=beginNight(b,seed+1,now+86400000)
  assert.ok(layDown(active,1,active.started))
  const raw=JSON.stringify({active,count:58,rev:208,shelf:[w]})
  const saved=readBook({getItem:k=>k===bookKey?raw:null})
  assert.equal(saved.active.waiting.due,active.waiting.due)
  assert.equal(new Date(saved.active.waiting.due).getHours(),5)
  const target=remembered(saved.shelf[0])
  assert.equal(target.label,'The Willow '+seed)
  assert.equal(target.fruit,fruit)
  return {saved,target}
}
function year(seed){
  const s=newGame(seed)
  brew(s,[5,6],seed%3)
  until(s,2)
  const prior=seed%3
  if(prior)harvest(s,2)
  if(prior===2){advance(s);harvest(s,3)}
  until(s,4+seed%4)
  if(seed%5===0)promise(s,1,1,8)
  if(seed%7===0)release(s,{4:220},'A small party')
  if(seed%2===0)s.house.people[0].skills=[2]
  if(seed%3===0){
    // Early saves predate the household, legacy and orchard plans.
    delete s.family;delete s.house;delete s.currency
  }
  return reload(s)
}

const stats={fixtures:0,comparisons:0,purchases:0,alternateCrops:0,unmatched:0,
  lowerFit:0,otherWinsOnQuality:0,otherWinsOnProfit:0,otherWinsOnFit:0,
  differentBest:0,changesAfterRest:0,beatenByPlain:0,profitLessFaithful:0}
const players=new Map()
const crops=new Map()

function scenario(s,target,id,other=false){
  const turn=due(s,target.fruit)
  const branch=reload(s)
  const now=compare(branch,target,id)
  if(model){
    assert.equal(model.orchardDue(branch,target.fruit),turn)
    assert.equal(model.fruitSeason(target.fruit),season(target.fruit))
    const money=branch.cash,volume=litres(branch),market=copy(branch.offer)
    model.bookFruit(branch,target,id)
    const next=model.orchardStatus(branch)
    assert.equal(next.phase,'waiting')
    assert.equal(next.due,turn)
    assert.equal(branch.cash,money)
    assert.equal(litres(branch),volume)
    assert.deepEqual(branch.offer,market)
  }
  const ready=reload(until(branch,turn))
  const market=ready.offer.name
  const chosen=other?market:target.fruit
  const plain=compare(ready,target,id)
  const noFruit=compare(until(copy(ready),turn+1),target,id)
  const offer=fruitOffer(ready,chosen)
  const paid=fruitCost({...ready,offer})
  const money=ready.cash,volume=litres(ready)
  if(model){
    const status=model.orchardStatus(ready)
    assert.equal(status.phase,'ready')
    assert.equal(status.canBuy,true)
    if(!other)assert.equal(status.price,paid)
    model.takeFruit(ready,other)
    const rest=model.orchardStatus(ready)
    assert.equal(rest.phase,'resting')
    assert.equal(rest.fruit,target.fruit)
    assert.equal(rest.pickedFruit,chosen)
    assert.equal(rest.price,paid)
    assert.equal(rest.before.fit,plain.fit)
    assert.equal(rest.before.quality,plain.quality)
    const fresh=compare(ready,target,id)
    assert.equal(rest.fresh.fit,fresh.fit)
    assert.equal(rest.fresh.quality,fresh.quality)
  }else{
    ready.offer=offer
    harvest(ready,id)
  }
  assert.equal(ready.cash,money-paid)
  assert.equal(ready.offer,null)
  assert.equal(litres(ready),volume)
  assert.equal(ready.orchard,s.orchard+1)
  assert.equal(ready.barrels[id-1].fruit,chosen)
  const first=compare(ready,target,id)
  const rested=reload(until(ready,turn+1))
  const later=compare(rested,target,id)
  if(model){
    const view=model.orchardStatus(rested)
    assert.equal(view.phase,'taste')
    assert.equal(view.after.fit,later.fit)
    assert.equal(view.after.quality,later.quality)
    assert.equal(view.fresh.fit,first.fit)
    assert.equal(view.before.fit,plain.fit)
    const prior=rested.cash
    model.tasteFruit(rested)
    assert.equal(model.orchardStatus(rested),null)
    assert.equal(rested.orchardMemory.after.fit,later.fit)
    assert.deepEqual(rested.orchardMemory.target.profile,target.profile)
    assert.equal(rested.orchardMemory.target.label,target.label)
    assert.equal(rested.orchardMemory.pickedFruit,chosen)
    assert.equal(rested.orchardMemory.price,paid)
    assert.equal(rested.cash,prior)
    assert.equal(litres(rested),volume)
  }
  return {id,market,chosen,paid,now:now.fit,nowQuality:now.quality,plain:plain.fit,noFruit:noFruit.fit,
    first:first.fit,firstQuality:first.quality,...later,net:later.price-paid}
}

function demo(){
  const s=spring(),t=remembered(demoBottle())
  const original=JSON.stringify({s,t})
  const rows=[1,4].flatMap(id=>[scenario(s,t,id),scenario(s,t,id,true)])
  console.table(rows)
  assert.deepEqual(rows.map(r=>[r.id,r.now,r.first,r.firstQuality,r.fit,r.quality,r.paid]),[
    [1,69,81,89,79,86,150],[1,69,61,88,60,86,180],
    [4,66,87,80,86,96,150],[4,66,65,79,65,92,180]
  ])
  assert.equal(rows.filter(r=>r.fit>=85).length,1)
  assert.equal(JSON.stringify({s,t}),original)
}

function run(s,target,saved){
  const original=JSON.stringify({s,target,saved})
  const ids=s.barrels.filter(b=>b.liters&&!b.fruit&&!b.promise).map(b=>b.id)
  if(model)assert.deepEqual(model.orchardChoices(s).map(b=>b.id),ids)
  const options=ids.map(id=>scenario(s,target,id))
  const market=options[0].market
  const other=market!==target.fruit?ids.map(id=>scenario(s,target,id,true)):options
  const top=best(options,'fit'),profit=best(options,'net')
  stats.fixtures++
  stats.comparisons+=options.length
  stats.purchases+=options.length+(other!==options?other.length:0)
  stats.differentBest+=best(options,'now').fit<top.fit
  stats.changesAfterRest+=best(options,'first').fit<top.fit
  stats.profitLessFaithful+=profit.fit<top.fit
  stats.unmatched+=top.fit<85
  const group=crops.get(target.fruit)??{name:target.fruit,fixtures:0,bestFit:0,missing:0,reached85:0}
  group.fixtures++;group.bestFit+=top.fit;group.missing+=other!==options;group.reached85+=top.fit>=85
  crops.set(target.fruit,group)
  for(const [i,row] of options.entries()){
    stats.beatenByPlain+=row.fit<row.noFruit
    stats.lowerFit+=row.fit<row.plain
    if(other!==options){
      stats.alternateCrops++
      stats.otherWinsOnQuality+=row.quality<other[i].quality
      stats.otherWinsOnProfit+=row.net<other[i].net
      stats.otherWinsOnFit+=row.fit<other[i].fit
    }
  }
  const old=options.find(r=>r.id===target.id)
  for(const [style,row] of Object.entries({
    'First available':options[0], 'Repeat the oak if available':old??options[0],
    'Closest glass when planning':best(options,'now'), 'Highest quality when planning':best(options,'nowQuality'),
    'Market crop on same oak':other[options.indexOf(best(options,'now'))],
    'Full foresight, net price':profit,'Full foresight, flavour':top
  })){
    const totals=players.get(style)??{style,n:0,fit:0,reached85:0,net:0,hitBest:0}
    totals.n++;totals.fit+=row.fit;totals.reached85+=row.fit>=85;totals.net+=row.net;totals.hitBest+=row.fit===top.fit
    players.set(style,totals)
  }
  assert.equal(JSON.stringify({s,target,saved}),original)
}

// These branches replay the same save around a promise, before and after
// the in-game harvest date. The unrelated Night Cellar sample stays put.
function revisits(seed){
  const {bookFruit,orchardStatus,takeFruit,tasteFruit,cancelFruit}=model
  const s=year(seed)
  const {saved,target}=savedBottle(seed,[cherry,berry,pear,plum][seed%4])
  const root=JSON.stringify({s,saved,target})
  const booked=reload(s)
  const id=4
  bookFruit(booked,target,id)
  const when=due(booked,target.fruit)
  const late=reload(until(copy(booked),when+4))
  const plain=until(copy(s),when+4)
  assert.equal(late.cash,plain.cash)
  assert.equal(litres(late),litres(plain))
  assert.equal(late.orchard,plain.orchard)
  assert.equal(orchardStatus(late).phase,'missed')
  const untouched=JSON.stringify(late)
  assert.throws(()=>takeFruit(late))
  assert.equal(JSON.stringify(late),untouched)
  bookFruit(late,target,id)
  assert.equal(orchardStatus(late).due,when+8)
  assert.ok(cancelFruit(late))
  assert.equal(orchardStatus(late),null)
  const ready=reload(until(copy(booked),when))
  const blocked=reload(ready)
  // A player can sell beer or reserve it for a relative after asking for fruit.
  if(seed%2===0)promise(blocked,id,1,4)
  else release(blocked,{[id]:blocked.barrels[id-1].liters},'A wedding')
  assert.equal(orchardStatus(blocked).canBuy,false)
  const frozen=JSON.stringify(blocked)
  assert.throws(()=>takeFruit(blocked))
  assert.throws(()=>takeFruit(blocked,true))
  assert.equal(JSON.stringify(blocked),frozen)
  bookFruit(blocked,target,6)
  assert.equal(orchardStatus(blocked).due,when)
  takeFruit(blocked)
  assert.equal(blocked.barrels[5].fruit,target.fruit)
  // A refused sale leaves the same tray, price, promise and relationship.
  const short=reload(ready)
  short.cash=orchardStatus(short).price-1
  const below=JSON.stringify(short)
  assert.throws(()=>takeFruit(short))
  assert.equal(JSON.stringify(short),below)
  // Compare the exact same trade via the ordinary tray and the promise.
  const regular=reload(ready),direct=reload(ready)
  harvest(regular,id);takeFruit(direct,true)
  assert.deepEqual(regular,direct)
  const regularFruit=regular.barrels[id-1].fruit
  assert.equal(orchardStatus(regular).pickedFruit,regularFruit)
  assert.throws(()=>takeFruit(regular))
  assert.throws(()=>tasteFruit(regular))
  advance(regular)
  tasteFruit(regular)
  assert.equal(reload(regular).orchardMemory.pickedFruit,regularFruit)
  assert.throws(()=>tasteFruit(regular))
  const gone=reload(direct)
  release(gone,{[id]:gone.barrels[id-1].liters},'Market stand')
  assert.equal(orchardStatus(gone).phase,'lost')
  assert.throws(()=>tasteFruit(gone))
  until(gone,gone.turn+4-(gone.turn%4))
  // Even filling the same numbered oak with new beer cannot revive this glass.
  if(gone.cash<240)sideWork(gone)
  brew(gone,[id],0)
  assert.equal(orchardStatus(gone).phase,'lost')
  assert.throws(()=>tasteFruit(gone))
  const alternate=reload(ready)
  harvest(alternate,6)
  assert.equal(orchardStatus(alternate).phase,'passed')
  assert.throws(()=>takeFruit(alternate))
  assert.equal(orchardStatus(alternate).alternative.id,6)
  const aged=reload(direct)
  until(aged,when+6)
  assert.equal(orchardStatus(aged).phase,'taste')
  const trueFit=compare(aged,target,id).fit
  tasteFruit(aged)
  assert.equal(aged.orchardMemory.after.fit,trueFit)
  assert.equal(aged.orchardMemory.turn,when+6)
  assert.equal(JSON.stringify({s,saved,target}),root)
}

function sorting(){
  const {bookFruit,takeFruit,orchardStatus}=model
  const planned=remembered(demoBottle())
  for(const seed of [1900,1903]){
    const s=until(newGame(seed),5)
    bookFruit(s,planned,4)
    advance(s)
    const picks=[]
    while(picks.length<3){
      const {board,finished}=basket(seed,s.turn,picks)
      if(finished)break
      picks.push(bestPick(board,3-picks.length).at)
    }
    const base=orchardStatus(s).price
    const discount=weigh(s,s.turn,picks)
    assert.equal(discount,30)
    assert.equal(orchardStatus(s).price,base-(s.offer.name===cherry?discount:0))
    const future=copy(s)
    model.cancelFruit(future)
    const same={...planned,fruit:future.offer.name}
    bookFruit(future,same,4)
    assert.equal(orchardStatus(future).price,fruitOffer(future,same.fruit).cost)
    const expected=fruitCost(s)
    takeFruit(s,true)
    assert.equal(orchardStatus(s).price,expected)
  }
}

demo()
if(model)sorting()
for(let seed=1;seed<=iterations;seed++){
  if(model)revisits(seed)
  const s=year(seed)
  for(const fruit of [cherry,berry,pear,plum]){
    const {saved,target}=savedBottle(seed,fruit)
    run(s,target,saved)
  }
}
console.table([...players.values()].map(r=>({...r,fit:+(r.fit/r.n).toFixed(2),net:Math.round(r.net/r.n)})))
console.table([...crops.values()].map(r=>({...r,bestFit:+(r.bestFit/r.fixtures).toFixed(2)})))
console.log(baseline?'Baseline':'Integrated',stats)
