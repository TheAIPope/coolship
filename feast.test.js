import {test} from 'node:test'
import assert from 'node:assert/strict'
import {feastKey,feastDawnKey,newFeast,readFeast,options,playFeast,fromGrove,evenings,score,
  invitation,sealFeast,readFeastDawn,pickFeast,feastGlasses,lastGuest} from './feast.js'
import {groveKey,groveDawnKey,newGrove,playGrove} from './grove.js'
import {newTwin,playTwin,twinKey,twinDawnKey} from './twin.js'
import {fromTwins} from './grove.js'
import {bookKey} from './night-watch.js'
import {seat,pour} from './feast-players.mjs'

function tap(g,...actions){
  return actions.reduce((t,a)=>{
    const h=playFeast(t,a)
    assert.notEqual(t,h,'No change on '+a+' in '+t.mode)
    assert.deepEqual(h,readFeast(JSON.stringify(h)))
    return h
  },g)
}
const red='bottle1',gold='bottle0'
const glasses=(g,order)=>order.reduce((t,i)=>tap(t,'pour'+i),g)
const lea=g=>glasses(g,[0,1,2,2,1,0])
const rosa=g=>glasses(g,[0,1,2,1,2,0])
const third=g=>glasses(g,[0,0,1,2,1,2])
const perfect=()=>third(tap(third(seat(0,true)),'next'))
test('The oak still in the cellar follows the promised tree. Earlier saves stay independent.',()=>{
  const twin=['fill','stamp','stamp','age','taste0','taste1','sell1'].reduce(playTwin,newTwin())
  const grove='start pick2 pick0 pick1 gift1 next pick2 pick2 pick2 gift2'.split(' ').reduce(playGrove,newGrove(fromTwins(twin)))
  const before=JSON.stringify([twin,grove])
  const g=newFeast(fromGrove(grove))
  assert.equal(g.origin.tree,'Hill')
  assert.equal(g.origin.number,twin.lot.number)
  assert.deepEqual(g.origin.mark,twin.marks[0])
  const served=lea(tap(g,'take','arrive'))
  const award=sealFeast(tap(served,'next','pour0','pour1','pour2',gold,'pour0','pour1','pour2'),Date.now())
  assert.equal(award.run.origin.tree,'Hill')
  assert.equal(new Set([feastKey,feastDawnKey,groveKey,groveDawnKey,twinKey,twinDawnKey,bookKey]).size,7)
  assert.equal(JSON.stringify([twin,grove]),before)
})
test('The door gates the first pour. No serving an empty chair or overfilling a glass.',()=>{
  const g=newFeast()
  assert.equal(playFeast(g,'pour0'),g)
  assert.equal(playFeast(g,'arrive'),g)
  const h=tap(g,'take','arrive','pour0')
  assert.equal(playFeast(h,'pour2'),h)
  const j=tap(h,'pour0')
  assert.equal(playFeast(j,'pour0'),j)
  assert.ok(options(j).includes('pour2'))
  const k=tap(j,'pour2')
  assert.equal(k.bottle,0)
  assert.equal(k.remaining[1],0)
  assert.equal(playFeast(k,red),k)
  assert.deepEqual(playFeast(k,'undo'),j)
})
test('Identical glasses change the following guest, gift and achievable score by serving order',()=>{
  const a=lea(seat(0)),b=rosa(seat(0))
  assert.deepEqual(a.fills,b.fills)
  assert.equal(score(a),2)
  assert.equal(score(b),2)
  const n=tap(a,'next'),m=tap(b,'next')
  assert.deepEqual(n.guests,['Léa','Nina','Rosa'])
  assert.deepEqual(m.guests,['Rosa','Ella','Léa'])
  assert.deepEqual(n.remaining,[3,4])
  assert.deepEqual(m.remaining,[4,3])
  assert.deepEqual(invitation(a,2).stock,n.remaining)
  assert.ok(m.wants.reduce((s,x)=>x+s)>m.remaining[1])
  const h=tap(n,'pour0','pour1','pour2',gold,'pour0','pour1','pour2')
  assert.equal(score(h),5)
  assert.ok(h.won)
  assert.deepEqual(tap(h,'again'),seat(0))
  assert.equal(tap(h,'new').seed,1)
})
test('Toast early or offer a second chance to the guest with the full glass you missed',()=>{
  const g=lea(seat(0)),stop=tap(g,'undo','toast')
  assert.equal(lastGuest(stop),-1)
  assert.equal(playFeast(stop,'invite'),stop)
  assert.equal(lastGuest(g),0)
  const h=tap(g,'invite')
  assert.equal(h.guests[2],'Jan')
  assert.deepEqual(h.wants,[1,1,2])
  assert.equal(score(thirdOrder(h)),5)
  assert.deepEqual(tap(h,'undo'),g)
  assert.equal(tap(g,'next').guests[2],'Rosa')
  function thirdOrder(t){return glasses(t,[0,1,2,2,0,1])}
})
test('A morning bonus makes six favourites possible. Guest number, stock and actions replay exactly.',()=>{
  const g=perfect()
  assert.equal(score(g),6)
  assert.ok(g.won)
  assert.deepEqual(tap(g,'again'),seat(0,true))
  let h=seat(0,true)
  for(let i=0;i<50;i++)h=tap(h,gold,red)
  assert.deepEqual(h,seat(0,true))
  for(let i=0;i<evenings.length;i++){
    let h=seat(i)
    while(h.mode!=='finish'){
      if(h.mode==='night'){h=tap(h,'next');continue}
      const c=h.remaining[1-h.bottle]?1-h.bottle:h.bottle
      h=pour(h,+options(h)[0].at(-1),c)
      assert.deepEqual(readFeast(JSON.stringify(h)),h)
      assert.ok(h.remaining.every(n=>n>=0))
    }
    assert.equal(playFeast(h,'new').seed,(i+1)%evenings.length)
  }
})
test('5 am local, a missed week, one answer, correct colour, and no interrupted dinner overwritten',()=>{
  for(const start of [new Date(2027,2,13,23),new Date(2027,10,6,23),new Date(2027,5,1,5)]){
    const s=sealFeast(perfect(),+start),x=feastGlasses(s)
    assert.equal(s.due,+new Date(start.getFullYear(),start.getMonth(),start.getDate()+1,5))
    assert.equal(x.fills[x.answer].reduce((a,b)=>a+b),x.wanted)
    assert.equal(pickFeast(s,1,s.due-1),s)
    assert.equal(pickFeast(s,3,s.due),s)
    for(const i of [0,1,2]){
      const answer=pickFeast(s,i,s.due+7*86400000)
      assert.equal(answer.choice,i)
      assert.deepEqual(readFeastDawn(JSON.stringify(answer)),answer)
      assert.equal(pickFeast(answer,x.answer,s.due+8*86400000),answer)
    }
  }
})
test('Do not trust derived scores, forged chalk, impossible histories or unfinished samples',()=>{
  const g=seat(0)
  assert.deepEqual(readFeast(JSON.stringify({...g,won:true,year:2016,wants:[]})),g)
  assert.equal(sealFeast(g,123),null)
  const tag=sealFeast(perfect(),Date.now())
  for(const mod of [{choice:-1},{run:g},{due:tag.sealed},{due:tag.sealed+28*3600000}])
    assert.equal(readFeastDawn(JSON.stringify({...tag,...mod})),null)
  for(const mod of [{seed:12},{extra:1},{history:['take','pour0']},{origin:{...g.origin,tree:'<img>'}},
    {origin:{...g.origin,mark:[[1,2],[4,5]]}},{history:['take','arrive','pour2']}])
    assert.equal(readFeast(JSON.stringify({...g,...mod})),null)
})
