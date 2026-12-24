import test from 'node:test'
import assert from 'node:assert/strict'
import {Raycaster, Texture, TextureLoader, Vector3} from 'three'
import {canStand, local, world} from './layout.js'
import {routeTo} from './navigator.js'
import {walker, cellarPlan, bottlePose} from './walk.js'
import {hall} from './hall.js'
import {taproom, taproomPlan} from './taproom.js'
import {streetPose, visitorPose, streetPoints} from './street.js'

const room = 3 // The bar and the market share one scene and floor.
const clear = (x,z) => canStand(taproomPlan,room,x,z)
const gate = [2.45,-1.02,-Math.PI/2,0]

// The input handlers, navigation grid and all three collision plans are real.
// Stub only browser events, the two sticks and the hall's texture painter.
function surfaces(t) {
  const stick=()=>({
    firstElementChild:{style:{}}, setPointerCapture(){},
    getBoundingClientRect:()=>({x:0,y:0,width:100,height:100})
  })
  const pad=stick(), surfaces={'#joystick':pad,'#look-stick':stick(),'#scene':new EventTarget()}
  const noop=()=>{},gradient=()=>({addColorStop:noop})
  const pixels=()=>({data:[]})
  const ctx=new Proxy({createImageData:pixels,getImageData:pixels,
    createLinearGradient:gradient,createRadialGradient:gradient,measureText:()=>({width:0})},
    {get:(target,key)=>target[key]??noop})
  const doc={body:{classList:{toggle:noop}},querySelector:key=>surfaces[key],createElement:()=>({getContext:()=>ctx})}
  const cleanup=[]
  for(const [name,value] of Object.entries({document:doc,window:new EventTarget()})) {
    const old=Object.getOwnPropertyDescriptor(globalThis,name)
    globalThis[name]=value
    cleanup.push(()=>{if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name]})
  }
  t.mock.method(TextureLoader.prototype,'load',()=>new Texture())
  t.after(()=>{for(const restore of cleanup)restore()})
  return pad
}
function walking(t){
  const pad=surfaces(t)
  const noop=()=>{}
  const plans=[cellarPlan,null,null,taproomPlan]
  const area=i=>plans[i]??=hall({software:true,invalidate:noop})
  const rooms=[]
  const walk=walker(noop,(active,i)=>{if(active)rooms.push(i)},area)
  const eye=new Vector3(), target=new Vector3()
  function start(i,pose){
    walk.mode(true,i,area(i),pose)
    assert.deepEqual(walk.pose,pose,'A blocked pose would silently fall back to the spawn')
  }
  function frame(dt){
    const r=walk.index
    const [x,z]=world(r,...walk.pose)
    walk.view(eye,target,dt)
    const [a,b]=world(walk.index,eye.x,eye.z)
    assert.ok(Math.hypot(a-x,b-z)<=dt*3.2+1e-7,'No jump across the threshold')
    // Include the segment between sampled frames, especially the two jambs.
    for(let n=1;n<=24;n++){
      const [u,v]=local(r,x+(a-x)*n/24,z+(b-z)*n/24)
      assert.ok(canStand(area(r),r,u,v),'Blocked at '+[r,u,v])
    }
  }
  function hold(frames,backward=false){
    pad.onpointerdown({pointerId:1,clientX:50,clientY:backward?84:16})
    for(let i=0;i<frames;i++)frame(.1)
    pad.onlostpointercapture()
    return walk.pose
  }
  function route(i,[x,z]){
    assert.ok(walk.follow(i,[x,z]),'No assisted route to '+[i,x,z])
    for(let k=0;k<900&&walk.following;k++)frame(k%2?.16:.033)
    assert.ok(!walk.following)
    assert.equal(walk.index,i)
    const [a,b]=walk.pose
    assert.ok(Math.hypot(x-a,z-b)<1e-6,'Wrong destination')
  }
  return {start,hold,route,rooms}
}

test('A held stick walks out of the estaminet and back through the same door',t=>{
  const {start,hold,rooms}=walking(t)
  for(const z of [-1.25,gate[1],-.75]){
    start(room,[gate[0],z,gate[2],0])
    const [x,z1]=hold(19)
    assert.ok(x>8&&Math.abs(z1-z)<1e-6)
    assert.ok(Math.abs(hold(19,true)[0]-gate[0])<1e-6)
  }
  assert.deepEqual(rooms,[room,room,room],'No scene reload on the street')
  for(const z of [-2,-.54]){
    start(room,[gate[0],z,gate[2],0])
    const [x]=hold(19)
    assert.ok(x>4.4&&x<4.54,'The jamb stops the walker')
  }
})

test('Market, board, lamppost and dairy are solid. Their approaches are open',()=>{
  for(const [x,z] of [[8.33,2.67],[6.01,.35],[9.26,-1.68],[11.3,1.1],[5.9,-1.7],[5,-.4]]){
    assert.ok(!clear(x,z))
    assert.deepEqual(routeTo(()=>taproomPlan,room,...gate.slice(0,2),room,x,z),[])
  }
  for(const [key,pose] of [['visitor',visitorPose],['orchard',streetPose]]){
    const [x,z,angle]=pose
    const [u,,v]=streetPoints.find(p=>p.key===key).at
    assert.ok(clear(x,z))
    const dot=(-(u-x)*Math.sin(angle)-(v-z)*Math.cos(angle))/Math.hypot(u-x,v-z)
    assert.ok(dot>.98,key+' in front of the visitor')
  }
})

test('Assisted walk from the bottle room reaches both street stations and returns to the cellar',t=>{
  const {start,route,rooms}=walking(t)
  start(0,bottlePose)
  route(room,streetPose)
  route(room,[8.25,.08])
  route(room,visitorPose)
  route(room,[10.1,-2.68]) // around the far side of the lamp
  route(room,taproomPlan.spawn)
  route(0,cellarPlan.spawn)
  assert.deepEqual(rooms,[0,1,3,1,0])
})


test('The actual timber and fittings clear the route through the open front door',t=>{
  surfaces(t)
  const inn=taproom({software:true,invalidate(){}})
  const beam=new Raycaster(), meshes=[]
  inn.scene.traverseVisible(m=>{if(m.isMesh&&!m.material.transparent)meshes.push(m)})
  function hits(y,z){
    beam.set(new Vector3(gate[0],y,z),new Vector3(1,0,0))
    beam.far=8-gate[0]
    return beam.intersectObjects(meshes,false)
  }
  inn.scene.updateMatrixWorld()
  assert.ok(hits(1.85,gate[1]).length,'Closed door blocks the middle of the entrance')
  inn.setDoor(true,false)
  inn.scene.updateMatrixWorld()
  for(const z of [-1.32,gate[1],-.68]){
    for(const y of [.14,1.25,1.85]){
      assert.equal(hits(y,z).length,0,'Door blocks the route at height '+y+', z '+z)
    }
  }
})
