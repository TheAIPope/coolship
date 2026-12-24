import {world,local,links,passage,canStand,cross,floors} from './layout.js'

const grid=.18
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

// Search one room at a time. The grid is temporary and only cells reached
// by the search are probed. It never depends on the meshes or camera pose.
function indoors(area,room,a,b){
  const open=(x,z)=>canStand(area,room,x,z)
  const clear=(x,z,r)=>open(x,z)&&open(x-r,z-r)&&open(x-r,z+r)&&open(x+r,z-r)&&open(x+r,z+r)
  function visible(p,q){
    const length=distance(p,q)
    const n=Math.max(2,Math.ceil(length/.047))
    for(let i=1;i<n;i++){
      const k=i/n
      // Leave a little space at corners. The player might already be
      // standing against a wall when they ask for directions.
      const margin=Math.min(.08,.45*length*Math.min(k,1-k))
      if(!clear(p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,margin))return false
    }
    return true
  }
  if(visible(a,b))return [b]
  const [l,r,t,d]=area.bounds
  const x0=Math.floor(Math.min(l-1,a[0],b[0])/grid)-2
  const z0=Math.floor(Math.min(t-1,a[1],b[1])/grid)-2
  const width=Math.ceil(Math.max(r+1,a[0],b[0])/grid)-x0+3
  const height=Math.ceil(Math.max(d+1,a[1],b[1])/grid)-z0+3
  const size=width*height
  const at=(x,z)=>(z-z0)*width+x-x0
  const point=id=>[(x0+id%width)*grid,(z0+Math.floor(id/width))*grid]
  // 0 untested, 1 passable, 2 blocked, 3 passable and already expanded.
  const free=new Uint8Array(size)
  function valid(id){
    if(!free[id]){
      const [x,z]=point(id)
      free[id]=clear(x,z,.09)?1:2
    }
    return free[id]===1
  }
  function nearest(p){
    const x=Math.round(p[0]/grid),z=Math.round(p[1]/grid)
    let best=-1,range=Infinity
    for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
      const id=at(x+i,z+j)
      const q=point(id),cost=distance(p,q)
      if(cost<range&&valid(id)&&visible(p,q)){best=id;range=cost}
    }
    return best
  }

  const start=nearest(a),goal=nearest(b)
  if(start===-1||goal===-1)return null
  const cost=new Float64Array(size).fill(Infinity)
  const total=new Float64Array(size)
  const previous=new Int32Array(size)
  const pending=[start]
  const dx=[1,-1,0,0,1,-1,1,-1],dz=[0,0,1,-1,1,1,-1,-1]
  cost[start]=0
  while(pending.length){
    let first=0
    for(let i=1;i<pending.length;i++)if(total[pending[i]]<total[pending[first]])first=i
    const id=pending[first]
    pending[first]=pending.at(-1)
    pending.pop()
    if(id===goal){
      // Pull the path taut across any obstacle-free run, keeping exact
      // endpoints. Both the iron rails and the room furniture are solid.
      const path=[b]
      for(let k=id;k!==start;k=previous[k])path.push(point(k))
      path.push(point(start))
      const result=[]
      let p=a
      for(let i=path.length-1;i>=0;){
        let end=i
        // A long straight aisle can contain over 150 cells. Bisect the
        // candidate run instead of retesting every prefix of that aisle.
        if(visible(p,path[0]))end=0
        else{
          let blocked=0
          while(end-blocked>1){
            const mid=(end+blocked)>>1
            if(visible(p,path[mid]))end=mid
            else blocked=mid
          }
        }
        p=path[end]
        result.push(p)
        i=end-1
      }
      return result
    }
    free[id]=3
    for(let i=0;i<8;i++){
      const next=id+dx[i]+dz[i]*width
      const g=cost[id]+(i<4?1:Math.SQRT2)
      if(g>=cost[next]||!valid(next))continue
      // Orthogonal neighbours may already have been visited (3).
      if(i>=4){
        const side=id+dx[i],front=id+dz[i]*width
        if((free[side]!==3&&!valid(side))||(free[front]!==3&&!valid(front)))continue
      }
      if(cost[next]===Infinity)pending.push(next)
      cost[next]=g
      previous[next]=id
      total[next]=g+Math.hypot(next%width-goal%width,Math.floor(next/width)-Math.floor(goal/width))
    }
  }
  return null
}

// All three wings open directly onto the hall. Follow that topology before
// touching areaFor, since constructing a room can allocate a whole 3D scene.
export function routeTo(areaFor,fromRoom,x,z,toRoom,goalX,goalZ){
  if(!Number.isInteger(fromRoom)||!Number.isInteger(toRoom)||!floors[fromRoom]||!floors[toRoom])return []
  if(![x,z,goalX,goalZ].every(Number.isFinite))return []
  const start=world(fromRoom,x,z),end=world(toRoom,goalX,goalZ)
  const areas=new Map()
  function area(id){
    if(!areas.has(id))areas.set(id,areaFor(id))
    return areas.get(id)
  }
  if(!canStand(area(fromRoom),fromRoom,x,z)||!canStand(area(toRoom),toRoom,goalX,goalZ))return []
  const rooms=fromRoom===toRoom?[fromRoom]:[...new Set([fromRoom,1,toRoom])]
  const points=[]
  let p=start
  function append(q){
    if(distance(p,q)>.00001)points.push(q)
    p=q
  }
  for(let i=0;i<rooms.length;i++){
    const room=rooms[i],next=rooms[i+1]
    const leg=q=>{
      const path=indoors(area(room),room,local(room,...p),local(room,...q))
      if(!path)return false
      for(const step of path)append(world(room,...step))
      return true
    }
    if(next==null){
      if(!leg(end))return []
      break
    }
    const link=links.find(l=>l.room===(room===1?next:room))
    const corridor=t=>[link.x+t*link.dx,link.z+t*link.dz]
    const hall=room===1
    const inside=passage(room,...local(room,...p))?.link===link
    if(!inside&&!leg(corridor(hall?-1:link.length+1)))return []
    // If the destination is in this passage, stop at it without first
    // walking to the far landing. Clear the hysteresis band if necessary.
    if(next===toRoom&&passage(next,goalX,goalZ)?.link===link){
      if(cross(room,...local(room,...end))===room)append(corridor(link.length/2+(hall ? .16 : -.16)))
      append(end)
      break
    }
    append(corridor(hall?link.length+1:-1))
  }
  if(points.length)points[points.length-1]=end
  return points
}
