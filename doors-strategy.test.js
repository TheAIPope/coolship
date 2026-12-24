import assert from 'node:assert/strict'
import test from 'node:test'
import {fresh,guest,play,readDoors,options} from './doors.js'
import {policies,routes,visit} from './doors-players.mjs'

test('Every tested Open Doors day has a winning route and a losing route',()=>{
  for(const seed of [0,1,1997,1998,2009,0xffffffff]){
    const day=routes(seed)
    assert.ok(day.wins>0&&day.wins<day.endings,'No real choice for '+seed)
    assert.ok(day.allServed>0&&day.shared.length>0,'A visitor has to be left behind on '+seed)
    const s=fresh(seed)
    for(const move of day.example)assert.ok(play(s,move))
    assert.equal(s.result.win,true)
    assert.ok(s.orders.every(n=>n>=2))
    assert.deepEqual(s.stock,[0,0,0])
  }
})

test('Both introductions preserve the visitor, cost no stock and can bring a friend',()=>{
  const s=fresh(1997)
  for(const stop of [0,1]){
    assert.equal(s.stop,stop)
    const visitor=guest(s), before=s.stock.slice(), orders=s.orders.slice()
    assert.equal(visitor.from,null)
    assert.ok(play(s,'send'))
    assert.deepEqual(s.stock,before)
    assert.deepEqual(s.orders,orders)
    while(s.stop===stop){
      assert.ok(!options(s).includes('send'))
      assert.ok(play(s,'pour'+stop))
    }
    const again=guest(s)
    assert.equal(again.id,visitor.id)
    assert.equal(again.from,stop)
    assert.ok(visitor.likes.every(i=>again.likes.includes(i)))
    assert.ok(!options(s).includes('send'))
    const previous=s.orders[s.stop]
    assert.ok(play(s,'pour'+s.stop))
    assert.equal(s.orders[stop+1],previous+2)
  }
})

test('Six policy runs on each day resume across every transfer without changing the route',()=>{
  for(const seed of [1997,3204,12345]){
    for(const style of policies){
      const end=visit(seed,style)
      let s=fresh(seed)
      for(const move of end.actions){
        assert.ok(play(s,move))
        const restored=readDoors(JSON.stringify({seed,actions:s.actions}))
        assert.deepEqual(restored.s,s)
        s=restored.s
      }
      assert.deepEqual(s,end)
      assert.deepEqual(s.stock,[0,0,0])
      assert.equal(s.result.win,s.orders.every(n=>n>=2)&&s.result.served>=5)
    }
  }
})

function pourDay(seed,sequence){
  const s=fresh(seed)
  for(const move of sequence.split(' '))assert.ok(play(s,move==='send'?move:'pour'+move))
  return s
}

test('Day 2095. Everyone can enjoy their sample while the loft still falls short',()=>{
  const local=pourDay(2095,'0 2 0 1 1 2')
  assert.deepEqual(local.orders,[3,2,1])
  assert.equal(local.result.served,6)
  assert.equal(local.result.win,false)
  const pear=pourDay(2095,'0 2 send 1 send 0 2 1')
  const introduction=pourDay(2095,'send 2 0 1 send 0 2 1')
  for(const s of [pear,introduction]){
    assert.deepEqual(s.orders,[2,4,3])
    assert.equal(s.result.win,true)
    assert.equal(s.result.served,6)
    assert.deepEqual(s.stock,local.stock)
  }
  assert.equal(introduction.history[3].person.id,0)
  assert.equal(introduction.history[3].orders,2)
})

test('Day 1997. Three tables at two orders each still need five happy visitors',()=>{
  const missed=pourDay(1997,'0 0 send 1 1 send 2 2')
  const saved=pourDay(1997,'0 2 2 0 send 1 1')
  assert.deepEqual(missed.orders,[2,2,2])
  assert.deepEqual(saved.orders,missed.orders)
  assert.equal(missed.result.served,4)
  assert.equal(missed.result.win,false)
  assert.equal(saved.result.served,5)
  assert.equal(saved.result.win,true)
})
