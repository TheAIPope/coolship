import test from 'node:test'
import assert from 'node:assert/strict'
import {route,approach,pours,compareTwins} from './first-route.js'
import {free,cellarPlan} from './walk.js'
import {newGame,brew,preview,release,advance,houseBrews,perspective} from './sim.js'
import {switchTo} from './house.js'

test('Each cellar shortcut stands in open space, faces the correct target and is in reach',()=>{
  for(const step of route.filter(s=>s.room===0)){
    const at=step.barrel?[0,step.barrel===2?3.212:1.25,1.034]:cellarPlan.points.find(p=>p.key===step.key).at
    const [x,z,yaw,pitch]=approach(step,at)
    const distance=Math.hypot(x-at[0],z-at[2])
    assert.ok(free(cellarPlan,x,z))
    assert.ok(distance<=step.reach)
    assert.ok(Math.abs(x-distance*Math.sin(yaw)-at[0])<1e-8)
    assert.ok(Math.abs(z-distance*Math.cos(yaw)-at[2])<1e-8)
    assert.ok(Math.abs(2.14+distance*Math.tan(pitch)-at[1])<1e-8)
  }
})

test('Marie’s hint is attainable and every first-day pour gives the advertised bottle count',()=>{
  const s=newGame(7)
  switchTo(s,2)
  const hint=perspective(s,s.barrels[1])
  assert.deepEqual(hint.amounts,{2:30,3:30})
  assert.ok(preview(s,pours(60)).score>=95)
  assert.ok(preview(s,pours(60)).score>preview(s,pours(0)).score)
  for(let n=0;n<=120;n+=10)assert.equal(preview(s,pours(n)).bottles,160)
})

test('A shared short description still reveals the biggest actual difference, in either order',()=>{
  const a={id:5,liters:240,profile:[48,30,59,37,38,60,45]}
  const b={id:6,liters:240,profile:[56,27,61,17,38,60,41]}
  const {common,glasses}=compareTwins(a,b)
  assert.ok(common.includes('Golden pear'))
  assert.equal(glasses[0].trait,'Oak')
  assert.equal(glasses[0].value,37)
  assert.notEqual(glasses[0].detail,glasses[1].detail)
  assert.deepEqual(compareTwins(b,a).glasses,glasses.toReversed())
  assert.deepEqual(compareTwins(a,a).glasses[0],compareTwins(a,a).glasses[1])
})

test('Each opening choice leaves both new casks available a winter later, even at the lowest release price',()=>{
  for(const [i,recipe] of houseBrews(newGame()).entries()){
    const s=newGame(7)
    brew(s,[5,6],i)
    switchTo(s,2)
    release(s,pours(0),'First Frost')
    for(let n=0;n<4;n++)advance(s)
    assert.ok(s.cash>0)
    assert.equal(s.releases[0].maker,'Marie')
    for(const b of s.barrels.slice(4)){
      assert.equal(b.age,4)
      assert.equal(b.liters,240)
      assert.ok(b.batch.startsWith(recipe.name))
    }
    assert.notDeepEqual(s.barrels[4].profile,s.barrels[5].profile)
  }
})
