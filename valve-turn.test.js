import test from 'node:test'
import assert from 'node:assert/strict'
import {valveAngle} from './wort-feed.js'
import {pourAt} from './pan-volume.js'

test('Manual crank hands off without jumping or overshooting the tap-only stop',()=>{
  const start=valveAngle(0)
  assert.equal(valveAngle(0,1)-start,Math.PI/2)
  let previous=valveAngle(0,1)
  for(let i=0;i<=180;i++){
    const {flow}=pourAt(i/60)
    const angle=valveAngle(flow,1)
    assert.ok(angle>=previous&&angle-previous<.06)
    assert.ok(angle>=valveAngle(flow))
    previous=angle
  }
  assert.equal(previous,valveAngle(1))
  assert.equal(valveAngle(pourAt(122).flow),start)
})
