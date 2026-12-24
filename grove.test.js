import {test} from 'node:test'
import assert from 'node:assert/strict'
import {groveKey,groveDawnKey,newGrove,readGrove,playGrove,goals,matchOrders,options,score,promised,trips,
  serve,groveGlasses,sealGrove,pickGrove,readGroveDawn,fromTwins} from './grove.js'
import {twinKey,twinDawnKey,playTwin,newTwin,numbers} from './twin.js'
import {bookKey} from './night-watch.js'

const walk=(g,route)=>route.split(' ').reduce((g,a)=>{
  const h=playGrove(g,a)
  assert.notEqual(g,h,'Illegal '+a+' in '+g.mode)
  assert.deepEqual(readGrove(JSON.stringify(h)),h)
  return h
},g)
const first='start pick0 pick1 pick2 gift1 next pick0 pick0 pick1 gift1'
const fourth='start pick2 pick0 pick0 plain next pick0 pick0 pick2 gift2'
const raw=extra=>JSON.stringify({...newGrove(),...extra})

test('A held cask follows the chalk, never the one the buyer took',()=>{
  const t=['fill','stamp','stamp','age','taste0','taste1','sell1'].reduce(playTwin,newTwin())
  assert.equal(t.sold,1)
  const run=newGrove(fromTwins(t))
  assert.equal(run.origin.number,numbers(t)[0])
  assert.deepEqual(run.origin.mark,t.marks[0])
  assert.equal(new Set([groveKey,groveDawnKey,twinKey,twinDawnKey,bookKey]).size,5)
  walk(run,first)
})

test('Same cherries and sales, different first tree, opposite ending',()=>{
  const result=walk(newGrove(),first)
  assert.equal(result.won,true)
  assert.equal(score(result),4)
  const miss=walk(newGrove(),'start pick2 pick0 pick0 plain next pick0 pick0 pick1 gift1')
  assert.equal(score(miss),3)
  assert.equal(miss.won,false)
  assert.equal(promised(miss),false)
  const retry=walk(miss,'again start pick0 pick2 pick0 plain next pick0 pick0 pick1 gift1')
  assert.equal(retry.won,true)
  assert.equal(score(retry),3)
  assert.deepEqual(retry.winters,miss.winters)
  assert.deepEqual(walk(retry,'undo gift1'),retry)
})

test('A pair can be two ruby baskets but the same basket never pays twice',()=>{
  const clash=walk(newGrove(),'start pick1 pick1 pick0')
  assert.deepEqual(matchOrders(clash),{jan:true,rosa:false,shared:true,ruby:true})
  let total=0,shared=0
  for(let seed=0;seed<trips.length;seed++)for(const year of [2003,2004])
    for(let a=0;a<=3;a++)for(let b=0;b<=3-a;b++){
      const g={...newGrove(undefined,seed),year,mode:'divide',picked:[a,b,3-a-b]}
      const possible=options(g).filter(x=>x!=='plain').map(x=>serve(g,+x.at(-1)))
      const m=matchOrders(g)
      assert.equal(m.jan,possible.some(w=>w.jan))
      assert.equal(m.jan&&m.rosa,possible.some(w=>w.rosa&&w.jan))
      assert.equal(m.shared,possible.some(w=>w.rosa)&&m.jan&&!m.rosa)
      if(m.ruby)assert.equal(goals(g).rosa,2)
      total++;if(m.shared)shared++
    }
  assert.equal(total,240)
  assert.ok(shared>0)
})

test('Weather four needs a fruit sale. The 2013 graft opens a previously impossible order.',()=>{
  const g=newGrove(undefined,3),h=walk(g,fourth)
  assert.equal(score(h),3)
  assert.equal(h.won,true)
  assert.equal(playGrove(walk(g,'start pick0 pick2'),'pick2').mode,'pick')
  assert.equal(walk(g,'start pick0 pick2').stock[2],0)
  const later=newGrove(g.origin,g.seed,h.protected)
  const perfect=walk(later,'start pick0 pick2 pick2 gift0 next pick0 pick0 pick2 gift2')
  assert.equal(score(perfect),4)
  assert.ok(perfect.won)
  assert.equal(walk(perfect,'new').graft,2)
  assert.equal(walk(perfect,'new').seed,4)
})

test('A real five o’clock comparison waits indefinitely, with the same answer and a single swap',()=>{
  for(const route of [first,'start pick1 pick2 pick0 plain next pick2 pick1 pick0 plain',fourth]){
    const g=walk(newGrove(undefined,route===fourth?3:0),route)
    for(const day of [new Date(2027,2,13,21),new Date(2027,10,6,12),new Date(2027,5,1,5)]){
      const s=sealGrove(g,+day),{answer,tree,rival,fixed,scores}=groveGlasses(s)
      assert.equal(s.due,+new Date(day.getFullYear(),day.getMonth(),day.getDate()+1,5))
      assert.equal(scores[answer],fixed+tree)
      assert.equal(scores[1-answer],fixed+rival)
      assert.notEqual(tree,rival)
      assert.deepEqual(readGroveDawn(JSON.stringify(s)),s)
      assert.equal(pickGrove(s,answer,s.due-1),s)
      for(const offset of [0,70*86400000]){
        const other=pickGrove(s,1-answer,s.due+offset)
        assert.equal(other.choice,1-answer)
        assert.equal(pickGrove(other,answer,s.due+offset),other)
        assert.deepEqual(other.run,g)
      }
    }
  }
})

test('Only legal histories, chalk coordinates and tags are restored',()=>{
  assert.deepEqual(readGrove(raw({won:true,year:2014,stock:[3,3,3]})),newGrove())
  for(const bad of [{seed:12},{seed:-1},{graft:3},{v:2},{history:['start','plain']},
    {origin:{...fromTwins(),note:'<svg>'}},{origin:{...fromTwins(),mark:[[0,0],[1,2]]}}])assert.equal(readGrove(raw(bad)),null)
  assert.equal(sealGrove(newGrove(),1),null)
  const good=sealGrove(walk(newGrove(),first),Date.now())
  for(const bad of [{choice:2},{run:newGrove()},{due:good.sealed-1},{due:good.sealed+29*3600000}])
    assert.equal(readGroveDawn(JSON.stringify({...good,...bad})),null)
})
