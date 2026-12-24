import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,brew,drain,harvest,newGame,release,restore} from './sim.js'
import {fruitCost,glass,switchTo} from './house.js'
import {promise,cancel} from './bequests.js'
import {basket,bestPick,weigh} from './harvest.js'
import {remembered,compareMix} from './bottle-trial.js'
import {demoBottle} from './pair-table.js'
import {fruitSeason,orchardDue,orchardPrice,orchardChoices,orchardStatus,
  bookFruit,takeFruit,tasteFruit,cancelFruit} from './orchard-promise.js'

const cherries='Sour cherries',berries='Wild raspberries',pears='Orchard pears'
const bottle=(fruit=cherries)=>({...remembered(demoBottle()),fruit})
function until(s,n){
  while(s.turn<n)advance(s)
  return s
}
const saved=s=>restore(JSON.parse(JSON.stringify(s)))
function spring(){
  const s=until(newGame(1903),2)
  harvest(s,2)
  s.barrels[3].name='The Sparrow'
  s.barrels[3].chalk=[[1,2,3,4]]
  return until(s,5)
}
function ready(){
  const s=spring()
  bookFruit(s,bottle(),4)
  advance(s)
  return s
}
function perfectTray(s){
  const taps=[]
  while(taps.length<3)taps.push(bestPick(basket(s.seed,s.turn,taps).board,3-taps.length).at)
  return weigh(s,s.turn,taps)
}
function denied(s,tryIt){
  const prior=JSON.stringify(s)
  assert.throws(tryIt)
  assert.equal(JSON.stringify(s),prior)
}

test('An order waits for the next real harvest season of its exact fruit',()=>{
  for(const [fruit,season] of [[cherries,2],[berries,2],['Golden plums',3],[pears,3]]){
    assert.equal(fruitSeason(fruit),season)
    for(let turn=0;turn<12;turn++){
      const s=until(newGame(2),turn)
      const due=orchardDue(s,fruit)
      assert.equal(due%4,season)
      assert.ok(due>turn&&due<=turn+4)
      assert.equal(bookFruit(s,bottle(fruit),1).due,due)
      assert.equal(orchardStatus(s).phase,'waiting')
      denied(s,()=>takeFruit(s))
      until(s,due)
      assert.equal(orchardStatus(s).phase,'ready')
      assert.equal(takeFruit(s).pickedFruit,fruit)
    }
  }
  assert.equal(fruitSeason('Apple'),null)
  assert.equal(orchardDue(newGame(88),''),null)
})

test('Saving a cask for Léa leaves the farm, tray, shelf and stock available',()=>{
  const s=spring(),target=bottle()
  const {cash,orchard,turn}=s
  const b=s.barrels[3]
  const status=bookFruit(s,target,4)
  assert.equal(status.name,b.name)
  assert.equal(status.price,150)
  assert.equal(status.due,6)
  assert.deepEqual([s.cash,s.orchard,s.turn],[cash,orchard,turn])
  assert.equal(b.liters,240)
  assert.deepEqual(orchardChoices(s).map(b=>b.id),[1,3,4])
  target.label='Some other beer'
  target.profile[0]=1
  const game=saved(s)
  assert.deepEqual(orchardStatus(game).target,savedTarget())
  release(game,{4:10},'One case')
  advance(game)
  assert.equal(orchardStatus(game).liters,230)
  assert.equal(game.offer.name,berries)
  const tray=structuredClone(game.offer)
  assert.equal(cancelFruit(game),true)
  assert.equal(cancelFruit(game),false)
  assert.deepEqual(game.offer,tray)
  assert.equal(orchardStatus(game),null)
  function savedTarget(){return JSON.parse(JSON.stringify(bottle()))}
})

test('A plain, fresh and rested sip persist through saves, even after the oak changes',()=>{
  const s=ready(),cash=s.cash
  const r=takeFruit(s)
  assert.equal(r.phase,'resting')
  assert.equal(r.tasteDue,7)
  assert.equal(r.price,150)
  assert.equal(s.cash,cash-150)
  assert.equal(s.offer,null)
  assert.equal(s.orchard,2)
  denied(s,()=>takeFruit(s))
  denied(s,()=>tasteFruit(s))
  denied(s,()=>bookFruit(s,bottle(),3))
  denied(s,()=>harvest(s,1))
  const next=saved(s)
  advance(next)
  const v=orchardStatus(next)
  assert.equal(v.phase,'taste')
  assert.equal(v.pickedFruit,cherries)
  assert.deepEqual([v.before.fit,v.fresh.fit,v.after.fit],[74,87,86])
  assert.equal(v.after.quality,96)
  assert.equal(v.after.fit,compareMix(next,v.target,{4:240}).fit)
  assert.equal(v.price,150)
  const liters=next.barrels[3].liters
  const note=tasteFruit(next)
  assert.equal(orchardStatus(next),null)
  assert.equal(next.barrels[3].liters,liters)
  assert.ok(glass(next,next.barrels[3]))
  assert.match(next.barrels[3].history[0],/Cherry Sunday/)
  assert.equal(note.name,'The Sparrow')
  assert.deepEqual(note.mark,[[1,2,3,4]])
  denied(next,()=>tasteFruit(next))
  const archived=structuredClone(note)
  next.barrels[3].chalk[0][0]=22
  next.barrels[3].profile[0]=77
  drain(next,4)
  assert.deepEqual(saved(next).orchardMemory,archived)
})

test('Choosing the stall crop on the planned oak still earns a tasting with Léa',()=>{
  for(const select of [s=>takeFruit(s,true),s=>harvest(s,4)]){
    const s=ready(),cash=s.cash
    select(s)
    assert.equal(s.cash,cash-180)
    assert.equal(s.orchard,2)
    denied(s,()=>takeFruit(s))
    advance(s)
    const m=tasteFruit(saved(s))
    assert.equal(m.fruit,cherries)
    assert.equal(m.pickedFruit,berries)
    assert.equal(m.after.fit,65)
    assert.equal(m.after.quality,92)
    assert.equal(m.price,180)
  }
})

test('Trained staff and trade discounts combine with sorting only on the same crop and turn',()=>{
  const s=newGame(1)
  bookFruit(s,bottle(),1)
  until(s,2)
  assert.equal(perfectTray(s),30)
  assert.equal(orchardPrice(s,cherries),130)
  s.house.people[1].skills=[2]
  switchTo(s,1)
  assert.equal(orchardStatus(s).price,105)
  const future=saved(s)
  cancelFruit(future)
  assert.equal(bookFruit(future,bottle(),3).price,135)
  assert.equal(orchardStatus(future).due,6)
  assert.equal(fruitCost(future),105)
  assert.equal(takeFruit(s).price,105)
  const alt=ready()
  assert.equal(perfectTray(alt),30)
  assert.equal(orchardStatus(alt).marketPrice,150)
  assert.equal(orchardStatus(alt).price,150)
  assert.equal(takeFruit(alt).price,150)
})

test('Cash shortfalls, empty oak and family letters never divert or spend the reserved fruit',()=>{
  const s=ready()
  s.cash=149
  denied(s,()=>takeFruit(s))
  assert.equal(orchardStatus(s).canBuy,false)
  s.cash=150
  assert.equal(orchardStatus(s).canBuy,true)
  assert.equal(orchardStatus(s).canMarket,false)
  denied(s,()=>takeFruit(s,true))
  promise(s,4,1,4)
  denied(s,()=>takeFruit(s))
  assert.match(orchardStatus(s).reason,/letter/)
  cancel(s,4)
  drain(s,4)
  denied(s,()=>takeFruit(s))
  assert.equal(orchardStatus(s).phase,'ready')
  assert.equal(orchardStatus(s).barrel,null)
  const moved=bookFruit(s,bottle(),1)
  assert.equal(moved.phase,'ready')
  assert.equal(moved.due,s.turn)
  takeFruit(s)
  assert.equal(s.barrels[0].fruit,cherries)
  assert.equal(s.cash,0)
})

test('Changed wood, new fills and intervening fruit cannot stand in for the marked beer',()=>{
  for(const change of [b=>b.fills++,b=>b.oakId=97,b=>b.lot=41,b=>b.fruit=pears]){
    const s=ready()
    change(s.barrels[3])
    denied(s,()=>takeFruit(s))
    assert.equal(orchardStatus(s).canBuy,false)
  }
  const s=ready()
  takeFruit(s)
  drain(s,4)
  until(s,8)
  brew(s,[4],0)
  assert.equal(orchardStatus(s).phase,'lost')
  denied(s,()=>tasteFruit(s))
  assert.equal(bookFruit(s,bottle(),4).due,10)
})

test('Skipping the harvest or using another cask costs no penalty and permits a later request',()=>{
  const s=ready(),skip=saved(s)
  cancelFruit(skip)
  until(s,11)
  until(skip,11)
  assert.equal(orchardStatus(s).phase,'missed')
  assert.equal(s.cash,skip.cash)
  assert.equal(s.orchard,skip.orchard)
  assert.deepEqual(s.offer,skip.offer)
  assert.equal(bookFruit(s,bottle(),1).due,14)
  const other=ready()
  harvest(other,1)
  const passed=orchardStatus(saved(other))
  assert.equal(passed.phase,'passed')
  assert.equal(passed.alternative.id,1)
  assert.equal(passed.alternative.fruit,berries)
  denied(other,()=>takeFruit(other))
  assert.equal(bookFruit(other,bottle(),4).due,10)
  const noTray=ready()
  noTray.offer=null
  assert.equal(orchardStatus(noTray).phase,'passed')
  denied(noTray,()=>takeFruit(noTray))
})

test('A late return compares today’s actual glass and cannot break a newer family promise',()=>{
  const s=ready()
  takeFruit(s)
  const initial=saved(s)
  advance(initial)
  promise(s,4,2,8)
  until(s,12)
  const m=tasteFruit(s)
  assert.equal(m.turn,12)
  assert.notDeepEqual(m.after.profile,orchardStatus(initial).after.profile)
  assert.deepEqual(m.after.profile,s.barrels[3].profile)
  assert.equal(s.barrels[3].promise.to,2)
  denied(s,()=>release(s,{4:10},'Promised'))
})

test('Old and damaged notes do not prevent an ordinary harvest',()=>{
  const s=spring()
  for(const bad of [null,{},bottle(''),{...bottle(),profile:[33]},bottle('Apricots')]){
    denied(s,()=>bookFruit(s,bad,1))
  }
  for(const id of [0,2,5,7,2.5,'1'])denied(s,()=>bookFruit(s,bottle(),id))
  delete s.currency
  delete s.family
  delete s.house
  const game=saved(s)
  game.orchardPromise={due:6,pick:1}
  assert.equal(orchardStatus(game),null)
  advance(game)
  harvest(game,4)
  assert.equal(game.barrels[3].fruit,berries)
})
