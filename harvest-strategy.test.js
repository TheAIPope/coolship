import assert from 'node:assert/strict'
import test from 'node:test'
import {startRain,sortRain,readRain,saveRain} from './rain.js'
import {styles,choose,harvest,perfect,routes} from './harvest-players.mjs'

test('A fair split and a repair after taking gold remain possible on every sampled pair',()=>{
  for(const seed of [0,1,1905,1910,3204,0xffffffff]){
    const day=routes(seed)
    assert.ok(day.perfect>0&&day.perfect<day.endings,'No stakes for '+seed)
    assert.ok(day.firstGold>0&&day.recover>0,'No way back for '+seed)
    const s=startRain(seed)
    for(const move of day.example)assert.ok(sortRain(s,move))
    assert.ok(perfect(...s.results))
    assert.ok(perfect(...harvest(seed,'Read both orders').results))
  }
})

test('The first pair rewards reading both crates over a fixed order or always taking our colour',()=>{
  for(const style of ['First three','Fill Léa first','Red to brewer','Barrel colour']){
    assert.ok(!perfect(...harvest(1905,style).results),style)
  }
  const [early,late]=harvest(1905,'Gold first').results
  assert.ok(early.gold&&!early.shared)
  assert.ok(late.brew&&late.shared&&!late.gold)
  const s=harvest(1905,'Read both orders')
  assert.ok(perfect(...s.results))
  const [a,b]=s.results
  assert.ok(a.shared&&a.brew&&!a.gold)
  assert.ok(b.shared&&b.gold)
  assert.equal(b.left[0],'rare')
  assert.equal(b.left.length+b.right.length,8)
})

test('Strategy replays preserve both crates, the gift and catches through every interruption',()=>{
  for(const seed of [1905,2026])for(const style of styles){
    const expected=harvest(seed,style)
    let s=startRain(seed)
    for(const move of expected.actions){
      if(move==='miss')s.caught=true
      assert.ok(sortRain(s,move))
      const revived=readRain(saveRain(s))
      assert.deepEqual(revived,s)
      s=revived
    }
    assert.deepEqual(s,expected)
  }
})

test('An actual lost handful affects only its summer. A second vintage can still meet both orders',()=>{
  for(const seed of [1905,1906,1912,1931]){
    for(let missed=1;missed<=5;missed++){
      const s=startRain(seed)
      s.caught=true
      for(let i=0;i<7;i++)assert.ok(sortRain(s,i===missed?'miss':choose(s,'Read both orders',i)))
      const a=s.results[0]
      assert.equal(a.left.length+a.right.length,6)
      assert.ok(!a.shared)
      assert.ok(sortRain(s,'next'))
      assert.equal(s.caught,false)
      assert.deepEqual(s.left,[])
      for(let i=0;i<7;i++)assert.ok(sortRain(s,choose(s,'Read both orders',i)))
      assert.ok(s.results[1].brew&&s.results[1].shared)
    }
  }
})

test('The same dropped fruit costs the reserve or Léa’s order, depending on the use of her gift',()=>{
  for(let seed=1905;seed<1925;seed++){
    const rush=harvest(seed,'Miss in second')
    const help=harvest(seed,'Protect gift')
    assert.equal(help.actions.indexOf('miss'),rush.actions.indexOf('miss'))
    assert.deepEqual(help.results[0],rush.results[0])
    assert.ok(help.results[0].shared)
    const a=rush.results[1],b=help.results[1]
    assert.ok(a.gold&&!a.shared)
    assert.ok(b.brew&&!b.gold&&b.shared)
  }
})
