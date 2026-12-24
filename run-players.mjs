// Exhaust the finite decision tree. Strategy counts measure a policy against
// the same weather and pickups. They do not estimate anyone's enjoyment.
import assert from 'node:assert/strict'
import {newRun,readRun,writeRun,pubs,playRun,canAdd,glassCount,options,cost} from './bottle-run.js'
const totals={firstTrips:0,secondTrips:0,wins:0,swaps:0,early:0,reloads:0}
const policies={sameRoute:0,customerFirst:0,fullAndJanFirst:0,fullAndJanSecond:0,forecast:0}
function press(g,a){
  const v=playRun(g,a)
  assert.notEqual(v,g)
  assert.deepEqual(readRun(writeRun(v)),v)
  assert.ok(v.load.length<=3)
  assert.equal(glassCount(v)+v.glass.inn+v.glass.cafe,v.day===1?4:v.target)
  assert.equal(v.load.filter(x=>x==='beer').length+v.dropped.length,2)
  assert.equal(v.load.filter(x=>x==='jan').length+Number(v.served),Number(v.picked))
  totals.reloads++
  return v
}
function drive(g){
  while(g.phase==='drive')g=press(g,'arrive')
  return g
}
for(let seed=0;seed<8;seed++){
  for(const first of pubs)for(const pair of ['11','12','20','21']){
    const other=pubs.find(x=>x!==first)
    let g=drive([first,other,'go'].reduce(press,newRun(seed,(seed%6)+1)))
    for(const n of pair)g=drive(press(g,'take'+n))
    g=press(g,'next')
    totals.firstTrips++
    const winning=new Set()
    function check(plan){
      let canWin=false
      if(plan.route.length){
        const result=drive(press(plan,'go'))
        assert.equal(result.phase,'result')
        assert.deepEqual(playRun(result,'redo'),g)
        assert.ok(cost(plan)<=3)
        totals.secondTrips++
        if(result.won){
          assert.ok(result.served&&result.dropped.length===2&&glassCount(result)===result.target)
          totals.wins++
          if(result.bank>g.bank)totals.swaps++
          if(result.early)totals.early++
          winning.add(plan.route.join(' '))
          canWin=true
        }
      }
      for(const id of [...pubs,'jan'])if(canAdd(plan,id)){
        const next=press(plan,id)
        assert.deepEqual(playRun(next,'undo'),plan)
        canWin=check(next)||canWin
      }
      assert.equal(options(plan).length>0,canWin)
      return canWin
    }
    assert.ok(check(g),'blocked pickup '+JSON.stringify(g))
    const target=g.order||"cafe",elsewhere=pubs.find(x=>x!==target)
    const won=(...route)=>Number(winning.has(route.join(' ')))
    if(first==='inn'&&pair==='11'){
      policies.sameRoute+=won('cafe','inn')
      policies.customerFirst+=won(target,elsewhere)
      policies.forecast+=won(...options(g)[0])
    }
    if(first==='inn'&&pair==='21'){
      policies.fullAndJanFirst+=won('jan',target,elsewhere)
      policies.fullAndJanSecond+=won(elsewhere,'jan',target)
    }
  }
}
assert.equal(policies.forecast,8)
for(const k of Object.keys(policies))if(k!=='forecast')assert.ok(policies[k]<8)
console.log('All opening loads have a winning continuation',totals)
console.log('Routes won out of 8 by script',policies)
