import {Vector3,MathUtils} from 'three'
import {routeTo} from './navigator.js'
import {world,local,ground,canStand,cross,mapPose,floorHeight} from './layout.js'
import {ambience,step} from './audio.js'

// All bounds already account for the width of the visitor's shoulders.
export const bottleEntrance=38
export const bottlePose=[-.45,39.62,Math.PI+.32,-.075]
export const cellarPlan={
  bounds:[-5.24,5.24,-3.48,46.65],spawn:[0,7.1,0,-.053],
  solids:[
    [-3.27,3.27,-1.35,1.37],
    [-6,-3.55,-1.93,2.35],[3.55,6,-1.94,2.62],
    [-6,-3.93,3.88,8.86],[4.42,6,6.93,9.92],
    [-6,-2.45,8.96,11],[2.45,6,8.96,11],
    [-6,-1.33,10.43,11.78],[1.33,6,10.43,11.78],
    [-6,-1.42,11.78,36.78],[1.42,6,11.78,36.78],
    [-6,-.65,36.78,38.42],[.65,6,36.78,38.42],
    [-6,-3.67,38.42,48],[3.67,6,38.42,48],
    [.57,3.46,41.50,43.30],[-3.75,-2.05,38.42,40.12]
  ],
  points:[
    {key:'up',at:[5.7,1.78,6]},
    {key:'blend',at:[3.95,1.28,1.91]},
    {key:'shelf',at:[5.15,1.48,2.14]},
    {key:'bond',at:[4.25,2.32,-.82]},
    {key:'racks',at:[0,1.66,47.25]},
    {key:'archive',at:[-3.96,1.64,43.5]},
    {key:'corker',at:[2.11,1.64,42.39]},
    {key:'find',at:[-1.94,1.88,10.67]}
  ]
}
export function free({bounds:[l,r,a,b],solids},x,z){
  return x>=l&&x<=r&&z>=a&&z<=b&&!solids.some(([l,r,t,b])=>x>=l&&x<=r&&z>=t&&z<=b)
}

export function walker(invalidate,onChange,areaFor){
  const keys=new Set()
  let on=false,angle=0,elevation=0,x=0,z=0,steps=0,turn=null,forward=0,side=0,aim,area=cellarPlan,number=0
  let trail=null
  let horizontal=0,vertical=0
  const look=new Vector3()
  const height=()=>floorHeight(number,x,z)+(number===0?1.85+.29*(1-MathUtils.smoothstep(x,2.5,5.1))-.64*MathUtils.smoothstep(z,7.15,11.4)+.21*MathUtils.smoothstep(z,36,39):1.85)
  function stop(){
    trail=aim=null
    keys.clear()
    turn=null
    resetMove()
    resetLook()
  }
  function mode(active,index=0,plan=cellarPlan,pose){
    on=active
    number=index
    area=plan
    ;[x,z,angle,elevation]=area.spawn
    if(Array.isArray(pose)&&pose.length===4&&pose.every(Number.isFinite)&&canStand(area,index,pose[0],pose[1])){
      ;[x,z,angle,elevation]=pose
    }
    aim=null
    steps=0
    stop()
    document.body.classList.toggle('walking',on)
    onChange(active,index,area)
    ambience(['cellar','hall','attic','taproom'][index],active)
    invalidate()
  }
  function follow(room,at,lookAt){
    stop()
    const path=routeTo(areaFor,number,x,z,room,...at)
    if(!path.length)return false
    trail={path,lookAt}
    invalidate()
    return true
  }
  function face(key,animated){
    trail=null
    const at=Array.isArray(key)?key:area.points.find(p=>p.key===key)?.at
    if(!at)return
    const [px,py,pz]=at
    const diff=Math.atan2(x-px,z-pz)-angle
    aim={yaw:angle+Math.atan2(Math.sin(diff),Math.cos(diff)),pitch:Math.atan2(py-height(),Math.hypot(px-x,pz-z))}
    if(!animated){angle=aim.yaw;elevation=aim.pitch;aim=null}
    invalidate()
  }
  function checkRoom(){
    const next=cross(number,x,z)
    if(next===number)return
    const before=angle
    ;[x,z,angle,elevation]=mapPose(number,next,[x,z,angle,elevation])
    if(turn)turn.angle+=angle-before
    aim=null
    number=next
    area=areaFor(next)
    onChange(true,next,area)
    ambience(['cellar','hall','attic','taproom'][next],true)
  }
  function view(pos,dest,dt) {
    dt=Math.min(trail?.16:.105,dt)
    if(aim){
      const t=1-Math.exp(-8*dt)
      angle+=(aim.yaw-angle)*t
      elevation+=(aim.pitch-elevation)*t
      if(Math.abs(aim.yaw-angle)+Math.abs(aim.pitch-elevation)<.004)aim=null
    }
    elevation=MathUtils.clamp(elevation+dt*(vertical*1.45+(Number(keys.has('PageUp'))-Number(keys.has('PageDown')))*1.25),-1.33,1.33)
    angle-=dt*horizontal*2.06
    angle+=dt*((keys.has('ArrowLeft')?1:0)-(keys.has('ArrowRight')?1:0))*1.55
    const f=forward+Number(keys.has('KeyW')||keys.has('ArrowUp'))-Number(keys.has('KeyS')||keys.has('ArrowDown'))
    const s=side+Number(keys.has('KeyD'))-Number(keys.has('KeyA'))
    let walked=0
    if(trail){
      // Assisted walking uses the same corridors as the sticks. Stop it at
      // any moment with a step or a look. Turn before taking a sharp bend.
      const [tx,tz]=local(number,...trail.path[0])
      const dx=tx-x,dz=tz-z,d=Math.hypot(dx,dz)
      const delta=Math.atan2(-dx,-dz)-angle
      const theta=Math.atan2(Math.sin(delta),Math.cos(delta))
      angle+=theta*(1-Math.exp(-7*dt))
      const rise=ground(number,tx,tz)-ground(number,x,z)
      const pitch=MathUtils.clamp(Math.atan2(rise,d)*.76-.10,-.57,.39)
      elevation+=(pitch-elevation)*(1-Math.exp(-5*dt))
      const travel=Math.min(d,dt*3.2*MathUtils.clamp(1.45-Math.abs(theta),.08,1))
      if(d>0){x+=dx*travel/d;z+=dz*travel/d}
      walked=travel
      checkRoom()
      if(travel>=d){
        trail.path.shift()
        if(!trail.path.length){
          const point=trail.lookAt
          trail=null
          if(point)face(point,true)
        }
      }
    }else{
      // Short substeps, sliding along walls. Cross with the stick still
      // held and preserve any concurrent look gesture through the opening.
      const speed=3.1*dt,parts=Math.max(1,Math.ceil(speed/.07))
      const d=speed/(parts*Math.max(1,Math.hypot(f,s)))
      for(let n=0;n<parts&&(s||f);n++){
        const dx=(s*Math.cos(angle)-f*Math.sin(angle))*d
        const dz=(-f*Math.cos(angle)-s*Math.sin(angle))*d
        const ox=x,oz=z
        if(canStand(area,number,x+dx,z))x+=dx
        if(canStand(area,number,x,z+dz))z+=dz
        walked+=Math.hypot(x-ox,z-oz)
        checkRoom()
      }
    }
    const phase=steps
    steps+=walked
    if(Math.floor(phase/.96)!==Math.floor(steps/.96))step()
    pos.set(x,height()+.019*Math.sin(steps*3.4),z)
    dest.copy(pos).add(look.set(-Math.sin(angle),Math.tan(elevation),-Math.cos(angle)))
    return !!(trail||aim||keys.size||f||s||horizontal||vertical)
  }
  const out=()=>!on || !!document.querySelector('dialog[open]')
  window.addEventListener('keydown',e=>{
    if(document.body.matches('.learning:not(.in-finder)')||document.body.classList.contains('story-card')||document.body.classList.contains('at-inn')||document.body.classList.contains('watching')||document.querySelector('dialog[open]')||document.body.classList.contains('fallback'))return
    if(e.key==='Escape' && on&&!document.body.matches('.first-day,.legacy'))return mode(false)
    if(!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowLeft','ArrowRight','PageUp','PageDown','ArrowDown'].includes(e.code))return
    if(!on)mode(true)
    aim=trail=null
    e.preventDefault()
    keys.add(e.code);invalidate()
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  window.addEventListener('blur',stop)
  // Only the thumb moves. Read the fixed pad once per gesture, so moving
  // two fingers never forces a second layout after the first thumb moves.
  function bindStick(selector,apply){
    const pad=document.querySelector(selector),thumb=pad.firstElementChild
    let pointer=null,box
    window.addEventListener('resize',()=>{box=null})
    function update(e){
      if(e.pointerId!==pointer)return
      box??=pad.getBoundingClientRect()
      const dx=e.clientX-box.x-box.width/2,dy=e.clientY-box.y-box.height/2
      const radius=Math.max(Math.hypot(dx,dy),box.width*.34,1)
      const u=dx/radius,v=dy/radius
      apply(u,v)
      thumb.style.transform='translate('+u*box.width*.27+'px,'+v*box.width*.27+'px)'
      aim=trail=null
      invalidate()
    }
    function release(e){
      if(pointer===null||e&&e.pointerId!==pointer)return
      if(e?.type==='lostpointercapture'&&e.target!==pad)return
      pointer=null
      box=null
      apply(0,0)
      thumb.style.transform=''
    }
    pad.onpointerdown=e=>{
      if(pointer!==null)return
      pointer=e.pointerId
      pad.setPointerCapture(pointer)
      update(e)
    }
    pad.onpointermove=update
    pad.onlostpointercapture=pad.onpointercancel=pad.onpointerup=release
    return release
  }
  const scale=v=>Math.sign(v)*Math.pow(Math.max(0,(Math.abs(v)-.085)/.915),1.3)
  const resetMove=bindStick('#joystick',(x,y)=>{side=x;forward=-y})
  const resetLook=bindStick('#look-stick',(x,y)=>{horizontal=scale(x);vertical=-scale(y)})
  const room=document.querySelector('#scene')
  room.addEventListener('pointerdown',e=>{
    if(turn&&turn.id!==e.pointerId||out())return
    trail=null
    aim=null
    turn={id:e.pointerId,x:e.clientX,y:e.clientY,angle,elevation,dragging:false}
  })
  room.addEventListener('pointerleave',e=>{
    if(turn?.id===e.pointerId&&!turn.dragging)turn=null
  })
  room.addEventListener('pointermove',e=>{
    if(turn?.id!==e.pointerId||out())return
    const dx=e.clientX-turn.x,dy=e.clientY-turn.y
    if(!turn.dragging){
      if(dx*dx+dy*dy<36)return
      room.setPointerCapture(e.pointerId)
      turn.dragging=true
    }
    angle=turn.angle+dx*4.45/Math.min(innerWidth,940)
    elevation=MathUtils.clamp(turn.elevation+dy*2.88/innerHeight,-1.33,1.33)
    invalidate()
  })
  for(const name of ['pointerup','pointercancel','lostpointercapture'])room.addEventListener(name,e=>{
    // Touch starts with implicit capture on the canvas. Transferring it
    // to #scene emits a bubbling loss from that child, mid-gesture.
    if(name==='lostpointercapture'&&e.target!==room)return
    if(turn?.id===e.pointerId)turn=null
  })
  return {mode,view,stop,face,follow,get driving(){return on&&!!(turn?.dragging||trail||aim||keys.size||side||forward||horizontal||vertical)},
    get following(){return !!trail},get active(){return on},get index(){return number},
    get points(){return area.points},get pose(){return [x,z,angle,elevation]}}
}
