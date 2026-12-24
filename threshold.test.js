import test from 'node:test'
import assert from 'node:assert/strict'
import {Raycaster,Scene,Texture,TextureLoader,Vector3} from 'three'
import {floors,ground,links} from './layout.js'
import {bridges} from './bridges.js'
import {buildRoom} from './room.js'
import {hall} from './hall.js'
import {attic} from './attic.js'
import {taproom} from './taproom.js'

// Only skip image loading and texture painting. Raycast the same opaque
// triangles that share a depth buffer across the three separate scene draws.
function building(t){
  const noop=()=>{}
  const gradient=()=>({addColorStop:noop})
  const pixels=()=>({data:[]})
  const context=new Proxy({
    createImageData:pixels,getImageData:pixels,measureText:()=>({width:0}),
    createLinearGradient:gradient,createRadialGradient:gradient
  },{get:(target,key)=>target[key]??noop})
  t.mock.method(TextureLoader.prototype,'load',()=>new Texture())
  globalThis.window={}
  globalThis.document={createElement:()=>({getContext:()=>context})}
  t.after(()=>{
    delete globalThis.document
    delete globalThis.window
  })
  const options={invalidate:noop,software:true}
  const cellar=new Scene()
  buildRoom(cellar,noop)
  const scenes=[cellar,hall(options).scene,attic(options).scene,taproom(options).scene]
  function opaque(scene){
    const meshes=[]
    scene.updateMatrixWorld()
    scene.traverseVisible(m=>{
      if(m.isMesh&&!m.material.transparent)meshes.push(m)
    })
    return meshes
  }
  const rooms=scenes.map((scene,i)=>{
    const {x,y,z,yaw}=floors[i]
    scene.position.set(x,y,z)
    scene.rotation.y=yaw
    return opaque(scene)
  })
  return {rooms,passages:opaque(bridges(options).scene)}
}

const v=(...xyz)=>new Vector3(...xyz)
const down=v(0,-1,0)
function checkSurface(meshes,origin,direction,label){
  const ray=new Raycaster(origin,direction,.01,1.5)
  const [front,next]=ray.intersectObjects(meshes,false)
  const where=label+' at '+origin.toArray().map(n=>n.toFixed(4)).join(', ')
  assert.ok(front,'Gap in '+where)
  assert.ok(!next||next.distance-front.distance>.0001,'Overlapping surfaces on '+where)
  return front.point.y
}

test('Passage geometry meets the rooms without gaps or competing depth samples',async t=>{
  const {rooms,passages}=building(t)
  for(const {room,x,z,dx,dz,length} of links){
    await t.test('Both ends of the passage to room '+room,()=>{
      // Offset the rays from the centreline to avoid triangulation seams.
      for(const d of [.036,.147,.216,.277,length-.147,length-.061,length-.031]){
        const meshes=passages.concat(rooms[d<length/2?1:room])
        const px=x+d*dx+.033*dz, pz=z+d*dz-.033*dx
        const level=ground(1,px,pz)
        const eye=v(px,level+1.822,pz)
        checkSurface(meshes,eye,v(dz,0,-dx),'right jamb')
        checkSurface(meshes,eye,v(-dz,0,dx),'left jamb')
        checkSurface(meshes,eye,v(0,1,0),'soffit')
        for(const offset of [-.3,0,.3]){
          const y=checkSurface(meshes,v(px,level+.732,pz),v(offset,-1,0).normalize(),'floor')
          assert.ok(Math.abs(y-level)<.02,'Floor must meet the sill')
        }
      }
    })
  }
  await t.test('The metal edges sit clear of the eighteen cellar treads',()=>{
    const {x,z}=links.find(l=>l.room===0)
    for(let i=0;i<18;i++){
      const start=z+.635+i*.285, height=-(i+1)*.18
      for(const lateral of [.023,.499,.641]){
        for(const offset of [.035,.115,.22,.255,.278]){
          const eye=v(x+lateral,height+.81,start+offset)
          const y=checkSurface(passages,eye,down,'cellar step '+(i+1))
          assert.ok(Math.abs(y-height)<.01,'Tread must be level with its edge')
        }
      }
    }
  })
  await t.test('The final attic step abuts the landing',()=>{
    const height=floors[2].y
    // Probe both sides of the joint, including the former 1 cm overlap.
    for(const z of [-1.872,-1.868,-1.865,-1.862]){
      const y=checkSurface(rooms[1],v(5.226,height+.48,z),down,'attic landing')
      assert.ok(Math.abs(y-height)<.001,'Landing must be flush with the last step')
    }
  })
})
