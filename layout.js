// One building, in metres. Local coordinates stay stable for old saves,
// the camera rails, labels, family stations and discovery points.
const turn=Math.PI/2
export const floors=[
  {x:-6.65,y:-3.24,z:20.10,yaw:turn},
  {x:0,y:0,z:0,yaw:0},
  {x:16.40,y:2.72,z:-2.735,yaw:-turn},
  {x:-13.20,y:0,z:4.65,yaw:turn}
]
export const links=[
  {room:0,x:-.65,z:7.7,dx:0,dz:1,length:6.4},
  {room:2,x:6,z:-2.735,dx:1,dz:0,length:2.4},
  {room:3,x:-6,z:4.65,dx:-1,dz:0,length:2.4}
]
export function world(room,x,z){
  const p=floors[room]
  return room===1?[x,z]:room===2?[p.x-z,p.z+x]:[p.x+z,p.z-x]
}
export function local(room,x,z){
  const p=floors[room]
  return room===1?[x,z]:room===2?[z-p.z,p.x-x]:[p.z-z,x-p.x]
}
function distance(link,x,z){
  return (x-link.x)*link.dx+(z-link.z)*link.dz
}
export function passage(room,x,z){
  const [a,b]=world(room,x,z)
  for(const link of links){
    if(room!==1&&room!==link.room)continue
    const t=distance(link,a,b)
    if(t< -1.1||t>link.length+1.1)continue
    const lateral=(a-link.x)*link.dz-(b-link.z)*link.dx
    if(Math.abs(lateral)<=(link.room===2?.50:.57))return {link,t}
  }
}
export function mapPose(from,to,[x,z,angle,pitch]){
  const [xx,zz]=local(to,...world(from,x,z))
  return [xx,zz,angle+floors[from].yaw-floors[to].yaw,pitch]
}
export function ground(room,x,z){
  const way=passage(room,x,z)
  if(way?.link.room===0)return -3.24*Math.max(0,Math.min(1,(way.t-.635)/5.13))
  if(room===1&&x>=4.47&&z<=1.91)return 2.72*Math.min(1,(1.91-z)/3.744)
  return floors[room].y
}
export function floorHeight(room,x,z){
  return ground(room,x,z)-floors[room].y
}
export function stairway(x,z){
  // Both rails are solid all the way to the landing. The only ground
  // access is the broad space at the foot of the iron flight.
  return x>=4.58&&x<=5.46&&z>=-3.36&&z<2.28
}
export function canStand(area,room,x,z){
  if(passage(room,x,z))return true
  if(room===1){
    if(x>=3.7&&x<=5.46&&z>=2.28&&z<=3.16)return true
    if(x>3.9&&z<2.28)return stairway(x,z)
  }
  const [l,r,a,b]=area.bounds
  return x>=l&&x<=r&&z>=a&&z<=b&&!area.solids.some(([l,r,t,b])=>x>=l&&x<=r&&z>=t&&z<=b)
}
export function cross(room,x,z){
  const way=passage(room,x,z)
  if(!way)return room
  const {link,t}=way
  const midpoint=link.length/2
  // Give opposite directions a little overlap to avoid chatter on the seam.
  if(room===1&&t>midpoint+.08)return link.room
  if(room!==1&&t<midpoint-.08)return 1
  return room
}
