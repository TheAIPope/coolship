import {test} from 'node:test'
import assert from 'node:assert/strict'
import {reserveKey,reserveDawnKey,newReserve,playReserve,inherited,ids} from './reserve.js'
import {nextDawn} from './night-watch.js'
import {oceanKey,oceanDawnKey,newOcean,playOcean,readOcean,fromReserve,readOceanDawn,
  sealOcean,pickOcean,crossing,swap,letters,fixCase,score,hit,target,card,homeOK,
  eyeBand,eyeScore,preferred,serves} from './ocean.js'

const snap=g=>readOcean(JSON.stringify(g))
const take=(g,plan)=>plan.split(' ').reduce((v,a)=>{
  const h=playOcean(v,/^\d+$/.test(a)?+a:a)
  assert.notEqual(h,v,a+' blocked in '+v.mode)
  assert.deepEqual(snap(h),h)
  return h
},g)
const start='look0 stamp look1 stamp share0 keys wait '
const recipe1=start+'pour0 pour0 pour1 pour1 pour1 pour2 serve'
const recipe2=start+'pour0 pour0 pour2 pour1 pour1 pour1 serve'
const reserve=(g,plan)=>plan.split(' ').reduce(playReserve,g)
const first='pick0 pick2 send open pick0 pour'
const win=()=>take(newOcean(),first+' 50 serve')
const more=[1,1,1,0,0,0]
const pack=(i,a,b)=>take(newOcean(undefined,i,more),'pick'+a+' pick'+b+' send open')
test('Ocean inherits the last actual signed formula even after a failed second vintage',()=>{
  const a=reserve(newReserve(),recipe1),miss=reserve(a,'new '+recipe1),z=reserve(a,'new '+recipe2)
  assert.ok(a.won&&!miss.won&&z.won)
  assert.deepEqual(fromReserve(miss).fills,inherited(a).fills)
  const trial=h=>take(newOcean(fromReserve(h)),first)
  assert.equal(target(trial(a)).aim,50)
  assert.equal(target(trial(miss)).aim,50)
  assert.equal(target(trial(z)).aim,40)
  assert.equal(take(trial(z),'50 serve').won,false)
  assert.equal(take(trial(z),'40 serve').won,true)
  assert.equal(new Set([oceanKey,oceanDawnKey,reserveKey,reserveDawnKey]).size,4)
})
test('One of each physical sample, both upright and reversed packing orders',()=>{
  let g=newOcean()
  assert.equal(playOcean(g,'send'),g)
  g=take(g,'pick0 pick0 pick2 pick0')
  assert.deepEqual(g.picks,[2,0])
  assert.equal(playOcean(g,'pick1'),g)
  const j=take(g,'send open')
  assert.equal(playOcean(j,'pick1'),j)
  assert.equal(playOcean(j,'pour'),j)
  assert.deepEqual(take(j,'repack'),newOcean())
  assert.deepEqual(card(j),[0,0,1])
})
test('A perfect glass in Maine can leave the Belgian café empty',()=>{
  const g=take(newOcean(),'pick0 pick1 send open pick1')
  assert.equal(playOcean(g,'pour'),g)
  const h=take(g,'pick0 pour 50 serve')
  assert.ok(hit(h)&&!h.won&&!homeOK(h))
  assert.equal(h.seals[0],0)
  assert.ok(take(h,'repack '+first+' 50 serve').won)
})
test('Different strengths, different measures. One empty and a steady hand can rescue a spill',()=>{
  const g=take(newOcean(),first+' 90 empty change pick2 pour')
  assert.equal(target(g).aim,63)
  assert.ok(!hit(take(g,'50')))
  const spill=take(g,'100 serve')
  assert.ok(!spill.won)
  const recovered=take(spill,'retry 60 more serve')
  assert.ok(recovered.won&&!score(recovered).perfect)
  assert.ok(score(win()).perfect)
})
test('Each mark can be hit in five ml steps with every packing order and fallback recipe',()=>{
  for(const [seed,l] of letters.entries())for(const i of ids)for(const j of ids)if(i!==j){
    const g=pack(seed,i,j)
    assert.equal(homeOK(g),![i,j].includes(l.home))
    assert.equal(serves(g),homeOK(g))
    if(!serves(g))continue
    const k=preferred(g)
    assert.ok(g.picks.includes(k))
    let h=take(g,'pick'+k+' pour')
    const glass=()=>{
      const {aim,low,high}=target(h)
      assert.ok(low>0&&high<100)
      h=take(h,Math.round(aim/5)*5+' serve')
    }
    glass()
    if(seed>=3)glass()
    assert.ok(h.won&&score(h).perfect)
  }
})
test('Three suppers unlock the double. The second pour can be retried without losing the first',()=>{
  const second=take(win(),'next pick0 pick2 send open pick2 pour 40 serve')
  const third=take(second,'next pick1 pick2 send open pick2 pour 40 serve')
  assert.deepEqual(third.seals,[3,3,3,0,0,0])
  const one=take(third,'next pick0 pick1 send open pick1 pour 60 serve')
  assert.equal(one.seed,3)
  assert.equal(one.mode,'pour')
  assert.equal(one.first.level,60)
  const missed=take(one,'100 serve')
  assert.ok(!missed.won)
  const success=take(missed,'retry 35 serve')
  assert.equal(success.first.level,60)
  assert.deepEqual(success.seals,[3,3,3,3,0,0])
})
test('Only next local five unlocks the case. Late swaps, crossing and a second attempt cannot consume the first result',()=>{
  for(const text of ['2027-03-13T23:59:59','2027-03-14T04:59:59','2027-11-06T23:59:59','2027-11-07T05:00:00']){
    const now=new Date(text).getTime(),s=sealOcean(win(),now)
    assert.equal(s.due,nextDawn(now))
    assert.equal(new Date(s.due).getHours(),5)
    assert.ok(s.due>now)
    assert.equal(crossing(s,win()),null)
    assert.equal(pickOcean(s,0,s.due-1),s)
    assert.equal(pickOcean(s,1,s.due),s)
    const answered=pickOcean(s,0,s.due+14*86400000)
    assert.equal(pickOcean(answered,2,s.due+16*86400000),answered)
    assert.deepEqual(readOceanDawn(JSON.stringify(answered)),answered)
    assert.deepEqual(swap(answered),[1,2])
    const returned=crossing(answered,newOcean(undefined,0,[0,1,3,0,0,0]))
    const both=take(returned,'open pick1 pour 50 serve')
    assert.equal(both.seals[0],7)
    assert.equal(both.seals[2],3)
    assert.equal(sealOcean(both,s.due),null)
  }
})
test('Dawn detects a pair that cannot serve both tables and suggests an actual single trade',()=>{
  const h=take(pack(3,0,1),'pick1 pour 60 serve 35 serve')
  const s=sealOcean(h,Date.now()),visit=crossing(pickOcean(s,1,s.due),h)
  const bad=take(visit,'open')
  assert.deepEqual(bad.picks,[0,2])
  const fix=fixCase(bad)
  assert.equal(fix.in,1)
  assert.equal(fixCase(take(bad,'exchange')),null)
})
test('By eye follows the recipe then changes amount twice. Three misses never touch the family service',()=>{
  const g=win(),saved=JSON.stringify(g)
  const centres=ids.map(i=>eyeBand(g,i).aim)
  assert.deepEqual(centres,[50,28,66])
  assert.equal(eyeScore(g,centres).total,6)
  assert.equal(eyeScore(g,ids.map(i=>eyeBand(g,i).high)).total,3)
  assert.equal(eyeScore(g,[0,0,100]).total,0)
  assert.equal(JSON.stringify(g),saved)
})
test('Damaged cards, out-of-order bottles, invented pours and malformed dates cannot open a tasting',()=>{
  const g=win()
  for(const bad of [{seed:66},{seed:4},{level:105},{picks:[1,1]},{selected:1},{origin:{...g.origin,number:27}},
     {origin:{...g.origin,marks:[null,[[0,2]],null]}},{origin:{...g.origin,fills:[[0,0,0],[0,2,3]]}},{v:3}]){
    assert.equal(snap({...g,...bad}),null)
  }
  const s=sealOcean(g,1000)
  for(const bad of [{sealed:-1},{due:500},{choice:1},{due:Infinity},{run:newOcean()}]){
    assert.equal(readOceanDawn(JSON.stringify({...s,...bad})),null)
  }
})
