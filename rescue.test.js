import {test} from 'node:test'
import assert from 'node:assert/strict'
import {newRescue,playRescue,options,pours,invitation,readRescue,
        spareEarned,glassNotes,sendSample,pickGlass,readSample,visitHost,layouts} from './rescue.js'
import {newValley} from './valley.js'
import {nextDawn} from './night-watch.js'
const advance=(g,...actions)=>actions.reduce((s,step)=>{
  const a=typeof step==='number'?'go'+step:step
  const n=playRescue(s,a)
  assert.notEqual(s,n,a)
  return n
},g)
const rescue=(...actions)=>advance(newRescue(),'find','roll',...actions)
const slow=(...split)=>rescue(8,4,0,1,2,'rack',...split,'share')
const fast=(...split)=>rescue(10,6,2,'rack',...split,'share')
const json=JSON.stringify
test('Only rolling spills beer. Never hop a crate or a row edge',()=>{
  const g=rescue()
  assert.equal(g.litres,200)
  for(const a of ['go5','go11','go1','rack','share','again'])assert.equal(playRescue(g,a),g)
  assert.ok(!options(advance(g,8)).includes('go7'))
  const cleared=advance(g,'lift5')
  assert.deepEqual(cleared.blocks,[7])
  assert.equal(cleared.litres,200)
  assert.equal(playRescue(cleared,'patch'),cleared)
  assert.equal(playRescue(cleared,'lift7'),cleared)
  assert.deepEqual(advance(cleared,'undo'),g)
})
test('The longer route can save the young beer and a winter brew',()=>{
  assert.ok(fast().won&&slow().won)
  assert.equal(fast().litres,170)
  assert.equal(slow().litres,150)
  assert.ok(!fast().patched&&!spareEarned(fast()))
  assert.ok(slow().patched&&spareEarned(slow()))
  const favour=rescue('lift5',5,1,2,'rack','share')
  assert.ok(favour.patched&&favour.won&&!spareEarned(favour))
  assert.equal(favour.litres,170)
  assert.deepEqual(pours(slow()),{rosa:80,jan:70,needR:80,needJ:60,served:2})
})
test('A late request for help matters, even when the hose is in reach',()=>{
  const late=rescue(10,9,10,6,2)
  assert.equal(late.litres,150)
  const solo=advance(late,'rack','share')
  assert.ok(!solo.won)
  assert.equal(invitation(solo),'Rosa')
  const fixed=advance(solo,'undo','undo','patch','rack','share')
  assert.ok(fixed.won)
  assert.equal(invitation(fixed),'Jan')
})
test('Missing the last move, undoing and retrying use the same floor',()=>{
  const g=rescue(8,9,8,9,8,9,8,9)
  assert.equal(g.mode,'result')
  assert.ok(!g.saved&&!g.won)
  assert.equal(sendSample(g,Date.now()),null)
  assert.equal(advance(g,'undo').litres,130)
  assert.deepEqual(advance(g,'again'),newRescue())
  assert.equal(advance(g,'new').trip,1)
})
test('Each opening can be retried without changing its number or stakes',()=>{
  for(const [trip,board] of layouts.entries()){
    const g=newRescue({...newValley().origin.lot,name:'The Bridge',number:31,partner:24},trip)
    assert.equal(g.numbers[board.leak],31)
    assert.equal(g.numbers[board.other],24)
    assert.equal(new Set(g.numbers).size,4)
    assert.deepEqual(advance(g,'find','roll','undo','undo'),g)
  }
})
test('A single ten-litre measure changes the dawn invitation',()=>{
  assert.equal(invitation(fast()),'Rosa')
  assert.equal(invitation(fast('less')),'Jan')
  assert.equal(invitation(slow()),'Jan')
  assert.equal(invitation(slow('more')),'Rosa')
  const h=rescue(8,4,0,1,2,'rack')
  assert.deepEqual(advance(h,...Array(60).fill(['more','less']).flat()),h)
  assert.equal(advance(h,'share').litres,h.litres)
})
test('Restore by replaying the route, rejecting illegal saves and ignoring invented scores',()=>{
  const g=fast()
  for(const raw of [null,'{',json({...g,trip:-1}),json({...g,history:['find','go3']}),
    json({...g,lot:{...g.lot,name:'unknown'}}),json({...g,history:Array(25).fill('roll')})])assert.equal(readRescue(raw),null)
  assert.deepEqual(readRescue(json({...g,litres:999,helper:'bad',cart:2,patched:true,won:false})),g)
})
test('Only the next local 5 am can open a glass, even if sealed at five',()=>{
  for(const now of [new Date(2027,2,13,22),new Date(2027,10,6,22),new Date(2027,0,2,5)]){
    const sample=sendSample(slow(),+now),due=sample.due
    assert.equal(due,nextDawn(+now))
    assert.equal(new Date(due).getHours(),5)
    assert.equal(new Date(due).getDate(),now.getDate()+1)
    assert.equal(pickGlass(sample,0,due-1),sample)
    assert.deepEqual(readSample(json(sample)),sample)
    const {answer}=glassNotes(sample)
    const tasted=pickGlass(sample,answer,due)
    assert.deepEqual(pickGlass(sample,answer,due+86400000*18),tasted)
    assert.equal(pickGlass(tasted,1-answer,due),tasted)
    assert.equal(readSample(json({...sample,due:sample.sealed})),null)
    assert.equal(readSample(json({...sample,choice:'0'})),null)
  }
})
test('All guesses unlock the host, a spare physically clears the approach on both return visits',()=>{
  for(const g of [fast(),fast('less'),slow(),slow('more')]){
    const sample=sendSample(g,Date.now())
    assert.equal(visitHost(sample),null)
    for(const pick of [0,1]){
      const next=visitHost(pickGlass(sample,pick,sample.due))
      assert.equal(next.trip,invitation(g)==='Rosa'?6:7)
      assert.deepEqual(next.blocks,layouts[next.trip].blocks.slice(spareEarned(g)?1:0))
      assert.deepEqual(readRescue(json(next)),next)
      if(spareEarned(g)){
        const moves=next.trip===6?[4,0,1,2,3]:[4,0,1,2]
        const delivered=advance(next,'find','roll',...moves,'rack','share')
        assert.ok(delivered.won&&delivered.patched&&!delivered.helper)
        assert.deepEqual(advance(delivered,'again'),next)
      }
    }
  }
})
