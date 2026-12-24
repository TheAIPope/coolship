import assert from 'node:assert/strict'
import test from 'node:test'
import {newGame,advance,harvest,restore} from './sim.js'
import {fruitCost,switchTo} from './house.js'
import {basket,bestPick,group,tray,weigh} from './harvest.js'

function best(s){
  const picks=[]
  for(let tries=0;tries<3;tries++){
    const {board}=basket(s.seed,s.turn,picks)
    picks.push(bestPick(board,3-tries).at)
  }
  return picks
}
function summer(seed=1){
  const s=newGame(seed)
  advance(s);advance(s)
  return s
}
test('Only ripe neighbours sharing a side are picked, and other fruit fall',()=>{
  const board=[null,null,null,4,0,1,null,null,2,9,6,8,3,10,11,7]
  assert.deepEqual(group(board,3),[3])
  assert.deepEqual(group(board,5).sort((a,b)=>a-b),[4,5,8,12])
  for(const n of [0,9,11,17,-1,1.4])assert.deepEqual(group(board,n),[])
  assert.deepEqual(basket(1,2,[0]).board,[null,null,15,13,null,14,8,0,10,11,12,2,6,9,5,3])
  assert.throws(()=>basket(1,2,[0,0]))
  assert.throws(()=>basket(1,2,[0,1,2,3]))
})
test('Every seasonal layout is deterministic and solvable in three taps, with meaningful choices',()=>{
  for(let seed=0;seed<88;seed++){
    const s={seed,turn:seed*4+2+seed%2}
    const layout=tray(s.seed,s.turn)
    assert.deepEqual(layout,tray(s.seed,s.turn))
    assert.deepEqual(layout.toSorted((a,b)=>a-b),Array.from({length:16},(_,i)=>i))
    assert.ok(bestPick(layout,2).count<8)
    const basketful=basket(s.seed,s.turn,best(s))
    assert.equal(basketful.count,8)
    assert.equal(basketful.discount,30)
    assert.ok(layout.some((id,at)=>{
      if(id>=8)return false
      const {board,count}=basket(s.seed,s.turn,[at])
      return bestPick(board,2).count+count<8
    }))
  }
})
test('A sorted offer survives reload, buys real fruit once, and cannot pay out as cash',()=>{
  const s=summer()
  const original=s.cash,price=fruitCost(s),picks=best(s)
  assert.equal(weigh(s,s.turn,picks),30)
  assert.equal(s.cash,original)
  assert.equal(s.orchard,0)
  const saved=restore(JSON.parse(JSON.stringify(s)))
  assert.equal(fruitCost(saved),price-30)
  assert.throws(()=>weigh(saved,s.turn,picks),/already/)
  harvest(saved,3)
  assert.equal(saved.barrels[2].fruit,'Sour cherries')
  assert.equal(saved.orchard,1)
  assert.equal(saved.cash,original-price+30)
  assert.throws(()=>harvest(saved,2),/no fruit/)
  assert.throws(()=>weigh(saved,s.turn,picks))
  assert.equal(saved.cash,original-price+30)
})
test('Partial baskets, craft skills and repeat trades stack without turning a purchase into income',()=>{
  const s=summer(),price=fruitCost(s)
  const picks=[12]
  for(let i=0;i<2;i++)picks.push(bestPick(basket(s.seed,s.turn,picks).board,2-i).at)
  assert.equal(weigh(s,s.turn,picks),21)
  assert.equal(fruitCost(s),price-21)
  advance(s)
  assert.equal(s.offer.picking,undefined)
  s.offer.cost=50
  s.house.people[0].skills=[2]
  assert.equal(fruitCost(s),25)
  assert.equal(weigh(s,s.turn,best(s)),24)
  assert.equal(fruitCost(s),1)
  switchTo(s,2)
  assert.equal(fruitCost(s),26)
})
test('Practice, early exits and expired offers cannot issue discounts',()=>{
  const s=newGame(42),snapshot=JSON.stringify(s)
  assert.throws(()=>weigh(s,s.turn,best(s)))
  assert.equal(JSON.stringify(s),snapshot)
  advance(s);advance(s)
  const first=s.turn,picks=best(s)
  assert.throws(()=>weigh(s,s.turn,picks.slice(0,2)),/pick more/)
  advance(s)
  const autumn=JSON.stringify(s)
  assert.throws(()=>weigh(s,first,picks))
  assert.equal(JSON.stringify(s),autumn)
})
