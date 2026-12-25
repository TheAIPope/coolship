import { test } from 'node:test'
import assert from 'node:assert/strict'
import {newWeekend} from './weekend.js'
import {brief,newJo,readJo,stepJo,trial,tally,saveOrder,readOrder,spring,morning} from './jo.js'

const raw=JSON.stringify
function run(g,ids){
  for(const id of ids.split(' ')){
    const copy=raw(g)
    const h=stepJo(g,id)
    assert.equal(raw(g),copy)
    assert.deepEqual(readJo(raw(h)),h,id+' '+h.phase)
    g=h
  }
  return g
}
const welcome=newJo(newWeekend())
const first=run(welcome,'take b a bench')
const second=run(first,'mix3 taste send trade a bench')
const last=run(second,'nell mix4 taste send rack a bench')
const complete=run(last,'mix4 taste send')

test('Jo inherits a memory, a new flavour and a fixed number of jugs',()=>{
  assert.equal(brief(first).nose,'Apricot')
  assert.equal(brief(first).aroma,'Lemon peel')
  assert.equal(brief(first).home,31)
  assert.equal(brief(second).guest,'Anouk')
  assert.equal(brief(complete).guest,'Léa')
  const t=run(first,'mix3 taste swap')
  assert.equal(t.as,'Jules')
  assert(trial(t).canSend)
  for(const id of ['nell','mix2']){
    const other=stepJo(t,id)
    assert(!trial(other).canSend)
    assert.equal(stepJo(other,'send'),other)
    assert.deepEqual(other.stock,[5,5])
  }
  assert.deepEqual(tally(complete),{count:3,stars:3,both:true,spare:3,perfect:true})
  assert.equal(run(complete,'again').seed,1)
})
test('Try a smaller case, reopen an order or undo both refills',()=>{
  const t=run(last,'mix5 taste')
  assert(trial(t).canShort)
  assert.equal(stepJo(t,'send'),t)
  assert.equal(tally(run(t,'short')).count,2)
  assert.deepEqual(run(t,'short rewind'),t)
  assert.deepEqual(run(complete,'rewind rewind rewind'),run(first,'mix3 taste'))
  assert.deepEqual(run(second,'rewind'),run(first,'mix3 taste'))
  for(const [key,v] of Object.entries({stock:[100,0],seed:6,as:'Léa',phase:'find',round:3,bonus:0,orders:complete.orders.slice(1)})){
    assert.equal(readJo(raw({...complete,[key]:v})),null,key)
  }
  for(const junk of ['invalid','null','{}','[]'])assert.equal(readJo(junk),null)
})
test('Local dawn survives DST, a missed fortnight, a parked order and a new winter',()=>{
  const old=process.env.TZ
  try{
    for(const [tz,y,m,d,h] of [
      ['America/New_York',2027,2,13,22],['America/New_York',2027,10,6,18],
      ['Europe/Brussels',2027,2,27,10],['Europe/Brussels',2027,9,30,17],
      ['Asia/Kathmandu',2027,0,22,4],['Australia/Lord_Howe',2027,3,3,5],
      ['Pacific/Auckland',2027,8,25,21],['UTC',2027,11,31,19]]){
      process.env.TZ=tz
      const now=+new Date(y,m,d,h,0,0)
      const k=saveOrder(complete,null,now)
      assert.equal(k.due,+new Date(y,m,d+(h>=5?1:0),5,0,0))
      assert.deepEqual(readOrder(raw(k)),k)
      assert.equal(saveOrder(complete,k,now+1),k)
      const aim=spring(k).aim
      const late=k.due+14*86400000
      assert.equal(morning(k,'mix'+aim,k.due-1),k)
      const t=morning(k,'mix'+aim,k.due)
      assert.equal(morning(t,'send',late),t)
      const tasted=morning(t,'taste',late)
      assert.deepEqual(readOrder(raw(tasted)),tasted)
      const won=morning(tasted,'send',late)
      assert.equal(won.won,true)
      assert.equal(morning(won,'send',late),won)
      assert.equal(readOrder(raw({...won,amount:won.amount+1})),null)
      assert.equal(readOrder(raw({...won,bonus:2})),null)
      assert.equal(saveOrder(complete,won,late+55).bonus,complete.side)
      assert.equal(saveOrder(last,won,late+55),won)
    }
  }finally{if(old===undefined)delete process.env.TZ;else process.env.TZ=old}
})
