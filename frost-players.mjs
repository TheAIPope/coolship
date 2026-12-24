// Scripted comparisons. Count a watch setting once, no matter how many
// times a player changes shutters before committing. Always drain at gold.
import {newFrost,nights,playFrost,draft,ready,band,season} from './frost.js'
import {strict as assert} from 'node:assert'
import {pathToFileURL} from 'node:url'
export const doPlan=(g,actions)=>actions.reduce(playFrost,g)
function options(g){
  const paths=[]
  for(const [l,r] of [[1,1],[1,0],[0,1],[0,0]]){
    if((l&&g.lock==='left')||(r&&g.lock==='right'))continue
    const actions=[]
    if(l!==Number(g.left))actions.push('left')
    if(r!==Number(g.right))actions.push('right')
    const h=doPlan(g,actions)
    paths.push({gain:draft(h).gain,actions:actions.concat('wait')})
  }
  return paths
}
export function routes(g){
  const cache=new Map()
  function visit(h){
    const k=[h.batch,h.turn,h.cool,h.left,h.right,h.lock,h.mode].join('/')
    if(cache.has(k))return cache.get(k)
    if(h.mode==='finish')return {n:h.won?1:0,all:1,steps:[]}
    const moves=h.mode==='handoff'?[['partner']]:ready(h)?[['rack']]:options(h).map(x=>x.actions)
    let n=0,all=0,steps=null
    for(const m of moves){
      const result=visit(doPlan(h,m))
      n+=result.n;all+=result.all
      if(result.n&&(!steps||m.length+result.steps.length<steps.length))steps=m.concat(result.steps)
    }
    const result={n,all,steps}
    cache.set(k,result)
    return result
  }
  return visit(g)
}
function policy(g,style){
  while(g.mode!=='finish'){
    if(g.mode==='handoff')g=playFrost(g,'partner')
    else if(ready(g))g=playFrost(g,'rack')
    else if(style==='default')g=playFrost(g,'wait')
    else if(style==='wide')g=doPlan(g,options(g)[0].actions)
    else g=doPlan(g,options(g).filter(x=>x.gain+g.cool<=band(g).high).sort((a,b)=>b.gain-a.gain)[0].actions)
  }
  return g.won
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  for(const bonus of [false,true]){
    const can=nights.map(()=>({}))
    for(const plan of ['full','share']){
      const stats={default:0,wide:0,greedy:0,planner:0}
      for(const seed of nights.keys()){
        const g=playFrost(newFrost(undefined,seed,bonus),plan)
        const {n,all,steps}=routes(g)
        can[seed][plan]=n>0
        for(const style of ['default','wide','greedy'])stats[style]+=Number(policy(g,style))
        if(n){assert(doPlan(g,steps).won);stats.planner++}
        console.log(seed+1,plan,bonus?'dawn':'night',n+'/'+all,steps?.join(' ')||'out of time')
      }
      console.log(plan,bonus?'dawn':'night',JSON.stringify(stats))
      assert.equal(stats.planner,bonus||plan==='full'?6:5)
    }
    let wins=0
    for(let m=0;m<64;m++){
      const ledger=can.map((_,i)=>m&(1<<i)?'share':'full')
      if(ledger.every((k,i)=>can[i][k])&&season({ledger}).won)wins++
    }
    console.log('Feasible winter plans:',wins,'of 64')
    assert.equal(wins,bonus?35:15)
  }
}
