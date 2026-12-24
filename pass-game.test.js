import test from 'node:test'
import assert from 'node:assert/strict'
import {newPass,playPass,passBoard,left,matchPair,writePass,readPass,limitFor} from './pass-game.js'

const go=(g,...actions)=>actions.reduce((prev,step)=>{
  const move=typeof step==='number'?'c'+prev.order.indexOf(step):step
  const next=playPass(prev,move)
  assert.notEqual(next,prev,'Rejected '+move+' at '+prev.history.join(','))
  const restored=readPass(writePass(next))
  assert.deepEqual(restored,next)
  return restored
},g)
const hunt=(g=newPass())=>go(g,'c'+(g.id-1),'key')

test('a star follows the barrel, the hint reveals only the changes and neither spends an attempt',()=>{
  let g=newPass()
  assert.deepEqual(passBoard(g).map(b=>b.note),['Pear','Oak','Oak','Hay','Pear','Hay'])
  g=go(g,'c2','c4','key')
  assert.deepEqual(g.history,['c4','key'])
  assert.deepEqual(passBoard(g).map(b=>b.id),[5,2,4,6,3,1])
  assert.deepEqual(passBoard(g).map(b=>b.note),['Hay','','','','',''])
  g=go(g,1,'hint')
  assert.deepEqual(passBoard(g).map(b=>b.note),['Hay','','Pear','','','Pear'])
  assert.equal(g.tries,0)
  assert.equal(playPass(g,'hint'),g)
  assert.equal(playPass(g,'c5'),g)
  g=go(g,4)
  assert.equal(matchPair(g),null)
  assert.equal(playPass(g,'serve'),g)
  g=go(g,'again')
  assert.equal(g.tries,1)
  assert.deepEqual(passBoard(g).map(b=>b.note),['Hay','','Pear','','',''])
})
test('either customer can go first and the reserve promise is kept either way',()=>{
  const g=hunt()
  const familiar=go(g,5,2,'serve',4,3,'serve')
  const original=go(g,3,1,'serve',6,2,'serve')
  const spare=go(g,4,6,'serve',5,2,'serve')
  const alternate=go(g,5,2,'serve',4,6,'serve')
  for(const win of [familiar,original,spare,alternate]){
    assert.ok(win.won)
    assert.equal(win.tries,2)
    assert.equal(win.kept,left(win).includes(3))
    assert.equal(passBoard(win).filter(b=>b.empty).length,4)
    assert.ok(passBoard(win).every(b=>b.empty!==!!b.note))
    for(const a of ['c0','serve','again','key','hint'])assert.equal(playPass(win,a),win)
  }
  assert.equal(familiar.kept,false)
  assert.equal(spare.kept,true)
  const spent=go(g,5,3,'serve')
  assert.equal(playPass(spent,'c0'),spent)
  const taken=go(spent,6,1)
  assert.equal(matchPair(taken),null)
  assert.equal(playPass(taken,'serve'),taken)
  assert.equal(go(taken,'again',4,2,'serve').won,true)
  const saved=go(g,6,1,'serve',3,5)
  assert.equal(matchPair(saved),null)
  assert.equal(go(saved,'again',5,2,'serve').kept,true)
})
test('failed and final-try wins reload and a clue cannot extend the attempt limit',()=>{
  const g=go(hunt(),'hint',5,6,'again',3,2,'again')
  const win=go(g,5,2,'serve',4,6,'serve')
  const loss=go(g,5,2,'serve',1,4,'again')
  for(const x of [win,loss]){
    assert.equal(x.tries,4)
    assert.equal(x.phase,'result')
    assert.equal(playPass(x,'c2'),x)
    assert.equal(x.history.length,15)
  }
  assert.equal(win.won,true)
  assert.equal(loss.won,false)
  assert.equal(loss.kept,false)
})
test('last year’s two changes become the real starting notes for the birthday',()=>{
  let solved=0
  for(let round=0;round<120;round++)for(let id=1;id<=6;id++){
    const vintage=newPass(round,id)
    for(const birthday of [false,true]){
      const g=newPass(round,id,birthday)
      if(birthday){
        assert.deepEqual(g.before,vintage.after)
        assert.notEqual(g.order.indexOf(id),vintage.order.indexOf(id))
      }
      assert.equal(limitFor(g),birthday?3:4)
      assert.equal(g.before[id],g.after[id])
      assert.deepEqual(g.order.filter(n=>g.before[n]!==g.after[n]).sort(),[...g.change].sort())
      assert.equal(g.change.length,2)
      const other=g.order.find(n=>g.after[n]===g.shared&&n!==id)
      const a=g.order.find(n=>g.after[n]===g.start)
      const [b,c]=g.order.filter(n=>g.after[n]===g.end)
      const rack=hunt(g)
      if(birthday){
        assert.equal(matchPair(go(rack,a,other)),null)
        assert.equal(matchPair(go(rack,b,id)),null)
        assert.equal(matchPair(go(rack,a,b)),null)
      }
      for(const goal of birthday?[id]:[id,c]){
        const pair=[goal,a,'serve'],inn=[b,other,'serve']
        for(const path of [[...inn,...pair],[...pair,...inn]]){
          const win=go(rack,...path)
          assert.equal(win.won,true)
          assert.equal(win.kept,goal===c)
          solved++
        }
      }
    }
  }
  assert.equal(solved,4320)
})
test('a birthday demands the very same reserve and three attempts really is the limit',()=>{
  const g=hunt(newPass(0,3,true))
  const close=go(g,3,5,'again',2,1,'serve')
  assert.equal(go(close,6,3,'serve').won,true)
  const loss=go(close,4,6,'again')
  assert.equal(loss.won,false)
  assert.equal(loss.phase,'result')
  assert.equal(playPass(loss,'c0'),loss)
  assert.equal(readPass(writePass(close,'farm'),'farm'),null)
})
test('practice, farm and named cask drafts validate actions rather than accepting claimed results',()=>{
  const g=hunt(),raw=writePass(g,'one')
  assert.equal(readPass(raw),null)
  assert.equal(readPass(raw,'two'),null)
  assert.equal(readPass('}{'),null)
  for(const bad of [{history:['key']},{id:0},{round:1000000},{birthday:1},{history:['c2','c0']},
    {history:['c2','key','hint','hint']},{history:['c2','key','c0','c0']},{history:['c0','key','serve']},
    {history:['c2','key','c8']},{history:Array(40).fill('hint')}]){
    assert.equal(readPass(JSON.stringify({...JSON.parse(raw),...bad}),'one'),null)
  }
  assert.deepEqual(readPass(JSON.stringify({...JSON.parse(raw),won:true,kept:true}),'one'),g)
})
