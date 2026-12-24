import test from 'node:test'
import assert from 'node:assert/strict'
import {lastBottle,tasteCask,resolve,choose,fill,age,funds,nextBrew} from './promise.js'
import {visit,firstNote,compare,recommendation,quote,offer04,tastePair,subject} from './vintage.js'
import {brews,overhead,tasting} from './sim.js'

const reload=r=>JSON.parse(JSON.stringify(r))
function make({seed=1,hero=0,sell=false,both=false,first=0,caught=true}={}){
  const r=lastBottle(seed,hero)
  r.step='search'
  tasteCask(r,4)
  resolve(r,!sell)
  r.step='recipe'
  choose(r,first)
  r.step='wind'
  r.caught=caught
  if(caught)r.s.cash+=120
  fill(r,both)
  return reload(r)
}
function doNothing(r,...ids){
  const original=structuredClone(r)
  for(const id of ids)assert.equal(visit(r,id),undefined)
  assert.deepEqual(r,original)
}
function act(r,...ids){
  for(const id of ids)assert.ok(visit(r,id),r.step+' should accept '+id)
}

test('The v14 winter with a honey note, a fruity profile and Fr 480 resumes at the sample without rerolling',()=>{
  const r=make()
  age(r)
  const restored=reload(r)
  assert.equal(restored.step,'midway')
  assert.match(tasting(r.s.barrels[4]),/Thick honey/)
  assert.ok(r.s.barrels[4].profile[2]>60)
  assert.equal(funds(r.s),480)
  doNothing(restored,'confirm','year','winter','another','options','brew1')
  act(restored,'sip')
  assert.deepEqual(restored.s,r.s)
  assert.equal(restored.step,'winterNote')
  act(restored,'plan')
  assert.equal(subject(restored),6)
  assert.match(recommendation(restored).reason,/sweet/)
  assert.equal(recommendation(restored).index,1)
  assert.equal(quote(restored,1).left,180)
  assert.deepEqual(restored.s,r.s)
  act(restored,'confirm')
  assert.equal(restored.s.barrels[5].recipe,1)
  assert.equal(restored.s.cash,620)
  doNothing(restored,'confirm','plan','pick1')
})

test('Visits, recipe previews and free pours survive reload and only the final brew charges the player',()=>{
  let r=make({hero:1})
  const budget=r.s.cash
  assert.equal(r.step,'wait')
  doNothing(r,'sip','winter','options','pick0','confirm','mix','fair')
  act(r,'year')
  assert.equal(r.s.turn,2)
  assert.equal(r.s.cash,budget-2*overhead)
  assert.equal(r.s.barrels[4].age,2)
  doNothing(r,'winter','year','plan')
  act(r,'sip')
  assert.equal(r.s.barrels[4].sampled,2)
  doNothing(r,'sip','year')
  r=reload(r)
  act(r,'winter','sip')
  assert.deepEqual(r.s.barrels[4].tastings.map(t=>t.turn),[2,4])
  const state=structuredClone(r.s)
  act(r,'plan','options')
  doNothing(r,'confirm','pick6','pick-1')
  for(const i of [0,1,2]){
    act(r,'pick'+i)
    assert.deepEqual(r.s,state)
    assert.equal(r.choice,i)
    if(i!==2)act(r,'options')
  }
  r=reload(r)
  act(r,'confirm')
  assert.equal(r.s.cash,state.cash-360)
  assert.equal(r.s.barrels[5].recipe,2)
  act(r,'year')
  assert.equal(r.s.turn,6)
  const before=structuredClone(r.s)
  act(r,'mix')
  assert.equal(r.mixed,true)
  assert.equal(tastePair(r.s).length,7)
  act(r,'more5')
  assert.equal(r.lean,5)
  doNothing(r,'more5')
  r=reload(r)
  act(r,'more6')
  assert.equal(r.lean,6)
  assert.notDeepEqual(tastePair(r.s,r.lean),tastePair(r.s,5))
  act(r,'equal')
  assert.equal(r.lean,0)
  assert.deepEqual(tastePair(r.s,r.lean),tastePair(r.s))
  assert.deepEqual(r.s,before)
  doNothing(r,'mix','year','winter','confirm')
  r=reload(r)
  act(r,'fair')
  assert.equal(r.step,'ready')
  assert.equal(r.s.turn,8)
  assert.equal(r.s.cash,budget-360-8*overhead)
  doNothing(r,'fair','confirm','mix','year')
})

test('An expensive first winter still has an affordable recommendation',()=>{
  const r=make({first:2,caught:false})
  act(r,'year','sip','winter','sip','plan')
  assert.equal(recommendation(r).index,0)
  assert.equal(quote(r,0).left,0)
  act(r,'options')
  doNothing(r,'pick1','pick2')
  act(r,'pick0','confirm','year','fair')
  assert.equal(r.s.cash,0)
})

test('All family, sale, wind and fill paths keep the same stock, ages, flavours and money as the full-year simulation',()=>{
  let paths=0
  for(const hero of [0,1,2])for(const sell of [false,true])for(const caught of [false,true])
  for(const both of [false,true])for(const first of [0,1,2]){
    const r=make({seed:500+paths,hero,sell,caught,both,first})
    if(r.step!=='wait'){
      assert.equal(both&&first===2&&!sell&&!caught,true)
      continue
    }
    paths++
    const old=reload(r)
    age(old)
    act(r,'year','sip','winter','sip')
    let recipe
    if(both){
      doNothing(r,'plan','confirm','another')
      act(r,'compare')
      assert.equal(subject(r),6)
      act(r,'another')
    }else{
      doNothing(r,'compare','confirm','another')
      act(r,'plan')
      recipe=recommendation(r).index
      assert.ok(quote(r,recipe).left>=0)
      act(r,'confirm')
    }
    assert.equal(offer04(r),sell)
    if(sell){
      doNothing(r,'year')
      act(r,'skip04')
    }
    act(r,'year','mix','fair')
    nextBrew(old,recipe)
    age(old)
    assert.equal(r.s.turn,8)
    assert.equal(r.s.cash,old.s.cash)
    assert.equal(r.s.house.active,hero)
    assert.deepEqual(r.s.barrels.map(b=>[b.liters,b.age,b.profile]),old.s.barrels.map(b=>[b.liters,b.age,b.profile]))
  }
  assert.equal(paths,69)
})

test('Marie can keep her barrel, cover the shortfall, or decline without forcing an advance',()=>{
  for(const skip of [false,true]){
    const r=make({first:2,sell:true,caught:false,both:true})
    act(r,'year','sip','winter','sip','compare','another')
    assert.equal(funds(r.s),180)
    assert.equal(subject(r),4)
    assert.equal(offer04(r),true)
    const before=r.s.cash
    if(skip)act(r,'skip04')
    else{
      act(r,'options')
      doNothing(r,'pick2')
      act(r,'pick1')
      assert.equal(quote(r,1).wages,170)
      assert.equal(r.s.cash,before)
      act(r,'confirm')
    }
    assert.equal(r.s.cash,skip?before:before+170-brews[1].cost)
    assert.equal(r.s.turn,4)
    assert.equal(r.s.barrels[3].liters,skip?0:240)
    doNothing(r,'skip04','confirm','options')
    act(r,'year','fair')
    assert.equal(r.step,'ready')
  }
})

test('Notes use the actual sample and distinguish a tiny difference from a strong one',()=>{
  const r=make()
  age(r)
  const a=r.s.barrels[4]
  assert.ok(tasting(a).startsWith(firstNote(a.profile)))
  assert.equal(compare(a.profile,a.profile),'very similar')
  assert.equal(compare(a.profile,a.profile.map((n,i)=>i===4?n-20:n)),'less sweet')
})
