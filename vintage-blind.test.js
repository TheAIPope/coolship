import test from 'node:test'
import assert from 'node:assert/strict'
import {lastBottle, tasteCask, resolve, choose, fill} from './promise.js'
import {firstNote, twinResult, winterGuess, visit} from './vintage.js'
import {tasting} from './sim.js'

const saved=r=>JSON.parse(JSON.stringify(r))
function start(seed,both,recipe=0,hero=0){
  const r=lastBottle(seed,hero)
  r.step='search'
  tasteCask(r,4)
  resolve(r,true)
  r.step='recipe'
  choose(r,recipe)
  r.step='wind'
  r.caught=true
  r.s.cash+=120
  fill(r,both)
  assert.equal(r.step,'wait')
  return saved(r)
}
function play(r,...actions){
  for(const action of actions)assert.ok(visit(r,action),r.step+' should accept '+action)
}
function inert(r,...actions){
  const original=saved(r)
  for(const action of actions)assert.equal(visit(r,action),undefined)
  assert.deepEqual(saved(r),original)
}

test('Solo prediction can change at summer. No extra taste, reroll or cost at the reveal',()=>{
  const r=start(1,false)
  const control=saved(r)
  inert(r,'guess6','guessClose','glassClose','blind')
  play(r,'guessFruit','guessFruit')
  assert.equal(r.winterGuess,undefined)
  play(r,'guessFruit','year','sip')
  assert.equal(r.firstGuess,'fruit')
  play(r,'guessHoney','winter')
  const resumed=saved(r)
  inert(resumed,'guessFruit','blind','glassA','glassB')
  play(resumed,'sip')
  play(control,'year','sip','winter','sip')
  assert.equal(resumed.winterGuess,'honey')
  assert.match(winterGuess(resumed),/changed your mind.*honey/)
  const history=resumed.s.barrels[4].history
  assert.ok(history[0].includes(winterGuess(resumed)))
  inert(resumed,'sip','blind','compare','glassA','guessFruit')
  history.shift()
  assert.deepEqual(saved(resumed.s),saved(control.s))
})

test('A different nose can still surprise the family with no false honey or fruit claim',()=>{
  let fruit=0,honey=0,other=0
  for(let seed=1;seed<=100;seed++){
    const r=start(seed,false,2)
    play(r,'year','sip','guessHoney','winter','sip')
    const actual=firstNote(r.s.barrels[4].profile)
    const result=winterGuess(r)
    if(actual.includes('honey')){
      assert.match(result,/called it.*honey/)
      honey++
    }else if(/pear|apricot|fruit|lemon/i.test(actual)){
      assert.match(result,/expected honey.*fruit/)
      fruit++
    }else{
      assert.match(result,/Something else/)
      other++
    }
  }
  assert.ok(honey&&fruit&&other)
})

test('The blind pair uses this winter’s real beer, a stable shuffle and the same release path as tasting by number',()=>{
  const outcomes=new Set()
  for(let seed=1;seed<=60;seed++){
    const r=start(seed,true,seed%3,Math.floor(seed/3)%3)
    const control=saved(r)
    inert(r,'guessFruit','guessHoney','blind','glassB')
    play(r,'guess5','guess6','year','sip')
    inert(r,'guessClose','glassClose','blind')
    play(r,'winter','blind')
    play(control,'year','sip','winter','sip','compare')
    const resumed=saved(r)
    const answer=twinResult(resumed)
    assert.deepEqual(answer,twinResult(r))
    assert.equal(answer.cider,answer.first===6?'A':'B')
    assert.deepEqual(resumed.s,saved(control.s))
    const [a,b]=resumed.s.barrels.slice(4)
    const difference=a.profile[2]-b.profile[2]
    assert.equal(answer.fruit,Math.abs(difference)<5?'close':difference>0?'05':'06')
    outcomes.add(answer.cider+'-'+answer.fruit)
    for(const barrel of [a,b]){
      const sample=barrel.tastings.at(-1)
      assert.equal(sample.turn,4)
      assert.equal(sample.notes,tasting(barrel))
      assert.deepEqual(sample.profile,barrel.profile)
    }
    inert(resumed,'sip','blind','another')
    const pick=['glassA','glassB','glassClose'][seed%3]
    play(resumed,pick)
    assert.equal(resumed.step,'twinNote')
    assert.equal(resumed.twinGlass,['A','B','close'][seed%3])
    inert(resumed,'glassClose','glassA','glassB','compare')
    for(const barrel of [a,b]){
      const note=barrel.history.shift()
      assert.ok(note.includes('Glass '+answer.cider+' came from 06.'))
      assert.ok(note.includes(winterGuess(resumed)))
    }
    for(const path of [control,resumed])play(path,'another','year','mix','fair')
    assert.equal(resumed.step,'ready')
    assert.deepEqual(saved(resumed.s),saved(control.s))
  }
  assert.equal(outcomes.size,6)
})

test('A hidden guess never blocks the labelled route, even when the fruit is nearly equal',()=>{
  const r=start(3,true)
  play(r,'guessClose','year','sip','winter','sip')
  inert(r,'glassA','glassClose','blind')
  play(r,'compare')
  assert.match(winterGuess(r),/hunch held.*too close/)
  play(r,'another')
  assert.equal(r.step,'waitAgain')
})
