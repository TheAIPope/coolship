import test from 'node:test'
import assert from 'node:assert/strict'
import {newRoad,readRoad,stops,beginShift,train,ticket,aim,canToast,toastRisk,startPull,flow,rush,showLine,
  releaseTap,ended,finishShift} from './fair.js'

const reload=b=>readRoad(JSON.stringify(b))
function at(stop,skill='steady'){
  const b=newRoad()
  b.open=stop
  for(let i=0;i<stop;i++)assert.ok(train(b,skill))
  return b
}
function pull(b,target=aim(b).target,tap=aim(b).tap){
  assert.ok(startPull(b,tap))
  const a=aim(b)
  const spill=flow(b,(target-b.run.fill)/a.rate)
  const result=releaseTap(b)
  assert.equal(spill,result.kind==='spill'&&!result.under)
  return result
}
function serve(b){
  let result
  do{result=pull(b)}while(result.kind==='switch')
  assert.equal(result.kind,'served')
  return result
}
function play(b,i,served=stops[i].count){
  const r=beginShift(b,i,527)
  while(!ended(r))r.order<served?serve(b):pull(b,1)
  return finishShift(b)
}

test('The first shift teaches one tap, allows top-ups and never starts on the wrong handle',()=>{
  const b=newRoad()
  assert.throws(()=>beginShift(b,1,1))
  assert.throws(()=>beginShift(b,0,1,true))
  const r=beginShift(b,0,1)
  assert.equal(aim(b).tap,0)
  assert.equal(finishShift(b),null)
  assert.equal(startPull(b,1),false)
  assert.equal(r.tries,0)
  assert.throws(()=>releaseTap(b))
  assert.equal(pull(b,.18).kind,'low')
  assert.equal(r.order,0)
  assert.ok(r.short)
  const s=serve(b)
  assert.equal(s.points,60)
  assert.equal(s.perfect,false)
  assert.equal(s.short,true)
  assert.equal(r.short,false)
  assert.equal(r.fill,0)
  assert.equal(r.order,1)
})

test('A returning guest repeats the first ticket after reload. Remembering adds 60 points, no extra cheer',()=>{
  for(const stop of [0,1]){
    const b=at(stop)
    beginShift(b,stop,23198)
    const first=ticket(b.run)
    assert.equal(showLine(b.run),false)
    for(let i=0;i<3;i++)serve(b)
    const reveal=reload(b)
    assert.deepEqual(ticket(reveal.run),{...first,repeat:true,blind:true})
    assert.equal(showLine(reveal.run),true)
    assert.equal(showLine(reveal.run),false)
    assert.equal(ticket(reload(reveal).run).blind,false)
    const remembered=serve(b),shown=serve(reveal)
    assert.equal(remembered.memory,true)
    assert.equal(shown.memory,false)
    assert.equal(remembered.points,shown.points+60)
    assert.equal(reveal.run.cheers,b.run.cheers)
    assert.equal(b.run.cheers,4)
  }
})

test('A missed first pour skips recall. Underfilling a repeat reveals its line and lets you recover',()=>{
  const b=newRoad()
  beginShift(b,0,512)
  const miss=reload(b)
  pull(miss,1)
  serve(miss)
  serve(miss)
  assert.ok(!ticket(miss.run).repeat)
  assert.equal(serve(miss).memory,false)
  for(let i=0;i<3;i++)serve(b)
  assert.ok(ticket(b.run).blind)
  const tooMuch=reload(b)
  assert.equal(pull(tooMuch,1).memory,false)
  assert.equal(pull(b,.1).kind,'low')
  assert.equal(ticket(b.run).blind,false)
  const result=serve(reload(b))
  assert.equal(result.short,true)
  assert.equal(result.memory,false)
})

function houseSpecial(stop,seed=123){
  const b=at(stop)
  beginShift(b,stop,seed)
  for(let i=0;i<5;i++)serve(b)
  return b
}
test('Both taps are legal for the sixth guest. A matching mix gives 80 points and a second cheer',()=>{
  const b=houseSpecial(2)
  const a=aim(b)
  assert.equal(a.recipe,.5)
  const single=reload(b)
  const target=a.target+a.margin*.6 // Compare two non-perfect fills.
  assert.equal(startPull(b,2),false)
  assert.equal(pull(b,target/2,1).kind,'mix')
  assert.equal(b.run.short,false)
  const resumed=reload(b)
  assert.deepEqual(resumed,b)
  const matched=pull(resumed,target,0)
  const plain=pull(single,target,0)
  assert.equal(matched.recipeHit,true)
  assert.equal(plain.kind,'served')
  assert.equal(plain.recipeHit,false)
  assert.equal(matched.points,plain.points+80)
  assert.equal(resumed.run.cheers,single.run.cheers+1)
  assert.equal(resumed.run.served,single.run.served)
})

test('All three recipe ratios work in either order. Toast is unavailable on the special alone',()=>{
  const seen=new Set()
  for(let seed=1;seed<32;seed++){
    const b=houseSpecial(3,seed)
    const {target,recipe}=aim(b)
    seen.add(recipe)
    assert.equal(toastRisk(b.run),false)
    for(const tap of [0,1]){
      const order=reload(b)
      assert.equal(pull(order,target*(tap?recipe:1-recipe),tap).kind,'mix')
      const result=pull(order,target,1-tap)
      assert.ok(result.perfect&&result.recipeHit)
      assert.equal(canToast(order.run),true)
    }
  }
  assert.deepEqual(seen,new Set([.25,.5,.75]))
})

test('Recipe tolerance is eight percentage points and never overrides a spill',()=>{
  for(const [ratio,hit] of [[.421,true],[.579,true],[.419,false],[.581,false]]){
    const b=houseSpecial(2)
    assert.equal(pull(b,.8*ratio,1).kind,'mix')
    assert.equal(pull(b,.8,0).recipeHit,hit)
  }
  const b=houseSpecial(2)
  pull(b,.5,1)
  const spill=pull(b,1,0)
  assert.equal(spill.kind,'spill')
  assert.equal(spill.recipeHit,false)
  assert.equal(spill.points,0)
})

test('A layered toast survives reload mid-glass, pays double once and remembers both colours',()=>{
  let b=at(4,'bold')
  beginShift(b,4,1353)
  serve(b)
  assert.equal(ticket(b.run).parts.length,3)
  const plain=aim(b)
  assert.ok(toastRisk(b.run))
  assert.ok(aim(b).margin<plain.margin)
  assert.equal(pull(b).kind,'switch')
  assert.equal(aim(b).tap,1-plain.tap)
  assert.equal(startPull(b,plain.tap),false)
  assert.equal(canToast(b.run),false)
  const restored=reload(b)
  assert.deepEqual(restored,b)
  assert.deepEqual(aim(restored),aim(b))
  const expected=serve(b)
  b=restored
  const actual=serve(b)
  assert.deepEqual(actual,expected)
  assert.ok(actual.red>0&&actual.red<1)
  assert.equal(actual.points,2*(60+20+40+30+8))
  assert.equal(b.run.cheers,3)
  assert.equal(b.run.served,2)
  assert.equal(toastRisk(b.run),false)
  assert.equal(serve(b).toast,false)
})

test('Overpour still spills even on the highest band with all four Steady lessons',()=>{
  const b=at(4)
  const r=beginShift(b,4,3)
  for(let i=0;i<64&&ticket(r).parts.at(-1).target!==.89;i++)r.seed=i
  assert.equal(ticket(r).parts.at(-1).target,.89)
  assert.equal(pull(b).kind,'switch')
  const a=aim(b)
  assert.equal(a.target+a.margin,.99)
  const result=pull(b,2)
  assert.equal(result.kind,'spill')
  assert.equal(result.fill,1)
  assert.equal(r.cheers,0)
  assert.equal(r.miss,1)
})

test('A toast can be withdrawn before a pour and is spent even on a miss',()=>{
  const b=at(3)
  const r=beginShift(b,3,15)
  assert.ok(toastRisk(r))
  assert.ok(toastRisk(r))
  assert.ok(toastRisk(r))
  const result=pull(b,2)
  assert.equal(result.kind,'spill')
  assert.equal(result.fill,1)
  assert.equal(r.cheers,0)
  assert.equal(r.miss,1)
  assert.equal(r.spent,true)
  assert.equal(canToast(r),false)
})

test('Replay keeps personal bests and stars. Only a first win unlocks the next lesson',()=>{
  const b=newRoad()
  assert.equal(play(b,0,1).stars,0)
  assert.equal(b.open,0)
  assert.equal(play(b,0,2).stars,1)
  assert.equal(b.open,1)
  assert.ok(train(b,'bold'))
  assert.equal(train(b,'steady'),false)
  const best=play(b,0)
  assert.equal(best.stars,3)
  assert.equal(best.advance,false)
  assert.equal(play(b,0,0).prior,best.points)
  assert.equal(b.best[0],best.points)
  assert.equal(b.stars[0],3)
  assert.equal(b.open,1)
  assert.equal(b.run,null)
  assert.equal(finishShift(b),null)
})

test('Perfect tour awards the cup, retraining preserves every venue and record',()=>{
  let b=newRoad()
  for(let i=0;i<5;i++){
    assert.equal(b.cup,false)
    assert.equal(play(b,i).stars,3)
    b=reload(b)
    if(i<4)assert.ok(train(b,'bold'))
  }
  assert.ok(b.cup)
  const before=reload(b)
  assert.equal(train(b,'steady'),false)
  // Reassignment clears only the point allocation, as in the Skills screen.
  b.training=[]
  assert.equal(train(b,'other'),false)
  for(let i=0;i<4;i++)assert.ok(train(b,'steady'))
  b=reload(b)
  assert.deepEqual({...b,training:before.training},before)
  beginShift(b,4,1)
  beginShift(before,4,1)
  assert.ok(aim(b).margin>aim(before).margin)
  assert.ok(serve(b).points<serve(before).points)
  assert.equal(train(b,'bold'),false)
})

test('Last Call keeps going past the tour length and ends exactly at three spills',()=>{
  let b=at(1)
  beginShift(b,0,1,true)
  assert.equal(toastRisk(b.run),false)
  for(let i=0;i<18;i++){
    assert.equal(ticket(b.run).level,Math.min(4,1+Math.floor(i/3)))
    assert.ok(!ticket(b.run).recipe&&!ticket(b.run).blind)
    serve(b)
  }
  for(let miss=1;miss<=3;miss++){
    if(miss===3)b=reload(b)
    assert.equal(pull(b,1).kind,'spill')
    assert.equal(b.run.miss,miss)
    assert.equal(ended(b.run),miss===3)
    if(miss<3)assert.equal(finishShift(b),null)
  }
  assert.equal(startPull(b,aim(b).tap),false)
  const result=finishShift(b)
  assert.ok(result.points>0)
  assert.equal(b.lastBest,result.points)
  assert.equal(b.longest,18)
  assert.equal(b.open,1)
  assert.equal(b.cup,false)
  assert.deepEqual(b.best,newRoad().best)
  assert.deepEqual(b.stars,newRoad().stars)
  beginShift(b,1,5,true)
  for(let i=0;i<3;i++)pull(b,1)
  assert.equal(finishShift(b).prior,result.points)
  assert.equal(b.longest,18)
  assert.equal(b.lastBest,result.points)
})

test('Rush Hour turns short pours into misses on the tenth guest, then narrows the band',()=>{
  const b=at(4)
  const r=beginShift(b,4,232,true)
  for(let n=0;n<8;n++)serve(b)
  assert.equal(rush(r),false)
  assert.equal(pull(b,.05).kind,'low')
  assert.equal(r.miss,0)
  serve(b)
  assert.equal(rush(r),true)
  const under=pull(b,.05)
  assert.equal(under.kind,'spill')
  assert.equal(under.under,true)
  assert.equal(r.miss,1)
  assert.equal(r.order,10)
  assert.equal(r.fill,0)
  const early=aim(b)
  for(let n=0;n<15;n++)serve(b)
  assert.ok(aim(b).margin<early.margin)
  assert.ok(aim(b).rate>early.rate)
})

test('Malformed road saves recover locally. A damaged pour keeps the tour',()=>{
  for(const raw of [null,'{',JSON.stringify({open:1}),JSON.stringify({...newRoad(),open:8})]){
    assert.deepEqual(readRoad(raw),newRoad())
  }
  const b=newRoad()
  play(b,0)
  train(b,'steady')
  const prior=reload(b)
  beginShift(b,1,246)
  for(const broken of [{leg:10},{stop:2},{order:2},{ruby:.8},{fill:99},{miss:-1}]){
    assert.deepEqual(reload({...b,run:{...b.run,...broken}}),prior)
  }
})
