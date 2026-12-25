// Scripted brewer decisions, wholly separate from a player's browser. Start
// from the actual dessert selections made during the old-version touch tests.
// Replay a whole weekend and both sides of the same blind vote.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {tableKey,toastKey,stock,stepTable,newTable,wish,dominant,original,readTable,readToast,sealToast,vote,samples} from './supper.js'
import {newWeekend,stepWeekend,request,outcome,askJo,teach,covered,readWeekend,readKeys,knows} from './weekend.js'

import {newJo,brief,stepJo,readJo,tally,inherit,trial,saveOrder,readOrder,spring,morning} from './jo.js'

const raw=JSON.stringify
const recorded=JSON.parse(readFileSync(new URL('./scratch/v58/return/v57.json',import.meta.url)))
const days=86400000
const close=Date.UTC(2028,11,31,18)
function service(source,seed){
  let g=newWeekend(source,seed)
  function move(id){
    const next=stepWeekend(g,id)
    assert.notEqual(next,g,'Illegal service move '+id)
    g=next
  }
  const r=request(g)
  assert.notEqual(r.sold,r.target)
  for(const id of ['seek',r.need]){
    move(id)
    const q=request(g)
    move(q.target?'b':'a')
    move('draw'+q.goal)
    move('serve')
  }
  for(let j=0;j<3;j++)move(j<r.recipe?'addGift':'addYoung')
  move('finish')
  assert(outcome(g).perfect)
  assert.deepEqual(readWeekend(raw(g)),g)
  const key=askJo(g,null,close)
  const correct=covered(key).target
  assert.equal(teach(key,correct,key.due-1),key)
  const pending=teach(key,1-correct,key.due)
  const learned=teach(pending,correct,key.due+13*days)
  assert(!knows(pending,g)&&knows(learned,g))
  assert.deepEqual(readKeys(raw(learned)),learned)
  return {g,r,pending,learned}
}
function histories(){
  const cases=[]
  for(const [id,browser] of Object.entries(recorded)){
    const s=readToast(browser[toastKey]),table=readTable(browser[tableKey])
    assert(table)
    for(let seed=0;seed<6;seed++){
      if(!s||s.choice===null){
        // A still-hidden blind bottle is never used as a tasting clue.
        cases.push({id,seed,...service({table},seed)})
        continue
      }
      const pair=sealToast(s.game,s.seat,s.change,s.name,s.sealed)
      assert.deepEqual(samples(pair),samples(s))
      for(const pick of [0,1]){
        const t=vote(pair,pick,pair.due+13*days)
        const h=service({toast:t},seed)
        assert.equal(h.r.order,s.name)
        if(id==='dry'&&pick===s.choice)assert.equal(h.r.oak,'Nell’s Dry')
        if(id==='jan')assert.equal(h.r.home,48)
        cases.push({id,seed,pick,...h})
      }
    }
  }
  const jan=cases.find(h=>h.id==='jan')
  const visiting=cases.find(h=>h.id==='visiting'&&h.r.home===48)
  assert.equal(jan.r.home,visiting.r.home)
  assert.notEqual(jan.r.nose,visiting.r.nose)
  assert(!knows(jan.learned,visiting.g))
  return cases
}

const cases=histories()
const delta={loads:0,commits:0,refills:0,half:0,rewinds:0,legs:0,exactPaths:0,tastes:0}
const choices=['reserve','nell'],jobs=['rack','trade']
function restore(g){
  const saved=readJo(raw(g))
  assert.deepEqual(saved,g)
  delta.loads++
  return saved
}
function step(g,id,check=false){
  const h=stepJo(g,id)
  assert(h!==g,'No move '+id+' at '+g.phase)
  assert(h.stock.every(n=>Number.isInteger(n)&&n>=0))
  return check?restore(h):h
}
function open(g,check=false){
  if(g.phase==='keys')g=step(g,'take',check)
  assert.equal(g.phase,'find')
  const q=brief(g)
  const id=q.target?'b':'a'
  g=step(g,id,check)
  assert.equal(g.phase,'sample')
  const h=step(g,'bench',check)
  assert.equal(h.phase,'blend')
  return h
}
function set(g,side,amount,check=false){
  const old=g.stock.slice()
  if(g.side!==side)g=step(g,choices[side],check)
  if(g.amount!==amount)g=step(g,'mix'+amount,check)
  assert.deepEqual(g.stock,old)
  assert.equal(g.amount,amount)
  assert.equal(g.side,side)
  return g
}
function commit(g,side,amount,check=false){
  const stock=g.stock.slice(),short=amount>stock[side]
  g=set(g,side,amount,check)
  if(!g.tasted)g=step(g,'taste',check)
  assert.deepEqual(g.stock,stock)
  assert(g.round<=2)
  const h=step(g,short?'short':'send',check)
  assert.equal(h.phase,g.round===2?'end':'refill')
  assert.equal(h.stock[1-side],stock[1-side])
  assert.equal(h.stock[side],stock[side]-(short?Math.ceil(amount/2):amount))
  delta.commits++
  if(short)delta.half++
  return h
}
function refill(g,i,check=false){
  const stock=g.stock.slice(),h=step(g,jobs[i],check)
  assert.equal(h.round,g.round+1)
  assert.equal(h.stock[1-i],stock[1-i])
  assert.equal(h.stock[i],stock[i]+2)
  assert.equal(h.phase,'find')
  delta.refills++
  return open(h,check)
}
function action(g,side,amount,job){
  return choices[side]+' '+amount+(g.round===2?'':' + '+jobs[job])
}
// Try every full, true-to-memory pour and both refill paths. This is a
// reachability check; unlike a player it can look at every future year.
function pockets(g){
  const best={perfect:0,both:0,ends:0,openings:new Set(),paths:[]}
  function scan(h,path=[]){
    const {ideal}=brief(h)
    for(const i of [0,1]){
      if(h.stock[i]<ideal[i])continue
      const f=commit(h,i,ideal[i])
      if(f.phase==='end'){
        const t=tally(f)
        delta.exactPaths++
        best.ends++
        if(t.both)best.both++
        if(t.perfect){
          const ids=[...path,action(h,i,ideal[i],null)]
          best.perfect++
          best.openings.add(ids[0])
          best.paths.push(ids)
        }
      }else for(const j of [0,1])
        scan(refill(f,j),[...path,action(h,i,ideal[i],j)])
    }
  }
  scan(g)
  return best
}

// Each taster starts with a half and half glass and follows just the
// direction of Jo's reaction, one mark at a time. At refill time they have
// one forecast, the same hint Jo gets at the end of each service.
function tasteTo(g,side,near,check){
  const shelf=g.stock.slice()
  let n=5
  for(let j=0;j<6;j++){
    g=step(set(g,side,n,check),'taste',check)
    delta.tastes++
    assert.deepEqual(g.stock,shelf)
    const t=trial(g)
    if(t.exact||near&&t.ok)return g
    n-=Math.sign(t.delta)
  }
  assert.fail('Could not reach the target by taste')
}
const policies=[
  {name:'Only 50/50',fixed:true},
  {name:'Stop when close',near:true},
  {name:'Keep our label',first:()=>0,refill:()=>0},
  {name:'Lean on Nell',first:()=>1,refill:()=>1},
  {name:'Hold one back',hold:true},
  {name:'Refill what ran down',refill:(q,i)=>i},
  {name:'Follow the forecast',refill:q=>Number(q.forecast==='soft')},
  {name:'Restock the scarcer',refill:({stock},i)=>stock[0]===stock[1]?i:Number(stock[0]>stock[1])},
  {name:'Use the deepest shelf',first:({stock})=>Number(stock[0]<stock[1])}
]
function play(g,strategy,check=false){
  const path=[]
  let full=0,exact=0
  for(let j=0;j<3;j++){
    const b=brief(g),q={...b,stock:g.stock}
    const first=strategy.first?.(q)??q.lean
    let match
    for(const i of [first,1-first]){
      g=strategy.fixed?step(set(g,i,5,check),'taste',check):tasteTo(g,i,strategy.near,check)
      if(strategy.hold)g=step(set(g,i,g.amount-1,check),'taste',check)
      const t=trial(g)
      if(t.canSend||!match&&t.canShort)match={i,n:g.amount}
      if(t.canSend)break
    }
    if(!match)break
    const {i,n}=match
    full+=Number(g.stock[i]>=n)
    exact+=Number(n===q.ideal[i]&&g.stock[i]>=n)
    const h=commit(g,i,n,check)
    delta.legs++
    const forecast=j<2?brief({...h,round:j+1}).style:null
    const job=strategy.refill?.({forecast,stock:h.stock},i)??i
    path.push(action(g,i,n,job))
    g=h.phase==='end'?h:refill(h,job,check)
  }
  return {g,path,full,exact}
}
const report={},seen=new Set(),pairs={equal:0,changed:0}
let example
function compare(h,seed,learned,check=false){
  const g0=newJo(h.g,learned,seed)
  const snap=raw(g0),g=open(g0,check),q=brief(g)
  assert.equal(q.who,h.r.who)
  assert.equal(q.home,h.r.home)
  assert(q.ideal.every(x=>x>=2&&x<=7))
  assert(q.ideal[q.lean]<=q.ideal[1-q.lean])
  seen.add(q.ideal.join('/'))
  const oracle=pockets(g),access=learned?'key':'walk-in'
  const possible=(report[access+' / optimum']??={n:0,full:0,both:0,perfect:0,forced:0})
  possible.n++
  possible.full+=Number(oracle.ends>0)
  possible.both+=Number(oracle.both>0)
  possible.perfect+=Number(oracle.perfect>0)
  possible.forced+=Number(oracle.openings.size===1)
  for(const pol of policies){
    const s=play(g,pol,check)
    const row=report[access+' / '+pol.name]??={n:0,full:0,both:0,perfect:0,stopped:0}
    row.n++
    const done=s.g.phase==='end',t=done?tally(s.g):null
    row.stopped+=Number(!done)
    if(!pol.fixed&&!pol.near)assert(done)
    if(done){
      assert.equal(s.full,t.count)
      assert.equal(s.exact,t.stars)
      assert.equal(t.perfect,s.exact===3&&t.both&&t.spare>=3)
    }
    row.full+=Number(s.full===3)
    row.both+=Number(done&&t.both)
    row.perfect+=Number(done&&t.perfect)
    if(!example&&oracle.perfect&&done&&!t.perfect&&pol.name==='Restock the scarcer'){
      example={id:h.id,seed,learned,origin:h.r.home,opening:g.stock,straight:s.path,possible:oracle.paths[0]}
    }
  }
  assert.equal(raw(g0),snap)
  return {q,oracle}
}
for(const [idx,h] of cases.entries()){
  const old=raw(h)
  for(const seed of [0,1,2,3,4,5]){
    const p=compare(h,seed,false,idx===0&&seed===0)
    const k=compare(h,seed,true)
    assert(p.oracle.perfect>0&&k.oracle.perfect>=p.oracle.perfect)
    pairs[p.oracle.perfect===k.oracle.perfect?'equal':'changed']++
  }
  assert.equal(raw(h),old)
}
// Systematically cover the ten different three-measure recipes, including
// a single ingredient from any of the three guest beers. Never invent a
// weekend source: reach dessert by actually serving the preceding guests.
function dessert(cup){
  const target=cup.indexOf(3),first=Math.max(0,target)
  let g=newTable(null,first)
  function act(id){
    const next=stepTable(g,id)
    assert(next!==g)
    g=next
  }
  function pour(a){
    for(const [i,n] of a.entries())for(let j=0;j<n;j++)act('pour'+i)
  }
  for(const id of ['pour1','swap','serve','next'])act(id)
  const wishes=wish(g)
  pour(wishes[0].ideal);pour(wishes[1].alt)
  act('serve');act('next')
  pour(cup)
  const spare=stock(g)
  const leftover=spare.findIndex(n=>n>0)
  spare[leftover]--
  pour(spare)
  act('serve')
  const b=sealToast(g,0,(dominant(cup)+1)%3,'Winter in the cove',close-5*days)
  const t=vote(b,original(b),b.due)
  assert.deepEqual(samples(t)[t.choice],cup)
  assert.deepEqual(readToast(raw(t)),t)
  return t
}
function coverage(){
  const buckets=[-1,0,1].flatMap(bonus=>[false,true].map(learned=>({
    bonus,learned,menus:0,possible:0,forced:0,starts:0
  })))
  const impossible=new Set()
  for(let h=0;h<=3;h++)for(let c=0;c<=3-h;c++){
    const cup=[h,c,3-c-h],t=dessert(cup)
    const pairs=new Set()
    for(let w=0;w<6;w++){
      const {g}=service({toast:t},w)
      for(let seed=0;seed<3;seed++)for(const b of buckets){
        const game=open(newJo(g,b.learned,seed,b.bonus))
        assert.deepEqual(game.stock,[5+Number(b.bonus===0),5+Number(b.learned)+Number(b.bonus===1)])
        const oracle=pockets(game)
        b.menus++
        b.possible+=Number(oracle.perfect>0)
        b.forced+=Number(oracle.openings.size===1)
        b.starts+=oracle.openings.size
        if(!oracle.perfect)impossible.add([cup.join(''),w,seed,b.learned,b.bonus].join('/'))
        pairs.add(brief(game).tour+','+seed)
      }
    }
    assert.equal(pairs.size,18)
  }
  assert(buckets[0].forced>buckets[1].forced&&buckets[1].forced>0)
  console.table(buckets)
  return impossible
}
function probes(h){
  const before=raw(h)
  const prior=inherit(h.g,h.pending,null,0)
  assert(!prior.learned)
  const game=inherit(h.g,h.learned,null,0)
  assert(game.learned)
  assert.deepEqual(inherit(null,h.learned,null,0),game)
  const find=step(restore(game),'take',true)
  const bad=step(find,brief(find).target?'a':'b',true)
  assert(bad.wrong)
  const g=open(step(bad,'swap',true),true)
  const {ideal}=brief(g)
  for(const i of [0,1])for(let n=0;n<=10;n++){
    const mixed=set(g,i,n)
    assert.equal(stepJo(mixed,'send'),mixed)
    assert.equal(stepJo(mixed,'short'),mixed)
    const sample=step(mixed,'taste')
    assert.deepEqual(sample.stock,g.stock)
    const taste=trial(sample)
    const ok=Math.abs(n-ideal[i])<=1
    assert.equal(taste.canSend,ok&&g.stock[i]>=n)
    assert.equal(taste.canShort,ok&&g.stock[i]<n&&g.stock[i]>=Math.ceil(n/2))
    const full=stepJo(sample,'send'),half=stepJo(sample,'short')
    assert.equal(full!==sample,taste.canSend)
    assert.equal(half!==sample,taste.canShort)
    for(const next of [full,half]){
      if(next===sample)continue
      for(const refillId of jobs){
        const delivery=step(next,refillId)
        const undone=step(delivery,'rewind',true)
        assert.deepEqual(undone,sample)
        delta.rewinds++
      }
    }
  }
  assert.equal(raw(h),before)
}
for(const h of cases.filter(h=>!h.seed))probes(h)
const impossible=coverage()
assert.equal(impossible.size,0,'Every tour must allow a perfect ending')

// New links have no cupboard. Play all six possible winters with just the
// publicly visible forecast, then roll the ledger back to its first trial.
for(let seed=0;seed<6;seed++){
  const g=open(restore(newJo(null,false,seed)))
  const q=brief(g)
  assert(pockets(g).perfect>0)
  const tour=play(g,policies.find(p=>p.name==='Follow the forecast'))
  let h=restore(tour.g)
  assert.equal(h.phase,'end')
  if(!seed){
    assert(tally(h).perfect)
    console.log('Fresh link',q.who,q.home,q.nose,q.aroma,tour.path)
  }
  while(h.orders.length){
    h=step(h,'rewind',true)
    delta.rewinds++
  }
  assert.deepEqual(h.stock,g.stock)
  assert.equal(h.round,0)
  assert(h.tasted)
  assert.equal(brief(h).home,q.home)
  for(const id of ['mix-1','mix11','mix4.5','mix02','rewind','again'])assert.equal(stepJo(h,id),h)
}

// Revisit a saved bottle from each guest. Check 5 am in local time across
// both clock changes, reload a partial trial, return late, and replay.
function mornings(){
  const dates=[
    ['America/New_York',2,13,23],
    ['America/New_York',10,6,25],
    ['Europe/Brussels',2,27,23],
    ['Europe/Brussels',9,30,25],
    ['Asia/Kathmandu',6,17,24]
  ]
  const prev=process.env.TZ,variants={}
  const ordersFor=['mailed','jan','visiting','dry','dinner','served'].map(id=>cases.find(h=>h.id===id))
  let orders=0
  try{
    for(const [tz,month,date,length] of dates){
      process.env.TZ=tz
      const evening=+new Date(2027,month,date,5),dawn=+new Date(2027,month,date+1,5)
      assert.equal(dawn-evening,length*3600000)
      const later=dawn+39*days
      for(const h of ordersFor)for(let seed=0;seed<6;seed++){
        const init=newJo(h.g,false,seed,seed%2)
        const g=play(open(restore(init)),policies.find(p=>p.name==='Refill what ran down')).g
        assert.equal(g.phase,'end')
        const before=raw(g)
        const k=saveOrder(restore(g),null,evening)
        assert.equal(k.due,dawn)
        assert.equal(k.bonus,-1)
        assert.deepEqual(readOrder(raw(k)),k)
        assert.equal(saveOrder(g,k,later),k)
        const {aim,lighter}=spring(k)
        const variant=choices[g.side]+' '+(lighter?'less':'more')
        variants[variant]=(variants[variant]||0)+1
        assert.equal(Math.abs(g.amount-aim),1)
        for(const id of ['mix'+aim,'taste','send'])assert.equal(morning(k,id,dawn-1),k)
        const first=morning(k,'taste',dawn)
        assert(first.tasted)
        assert.equal(morning(first,'send',dawn),first)
        const adjusted=readOrder(raw(morning(first,'mix'+aim,dawn)))
        assert(!adjusted.tasted)
        assert.equal(morning(adjusted,'send',later),adjusted)
        const taste=morning(adjusted,'taste',later)
        const won=readOrder(raw(morning(taste,'send',later)))
        assert(won.won)
        assert.equal(morning(won,'send',later),won)
        assert.equal(raw(won.game),before)
        assert.equal(raw(g),before)
        assert.equal(readOrder(raw({...won,amount:g.amount})),null)
        assert.equal(readJo(raw({...g,stock:[10,10]})),null)
        // Keep another bottle before starting a fresh campaign. A pending
        // return must not erase last spring's hard-earned extra jug.
        const pending=readOrder(raw(saveOrder(g,won,later)))
        assert.equal(pending.bonus,won.game.side)
        assert.equal(saveOrder(g,pending,later+1000),pending)
        const plus=newJo(g.weekend,false,g.seed,pending.bonus)
        assert.equal(plus.stock[won.game.side],6)
        assert.equal(plus.stock[1-won.game.side],5)
        const next=restore(step(g,'again'))
        assert.equal(next.seed,(g.seed+1)%6)
        assert.deepEqual(next.orders,[])
        orders++
      }
    }
  }finally{
    if(prev===undefined)delete process.env.TZ
    else process.env.TZ=prev
  }
  for(const partner of choices)for(const direction of ['less','more'])
    assert(variants[partner+' '+direction]>0,'Predictable spring request for '+partner)
  return {orders,variants}
}
console.log('Spring',mornings())
console.table(report)
console.log({histories:cases.length,flights:[...seen],pairs,...delta,example})
