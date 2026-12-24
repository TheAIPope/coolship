// Room lighting stays local to each interior. Share one depth buffer and the
// same eye point between draws so a sightline continues across the threshold.
import * as T from 'three'
import {floors,links} from './layout.js'
import {bridges} from './bridges.js'

// Door jambs are 1.86 m apart and 2.66 m tall. Allow a little extra for
// seams and the depth of the frame. All distances are in the hall's axes.
const half=.99, sill=-.06, lintel=2.72
const corner=new T.Vector4()
function project(link,t,left,right,bottom,top,pv,rect){
  const x=link.x+t*link.dx,z=link.z+t*link.dz
  let l=1,r=-1,b=1,u=-1,near=0,outside=15
  for(let i=0;i<4;i++){
    const d=i&1?right:left
    const p=corner.set(x+d*link.dz,i&2?top:bottom,z-d*link.dx,1).applyMatrix4(pv)
    outside&=(p.x < -p.w?1:0)|(p.x > p.w?2:0)|(p.y < -p.w?4:0)|(p.y > p.w?8:0)
    if(p.z+p.w<=0){near++;continue}
    const px=p.x/p.w,py=p.y/p.w
    l=Math.min(l,px);r=Math.max(r,px)
    b=Math.min(b,py);u=Math.max(u,py)
  }
  if(near===4||outside)return false
  // If a corner crosses the near plane, leave clipping to the GPU. This
  // avoids popping while turning at arm's length from a door jamb.
  if(near)rect.set(-1,-1,1,1)
  else rect.set(l,b,r,u)
  return rect.z>rect.x&&rect.w>rect.y
}

// A ray to the next room must pass BOTH openings. Project the nearer
// aperture onto the plane of the far one and intersect in metres before
// projecting into clip space. The 3.24 m cellar drop matters here.
export function sightline(link,fromHall,eye,pv,rect){
  const {dx,dz,length,room}=link
  const x=eye.x-link.x,z=eye.z-link.z
  const along=x*dx+z*dz
  const distance=fromHall?-along:along-length
  const a=fromHall?0:length,b=length-a
  const hallFloor=room===2?floors[2].y:0
  const entry=fromHall?hallFloor:floors[room].y
  const exit=fromHall?floors[room].y:hallFloor
  let l=-half,r=half,low=exit+sill,high=exit+lintel
  // The cellar's sill projects 20.5 cm into the landing. Include its
  // leading edge when looking down from the steps.
  if(fromHall&&room===0)low-=.21*Math.max(0,eye.y-low)/(distance+length-.21)
  if(distance>.07){
    if(!project(link,a,l,r,entry+sill,entry+lintel,pv,rect))return 0
    const offset=x*dz-z*dx,k=length/distance
    l=Math.max(l,-half+(-half-offset)*k)
    r=Math.min(r,half+(half-offset)*k)
    low=Math.max(low,entry+sill+(entry+sill-eye.y)*k)
    high=Math.min(high,entry+lintel+(entry+lintel-eye.y)*k)
  }
  // In a passage the near door has already been crossed. The far opening
  // is still safely ahead because the walk changes rooms at the midpoint.
  if(r<=l||high<=low||!project(link,b,l,r,low,high,pv,rect))return 1
  return 2
}

export function connection(renderer,options,areaFor){
  let halls
  const preload=()=>{halls??=bridges(options)}
  const frame=floors.map(p=>new T.Matrix4().makeRotationY(p.yaw).setPosition(p.x,p.y,p.z))
  const inverse=frame.map(m=>m.clone().invert())
  const other=new T.PerspectiveCamera()
  const world=new T.Matrix4(), pv=new T.Matrix4(), eye=new T.Vector3()
  const viewPort=new T.Vector4(),pixels=new T.Vector4(),crop=new T.Matrix4()
  const gates=links.map(link=>({link,rect:new T.Vector4(),visible:0}))
  const drawn=new WeakSet()
  function add(view,room){
    const background=view.background
    view.background=null
    other.matrixWorld.multiplyMatrices(inverse[room],world)
    other.matrixWorld.decompose(other.position,other.quaternion,other.scale)
    other.updateMatrixWorld(true)
    if(view!==halls.scene&&!drawn.has(view)){
      view.traverseVisible(obj=>{
        if(obj.isLight&&obj.castShadow&&!obj.shadow.map)renderer.shadowMap.needsUpdate=true
      })
    }
    try{
      renderer.render(view,other)
      drawn.add(view)
    }finally{view.background=background}
  }
  function render(camera,index,clock,loftTime=clock){
    world.multiplyMatrices(frame[index],camera.matrixWorld)
    eye.setFromMatrixPosition(world)
    pv.multiplyMatrices(camera.projectionMatrix,other.matrixWorldInverse.copy(world).invert())
    let any=false,hallWindow
    for(const gate of gates){
      const l=gate.link
      const visible=index===1||l.room===index?sightline(l,index===1,eye,pv,gate.rect):0
      gate.visible=visible
      if(index!==1&&visible===2)hallWindow=gate.rect
      if(visible)any=true
    }
    if(!any)return
    preload()
    for(const gate of gates){
      // Looking back into the hall can reveal the mouth of another
      // passage across it. Keep its walls, but don't load a third room.
      const l=gate.link,rect=gate.rect
      if(hallWindow&&l.room!==index){
        const y=l.room===2?floors[2].y:0
        if(project(l,0,-half,half,y+sill,y+lintel,pv,rect)&&
          rect.x<hallWindow.z&&rect.z>hallWindow.x&&rect.y<hallWindow.w&&rect.w>hallWindow.y)gate.visible=1
      }
      halls.passages[l.room].visible=gate.visible>0
    }
    other.projectionMatrix.copy(camera.projectionMatrix)
    other.projectionMatrixInverse.copy(camera.projectionMatrixInverse)
    const autoClear=renderer.autoClear
    let changed=false
    renderer.autoClear=false
    try{
      halls.tick(clock)
      add(halls.scene,1)
      for(const gate of gates){
        if(gate.visible!==2)continue
        const n=index===1?gate.link.room:1
        const view=areaFor(n)
        view.tick?.(n===2?loftTime:clock)
        if(!changed){
          renderer.getViewport(viewPort)
          renderer.getCurrentViewport(pixels)
          changed=true
        }
        // Crop both the viewport and projection to the same *physical*
        // pixels. The narrower frustum also culls meshes beside the door.
        // Only x/y change, so the shared depth buffer remains valid.
        const {x,y,z:w,w:h}=pixels
        const rect=gate.rect,ratio=renderer.getPixelRatio()
        const l=Math.max(0,Math.floor((rect.x+1)*w/2)-3)
        const b=Math.max(0,Math.floor((rect.y+1)*h/2)-3)
        const r=Math.min(w,Math.ceil((rect.z+1)*w/2)+3)
        const t=Math.min(h,Math.ceil((rect.w+1)*h/2)+3)
        crop.makeScale(w/(r-l),h/(t-b),1)
        crop.setPosition((w-l-r)/(r-l),(h-b-t)/(t-b),0)
        other.projectionMatrix.multiplyMatrices(crop,camera.projectionMatrix)
        other.projectionMatrixInverse.copy(other.projectionMatrix).invert()
        renderer.setViewport((x+l)/ratio,(y+b)/ratio,(r-l)/ratio,(t-b)/ratio)
        add(view.scene,n)
      }
    }finally{
      if(changed)renderer.setViewport(viewPort)
      renderer.autoClear=autoClear
    }
    if(index===2){
      renderer.autoClear=false
      try{areaFor(2).shadeOpening?.(renderer,camera)}
      finally{renderer.autoClear=autoClear}
    }
  }
  render.preload=preload
  return render
}
