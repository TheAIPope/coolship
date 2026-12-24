import {test} from 'node:test'
import assert from 'node:assert/strict'
import {startLost,souvenir,morningSeed,recipe,playLost,readLost,taste,taggedNumber} from './lost-blend.js'
import {labels} from './quiet-years.js'

const at=(day,h=5,m=0)=>new Date(2027,2,day,h,m).getTime()
const clock=at(13)
const first=()=>startLost(souvenir(null),morningSeed(clock))
const roundTrip=g=>{
  const copy=readLost(JSON.stringify(g))
  assert.deepEqual(copy,g)
  return copy
}
function pair(g){
  const r=recipe(g)
  g=playLost(g,'sample',r.base)
  g=playLost(g,'sample',r.lost)
  return playLost(g,'bench')
}
function serve(g,friend=false,now=clock){
  const r=recipe(g),want=friend?r.friend:r.target
  g=pair(g)
  const parts=(want-10)/20
  for(let i=0;i<4;i++)g=playLost(g,(i<parts)===(r.casks[r.base].age===1)?'a':'b')
  return roundTrip(playLost(g,'serve',undefined,now))
}
test('All four lantern clues differ and both guests have a recipe on every row',()=>{
  for(let seed=20000;seed<20250;seed++)for(const name of labels.slice(1)){
    const g=startLost({...souvenir(null),name},seed)
    const r=recipe(g)
    assert.equal(new Set(r.casks.map(c=>c.mark+c.full)).size,4)
    assert.notEqual(r.casks[r.base].age,r.casks[r.lost].age)
    assert.ok(taste(serve(g)).remembered)
    assert.ok(taste(serve(g,true)).friend)
  }
})
test('Bottling Night can send an older bottle after a spill, never invents a golden hop',()=>{
  const b={phase:'result',label:3,choice:'give',previous:{label:4,choice:'keep'},seals:['clean','jan','reserve'],spills:1}
  assert.deepEqual(souvenir(b),{name:labels[4],choice:'give',medal:false})
  assert.equal(souvenir({...b,phase:'fill'}).choice,'keep')
  assert.ok(souvenir({...b,seals:new Array(3).fill('clean'),spills:0}).medal)
})
test('A free read or knock costs no sample, two draws maximum, a gold swap protects the known cask',()=>{
  let g=first()
  const r=recipe(g)
  for(let i=0;i<4;i++){
    g=roundTrip(playLost(playLost(g,'read',i),'knock',i))
  }
  assert.equal(g.marks,15)
  assert.equal(g.knocks,15)
  assert.equal(g.samples.length,0)
  g=playLost(g,'sample',r.alt)
  assert.equal(playLost(g,'sample',r.alt),g)
  assert.equal(playLost(g,'bench'),g)
  g=playLost(g,'sample',r.base)
  assert.equal(playLost(g,'sample',r.lost),g)
  assert.equal(playLost(g,'swap',r.lost),g)
  g=roundTrip(playLost({...g,medal:true},'swap',r.lost))
  assert.deepEqual(g.samples,[r.base,r.lost])
  assert.equal(playLost(g,'swap',r.alt),g)
})
test('Both tables can be booked, while each pour only matches one guest',()=>{
  const g=serve(first()),r=recipe(g)
  assert.equal(g.guests,1)
  assert.ok(!taste(g).friend)
  const next=roundTrip(playLost(g,'history'))
  assert.deepEqual(recipe(next),r)
  assert.equal(next.choice,'give')
  assert.equal(next.origin,'keep')
  assert.equal(next.last.remembered,true)
  assert.deepEqual(next.samples,[])
  const replay=serve(next,true)
  assert.equal(replay.guests,3)
  assert.deepEqual(replay.pin,g.pin)
  assert.deepEqual(recipe(playLost(replay,'again')),r)
})
test('A fifth measure replaces one, the table can be revisited, no premature servings',()=>{
  let g=pair(first())
  for(let i=0;i<4;i++){
    assert.equal(playLost(g,'serve'),g)
    g=playLost(g,'b')
  }
  assert.equal(playLost(g,'b'),g)
  g=roundTrip(playLost(g,'a'))
  assert.deepEqual(g.pours,[1,1,1,0])
  assert.deepEqual(playLost(playLost(g,'search'),'bench'),g)
  assert.deepEqual(playLost(g,'empty').pours,[])
})
test('Free play never consumes a dawn. At 05:00 the actual favourite finds a different partner even a week late',()=>{
  for(let k=0;k<256;k++){
    const now=at(13+k),day=morningSeed(now)
    const first=serve(startLost(souvenir(null),day),false,now)
    const tag=first.pin,held=recipe(first).casks[tag.index]
    let g=first
    for(let i=0;i<8;i++){
      g=serve(playLost(g,'vintage'),false,now)
      assert.notEqual(g.seed,day+1)
      assert.equal(g.day,day)
    }
    assert.equal(taggedNumber(g),held.number)
    assert.equal(playLost(g,'today',undefined,at(14+k,4,59)),g)
    for(const delta of [1,8]){
      const h=roundTrip(playLost(g,'today',undefined,at(13+k+delta)))
      const r=recipe(h)
      assert.equal(h.day,day+delta)
      assert.equal(h.guests,0)
      assert.equal(h.pin,null)
      assert.deepEqual(r.casks[h.index],held)
      assert.notEqual(r.lost,tag.partner)
      assert.equal(new Set(r.casks.map(c=>c.mark+c.full)).size,4)
      assert.equal(playLost(h,'today',undefined,at(14+k+delta)),h)
      const replay=serve(h,false,at(13+k+delta))
      assert.ok(taste(replay).remembered)
      assert.deepEqual(recipe(playLost(replay,'again')),r)
    }
  }
})
test('Malformed or untrusted data never becomes chalk, a label or a guest',()=>{
  const g=serve(first())
  for(const edit of [{name:'<img>'},{medal:1},{knocks:-1},{samples:[2,2]},{pours:[0,1,2,1]},
    {guests:-1},{day:null},{seed:1.5},{pin:{...g.pin,note:'<img>'}},{anchor:{...g.pin,mark:'<a>'}}]){
    assert.equal(readLost(JSON.stringify({...g,...edit})),null)
  }
  assert.equal(readLost('bad'),null)
})
