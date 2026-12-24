// A short, continuous orchard path. Tap a tree to walk up, drag to turn, move
// with the thumbstick or WASD. The idle room doesn't redraw.
import * as T from 'three'
import {groveModel,treeX} from './grove-model.js'
const {sin,cos,atan2,min,max,hypot,abs}=Math
const clamp=T.MathUtils.clamp
const ease=t=>t*t*(3-2*t)
const mix=(a,b,t)=>a+(b-a)*t
const rotate=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t

const start={x:0,y:1.57,z:5.35,pitch:-.044,yaw:0}
const open=(x,z)=>abs(x)<4.45&&z>-1.72&&z<7.98&&
  [-2.3,0,2.3].every(px=>hypot(x-px,z)>.44&&(abs(x-px)>.64||z<.09||z>1.38))&&
  hypot(x+1.14,z-1.37)>.86&&hypot(x-1.114,z-1.482)>.55
const inspect=i=>({x:treeX(i),y:1.56,z:1.575,pitch:.075,yaw:0})
export function groveStage(canvas,{moving,onSelect,onPick,onCask}){
  const gl=!document.body.classList.contains('fallback')&&canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'})
  const real=!!gl
  const renderer=real&&new T.WebGLRenderer({canvas,context:gl})
  const camera=new T.PerspectiveCamera(66,1,.027,110)
  camera.rotation.order='YXZ'

  let request,last=0,disposed=false,w=0,h=0,g,pad,thumb,touch,stick
  let journey,pose={...start},spring=null
  const bend=[0,0,0]
  const keys=new Set(),ray=new T.Raycaster(),uv=new T.Vector2()
  const active=()=>!disposed&&canvas.isConnected&&!canvas.parentElement.inert&&!canvas.inert
  const move=()=>moving?.()!==false
  const ask=()=>{if(!disposed&&!request&&g)request=requestAnimationFrame(update)}
  const room=real?groveModel(ask):fallback(canvas,ask)

  function pathTo(to,fast=false){
    if(!real||fast||!move()||Object.keys(to).every(k=>Math.abs(pose[k]-to[k])<.0001)){
      pose=to;journey=null
    }else{
      const ms=min(1150,388+95*hypot(to.x-pose.x,to.z-pose.z))
      journey={to,from:pose,began:performance.now(),ms}
    }
    ask()
  }
  function focus(i){
    if(!g||disposed||![-1,0,1,2].includes(i))return
    pathTo(i<0?{...start}:inspect(i))
  }
  function draw(view){
    if(disposed)return
    const old=g
    g={...view,picked:[...view.picked],stock:[...view.stock]}
    if(!old||old.mode!==g.mode||!active())release()
    if(!old||old.year!==g.year)pathTo(g.selected>=0?inspect(g.selected):{...start},true)
    else if(old.selected!==g.selected||g.mode!==old.mode)focus(g.selected)
    if(old&&old.year===g.year){
      const i=g.stock.findIndex((n,k)=>n<old.stock[k])
      if(i>=0&&move()&&g.mode==='pick'&&g.selected===i){
        spring={i,start:performance.now(),amount:max(bend[i],.138)}
      }
    }
    fit()
  }
  function fit(){
    if(disposed)return
    const b=canvas.getBoundingClientRect(),width=Math.round(b.width),height=Math.round(b.height)
    if(!width||!height)return
    if(width!==w||height!==h){
      w=width;h=height
      const d=min(real?1.60:2,window.devicePixelRatio||1,1180/max(w,h))
      if(real)renderer.setSize(Math.round(w*d),Math.round(h*d),false)
      else room.resize(w,h,d)
    }
    camera.aspect=w/h
    camera.fov=2*Math.atan(max(.57,.76/camera.aspect))*180/Math.PI
    camera.updateProjectionMatrix()
    ask()
  }

  function follow(t){
    if(!journey)return
    const {to,from,began,ms}=journey,q=move()?clamp((t-began)/ms,0,1):1
    if(q===1){pose=to;journey=null;return}
    const k=ease(q)
    pose={x:mix(from.x,to.x,k),z:mix(from.z,to.z,k),y:mix(from.y,to.y,k)+.014*sin(4*q*Math.PI)*sin(q*Math.PI),
      yaw:rotate(from.yaw,to.yaw,k),pitch:mix(from.pitch,to.pitch,k)}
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
      if(open(x,pose.z))pose.x=x
      if(open(pose.x,z))pose.z=z
      ask()
    }else follow(t)
    camera.position.set(pose.x,pose.y,pose.z)
    camera.rotation.set(pose.pitch,pose.yaw,0)
    camera.updateMatrixWorld()

    if(spring){
      const {i,start,amount}=spring
      const ms=t-start
      bend[i]=ms>690?0:amount*cos(ms*.016)*Math.exp(-.0065*ms)
      if(ms>690)spring=null
      else ask()
    }
    if(real){
      room.frame(g,bend)
      renderer.render(room.scene,camera)
    }else room.draw(g,camera,bend)
  }
  function locate(x,y){
    const b=canvas.getBoundingClientRect()
    uv.set((x-b.left)*2/b.width-1,1-(y-b.top)*2/b.height)
    if(!real)return room.locate(uv,g)
    ray.setFromCamera(uv,camera)
    const {origin:p,direction:d}=ray.ray
    const props=[
      [new T.Vector3(-1.14,.49,1.37),new T.Vector3(.898,.94,1.03),'cask'],
      [new T.Vector3(1.114,.24,1.482),new T.Vector3(.70,.48,.7),'basket']
    ]
    for(const [position,size,prop] of props){
      if(ray.ray.intersectsBox(new T.Box3().setFromCenterAndSize(position,size)))
        return {prop}
    }
    if(d.z<-.003){
      // The canopy projects toward the player, the signs are on the trunks.
      for(const z of [1,.21]){
        const dist=(z-p.z)/d.z
        if(dist<0)continue
        const X=p.x+dist*d.x,Y=p.y+dist*d.y,i=clamp(Math.round(X/2.3)+1,0,2)
        const dx=abs(X-treeX(i))
        if(z===1&&dx<.575&&Y>1.18&&Y<2.09)return {i,pick:true}
        if(z!==1&&dx<1.054&&Y>.105&&Y<3.82)return {i}
      }
    }
    if(d.y<-.02){
      const u=-p.y/d.y,X=p.x+u*d.x,Z=p.z+u*d.z
      if(open(X,Z))return {x:X,z:Z}
    }
    return null
  }
  const oldAction=canvas.style.touchAction
  canvas.style.touchAction='none'
  const listeners=new AbortController()
  const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:listeners.signal})
  on(canvas,'pointerdown',e=>{
    if(!g||touch||!w||!active()||e.button!==0)return
    const pt=locate(e.clientX,e.clientY)
    const i=g.mode==='pick'&&pt?.pick&&pt.i===g.selected&&g.stock[pt.i]>0?pt.i:-1
    touch={i,id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY}
    canvas.setPointerCapture(e.pointerId)
    ask()
  })
  on(canvas,'pointermove',e=>{
    if(!g||!w||!active())return
    if(!touch){
      if(e.pointerType==='mouse')canvas.style.cursor=locate(e.clientX,e.clientY)?'pointer':'grab'
      return
    }
    if(e.pointerId!==touch.id)return
    if(hypot(e.clientX-touch.sx,e.clientY-touch.sy)>9)touch.drag=true
    if(touch.drag&&touch.i>=0){
      const dy=e.clientY-touch.sy,dx=e.clientX-touch.sx
      if(!touch.pull&&dy<.67*abs(dx))touch.i=-1
      else{
        touch.pull=true
        const amount=clamp(dy/min(128,h*.34),0,1)
        spring=null
        bend[touch.i]=amount*.227
        ask()
      }
    }
    if(real&&touch.drag&&touch.i<0){
      journey=null
      pose.yaw+=(e.clientX-touch.x)*2.71/max(w,h)
      pose.pitch=clamp(pose.pitch+(e.clientY-touch.y)*2.31/max(w,h),-1.34,1.19)
      ask()
    }
    touch.x=e.clientX;touch.y=e.clientY
  })
  for(const kind of ['pointerup','pointercancel','lostpointercapture'])on(canvas,kind,e=>{
    if(!touch||touch.id!==e.pointerId)return
    const clicked=kind==='pointerup'&&active()
    const {drag,i,pull}=touch
    touch=null
    if(pull){
      const harvest=clicked&&bend[i]>=.075
      spring={i,start:performance.now(),amount:bend[i]}
      ask()
      if(harvest)onPick(i)
    }else if(clicked&&!drag){
      const choice=locate(e.clientX,e.clientY)
      if(i>=0&&choice?.i===i){
        onPick(i)
      }else if(choice?.prop){
        if(choice.prop==='cask'&&onCask)return onCask()
        if(choice.prop==='cask')pathTo({x:-1.14,y:.71,z:2.684,pitch:-.26,yaw:0})
        else if(real)pathTo({x:1.114,y:.903,z:2.263,pitch:-.618,yaw:0})
        else onSelect(-1)
      }else if(choice?.i>=0){
        focus(choice.i)
        onSelect(choice.i)
      }else if(choice)pathTo({...pose,pitch:-.146,...choice})
      else{focus(-1);onSelect(-1)}
    }
  })
  function release(){
    if(touch?.pull)bend[touch.i]=0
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
    pad.className='gr-pad'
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

// Baked from the same three cameras. Reveal only unpicked bunches.
// The cutouts and ray targets share the same crop transform.
function fallback(canvas,ask){
  const c=canvas.getContext('2d'),art=new Image()
  art.onload=ask
  art.src=window.CELLAR_ASSETS?.['materials/grove.webp']||'materials/grove.webp'
  let cx=720,cy=816,k=1,close=-1
  return {
    resize(w,h,d){canvas.width=w*d;canvas.height=h*d},
    locate(uv,g){
      const x=cx+uv.x*canvas.width/(2*k),y=cy-uv.y*canvas.height/(2*k)
      if(close>=0)return y>281&&y<870?{i:close,pick:true}:null
      if(hypot(x-495,y-1000)<92)return {prop:'cask'}
      const i=clamp(Math.round((x-720)/320)+1,0,2)
      if(y<1028&&y>417)return {i}
      return null
    },
    draw(g,cam,bend){
      const {width:w,height:h}=canvas
      close=cam.position.z<2?g.selected:-1
      c.setTransform(1,0,0,1,0,0);c.fillStyle='#60512b';c.fillRect(0,0,w,h)
      if(!art.naturalWidth)return
      if(close>=0){
        const i=close
        k=max(w/720,h/1152);cx=360;cy=576
        c.setTransform(k,0,0,k,w/2-cx*k,h/2-cy*k)
        c.drawImage(art,720*i,1632,720,1152,0,0,720,1152)
        if(g.protected===i)c.drawImage(art,1440+224*i,1456,224,176,248,679,224,176)
        const pull=160*bend[i]
        for(const slot of [1,2,0]){
          if(g.stock[i]<=slot)continue
          c.drawImage(art,1440+240*slot,316*i,240,316,[240,85,395][slot],388,240,316+pull)
        }
        return
      }
      k=max(w/1440,h/1632,min(w/1060,h/700))
      cx=720;cy=816
      c.setTransform(k,0,0,k,w/2-cx*k,h/2-cy*k)
      c.drawImage(art,0,0,1440,1632,0,0,1440,1632)
      for(let i=0;i<3;i++){
        for(const j of [1,2,0])if(g.stock[i]>j)
          c.drawImage(art,1440+i*120,1120+j*112,120,112,289+i*371,705,120,112)
      }
      if(g.graft>=0){
        const x=739+306*(g.graft-1)-(g.graft===0?242:0)
        c.drawImage(art,1890,948,206,339,x,685,206,339)
      }
      if(g.protected>=0){
        const i=g.protected
        c.drawImage(art,1440+86*i,948,86,94,373+304*i,795,86,94)
      }
      if(g.picked.some(Boolean))c.drawImage(art,1710,948,167,168,842,940,167,168)
      c.fillStyle='#fff5d9'
      c.font='500 52px Caveat, Georgia, serif';c.textAlign='center'
      c.fillText(g.number||'',488,994,92)
      if(g.mark?.length){
        c.beginPath()
        for(const [u,w] of g.mark)c.lineTo(458+60*u,1003+46*w)
        c.strokeStyle='#fff5d9';c.lineWidth=4;c.lineJoin=c.lineCap='round';c.stroke()
      }
    },
    dispose(){art.onload=null}
  }
}
