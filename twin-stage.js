// A short, continuous aisle. Tap a cask to walk up, drag to turn, move
// with the thumbstick or WASD. The idle room doesn't redraw.
import * as T from 'three'
import {row,height,twinModel} from './twin-model.js'
const {sin,cos,atan2,min,max,hypot,abs}=Math
const clamp=T.MathUtils.clamp
const ease=t=>t*t*(3-2*t)
const mix=(a,b,t)=>a+(b-a)*t
const rotate=(a,b,t)=>a+atan2(sin(b-a),cos(b-a))*t

const start={x:0,y:1.51,z:3.6,pitch:-.035,yaw:0}
const open=(x,z)=>abs(x)<4.18&&z>.64&&z<6.07
const inspect=(i,guest)=>i===guest?
  {x:row(i)*.75,y:1.33,z:2.08,pitch:-.339,yaw:row(i)*-.14}:
  {x:row(i)*.78,y:1.406,z:1.96,pitch:-.114,yaw:row(i)*-.116}
export function twinStage(canvas,{moving,onSelect},rack=null){
  const gl=!document.body.classList.contains('fallback')&&canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'})
  const real=!!gl
  const renderer=real&&new T.WebGLRenderer({canvas,context:gl})
  const camera=new T.PerspectiveCamera(66,1,.045,36)
  camera.rotation.order='YXZ'

  let request,last=0,disposed=false,w=0,h=0,g,pad,thumb,touch,stick
  let journey,pose={...start},fillAt=-10000
  const drawAt=[-10000,-10000]
  const keys=new Set(),ray=new T.Raycaster(),uv=new T.Vector2()
  const active=()=>!disposed&&canvas.isConnected&&!canvas.parentElement.inert&&!canvas.inert&&!g?.paused
  const move=()=>moving?.()!==false
  const ask=()=>{if(!disposed&&!request&&g)request=requestAnimationFrame(update)}
  const room=real?twinModel(ask,rack):(rack?.fallback||fallback)(canvas,ask)
  const approach=i=>rack?rack.pose(i,g):i<0?{...start}:inspect(i,g.guest)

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
    if(!g||disposed||i< -1||i>=g.numbers.length)return
    pathTo(approach(i))
  }
  function draw(view){
    if(disposed)return
    const old=g,t=performance.now()
    g=rack?view:{...view,sampled:[...view.sampled]}
    if(!old||old.mode!==g.mode||!active())release()
    if(!rack&&old&&!old.filled&&g.filled)fillAt=t
    if(!rack)for(let i=0;i<2;i++){
      if(old&&g.sampled[i]&&!old.sampled[i])drawAt[i]=t
    }
    if(!old||old.numbers.join()!==g.numbers.join()||(!g.filled&&old.filled)){
      pathTo(approach(g.selected),true)
    }else if(rack&&old.paused&&!g.paused&&(g.mode==='offer'||g.mode==='decide')){
      // After reading a tasting, bring the whole rack back into reach.
      // The fixed-camera fallback has no joystick to walk backwards.
      focus(-1)
    }else if(old.selected!==g.selected||g.mode!==old.mode||g.sold!==old.sold||g.guest!==old.guest){
      focus(g.selected)
    }
    fit()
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
    camera.fov=2*Math.atan(max(.454,(rack?.framing||.497)/camera.aspect))*180/Math.PI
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

    const fill=rack||!g.filled?0:move()?clamp((t-fillAt)/2200,0,1):1
    const tastes=rack?null:drawAt.map(at=>move()?clamp((t-at-230)/1230,0,1):1)
    if(!rack&&((g.filled&&fill<1)||tastes.some((v,i)=>v<1&&g.sampled[i]&&i!==g.guest)))ask()
    if(real){
      room.frame(g,t*.001,camera,fill,tastes)
      renderer.render(room.scene,camera)
    }else room.draw(g,camera,fill,tastes)
  }
  function locate(x,y){
    const b=canvas.getBoundingClientRect()
    uv.set((x-b.left)*2/b.width-1,1-(y-b.top)*2/b.height)
    if(!real)return room.locate(uv,g)
    ray.setFromCamera(uv,camera)
    const r=ray.ray,p=r.origin,d=r.direction
    if(rack){
      const i=rack.locate(p,d,g)
      if(i!=null)return i
    }else if(d.z<-.002){
      const u=-p.z/d.z,X=p.x+u*d.x,Y=p.y+u*d.y

      const i=X>0?1:0
      if(hypot(X-row(i),Y-height)<.852&&i!==g.sold&&i!==g.guest)return i
      // The reserve row lies further back. These casks can be inspected
      // without recording a tasting for either of this year's barrels.
      const uRear=(-1.07-p.z)/d.z,xRear=p.x+uRear*d.x
      if(abs(X)>1.73&&hypot(abs(xRear)-2.88,p.y+uRear*d.y-height)<.83){
        const sign=Math.sign(xRear)
        return {x:sign*2.59,y:1.406,z:1.09,pitch:-.095,yaw:-sign*.135}
      }
      if(g.guest>=0){
        // The guest barrel has gone to Jan. Tap the paper tag or the
        // glass he sent back. Both sit in front of the empty saddle.
        const a=(.31-p.z)/d.z
        if(Math.abs(p.x+a*d.x-row(g.guest))<.38&&Math.abs(p.y+a*d.y-.65)<.39)return g.guest
      }
    }
    if(d.y<-.012){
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
    touch={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY}
    canvas.setPointerCapture(e.pointerId)
    ask()
  })
  on(canvas,'pointermove',e=>{
    if(!g||!w||!active())return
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
    const clicked=kind==='pointerup'&&!touch.drag&&active()
    touch=null
    if(clicked){
      const choice=locate(e.clientX,e.clientY)
      if(typeof choice==='number'){
        focus(choice)
        onSelect(choice)
      }else if(choice)pathTo({...pose,pitch:-.146,...choice})
      else focus(-1)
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
    pad.className=rack?'rs-pad':'tw-pad'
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

// No WebGL. Use orthogonal cutouts from the same cellar, including empty
// saddles, samples and funnels. Reproject taps using the current crop.
function fallback(canvas,ask){
  const c=canvas.getContext('2d'),art=new Image()
  art.onload=ask
  art.src=window.CELLAR_ASSETS?.['materials/twins.webp']||'materials/twins.webp'
  document.fonts.load('500 80px Caveat').then(ask,()=>{})
  let cx=768,cy=864,k=1
  return {
    resize(w,h,d){canvas.width=w*d;canvas.height=h*d},
    locate(uv,g){
      const x=cx+uv.x*canvas.width/(2*k),y=cy-uv.y*canvas.height/(2*k)
      const i=x>768?1:0
      if(i===g.guest)return Math.abs(x-(i?1048:488))<135&&Math.abs(y-1096)<133?i:null
      return i!==g.sold&&hypot(x-(i?1022:514),y-899)<244?i:null
    },
    draw(g,cam,fill,tastes){
      const {width:w,height:h}=canvas
      const near=cam.position.z<2.1
      k=max(w/1536,h/1728,min(w/1024,h/904))*(near?1.73:1)
      cx=near?cam.position.x<0?514:1022:768
      cy=near?cam.rotation.x<-.2?1007:919:864
      c.setTransform(1,0,0,1,0,0)
      c.fillStyle='#231c16';c.fillRect(0,0,w,h)
      c.setTransform(k,0,0,k,w/2-cx*k,h/2-cy*k)
      const ready=!!art.naturalWidth
      if(ready)c.drawImage(art,0,0,1536,1728,0,0,1536,1728)
      if(ready&&fill<1)c.drawImage(art,1024,1728,512,432,512,288,512,432)
      for(let i=0;i<2;i++){
        const x=i?1022:514,y=899
        if(g.sold===i||g.guest===i){
          const row=(g.sold===i)===(i===0)?1728:2416
          if(ready)c.drawImage(art,512*i,row,512,544,256+i*512,640,512,544)
          if(i===g.guest&&g.sampled[i]){
            const gx=i?1028:508
            c.save()
            c.translate(gx,992)
            c.beginPath();c.ellipse(0,12,31,5,0,Math.PI,Math.PI*2)
            c.lineTo(21,81);c.quadraticCurveTo(0,88,-20,81);c.closePath();c.clip()
            c.drawImage(art,0,2272,128,144,-64,0,128,144)
            c.restore()
          }
          continue
        }
        if(!ready){
          c.beginPath();c.arc(x,y,209,0,Math.PI*2)
          c.fillStyle='#825433';c.fill()
        }
        if(fill>0&&fill<1){
          const d=min(1,fill*12,(1-fill)*12)
          c.fillStyle='#ffb13a';c.fillRect((i?980:556)-5*d,604,10*d,45*d)
        }
        c.save();c.translate(x,y)
        c.shadowColor='#36200b';c.shadowBlur=3
        c.font='500 117px Caveat, cursive';c.textAlign='center';c.fillStyle='#fff2ce'
        c.fillText(g.numbers[i],0,-67,248)
        if(g.marks[i]){
          c.beginPath()
          for(const [u,v] of g.marks[i])c.lineTo((u-.5)*134,23+v*82)
          c.lineWidth=9;c.lineJoin='round';c.lineCap='round';c.strokeStyle='#fff5de';c.stroke()
        }
        c.restore()
        if(ready&&g.sampled[i]){
          const q=tastes[i],gx=i?1028:508
          if(q<1){
            c.fillStyle='#ffc064';c.fillRect(gx-2,908,4,156)
          }
          c.drawImage(art,i*520,2272,128,144,gx-64,992,128,144)
        }
      }
    },
    dispose(){art.onload=null}
  }
}
