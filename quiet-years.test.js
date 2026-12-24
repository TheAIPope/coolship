import test from 'node:test'
import assert from 'node:assert/strict'
import {newBar,playBar} from './bar-game.js'
import {sunday,visit,readQuiet,keepsake,route,second,paid,funded,familyBottle,draw,judge,pourBand,ready} from './quiet-years.js'

// Checkpoint at every accepted input. No real clock or career is supplied.
const play=(g,...moves)=>moves.reduce((q,a)=>{
  const before=structuredClone(q)
  const step=Array.isArray(a)?a:[a]
  const next=visit(q,...step)
  assert.deepEqual(q,before)
  assert.notEqual(next,q,'blocked '+step.join(' ')+' during '+q.phase)
  const restored=readQuiet(JSON.stringify(next))
  assert.deepEqual(restored,next)
  return restored
},g)
const approach=(spot,seed=0,bottle)=>play(sunday(seed,bottle),'open',spot,'start')

test('Sunday inherits the actual shared cask, even if Old Chapel was sold',()=>{
  const café=moves=>moves.split(' ').reduce((g,a)=>playBar(g,a),newBar())
  const old=café('keep sell sell pay keep sell trade pay share sell pay sell pay')
  const bridge=café('sell sell sell pay keep pay keep sell trade pay share sell pay')
  for(const [g,id,year,name] of [[old,3,1964,'Old Chapel ’64'],[bridge,4,1965,'The Bridge ’65']]){
    const original=JSON.stringify(g)
    assert.ok(g.won)
    const b=keepsake(g)
    assert.deepEqual(b,{id,year})
    let q=approach('attic',0,b)
    q=play(q,'test','retry','more','test','next','jump',['pour',.60],'bottle')
    assert.equal(familyBottle(q),name)
    assert.equal(familyBottle(play(q,'new')),name)
    assert.equal(JSON.stringify(g),original)
  }
  assert.deepEqual(keepsake(newBar()),{id:3,year:0})
})

test('two rooms, two orders, four winds, every ticket outcome and every recovery',()=>{
  for(let seed=0;seed<4;seed++)for(const first of ['cellar','attic'])for(let errors=0;errors<4;errors++){
    let g=approach(first,seed)
    for(let k=0;k<2;k++){
      assert.equal(second(g),!!k)
      const room=route(g)
      assert.equal(k===0,room===first)
      if(errors&(1<<k)){
        const bad=room==='cellar'?['pour',1]:'test'
        g=play(g,bad,'retry',bad,'retry')
        assert.equal(g.phase,room)
      }
      if(room==='cellar'){
        const n=Math.round(pourBand(g).goal*10)
        g=play(g,'step','empty',...Array(n).fill('step'),'serve')
      }else{
        g=play(g,['adjust',draw(g).mark])
        assert.ok(ready(g))
        g=play(g,'test')
      }
      assert.equal(g.phase,'report')
      if(!k)g=play(g,'next','jump')
    }
    const cash=[100,75,75,50][errors]
    assert.equal(paid(g),cash)
    assert.equal(funded(g),errors===0)
    if(cash===75){
      const shared=play(g,'bottle')
      assert.equal(paid(shared),100)
      assert.ok(funded(shared))
      assert.equal(visit(shared,'bottle'),shared)
    }else assert.equal(visit(g,'bottle'),g)
    const finish=play(g,'finish')
    assert.deepEqual(play(finish,'again'),sunday(seed))
    assert.deepEqual(play(finish,'new'),sunday(seed+1))
  }
})

test('hold and step use one measure, with bounded non-timed controls',()=>{
  for(let seed=0;seed<4;seed++){
    const g=approach('cellar',seed),band=pourBand(g)
    for(const [value,mark] of [[band.min,'clean'],[band.max,'clean'],[band.min-.001,'low'],[band.max+.001,'high']]){
      assert.equal(judge(value,band),mark)
      const end=play(g,['pour',value])
      assert.equal(end.phase,mark==='clean'?'report':'miss')
    }
    assert.equal(visit(g,'serve'),g)
    for(const x of [-1,1.1,null,'0.6',Infinity,NaN])assert.equal(visit(g,'pour',x),g)
    const full=play(g,...Array(10).fill('step'))
    assert.equal(visit(full,'step'),full)
    const attic=approach('attic',seed)
    assert.equal(visit(attic,'less'),attic)
    const open=play(attic,...Array(6).fill('more'))
    assert.equal(visit(open,'more'),open)
    for(const n of [-1,7,1.5,undefined,NaN])assert.equal(visit(attic,'adjust',n),attic)
  }
})
test('unrelated, corrupt or impossible Sunday saves cannot award tickets',()=>{
  const g=approach('cellar')
  for(const raw of ['bad','null','{}',JSON.stringify(newBar())])assert.equal(readQuiet(raw),null)
  for(const patch of [{phase:'result'},{visits:['clean','clean']},{shared:true},{glass:-1},{seed:1e8},{v:2},{bottle:{id:3,year:1901}},{first:'attic'},{miss:'yes'},{vent:1}]){
    assert.equal(readQuiet(JSON.stringify({...g,...patch})),null)
  }
  for(const act of ['next','finish','more','bottle','test','retry','jump'])assert.equal(visit(g,act),g)
})
