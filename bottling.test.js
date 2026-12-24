import test from 'node:test'
import assert from 'node:assert/strict'
import {fromVan,startShift,writeShift,readShift,atMark,band,stream,firstMarkDelay,advanceTimer,timeLeft,allowance,operate,hasJan,hasSpare,medallion,lastLabel,resumeShift} from './bottling.js'
import {newRun,playRun,writeRun} from './bottle-run.js'
const begin=()=>startShift()
const saved=g=>assert.deepEqual(readShift(writeShift(g)),g)
function step(g,a,value){
  const s=writeShift(g)
  const v=operate(g,a,value)
  assert.equal(writeShift(g),s)
  assert.notEqual(v,g,'action '+a+' on '+g.phase)
  saved(v)
  return v
}
const doAll=(g,...actions)=>actions.reduce((v,a)=>Array.isArray(a)?step(v,...a):step(v,a),g)
const bottle=(g,ms)=>doAll(g,'set',['pour',ms],'cork')
const perfect=(g=begin())=>bottle(bottle(bottle(g,2840),2600),2440)
const drip=g=>doAll(g,'set','small','small','small','small','small','small','cork')
const trade={route:1,label:4,jan:true}
test('paid deliveries lend a name and a single hand without consuming the van',()=>{
  const route=['inn','cafe','go','arrive','take1','arrive','take2','arrive','next','inn','jan','cafe','go','arrive','arrive','arrive','arrive']
  const v=route.reduce(playRun,newRun(0,4))
  const before=writeRun(v)
  assert.equal(v.won,true)
  assert.deepEqual(fromVan(v),trade)
  assert.deepEqual(fromVan(playRun(v,'again')),{route:0,label:3,jan:false})
  const s=startShift(fromVan(v))
  const fill=step(s,'set')
  assert.ok(hasJan(fill))
  const cork=doAll(fill,'jan',['pour',6000])
  assert.equal(cork.phase,'cork')
  assert.ok(atMark(cork))
  const two=doAll(cork,'cork','set')
  assert.deepEqual(two.seals,['jan'])
  assert.equal(hasJan(two),false)
  assert.equal(operate(two,'jan'),two)
  assert.equal(writeRun(v),before)
})
test('a glance never blocks a future delivery, a working bottle waits for its driver',()=>{
  const fresh=begin()
  assert.deepEqual(resumeShift(fresh,trade),startShift(trade))
  for(const g of [step(fresh,'set'),doAll(fresh,'set','small'),drip(fresh),perfect()])assert.equal(resumeShift(g,trade),g)
  const gift=step(perfect(),'give')
  assert.deepEqual(resumeShift(gift,trade),startShift(trade,false,{choice:'give',label:3}))
  const warm=step(gift,'rush')
  assert.deepEqual(resumeShift(warm,trade),startShift(trade,true,warm.previous))
  assert.equal(resumeShift(gift,fromVan()),gift)
})
test('the shoulder slows the stream, smaller pours recover a stop just under the band',()=>{
  let s=step(begin(),'set')
  for(let i=0;i<3;i++){
    const [lo,hi]=band(s)
    assert.equal(stream(s,0),0)
    assert.ok(stream(s,1000)-stream(s,500)>stream(s,2200)-stream(s,1700))
    assert.ok(atMark(s,lo)&&atMark(s,hi))
    assert.ok(!atMark(s,lo-1)&&!atMark(s,hi+1))
    let t=1
    while(stream(s,t+1)<lo)t++
    const stopped=step(s,'pour',t)
    assert.equal(stopped.phase,'fill')
    const topped=step(stopped,'small')
    assert.equal(topped.phase,'cork')
    assert.ok(atMark(topped))
    assert.equal(operate(topped,'small'),topped)
    const sealed=step(topped,'cork')
    assert.equal(sealed.seals[i],'topped')
    if(i<2)s=step(sealed,'set')
  }
})
test('rising foam over the lip costs the current bottle only',()=>{
  const one=bottle(begin(),2700)
  const spill=doAll(one,'set',['pour',3000])
  assert.equal(spill.phase,'spill')
  assert.equal(spill.spills,1)
  assert.equal(operate(spill,'reserve'),spill)
  const next=step(spill,'retry')
  assert.deepEqual(next.seals,['clean'])
  const end=bottle(bottle(next,2600),2450)
  assert.ok(!medallion(end))
  assert.equal(end.phase,'gift')
})
test('three clean pours earn the golden hop, an unhurried tap shift still earns a gift',()=>{
  const medal=perfect()
  assert.ok(medallion(medal))
  const tapped=drip(drip(drip(begin())))
  assert.ok(!medallion(tapped))
  for(const v of [medal,tapped]){
    assert.equal(v.phase,'gift')
    assert.equal(advanceTimer(v,90000000),v)
    for(const a of ['keep','give'])assert.equal(step(v,a).choice,a)
  }
})
test('the clock starts with the bottle and stops before the gift, including reduced motion',()=>{
  const g=doAll(perfect(),'give','rush')
  assert.equal(timeLeft(g),23000)
  assert.equal(advanceTimer(g,1e9),g)
  const warm=step(g,'set')
  const top=step(warm,'small')
  assert.equal(timeLeft(warm)-timeLeft(top),550)
  const late=advanceTimer(top,timeLeft(top))
  saved(late)
  assert.equal(late.phase,'late')
  assert.equal(operate(late,'pour',2500),late)
  assert.equal(allowance(step(late,'rush')),23000)
  assert.equal(step(late,'again').rush,false)
  const won=perfect(g)
  assert.equal(advanceTimer(won,2400000),won)
  assert.equal(won.phase,'gift')
  assert.ok(timeLeft(won)>0)
})
test('a reserve is used once and remembers its own beer when the new delivery is different',()=>{
  const s=step(step(perfect(),'keep'),'again',trade)
  const spill=doAll(s,'set',['pour',5000])
  const sub=step(spill,'reserve')
  assert.equal(hasSpare(sub),false)
  const two=doAll(sub,'set',['pour',4000])
  assert.equal(operate(two,'reserve'),two)
  const final=doAll(drip(drip(s)),'set',['pour',4000],'reserve')
  assert.equal(lastLabel(final),3)
  assert.equal(final.label,4)
  assert.equal(doAll(final,'give','rush').previous.label,3)
})
test('save rejection covers bogus wins, false favours, invalid labels and malformed inputs',()=>{
  for(const raw of ['{','null','',"[]",writeRun(newRun())])assert.equal(readShift(raw),null)
  for(const bad of [{label:0},{phase:'gift'},{jan:true},{route:10},{label:'3'},{rush:1},{phase:'cork'},
    {level:1},{elapsed:1},{previous:{}},{previous:{label:2,choice:'hi'}},{seals:[null]},
    {seals:['jan']},{seals:['reserve']},{seals:['topped','clean','clean']},{choice:'give'}]){
    assert.equal(readShift(writeShift({...begin(),...bad})),null)
  }
  const g=begin()
  for(const a of ['jan','spill','cork','rush','give','keep','small','reserve','retry'])assert.equal(operate(g,a),g)
  const v=step(g,'set')
  for(const t of [-1,0,Infinity,NaN])assert.equal(operate(v,'pour',t),v)
})
test('a late first frame in the band offers a visible release, then spills if the player waits',()=>{
  const s=step(bottle(bottle(begin(),2850),2600),'set')
  const stalled=3650
  assert.equal(firstMarkDelay(s,1500),null)
  const ms=stalled-firstMarkDelay(s,stalled)
  assert.ok(atMark(s,stream(s,ms)))
  assert.equal(step(s,'pour',ms+150).phase,'cork')
  assert.equal(step(s,'pour',ms+330).phase,'spill')
  const topped=step(s,'pour',1750)
  assert.ok(atMark(topped,stream(topped,stalled-firstMarkDelay(topped,stalled))))
})
