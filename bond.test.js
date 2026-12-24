import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {bottleEntrance,bottlePose,cellarPlan,walker} from './walk.js'
import {canStand} from './layout.js'

// Supply only the stick surfaces and event targets. Exercise the live walk
// controller, including input capture, sliding collisions and assisted turns.
function setup(t){
  const stick=()=>({
    firstElementChild:{style:{}},setPointerCapture(){},
    getBoundingClientRect:()=>({x:0,y:0,width:100,height:100})
  })
  const pad=stick()
  const surfaces={'#joystick':pad,'#look-stick':stick(),'#scene':new EventTarget()}
  const doc={body:{classList:{toggle(){}}},querySelector:key=>surfaces[key]}
  const cleanup=[]
  for(const [name,value] of Object.entries({document:doc,window:new EventTarget()})){
    const old=Object.getOwnPropertyDescriptor(globalThis,name)
    globalThis[name]=value
    cleanup.push(()=>{if(old)Object.defineProperty(globalThis,name,old);else delete globalThis[name]})
  }
  function plan(room){
    assert.equal(room,0,'The bottle hall is a physical extension of the cellar')
    return cellarPlan
  }
  const walk=walker(()=>{},()=>{},plan)
  t.after(()=>{
    walk.mode(false)
    for(const restore of cleanup)restore()
  })
  const eye=new Vector3(),target=new Vector3()
  function frame(dt){
    const [x,z]=walk.pose
    walk.view(eye,target,dt)
    assert.equal(walk.index,0)
    const dx=eye.x-x,dz=eye.z-z
    assert.ok(Math.hypot(dx,dz)<=dt*3.2+1e-7,'No jump across the doorway')
    // A frame at low fps may cover half a metre. Check the path between
    // frames too, so no ray can cut through a table or brick corner.
    for(let i=1;i<=24;i++){
      const a=x+dx*i/24,b=z+dz*i/24
      assert.ok(canStand(cellarPlan,0,a,b),'Collision at '+a+', '+b)
    }
  }
  return {
    start:(x,z,angle=Math.PI)=>walk.mode(true,0,cellarPlan,[x,z,angle,0]),
    hold(frames,backward=false){
      pad.onpointerdown({pointerId:1,clientX:50,clientY:backward?84:16})
      for(let i=0;i<frames;i++)frame(.1)
      pad.onlostpointercapture()
      return walk.pose
    },
    route(to){
      assert.ok(walk.follow(0,to),'No route to '+to)
      for(let i=0;i<600&&walk.following;i++)frame(i%2?.16:.042)
      assert.ok(!walk.following,'Never reached '+to)
      const [a,b]=walk.pose
      assert.ok(Math.hypot(a-to[0],b-to[1])<1e-6,'Wrong destination')
    }
  }
}

test('Held stick crosses the arch in both directions and stops against the jambs',t=>{
  const {start,hold}=setup(t)
  for(const x of [-.5,0,.5]){
    start(x,bottleEntrance-2.5)
    const [a,b]=hold(15)
    assert.ok(Math.abs(a-x)<1e-6&&b>bottleEntrance+2)
    assert.ok(Math.abs(hold(15,true)[1]-(bottleEntrance-2.5))<1e-6)
  }
  for(const x of [-1,1]){
    start(x,36)
    const z=hold(16)[1]
    assert.ok(z>36.6&&z<36.8)
  }
})

test('Work table, return cases and bottle banks block the stick',t=>{
  const {start,hold}=setup(t)
  start(2,40.5)
  assert.ok(hold(15)[1]<41.51)
  start(-2.8,41)
  assert.ok(hold(15,true)[1]>40.11)
  start(0,45)
  assert.ok(hold(15)[1]<=46.65)
  for(const sign of [-1,1]){
    start(0,44,-sign*Math.PI/2)
    const x=sign*hold(20)[0]
    assert.ok(x>3.55&&x<3.68)
  }
})

test('Assisted walks from both cellar ends reach each bottle station and return safely',t=>{
  const {start,route}=setup(t)
  for(const origin of [[0,7.1],[1.09,11.26],[-1.18,35.5]]){
    start(...origin)
    route(bottlePose.slice(0,2))
    route([1.94,40.51])  // corker
    route([0,45.45])     // house racks, beyond the work table
    route([-2.4,43.5])   // release archive
    route(origin)
  }
})
