import test from 'node:test'
import assert from 'node:assert/strict'
import * as sim from './sim.js'
import {recipes} from './winters.js'
import {bench,measures,releaseOffer,sign,restoration,rank} from './tribute-rules.js'

function fair(seed,kept,later,first=seed%3,next=Math.floor(seed/3)%3){
  const s=sim.newGame(seed)
  if(!kept)sim.sellForVinegar(s,4,300)
  sim.brew(s,later?[5]:[5,6],first)
  for(let i=0;i<8;i++){
    if(i===4&&later)sim.brew(s,[6],next)
    sim.advance(s)
  }
  return s
}

test('Every vintage can recall Lucie, even without 04. A true gueuze needs the second brew.',()=>{
  let threeAgeGames=0
  for(let seed=0;seed<32;seed++)for(const kept of [false,true])for(const later of [false,true]){
    const game=fair(seed,kept,later)
    const before=structuredClone(game)
    const {trial,ids,canFindGueuze}=bench(game)
    assert.equal(ids.includes(4),kept)
    assert.equal(trial([]),null)
    let wins=0,secrets=0
    for(const taps of recipes(ids,measures)){
      const t=trial(taps)
      assert.equal(t.ready,new Set(taps).size>1)
      assert.ok(t.match>=0&&t.match<=100)
      if(t.match===100)assert.ok(t.offset.every(n=>Math.abs(n)<=3))
      assert.equal(t.restored,t.ready&&t.match>=restoration)
      if(t.restored)wins++
      if(t.secret){
        secrets++
        assert.equal(later,true)
        assert.ok(t.match>=90)
        assert.equal(t.beer.style,'Gueuze')
        assert.ok(taps.includes(6))
        assert.ok(taps.some(id=>id===4||id===5))
        assert.ok(taps.some(id=>id<=3))
      }
    }
    assert.ok(wins>1)
    assert.equal(canFindGueuze,secrets>0)
    if(canFindGueuze)threeAgeGames++
    if(kept)assert.ok(trial([1,1,1,4,4]).match>=90)
    assert.deepEqual(game,before)
  }
  assert.ok(threeAgeGames>50)
})

test('Marie can guide even a glass full of harsh old beer to a restoration without cycling',()=>{
  for(const seed of [0,8,26,36,54,196])for(const kept of [false,true])for(const later of [false,true]){
    const {trial,ids,swap,canFindGueuze}=bench(fair(seed,kept,later))
    const options=recipes(ids,measures)
    for(const taps of options.filter((_,i)=>i%17===0).concat([[3,3,3,3,3]])){
      const seen=new Set()
      const success=()=>canFindGueuze?trial(taps).secret:trial(taps).restored
      while(!success()){
        const mix=taps.slice().sort().join()
        assert.ok(!seen.has(mix)&&seen.size<2*measures)
        seen.add(mix)
        const hint=swap(taps)
        assert.ok(hint&&taps.includes(hint.out)&&ids.includes(hint.into))
        taps[taps.indexOf(hint.out)]=hint.into
      }
    }
  }
})

test('Tasting, editing and comparing do not release or spend stock',()=>{
  const s=fair(1,true,true,0,2)
  const before=structuredClone(s)
  const {trial}=bench(s)
  const taps=[1,1,1,4,6]
  for(let i=1;i<taps.length;i++)assert.ok(!trial(taps.slice(0,i)).ready)
  assert.equal(trial(taps).secret,true)
  assert.equal(trial(taps).match,100)
  assert.equal(rank(trial(taps)),rank(trial(taps.slice().reverse())))
  assert.ok(rank(trial(taps))>rank(trial([1,1,1,4,4])))
  for(const bad of [[],[4,4],[4,4,4,4,4],[1,1,1,1,4,6]]){
    assert.throws(()=>sign(s,bad,'Too soon',false),/Fill the glass/)
  }
  assert.deepEqual(s,before)
})

test('One signed label, one sale. Both sizes and both endings carry into the family cellar.',()=>{
  for(const large of [true,false])for(const taps of [[1,1,1,4,6],[3,3,3,3,2]]){
    const s=fair(1,true,true,0,2)
    const cash=s.cash
    const offer=releaseOffer(s,taps,large)
    const name='Marie & Henri'
    const outcome=sign(s,taps,name,large)
    assert.equal(outcome.restored,taps.includes(6))
    assert.equal(s.cash,cash+offer.price)
    assert.equal(s.releases.length,1)
    const bottle=s.releases[0]
    assert.equal(bottle.bottles,large?266:66)
    assert.equal(bottle.name,name)
    assert.deepEqual(bottle.tribute,outcome)
    for(const b of s.barrels)assert.equal(b.liters,240-(offer.mix[b.id]||0))
    const saved=structuredClone(s)
    assert.throws(()=>sign(s,taps,name,large),/already/)
    assert.deepEqual(s,saved)
  }
})
