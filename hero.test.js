import test from 'node:test'
import assert from 'node:assert/strict'
import {perspective,restore} from './sim.js'
import {founders,glass,who} from './house.js'
import {lastBottle,tasteCask,resolve,choose,fill,age,nextBrew,mariesBrew,finish} from './promise.js'
import {bench,measures,sign} from './tribute-rules.js'
import {recipes} from './winters.js'

const reload=x=>JSON.parse(JSON.stringify(x))

test('An explicit choice of Henri survives saving separately from an older chapter',()=>{
  const before=lastBottle(48)
  const now=reload(lastBottle(48,0))
  assert.equal(before.hero,undefined)
  assert.equal(before.s.originHero,undefined)
  assert.equal(now.hero,0)
  assert.equal(now.s.originHero,0)
  assert.equal(now.s.house.active,0)
  for(const invalid of [null,false,-1,1.5,3,'1'])assert.throws(()=>lastBottle(48,invalid))
})

test('The tasting belongs to the selected brewer, with a distinct clue and the same beer for each',()=>{
  const tastes=[]
  for(let hero=0;hero<3;hero++){
    const run=lastBottle(48,hero)
    assert.equal(run.step,'bottle')
    run.step='search'
    tasteCask(run,4)
    const s=restore(reload(run.s))
    const b=s.barrels[3]
    assert.equal(who(s).name,founders[hero].name)
    assert.ok(glass(s,b,hero))
    assert.ok(!glass(s,b,(hero+1)%3))
    tastes.push({profile:b.profile,reading:perspective(s,b)})
  }
  assert.deepEqual(tastes[1].profile,tastes[0].profile)
  assert.deepEqual(tastes[2].profile,tastes[0].profile)
  assert.equal(new Set(tastes.map(t=>t.reading.text)).size,3)
  assert.match(tastes[0].reading.text,/winter/)
  assert.match(tastes[1].reading.text,/merchant/)
  assert.ok(tastes[2].reading.amounts[4])
})

function cellar(hero,seed,keep,both,extra){
  const start=lastBottle(seed,hero)
  start.step='search'
  tasteCask(start,4)
  resolve(start,keep)
  start.step='recipe'
  choose(start,0)
  start.step='wind'
  start.caught=false
  fill(start,both)
  age(start)
  const run=reload(start)
  nextBrew(run,1)
  if(extra)mariesBrew(run,0)
  assert.equal(run.s.house.active,hero)
  assert.equal(run.s.barrels[4].brewer,founders[hero].name)
  assert.equal(run.s.barrels[5].brewer,founders[hero].name)
  if(extra)assert.equal(run.s.barrels[3].brewer,'Marie')
  age(run)
  assert.equal(run.step,'ready')
  run.step='bench'
  return run
}

test('Each character signs and carries their own release, even when Marie takes an extra shift',()=>{
  for(let hero=0;hero<3;hero++)for(const [keep,both,extra] of [[true,true,false],[false,false,true],[false,true,false]]){
    const run=cellar(hero,175,keep,both,extra)
    sign(run.s,[1,1,5,5,6],'Back at the fair',true)
    const paid=run.s.cash
    finish(run)
    assert.equal(run.step,'ending')
    const saved=reload(run)
    finish(saved)
    assert.deepEqual(saved,run)
    const farm=restore(saved.s)
    assert.equal(farm.house.active,hero)
    assert.equal(farm.originHero,hero)
    assert.equal(farm.releases.length,1)
    assert.equal(farm.cash,paid)
    const r=farm.releases[0]
    assert.equal(r.maker,founders[hero].name)
    assert.equal(r.signature,['Henri & Marie','Émile & Marie','Marie & Henri'][hero])
    assert.ok(farm.log[0].includes(r.signature.replace(' & ',' and ')))
    assert.ok(who(farm).journal[0].includes(r.name))
    assert.ok(farm.house.people[hero===2?0:2].journal[0].includes(r.name))
  }
})

test('Marie spots a pair that can reach the best ending available that winter',()=>{
  for(const seed of [1,7,16,98])for(const [keep,both,extra] of [[true,false,false],[false,true,true],[false,true,false]]){
    const {s}=cellar(2,seed,keep,both,extra)
    const {pair,trial,ids,canFindGueuze}=bench(s)
    assert.equal(new Set(pair).size,2)
    const valid=recipes(ids,measures).some(taps=>{
      if(!pair.every(id=>taps.includes(id)))return false
      const t=trial(taps)
      return canFindGueuze?t.secret:t.restored
    })
    assert.ok(valid)
  }
})
