import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {sampleCock,sampleHeight,tastingSet} from './drawtap.js'

test('Tapered sample follows volume and stays below the rim at maximum swirl',()=>{
  const volume=h=>Math.PI*h*(5.53**2+5.53*.108*h+.108**2*h*h/3)
  for(let i=0;i<=100;i++)assert.ok(Math.abs(volume(sampleHeight(i/100))/volume(sampleHeight(1))-i/100)<.0001)
  assert.ok(sampleHeight(.5)>sampleHeight(1)/2)
  // The tilt term is bounded by the length of its gradient on the unit
  // circle. Even adding the tallest wave leaves headroom below the lip.
  assert.ok(1.86+sampleHeight(1)+Math.hypot(1.34,.55)+.13<21.14)
  assert.equal(sampleHeight(-.02),0)
  assert.equal(sampleHeight(1.02),sampleHeight(1))
})

test('The projected handles stay on the brass key and the glass after rotation and a reset',()=>{
  const tap=sampleCock(-1.726,.79)
  const previous=globalThis.document
  const paint={fillRect(){},fillText(){},translate(){},scale(){}}
  let scene
  try{
    globalThis.document={createElement:()=>({getContext:()=>paint})}
    scene=tastingSet(tap,null)
  }finally{
    if(previous===undefined)delete globalThis.document
    else globalThis.document=previous
  }
  const key=tap.userData.key
  const world=new T.Vector3(),dest=new T.Vector3()
  for(const [a,top,bottom] of [[390/844,.19,.74],[844/390,.23,.72],[320/655,.22,.59]]){
    scene.set({top,bottom,flow:1,level:.3},a)
    assert.ok(scene.active)
    const cam=new T.PerspectiveCamera(0,a,.06,52)
    cam.fov=scene.camera(cam.position,dest)
    cam.lookAt(dest)
    cam.updateMatrixWorld()
    cam.updateProjectionMatrix()
    cam.projectionMatrix.elements[9]=scene.shift
    const p=key.getWorldPosition(world).project(cam)
    assert.ok(Math.abs((p.x+1)/2-scene.points.tap[0])<1e-6)
    assert.ok(Math.abs((1-p.y)/2-scene.points.tap[1])<1e-6)
    for(const [x,y] of Object.values(scene.points)){
      assert.ok(Math.abs(x-.5)<.07)
      assert.ok(y>top&&y<bottom)
    }
    assert.ok(key.rotation.y>1)
    for(const mixer of [1,3]){
      scene.set({top,bottom,level:.9,mixer,mixTime:.6},a)
      assert.equal(key.rotation.y,0)
    }
    scene.set(null,a)
    assert.equal(scene.active,false)
    assert.equal(scene.points,null)
    assert.equal(key.rotation.y,0)
  }
})
