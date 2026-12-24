// Independent deterministic tap cadence rehearsal. One move per tempo, no holds,
// keyed to seat order, assist awareness and workload. Not human reaction data.
import assert from 'node:assert/strict'
import {newTimber} from './timber.js'
import {newTap,playTap,tick,helperSeat,orders,readTap,sourceOf} from './tap.js'
const src=sourceOf(newTimber())
let checks=0
function shift(path,helper,special,tempo,policy){
  let g=playTap(newTap(src,path,special),helper)
  let h=0,previous=-1
  // Initial read plus time per tap applies to both policies.
  while(g.mode==='serve'&&h<200){
    if(previous!==g.wave){previous=g.wave;g=tick(g,1100)}
    if(g.mode!=='serve')break
    g=tick(g,tempo)
    if(g.mode!=='serve')break
    const tray=orders(g)
    const options=tray.map((o,i)=>({...o,i})).filter(o=>o.active)
    const helperIndex=helperSeat(g)
    let targets=options.filter(o=>g.beer===null||o.beer===g.beer)
    if(policy==='parallel'&&!g.level){
      targets=targets.filter(o=>o.i!==helperIndex)
      targets.sort((a,b)=>Number(a.beer===g.helper)-Number(b.beer===g.helper))
    }
    const who=targets.find(o=>o.size===g.level)||targets.find(o=>o.size>g.level)
    const move=who?who.size===g.level?'guest'+who.i:who.beer===0?'family':'lantern':g.level?'share':'wait'
    g=playTap(g,move)
    assert.deepEqual(readTap(JSON.stringify(g)),g)
    checks++
    h++
  }
  return g
}
const wins={seated:0,parallel:0}
for(const special of [false,true])for(const path of ['ferry','neighbour'])for(const h of ['jo','nell']){
  for(const player of ['seated','parallel']){
    const runs=[300,400,500,600,700,800,900,1000].map(ms=>shift(path,h,special,ms,player))
    assert.ok(runs.some(g=>g.mode!=='late'))
    wins[player]+=runs.filter(g=>g.mode!=='late').length
    console.log(special?'dawn':'busy',path,h,player,runs.map(g=>g.mode==='late'?'-':g.helped+'h/'+g.left).join(' '))
  }
}
console.log({checks,wins})
assert.ok(wins.parallel>wins.seated)
