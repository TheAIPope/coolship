// First-person search, the moving trolley, then the transfer. The stone
// floor, the route and all tap targets share this one set of coordinates.
import * as T from 'three'
import {row,lane,rescueModel} from './rescue-model.js'

const {sin,cos,atan2,min,max,hypot,abs}=Math
const clamp=T.MathUtils.clamp
const ease=t=>t*t*(3-2*t)
const mix=(a,b,t)=>a+(b-a)*t
const rotate=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t
const start={x:0,y:1.62,z:10.27,pitch:-.084,yaw:0}
const cameraAt=(x,y,z,tx,ty,tz)=>({x,y,z,yaw:atan2(x-tx,z-tz),pitch:atan2(ty-y,hypot(x-tx,z-tz))})
function inspect(i){
  const x=row(i)
  return cameraAt(x+(i<2?.79:-.79),1.59,2.247,x,1.32,0)
}
function behind(x,z,i,saved){
  if(saved)return cameraAt(x-.74,1.52,3.18,x,1.32,.52)
  const Z=min(6.52,z+3.19),off=clamp((row(i)-x)*.095,-.6,.6)
  const y=z>4.07?2.06+.56*(z-4.07):2.06
  const tx=x-off*.59
  return cameraAt(tx,y,Z,x+off,.904,max(.68,z-1.43))
}
const board=g=>g.mode==='roll'||g.mode==='share'||g.mode==='result'
function furniture(g){
  const obstacles=[[-6.64,6.55,-1.476,10.83],[1.476,6.55,6.64,10.83],[.985,7.84,6.62,10.83]]
  for(const i of [...g.blocks,g.cart]){
    const x=row(i),z=lane(i),d=i===g.cart?.91:.704
    obstacles.push([x-.823,z-d,x+.823,z+d])
  }
  return obstacles
}
function open(x,z,obs){
  return x>=-5.82&&x<=5.82&&z>=.68&&z<=10.58&&
    !obs.some(b=>x>b[0]&&x<b[2]&&z>b[1]&&z<b[3])
}
// Plan an assisted walk around the same obstructions the joystick meets.
// Just the corners of each obstacle are needed in the visibility graph.
function walk(a,b,obs){
  const pts=[a,b],distance=[0],prev=[],seen=new Set()
  function clear(a,b){
    const n=Math.ceil(hypot(a.x-b.x,a.z-b.z)*13)
    for(let j=1;j<n;j++)if(!open(mix(a.x,b.x,j/n),mix(a.z,b.z,j/n),obs))return false
    return true
  }
  if(clear(a,b))return [a,b]
  for(const o of obs)for(const x of [o[0]-.062,o[2]+.062])for(const z of [o[1]-.062,o[3]+.062])
    if(open(x,z,obs))pts.push({x,z})
  for(;;){
    let i=-1,best=Infinity
    for(let j=0;j<pts.length;j++)if(!seen.has(j)&&distance[j]<best){best=distance[j];i=j}
    if(i===1)break
    if(i===-1)return [a,b]
    const u=pts[i]
    seen.add(i)
    for(let j=1;j<pts.length;j++){
      const v=pts[j],d=best+hypot(u.x-v.x,u.z-v.z)
      if(!seen.has(j)&&!(d>=distance[j])&&clear(u,v)){
        distance[j]=d;prev[j]=i
      }
    }
  }
  const path=[b]
  for(let j=1;j;)path.unshift(pts[j=prev[j]])
  return path
}

export function rescueStage(canvas,{moving,onSelect}){
  const gl=!document.body.classList.contains('fallback')&&canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'})
  const real=!!gl
  const renderer=real&&new T.WebGLRenderer({canvas,context:gl})
  const camera=new T.PerspectiveCamera(66,1,.045,36)
  camera.rotation.order='YXZ'
  let request,last=0,disposed=false,w=0,h=0,g,obstacles=[],pad,thumb,touch,stick
  let journey,pose={...start},trolley,rolling,stillUntil=0,phase=0,savedAt=-1e5
  const keys=new Set(),ray=new T.Raycaster(),uv=new T.Vector2()
  const active=()=>!disposed&&canvas.isConnected&&!canvas.parentElement.inert&&!canvas.inert
  const move=()=>moving?.()!==false
  const ask=()=>{if(!disposed&&!request&&g)request=requestAnimationFrame(update)}
  const room=real?rescueModel(ask):fallback(canvas,ask)
  const pathTo=(to,fast=false)=>{
    if(!real||fast||!move()){
      pose=to;journey=null
    }else{
      const path=board(g)?[pose,to]:walk(pose,to,obstacles)
      const lengths=[0]
      for(let j=1;j<path.length;j++)lengths.push(lengths[j-1]+hypot(path[j].x-path[j-1].x,path[j].z-path[j-1].z))
      const length=lengths.at(-1)
      journey={path,length,lengths,to,from:pose,began:performance.now(),ms:min(1330,375+117*length)}
    }
    wake()
  }
  function focus(i){
    if(!g||disposed||board(g)||!Number.isInteger(i)||i< -1||i>3)return
    pathTo(i<0?{...start}:inspect(i))
  }
  function wake(){
    stillUntil=performance.now()+(move()?(g?.saved?1660:1750):0)
    ask()
  }
  function draw(view){
    if(disposed)return
    const next={x:row(view.cart),z:lane(view.cart)},old=g
    g={...view,blocks:[...view.blocks]}
    obstacles=furniture(g)
    if(!old||old.mode!==g.mode||!active())release()
    if(!old||!board(g)||!move()||g.saved){trolley=next;rolling=null}
    if(g.saved&&!old?.saved)savedAt=performance.now()
    if(board(g)){
      if(old&&board(old)&&old.cart!==g.cart&&move()&&!g.saved){
        journey=null
        rolling={from:trolley,to:next,began:performance.now(),ms:480}
      }else if(!old||!board(old)||old.saved!==g.saved||old.mode!==g.mode||old.cart!==g.cart){
        rolling=null;trolley=next
        pathTo(behind(next.x,next.z,g.leak,g.saved),!old||!board(old))
      }
    }else if(!old||board(old)||old.numbers.join()!==g.numbers.join()){
      pathTo(g.selected>=0?inspect(g.selected):{...start},true)
    }else if(g.selected!==old.selected&&g.selected>=0||old.mode!==g.mode&&g.mode==='plan'){
      focus(g.selected>=0?g.selected:g.leak)
    }else if(g.selected<0&&old.selected>=0)focus(-1)
    if(pad)pad.hidden=board(g)
    if(pad)pad.style.display=board(g)?'none':'grid'
    fit()
    wake()
  }
  function fit(){
    if(disposed)return
    const b=canvas.getBoundingClientRect(),width=Math.round(b.width),height=Math.round(b.height)
    if(!width||!height)return
    if(width!==w||height!==h){
      w=width;h=height
      const d=min(real?1.72:2,window.devicePixelRatio||1,1320/max(w,h))
      if(real)renderer.setSize(Math.round(w*d),Math.round(h*d),false)
      else room.resize(w,h,d)
    }
    camera.aspect=w/h
    camera.fov=2*Math.atan(max(.64,(g&&board(g)?.75:.601)/camera.aspect))*180/Math.PI
    camera.updateProjectionMatrix()
    ask()
  }
  function follow(t){
    if(rolling){
      const {from,to,began,ms}=rolling,q=move()?clamp((t-began)/ms,0,1):1
      trolley={x:mix(from.x,to.x,ease(q)),z:mix(from.z,to.z,ease(q))}
      pose=behind(trolley.x,trolley.z,g.leak,g.saved)
      if(q>=1)rolling=null
      else ask()
    }else if(journey){
      const {path,lengths,length,to,from,began,ms}=journey,q=move()?clamp((t-began)/ms,0,1):1
      if(q===1){pose=to;journey=null;return}
      const k=ease(q),d=k*length
      let j=1
      while(j<path.length-1&&lengths[j]<d)j++
      const a=path[j-1],b=path[j],p=(d-lengths[j-1])/max(.0001,lengths[j]-lengths[j-1])
      pose={x:mix(a.x,b.x,p),z:mix(a.z,b.z,p),y:mix(from.y,to.y,k)+.017*sin(7*d)*sin(q*Math.PI),
        yaw:rotate(from.yaw,to.yaw,k),pitch:mix(from.pitch,to.pitch,k)}
      ask()
    }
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
    if((side||fore||yaw)&&!board(g)){
      journey=null
      pose.yaw+=yaw*dt*2
      const f=dt*2.82/max(1,hypot(side,fore))
      const x=pose.x+f*(cos(pose.yaw)*side-sin(pose.yaw)*fore)
      const z=pose.z-f*(cos(pose.yaw)*fore+sin(pose.yaw)*side)
      if(open(x,pose.z,obstacles))pose.x=x
      if(open(pose.x,z,obstacles))pose.z=z
      ask()
    }else follow(t)
    camera.position.set(pose.x,pose.y,pose.z)
    camera.rotation.set(pose.pitch,pose.yaw,0)
    camera.updateMatrixWorld()
    if(t<stillUntil&&move()&&active()){
      phase+=dt
      ask()
    }
    if(real){
      room.frame(g,phase,camera,trolley.x,trolley.z,move()?(t-savedAt)/1000:10)
      renderer.render(room.scene,camera)
    }else room.draw(g,trolley,phase)
  }
  function locate(x,y){
    const b=canvas.getBoundingClientRect()
    uv.set((x-b.left)*2/b.width-1,1-(y-b.top)*2/b.height)
    if(!real)return room.locate(uv)
    ray.setFromCamera(uv,camera)
    const r=ray.ray,p=r.origin,d=r.direction
    if(d.z<-.002){
      const u=-p.z/d.z,X=p.x+u*d.x,Y=p.y+u*d.y
      const i=Math.round(X/2.87+1.5)
      if(i>=0&&i<4&&hypot(X-row(i),Y-1.54)<1.355)return i
    }
    if(d.y<-.012){
      const u=-p.y/d.y,X=p.x+u*d.x,Z=p.z+u*d.z
      if(Z<.72&&Z>=0&&abs(X)<5.72)return Math.round(X/2.87+1.5)
      if(open(X,Z,obstacles))return {x:X,z:Z}
    }
    return null
  }
  const oldAction=canvas.style.touchAction
  canvas.style.touchAction='none'
  const listeners=new AbortController()
  const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:listeners.signal})
  on(canvas,'pointerdown',e=>{
    if(!g||touch||!w||!active()||e.button!==0||board(g))return
    touch={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY}
    canvas.setPointerCapture(e.pointerId)
    wake()
  })
  on(canvas,'pointermove',e=>{
    if(!g||!w||!active()||board(g))return
    if(!touch){
      if(e.pointerType==='mouse')canvas.style.cursor=typeof locate(e.clientX,e.clientY)==='number'?'pointer':'grab'
      return
    }
    if(e.pointerId!==touch.id)return
    if(hypot(e.clientX-touch.sx,e.clientY-touch.sy)>9)touch.drag=true
    if(real&&touch.drag){
      journey=null
      pose.yaw+=(e.clientX-touch.x)*2.71/max(w,h)
      pose.pitch=clamp(pose.pitch+(e.clientY-touch.y)*2.31/max(w,h),-1.34,1.19)
      ask()
    }
    touch.x=e.clientX;touch.y=e.clientY
  })
  for(const kind of ['pointerup','pointercancel','lostpointercapture'])on(canvas,kind,e=>{
    if(!touch||touch.id!==e.pointerId)return
    const clicked=kind==='pointerup'&&!touch.drag&&active()&&!board(g)
    touch=null
    if(clicked){
      const choice=locate(e.clientX,e.clientY)
      if(typeof choice==='number'){
        focus(choice)
        onSelect(choice)
      }else if(choice)pathTo({...pose,...choice,pitch:-.146})
    }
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
    pad.className='rc-pad'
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
      if(stick||!active()||board(g))return
      stick={id:e.pointerId}
      pad.setPointerCapture(e.pointerId)
      steer(e)
    })
    on(pad,'pointermove',steer)
    for(const type of ['pointerup','pointercancel','lostpointercapture'])on(pad,type,e=>{
      if(e.pointerId===stick?.id){stick=null;thumb.style.translate='0 0'}
    })
    on(window,'keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||!canvas.clientWidth||!active()||board(g)||e.target.matches?.('input,textarea,select'))return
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
    room.dispose()
    if(real){
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
  return {real,draw,focus,dispose,get position(){return {...pose}}}
}

// Orthographic atlas baked from the same models. The Y/Z projection is
// shared with rescue-bake.mjs. Keep the stateful cask faces and cart live.
function fallback(canvas,ask){
  const c=canvas.getContext('2d'),art=new Image()
  art.onload=ask
  art.src=window.CELLAR_ASSETS?.['materials/rescue.webp']||'materials/rescue.webp'
  let w,h,s=1,sy=1,ox=0,oy=0
  const X=x=>720+x*120
  function resize(width,height,r){
    w=width;h=height
    canvas.width=Math.round(w*r);canvas.height=Math.round(h*r)
    c.setTransform(r,0,0,r,0,0)
  }
  function locate(axis){
    const x=((axis.x+1)*w/2-ox)/s,y=((1-axis.y)*h/2-oy)/sy
    const i=Math.round((x-720)/344.4+1.5)
    return i>=0&&i<=3&&hypot(x-X(row(i)),(y-316)*1.14)<177?i:null
  }
  function draw(g,p,t){
    const selected=g.selected
    const close=g.mode==='plan'||g.saved
    const target=close?row(g.leak):0
    s=close?min(w/557,h/528):min(w/1392,h/730)
    ox=w*.5-X(target)*s
    sy=min(s*1.242,h/780)
    if(close)sy=s
    oy=h*.5-(close?(g.saved?388:339):505)*sy
    c.fillStyle='#180f0a';c.fillRect(0,0,w,h)
    c.save();c.translate(ox,oy);c.scale(s,sy)
    if(art.naturalWidth){
      // Continue the tiling and pull the ceiling timbers into the
      // foreground in a tall portrait viewport.
      if(oy>0){
        for(let top=-144;top>-oy/sy-144;top-=144)c.drawImage(art,0,514,1440,144,0,top,1440,144)
        for(let i=-2;i<=2;i++){
          c.beginPath()
          c.moveTo(720+i*294-21,30);c.lineTo(720+i*516-46,-620)
          c.lineTo(720+i*516+46,-620);c.lineTo(720+i*294+21,30)
          c.fillStyle='#25150f';c.fill();c.strokeStyle='#674527';c.stroke()
        }
      }
      for(let j=0;944+j*12<(h-oy)/sy;j++){
        const v=944+j*12,k=1+.009*j
        c.drawImage(art,0,506+j%17*12,1440,12,720-720*k,v,1440*k,13)
      }
      c.drawImage(art,0,0,1440,944,0,0,1440,944)
      c.fillStyle='#1a0b04'
      c.fillRect(0,-16,1440,46);c.fillRect(0,935,1440,6)
      c.fillStyle='#583220';c.fillRect(0,-14,1440,24)
      c.fillStyle='#895e36';c.fillRect(0,8,1440,3)
      for(const x of [376,1064]){
        const glow=c.createRadialGradient(x,83,4,x,83,141)
        glow.addColorStop(0,'#ffce78b5');glow.addColorStop(1,'#ffc15900')
        c.fillStyle=glow;c.fillRect(x-142,-58,284,284)
        c.beginPath();c.arc(x,86,11,0,2*Math.PI);c.fillStyle='#ffecb8';c.fill()
        c.fillStyle='#1a0e05';c.fillRect(x-2,0,4,69)
        c.beginPath();c.moveTo(x-8,64);c.lineTo(x+8,64);c.lineTo(x+29,82);c.lineTo(x-29,82);c.fill()
      }
    }
    c.lineWidth=3;c.textAlign='center';c.lineCap='round'
    const ellipse=(x,y,w,h,color)=>{
      c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI)
      if(color){c.fillStyle=color;c.fill()}
      else c.stroke()
    }
    for(let i=0;i<4;i++){
      const x=X(row(i)),wet=i===g.leak,side=i===g.other
      c.shadowColor='#120907';c.shadowBlur=5
      c.fillStyle=selected===i?'#ffcd68':'#fff1d9'
      c.font='500 65px Caveat,cursive'
      c.fillText(g.numbers[i],x,280)
      c.shadowBlur=0
      if(!wet&&!side)continue
      if(wet){
        const tint=c.createLinearGradient(x,477,720,901)
        for(const [stop,color] of [[0,'#fcdaa466'],[.22,'#d978358c'],[.46,'#6c492941'],[.8,'#e3bba259'],[1,'#ffbc7b1c']])tint.addColorStop(stop,color)
        c.fillStyle=tint;c.lineWidth=1.5;c.strokeStyle='#ffe9b564'
        for(let n=0;n<6;n++){
          const f=n/6
          const cx=x*(1-f)+720*f+23*sin(17*f),cy=481+f*455
          c.beginPath()
          for(let k=0;k<=108;k++){
            const a=2*Math.PI*k/108
            const r=1+.14*sin(6*a+n)+.07*sin(a*13)+.11*cos(4*a)+.047*sin(45*a+n)
            const v=(n===0?23:34)*sin(a)*r
            c.lineTo(cx+cos(a)*r*(52+g.wet*21+14*cos(n*2))+v*(720-x)/470,cy+v)
          }
          c.fill();c.stroke()
        }
      }
      if(side&&g.patched){
        c.fillStyle='#ce935c';c.fillRect(x-39,398,78,22)
        ellipse(x-26,410,4,4,'#4e321b');ellipse(x+26,410,4,4,'#4e321b')
      }
      if(wet?g.saved:g.patched)continue
      ellipse(x,476,wet?56:31,wet?19:12,'#efba6a91')
      c.strokeStyle='#ffd788';c.lineWidth=wet?6:3
      c.beginPath();c.moveTo(x,415);c.lineTo(x,wet?475:428);c.stroke()
      ellipse(x,424+51*(t%.41/.41)**2,5,9,'#fff4c8')
      const r=t%.7/.7
      c.strokeStyle='#ffcd7a';c.lineWidth=2;ellipse(x,477,50*r,16*r)
    }
    const objects=g.blocks.map(i=>({x:row(i),z:lane(i),sx:0}))
    objects.push({...p,sx:224})
    for(const {x,z,sx} of objects.sort((a,b)=>a.z-b.z)){
      const u=X(x),v=460+z*72
      c.shadowColor='#100600bf';c.shadowBlur=7;ellipse(u,v,78,41,'#1106007d');c.shadowBlur=0
      if(art.naturalWidth){
        if(sx)c.drawImage(art,sx,944,224,224,u-135,v-182,270,270)
        else c.drawImage(art,sx,944,224,224,u-112,v-153,224,224)
      }
      if(sx&&g.saved){
        c.strokeStyle='#db6129';c.lineWidth=10
        c.beginPath();c.moveTo(u-39,401);c.bezierCurveTo(u-103,436,u-103,492,u-84,516);c.bezierCurveTo(u-70,396,u-22,394,u,v-111);c.stroke()
        c.fillStyle='#1d140a';c.fillRect(u-28,v-59,56,29)
        c.fillStyle='#fff6d3';c.font='500 26px Caveat,cursive';c.fillText('№ '+g.numbers[g.leak],u,v-36)
      }
    }
    for(const z of [0,944]){
      if(!close&&oy>0){
        const top=-oy/sy-1,bottom=(h-oy)/sy+1
        const fade=c.createLinearGradient(0,z?bottom:top,0,z?808:211)
        fade.addColorStop(0,'#140b06dc');fade.addColorStop(.55,'#140b069e');fade.addColorStop(1,'#190f0800')
        c.fillStyle=fade;c.fillRect(0,z?808:top,1440,z?bottom-808:211-top)
        continue
      }
      const wash=c.createLinearGradient(0,z,0,z?852:126)
      wash.addColorStop(0,'#180f0a');wash.addColorStop(1,'#180f0a00')
      c.fillStyle=wash;c.fillRect(0,z?852:0,1440,126)
    }
    c.restore()
  }
  return {resize,draw,locate,dispose(){art.onload=null}}
}
