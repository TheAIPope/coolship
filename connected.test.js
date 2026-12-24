import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {links,floors} from './layout.js'
import {sightline,connection} from './connected.js'

function look(eye,target){
  const camera=new T.PerspectiveCamera(80,390/844,.06,52)
  camera.position.set(...eye)
  camera.lookAt(...target)
  camera.updateMatrixWorld()
  return camera
}

test('Only sightlines through both jambs can render a second interior',()=>{
  const rect=new T.Vector4(),pv=new T.Matrix4()
  for(const link of links){
    const {x,z,dx,dz,length,room}=link
    const bottom=t=>room===0?-3.24*t/length:floors[room].y
    const at=(t,offset=0)=>[x+t*dx+offset*dz,bottom(t)+1.33,z+t*dz-offset*dx]
    const result=(eye,target,fromHall=true)=>{
      const camera=look(eye,target)
      pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      return sightline(link,fromHall,camera.position,pv,rect)
    }
    assert.equal(result(at(-2),at(-3)),0,'Behind viewer')
    assert.equal(result(at(-2,4),at(0)),1,'Facing only one end')
    assert.equal(result(at(0),at(length)),2,'Standing in doorway')
    assert.equal(result(at(length),at(0),false),2,'Walking back')
    assert.equal(result(at(length/2),at(0),false),2,'Looking down passage')
    assert.equal(result(at(-3),at(length)),2)
    assert.ok(rect.x<0&&rect.y<0&&rect.z>0&&rect.w>0,'Central sightline is unobstructed')
    assert.ok(rect.z-rect.x<1.6&&rect.w-rect.y<1.6,'Only render visible pixels')
  }
})

test('Looking down the cellar steps includes the whole projecting metal sill',()=>{
  const link=links.find(l=>l.room===0)
  const eye=[link.x,.35,link.z+3.01]
  const camera=look(eye,[link.x,.35-Math.tan(.44),eye[2]+1])
  const pv=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  const rect=new T.Vector4()
  assert.equal(sightline(link,true,camera.position,pv,rect),2)
  const edge=new T.Vector3(link.x,floors[0].y,link.z+link.length-.205).project(camera)
  assert.ok(rect.y<edge.y)
})

test('Doorway crops preserve shared depth, fractional pixel alignment and renderer state',()=>{
  // Three's loader can serve warm textures without a browser.
  const enabled=T.Cache.enabled
  T.Cache.enabled=true
  const ids=['rough_wood','factory_brick','worn_tile_floor'].map(k=>'image:materials/'+k+'.jpg')
  for(const key of ids)T.Cache.add(key,{complete:true})
  try{
    const viewport=new T.Vector4(0,0,390,844),ratio=1.17
    const original=viewport.clone()
    const physical=()=>viewport.clone().multiplyScalar(ratio).round()
    const size=physical()
    const neighbor=new T.Scene()
    neighbor.background=new T.Color(0xccaabb)
    let reached=0,passages=0
    const renderer={
      autoClear:true,shadowMap:{needsUpdate:false},
      getPixelRatio:()=>ratio,
      getViewport:v=>v.copy(viewport),
      getCurrentViewport:v=>v.copy(physical()),
      setViewport:(x,y,w,h)=>x.isVector4?viewport.copy(x):viewport.set(x,y,w,h),
      render(scene,camera){
        assert.equal(this.autoClear,false)
        assert.equal(this.shadowMap.needsUpdate,false)
        if(scene!==neighbor){passages++;return}
        reached++
        assert.equal(scene.background,null)
        const crop=physical()
        assert.ok(crop.z<size.z&&crop.w<size.w)
        const toPixels=(p,v)=>new T.Vector3(v.x+(p.x+1)*v.z/2,v.y+(p.y+1)*v.w/2,p.z)
        // One world point in taproom local space and in the hall.
        const local=toPixels(new T.Vector3(.25,1,3).project(camera),crop)
        const world=toPixels(new T.Vector3(-10.2,1,4.4).project(hall),size)
        assert.ok(local.distanceTo(world)<1e-6)
      }
    }
    const draw=connection(renderer,{},n=>{
      assert.equal(n,3)
      return {scene:neighbor}
    })
    const hall=look([-2,1.85,4.65],[-8,1.35,4.65])
    draw(look([0,1.85,6],[0,1.85,0]),0,0)
    assert.equal(passages,0)
    draw(hall,1,0)
    assert.equal(passages,1)
    assert.equal(reached,1)
    assert.equal(renderer.autoClear,true)
    assert.deepEqual(viewport,original)
    assert.equal(neighbor.background.getHex(),0xccaabb)
  }finally{
    ids.forEach(k=>T.Cache.remove(k))
    T.Cache.enabled=enabled
  }
})
