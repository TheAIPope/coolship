// Enumerate real winning v49 formulas and replay each distinct ratio through
// the six letters. No invented skill or retention ratings.
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {newReserve,playReserve,winters,ids,options,result} from './reserve.js'
import {plans} from './reserve-players.mjs'
import {newOcean,playOcean,letters,fromReserve,readOcean,readOceanDawn,sealOcean,
  pickOcean,crossing,hit,score,target,fixCase,double,homeOK} from './ocean.js'
const execute=(g,...actions)=>actions.reduce(playOcean,g)
const pick=i=>'pick'+i
const date=Date.parse('2027-03-14T00:00:00-05:00')
const pairs=[[0,1],[0,2],[1,2],[1,0],[2,0],[2,1]]
export function formulas(){
  const seen=new Map()
  let total=0
  function tour(g){
    if(g.fills[1].length===3){
      if(!result(g).won)return
      const key=g.fills.map(f=>f.slice().sort().join('')).join('-')
      if(!seen.has(key))seen.set(key,fromReserve(playReserve(g,'serve')))
      total++
      return
    }
    for(const action of options(g))if(action.startsWith('pour'))tour(playReserve(g,action))
  }
  for(const seed of winters.keys())for(const morning of [false,true])plans(newReserve(undefined,seed,morning),tour)
  return {total,seen}
}
const seals=[1,1,1,0,0,0]
const unpack=(o,seed,pair)=>execute(newOcean(o,seed,seals),...pair.map(pick),'send','open')
const count={cases:0,volumes:0,checks:0,missedCafe:0,dawn:0,rescues:0,paired:0}
function reload(g){
  assert.deepEqual(readOcean(JSON.stringify(g)),g)
  count.checks++
}
function aim(g,policy='nearest'){
  const volume=()=>policy==='same'?50:policy==='centre'?target(g).aim:Math.round(target(g).aim/5)*5
  assert.equal(g.mode,'pour')
  g=execute(g,volume(),'serve')
  if(g.mode==='pour'){
    assert.ok(g.first)
    g=execute(g,volume(),'serve')
  }
  assert.equal(g.mode,'finish')
  return g
}
function tryMorning(end){
  const tag=sealOcean(end,date)
  assert.deepEqual(readOceanDawn(JSON.stringify(tag)),tag)
  for(const i of end.picks){
    assert.equal(pickOcean(tag,i,tag.due-1),tag)
    const dawn=pickOcean(tag,i,tag.due+86400000*13)
    const visit=crossing(dawn,end)
    reload(visit)
    let g=playOcean(visit,'open')
    if(fixCase(g)){
      count.rescues++
      g=playOcean(g,'exchange')
      assert.equal(fixCase(g),null)
    }
    const first=g.picks.find(i=>target(g,i))
    assert.ok(first!=null)
    const warmed=execute(g,pick(first),'pour')
    const h=aim(warmed)
    assert.ok(h.won&&h.seals[h.seed]&4)
    reload(h)
    count.dawn++
  }
}
function sweep(){
  const {total,seen}=formulas()
  const rows=[]
  for(const [seed,{name}] of letters.entries()){
    const row={name,formulas:seen.size,alwaysFirst:0,fixed50:0,steps:0,best:0,minMl:100,maxMl:0}
    for(const origin of seen.values()){
      let capable=false,near=false,fixed=false,first=false
      for(const [a,b] of pairs){
        count.cases++
        const start=unpack(origin,seed,[a,b])
        const g=execute(start,pick(a),'pour')
        if(!target(start,a)){assert.equal(g.mode,'pick');continue}
        const t=target(g)
        row.minMl=Math.min(row.minMl,t.aim);row.maxMl=Math.max(row.maxMl,t.aim)
        assert.ok(t.low>=0&&t.high<=100)
        for(let n=0;n<=100;n++){
          assert.equal(hit(playOcean(g,n)),n>=t.low&&n<=t.high)
          count.volumes++
        }
        const end=aim(g,'centre')
        reload(end)
        if(!homeOK(g)){
          assert.equal(end.won,false)
          count.missedCafe++
        }
        if(end.won){
          if(end.first){count.paired++;reload(execute(g,t.aim,'serve'))}
          if(score(end).perfect)capable=true
          if(aim(g).won)near=true
          if(aim(g,'same').won)fixed=true
          if(a<b)first=true
          tryMorning(end)
        }
      }
      assert.ok(capable&&near,'No winning recipe '+seed+' '+JSON.stringify(origin.fills))
      row.best+=Number(capable);row.steps+=Number(near);row.fixed50+=Number(fixed);row.alwaysFirst+=Number(first)
    }
    rows.push(row)
  }
  console.table(rows)
  console.log({winningOrders:total,ratios:seen.size,...count})
}
if(import.meta.url===pathToFileURL(process.argv[1]).href)sweep()
