import test from 'node:test'
import assert from 'node:assert/strict'
// Headless fixtures for the room builders, which otherwise require WebGL.
import {routeTo} from './navigator.js'
import {cellarPlan} from './walk.js'
import {canStand,world,local,cross,ground,links} from './layout.js'

const plans=[cellarPlan,{
  bounds:[-5.15,5.16,-5.211,7.025],
  solids:[
    [-2.77,1.288,-2.619,1.423],[1.121,4.37,-5.35,-1.911],
    [3.94,6,-4.07,2.226],[3.731,6,2.633,6.409],
    [-5.4,-2.2,-5.8,-4.166],[-6,-4.29,-3.594,-.741],
    [-6,-2.061,6.092,7.7],[1.911,5.5,6.094,7.7],
    [-3.342,-2.675,-1.164,-.426]
  ]
},{
  bounds:[-4.41,4.36,-7.19,7.04],
  solids:[[-2.62,2.62,-3.67,3.67],[2.99,4.7,4.86,7.45],[-4.7,-2.96,-7.5,-6.15],[4.11,4.6,-.3,.3]]
},{
  bounds:[-4.54,4.54,-4.24,4.23],
  solids:[
    [-4.6,2.1,-4.8,-.90],[2.06,4.6,-4.8,-3.16],
    [-4.6,-1.95,-.12,2.67],[1.08,3.68,-.04,2.85],
    [-4.6,-1.88,3.71,4.9],[2.05,4.7,3.83,4.9]
  ]
}]
const areaFor=i=>plans[i]

// Verify every segment in both coordinate frames at close intervals.
// In particular, a clear destination never excuses cutting across a rail.
function follow(start,goal){
  const calls=[]
  const path=routeTo(i=>{calls.push(i);return areaFor(i)},...start,...goal)
  assert.ok(path.length,JSON.stringify([start,goal]))
  assert.deepEqual(path.at(-1),world(...goal))
  let room=start[0],pos=world(...start),y=ground(...start)
  const rooms=[room]
  for(const [x,z] of path){
    const dx=x-pos[0],dz=z-pos[1]
    const steps=Math.ceil(Math.hypot(dx,dz)/.013)
    assert.ok(steps>0,'No redundant turn in place')
    for(let i=1;i<=steps;i++){
      const a=pos[0]+dx*i/steps,b=pos[1]+dz*i/steps
      const here=local(room,a,b)
      assert.ok(canStand(areaFor(room),room,...here),[room,...here].join(', '))
      const current=cross(room,...here)
      if(current!==room)rooms.push(current)
      room=current
      const at=local(room,a,b),height=ground(room,...at)
      assert.ok(canStand(areaFor(room),room,...at))
      assert.ok(Math.abs(height-y)<.014,'Continuous stair or floor')
      y=height
    }
    pos=[x,z]
  }
  assert.equal(room,goal[0])
  assert.deepEqual(calls.toSorted(),rooms.toSorted(),'Only create rooms on the path')
  return {rooms,path}
}
test('Find both real stairways and the taproom without walking through the rails',()=>{
  const barrels=[0,0,3.75],coolship=[2,-1.1,4.38],bar=[3,-.5,1]
  const way=follow(barrels,coolship)
  assert.deepEqual(way.rooms,[0,1,2])
  assert.ok(way.path.length<=9)
  assert.deepEqual(follow(coolship,bar).rooms,[2,1,3])
  assert.deepEqual(follow(bar,barrels).rooms,[3,1,0])
  for(const [a,b] of [[coolship,barrels],[bar,coolship],[barrels,bar]])follow(a,b)
})
test('Lucie’s mark, the kettle, shutters and Marie’s table stay connected',()=>{
  const trail=[[0,-1.65,3.02],[1,-.3,3.27],[2,-1.11,4.36],[3,-.14,.47]]
  for(let i=1;i<trail.length;i++){
    const {path}=follow(trail[i-1],trail[i])
    assert.ok(path.length<=6,'The guided walk should not zigzag')
  }
})
test('Long cellar, far shutter, hall kettle and taproom card table stay walkable',()=>{
  const locations=[[0,1.08,35],[0,0,3.75],[1,.5,3.6],[1,4.99,1.64],
    [1,-3.66,-3.78],[2,0,-6],[2,-1.1,4.38],[3,-3.24,3.21],[3,-.95,.55]]
  for(const a of locations)for(const b of locations)if(a!==b)follow(a,b)
})
test('Near a doorway, return to either side without walking back to a spawn position',()=>{
  const stations=[[0,0,3.75],[1,.5,3.6],[2,-1.1,4.38],[3,-.5,1]]
  for(const link of links){
    const {x,z,dx,dz,length}=link
    const side=(room,t,width=.3)=>[room,...local(room,x+dx*t+dz*width,z+dz*t-dx*width)]
    for(const room of [1,link.room]){
      const opposite=room===1?link.room:1
      const seam=side(room,length/2)
      follow(seam,stations[room])
      follow(seam,stations[opposite])
      follow(stations[opposite],seam)
      follow(side(room,room===1?-.2:length+.2),side(opposite,opposite===1?-.2:length+.2))
    }
  }
})
test('Reject blocked or disjoint endpoints, and skip waypoints in a clear aisle',()=>{
  assert.deepEqual(routeTo(areaFor,0,0,2.4,0,0,0),[])
  assert.deepEqual(routeTo(areaFor,0,0,0,1,0,3),[])
  assert.deepEqual(routeTo(areaFor,0,0,3,1,4.14,1),[])
  const split={bounds:[-4,4,-3,3],solids:[[-.2,.2,-3,3]]}
  assert.deepEqual(routeTo(()=>split,3,-2,1,3,2,1),[])
  assert.deepEqual(routeTo(areaFor,0,0,12,0,0,34),[world(0,0,34)])
})

test('All four keepsake directions work on foot, regardless of the room you start in',()=>{
  const stops=[[0,-1.51,9.17],[1,-3.28,-3.48],[2,3.32,.03],[3,-3.24,3.21]]
  for(const a of [...stops,[3,-.7,1.08],[0,0,7.1]])for(const b of stops)if(a!==b)follow(a,b)
})
