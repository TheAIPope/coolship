import test from 'node:test'
import assert from 'node:assert/strict'
import {brew,advance,sellForVinegar} from './sim.js'
import {lastBottle} from './promise.js'
import {recipes} from './winters.js'
import {bench} from './tribute-rules.js'
import {firstPours,markerPosition} from './first-pours.js'

function winter(seed,hero,keep=true,twins=false){
  const {s}=lastBottle(seed,hero)
  if(!keep)sellForVinegar(s,4,300)
  brew(s,twins?[5,6]:[5],seed%3)
  for(let i=0;i<4;i++)advance(s)
  if(!twins)brew(s,[6],(seed+1)%3)
  for(let i=0;i<4;i++)advance(s)
  return s
}

test('Only a new hero or a lesson in progress sees the two guided pours',()=>{
  const old=winter(42)
  assert.equal(firstPours(old,{},bench(old)),null)
  for(const hero of [0,1,2]){
    const s=winter(42,hero)
    const b=bench(s)
    const fresh=firstPours(s,{},b)
    assert.ok(fresh)
    assert.deepEqual(firstPours(s,{guided:true,taps:[5]},b),fresh)
    assert.deepEqual(firstPours(s,{guided:true,taps:[]},b),fresh)
    for(const draft of [
      {taps:[]},{taps:[5]},{guided:false},{guided:false,taps:[5]},
      {guided:true,taps:[1]},{guided:true,taps:[5,fresh.id]},{review:true}
    ])assert.equal(firstPours(s,draft,b),null)
  }
})

test('The second pour visibly changes the chosen flavour toward Lucie’s taste and preserves winning paths',()=>{
  for(const seed of [0,1,2,37,43,70,110])for(const keep of [false,true])for(const twins of [false,true]){
    const s=winter(seed,seed%3,keep,twins)
    const saved=structuredClone(s)
    const b=bench(s)
    const {id,axis}=firstPours(s,{},b)
    assert.notEqual(id,5)
    assert.ok(b.ids.includes(id))
    const gap=taps=>Math.abs(markerPosition(b.trial(taps).offset[axis])-50)
    assert.ok(gap([5,id])<gap([5]))
    const matches=recipes(b.ids,4).filter(pours=>b.trial([5,...pours]).restored)
    if(matches.length)assert.ok(matches.some(pours=>pours.includes(id)))
    assert.deepEqual(s,saved)
  }
})

test('A first-glass memory introduces one taste per pour and leaves a fair choice for both family decisions',()=>{
  for(const seed of [1,2,7,43,53])for(const keep of [true,false])for(const partner of [1,3]){
    const s=winter(seed,seed%3,keep,seed%2===1)
    s.firstGlass={partner,keep}
    const before=structuredClone(s)
    const b=bench(s)
    const opening=firstPours(s,{},b)
    assert.match(opening.memory,new RegExp((partner===1?'pear':'wild hay')+' (?:you found )?with 0'+partner))
    assert.match(opening.memory,keep?/all on its own/:/sold/)
    const start=[opening.start,opening.id]
    let total=0,wins=0
    function visit(taps){
      const draft={guided:true,taps}
      const lesson=firstPours(s,draft,b)
      if(taps.length===5){
        assert.equal(lesson,null)
        const result=b.trial(taps)
        assert.ok(result.ready)
        if(result.restored)wins++
        total++
        return
      }
      const {axis,visible,options}=lesson.choice
      assert.equal(visible.length,taps.length)
      assert.ok(visible.includes(axis)&&visible.includes(opening.axis))
      assert.ok(visible.includes(partner===1?0:1))
      assert.equal(options.length,2)
      assert.notEqual(options[0].id,options[1].id)
      assert.deepEqual(lesson,firstPours(s,JSON.parse(JSON.stringify(draft)),b))
      assert.equal(firstPours(s,{guided:false,taps},b),null)
      for(const {id,label} of options){
        assert.ok(b.ids.includes(id))
        const trial=[...taps,id]
        const delta=b.trial(trial).offset[axis]-b.trial(taps).offset[axis]
        assert.match(label,delta>0?/more|sharper/i:delta<0?/less|softer/i:/same/i)
        visit(trial)
      }
    }
    visit(start)
    assert.equal(total,8)
    assert.ok(wins>0,'Every starting pair has a route to Lucie’s taste')
    assert.deepEqual(s,before,'Guided trials must not change the brewery')
  }
})

test('An unhelpful Wild Moon in 05 never traps a new player at the fair',()=>{
  for(const seed of [25,52]){
    const {s}=lastBottle(seed,0)
    s.firstGlass={partner:1,keep:true}
    s.cash+=120
    brew(s,[5,6],2)
    for(let i=0;i<8;i++)advance(s)
    const b=bench(s)
    const winning=recipes(b.ids,5).filter(ids=>b.trial(ids).restored)
    assert.ok(winning.every(ids=>!ids.includes(5)))
    const lesson=firstPours(s,{},b)
    assert.notEqual(lesson.start,5)
    assert.ok(winning.some(ids=>ids.includes(lesson.start)&&ids.includes(lesson.id)))
    assert.deepEqual(firstPours(s,{guided:true,taps:[lesson.start]},b),lesson)
  }
})
