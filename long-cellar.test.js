import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera} from 'three'
import {free,cellarPlan,bottleEntrance} from './walk.js'
import {foudres,facingFoeder} from './foeders.js'

test('The oak rack, foeder aisle and bottle room arch share a continuous walkway',()=>{
  for(let z=7.1;z<36.76;z+=.05){
    for(const x of [-1.12,0,1.12])assert.ok(free(cellarPlan,x,z))
  }
  for(const side of [-1,1]){
    assert.ok(!free(cellarPlan,1.55*side,10.98))
    for(const f of foudres)assert.ok(!free(cellarPlan,side*f.reach,f.z))
    assert.ok(!free(cellarPlan,side*1.12,bottleEntrance-.4),'Cases flank the threshold')
  }
  for(let z=36.7;z<bottleEntrance+1;z+=.05){
    for(const x of [-.5,0,.5])assert.ok(free(cellarPlan,x,z),'Clear aisle through the arch')
  }
})
test('All sixteen foeders have independent legible entries, invisible while looking up the aisle',()=>{
  assert.equal(foudres.length,16)
  assert.equal(new Set(foudres.map(f=>f.entry)).size,16)
  assert.equal(new Set(foudres.map(f=>f.number)).size,16)
  for(const aspect of [390/844,1366/768]){
    const camera=new PerspectiveCamera(78,aspect,.06,52)
    for(const f of foudres){
      camera.position.set(0,1.5,f.z)
      camera.lookAt(f.reach*f.side,f.height,f.z)
      camera.updateMatrixWorld()
      assert.equal(facingFoeder(camera),f)
      camera.lookAt(0,1.5,38)
      camera.updateMatrixWorld()
      assert.equal(facingFoeder(camera),undefined)
    }
  }
})
