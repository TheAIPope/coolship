import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newWeekend,stepWeekend,request,inBand,readWeekend,litCount,outcome,askJo,covered,teach,knows,trade,readKeys} from './weekend.js'

const clock=new Date(2027,2,13,23,30).getTime()
const copy=x=>JSON.parse(JSON.stringify(x))
const saved=g=>readWeekend(JSON.stringify(g))
function step(g,id){
  const h=stepWeekend(g,id)
  assert.notEqual(h,g,id+' in '+g.phase)
  assert.deepEqual(saved(h),h)
  return h
}
function visit(g,adjust=false){
  const r=request(g),correct=r.target?'b':'a'
  g=step(g,correct)
  if(adjust){
    g=step(g,'draw100')
    g=step(g,'draw0')
  }
  g=step(g,'draw'+r.goal)
  return step(g,'serve')
}
function bench(seed=0,good=true){
  let g=newWeekend(null,seed)
  g=visit(step(g,'seek'))
  const right=request(g).need
  return visit(step(g,good?right:right==='save'?'share':'save'))
}
function complete(g=bench()){
  const n=request(g).recipe
  for(let j=0;j<3;j++)g=step(g,j<n?'addGift':'addYoung')
  return step(g,'finish')
}
test('Jo keeps an order as a separate visit. Replaying or missing the morning never consumes a held glass',()=>{
  const g=complete(),held=copy(g),k=askJo(g,null,clock),i=covered(k).target
  assert.equal(askJo(g,k,clock+86400000*14),k)
  assert.equal(teach(k,i,k.due-1),k)
  assert.equal(teach(k,7,k.due),k)
  assert.equal(teach(k,0,NaN),k)
  const miss=teach(k,1-i,k.due+86400000*13)
  assert(miss.miss&&miss.pending)
  assert.deepEqual(readKeys(JSON.stringify(miss)),miss)
  const learned=teach(miss,i,k.due+86400000*14)
  assert(!learned.pending&&knows(learned,g))
  assert.deepEqual(readKeys(JSON.stringify(learned)),learned)
  assert.equal(teach(learned,i,k.due+86400000*16),learned)
  assert.equal(askJo(g,learned,k.due+86400000*19),learned)
  assert.deepEqual(g,held)
})
test('A trade is earned for this wood. A poured mix cannot change bottles underneath the player',()=>{
  const k=askJo(complete(),null,clock),seen=teach(k,covered(k).target,k.due)
  for(let i=0;i<6;i++){
    const g=bench(i,false)
    assert.equal(askJo(complete(g),null,clock),null)
    assert.equal(trade(g,k),g)
    const started=step(g,'addYoung')
    assert.equal(trade(started,seen),started)
    const h=trade(g,seen)
    assert.deepEqual(saved(h),h)
    assert(outcome(complete(h)).perfect)
    assert(!outcome(complete(g)).perfect)
    assert.equal(trade(h,seen),h)
  }
})
test('A tour lights all six windows. Changing the previous winter or retrying cannot double count a café',()=>{
  let g=newWeekend()
  for(let i=0;i<6;i++){
    g=visit(step(g,'seek'),true)
    const plan=request(g).need
    g=complete(visit(step(g,plan)))
    assert.equal(outcome(g).clean,1)
    assert.equal(litCount(g),i+1)
    g=complete(step(g,'retry'))
    g=complete(visit(step(step(g,'redo'),plan)))
    assert.equal(litCount(g),i+1)
    g=step(g,'again')
  }
  assert.equal(g.seed,0)
  assert.equal(g.lights,63)
})
test('A missed mark or wrong tap can be fixed without a timer. Disallow serving without a draw',()=>{
  let g=step(newWeekend(),'seek')
  g=step(g,'b')
  assert.equal(g.phase,'find')
  g=step(g,'a')
  for(const id of ['serve','draw200','draw-2','draw002','draw3.5',null,'save'])assert.equal(stepWeekend(g,id),g)
  g=step(g,'draw100')
  g=step(g,'draw14')
  const r=request(g)
  for(const edge of [-1,1]){
    assert(!inBand(r,r.goal+(r.tolerance+1)*edge))
    assert.equal(step(g,'draw'+(r.goal+r.tolerance*edge)).phase,'carry')
  }
})
test('Reject inconsistent pours, lights, invalid tickets, and unearned keys without touching another slot',()=>{
  const g=complete(),k=askJo(g,null,clock)
  for(const bad of [null,{}, {...g,v:0},{...g,round:0},{...g,level:10},{...g,seed:6},{...g,lights:64},
    {...g,draws:[{level:0}]},{...g,parts:[1,1,1]},{...g,source:{table:null}}])assert.equal(saved(bad),null)
  for(const bad of [null,{},{...k,game:bench()},{...k,due:k.left},{...k,due:k.left+3600000*30},
    {...k,pending:false},{...k,learned:[null]}])assert.equal(readKeys(JSON.stringify(bad)),null)
  assert.equal(readKeys('{'),null)
  assert.equal(readWeekend('{'),null)
})
test('Six local clocks including DST weekends. No early reveal or catch-up penalties',()=>{
  const prev=process.env.TZ
  try{
    let visits=0
    const g=complete()
    for(const z of ['America/New_York','Europe/Brussels','Asia/Kathmandu','Australia/Lord_Howe','Pacific/Auckland','UTC']){
      process.env.TZ=z
      for(const [m,d] of [[2,13],[2,14],[2,28],[3,4],[8,26],[9,3],[9,31],[10,7]]){
        for(const hour of [0,4,5,23]){
          const now=new Date(2027,m,d,hour,hour===4?59:0).getTime()
          const k=askJo(g,null,now),until=new Date(k.due)
          assert.equal(until.getHours(),5)
          assert.equal(until.getMinutes(),0)
          assert.equal(until.getDate(),new Date(2027,m,d+Number(hour>=5),12).getDate())
          assert.equal(teach(k,0,k.due-1),k)
          assert(!teach(k,covered(k).target,k.due).pending)
          for(const missed of [0,1,13,61])assert(knows(teach(readKeys(JSON.stringify(k)),covered(k).target,k.due+missed*86400000),g))
          visits++
        }
      }
    }
    assert.equal(visits,192)
  }finally{if(prev==null)delete process.env.TZ;else process.env.TZ=prev}
})
