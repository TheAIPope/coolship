import test from 'node:test'
import assert from 'node:assert/strict'
import * as sim from './sim.js'
import {glass,who,switchTo} from './house.js'
import {bench,sign} from './tribute-rules.js'
import {lastBottle,funds,tasteCask,resolve,choose,fill,age,nextBrew,finish,mariesBrew} from './promise.js'

const reload=value=>JSON.parse(JSON.stringify(value))
function unchanged(run,act){
  const before=structuredClone(run)
  act()
  assert.deepEqual(run,before)
}

// The walk owns the room transitions and the wind game's wage reward.
function dawn(keep,first,caught){
  const run=lastBottle(1)
  run.step='search'
  tasteCask(run,4)
  resolve(run,keep)
  assert.equal(run.step,'kettle')
  run.step='recipe'
  choose(run,first)
  assert.equal(run.step,'attic')
  run.step='wind'
  run.caught=caught
  if(caught)run.s.cash+=120
  return run
}

test('Only the heart cask opens the decision. Returning to it cannot farm tasting credit.',()=>{
  const run=lastBottle(1)
  assert.equal(run.step,'bottle')
  assert.equal(who(run.s).name,'Henri')
  assert.equal(run.s.barrels[3].heart,true)
  unchanged(run,()=>{
    tasteCask(run,4)
    resolve(run,false)
    choose(run,1)
    fill(run,true)
    age(run)
    nextBrew(run,2)
    finish(run)
  })
  run.step='search'
  unchanged(run,()=>{
    for(const bad of [0,5,6,1.5,'4',null])tasteCask(run,bad)
  })
  for(const id of [3,2,1]){
    tasteCask(run,id)
    assert.equal(run.step,'search')
  }
  tasteCask(run,4)
  assert.equal(run.step,'decision')
  assert.deepEqual(run.seen,[3,2,1,4])
  unchanged(run,()=>{
    tasteCask(run,1)
    tasteCask(run,4)
    for(const bad of [undefined,null,'false',0,1])resolve(run,bad)
  })
  resolve(run,false)
  assert.equal(run.s.cash,1780)
  unchanged(run,()=>resolve(run,false))
})

test('Invalid or premature brew instructions cannot spend reserved upkeep or skip a winter',()=>{
  const run=dawn(true,2,false)
  const badRecipes=[undefined,'1',3,1.5,-1,NaN]
  run.step='recipe'
  unchanged(run,()=>badRecipes.forEach(r=>choose(run,r)))
  run.step='wind'
  for(const caught of [undefined,null,'false',0]){
    run.caught=caught
    unchanged(run,()=>fill(run,false))
  }
  run.caught=false
  unchanged(run,()=>[undefined,null,'false',1,0].forEach(b=>fill(run,b)))
  for(const recipe of badRecipes){
    run.recipe=recipe
    unchanged(run,()=>fill(run,true))
  }
  run.recipe=2
  const poor=structuredClone(run)
  poor.s.cash=8*sim.overhead+359
  unchanged(poor,()=>fill(poor,false))
  unchanged(run,()=>fill(run,true))
  fill(run,false)
  age(run)
  assert.equal(run.step,'midway')
  assert.equal(funds(run.s),240)
  unchanged(run,()=>{
    age(run)
    for(const recipe of [...badRecipes,1,2])nextBrew(run,recipe)
  })
  nextBrew(run,0)
  assert.equal(funds(run.s),0)
  unchanged(run,()=>nextBrew(run,0))
})

test('Every affordable route reaches the fair with exactly the promised cash, stock and tastings',()=>{
  const costs=[240,300,360]
  let routes=0
  for(const keep of [true,false])for(const caught of [true,false])for(const first of [0,1,2]){
    const start=dawn(keep,first,caught)
    const budget=600+(keep?0:300)+(caught?120:0)
    assert.equal(funds(start.s),budget)
    for(const second of [null,0,1,2]){
      const both=second===null
      const run=reload(start)
      const {s}=run
      const [heart,a,b]=s.barrels.slice(3)
      const remaining=budget-costs[first]-costs[second??first]
      if(both&&remaining<0){
        unchanged(run,()=>fill(run,true))
        continue
      }
      fill(run,both)
      assert.equal(run.step,'wait')
      assert.equal(a.recipe,first)
      assert.equal(b.liters,both?240:0)
      age(run)
      assert.equal(run.step,'midway')
      assert.equal(s.turn,4)
      assert.equal(funds(s),budget-costs[first]*(both?2:1))
      if(remaining<0){
        unchanged(run,()=>nextBrew(run,second))
        continue
      }
      nextBrew(run,second)
      assert.equal(run.step,'waitAgain')
      age(run)
      assert.equal(run.step,'ready')
      assert.equal(s.turn,8)
      assert.equal(s.cash,remaining)
      assert.equal(heart.liters,keep?240:0)
      assert.equal(Boolean(heart.heart),keep)
      if(keep){
        assert.ok(sim.preview(s,{4:60}).score>=90)
        assert.deepEqual(heart.tastings.map(t=>t.turn),[4,8])
      }
      assert.deepEqual([a.age,b.age],[8,both?8:4])
      assert.deepEqual(a.tastings.map(t=>t.turn),[4,8])
      assert.deepEqual(b.tastings.map(t=>t.turn),both?[4,8]:[8])
      assert.equal(b.recipe,second??first)
      assert.equal(a.vintage===b.vintage,both)
      assert.notDeepEqual(a.profile,b.profile)
      routes++
    }
  }
  assert.equal(routes,44)
})

test('All three fair endings survive the handoff to Marie, including the option to play Henri again',()=>{
  for(const {keep,both,taps,restored,secret} of [
    {keep:true,both:false,taps:[1,1,1,4,6],restored:true,secret:true},
    {keep:true,both:true,taps:[1,1,1,4,4],restored:true,secret:false},
    {keep:false,both:false,taps:[3,3,3,3,2],restored:false,secret:false},
  ]){
    const start=dawn(keep,0,false)
    fill(start,both)
    age(start)
    const run=reload(start)
    nextBrew(run,2)
    age(run)
    const {s}=run
    assert.equal(bench(s).ids.includes(4),keep)
    run.step='bench'
    unchanged(run,()=>finish(run))
    const outcome=sign(s,taps,'Winter song',secret)
    assert.equal(outcome.restored,restored)
    assert.equal(outcome.secret,secret)
    const proceeds=s.cash
    finish(run)
    assert.equal(run.step,'ending')
    assert.deepEqual(run.outcome,outcome)
    unchanged(run,()=>finish(run))
    const career=sim.restore(reload(s))
    assert.equal(who(career).name,'Marie')
    assert.match(who(career).journal[0],/Winter song/)
    assert.equal(career.releases.length,1)
    assert.equal(career.releases[0].signature,'Henri & Marie')
    assert.deepEqual(career.releases[0].tribute,outcome)
    assert.equal(career.cash,proceeds)
    const cask=career.barrels[4]
    assert.ok(glass(career,cask,0))
    assert.ok(!glass(career,cask))
    sim.sample(career,5)
    assert.ok(glass(career,cask))
    assert.equal(switchTo(career,0).name,'Henri')
    sim.advance(career)
    assert.equal(career.turn,9)
  }
})

test('Marie can work for a first barrel of her own without spending winter reserves',()=>{
  const run=dawn(false,2,false)
  fill(run,true)
  age(run)
  nextBrew(run)
  assert.equal(funds(run.s),180)
  unchanged(run,()=>mariesBrew(run,2))
  mariesBrew(run,0)
  assert.equal(funds(run.s),110)
  assert.equal(run.s.barrels[3].brewer,'Marie')
  assert.equal(run.s.barrels[3].heart,undefined)
  unchanged(run,()=>mariesBrew(run,1))
  age(run)
  assert.equal(run.s.barrels[3].age,4)
  assert.equal(bench(run.s).trial([1,1,4,5,5]).beer.style,'Gueuze')
  assert.equal(who(run.s).name,'Henri')
})
