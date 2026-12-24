import test from 'node:test'
import assert from 'node:assert/strict'
import {lastBottle,tasteCask,resolve} from './promise.js'
import {drawTaste,mixTaste,plainTaste,rememberTaste,trialGlass} from './second-glass.js'

function atTap(hero){
  const r=lastBottle(82,hero)
  r.step='search'
  tasteCask(r,4)
  return r
}

test('Trial glasses are free, including after a reload and a return to 04 alone',()=>{
  const r=atTap(0)
  const stock=structuredClone(r.s)
  assert.equal(mixTaste(r,1),false)
  assert.ok(drawTaste(r))
  assert.equal(drawTaste(r),false)
  assert.match(trialGlass(r).notes,/sharp/)
  assert.equal(rememberTaste(r),false)
  for(const id of [2,4,5,6,'1',null])assert.equal(mixTaste(r,id),false)
  assert.ok(mixTaste(r,1))
  assert.match(trialGlass(r).notes,/pear/)
  const back=JSON.parse(JSON.stringify(r))
  assert.equal(mixTaste(back,1),false)
  assert.ok(plainTaste(back))
  assert.ok(mixTaste(back,3))
  assert.match(trialGlass(back).notes,/wild hay/)
  assert.ok(mixTaste(back,1))
  assert.deepEqual(back.trial,{pours:3,tasted:[1,3],partner:1})
  assert.deepEqual(back.s,stock)
})

test('The chosen family member remembers one glass whether the cask is sold or kept',()=>{
  for(const hero of [0,1,2])for(const keep of [false,true])for(const partner of [1,3]){
    const r=atTap(hero)
    const cash=r.s.cash
    drawTaste(r)
    mixTaste(r,partner)
    const notes=trialGlass(r).notes
    assert.ok(rememberTaste(r))
    assert.equal(plainTaste(r),false)
    assert.equal(mixTaste(r,4-partner),false)
    assert.equal(r.s.firstGlass,undefined)
    const back=JSON.parse(JSON.stringify(r))
    resolve(back,keep)
    resolve(back,!keep)
    assert.deepEqual(back.s.firstGlass,{hero,keep,partner,notes})
    assert.equal(back.s.cash,cash+(keep?0:300))
    assert.equal(back.s.barrels[3].liters,keep?240:0)
    for(const [i,p] of back.s.house.people.entries())
      assert.equal(p.journal.filter(n=>n.includes(notes)).length,Number(i===hero))
    assert.equal(back.s.barrels[3].history.filter(n=>n.includes(notes)).length,1)
  }
})

test('Coming from older chapters never invents a favourite',()=>{
  const r=atTap()
  resolve(r,true)
  assert.equal(drawTaste(r),false)
  assert.equal(r.s.firstGlass,undefined)
})
