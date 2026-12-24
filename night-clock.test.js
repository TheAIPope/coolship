import test from 'node:test'
import assert from 'node:assert/strict'
import {nightAt,nightLength,flowTime} from './night-clock.js'
import {pan,peakRate,pourForFill,shutoff} from './pan-volume.js'

const start=Date.UTC(2026,11,17,23,59)
const at=seconds=>nightAt(start,start+seconds*1000)

test('A coolship night is three real minutes even across midnight or a suspended tab',()=>{
  assert.equal(nightLength,180)
  assert.equal(at(-1).elapsed,0)
  assert.equal(at(0).clock,'3:00')
  assert.equal(at(0).filled,0)
  assert.equal(at(1).clock,'2:59')
  assert.equal(at(103.5).clock,'1:17')
  assert.equal(at(179.99).remaining,1)
  assert.equal(at(180).clock,'0:00')
  assert.deepEqual(at(60*60),at(180))
})

test('Wort arrives through the screen, then fills continuously until the last drops',()=>{
  assert.ok(at(.5).flow>0&&at(.5).retained>0)
  assert.equal(at(.5).filled,0)
  assert.ok(at(shutoff).runoff>0)
  assert.equal(at(shutoff).flow,0)
  for(let t=1;t<flowTime;t+=.25){
    const now=at(t)
    assert.ok(now.filled>=0&&now.filled<1)
    assert.ok(now.heat>=0&&now.heat<=1)
    assert.ok(now.filled<at(t+.25).filled)
  }
  assert.equal(at(flowTime).filled,1)
  assert.equal(at(flowTime+10).heat,1)
  assert.ok(at(flowTime+29).heat>.5)
  assert.ok(at(166).heat>0&&at(166).heat<.5)
  for(let t=flowTime;t<=180;t++){
    assert.equal(at(t).flow,0)
    assert.equal(at(t).runoff,0)
    assert.equal(at(t).retained,0)
    assert.equal(at(t).filled,1)
    assert.equal(at(t).level,pan.floor+pan.depth)
    assert.ok(at(t).heat>=at(t+1).heat)
  }
  assert.equal(at(180).heat,0)
})

test('Integrating the pipe discharge predicts the volume in the pan one second later',()=>{
  const area=pan.width*pan.length
  let volume=0
  // Deliberately sample at a different rate from rendering or audio.
  for(let i=0;i<=12500;i++){
    const t=i/100
    const p=at(t+1)
    const inPan=area*p.covered*p.depth
    assert.ok(Math.abs(inPan-volume)<.000001,'volume mismatch at '+t)
    assert.ok(p.level<1.028,'submerged basket at '+t)
    if(p.flow>0)assert.ok(p.level<pan.floor+pan.depth)
    if(p.depth>=.012)assert.equal(p.covered,1)
    volume+=at(t+.005).flow*peakRate/100
  }
  assert.ok(Math.abs(volume-area*pan.depth)<1e-8)
  assert.ok(at(11).reach>Math.hypot(pan.width/2+pan.x,pan.length/2+pan.z))
  assert.ok(at(5).covered<1)
  assert.ok(at(5).depth<.01)
})

test('The same steady flow gives the same rise at any depth, and film shots use that level',()=>{
  const rise=at(40).level-at(20).level
  assert.ok(Math.abs(rise-(at(110).level-at(90).level))<1e-10)
  for(const t of [2,5,12,42,110,119,121,122,175]){
    const state=at(t),shot=pourForFill(state.filled)
    assert.ok(Math.abs(state.level-shot.level)<1e-8)
    assert.ok(Math.abs(state.flow-shot.flow)<1e-6)
  }
})
