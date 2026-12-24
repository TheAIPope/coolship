import assert from 'node:assert/strict'
import test from 'node:test'
import {rooms, complete, collect, countFinds, destinations} from './estate.js'
import {newGame, restore, brew, advance, drain, sample, release, outlook, canBrew, houseBrews} from './sim.js'
import {purchase, swap, identity} from './cooper.js'
const reload=s=>restore(JSON.parse(JSON.stringify(s)))

test('The floor plan and the physical doors connect all four rooms both ways',()=>{
  const reachable=new Set([0])
  for(const i of reachable){
    const exits=Object.values(destinations[rooms[i].id])
    for(const j of exits){
      assert.ok(Object.values(destinations[rooms[j].id]).includes(i))
      reachable.add(j)
    }
  }
  assert.equal(reachable.size,4)
})
test('A previously saved game can recover the lost brew, once only, in any order',()=>{
  let s=reload(newGame(6))
  assert.equal(houseBrews(s).length,3)
  assert.throws(()=>brew(s,[5],3))
  assert.equal(s.cash,2400)
  for(const [n,i] of [2,1,3,0].entries()){
    assert.equal(collect(s,i),true)
    assert.equal(collect(s,i),false)
    assert.equal(countFinds(s),n+1)
    s=reload(s)
  }
  assert.equal(complete(s),true)
  assert.equal(houseBrews(s).length,4)
  brew(s,[5],3)
  assert.match(s.barrels[4].batch,/Lucie’s Vigil/)
  for(let t=0;t<20;t++){
    advance(s)
    assert.ok(s.barrels[4].profile.every(x=>Number.isInteger(x)&&x>=0&&x<=100))
  }
})
test('Jules’s casks age, sell, wait in storage and move between rack positions without losing their identities',()=>{
  let s=newGame(222)
  purchase(s,5)
  const name=s.barrels[4].name
  brew(s,[5],0)
  for(let t=0;t<12;t++)advance(s)
  sample(s,5)
  release(s,{5:240},'The third harvest')
  assert.equal(s.releases[0].sources[0].oakId,7)
  swap(s,5,0)
  s=reload(s)
  swap(s,6,0)
  const b=s.barrels[5]
  assert.equal(b.name,name)
  assert.equal(identity(b),7)
  assert.ok(b.history.some(x=>x.includes('The third harvest')))
  brew(s,[6],1)
  assert.ok(b.profile.every(Number.isFinite))
  drain(s,6)
  assert.equal(identity(b),7)
})
test('A turn of the weather dial predicts the next season without rerolling it',()=>{
  const s=newGame(4231)
  for(let i=0;i<128;i++){
    const prediction=outlook(s)
    assert.deepEqual(prediction,outlook(reload(s)))
    advance(s)
    assert.equal(s.weather,prediction.weather)
    assert.equal(canBrew(s),prediction.night)
  }
})
