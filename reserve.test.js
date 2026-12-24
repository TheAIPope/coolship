import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newReserve,playReserve,readReserve,reserveKey,reserveDawnKey,fromTable,stock,values,remaining,recipe,
  reserveGlasses,readReserveDawn,sealReserve,pickReserve,trade,rescue,result,winters} from './reserve.js'
import {newFeast,playFeast,feastKey,feastDawnKey} from './feast.js'
import {groveKey,groveDawnKey} from './grove.js'
import {twinKey,twinDawnKey} from './twin.js'
import {nextDawn,bookKey} from './night-watch.js'
import {plans} from './reserve-players.mjs'
const play=(g,actions)=>actions.split(' ').reduce((r,a)=>{
  const h=playReserve(r,a)
  assert.notEqual(h,r,a+' '+r.mode)
  assert.deepEqual(readReserve(JSON.stringify(h)),h)
  return h
},g)
const begin='look0 stamp look1 stamp'
const share=begin+' share0 keys wait'
const sell=begin+' sell0 keys wait'
const blend='pour0 pour0 pour1 pour1 pour1 pour2 serve'
const alternative='pour1 pour2 pour2 pour1 pour1 pour2 serve'
test('Jan keeps the promise he signed on a second invitation. The mark and other appointments survive.',()=>{
  const o={name:'The Bridge',number:17,tree:'Brook',mark:[[0,.3],[.1,.9],[.5,.4],[1,.8]],note:'Apricot'}
  const g=('take arrive pour0 pour1 pour2 pour1 pour2 pour0 invite pour2 pour2 pour0 pour0 toast').split(' ').reduce(playFeast,newFeast(o))
  assert.ok(g.won)
  const before=JSON.stringify(g),start=newReserve(fromTable(g))
  assert.equal(start.origin.who,'Jan')
  assert.equal(start.origin.signed,true)
  const first=play(start,'look0 stamp look1')
  assert.deepEqual(first.marks[0],o.mark)
  const drawing=[[.1,.2],[.5,.4],[.2,.9]]
  const h=playReserve(first,drawing)
  const k=play(h,'share0 keys wait '+blend)
  const newTry=play(k,'again '+begin)
  assert.deepEqual(newTry.marks,[o.mark,drawing,null])
  assert.deepEqual(readReserve(JSON.stringify(h)),h)
  assert.equal(JSON.stringify(g),before)
  assert.equal(new Set([reserveKey,reserveDawnKey,feastKey,feastDawnKey,groveKey,groveDawnKey,twinKey,twinDawnKey,bookKey]).size,9)
})
test('Keeper and heir are distinct. The heir’s mark holds a full cask and the rent decision protects different beer.',()=>{
  const g=play(newReserve(),'look0 stamp')
  assert.equal(playReserve(g,'look0'),g)
  const h=play(g,'look1 stamp')
  assert.equal(playReserve(h,'sell1'),h)
  assert.deepEqual(stock(play(h,'share0')),[2,3,1])
  assert.deepEqual(stock(play(h,'sell0')),[0,3,3])
  assert.deepEqual(stock(play(newReserve(),'look1 stamp look0 stamp share1')),[3,2,1])
  assert.equal(result(play(newReserve(),share+' '+blend)).perfect,true)
})
test('Selling the family beer, the same six pours succeed only when Margot saves the lemon in 68',()=>{
  const b=play(newReserve(),sell)
  assert.deepEqual(values(b),[2,0,1])
  assert.equal(recipe(b),null)
  const loss=play(b,alternative)
  assert.ok(!loss.won)
  const d=rescue(loss)
  assert.equal(d.mode,'decide')
  assert.equal(d.sold,0)
  assert.equal(playReserve(d,'cool0'),d)
  const won=play(d,'cool2 '+alternative)
  assert.ok(won.won&&!result(won).perfect)
  assert.deepEqual(won.fills,loss.fills)
  assert.deepEqual(won.marks,loss.marks)
  const returned=play(newReserve(b.origin,0,true,loss.marks),sell+' pour0 pour2 pour2 pour1 pour1 pour2 serve')
  assert.ok(result(returned).perfect)
  assert.equal(returned.sold,0)
})
test('Two incompatible glasses can be fixed by a single swap. Repeated trades conserve beer and save space.',()=>{
  const h=play(newReserve(),share+' pour0 pour1 pour1 pour0 pour1 pour2')
  assert.deepEqual(result(h).met,[false,false])
  const success=trade(h,1,0)
  assert.ok(result(success).perfect)
  assert.deepEqual(remaining(h),remaining(success))
  assert.deepEqual(playReserve(success,'undo'),h)
  assert.equal(trade(success,2,0),success)
  assert.equal(playReserve(h,'mix000000'),h)
  let g=h
  for(let n=0;n<100;n++){
    const next=trade(g,1,0)
    assert.deepEqual(playReserve(next,'undo').fills,g.fills)
    assert.ok(next.history.length<=15)
    assert.deepEqual(readReserve(JSON.stringify(next)),next)
    g=next
  }
  assert.deepEqual(play(g,'reset'),play(newReserve(),share))
})
test('A drag changes a single cup atomically. Cup switching never permits overfill or negative stock.',()=>{
  const start=play(newReserve(),share)
  const g=play(start,'to12')
  assert.deepEqual(g.fills,[[],[2]])
  assert.deepEqual(play(g,'undo'),start)
  assert.equal(playReserve(g,'pour2'),g)
  const h=play(g,'pour1 pour1')
  assert.equal(playReserve(h,'to10'),h)
  assert.equal(playReserve(h,'serve'),h)
  assert.deepEqual(play(start,'cup1 cup0'),start)
})
test('The dawn flight changes a single measure. Both guesses keep the extra pour after a missed week.',()=>{
  const g=play(newReserve(),share+' '+blend)
  for(const month of [2,10]){
    const afterDinner=+new Date(2027,month,month===2?13:6,23,15)
    const s=sealReserve(g,afterDinner)
    assert.equal(s.due,nextDawn(afterDinner))
    assert.equal(new Date(s.due).getHours(),5)
    const {totals,answer,source}=reserveGlasses(s)
    assert.equal(totals[answer],4)
    assert.equal(source,0)
    assert.notEqual(totals[0],totals[1])
    assert.equal(pickReserve(s,answer,s.due-1),s)
    for(const n of [0,1]){
      const t=pickReserve(s,n,s.due+7*86400000)
      assert.equal(t.choice,n)
      assert.equal(pickReserve(t,1-n,t.due+8*86400000),t)
      assert.deepEqual(readReserveDawn(JSON.stringify(t)),t)
    }
  }
})
test('Bad records and injected guests cannot invent stock, invitations or a tasting.',()=>{
  const g=play(newReserve(),sell)
  for(const p of [{origin:{...g.origin,who:'<bad>'}},{signs:[[[2,1],[1,1]],null,null]},
      {history:[...g.history,'pour0']},{history:['look2','stamp','look2']},{seed:99}]){
    assert.equal(readReserve(JSON.stringify({...g,...p})),null)
  }
  assert.equal(readReserveDawn(JSON.stringify({run:g,v:1,sealed:1,due:2,choice:null})),null)
  assert.deepEqual(readReserve(JSON.stringify({...g,won:true,sold:-1})),g)
})
test('All 12 orders have a joint victory. The last case needs a morning favour for both exact blends.',()=>{
  for(const [seed] of winters.entries())for(const bonus of [false,true]){
    let won=false,best=false
    plans(newReserve(undefined,seed,bonus),g=>{won||=!!recipe(g);best||=!!recipe(g,true)})
    assert.ok(won)
    assert.equal(best,bonus||seed!==11)
  }
})
test('Margot repeats the family proportions, trades one measure and saves the new recipe. Short stock cannot be invented.',()=>{
  const first=play(newReserve(),share+' '+blend)
  const n=play(first,'new')
  assert.deepEqual(n.card.fills,first.fills)
  const same=play(n,share+' repeat')
  assert.deepEqual(same.fills,first.fills)
  assert.equal(result(same).won,false)
  const amended=trade(same,2,2)
  assert.ok(result(amended).won)
  const served=play(amended,'serve')
  assert.deepEqual(play(served,'new').card.fills,amended.fills)
  const saved=sealReserve(served,Date.now())
  assert.deepEqual(readReserveDawn(JSON.stringify(saved)),saved)
  const sold=play(n,sell)
  assert.equal(playReserve(sold,'repeat'),sold)
  assert.equal(playReserve(first,'repeat'),first)
  assert.equal(readReserve(JSON.stringify({...n,card:{seed:0,fills:[[0,1,2],[0,1,3]]}})),null)
})
