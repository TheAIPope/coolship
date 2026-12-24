// Deterministic strategy comparison, not an estimate of human behaviour.
// Pair both tour orders against the same four weather cards and timing errors.
import assert from 'node:assert/strict'
import {sunday,visit,readQuiet,paid,funded,draw,route,pourBand} from './quiet-years.js'

const count=Number(process.argv[2]||1000)
const strategies={
  'Study the room':(g)=>route(g)==='attic'?draw(g).mark:pourBand(g).goal,
  'Repeat last Sunday':g=>route(g)==='attic'?2:.60,
  'Read the linen, count six taps':g=>route(g)==='attic'?draw(g).mark:.60,
  'Hold with release error':(g,i)=>route(g)==='attic'?draw(g).mark:Math.min(1,Math.max(0,pourBand(g).goal+((i*13)%17-8)/40)),
  'One slat too wide':g=>route(g)==='attic'?draw(g).mark+1:pourBand(g).goal
}
function run(i,first,policy){
  let g=sunday(i%4)
  function move(a,value){
    const next=visit(g,a,value)
    assert.notEqual(next,g,'blocked '+a)
    g=readQuiet(JSON.stringify(next))
    assert.deepEqual(g,next)
  }
  move('open')
  move(first)
  for(let n=0;n<2;n++){
    move(n?'start':'jump')
    if(route(g)==='attic'){move('adjust',policy(g,i));move('test')}
    else move('pour',policy(g,i))
    if(g.phase==='miss'){
      move('retry')
      if(route(g)==='attic'){move('adjust',draw(g).mark);move('test')}
      else{
        const marks=Math.round(pourBand(g).goal*10)
        for(let t=0;t<marks;t++)move('step')
        move('serve')
      }
    }
    assert.equal(g.phase,'report')
    if(!n)move('next')
  }
  assert.equal(visit(g,'finish').shared,false)
  move(paid(g)===75?'bottle':'finish')
  assert.equal(g.phase,'result')
  return g
}
const scores=[]
for(const [policy,fn] of Object.entries(strategies))for(const first of ['cellar','attic']){
  let broughtLuc=0,keptAndFunded=0,opened=0,short=0
  for(let i=0;i<count;i++){
    const g=run(i,first,fn)
    if(g.visits[0]==='clean')broughtLuc++
    if(!funded(g))short++
    else if(g.shared)opened++
    else keptAndFunded++
  }
  assert.equal(keptAndFunded+opened+short,count)
  if(policy==='Study the room')assert.equal(keptAndFunded,count)
  scores.push({policy,first,broughtLuc,keptAndFunded,opened,short})
}
console.table(scores)
console.log(count*scores.length,'scripted tours. Four wind cards. Each action restored from JSON.')
