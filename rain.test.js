import test from 'node:test'
import assert from 'node:assert/strict'
import {startRain,sortRain,readRain,saveRain,gradeRain,rainRecord,currentRain} from './rain.js'

function sequence(first,second){
  const s=startRain()
  for(const m of first+'n'+second)assert.ok(sortRain(s,{l:'left',r:'right',n:'next'}[m]))
  return s
}
test('One different toss changes which reserve we uncork. Everything else stays equal',()=>{
  const share=sequence('lrrllrr','lrlrlrr')
  const keep=sequence('lrrllrl','lrlrlrr')
  assert.deepEqual(share.rows,keep.rows)
  assert.deepEqual(share.results.map(rainRecord),[4,5])
  assert.deepEqual(keep.results.map(rainRecord),[2,4])
  assert.deepEqual(share.results[1].left.slice(1),keep.results[1].left)
  for(const s of [share,keep]){
    assert.equal(currentRain(s),null)
    for(const move of ['left','right','miss','next'])assert.equal(sortRain(s,move),false)
    assert.equal(s.actions.length,15)
    assert.deepEqual(readRain(saveRain(s)),s)
  }
})
test('Opening and final handfuls cannot fall. Partial saves resume at the same fruit and pace.',()=>{
  let s=startRain(420)
  s.previous=[5,1]
  s.storm=false
  for(let year=0;year<2;year++){
    if(year)assert.ok(sortRain(s,'next'))
    assert.equal(sortRain(s,'miss'),false)
    assert.equal(sortRain(s,'next'),false)
    for(let i=0;i<6;i++)assert.ok(sortRain(s,i%2?'right':'left'))
    assert.equal(currentRain(s),'rare')
    assert.equal(sortRain(s,'miss'),false)
    const saved=readRain(saveRain(s))
    assert.deepEqual(saved,s)
    s=saved
    assert.ok(sortRain(s,'left'))
    assert.equal(sortRain(s,'right'),false)
  }
})
test('A crate filled with the wrong shade can still fall short. An old-tree lot counts once.',()=>{
  const s=startRain()
  s.left=['dark','dark','dark','rare']
  s.right=['red','red','red','rare']
  const r=gradeRain(s)
  assert.ok(!r.brew&&!r.gold&&!r.shared)
  s.right[0]='dark'
  s.left[0]='red'
  assert.ok(gradeRain(s).gold&&gradeRain(s).shared)
})
test('Malformed saves cannot invent crates, results, old gifts or skip the harvest',()=>{
  const valid={seed:34,actions:[]}
  for(const b of [null,0,'',{}, {...valid,seed:1.2},{...valid,seed:-1},{...valid,actions:'left'},
    ...[['next'],['miss'],['right','bogus'],['constructor'],[null],Array(16).fill('left')].map(actions=>({...valid,actions}))]){
    assert.equal(readRain(JSON.stringify(b)),null)
  }
  assert.equal(readRain('{bad'),null)
  assert.deepEqual(readRain(JSON.stringify({...valid,year:1,left:['rare'],previous:[5,99],results:[{shared:true}]})),startRain(34))
})
