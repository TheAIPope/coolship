import {test} from 'node:test'
import assert from 'node:assert/strict'
import {twinKey,twinDawnKey,newTwin,readTwin,playTwin,options,profile,cups,
  debt,target,outcome,size,vintages,sealTwin,readTwinDawn,twinGlasses,pickTwin} from './twin.js'
import {bookKey} from './night-watch.js'
import {rescueKey,dawnKey} from './rescue.js'

const walk=(g,...steps)=>steps.reduce((s,a)=>{
  const h=playTwin(s,a)
  assert.notEqual(s,h,'Invalid '+a+' during '+s.mode)
  return h
},g)
const open=(seed=0,spare=false)=>walk(newTwin(undefined,spare,seed),'fill','stamp','stamp','age','taste1','taste0')
function bench(plan,age=3,seed=0,spare=false){
  let g=walk(open(seed,spare),plan)
  for(;;){
    g=walk(g,...options(g))
    if(g.age===age)return walk(g,'bench')
    g=walk(g,'age')
  }
}
const serve=(g,line)=>walk(g,...line,'serve')
const now=new Date(2026,11,24,4,59,59).getTime()
test('two chalk marks last for all three winters, including a retry and a reload',()=>{
  const stamp=[[0,0],[.3,.3],[1,0]]
  const run=walk(newTwin(),'fill',stamp,'stamp','age','taste1','taste0','credit','taste0','taste1','age','taste0','taste1','bench','b','b','b','b','serve')
  assert.deepEqual(readTwin(JSON.stringify(run)),run)
  assert.equal(run.history.length,18)
  assert.deepEqual(walk(run,'again').marks[0],stamp)
  assert.equal(walk(run,'again').age,1)
  assert.deepEqual(walk(run,'new'),newTwin(undefined,false,1))
})
test('the green walnut cask can carry a release on its own',()=>{
  const keep=bench('sell0'),lost=bench('sell1')
  assert.equal(profile(keep,1,1).note,'Green walnut')
  assert.equal(profile(keep,1).note,'Apricot')
  assert.equal(outcome(serve(keep,'bbbb')).favourite,true)
  assert.deepEqual(cups(lost).map(x=>x.number),[24,47])
  assert.equal(outcome(serve(lost,'aabb')).jan,false)
  assert.equal(playTwin(walk(lost,'b','b'),'b').pours.length,2)
})
test('Jan softens the loaned cask, keeps his share, honours a spare',()=>{
  const half=bench('jan0',2),quarter=bench('jan0',2,0,true),full=bench('credit',2)
  assert.equal(cups(half)[0].bright,cups(full)[0].bright-10)
  assert.deepEqual(options(walk(half,'a','a')),['b'])
  assert.equal(serve(quarter,'aaab').won,true)
  assert.deepEqual(size(walk(quarter,'a','a','b','empty')),[0,0])
})
test('a balanced glass pays for two winters but the third needs length',()=>{
  assert.equal(debt(bench('credit',2)),2)
  assert.equal(serve(bench('credit',2),'aabb').won,true)
  const short=serve(bench('credit',3,1),'aaaa')
  assert.equal(outcome(short).bright,target(short))
  assert.equal(outcome(short).cash,-1)
  assert.equal(short.won,false)
  assert.equal(serve(bench('credit',3,4),'aabb').won,true)
})
test('only legal, complete pours can be offered, even with a forged save',()=>{
  const g=walk(bench('sell0'),'b')
  assert.equal(playTwin(g,'serve'),g)
  assert.equal(sealTwin(g,now),null)
  assert.equal(readTwin(JSON.stringify({...g,history:[...g.history,'serve']})),null)
  assert.deepEqual(readTwin(JSON.stringify({...g,won:true,mode:'result',age:1})),g)
  for(const mark of [[],[[],[]],[[1,2],[0,0]],Array(60).fill([0,0])]){
    assert.equal(readTwin(JSON.stringify({...g,history:['fill',mark]})),null)
  }
})
test('an independent real morning survives a missed week and locks the first glass',()=>{
  assert.equal(new Set([twinKey,twinDawnKey,bookKey,dawnKey,rescueKey]).size,5)
  const s=sealTwin(serve(bench('sell1'),'aaaa'),now)
  assert.equal(s.due,now+1000)
  assert.equal(pickTwin(s,0,s.due-1),s)
  assert.equal(readTwinDawn(JSON.stringify({...s,choice:2})),null)
  assert.equal(readTwinDawn(JSON.stringify({...s,due:s.sealed})),null)
  const {answer,give}=twinGlasses(s)
  assert.equal(give.number,31)
  const t=pickTwin(s,answer,s.due+7*86400000)
  assert.deepEqual(readTwinDawn(JSON.stringify(t)),t)
  assert.equal(t.choice,answer)
  assert.equal(pickTwin(t,1-answer,s.due+10*86400000),t)
  assert.equal(sealTwin(t.run,t.due).due,new Date(2026,11,25,5).getTime())
})
test('each dawn pair differs perceptibly, including the buyer’s sample against identical young beer',()=>{
  let checked=0
  for(const [seed] of vintages.entries())for(const spare of [false,true])for(const a of options(open(seed,spare)))for(const age of [2,3]){
    const g=bench(a,age,seed,spare)
    const [x,y]=cups(g)
    for(let n=4-y.max;n<=x.max;n++){
      const r=serve(g,'a'.repeat(n)+'b'.repeat(4-n))
      const {trial,original,give,take}=twinGlasses(sealTwin(r,now))
      assert.ok(trial.bright!==original.bright||trial.finish!==original.finish)
      assert.equal(4*(trial.bright-original.bright),give.bright-take.bright)
      assert.equal(4*(trial.finish-original.finish),give.finish-take.finish)
      checked++
    }
  }
  assert.equal(checked,864)
})
