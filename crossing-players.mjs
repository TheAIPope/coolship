// Paired ferry replays. First reconstruct the same storm and the same beer
// from the v54 touch-test orders so that only the deal at the farm changes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {newCase,stepCase,readCase,caseKey} from './winter-case.js'
import {newTimber} from './timber.js'
import {sourceOf} from './tap.js'
import {newCall,stepCherry,readCherry,judge,brief} from './cherry-call.js'

import {newRun,step,readRun,cargo,configs,load,spaces,options,weight,target,band,summary,suggest,pending} from './crossing.js'

const records=JSON.parse(readFileSync(new URL('./scratch/v55/return/v54.json',import.meta.url)))
const receipt=id=>{
  const order=readCase(records[id][caseKey])
  assert.equal(order.phase,'result')
  return order
}
const poorest='takeCase a nellSpace a b sellA a a a b b b tradeBack bottleCase serveCase'
  .split(' ').reduce(stepCase,newCase({source:sourceOf(newTimber()),party:''}))
const first=[[0,1,2],'joPick']
const full=[...first,[4,9,6,7,10],[1,2,5,4],[3,7,10,9],[0,4,9,10],[3,6,5],'goCellar']
const tiny=[...first,[4],[0],[1],[0],[1],'goCellar']
function orchard(order,deal,pours='bb',harvest=full,match=true){
  const h=[...harvest,...pours,...(deal?[deal]:[])].reduce(stepCherry,newCall(order))
  assert.equal(h.phase,'mix')
  assert.equal(h.cover,deal)
  const target=judge(h).target
  const dark=Math.min(h.fruitStock[1],Math.max(6-h.fruitStock[0],match?target:0))
  const g=[...Array(6-dark).fill('ruby'),...Array(dark).fill('black'),
    'restFruit','tastePlain','tasteCherry','serveFruit'].reduce(stepCherry,h)
  assert.equal(g.phase,'result')
  assert.deepEqual(readCherry(JSON.stringify(g)),g)
  return g
}
const growers=receipt('growers')
const orders={
  walkIn:null,
  cash:orchard(growers,'payNell'),
  split:orchard(growers,'splitNell'),
  trade:orchard(growers,'tradeNell'),
  caseShort:orchard(growers,'useCase'),
  stoodBy:orchard(receipt('standing'),'splitNell','aa'),
  soldOut:orchard(receipt('lost'),'payNell'),
  spareBeer:orchard(receipt('debt'),''),
  lightPurse:orchard(receipt('trade'),'payNell','aa'),
  bothShort:orchard(poorest,'useCase','aa',tiny),
  tart:orchard(growers,'splitNell','bb',full,false)
}
const old=JSON.stringify(orders)
assert.deepEqual(orders.cash.mix,orders.split.mix)
assert.deepEqual(orders.cash.mix,orders.trade.mix)
assert.deepEqual(orders.cash.mix,orders.caseShort.mix)
assert.deepEqual(brief(orders.soldOut).numbers,[17,48])
assert.deepEqual(orders.soldOut.draw,[0,2])
assert.equal(judge(orders.lightPurse).cash,4)
assert.ok(!judge(orders.bothShort).market&&!judge(orders.bothShort).protected)
assert.equal(judge(orders.tart).fruitWin,false)

// Check the tilings independently of the game’s collision and rotation code.
// Two poses of a straight crate, four of the L, and one square.
const shape={
  case:[[0,1,2],[0,4,8]],
  fruit:[[0,1,4],[0,1,5],[0,4,5],[1,4,5]],
  ale:[[0,1,4,5]],
  basket:[[0,1],[0,4]]
}
const bits=cells=>cells.reduce((b,i)=>b|(1<<i),0)
const poses=Object.fromEntries(Object.entries(shape).map(([id,turns])=>{
  const masks=[]
  for(const tile of turns)for(let i=0;i<12;i++){
    if(i%4+Math.max(...tile.map(n=>n%4))>3||i+Math.max(...tile)>=12)continue
    masks.push(bits(tile.map(n=>i+n)))
  }
  return [id,masks]
}))
const hand=['fruit','case','basket']
const boardKey=g=>spaces(g).map(c=>c?c[0]:'.').join('')
function tilings(ropes,jo){
  const required=Object.keys(shape).filter(id=>id!==jo)
  function count(mask,i){
    if(i===required.length)return 1
    let sum=0
    for(const p of poses[required[i]])if(!(mask&p))sum+=count(mask|p,i+1)
    return sum
  }
  return count(bits(ropes),0)
}

let checked=0
function act(g,id,save=true){
  const h=step(g,id)
  assert.notEqual(h,g,'Illegal '+id+' for '+boardKey(g)+' with Jo carrying '+g.jo)
  if(save){
    assert.deepEqual(readRun(JSON.stringify(h)),h)
    checked++
  }
  return h
}
const place=(id,x)=>'put:'+id+':'+x.at+':'+x.turn
function fits(g,id){
  const blocked=bits(spaces(g).flatMap((v,i)=>v?[i]:[]))
  const found=options(g,id)
  assert.deepEqual(new Set(found.map(x=>bits(x.cells))),new Set(poses[id].filter(p=>!(p&blocked))))
  return found
}
// Enumerate every *distinct* fully stocked cart for each assignment.
// Rotating a straight crate 180 degrees never earns a second solution.
function plans(start){
  const ropes=spaces(start).flatMap((v,i)=>v==='rope'?[i]:[])
  const result=[]
  for(const job of hand){
    const paths=new Map()
    const required=cargo.filter(id=>id!==job)
    function visit(g,i,path){
      if(i===required.length){
        assert.ok(Math.abs(weight(g))<=1)
        paths.set(boardKey(g),{job,path,margin:band(g),lean:Math.abs(weight(g))})
        return
      }
      const id=required[i]
      const done=new Set()
      for(const x of fits(g,id)){
        const key=bits(x.cells)
        if(done.has(key))continue
        done.add(key)
        const move=place(id,x)
        visit(act(g,move,false),i+1,path.concat(move))
      }
    }
    visit(act(start,'jo:'+job,false),0,['jo:'+job])
    assert.equal(paths.size,tilings(ropes,job),'Board '+ropes+', Jo takes '+job)
    if(ropes.length===2)assert.ok(paths.size,'Each family job should be viable at a full stall')
    result.push(...paths.values())
  }
  assert.ok(result.length,'No one-trip solution on '+ropes)
  return result.sort((a,b)=>b.margin-a.margin||a.lean-b.lean)
}

// Greedy packers leave the first crate where they put it. They do read the
// visible board, but never try another rotation when one already fits.
function firstFit(start,job){
  let g=job?act(start,'jo:'+job):start
  for(const id of ['case','ale','fruit','basket']){
    if(id===job)continue
    const option=options(g,id)[0]
    if(option)g=act(g,place(id,option))
  }
  return g
}
function sail(packed,brake){
  let g=act(packed,'sail')
  for(let i=0;i<3;i++){
    assert.equal(g.phase,'roll')
    assert.ok(target(g)>=0&&target(g)<=100)
    const aim=Math.min(100,Math.max(0,Math.round(brake(g,i))))
    g=act(g,'brake:'+aim)
  }
  assert.equal(g.phase,'arrive')
  const s=summary(g)
  assert.equal(s.clean,g.hit.every(Boolean))
  assert.deepEqual([...s.delivered,...s.missing].sort(),[...cargo].sort())
  assert.equal(s.full,s.missing.length===0)
  return g
}
// Carry all remainders, even after a disastrous crossing. Never deliver a
// case already at the destination or require another visit to the orchard.
function rescue(g){
  let trips=0
  while(!summary(g).full){
    const prior=summary(g)
    assert.ok(trips++<4,'Docked without making progress')
    const fresh=act(g,'again')
    const packed=firstFit(fresh,'')
    for(const id of prior.delivered)assert.ok(!packed.placed[id])
    g=sail(packed,target)
    const after=summary(g)
    assert.ok(!after.first)
    assert.ok(after.delivered.length>prior.delivered.length)
    for(const id of prior.delivered)assert.ok(after.delivered.includes(id))
  }
  return trips
}
const late=(g,i)=>target(g)+[9,11,13][i]
const policies=[
  ['Jo takes case',    'case',   target],
  ['Jo takes fruit',   'fruit',  target],
  ['Jo takes basket',  'basket', target],
  ['alone',         '',       target],
  ['centre brake',  'trim',   ()=>50],
  ['tilted + late', 'tilt',   late],
  ['trim + late',   'trim',   late],
  ['strap + late',  'strap',  late],
  ['follow hints',  'hint',   target],
  ['read the sea',  'trim',   target]
]
function hinted(start){
  let g=start
  for(const id of cargo){
    const move=suggest(g,id)
    assert.ok(move,'No suggestion with '+pending(g).join(',')+' remaining')
    g=act(g,move)
  }
  assert.deepEqual(pending(g),[])
  return g
}
const scores=Object.fromEntries(policies.map(([id])=>[id,{oneTrip:0,clean:0,goods:0,drops:0,extraTrips:0}]))
const counts={},examples=[],lessons={}
let paired=0,solved=0
for(const [label,orchard] of Object.entries(orders)){
  for(let seed=0;seed<configs.length;seed++){
    const initial=newRun(orchard,seed)
    assert.deepEqual(readRun(JSON.stringify(initial)),initial)
    const card=load(initial)
    if(orchard){
      const j=judge(orchard)
      for(const prop of ['cash','market','protected','fruitWin'])assert.equal(card[prop],j[prop],label+' '+prop)
      assert.equal(card.who,brief(orchard).who)
      if(label==='soldOut')assert.equal(card.number,48)
    }
    const candidates=plans(initial)
    const key='tide '+(seed+1)+(card.market?' full':' short')
    const count=Object.fromEntries(hand.map(job=>[job,candidates.filter(p=>p.job===job).length]))
    if(counts[key])assert.deepEqual(count,counts[key])
    counts[key]=count
    paired++
    solved+=candidates.length
    const tried={}
    for(const [id,method,brake] of policies){
      const best=method==='trim'?candidates[0]:['tilt','strap'].includes(method)?candidates.at(-1):null
      let packed=method==='hint'?hinted(initial):best?best.path.reduce((h,x)=>act(h,x),initial):firstFit(initial,method)
      if(method==='strap'&&card.cash>=8){
        const secured=act(packed,'strap')
        assert.equal(summary(secured).cash,card.cash-8)
        assert.equal(band(secured),band(packed)+6)
        packed=secured
      }
      const g=sail(packed,brake)
      const s=summary(g),result=scores[id]
      tried[id]=s.first
      result.oneTrip+=Number(s.first)
      result.clean+=Number(s.clean)
      result.goods+=s.delivered.length
      result.drops+=Number(!!s.lost)
      result.extraTrips+=rescue(g)
      if(id==='read the sea'){
        assert.ok(s.first&&s.full&&s.clean)
        assert.deepEqual(act(g,'retry'),{...initial,lit:1<<seed})
      }
    }
    if(!tried['Jo takes fruit'])examples.push([label,seed,candidates[0].path])
    // Same ideal load, identical two mistakes. What did the grower buy with the split?
    if(['split','trade'].includes(label)){
      const packed=candidates[0].path.reduce((h,x)=>act(h,x),initial)
      const crossed=sail(packed,(g,i)=>i===0?target(g):target(g)>50?0:100)
      const r=summary(crossed)
      assert.equal(r.first,label==='split')
      assert.equal(r.saved,label==='split')
      const log=lessons[label]??={cash:card.cash,layouts:0,full:0,relief:0}
      log.layouts+=candidates.length
      log.full+=Number(r.first)
      log.relief+=rescue(crossed)
    }
  }
}
assert.equal(JSON.stringify(orders),old,'A ferry changed the grower’s receipt')
assert.equal(scores['read the sea'].oneTrip,paired)
assert.equal(scores['follow hints'].oneTrip,paired)
assert.ok(scores['trim + late'].oneTrip>scores['tilted + late'].oneTrip)
assert.ok(scores['strap + late'].clean>scores['tilted + late'].clean)
assert.ok(lessons.split.layouts>lessons.trade.layouts)
assert.ok(lessons.trade.cash>lessons.split.cash)
console.table(counts)
console.table(scores)
console.log('Same Anouk order and beer, different deals. Two missed brakes at each port.')
console.table(lessons)
console.log({profiles:Object.keys(orders).length,paired,solved,runs:paired*policies.length,twoMissReplays:2*configs.length,checked})
console.log('Adaptations to a fruit-first plan',examples.slice(0,3))

// Traverse all first-load positions. For each requested parcel the hint
// should leave a complete solution if one is possible without lifting.
const review={visited:0,full:0,needLiftOrSwap:0,hints:0}
for(const source of [orders.split,orders.trade])for(let seed=0;seed<configs.length;seed++){
  const wins=new Map()
  const key=g=>boardKey(g)+'/'+g.jo
  function visit(g){
    const k=key(g)
    if(wins.has(k))return wins.get(k)
    const open=pending(g)
    review.visited++
    if(!open.length)review.full++
    let win=!open.length
    for(const id of open){
      for(const x of options(g,id)){
        if(visit(step(g,place(id,x))))win=true
      }
      if(!g.jo&&hand.includes(id)&&visit(step(g,'jo:'+id)))win=true
    }
    wins.set(k,win)
    if(!win)review.needLiftOrSwap++
    for(const id of open){
      const hint=suggest(g,id)
      if(!win)continue
      assert.ok(hint,'No hint for '+id+' on '+k)
      const h=step(g,hint)
      assert.notEqual(g,h)
      assert.ok(wins.get(key(h)),'Dead end after '+hint+' on '+k)
      review.hints++
    }
    return win
  }
  assert.ok(visit(newRun(source,seed)))
}
console.log('First trips with and without a full farm stall',review)
