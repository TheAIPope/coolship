import test from 'node:test'
import assert from 'node:assert/strict'
import * as sim from './sim.js'
import * as house from './house.js'
import {promise,unseal} from './bequests.js'

const reload = s => sim.restore(JSON.parse(JSON.stringify(s)))
function pass(s,seasons) {
  for(let i=0;i<seasons;i++)sim.advance(s)
}
function reject(s,action,pattern=Error) {
  const before=structuredClone(s)
  assert.throws(action,pattern)
  assert.deepEqual(s,before)
}

test('Saves from before family play keep their director, apprentice and cellar',()=>{
  const original=sim.newGame(17)
  delete original.house
  delete original.family
  delete original.currency
  const first=reload(original)
  assert.equal(house.nameOf(first),'Marie')
  assert.equal(first.house.leader,2)
  for(const master of ['Marie De Smet','Eugénie D’Aubry']) {
    const s=sim.newGame(42)
    sim.apprentice(s,'Anna')
    sim.brew(s,[5],1)
    sim.sample(s,4)
    pass(s,2)
    s.family.master=master
    delete s.house
    const restored=reload(s)
    const {house:h,...old}=restored
    assert.deepEqual(old,s)
    assert.equal(h.active,h.leader)
    assert.equal(house.nameOf(restored),master==='Marie De Smet'?'Marie':master)
    assert.deepEqual(reload(restored),restored)
  }
})

test('Returning to a person restores their position without advancing time or transferring the keys',()=>{
  const s=sim.newGame(1)
  const {house:before,...shared}=structuredClone(s)
  assert.equal(house.nameOf(s),'Henri')
  const spot={room:2,pose:[-2.2,1.3,.6,-.21]}
  house.switchTo(s,2,spot)
  assert.equal(house.nameOf(s),'Marie')
  for(const id of [3,-1,null,'1',1.5])reject(s,()=>house.switchTo(s,id,spot))
  const copy=reload(s)
  assert.equal(copy.house.active,2)
  house.switchTo(copy,1)
  assert.equal(house.nameOf(copy),'Émile')
  assert.deepEqual(house.switchTo(copy,0).station,spot)
  assert.equal(copy.house.leader,before.leader)
  const {house:returned,...after}=copy
  assert.equal(returned.active,0)
  assert.deepEqual(after,shared)
})

test('Three glasses share one sample, with distinct advice and a single first skill point each',()=>{
  let s=sim.newGame(2)
  const observations=[]
  for(const id of [2,0,1]) {
    house.switchTo(s,id)
    const b=s.barrels[2]
    assert.equal(house.glass(s,b),false)
    const advice=sim.perspective(s,b)
    observations.push(advice.text)
    if(id===2)assert.ok(sim.preview(s,advice.amounts).score>sim.preview(s,{3:60}).score)
    sim.sample(s,3)
    assert.ok(house.glass(s,b))
    assert.ok(house.who(s).journal.some(line=>line.includes(advice.text)))
    const before=structuredClone(s)
    sim.sample(s,3)
    assert.deepEqual(s,before)
    s=reload(s)
  }
  assert.equal(new Set(observations).size,3)
  assert.deepEqual(s.house.table.who,[2,0,1])
  assert.equal(s.barrels[2].tastings.length,1)
  assert.equal(s.barrels[2].liters,240)
  for(const id of [0,1,2]){
    house.switchTo(s,id)
    sim.sample(s,2)
    const p=house.who(s)
    assert.equal(p.xp,4)
    assert.equal(house.level(p),2)
    assert.equal(house.points(p),1)
  }
  assert.equal(s.house.table.id,3)
})

test('The three tasters must share one vintage, one season and one fruit treatment',()=>{
  for(const change of ['season','refill','fruit']){
    const s=sim.newGame(5)
    if(change==='fruit')pass(s,2)
    sim.sample(s,1)
    house.switchTo(s,1)
    sim.sample(s,1)
    if(change==='season')sim.advance(s)
    if(change==='refill'){
      sim.drain(s,1)
      sim.brew(s,[1],0)
    }
    if(change==='fruit')sim.harvest(s,1)
    house.switchTo(s,2)
    sim.sample(s,1)
    assert.ok(!s.house.table,change)
    assert.deepEqual(s.barrels[0].voices.ids,[2])
  }
})

test('Study and hosting continue through switches with one host and capped craft points',()=>{
  const s=sim.newGame(4)
  house.assign(s,1,1)
  house.assign(s,2,2)
  reject(s,()=>house.assign(s,0,1))
  reject(s,()=>house.assign(s,0,9))
  const cash=s.cash
  house.switchTo(s,2)
  sim.advance(s)
  house.switchTo(s,0)
  pass(s,3)
  assert.equal(s.cash,cash-4*(sim.overhead-10))
  assert.equal(s.house.people[1].room,3)
  assert.equal(s.house.people[2].room,1)
  assert.ok(s.house.people.every(p=>p.report))
  assert.equal(s.house.people[2].xp,4)
  reject(s,()=>house.spend(s,0))
  house.switchTo(s,2)
  reject(s,()=>house.spend(s,1))
  house.spend(s,0)
  reject(s,()=>house.spend(s,0))
  reject(s,()=>house.spend(s,1))
  pass(s,50)
  assert.equal(house.who(s).xp,house.steps.at(-1))
  assert.equal(house.points(house.who(s)),house.steps.length-2)
  assert.ok(house.who(s).journal.length<=50)
})

test('Brewing and orchard quotes follow the player and match the actual costs',()=>{
  const s=sim.newGame(7)
  house.who(s).xp=house.steps.at(-1)
  house.spend(s,0)
  assert.equal(house.brewCost(s,240,1),240)
  assert.equal(house.brewCost(s,240,2),440)
  house.spend(s,1)
  assert.equal(house.brewCost(s,240,1),220)
  const cost=house.brewCost(s,240,2)
  assert.equal(cost,400)
  s.cash=cost-1
  reject(s,()=>sim.brew(s,[5,6],0))
  s.cash=cost
  sim.brew(s,[5,6],0)
  assert.equal(s.cash,0)
  assert.equal(s.barrels[5].brewer,'Henri')
  house.spend(s,2)
  pass(s,2)
  const fruit=house.fruitCost(s)
  assert.equal(fruit,s.offer.cost-25)
  house.switchTo(s,1)
  assert.equal(house.brewCost(s,240,2),480)
  assert.equal(house.fruitCost(s),s.offer.cost)
  house.switchTo(s,0)
  s.cash=fruit
  sim.harvest(s,1)
  assert.equal(s.cash,0)
})

test('Blend premiums and glass discounts are locked in at bottling, including the maker',()=>{
  const s=sim.newGame(3)
  house.switchTo(s,2)
  house.who(s).xp=house.steps.at(-1)
  const single=sim.preview(s,{3:60})
  const mix={2:60,3:60}
  const plain=sim.preview(s,mix)
  house.spend(s,4)
  const first=sim.preview(s,mix)
  assert.equal(house.premium(s,first.score,true),5)
  house.spend(s,5)
  assert.equal(house.premium(s,79,true),5)
  assert.equal(house.premium(s,80,true),12)
  const final=sim.preview(s,mix)
  const base=plain.bottles*(plain.score-38)/11
  assert.equal(first.price,Math.round(base*1.05))
  assert.equal(final.price,Math.round(base*1.12))
  assert.deepEqual(sim.preview(s,{3:60}),single)
  house.spend(s,2)
  house.spend(s,3)
  const cost=sim.offerToKeep(s,final).cost
  assert.equal(cost,Math.ceil(final.bottles*.30))
  const start=s.cash
  sim.layDown(s,mix,'Summer rain')
  assert.equal(s.cash,start-cost)
  assert.equal(s.lots[0].price,final.price)
  house.switchTo(s,0)
  pass(s,4)
  const funds=s.cash
  const quote=sim.uncork(s,0)
  sim.openHouse(s,0)
  assert.equal(s.cash,funds+quote.price)
  assert.equal(s.releases[0].maker,'Marie')
})

test('A reservation on the last cask blocks the whole batch before any stock can be consumed',()=>{
  const s=sim.newGame(9)
  promise(s,3,2,1,'The first glass is yours')
  pass(s,2)
  const mix={1:60,2:60,3:60}
  sim.sample(s,3)
  assert.equal(sim.offerToKeep(s,sim.preview(s,mix)).reason,'')
  for(const action of [()=>sim.release(s,mix),()=>sim.layDown(s,mix),()=>sim.harvest(s,3),()=>sim.drain(s,3)]){
    reject(s,action,/reserved/)
  }
  house.switchTo(s,2)
  unseal(s,3)
  const cash=s.cash,price=sim.preview(s,mix).price
  sim.release(s,mix,'The letter')
  assert.equal(s.cash,cash+price)
  assert.equal(s.releases[0].maker,'Marie')
  assert.deepEqual(s.barrels.slice(0,3).map(b=>b.liters),[180,180,180])
})

test('A director can hand over the keys and still return to the old craft and journal',()=>{
  for(const heir of ['Émile De Smet','Marcel']){
    const s=sim.newGame(8)
    reject(s,()=>sim.apprentice(s,'Henri'))
    reject(s,()=>sim.apprentice(s,'Henri De Smet'))
    sim.apprentice(s,heir)
    sim.sample(s,4)
    sim.brew(s,[5,6],0)
    house.spend(s,0)
    sim.release(s,{2:60,3:60},'The heir')
    pass(s,8)
    sim.sample(s,4)
    assert.deepEqual(sim.legacy(s).earned,[true,true,true])
    pass(s,52)
    promise(s,4,2,1,'For my granddaughter')
    const founder=structuredClone(house.who(s))
    sim.succeed(s)
    const next=reload(s)
    const director=heir==='Marcel'?3:1
    assert.equal(next.house.active,director)
    assert.equal(next.house.people.length,heir==='Marcel'?4:3)
    assert.equal(house.nameOf(next),heir.split(' ')[0])
    house.switchTo(next,0)
    assert.deepEqual(house.who(next),founder)
    assert.equal(next.house.leader,director)
    assert.equal(sim.legacy(next).master,heir)
    sim.advance(next)
    house.switchTo(next,2)
    assert.equal(unseal(next,4).note.author,'Henri')
  }
})

test('Barrel 02 keeps one family profile and separate sensory notes through switching, reloading and reminders',()=>{
  let s=sim.newGame(7)
  sim.sample(s,2)
  const first=s.barrels[1]
  const original=structuredClone(first.tastings)
  sim.revisit(s,2,1)
  // An existing v6 save can have a shared sample and the ID of just one taster.
  assert.deepEqual(first.voices.ids,[0])
  const sensory=[]
  for(const i of [1,2,0]){
    s=reload(s)
    house.switchTo(s,i)
    const b=s.barrels[1]
    assert.equal(house.glass(s,b),i===0)
    sim.sample(s,2)
    const {sip,finish}=sim.perspective(s,b)
    sensory.push({sip,finish})
    assert.ok(house.who(s).journal.some(n=>n.includes(sip)&&n.includes(finish)))
    assert.equal(b.remind,1)
    assert.deepEqual(b.tastings,original)
    const copy=structuredClone(s)
    sim.sample(s,2)
    assert.deepEqual(s,copy)
  }
  for(const field of ['sip','finish'])assert.equal(new Set(sensory.map(q=>q[field])).size,3)
  sim.advance(s)
  assert.deepEqual(house.tasters(s,s.barrels[1]),[])
  sim.sample(s,2)
  assert.equal(s.barrels[1].remind,undefined)
  assert.equal(s.barrels[1].tastings.length,2)
})

test('A shared sample from before playable relatives does not count as a personal sip',()=>{
  const old=sim.newGame(448)
  sim.sample(old,2)
  delete old.barrels[1].voices
  delete old.house
  const s=reload(old), b=s.barrels[1]
  assert.equal(house.glass(s,b),false)
  sim.sample(s,2)
  assert.equal(house.glass(s,b),true)
  assert.equal(b.tastings.length,1)
})
