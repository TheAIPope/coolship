// Enumerate playable early plans and physical pours. Each canonical run fills
// the left glass first. Serving across two hands is checked separately.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {newReserve,playReserve,readReserve,options,winters,fromTable,remaining,result,
  ids,recipe,rescue,sealReserve,readReserveDawn,pickReserve,reserveGlasses} from './reserve.js'
import {newFeast,playFeast,options as menu,matches} from './feast.js'
const steps=(g,s)=>s.split(' ').reduce(playReserve,g)
const now=Date.parse('2027-03-13T21:13:41-05:00')
export function plans(g,done){
  if(g.mode==='bench')return done(g)
  for(const a of options(g))plans(playReserve(g,a),done)
}
const count={visits:0,pours:0,wins:0,perfect:0,reloads:0,rewinds:0,clocks:0,fromTable:0}
function reload(g){
  assert.deepEqual(readReserve(JSON.stringify(g)),g)
  count.reloads++
}
function morning(h){
  const s=sealReserve(h,now)
  assert.deepEqual(readReserveDawn(JSON.stringify(s)),s)
  const {answer,totals,fills}=reserveGlasses(s)
  assert.equal(result(h).totals[0],totals[answer])
  assert.notEqual(totals[0],totals[1])
  assert.equal(fills[0].filter((k,i)=>k!==fills[1][i]).length,1)
  for(const i of [0,1]){
    assert.equal(pickReserve(s,i,s.due-1),s)
    const z=pickReserve(s,i,s.due+7*86400000)
    assert.equal(z.choice,i)
    assert.deepEqual(readReserveDawn(JSON.stringify(z)),z)
    assert.equal(pickReserve(z,1-i,s.due+8*86400000),z)
  }
  count.clocks++
}
function check(g){
  const seen=new Set()
  function tap(h){
    if(h.fills[1].length<3){
      for(const i of ids)if(remaining(h)[i]){
        const next=playReserve(h,'pour'+i)
        assert.ok(next!==h)
        tap(next)
      }
      return
    }
    const end=playReserve(h,'serve')
    const {won,perfect}=result(end)
    assert.equal(won,end.won)
    assert.equal(remaining(end).reduce((a,b)=>a+b),Number(h.bonus))
    count.pours++;count.wins+=Number(won);count.perfect+=Number(perfect)
    const tier=perfect?'perfect':won?'win':'miss'
    if(seen.has(tier))return
    seen.add(tier)
    reload(end)
    assert.deepEqual(playReserve(end,'undo'),h)
    morning(end)
    if(!won){
      const back=rescue(end)
      assert.equal(back.history.length<=7,true)
      assert.deepEqual(playReserve(end,'rewind'),back)
      count.rewinds++
      let possible=false
      plans(back,r=>{if(recipe(r))possible=true})
      assert.ok(possible)
    }
  }
  count.visits++
  reload(g)
  tap(g)
  assert.equal(!!recipe(g),seen.has('win')||seen.has('perfect'))
  assert.equal(!!recipe(g,true),seen.has('perfect'))
}
function allOrders(){
  const people=new Set()
  const meet=g=>{
    if(g.mode==='finish'){
      if(!g.won)return
      const o=fromTable(g)
      assert.ok(matches(g).some(i=>g.guests[i]===o.who))
      const h=newReserve(o)
      assert.deepEqual(readReserve(JSON.stringify(h)),h)
      people.add(o.who);count.fromTable++
      return
    }
    for(const a of menu(g)){
      if(a.startsWith('bottle')&&g.history.at(-1)?.startsWith('bottle'))continue
      meet(playFeast(g,a))
    }
  }
  // All invitations on the original dinner. Deduplicate first-year pours
  // with identical guests, stocks and score before walking the second year.
  const queue=new Map()
  function first(g){
    if(g.year===2016){
      queue.set([g.guests,g.first.invite,g.first.hits.length,g.remaining].join('/'),g)
      return
    }
    for(const a of menu(g)){
      if(a.startsWith('bottle')&&g.history.at(-1)?.startsWith('bottle'))continue
      first(playFeast(g,a))
    }
  }
  first(stepsFeast())
  function stepsFeast(){return ['take','arrive'].reduce(playFeast,newFeast())}
  for(const g of queue.values())meet(g)
  console.log('Dinner signers',Array.from(people))
}
function optimalPour(g){
  const r=recipe(g,true)||recipe(g)
  if(!r)return null
  return playReserve(r.flat().reduce((v,x)=>playReserve(v,'pour'+x),g),'serve')
}
// Plausible play policies, all starting with the same two marks.
function policies(bonus){
  const actions=[
    ['Always share and wait','share0 keys wait'],
    ['Always sell and wait','sell0 keys wait'],
    ['Share and plan the last winter','share0 keys'],
    ['Sell and plan the last winter','sell0 keys'],
    ['Keep first two marks',''],
    ['Any marks',null]]
  const scores=[]
  for(const [name,path] of actions){
    let wins=0,perfect=0,order=[]
    for(let i=0;i<winters.length;i++){
      let g=newReserve(undefined,i,bonus)
      if(path!==null)g=steps(g,'look0 stamp look1 stamp'+(path?' '+path:''))
      let best=0
      plans(g,b=>{
        const served=optimalPour(b)
        if(served?.won)best=Math.max(best,result(served).perfect?2:1)
      })
      wins+=Number(best>0);perfect+=Number(best===2);order.push(best)
    }
    scores.push({name,wins,perfect,order:order.join(' ')})
  }
  console.table(scores)
}
function checkAll(){
  for(const bonus of [false,true]){
    const report=[]
    for(let i=0;i<winters.length;i++){
      const summary={order:i+1,share:0,sell:0,wait:0,cool:0,perfect:0,plans:0}
      plans(newReserve(undefined,i,bonus),g=>{
        if(!process.env.QUICK)check(g)
        if(recipe(g)){
          summary[g.sold<0?'share':'sell']++
          summary[g.cold<0?'wait':'cool']++
          if(recipe(g,true))summary.perfect++
        }
        summary.plans++
      })
      assert.ok(summary.wait+summary.cool>0)
      if(bonus)assert.ok(summary.perfect)
      report.push(summary)
    }
    console.log(bonus?'Dawn':'First visit')
    console.table(report)
    policies(bonus)
  }
  if(!process.env.QUICK)allOrders()
  console.log(count)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href)checkAll()
