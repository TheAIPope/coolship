// Every visit order uses the same saved farm, same three clocks and
// same sensory choices. Only the sequence and time away vary.
import assert from 'node:assert/strict'
import {advance,sideWork,brew,extend,newGame,preview,restore,release,layDown,harvest} from './sim.js'
import {beginNight,layDown as rest,predict,drawDawn,nextDawn,validNight} from './night-watch.js'
import {quoteCase,sellCase,settleCase} from './last-case.js'
import {heirOffer,sealHeir,finishHeir} from './heirloom.js'
import {morningState} from './morning.js'
const count=Number(process.argv[2]||60)
const clocks=[[2,7,21],[2,28,22],[9,24,23],[9,31,21],[11,21,4,59,59],[11,21,5]]
const week=7*86400000
const summary={farms:0,orders:0,onTime:0,weekLate:0,lateSame:0,reloads:0,merchant:0,withoutGuess:0}
const orders=['wcs','wsc','cws','csw','swc','scw']
const ids={w:'watch',c:'case',s:'signature'}
const copy=s=>JSON.parse(JSON.stringify(s))
const check=(q,k)=>q.visits.some(v=>v.id===ids[k])
const year=s=>{for(let i=0;i<4;i++){sideWork(s);advance(s)}}
function prepare(seed){
  const s=newGame(seed),now=+new Date(2026,...clocks[seed%clocks.length])
  extend(s)
  brew(s,[5,6],seed%3)
  release(s,{1:10,3:10},'Our first barrel')
  sideWork(s);advance(s);sideWork(s);advance(s)
  if(seed%2===0)harvest(s,4)
  sideWork(s);advance(s);sideWork(s);advance(s)
  const mature=s.barrels.filter(b=>b.liters>=120&&preview(s,{[b.id]:60}).score>=55)
  for(const n of [0,1])layDown(s,{[mature[(seed+n)%mature.length].id]:60},['Summer rain','Autumn song'][n])
  year(s)
  const history=sellCase(s,quoteCase(s,0).ticket,true,now-week)
  settleCase(s,history.ticket,now-week+86400000)
  const offer=heirOffer(s)
  sealHeir(s,offer.key,offer.heirs[seed%offer.heirs.length].id,seed%2?'echo':'twist',
    Array(4).fill(0).map((v,i)=>Number(i<seed%5)),now)
  year(s)
  const hold=seed%3!==1
  if(!hold)summary.merchant++
  sellCase(s,quoteCase(s,0).ticket,hold,now)
  const b=s.barrels[seed%6]
  b.name=['The Stag','À la nuit','Wild <pear>','Old bell'][seed%4]
  const w=beginNight(b,seed*19,now)
  rest(w,seed%2,now)
  if(seed%7)predict(w,Math.floor(seed/2)%2,now)
  else summary.withoutGuess++
  const due=nextDawn(now)
  assert.equal(morningState(s,w,due-1).visits.length,0)
  assert.equal(new Date(due).getHours(),5)
  return {s,w,due}
}
function run(start,order,late){
  let s=restore(copy(start.s)),w=copy(start.w)
  const when=start.due+(late?week:0)
  const visit=()=>morningState(s,w,when)
  const done=[]
  for(const k of order){
    const q=visit()
    assert.equal(q.visits.length,3-done.length)
    assert.equal(q.rows.length,done.length)
    assert.ok(check(q,k))
    for(const key of done)assert.ok(!check(q,key))
    if(k==='w')assert.ok(drawDawn(w,when))
    if(k==='c')settleCase(s,s.lastCase.ticket,when)
    if(k==='s')finishHeir(s,s.heirloom.key,when)
    done.push(k)
    s=restore(copy(s));w=copy(w)
    summary.reloads++
  }
  const final=visit()
  assert.equal(final.rows.length,3)
  assert.equal(final.visits.length,0)
  assert.equal(s.cash,start.s.cash+s.lastCase.thanks)
  assert.equal(w.reveals.length,1)
  assert.equal(s.turn,start.s.turn)
  assert.ok(validNight(w))
  assert.deepEqual(s.barrels,start.s.barrels)
  summary.orders++
  summary[late?'weekLate':'onTime']++
  return [final.rows,s.cash,s.rep,s.heirloom.xp,s.lastCase.rep,s.house.people.map(p=>p.xp),w.vat.profile]
}
for(let seed=1;seed<=count;seed++){
  const start=prepare(seed)
  let expected
  for(const late of [false,true])for(const order of orders){
    const result=run(start,order,late)
    expected??=result
    assert.deepEqual(result,expected,'Order or time changed the outcome in '+order+' seed '+seed)
    if(late)summary.lateSame++
  }
  summary.farms++
}
console.table(summary)
