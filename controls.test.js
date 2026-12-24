import test from 'node:test'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {cellarPlan,walker} from './walk.js'

// Use the same stick geometry as the routing tests, and count synchronous
// layout reads and pointer captures as a user moves two fingers.
function controls(t){
  function surface(){
    return Object.assign(new EventTarget(),{
      firstElementChild:{style:{}},captures:0,reads:0,
      setPointerCapture(){this.captures++},
      getBoundingClientRect(){this.reads++;return {x:0,y:0,width:100,height:100}}
    })
  }
  const move=surface(),look=surface(),scene=surface()
  const targets={'#joystick':move,'#look-stick':look,'#scene':scene}
  const body={classList:{toggle(){},contains(){return false}},matches(){return false}}
  const document={body,querySelector:key=>targets[key]}
  const window=new EventTarget()
  for(const [name,value] of Object.entries({document,window,innerWidth:390,innerHeight:844})){
    const previous=Object.getOwnPropertyDescriptor(globalThis,name)
    globalThis[name]=value
    t.after(()=>{if(previous)Object.defineProperty(globalThis,name,previous);else delete globalThis[name]})
  }
  const walk=walker(()=>{},()=>{},()=>cellarPlan)
  walk.mode(true)
  const pos=new Vector3(),target=new Vector3()
  return {move,look,scene,walk,window,frame:dt=>walk.view(pos,target,dt)}
}

test('Two sticks preserve travel and turn rates without repeated geometry reads',t=>{
  const {move,look,window,walk,frame}=controls(t)
  const forward={pointerId:1,clientX:50,clientY:16}
  const right={pointerId:2,clientX:84,clientY:50}
  assert.ok(!walk.driving)
  move.onpointerdown(forward)
  look.onpointerdown(right)
  assert.ok(walk.driving)
  const [x,z,angle]=walk.pose
  for(let i=0;i<120;i++){
    move.onpointermove(forward)
    look.onpointermove(right)
  }
  frame(.05)
  const moved=walk.pose
  const [xx,zz,turn]=moved
  assert.ok(Math.abs(Math.hypot(xx-x,zz-z)-3.1*.05)<1e-7)
  assert.ok(Math.abs(turn-angle+2.06*.05)<1e-7)
  assert.deepEqual([move.reads,look.reads],[1,1])
  window.dispatchEvent(new Event('resize'))
  move.onpointermove(forward)
  look.onpointermove(right)
  assert.deepEqual([move.reads,look.reads],[2,2])
  move.onpointercancel(forward)
  assert.ok(walk.driving)
  assert.equal(move.firstElementChild.style.transform,'')
  look.onlostpointercapture(right)
  assert.ok(!walk.driving)
  frame(.05)
  assert.deepEqual(walk.pose,moved)
})

test('A tap is stationary and a drag captures once until release',t=>{
  const {scene,walk}=controls(t)
  const send=(type,x)=>scene.dispatchEvent(Object.assign(new Event(type),{
    pointerId:3,clientX:x,clientY:45
  }))
  send('pointerdown',50)
  send('pointermove',52)
  assert.ok(!walk.driving)
  assert.equal(scene.captures,0)
  send('pointermove',65)
  const transfer=new Event('lostpointercapture',{bubbles:true})
  Object.defineProperties(transfer,{target:{value:{id:'world'}},pointerId:{value:3}})
  scene.dispatchEvent(transfer)
  send('pointermove',92)
  assert.ok(walk.driving)
  assert.equal(scene.captures,1)
  assert.equal(walk.pose[2],42*4.45/390)
  send('pointerup',92)
  assert.ok(!walk.driving)
})

test('Keyboard, assisted travel and camera aim each report motion until stopped',t=>{
  const {window,walk,frame}=controls(t)
  window.dispatchEvent(Object.assign(new Event('keydown'),{code:'KeyW'}))
  assert.ok(walk.driving)
  window.dispatchEvent(Object.assign(new Event('keyup'),{code:'KeyW'}))
  assert.ok(!walk.driving)
  assert.ok(walk.follow(0,[0,4]))
  assert.ok(walk.driving)
  window.dispatchEvent(new Event('blur'))
  assert.ok(!walk.driving)
  walk.face([3,1,0],true)
  assert.ok(walk.driving)
  for(let i=0;i<40;i++)frame(.05)
  assert.ok(!walk.driving)
})
