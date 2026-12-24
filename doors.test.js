import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,play,options,guest,readDoors} from './doors.js'

const day=(actions=[],other={})=>readDoors(JSON.stringify({seed:2095,actions,...other}))
test('Opening route is independent of the device clock and trial taps cost no stock',()=>{
  const saved=day([],{selected:0,previous:[3,2,1]})
  assert.equal(guest(saved.s).name,'Ella')
  assert.equal(saved.selected,0)
  assert.deepEqual(saved.previous,[3,2,1])
  assert.deepEqual(saved.s,fresh(2095))
  assert.deepEqual(saved.s.stock,[2,2,2])
  assert.deepEqual(day([],{feedback:true,previous:['old',3,2],selected:9}),day())
})
test('Referral carries taste memory and opens a second order only with the host beer',()=>{
  for(const [move,n] of [['pour0',1],['pour1',2],['pour2',0]]){
    const ledger=['send','pour2','pour0']
    const s=day(ledger).s
    assert.deepEqual(guest(s),{id:0,name:'Ella',likes:[0,1],from:0,plus:1})
    assert.equal(s.stop,1)
    assert.ok(play(s,move))
    assert.equal(s.orders[1],n)
    assert.equal(s.history.at(-1).person.name,'Ella')
    assert.deepEqual(s,day([...ledger,move],{feedback:true}).s)
  }
})
test('A declined taste still spends one sample, and no guest can take a second',()=>{
  const s=fresh(2095)
  assert.ok(play(s,'pour1'))
  assert.deepEqual(s.stock,[2,1,2])
  assert.deepEqual(s.orders,[0,0,0])
  assert.equal(guest(s).name,'Rita')
  assert.ok(play(s,'pour1'))
  const before=structuredClone(s)
  assert.equal(play(s,'pour1'),false)
  assert.deepEqual(s,before)
  assert.equal(day(s.actions,{selected:1}).selected,-1)
  assert.equal(day(s.actions,{selected:0,feedback:true}).selected,-1)
})
test('A completed outing with a saved reaction cannot pay twice or leak into a retry',()=>{
  const route=['send','pour2','pour0','pour1','send','pour0','pour2','pour1']
  const last=day(route,{feedback:true,selected:1})
  assert.ok(last.feedback)
  assert.deepEqual(last.s.result,{win:true,open:3,total:9,served:6})
  assert.deepEqual(last.s.orders,[2,4,3])
  assert.equal(guest(last.s),null)
  assert.deepEqual(options(last.s),[])
  assert.equal(play(last.s,'send'),false)
  assert.deepEqual(day(route).s,last.s)
  assert.notDeepEqual(day().s,last.s)
})
test('Invalid and duplicate actions never reconstruct an invented balance',()=>{
  for(const raw of ['','{','null','[]','{"seed":5}','{"seed":-1,"actions":[]}'])assert.equal(readDoors(raw),null)
  for(const moves of [['send','send'],['x'],[4],['send','pour0','pour2','send'],['pour2','pour2','pour2'],Array(9).fill('send')])assert.equal(day(moves),null)
  assert.deepEqual(day(['pour0'],{s:{orders:[3,3,3]},stock:[9,8,7]}),day(['pour0']))
})
