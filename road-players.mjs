// Deterministic timing sweep. These are assumptions about finger release,
// not observations of players or a model of whether someone enjoyed a shift.
import assert from 'node:assert/strict'
import {newRoad,beginShift,stops,train,canToast,toastRisk,aim,startPull,flow,releaseTap,ended,finishShift,rush,showLine} from './fair.js'

const people=[
  {name:'Novice',lag:.100,jitter:.155,recall:.065},
  {name:'Returning',lag:.035,jitter:.115,recall:.045},
  {name:'Skilled',lag:0,jitter:.070,recall:.025}
]
// Pair each order, layer and top-up across all strategies even if a previous
// glass spilled in one arm. Use the same random order ticket in each pair.
function noise(seed,r){
  let n=seed^Math.imul(r.order+11,2654435761)^Math.imul(r.leg+1,739459)^Math.imul(r.tries+1,4787)
  function next(){
    n=(n+0x6D2B79F5)|0
    let z=Math.imul(n^n>>>15,1|n)
    z=(z+Math.imul(z^z>>>7,61|z))^z
    return (((z^z>>>14)>>>0)+.5)/4294967296
  }
  return Math.sqrt(-2*Math.log(next()))*Math.sin(2*Math.PI*next())
}
const strategies=[
  {skill:'steady'},
  {skill:'bold'},
  {skill:'steady',toast:true},
  {skill:'bold',toast:true},
  {skill:'steady',early:true},
  {skill:'steady',early:true,adaptive:true}
]
function shift(p,plan,index,seed,last=false){
  // Condition on having reached this stop. This yields a full sample for
  // Brussels rather than retaining just the most fortunate early runs.
  const b=newRoad()
  b.open=index
  for(let i=0;i<index;i++)assert.ok(train(b,plan.skill))
  const r=beginShift(b,index,seed,last)
  let time=0,tops=0,firstFill,bonus=false,opportunity=false,specialMiss=false
  while(!ended(r)){
    if(plan.toast&&canToast(r)&&r.order===(index===3?4:6))assert.ok(toastRisk(r))
    if(plan.reveal&&aim(b).blind)assert.ok(showLine(r))
    let a=aim(b)
    let tap=a.tap,goal=a.target,random=noise(seed,r)
    if(a.blind){
      // Reconstruct the actual first pour by eye. Recall noise is measured in
      // fractions of glass height, independent from this pull's timing error.
      goal=firstFill+p.recall*noise(seed^0xb42f20d3,r)
    }
    if(a.recipe&&!plan.single){
      if(!r.tries){
        // Measure the smaller share first. Pair the final pull timing with
        // the single-tap arm, using a separate draw for this extra pour.
        tap=a.recipe<=.5?1:0
        goal=a.target*Math.min(a.recipe,1-a.recipe)
        random=noise(seed^0x3110ac79,r)
      }else{
        const cherry=a.target*a.recipe-r.ruby
        tap=cherry>(a.target-r.fill)/2?1:0
        random=noise(seed,{...r,tries:r.tries-1})
      }
    }
    const compensate=plan.early&&(!plan.adaptive||!rush(r))
    const offset=p.lag+p.jitter*random-(compensate ? .110 : 0)
    assert.ok(startPull(b,tap))
    a=aim(b) // The free choice of pump changes the flow rate.
    const seconds=Math.max(.055,(goal-r.fill)/a.rate+offset)
    time+=Math.min(seconds,(a.target+a.margin-r.fill)/a.rate)
    flow(b,seconds)
    const outcome=releaseTap(b)
    if(outcome.kind==='low')tops++
    if(r.order===1&&outcome.kind==='served')firstFill=outcome.fill
    if(a.repeat||a.recipe){
      opportunity=true
      if(outcome.memory||outcome.recipeHit)bonus=true
      if(outcome.kind==='spill')specialMiss=true
    }
    assert.ok(r.tries<=50&&r.order<1000,'Run failed to terminate '+p.name+' '+JSON.stringify(plan)+' '+seed)
  }
  const result=finishShift(b)
  assert.ok(result&&(!last||result.miss===3))
  return {...result,time,tops,opportunity,bonus,specialMiss}
}
const trials=500
const mean=xs=>xs.reduce((n,v)=>n+v,0)/xs.length
const pct=xs=>(100*mean(xs)).toFixed(1)+'%'
const seeds=Array.from({length:trials},(_,i)=>Math.imul(i+3209,1700533073)>>>0)
const tour=[],endless=[]
for(const p of people){
  for(const plan of strategies){
    const row={player:p.name,style:plan.skill+(plan.adaptive?' adapt':plan.early?' 110ms early':plan.toast?' toast':'')}
    if(!plan.adaptive)stops.forEach((stop,i)=>{
      const games=seeds.map(n=>shift(p,plan,i,n))
      row[stop.name]=pct(games.map(g=>g.win))
      if(i===4){
        row['Cup points']=Math.round(mean(games.map(g=>g.points)))
        row['Cup 3 stars']=pct(games.map(g=>g.stars===3))
        row['Cup top-ups']=mean(games.map(g=>g.tops)).toFixed(1)
      }
    })
    if(!plan.adaptive)tour.push(row)
    if(plan.toast)continue
    const calls=seeds.slice(0,100).map(n=>shift(p,plan,4,n,true))
    const served=calls.map(g=>g.served).sort((a,b)=>a-b)
    endless.push({player:p.name,style:row.style,median:served[49],p90:served[89],
      'mean points':Math.round(mean(calls.map(g=>g.points))),
      'tap seconds':Math.round(mean(calls.map(g=>g.time)))})
  }
}
console.log('Scripted fair win rate per venue, 500 paired seeds each. Recall + mix. Toast on guests 5 / 7 at Station / Brussels.')
console.table(tour)
console.log('Last Call, 100 paired runs per style after four skill points. Adapt aims early until Rush Hour, then at center.')
console.table(endless)
const specials=[]
for(const p of people){
  for(const [index,stop] of stops.entries()){
    const memory=index<2
    const pairs=seeds.map(seed=>[
      shift(p,{skill:'steady',reveal:memory,single:!memory},index,seed),
      shift(p,{skill:'steady'},index,seed)
    ]).filter(([base])=>base.opportunity)
    for(const [base,play] of pairs){
      assert.ok(play.opportunity&&!base.bonus)
      if(!memory)assert.ok(base.served===base.cheers)
    }
    const rates=key=>[0,1].map(i=>pct(pairs.map(pair=>pair[i][key]))).join(' → ')
    specials.push({player:p.name,venue:stop.name,pairs:pairs.length,
      choice:memory?'reveal → recall':'single → mix',
      bonus:pct(pairs.map(([,play])=>play.bonus)),
      'guest spill':rates('specialMiss'),'shift win':rates('win'),
      'score delta':Math.round(mean(pairs.map(([base,play])=>play.points-base.points)))})
  }
}
console.log('Special guests only. All Steady, no toast. Excludes missed first orders where no repeat was offered.')
console.table(specials)
