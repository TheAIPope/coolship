// TZ=America/New_York node bottle-players.mjs 120
// Scripted player strategies. Compare all of them against the same shelf
// glass, available stock and order size. An exhaustive search sets the ceiling.
import assert from 'node:assert/strict'
import {newGame,brew,advance,harvest,release,preview} from './sim.js'
import {promise} from './bequests.js'
import {beginNight,layDown,drawDawn,seal,readBook,bookKey} from './night-watch.js'
import {pairOptions,startPair} from './night-pair.js'
import {invite,backGlass,rememberLesson} from './mentor.js'
import {demoBottle} from './pair-table.js'
import {remembered,available,blendTrial,suggest,suggestPour} from './bottle-trial.js'
import {counterPour,fairCellar} from './trial-recipe.js'

const seeds=Number(process.argv[2]||20)
assert.ok(Number.isSafeInteger(seeds)&&seeds>0)
const copy=x=>JSON.parse(JSON.stringify(x))
const evening=+new Date(2026,11,21,21)
const day=86400000
const add=(a,id)=>({...a,[id]:(a[id]||0)+10})
const liters=s=>s.barrels.reduce((n,b)=>n+b.liters,0)
const table=new Map()
const cases=new Map()
const stats={fixtures:0,distinctRecipes:0,confirmations:0,empty:0,short:0,reserved:0,
  fruitMissing:0,closestMissing:0,singleBest:0,oneTapAsClose:0,profitVsTaste:0,
  firstTipStops:0,firstStopCanImprove:0,hintStops:0,averageTipFit:0,firstTwoClose:0,finalTip:0,
  hintedDrops:0,steps:0,oldPick:0,newPick:0,unvoted:0}

function original(b,seed,recipe){
  const w=beginNight(b,seed,evening)
  w.vat.pearGift=true
  let t=evening
  for(const choice of [recipe%2,Math.floor(recipe/2)%3,Math.floor(recipe/6)%2]){
    assert.ok(layDown(w,choice,t))
    t=w.waiting.due
    assert.ok(drawDawn(w,t))
  }
  assert.ok(seal(w,'Last straw '+seed,t))
  return w
}
function shelf(b,seed,mode){
  let w=original(b,seed,seed%12),family
  if(mode==='legacy'){
    delete w.origin
    delete w.reveals
  }else if(mode!=='single'){
    const prev=w
    const op=pairOptions(prev,true)
    const t=evening+4*day
    w=startPair(prev,op[seed%op.length],t,true)
    assert.ok(invite(w,prev,seed%3))
    assert.ok(backGlass(w,'old',t))
    assert.ok(drawDawn(w,w.waiting.due+7*day))
    if(mode!=='unvoted')w.favorite=mode
    assert.ok(seal(w,'Sunday sample '+seed,evening+13*day))
    family=rememberLesson({},w)
  }
  // A different bottle in progress, and the older favourite can already
  // have fallen off the 48-bottle shelf. Only the snapshot survives.
  const active=beginNight(b,seed+155,evening+14*day)
  assert.ok(layDown(active,0,active.started))
  const raw=JSON.stringify({active,count:56,rev:201,shelf:[w],family})
  const saved=readBook({getItem:k=>k===bookKey?raw:null})
  assert.equal(saved.shelf.length,1)
  assert.equal(saved.active.waiting.due,active.waiting.due)
  return saved
}
function *fixtures(seed){
  const base=newGame(seed)
  yield ['v19 without diary',base,shelf(base.barrels[seed%4],seed,'legacy')]
  const year=newGame(seed)
  brew(year,[5,6],seed%3)
  const source=year.barrels[seed%6]
  const old=shelf(source,seed,'old')
  const unvoted=shelf(source,seed,'unvoted')
  for(let i=1;i<=5+(seed%6);i++){
    advance(year)
    if(i===2)harvest(year,seed%6+1)
    if(i===3&&seed%2)harvest(year,(seed+1)%6+1)
  }
  yield ['prior favourite',year,old]
  const changed=copy(year)
  release(changed,{[source.id]:source.liters},'Old beer sold')
  yield ['source gone',changed,unvoted]
  const protectedYear=copy(year)
  promise(protectedYear,source.id,1,4)
  yield ['reserved',protectedYear,shelf(year.barrels[4],seed,'new')]
  const short=copy(year)
  const rows=Object.fromEntries(short.barrels.map(b=>[b.id,b.liters]))
  rows[1]-=10
  rows[3]-=10*(1+seed%3)
  release(short,rows,'Supper orders')
  yield ['two to four pours',short,shelf(year.barrels[2],seed,'single')]
  const unavailable=copy(short)
  promise(unavailable,1,1,1)
  promise(unavailable,3,1,8)
  yield ['all reserved',unavailable,old]
}

// No order-dependent bonus. Try each distinct feasible recipe only once.
function *recipes(ids,limit,goal,parts=[],start=0){
  if(parts.length===goal){yield parts;return}
  for(let i=start;i<ids.length;i++){
    const id=ids[i]
    if(!limit[id])continue
    limit[id]--
    yield* recipes(ids,limit,goal,[...parts,id],i)
    limit[id]++
  }
}
const closest=(a,b)=>!a||b.fit>a.fit||b.fit===a.fit&&b.price>a.price?b:a
const bestPrice=(a,b)=>!a||b.price>a.price||b.price===a.price&&b.fit>a.fit?b:a
function summarize(s,target,ids){
  const r=blendTrial(s,target,ids)
  assert.ok(r&&Number.isFinite(r.fit)&&r.fit>=0&&r.fit<=100)
  assert.equal(r.total,ids.length*10)
  assert.equal(r.preview.bottles,Math.floor(r.total*4/3))
  const noFruit=!!target.fruit&&!ids.some(id=>s.barrels[id-1].fruit===target.fruit)
  assert.equal(!!r.missingFruit,noFruit)
  return {ids,fit:r.fit,price:r.preview.price,empty:ids.some(id=>r.amounts[id]===s.barrels[id-1].liters)}
}
function run(stage,s,book){
  stats.fixtures++
  const before=JSON.stringify({s,book})
  const w=book.shelf[0],target=remembered(w)
  const expected=w.favorite==='old'?w.pair:w
  assert.deepEqual(target.profile,expected.profile)
  assert.equal(target.label,expected.label)
  assert.equal(target.old,expected===w.pair)
  assert.equal(target.voted,!!w.favorite)
  stats[w.favorite==='old'?'oldPick':w.favorite==='new'?'newPick':'unvoted']++
  const stock=available(s)
  const ids=stock.map(b=>b.id)
  const limit=Object.fromEntries(stock.map(b=>[b.id,Math.floor(b.liters/10)]))
  const goal=Math.min(6,Object.values(limit).reduce((a,n)=>a+n,0))
  assert.deepEqual(ids.slice().sort(),s.barrels.filter(b=>b.liters>=10&&!b.promise).map(b=>b.id).sort())
  for(const b of s.barrels){
    if(b.promise)stats.reserved++
    if(!ids.includes(b.id))assert.equal(blendTrial(s,target,[b.id]),null)
    else if(limit[b.id]<6)assert.equal(blendTrial(s,target,Array(limit[b.id]+1).fill(b.id)),null)
  }
  assert.equal(blendTrial(s,target,[]),null)
  if(!goal){
    stats.empty++
    assert.equal(suggest(s,target,[]),null)
    assert.equal(JSON.stringify({s,book}),before)
    return
  }
  if(goal<6)stats.short++
  let best,profit,one
  for(const id of ids)one=closest(one,summarize(s,target,[id]))
  for(const parts of recipes(ids,limit,goal)){
    const p=summarize(s,target,parts)
    best=closest(best,p)
    profit=bestPrice(profit,p)
    stats.distinctRecipes++
  }
  // A fixed list of taps or a policy that looks at the glass after each tap.
  function play(next){
    const chosen=[],left={...limit}
    for(let i=0;i<goal;i++){
      const open=ids.filter(id=>left[id]>0)
      const id=next(chosen,open,left)
      assert.ok(open.includes(id),'Choice must be a free barrel with stock')
      chosen.push(id)
      left[id]--
    }
    const result=summarize(s,target,chosen)
    assert.ok(result.fit<=best.fit)
    return result
  }
  const starter=play((p,open)=>open[p.length%open.length])
  const loyal=play((p,open)=>open.includes(target.id)?target.id:open[0])
  const reserve=play((p,open,left)=>{
    // Keep the last 10 L and the oldest beer whenever another barrel can fill the glass.
    const rank=id=>Number(left[id]===1)*2+Number(s.barrels[id-1].age>=12)
    const low=Math.min(...open.map(rank))
    return open.filter(id=>rank(id)===low).map(id=>summarize(s,target,[...p,id])).reduce(closest,null).ids.at(-1)
  })
  let priorFit=0,tipStop=false
  const hint=play((p,open)=>{
    const id=suggest(s,target,p)
    assert.equal(suggest(copy(s),copy(target),p.slice()),id)
    const bestNext=open.map(id=>summarize(s,target,[...p,id])).reduce(closest,null)
    if(id===null){
      assert.ok(p.length&&bestNext.fit<=priorFit)
      if(!tipStop){
        stats.firstTipStops+=p.length===1
        stats.firstStopCanImprove+=p.length===1&&best.fit>priorFit
        stats.hintStops++
        stats.averageTipFit+=priorFit
        stats.firstTwoClose+=p.length<=2&&priorFit>=90
        tipStop=true
      }
      priorFit=bestNext.fit
      return bestNext.ids.at(-1)
    }
    const row=summarize(s,target,[...p,id])
    assert.equal(row.fit,bestNext.fit)
    if(row.fit<priorFit)stats.hintedDrops++
    stats.steps++
    priorFit=row.fit
    return id
  })
  if(!tipStop)stats.finalTip++
  assert.equal(suggest(s,target,hint.ids),null)
  if(target.fruit&&!stock.some(b=>b.fruit===target.fruit)){
    stats.fruitMissing++
    if(best.fit>=90)stats.closestMissing++
  }
  if(new Set(best.ids).size===1)stats.singleBest++
  if(one.fit>=best.fit)stats.oneTapAsClose++
  if(best.fit>profit.fit)stats.profitVsTaste++
  const cell=cases.get(stage)??{stage,n:0,reachable:0,averageBest:0,starter:0,hint:0}
  cell.n++
  cell.reachable+=best.fit>=90
  cell.averageBest+=best.fit
  cell.starter+=starter.fit
  cell.hint+=hint.fit
  cases.set(stage,cell)
  for(const [strategy,result] of Object.entries({starter,loyal,reserve,hint,profit,exhaustive:best})){
    const row=table.get(strategy)??{strategy,n:0,fit:0,price:0,veryClose:0,emptied:0,hitBest:0}
    row.n++
    row.fit+=result.fit
    row.price+=result.price
    row.veryClose+=result.fit>=90
    row.emptied+=result.empty
    row.hitBest+=result.fit===best.fit
    table.set(strategy,row)
    // A release is a separate, explicit action, here only on an isolated copy.
    const amounts=result.ids.reduce(add,{})
    const checked=blendTrial(s,target,result.ids)
    assert.deepEqual(checked.amounts,amounts)
    assert.deepEqual(checked.preview,preview(s,amounts))
    assert.deepEqual(checked,blendTrial(copy(s),copy(target),result.ids.slice().reverse()))
    const sold=copy(s)
    release(sold,checked.amounts,target.label)
    assert.equal(sold.cash-s.cash,checked.preview.price)
    assert.equal(liters(s)-liters(sold),goal*10)
    assert.equal(sold.releases[0].bottles,checked.preview.bottles)
    for(const b of s.barrels)assert.equal(b.liters-sold.barrels[b.id-1].liters,amounts[b.id]||0)
    stats.confirmations++
  }
  assert.equal(JSON.stringify({s,book}),before,'Testing or declining a trial changed brewery or shelf')
}
function demo(){
  const s=fairCellar(),before=copy(s)
  const target=remembered(demoBottle())
  const stock=available(s).map(b=>b.id)
  const limit=Object.fromEntries(available(s).map(b=>[b.id,Math.floor(b.liters/10)]))
  const wins=m=>!!m&&m.fit>=90&&(m.amounts[4]||0)<s.barrels[3].liters
  const report={legal:0,close:0,win:0,rescued:0,lostAfterSwap:0}
  for(const ids of recipes(stock,limit,6)){
    const check=blendTrial(s,target,ids)
    const swap=counterPour(s,target,ids)
    report.legal++
    report.close+=check.fit>=90
    report.win+=wins(check)
    report.rescued+=!wins(check)&&wins(swap?.mix)
    report.lostAfterSwap+=wins(check)&&!!swap&&!wins(swap.mix)
    if(swap){
      assert.equal(swap.ids.filter((id,i)=>id!==ids[i]).length,1)
      assert.deepEqual(swap.mix,blendTrial(s,target,swap.ids))
    }
  }
  function follow(start,tip){
    const ids=start.slice()
    while(ids.length<6){
      const id=tip(s,target,ids)
      if(id==null)break
      assert.ok(stock.includes(id))
      ids.push(id)
    }
    assert.equal(tip(s,target,ids),null)
    const r=blendTrial(s,target,ids)
    const swap=counterPour(s,target,ids)
    return {start:start.join('')||tip.name,ids:ids.join(''),fit:r.fit,price:r.preview.price,
      remaining:s.barrels[3].liters-(r.amounts[4]||0),win:ids.length===6&&wins(r),
      swapFit:swap?.mix.fit,swapWin:ids.length===6&&wins(swap?.mix)}
  }
  const guided=follow([],suggestPour)
  assert.ok(guided.win)
  const starts=stock.map(id=>follow([id],suggestPour))
  const pairs=stock.flatMap(id=>stock.map(next=>follow([id,next],suggestPour)))
  assert.ok([...starts,...pairs].every(r=>r.ids.length===6))
  console.table([follow([],suggest),guided,...starts,...pairs])
  console.log({fair:report,winAfterOneFreePour:starts.filter(r=>r.win).length,
    winAfterTwoFreePours:pairs.filter(r=>r.win).length})
  assert.deepEqual(copy(s),before)
}
demo()
for(let seed=1;seed<=seeds;seed++)for(const args of fixtures(seed))run(...args)
const avg=(row,k)=>Math.round(row[k]/row.n*10)/10
console.table([...cases.values()].map(r=>({...r,averageBest:avg(r,'averageBest'),starter:avg(r,'starter'),hint:avg(r,'hint')})))
console.table([...table.values()].map(r=>({...r,fit:avg(r,'fit'),price:avg(r,'price')})))
console.log({seeds,...stats,averageTipFit:stats.averageTipFit/stats.hintStops})
