// The threshold is open. Position, lighting and geometry stay in the same
// coordinate system during free walks, the assisted walk and table service.
import * as T from 'three'
import {feastYard,yardStart,doorStep,caseAt,tableEnd} from './feast-yard.js'
import {feastPour} from './feast-pour.js'
const {sin,cos,atan2,min,max,hypot,abs,PI}=Math
const clamp=T.MathUtils.clamp
const v=(x,y,z)=>new T.Vector3(x,y,z)
const ease=x=>x*x*(3-2*x)
const mix=(a,b,t)=>a+(b-a)*t
const rotate=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t
const free=(x,z)=>z<6.89&&z>-3.015&&abs(x)<3.12&&
  (abs(z)>.56||abs(x)<.64)&&hypot(x-caseAt[0],z-caseAt[2])>.773&&
  hypot(x-2.58,z-2.38)>.6&&hypot(x+3.01,z-2.82)>.65
const atTable=g=>g.mode!=='yard'&&g.mode!=='carry'
const outdoors=g=>!atTable(g)

// Direct if clear. Otherwise find a path around oak and doorposts, shorten
// it with line-of-sight, and interpolate continuously through the doorway.
function line(a,b){
  const n=Math.ceil(32*hypot(a.x-b.x,a.z-b.z))
  for(let j=1;j<=n;j++)if(!free(mix(a.x,b.x,j/n),mix(a.z,b.z,j/n)))return false
  return true
}
export function walkRoute(a,b){
  if(line(a,b))return [b]
  const frontier=[a],prev=new Map([[a,null]]),seen=new Set()
  for(const p of frontier){
    if(line(p,b)){
      const route=[b]
      for(let q=p;q&&q!==a;q=prev.get(q))route.unshift(q)
      let from=a
      const clean=[]
      while(route.length){
        let k=route.length-1
        while(k>0&&!line(from,route[k]))k--
        from=route[k]
        clean.push(from);route.splice(0,k+1)
      }
      return clean
    }
    for(const dz of [-1,0,1])for(const dx of [-1,0,1]){
      const q={x:Math.round(p.x*4+dx)/4,z:Math.round(p.z*4+dz)/4}
      const key=1000*q.z+q.x
      if(seen.has(key)||!line(p,q)||!free(q.x,q.z))continue
      seen.add(key);prev.set(q,p);frontier.push(q)
    }
  }
  return []
}
export function feastStage(canvas,{moving,onTake,onArrive,onPour,onBottle}){
  const gl=!document.body.classList.contains('fallback')&&canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'})
  const real=!!gl
  const renderer=real&&new T.WebGLRenderer({canvas,context:gl})
  const camera=new T.PerspectiveCamera(66,1,.029,90)
  camera.rotation.order='YXZ'
  let request,last=0,disposed=false,w=0,h=0,g,pad,thumb,touch,stick,density
  let journey,aim,pose={...yardStart}
  const keys=new Set(),ray=new T.Raycaster()
  const active=()=>!disposed&&canvas.isConnected&&!canvas.parentElement.inert&&!canvas.inert&&!g?.paused
  const move=()=>moving?.()!==false
  const ask=()=>{if(!disposed&&!request&&g)request=requestAnimationFrame(update)}
  const room=real?feastYard(ask):fallback(canvas,ask)
  const pour=feastPour({real,canvas,moving,ask})
  if(real){pour.group.position.set(0,.82,-4);room.scene.add(pour.group)}
  const fov=()=>2*Math.atan(max(.55,.68/camera.aspect))*180/PI
  const dining=()=>{
    const p=pour.pose(camera.aspect)
    return {...p,y:p.y+.82,z:p.z-4}
  }
  function travel(steps,finish,ms){
    if(!steps.length)return
    aim=null
    const route=[pose,...steps]
    const lengths=[0]
    for(const [i,to] of steps.entries()){
      const p=route[i]
      lengths.push(lengths[i]+hypot(p.x-to.x,p.z-to.z,p.y-to.y))
    }
    const length=lengths.at(-1)
    if(!move()||length<.005){
      pose={...steps.at(-1)};journey=null
      finish?.();ask();return
    }
    journey={route,lengths,length,began:performance.now(),ms:ms||clamp(length*300,490,3340),finish}
    ask()
  }
  function navigate(target,finish){
    release()
    const path=walkRoute(pose,target)
    const steps=path.map((p,k)=>k===path.length-1?target:{...doorStep,...p})
    if(steps.length)travel(steps,finish)
  }
  function arrive(){
    journey=null
    if(g.mode==='carry'&&active())onArrive()
  }
  function walk(){
    if(!active()||g?.mode!=='carry')return
    if(journey?.finish===arrive)return
    if(!real)travel([doorStep,tableEnd],arrive,1080)
    else navigate(tableEnd,arrive)
  }
  function draw(view){
    if(disposed)return
    const old=g
    g=view
    if(!old||old.mode!==g.mode||!active())release()
    if(g.paused&&journey?.finish)journey=null
    if(pad)pad.style.display=outdoors(g)?'grid':'none'
    fit()
    if(atTable(g)){
      if(old?.mode==='carry'&&real)travel([dining()],null,612)
      else {pose=dining();journey=null}
    }else if(!old||atTable(old)||g.mode==='yard'&&old.mode!=='yard'){
      pose={...yardStart};journey=null
    }
    if(g.mode!=='carry')aim=null
    // On pickup glance back towards the open door. Pushing straight
    // ahead now clears the oak, jamb and table with no extra steering.
    else if(real&&old?.mode!=='carry'&&!journey&&pose.x===yardStart.x&&pose.z===yardStart.z&&pose.yaw===yardStart.yaw)
      aim=performance.now()
    ask()
  }
  function fit(){
    if(disposed)return
    const b=canvas.getBoundingClientRect(),width=Math.round(b.width),height=Math.round(b.height)
    if(!width||!height)return
    if(width!==w||height!==h){
      w=width;h=height
      density=min(real?1.57:2,window.devicePixelRatio||1,1170/max(w,h))
      if(real)renderer.setSize(Math.round(w*density),Math.round(h*density),false)
      else{canvas.width=Math.round(w*density);canvas.height=Math.round(h*density)}
    }
    camera.aspect=w/h
    if(g&&atTable(g)){
      if(journey&&!journey.finish)journey.route[journey.route.length-1]=dining()
      else if(!journey)pose=dining()
    }
    ask()
  }
  function follow(t){
    if(!journey)return
    const {route,lengths,length,began,ms,finish}=journey
    const q=move()?clamp((t-began)/ms,0,1):1
    if(q===1){
      pose={...route.at(-1)};journey=null;finish?.();return
    }
    const dist=ease(q)*length
    let i=1
    while(i<route.length-1&&lengths[i]<dist)i++
    const to=route[i],from=route[i-1],k=(dist-lengths[i-1])/max(.0001,lengths[i]-lengths[i-1])
    pose={x:mix(from.x,to.x,k),z:mix(from.z,to.z,k),y:mix(from.y,to.y,k)+.014*sin(2.6*PI*dist)*sin(q*PI),
      pitch:mix(from.pitch,to.pitch,k),yaw:rotate(from.yaw,to.yaw,k)}
    if(to.fov)pose.fov=mix(from.fov||fov(),to.fov,k)
    ask()
  }
  function update(t){
    request=0
    if(!w||!h||document.hidden||disposed||!canvas.isConnected||!g)return
    const dt=clamp((t-last)*.001,.001,.068)
    last=t
    const key=k=>Number(keys.has(k))
    const side=key('KeyD')-key('KeyA')+(stick?.x||0)
    const fore=key('KeyW')-key('KeyS')+key('ArrowUp')-key('ArrowDown')-(stick?.y||0)
    const yaw=key('ArrowLeft')-key('ArrowRight')
    const manual=outdoors(g)&&active()&&(side||fore||yaw)
    if(aim!=null){
      const progress=move()&&!manual?clamp((t-aim)/410,0,1):1
      pose.yaw=mix(yardStart.yaw,.033,ease(progress))
      if(progress===1)aim=null
      else ask()
    }
    if(manual){
      journey=null
      pose.yaw+=yaw*dt*2
      const f=dt*2.83/max(1,hypot(side,fore))
      const x=pose.x+f*(cos(pose.yaw)*side-sin(pose.yaw)*fore)
      const z=pose.z-f*(cos(pose.yaw)*fore+sin(pose.yaw)*side)
      if(free(x,pose.z))pose.x=x
      if(free(pose.x,z))pose.z=z
      if(g.mode==='carry'&&pose.z<-2.03&&abs(pose.x)<1.49)arrive()
      ask()
    }else follow(t)
    camera.position.set(pose.x,pose.y,pose.z)
    camera.rotation.set(pose.pitch,pose.yaw,0)
    camera.fov=pose.fov||fov()
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    if(real){
      pour.draw(g,t)
      room.frame(g,camera,g.mode==='carry',manual||journey)
      renderer.render(room.scene,camera)
    }else{
      const c=room.draw(g,pose,density,w,h)
      if(atTable(g))pour.draw(g,t,c,w,h)
    }
  }
  function locate(x,y){
    if(atTable(g))return pour.locate(x,y,camera)
    const b=canvas.getBoundingClientRect(),u=x-b.left,j=y-b.top
    if(!real)return room.locate(u,j,g)
    ray.setFromCamera({x:2*u/b.width-1,y:1-2*j/b.height},camera)
    const {origin:p,direction:d}=ray.ray
    if(g.mode==='yard'&&p.z>.13&&
      ray.ray.intersectsBox(new T.Box3(v(-1.697,.023,2.935),v(-.335,1.791,4.079))))return 'case'
    if(p.z>0&&d.z<-.002){
      const dist=-p.z/d.z
      const dx=p.x+d.x*dist,dy=p.y+d.y*dist
      if(abs(dx)<1.47&&dy>=0&&dy<3.4)return 'door'
    }
    if(p.z<=.51&&ray.ray.intersectsBox(new T.Box3(v(-1.64,.04,-4.85),v(1.64,1.99,-3.21))))return 'door'
    if(d.y<-.02){
      const u=-p.y/d.y,X=p.x+u*d.x,Z=p.z+u*d.z
      if(free(X,Z))return {...pose,x:X,z:Z}
    }
    return null
  }
  const oldAction=canvas.style.touchAction
  canvas.style.touchAction='none'
  const listeners=new AbortController()
  const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:listeners.signal})
  on(canvas,'pointerdown',e=>{
    if(!g||touch||!w||!active()||e.button!==0)return
    touch={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,mode:g.mode}
    canvas.setPointerCapture(e.pointerId)
  })
  on(canvas,'pointermove',e=>{
    if(!g||!w||!active())return
    if(!touch){
      if(e.pointerType==='mouse'){
        const t=locate(e.clientX,e.clientY)
        canvas.style.cursor=t!=null&&t!==-1?'pointer':outdoors(g)?'grab':'auto'
      }
      return
    }
    if(e.pointerId!==touch.id)return
    if(hypot(e.clientX-touch.sx,e.clientY-touch.sy)>9)touch.drag=true
    if(real&&touch.drag&&outdoors(g)){
      aim=null
      journey=null
      pose.yaw+=(e.clientX-touch.x)*2.72/max(w,h)
      pose.pitch=clamp(pose.pitch+(e.clientY-touch.y)*2.4/max(w,h),-1.34,1.19)
      ask()
    }
    touch.x=e.clientX;touch.y=e.clientY
  })
  for(const kind of ['pointerup','pointercancel','lostpointercapture'])on(canvas,kind,e=>{
    if(!touch||touch.id!==e.pointerId)return
    const clicked=kind==='pointerup'&&active()&&!touch.drag&&g.mode===touch.mode
    touch=null
    if(!clicked)return
    const option=locate(e.clientX,e.clientY)
    if(atTable(g)){
      if(option>=0&&option<3)onPour(option)
      else if(option===3||option===4)onBottle?.(option-3)
    }else if(option==='case')onTake()
    else if(option==='door'){
      if(g.mode==='carry')walk()
      else if(real)navigate(yardStart)
    }else if(option)navigate(option)
  })
  function release(){
    keys.clear()
    stick=touch=null
    if(thumb)thumb.style.translate='0 0'
  }
  on(window,'blur',release)
  on(document,'visibilitychange',()=>{release();ask()})
  on(canvas,'webglcontextrestored',ask)
  const resize=new ResizeObserver(fit)
  resize.observe(canvas)
  if(real){
    pad=document.createElement('div')
    pad.className='fe-pad'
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
      if(stick||!active()||!g||atTable(g))return
      stick={id:e.pointerId}
      pad.setPointerCapture(e.pointerId)
      steer(e)
    })
    on(pad,'pointermove',steer)
    for(const type of ['pointerup','pointercancel','lostpointercapture'])on(pad,type,e=>{
      if(e.pointerId===stick?.id){stick=null;thumb.style.translate='0 0'}
    })
    on(window,'keydown',e=>{
      if(!g||atTable(g)||e.altKey||e.ctrlKey||e.metaKey||!canvas.clientWidth||!active()||e.target.matches?.('input,textarea,select'))return
      if(!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return
      e.preventDefault()
      keys.add(e.code)
      ask()
    })
    on(window,'keyup',e=>keys.delete(e.code))
  }
  function dispose(){
    disposed=true
    listeners.abort()
    resize.disconnect()
    cancelAnimationFrame(request)
    canvas.style.touchAction=oldAction
    pad?.remove()
    pour.dispose()
    room.dispose()
    if(real){
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
  return {real,draw,walk,dispose,get position(){return {...pose}}}
}

// The same model baked at the gate, threshold and end of the table. Direct
// taps and the assistance button remain available without WebGL.
function fallback(canvas,ask){
  const c=canvas.getContext('2d'),img=new Image()
  img.onload=ask
  img.src=window.CELLAR_ASSETS?.['materials/feast.webp']||'materials/feast.webp'
  let cx=0,cy=0,k=1
  return {
    locate(u,v,g){
      const x=640+(u-cx)/k,y=690+(v-cy)/k
      if(g.mode==='yard'&&x<636&&y>493&&y<1173)return 'case'
      if(g.mode==='carry')return 'door'
      return null
    },
    draw(g,pose,d,w,h){
      cx=w/2;cy=h/2
      k=max(w/1280,h/1380,min(w/932,h/752))
      c.setTransform(d,0,0,d,0,0)
      c.fillStyle='#5c361c';c.fillRect(0,0,w,h)
      if(!img.naturalWidth)return c
      const draw=(i,alpha)=>{
        c.globalAlpha=alpha
        c.drawImage(img,1280*(i%2),1380*Math.floor(i/2),1280,1380,-640,-690,1280,1380)
        c.globalAlpha=1
      }
      const yard=i=>{
        draw(i,1)
        c.save()
        c.translate(-272,262);c.rotate(-.072)
        c.textAlign='center';c.fillStyle='#fff5d9';c.font='500 122px Caveat,Georgia,serif'
        c.shadowColor='#241409';c.shadowBlur=4
        c.fillText(g.number||'',0,g.mark?2:43,224)
        if(g.mark?.length){
          c.beginPath()
          for(const [x,y] of g.mark)c.lineTo(-56+114*x,19+83*y)
          c.strokeStyle='#fff5d9';c.lineWidth=9;c.lineJoin=c.lineCap='round';c.stroke()
        }
        c.restore()
      }
      c.save();c.translate(cx,cy);c.scale(k,k)
      if(g.mode==='yard')yard(0)
      else if(pose.z>doorStep.z){
        yard(1)
        draw(2,ease(clamp((yardStart.z-pose.z)/(yardStart.z-doorStep.z),0,1)))
      }else{
        draw(2,1)
        draw(3,ease(clamp((doorStep.z-pose.z)/(doorStep.z-tableEnd.z),0,1)))
      }
      c.restore()
      return c
    },
    dispose(){img.onload=null}
  }
}
