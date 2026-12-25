import {supperArt} from './supper-art.js'
import {quayArt} from './quay-art.js'
import {cherryBough} from './cherry-bough.js'
// First Frost. Raycasts, camera, and walking follow the same geometry
// on WebGL and the CPU renderer. Nothing runs on an idle phone.
import * as T from 'three'
import {frostBarn} from './frost-barn.js'
const {sin,cos,atan2,min,max,hypot,abs}=Math
const clamp=T.MathUtils.clamp
const ease=t=>t*t*(3-2*t)
const mix=(a,b,t)=>a+(b-a)*t
const rotate=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t


const preset={
  room:{x:0,y:1.85,z:3.36,yaw:0,pitch:-.2},
  left:{x:-1.47,y:1.64,z:-1.72,yaw:0,pitch:.072},
  right:{x:1.47,y:1.64,z:-1.72,yaw:0,pitch:.072},
  barrel:{x:2.63,y:1.52,z:.06,yaw:-.085,pitch:-.256},
  crate:{x:-2.76,y:1.47,z:-.15,yaw:.12,pitch:-.259},
  pan:{x:.25,y:1.72,z:2.44,yaw:.095,pitch:-.406},
  cellar:{x:0,y:1.67,z:5.24,yaw:Math.PI,pitch:-.12},
  a:{x:1.25,y:1.52,z:6.95,yaw:Math.PI,pitch:-.19},
  b:{x:-1.25,y:1.52,z:6.95,yaw:Math.PI,pitch:-.19},
  aFill:{x:1.25,y:1.03,z:7.99,yaw:Math.PI,pitch:-.30},
  bFill:{x:-1.25,y:1.03,z:7.99,yaw:Math.PI,pitch:-.30},
  joBench:{x:-7.13,y:1.59,z:6.6,yaw:Math.PI/2,pitch:-.13},
  taproom:{x:-5.29,y:1.67,z:6.6,yaw:Math.PI/2,pitch:-.16},
  case:{x:-5.86,y:1.94,z:6.6,yaw:Math.PI/2,pitch:-.307}
}
const threshold=4.26,pubLine=-4.24
const area=p=>p.x<=pubLine?'taproom':p.z>=threshold
const background=inside=>inside==='taproom'?'taproom':inside?'cellar':'room'
// Inflate walls and furniture by the walking clearance. The opening through
// the centre is continuous. Steering and shortcuts obey the same boundaries.
const blocked=[
  [-2.25,2.25,-1.4,1.4], [2.02,5,-5,-1.72], [-3.87,-2.05,-5,-1.89],
  [-3.87,-.95,3.83,4.69], [.95,5,3.83,4.69],
  [-4.68,-3.87,-5,5.72], [-4.68,-2.72,4.68,5.72],
  [-4.68,-2.72,7.48,11], [2.72,5,4.68,11], [-4.68,5,8.14,11],
  [-8,-4.68,-5,2.8]
]
export const walkable=(x,z)=>x> -7.5&&x<3.87&&z<10.4&&z> -3.59&&
  !blocked.some(([l,r,f,b])=>x>=l&&x<=r&&z>=f&&z<=b)
const corners=[-1,1].flatMap(s=>[
  {x:2.39*s,z:1.57},{x:2.39*s,z:-1.56},{x:1.8*s,z:-1.56},
  {x:.72*s,z:3.61},{x:.72*s,z:4.91},
  {x:-4.86,z:6.6+.71*s},{x:-2.54,z:6.6+.71*s}
])
// Test a complete segment. Only checking endpoints can send a moving camera
// through a doorpost, the first row of casks or the corner of the coolship.
function clear(a,b){
  const dx=b.x-a.x,dz=b.z-a.z
  for(const [l,r,f,back] of blocked){
    if(!dx&&(a.x<l||a.x>r)||!dz&&(a.z<f||a.z>back))continue
    const x0=dx?((dx>0?l:r)-a.x)/dx:0,x1=dx?((dx>0?r:l)-a.x)/dx:1
    const z0=dz?((dz>0?f:back)-a.z)/dz:0,z1=dz?((dz>0?back:f)-a.z)/dz:1
    if(max(0,x0,z0)<=min(1,x1,z1))return false
  }
  return true
}
// The visibility graph is tiny and needed only on a shortcut tap.
export function passagePath(from,to){
  if(clear(from,to))return [from,to]
  const points=[from,to,...corners],cost=points.map(()=>Infinity),prev=[],used=[]
  cost[0]=0
  for(;;){
    let i=-1
    for(let j=0;j<points.length;j++)if(!used[j]&&cost[j]<(i<0?Infinity:cost[i]))i=j
    if(i<0)return [from]
    if(i===1)break
    used[i]=true
    const a=points[i]
    for(let j=1;j<points.length;j++){
      if(used[j])continue
      const b=points[j],d=cost[i]+hypot(a.x-b.x,a.z-b.z)
      if(d<cost[j]&&clear(a,b)){cost[j]=d;prev[j]=i}
    }
  }
  const path=[to]
  for(let i=prev[1];i!==0;i=prev[i])path.unshift(points[i])
  return [from,...path]
}
const boxes=[
  ['left',[-2.61,.63,-4.19],[-.31,3.33,-3.89]],
  ['right',[.31,.63,-4.19],[2.61,3.33,-3.89]],
  ['barrel',[2.18,0,-4.1],[4.2,1.81,-1.74]],
  ['crate',[-4.28,0,-4.09],[-2.21,1.53,-2.06]],
  ['pan',[-2,.1,-1.175],[2,.945,1.175]],
  // Keep the wide heads on their own plane. A single deep box would steal
  // hits from the far cask when looking along the row from the other tap.
  ['a',[.085,.12,9.04],[2.415,2.45,9.14]],
  ['b',[-2.415,.12,9.04],[-.085,2.45,9.14]],
  ['a',[.86,.46,8.57],[1.64,1.23,9.07]],
  ['b',[-1.64,.46,8.57],[-.86,1.23,9.07]],
  ['door',[-1.48,0,threshold-.01],[1.48,2.88,threshold+.01]],
  ['door',[-1.03,2.85,3.99],[1.03,3.43,4.55]],
  ['door',[-2.92,0,3.90],[-1.40,2.85,4.08]],
  ['door',[1.40,0,3.90],[2.92,2.85,4.08]],
  ['pubDoor',[pubLine-.01,0,5.3],[pubLine+.01,2.8,7.9]],
  ...[5.268,7.932].map(z=>['pubDoor',[pubLine-.308,1.08,z-.11],[pubLine+.308,1.7,z+.11]]),
  ['pubDoor',[pubLine-.28,2.8,5.56],[pubLine+.28,3.42,7.64]],
  ['ferryDoor',[-7.7,0,2.115],[-5.46,3.016,2.51]],
  ['joL',[-8.42,1.13,6.95],[-8.1,1.95,7.32]],
  ['joR',[-8.42,1.13,5.88],[-8.1,1.95,6.25]],
  ['joT',[-8.26,1.13,6.41],[-7.9,1.8,6.79]],
  ['family',[-8.42,1.11,6.77],[-8.1,1.986,7.425]],
  ['lantern',[-8.42,1.11,5.775],[-8.1,1.986,6.43]],
  ['case',[-8.855,1.145,6.23],[-8.288,1.70,6.97]],
  ['guest1',[-8.169,1.105,6.21],[-7.958,1.5,6.44]],
  // Both the clip on the front and the physical glass serve a guest.
  ...[7.57,6.6,5.63].flatMap((z,i)=>[
    ['guest'+i,[-7.95,.535,z-.454],[-7.82,1.105,z+.454]],
    ['guest'+i,[-8.19,1.105,z-.142],[-7.98,1.526,z+.142]]
  ])
].map(([id,a,b])=>{
  const box=new T.Box3(new T.Vector3(...a),new T.Vector3(...b))
  // The crate sits against the barn's west wall. Its outer corner extends
  // beyond the plane of the newer doorway, but its centre is in the barn.
  return [id,box,area(box.getCenter(new T.Vector3()))]
})
export function frostStage(canvas,{moving,onHit,onHold,onCross}){
  const gl=!document.body.classList.contains('fallback')&&canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'})
  const real=!!gl
  const renderer=real&&new T.WebGLRenderer({canvas,context:gl})
  const camera=new T.PerspectiveCamera(66,1,.045,36)
  camera.rotation.order='YXZ'

  let request,last=0,disposed=false,w=0,h=0,g,pad,thumb,touch,stick,refit=false
  let inside=false,journey,pose={...preset.room},began=0
  const openings={left:0,right:0},origin={...openings}
  const keys=new Set(),ray=new T.Raycaster(),uv=new T.Vector2()
  const active=()=>!disposed&&canvas.isConnected&&!canvas.parentElement.inert&&!canvas.inert&&!!g?.live
  const move=()=>moving?.()!==false
  const ask=()=>{if(!disposed&&!request&&g)request=requestAnimationFrame(update)}
  // A direct orchard visit need not bake three interiors just to pick fruit.
  let room,bough,quay,supper

  function startInside(where,station){
    pose={...(preset[station]|| (where==='taproom'?preset.taproom:where?preset.cellar:preset.room))};inside=area(pose);journey=null
    ask()
  }
  function cross(){
    const next=area(pose)
    if(next===inside)return
    inside=next
    if(touch){touch.drag=true;stopHold(true)}
    onCross?.(inside)
  }
  function focus(id){
    const to=preset[id]
    if(!to||!g||disposed)return
    const from=pose
    if(!move()){
      pose={...to};journey=null
      cross()
    }else{
      const crossing=area(to)!==inside
      const sideDoor=crossing&&(area(to)==='taproom'||inside==='taproom')
      // At the two default viewpoints the open doorway sits immediately
      // behind us. Take a step as we turn so the lintel and adjoining room
      // come into view together, then walk through without a camera cut.
      const pivot=sideDoor?inside==='taproom'&&id==='cellar'&&abs(from.z-6.6)<.6&&from.x< -4.8&&from.x> -5.6&&sin(from.yaw)>.8:
        crossing&&(id==='cellar'||id==='room')&&abs(from.x)<.58&&abs(from.z-threshold)<1.25&&
        abs(from.z-threshold)>.55&&cos(from.yaw-to.yaw)<-.8
      const step=sideDoor?{x:-6.72,z:6.6}:{x:0,z:inside?6.89:1.68}
      const path=pivot?[from,step,to]:passagePath(from,to)
      if(path.length<2)return
      let len=0
      const stops=path.map((p,i)=>i?len+=hypot(p.x-path[i-1].x,p.z-path[i-1].z):0)
      // Glance at the sign before walking through the side door. From
      // either end of the bar the entrance can be well off to one side.
      const returning=sideDoor&&inside==='taproom'
      const straight=returning?-Math.PI/2:to.yaw
      const heading=sideDoor&&!pivot&&abs(from.x-pubLine)>.6?atan2(from.x-pubLine,from.z-6.6):straight
      journey={path,stops,len,to,from,crossing,pivot,heading,straight,sideDoor,began:performance.now(),
        ms:pivot?1720:crossing?min(2100,880+len*138):min(1400,320+len*126)}
    }
    ask()
  }
  function draw(view){
    if(disposed)return
    if(!g||g.left!==view.left||g.right!==view.right){
      if(!g){openings.left=+view.left;openings.right=+view.right}
      Object.assign(origin,openings)
      began=performance.now()
    }
    if(view.bough||view.quay||view.supper)journey=null
    if(supper&&!view.supper){supper.dispose();supper=null;room?.invalidate()}
    if(quay&&!view.quay){
      quay.dispose();quay=null;room?.invalidate()
    }
    if(bough&&!view.bough){
      bough.dispose();bough=null
      // Restore the CPU backing store even if the camera hasn't moved.
      room?.invalidate()
    }
    if(!view.bough&&!view.quay&&!view.supper)room??=frostBarn(canvas,real,ask)
    g={...view}
    if(!active())release()
    fit()
  }
  function fit(){
    if(disposed)return
    const b=canvas.getBoundingClientRect(),width=Math.round(b.width),height=Math.round(b.height)
    if(!width||!height)return
    if(width!==w||height!==h){
      w=width;h=height
      refit=true
    }
    camera.aspect=w/h
    camera.fov=2*Math.atan(max(.455,.68/camera.aspect))*180/Math.PI
    camera.updateProjectionMatrix()
    ask()
  }
  function project(x,y,z){
    const m=camera.matrixWorldInverse.elements
    const X=m[0]*x+m[4]*y+m[8]*z+m[12],Y=m[1]*x+m[5]*y+m[9]*z+m[13],d=-(m[2]*x+m[6]*y+m[10]*z+m[14])
    const k=canvas.height*.5*camera.projectionMatrix.elements[5]/(d||1e-7)
    return [canvas.width*.5+X*k,canvas.height*.5-Y*k,d]
  }
  function follow(t){
    if(!journey)return
    const {path,stops,len,to,from,crossing,pivot,heading,straight,sideDoor,began,ms}=journey,q=move()?clamp((t-began)/ms,0,1):1
    if(q===1){pose={...to};journey=null;return}
    // Turn toward the doorway before stepping through it.
    const k=crossing?ease(max(0,(q-.22)/.78)):ease(q)
    const turn=pivot?ease(min(1,q/.42)):crossing?ease(min(1,q/.61)):k
    const push=pivot?ease(max(0,(q-.46)/.54)):k
    const cursor=pivot?stops[1]*turn+(len-stops[1])*push:len*k
    let i=1
    while(i<stops.length-1&&stops[i]<cursor)i++
    const a=path[i-1],b=path[i],u=(cursor-stops[i-1])/(stops[i]-stops[i-1]||1)
    const through=ease(clamp((q-.5)/.28,0,1))
    const yaw=rotate(rotate(from.yaw,heading,turn),straight,sideDoor?through:0)
    const look=pivot?push:sideDoor?through:turn
    pose={x:mix(a.x,b.x,u),z:mix(a.z,b.z,u),y:mix(from.y,to.y,k)+.011*sin(4*q*Math.PI)*sin(q*Math.PI),
      yaw:straight===to.yaw?yaw:rotate(yaw,to.yaw,ease(max(0,(q-.72)/.28))),
      pitch:pivot||sideDoor?mix(mix(from.pitch,.025,turn),to.pitch,look):mix(from.pitch,to.pitch,turn)}
    ask()
  }
  function update(t){
    request=0
    if(!w||!h||document.hidden||disposed||!canvas.isConnected||!g)return
    const dt=clamp((t-last)*.001,.001,.076)
    last=t
    const key=k=>Number(keys.has(k))
    const side=key('KeyD')-key('KeyA')+(stick?.x||0)
    const fore=key('KeyW')-key('KeyS')+key('ArrowUp')-key('ArrowDown')-(stick?.y||0)
    const yaw=key('ArrowLeft')-key('ArrowRight')
    if(side||fore||yaw){
      journey=null
      pose.yaw+=yaw*dt*2
      const f=dt*2.82/max(1,hypot(side,fore))
      const x=pose.x+f*(cos(pose.yaw)*side-sin(pose.yaw)*fore)
      const z=pose.z-f*(cos(pose.yaw)*fore+sin(pose.yaw)*side)
      if(walkable(x,pose.z))pose.x=x
      if(walkable(pose.x,z))pose.z=z
      ask()
    }else follow(t)
    cross()
    if(disposed)return
    // A resize clears the drawing buffer. Keep the previous frame visible
    // until we're about to replace it, including on phone rotation.
    if(refit){
      const d=min(real?1.55:1.5,window.devicePixelRatio||1,1250/max(w,h))
      const width=Math.round(w*d),height=Math.round(h*d)
      if(canvas.width!==width||canvas.height!==height){
        if(real)renderer.setSize(width,height,false)
        else{canvas.width=width;canvas.height=height}
      }
      refit=false
    }
    if(g.supper){
      supper??=supperArt(canvas,renderer)
      if(supper.draw(g.supper,t,move(),w,h))ask()
      return
    }
    if(g.quay){
      quay??=quayArt(canvas,renderer)
      const data=g.quay(t,move())
      if(quay.draw(data,t,move(),w,h)||data.playing)ask()
      return
    }
    if(g.bough){
      bough??=cherryBough(canvas,renderer)
      if(bough.draw(g.bough,t,move(),w,h))ask()
      return
    }
    camera.position.set(pose.x,pose.y,pose.z)
    camera.rotation.set(pose.pitch,pose.yaw,0)
    camera.updateMatrixWorld()

    const motion=move()&&active()
    const k=motion?ease(clamp((t-began)/415,0,1)):1
    for(const key of ['left','right']){
      openings[key]=mix(origin[key],+g[key],k)
      if(openings[key]!==+g[key])ask()
    }
    if(g.weekendFrame?.(t))ask()
    if(room.draw(g,t,motion,project,real?0:camera.matrixWorld.elements.join(','),pose.yaw,openings,pose.z,pose.x,camera)&&motion)ask()
    if(real)renderer.render(room.scene,camera)
  }
  function locate(x,y){
    const b=canvas.getBoundingClientRect()
    uv.set((x-b.left)/b.width*2-1,1-2*(y-b.top)/b.height)
    ray.setFromCamera(uv,camera)
    let id=background(inside),nearest=Infinity
    const p=new T.Vector3()
    for(const [target,box,zone] of boxes){
      if(target.startsWith('jo')&&!g.weekend?.jo?.bench)continue
      if(g.weekend?.jo?.bench&&['family','lantern','guest0','guest1','guest2'].includes(target))continue
      if(target==='case'&&!g.caseOrder?.bottled)continue
      // A tap through the doorway moves to the other room. A tap on
      // the solid wall must never operate anything on its far side.
      if(target==='door'){
        if(inside==='taproom')continue
        if(inside?ray.ray.direction.z>=0:ray.ray.direction.z<=0)continue
        // Sliding doors and handles are only exposed on the barn side.
        if(inside&&box.max.z<threshold)continue
      }else if(target==='pubDoor'){
        if(!inside||(inside==='taproom'?ray.ray.direction.x<=0:ray.ray.direction.x>=0))continue
      }else if(zone!==inside)continue
      if(!ray.ray.intersectBox(box,p))continue
      if(box.min.z>9&&hypot(abs(p.x)-1.25,p.y-1.28)>1.165)continue
      const distance=p.distanceTo(ray.ray.origin)
      if(distance<nearest){nearest=distance;id=target}
    }
    // An unclaimed middle glass must not steal taps on the case behind it.
    return id==='guest1'&&g.caseOrder?.bottled?'case':id
  }
  function stopHold(cancelled){
    if(!touch?.cask)return
    const id=touch.cask
    touch.cask=null
    onHold?.(id,false,cancelled)
  }
  const oldAction=canvas.style.touchAction
  canvas.style.touchAction='none'
  const listeners=new AbortController()
  const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:listeners.signal})
  on(canvas,'pointerdown',e=>{
    if(!g||touch||!w||!active()||e.button!==0)return
    touch={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY}
    canvas.setPointerCapture(e.pointerId)
    if(inside===true){
      const id=locate(e.clientX,e.clientY)
      if(id==='a'||id==='b'){
        touch.cask=id
        onHold?.(id,true)
      }
    }
    ask()
  })
  on(canvas,'pointermove',e=>{
    if(!g||!w||!active())return
    if(!touch){
      if(e.pointerType==='mouse')canvas.style.cursor=locate(e.clientX,e.clientY)!==background(inside)?'pointer':'grab'
      return
    }
    if(e.pointerId!==touch.id)return
    if(hypot(e.clientX-touch.sx,e.clientY-touch.sy)>9)touch.drag=true
    if(touch.drag){
      stopHold(true)
      journey=null
      pose.yaw+=(e.clientX-touch.x)*2.71/max(w,h)
      pose.pitch=clamp(pose.pitch+(e.clientY-touch.y)*2.31/max(w,h),-1.34,1.19)
      ask()
    }
    touch.x=e.clientX;touch.y=e.clientY
  })
  for(const kind of ['pointerup','pointercancel','lostpointercapture'])on(canvas,kind,e=>{
    if(!touch||touch.id!==e.pointerId)return
    const clicked=kind==='pointerup'&&!touch.drag&&active()
    const id=clicked&&(touch.cask||locate(e.clientX,e.clientY))
    stopHold(!clicked)
    touch=null
    if(id&&!disposed)onHit(id)
  })
  function release(){
    stopHold(true)
    keys.clear()
    stick=touch=null
    if(thumb)thumb.style.translate='0 0'
  }
  on(window,'blur',release)
  on(document,'visibilitychange',()=>{release();ask()})
  on(canvas,'webglcontextrestored',ask)
  const resize=new ResizeObserver(fit)
  resize.observe(canvas)
  {
    pad=document.createElement('div')
    pad.className='fr-pad'
    pad.setAttribute('aria-hidden','true')
    pad.style.cssText='position:absolute;bottom:10px;left:10px;width:72px;height:72px;border:1px solid #ffe1a47d;border-radius:50%;background:radial-gradient(circle,#0e0b08a6 45%,#70522e44);touch-action:none;cursor:move;display:grid;place-items:center;z-index:2;box-shadow:0 1px 3px #1b100780'
    thumb=document.createElement('span')
    thumb.style.cssText='display:grid;place-items:center;width:33px;height:33px;border-radius:50%;border:1px solid #ffe6bbbe;background:linear-gradient(#a07a46ab,#633c19d1);color:#fff2d0;box-shadow:inset 0 0 0 2px #20120688,0 2px 4px #0009'
    thumb.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="m9 6 3-3 3 3M6 9l-3 3 3 3m3 3 3 3 3-3m3-9 3 3-3 3"/></svg>'
    pad.append(thumb);canvas.parentElement.append(pad)
    function steer(e){
      if(stick?.id!==e.pointerId)return
      const r=pad.getBoundingClientRect()
      const x=e.clientX-r.left-r.width*.5,y=e.clientY-r.top-r.height*.5
      const d=Math.max(22,Math.hypot(x,y))
      stick.x=x/d;stick.y=y/d
      thumb.style.translate=stick.x*20+'px '+stick.y*20+'px'
      ask()
    }
    on(pad,'pointerdown',e=>{
      if(stick||!active())return
      stick={id:e.pointerId}
      pad.setPointerCapture(e.pointerId)
      steer(e)
    })
    on(pad,'pointermove',steer)
    for(const type of ['pointerup','pointercancel','lostpointercapture'])on(pad,type,e=>{
      if(e.pointerId===stick?.id){stick=null;thumb.style.translate='0 0'}
    })
    on(window,'keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||!canvas.clientWidth||!active()||e.target.matches?.('input,textarea,select'))return
      if(!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return
      e.preventDefault()
      keys.add(e.code)
      ask()
    })
    on(window,'keyup',e=>keys.delete(e.code))
  }
  function dispose(){
    disposed=true
    release()
    listeners.abort()
    resize.disconnect()
    cancelAnimationFrame(request)
    canvas.style.touchAction=oldAction
    pad?.remove()
    supper?.dispose()
    quay?.dispose()
    bough?.dispose()
    room?.dispose()
    if(real){
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
  return {real,draw,focus,startInside,dispose,get position(){return {...pose}}}
}

