import assert from 'node:assert/strict'
import test from 'node:test'
import {fresh,play,tasting,leaseTurns,readLease,options,calendar,deposit,payment} from './lease.js'
const replay=(s,draft=[])=>readLease(JSON.stringify({seed:s.seed,actions:s.actions,draft}))
function spring(seed=1900){
  const s=fresh(seed)
  assert.ok(play(s,'keep'))
  assert.ok(play(s,'pour:122'))
  return s
}
test('Advance booking costs a deposit, keeps an unfinished glass and takes no season',()=>{
  const s=spring(),opening=s.cash
  assert.deepEqual(calendar(s).map(o=>o.turn),[2,3,4])
  assert.equal(play(s,'pledge:5'),false)
  assert.equal(play(s,'pledge:0'),false)
  assert.ok(play(s,'pledge:3'))
  assert.equal(s.cash,opening-deposit)
  assert.equal(s.turn,1)
  assert.ok(!play(s,'pledge:2'))
  assert.deepEqual(replay(s,[1,2]),{s,draft:[1,2]})
})
test('Only reaching the minimum with the promised fruit earns the full advance payout',()=>{
  const plain=spring(),booked=spring()
  assert.ok(play(booked,'pledge:3'))
  for(const s of [plain,booked]){
    assert.ok(play(s,'train'))
    assert.ok(play(s,'fruit:1'))
  }
  const miss=tasting(booked,[2,2,2])
  assert.equal(miss.win,true)
  assert.equal(miss.match,false)
  assert.equal(miss.delivery,false)
  assert.ok(tasting(booked,[1,2,2]).delivery)
  for(const s of [plain,booked])assert.ok(play(s,'pour:122'))
  assert.equal(booked.cash-plain.cash,payment-deposit)
  assert.equal(booked.booking.delivered,true)
  assert.equal(booked.history.at(-1).due,true)
  assert.ok(!play(booked,'pledge:6'))
  while(booked.turn<leaseTurns)assert.ok(play(booked,'work'))
  assert.ok(play(booked,'pour:1233'))
  assert.equal(booked.actions.length,15)
  assert.deepEqual(replay(booked).s,booked)
})
test('Missing an autumn booking costs only the original deposit, even after a reload',()=>{
  const plain=spring(),booked=spring()
  assert.ok(play(booked,'pledge:3'))
  for(const s of [plain,booked])for(let i=0;i<4;i++)assert.ok(play(s,'work'))
  assert.equal(booked.booking.delivered,false)
  assert.equal(booked.cash-plain.cash,-deposit)
  assert.deepEqual(replay(booked).s,booked)
})
test('Cherries can be planned before summer, in every starting vintage tested',()=>{
  for(let seed=1900;seed<2100;seed++){
    const s=spring(seed)
    for(const move of ['pledge:3','pour:122','fruit:1'])assert.ok(play(s,move))
    const item=options(s).find(o=>o.action==='pour:122')
    assert.ok(item.delivery)
    assert.ok(play(s,item.action))
    assert.equal(s.booking.delivered,true)
  }
})

test('Planning can decline a deposit on an impossible summer wish without altering the cellar',async()=>{
  const {scout}=await import('./lease.js')
  const s=spring()
  const first=replay(s).s
  for(let seed=1900;seed<1940;seed++){
    s.seed=seed
    const [summer,autumn]=scout(s)
    assert.equal(autumn.canBook,true)
    if(summer.type===6||summer.type===7)assert.equal(summer.canBook,false)
  }
  s.seed=1900
  assert.deepEqual(s,first)
})
