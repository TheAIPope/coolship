// Run with node rescue-players.mjs. Every trip uses the actual game rules.
// These are scripted choices, not observations of human players.
import assert from 'node:assert/strict'
import {booking} from './rosa-players.mjs'
import {labels} from './quiet-years.js'
import {lotFromLost} from './rosa.js'
import {newRescue,layouts,publicTrips,readRescue,playRescue,options,pours,
  invitation,sendSample,readSample,glassNotes,pickGlass} from './rescue.js'

process.env.TZ='America/New_York'
const json=JSON.stringify
function samples(){
  const lots=[lotFromLost(null)]
  for(const [i,name] of labels.entries()){
    if(!name)continue
    for(let seats=0;seats<4;seats++){
      const story=booking(22200+i*4+seats,name,seats)
      const lot=lotFromLost(story)
      assert.equal(lot.name,name)
      lots.push(lot)
    }
  }
  for(const [key,count] of Object.entries({note:8,number:4,guests:4,parts:3,name:6})){
    assert.equal(new Set(lots.map(x=>x[key])).size,count,'Coverage of '+key)
  }
  return lots
}

// The player can inspect all the wood for free. Begin counting only when
// Claire has chosen the actual problem and is standing beside the cart.
const byCell=Array.from({length:12},(_,i)=>i)
const distance=(a,b)=>Math.abs(a%4-b%4)+Math.abs((a>>2)-(b>>2))
const adjacent=(i,blocks)=>byCell.filter(j=>!blocks.includes(j)&&distance(i,j)===1)
const bestFirst=(a,b)=>Number(b.won)-Number(a.won)||Number(b.patched)-Number(a.patched)||b.litres-a.litres
const counts={floors:0,pushes:0,reloads:0,receipts:0,samples:0}
function checked(g,a){
  const before=json(g)
  assert.ok(options(g).includes(a),'Illegal move '+a+' at '+before)
  const h=playRescue(g,a)
  assert.notEqual(g,h,'A legal action did nothing '+a+' at '+before)
  assert.equal(json(g),before,'Changed history')
  if(a.startsWith('go')){
    counts.pushes++
    assert.equal(h.cart,+a.slice(2))
    assert.equal(distance(g.cart,h.cart),1,'Crossed the end of an aisle')
    assert.ok(!g.blocks.includes(h.cart),'Crossed a crate')
    assert.equal(h.litres,g.litres-10)
    assert.equal(h.patched,g.patched||h.cart===g.other)
  }
  if(a==='patch'){
    assert.equal(h.patched,true)
    assert.equal(h.cart,g.cart)
    assert.equal(h.litres,g.litres)
  }
  if(a.startsWith('lift')){
    assert.deepEqual(h.blocks,g.blocks.filter(i=>i!==+a.slice(4)))
    assert.equal(h.litres,g.litres)
  }
  assert.deepEqual(readRescue(json(h)),h)
  counts.reloads++
  return h
}
function depart(floor){
  let g=floor
  for(const a of ['find','roll'])g=checked(g,a)
  assert.equal(g.mode,'roll')
  assert.equal(g.litres,200)
  assert.ok(!g.patched)
  assert.equal(g.numbers[g.leak],g.lot.number)
  assert.equal(g.numbers[g.other],g.lot.partner)
  assert.equal(new Set(g.numbers).size,4)
  assert.equal(sendSample(g,Date.now()),null)
  return g
}

// Compare the available splits after the same journey. Count each final
// distribution once even if the player could adjust back and forth forever.
function divide(g){
  const all=[]
  function measure(s){
    const {rosa,jan,needR,needJ,served}=pours(s)
    assert.equal(rosa+jan,s.litres)
    assert.ok(rosa>=0&&jan>=0)
    assert.equal(needR+needJ,g.patched?140:160)
    assert.equal(served,Number(rosa>=needR)+Number(jan>=needJ))
    if(!served){assert.ok(!options(s).includes('share'));return}
    const result=checked(s,'share')
    assert.equal(result.mode,'result')
    assert.equal(result.won,served===2)
    assert.deepEqual(playRescue(result,'undo'),s)
    assert.deepEqual(playRescue(result,'again'),newRescue(s.lot,s.trip))
    assert.deepEqual(playRescue(result,'new'),newRescue(s.lot,(s.trip+1)%publicTrips))
    const host=invitation(result)
    assert.ok(host==='Rosa'?rosa>=needR:host==='Jan'&&jan>=needJ)
    counts.receipts++
    all.push(result)
  }
  measure(g)
  for(const a of ['more','less']){
    let s=g
    while(options(s).includes(a)){
      assert.ok(all.length<22)
      const previous=pours(s).rosa
      s=checked(s,a)
      assert.equal(pours(s).rosa,previous+(a==='more'?10:-10))
      measure(s)
    }
  }
  assert.equal(new Set(all.map(s=>pours(s).rosa)).size,all.length)
  assert.equal(all.some(h=>h.won),g.litres>=(g.patched?140:160))
  return all
}

// Exact floor enumeration. Combine equivalent positions, retaining how many
// distinct histories lead there. A different time to ask Jan counts as a
// different history. Pushing into a corner and returning is allowed.
function solve(g){
  const cache=new Map(),routes=[]
  const key=s=>json([s.mode,s.cart,s.litres,s.patched,s.helper,s.blocks])
  function walk(s){
    if(cache.has(key(s)))return cache.get(key(s))
    let card={routes:0,won:0,both:0,fail:0,allocations:0,orders:0}
    cache.set(key(s),card)
    if(s.mode==='result'){
      assert.ok(!s.saved&&!s.won)
      assert.equal(s.litres,120)
      assert.equal(sendSample(s,Date.now()),null)
      card.routes=card.fail=1
    }else if(s.mode==='share'){
      assert.ok(s.saved)
      assert.equal(s.cart,s.leak)
      const shares=divide(s)
      const valid=shares.filter(end=>end.won)
      card.routes=1
      card.allocations=shares.length
      card.orders=valid.length
      card.won=Number(valid.length>0)
      card.both=card.won*Number(s.patched)
      routes.push(valid[0]||shares[0])
    }else{
      assert.equal(s.mode,'roll')
      const m=options(s)
      assert.ok(m.length)
      if(s.helper)assert.ok(!m.some(a=>a==='patch'||a.startsWith('lift')),'Second helper')
      assert.equal(m.includes('rack'),s.cart===s.leak)
      const legal=s.cart===s.leak?['rack']:adjacent(s.cart,s.blocks).map(i=>'go'+i)
      if(!s.helper&&s.cart!==s.leak)for(const i of s.blocks)legal.push('lift'+i)
      if(!s.helper&&!s.patched)legal.push('patch')
      assert.deepEqual([...m].sort(),legal.sort())
      for(const a of m){
        const h=checked(s,a)
        const child=walk(h)
        for(const k in card)card[k]+=child[k]
      }
    }
    return card
  }
  const card=walk(g)
  const best=routes.sort(bestFirst)[0]
  assert.ok(best?.won,'No route keeps both houses supplied')
  assert.ok(card.fail>0&&card.won<card.routes)
  return {card,best,routes}
}

// Independent map reading. Keep complete paths that do not revisit a tile
// without first fixing the slow leak. Choose Jan's job at the start so that
// the same shortcut does not count several times for different call times.
function readMap(g){
  const plans=[]
  for(const help of ['', 'patch', ...g.blocks.map(i=>'lift'+i)]){
    const blocks=g.blocks.filter(i=>'lift'+i!==help)
    const queue=[{cart:g.cart,patched:help==='patch',moves:[],visited:0}]
    for(const {cart,patched,moves,visited} of queue){
      const bit=1<<(cart+(patched?12:0))
      if(visited&bit)continue
      if(cart===g.leak){
        const litres=200-moves.length*10
        plans.push({help,moves,patched,litres,won:litres>=(patched?140:160)})
        continue
      }
      if(moves.length===8)continue
      for(const i of adjacent(cart,blocks)){
        queue.push({cart:i,patched:patched||i===g.other,moves:[...moves,'go'+i],visited:visited|bit})
      }
    }
  }
  return plans
}
const fast=(a,b)=>b.litres-a.litres
const free=(a,b)=>Number(!!a.help)-Number(!!b.help)
const findPlan=(plans,filter,compare)=>plans.filter(filter).sort(compare)[0]
const policies={
  'Rush, split evenly':p=>findPlan(p,s=>!s.help,fast),
  'Ask Jan to patch':p=>findPlan(p,s=>s.help==='patch',fast),
  'Lift for shortest path':p=>findPlan(p,s=>s.help.startsWith('lift'),fast),
  'Save Jan a trip':p=>findPlan(p,s=>!s.help,bestFirst),
  'Scout both leaks':p=>findPlan(p,()=>true,(a,b)=>bestFirst(a,b)||free(a,b)),
  'Save winter space':p=>findPlan(p,s=>s.won&&s.patched&&!s.help,fast)||policies['Scout both leaks'](p),
  'Protect old beer':p=>findPlan(p,()=>true,(a,b)=>Number(b.won)-Number(a.won)||fast(a,b)||bestFirst(a,b))
}
function playLine(start,plan,even=false){
  let s=start
  if(plan.help)s=checked(s,plan.help)
  for(const move of plan.moves)s=checked(s,move)
  assert.equal(s.cart,s.leak)
  assert.equal(s.patched,plan.patched)
  assert.equal(s.litres,plan.litres)
  s=checked(s,'rack')
  const split=pours(s)
  if(plan.won&&!even){
    while(pours(s).rosa<split.needR)s=checked(s,'more')
    while(pours(s).jan<split.needJ)s=checked(s,'less')
  }
  while(!pours(s).served)s=checked(s,'more')
  const served=checked(s,'share')
  if(!even)assert.equal(served.won,plan.won)
  return served
}
const scoreText=r=>r?r.litres+(r.won?'✓':'×')+(r.patched?'P':''):'Blocked'
const pathText=line=>(line.help||'alone')+' '+line.moves.map(a=>a.slice(2)).join(' ')
function compare(s,plans,best,totals){
  for(const [strategy,choose] of Object.entries(policies)){
    const t=totals[strategy]??={wins:0,bothLeaks:0,idle:0,blocked:0,peak:0,litres:0}
    const line=choose(plans)
    if(!line){t.blocked++;continue}
    const result=playLine(s,line,strategy==='Rush, split evenly')
    t.wins+=Number(result.won)
    t.bothLeaks+=Number(result.won&&result.patched)
    t.idle+=Number(result.won&&!result.helper&&result.patched)
    t.peak+=Number(!bestFirst(result,best))
    t.litres+=result.litres
  }
}

// Separate early, on-time and missed-week plays with the same cask. The
// spring and autumn dates have 23 and 25 hours between local 5 am visits.
const mornings=[
  ['2027-03-14T04:59:59.999-04:00',1],
  ['2027-03-13T05:00:00-05:00',23*3600000],
  ['2027-11-06T05:00:00-04:00',25*3600000]
]
function sample(g){
  const [date,delay]=mornings[counts.samples%mornings.length]
  const at=Date.parse(date),due=at+delay
  const stored=sendSample(g,at)
  assert.equal(stored.due,due)
  const old=json(stored)
  const data=readSample(old)
  assert.deepEqual(data,stored)
  const {notes,answer,host,trip}=glassNotes(data)
  assert.equal(host,invitation(g))
  assert.equal(trip,host==='Rosa'?6:7)
  assert.ok(notes[answer].includes(g.lot.note))
  assert.ok(!notes[1-answer].includes(g.lot.note))
  assert.deepEqual(pickGlass(data,answer,due-1),data)
  assert.deepEqual(pickGlass(data,2,due),data)
  for(const choice of [answer,1-answer]){
    const rightNow=pickGlass(data,choice,due)
    assert.equal(rightNow.choice,choice)
    const later=pickGlass(readSample(old),choice,due+7*86400000)
    assert.deepEqual(rightNow,later)
    assert.deepEqual(readSample(json(later)),later)
    assert.equal(pickGlass(later,1-choice,due+8*86400000),later)
  }
  assert.equal(json(data),old)
  counts.samples++
  return host
}

// The floor layout controls legal moves. Repeat the best available route for
// each recipe independently to test provenance and both possible invitations.
function carry(lot,trip,line){
  const original=json(lot)
  const floor=newRescue(lot,trip)
  const result=playLine(depart(floor),line)
  assert.ok(result.won)
  assert.deepEqual(result.lot,lot)
  let board=playRescue(result,'undo')
  while(options(board).includes('less'))board=checked(board,'less')
  const seen=new Set(),wins=new Set()
  while(true){
    if(options(board).includes('share')){
      const finished=checked(board,'share')
      const host=sample(finished)
      seen.add(host)
      if(finished.won)wins.add(host)
    }
    if(!options(board).includes('more'))break
    board=checked(board,'more')
  }
  assert.equal(seen.size,2)
  assert.ok(wins.size>=1)
  assert.equal(json(lot),original)
  counts.floors++
  return wins.size
}

function main(){
  const lots=samples()
  const totals={},records=[],lines=[],all={},planned={routes:0,won:0,both:0,spare:0}
  for(const [trip,layout] of layouts.entries()){
    const floor=newRescue(lots[0],trip)
    const s=depart(floor)
    const plans=readMap(s)
    for(const plan of plans){
      const end=playLine(s,plan)
      planned.routes++
      planned.won+=Number(end.won)
      planned.both+=Number(end.won&&end.patched)
      planned.spare+=Number(end.won&&end.patched&&!end.helper)
    }
    const {card,best,routes}=solve(s)
    const line=policies['Scout both leaks'](plans)
    assert.equal(best.litres,line.litres)
    assert.equal(best.patched,line.patched)
    compare(s,plans,best,totals)
    const row={trip,cart:layout.cart,leak:layout.leak,young:layout.other,solo:'',patch:'',lifts:[]}
    for(const help of ['', 'patch',...layout.blocks.map(i=>'lift'+i)]){
      const spec=findPlan(plans,m=>m.help===help,bestFirst)
      const actual=findPlan(routes,r=>r.helper===help,bestFirst)
      assert.equal(scoreText(spec),scoreText(actual))
      if(help.startsWith('lift'))row.lifts.push(help.slice(4)+'='+scoreText(spec))
      else row[help||'solo']=scoreText(spec)
    }
    row.lifts=row.lifts.join(' ')
    const space=policies['Save winter space'](plans)
    row.line=pathText(space)
    row.spare=routes.some(r=>r.won&&r.patched&&!r.helper)
    const invites=new Set(lots.map(lot=>carry(lot,trip,space)))
    assert.equal(invites.size,1)
    row.hosts=[...invites][0]
    lines.push(row)
    records.push({trip,...card})
    for(const [key,n] of Object.entries(card))all[key]=(all[key]??0)+n
  }
  console.log('Litres rescued. ✓ can supply both, × only one, P preserved young. Line favours winter space.')
  console.table(lines)
  console.log('Route counts include every backtrack until transfer or timeout. Orders count distinct successful splits per route.')
  console.table(records)
  console.table(totals)
  console.log('Planned routes reach the cask without redundant laps, with a single helper decision up front.')
  console.log({all,planned,counts})
  assert.ok(lines.some(r=>r.spare)&&lines.some(r=>!r.spare))
  assert.ok(totals['Ask Jan to patch'].wins<lines.length)
  assert.ok(totals['Lift for shortest path'].wins<lines.length)
  assert.equal(totals['Scout both leaks'].wins,lines.length)
}
main()
