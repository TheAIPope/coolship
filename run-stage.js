import * as T from 'three'
import {village} from './run-village.js'
import {deliveryVan,drawFlatVan} from './run-van.js'
import {nextStop} from './bottle-run.js'

export const junction={farm:[-3,3.25],inn:[-3,-2.68],cafe:[3,-2.68],jan:[3,3.25]}
const yaw={farm:2.02,inn:2.11,cafe:-2.12,jan:-1.97}
const high=Math.atan2(14,10),meters=.444
const {sin,cos,max,min,PI}=Math
const lines=[
  ['farm','inn',[-2.56,1.85],[-2.36,.21],[-2.56,-1.26]],
  ['inn','cafe',[-1.2,-2.38],[.42,-2.47],[1.87,-2.7]],
  ['cafe','jan',[2.71,-1.61],[2.23,.46],[2.42,1.9]],
  ['jan','farm',[1.92,3.48],[.1,3.28],[-1.5,3.14]],
  ['farm','cafe',[-1.46,1.77],[.12,.16],[1.48,-1.39]],
  ['inn','jan',[-1.48,-1.34],[.12,.16],[1.54,1.62]]
]
const roads={}
for(const [a,b,...points] of lines){
  const pts=[junction[a],...points,junction[b]].map(([x,z])=>new T.Vector3(x,0,z))
  roads[a+b]=new T.CatmullRomCurve3(pts)
  roads[b+a]=new T.CatmullRomCurve3(pts.slice().reverse())
}
// Rendered ground and projected tracing line use the exact same curves.
export const road=(a,b)=>roads[a+b]
export function frame(w,h,zoom=0){
  const width=max(11.6,10.9*w/h)
  const span=width+(max(3.6,2.55*w/h)-width)*zoom
  return {span,height:span*h/w}
}
export function mapPoint(x,z,w,h){
  const {span}=frame(w,h)
  return [w*(.5+x/span),h*.5+w*z*sin(high)/span]
}
function landscape(){
  const canvas=document.createElement('canvas')
  const n=1536
  canvas.width=canvas.height=n
  const c=canvas.getContext('2d')
  let seed=127
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const scale=n/20
  c.translate(n*.5,n*.5)
  c.scale(scale,scale)
  c.fillStyle='#aebdc8'
  c.fillRect(-10,-10,20,20)
  // Snow crust, ploughed strips and frozen furrows in the surrounding fields.
  for(let i=0;i<900;i++){
    c.fillStyle=i%2?'#dce3e624':'#32425a14'
    c.beginPath()
    c.ellipse(rand()*20-10,rand()*20-10,.1+rand()*1.7,.09+rand()*.4,-.26,0,PI*2)
    c.fill()
  }
  for(let k=0;k<4;k++){
    c.save()
    c.rotate(k*PI/2)
    for(let i=0;i<48;i++){
      c.beginPath()
      const x=-8+i*.34
      c.moveTo(x,-5.75-rand()*.09)
      c.lineTo(x-1.36,-10)
      c.lineWidth=.036+rand()*.06;c.strokeStyle='#2f434a30';c.stroke()
    }
    c.restore()
  }
  const path=(r,offset,jitter=0)=>{
    c.beginPath()
    for(let i=0;i<=100;i++){
      const t=i/100,p=r.getPointAt(t),v=r.getTangentAt(t),x=offset+jitter*rand()
      c.lineTo(p.x+v.z*x,p.z-v.x*x)
    }
  }
  c.lineJoin=c.lineCap='round'
  for(const [width,color,offset,jitter] of [
    [1.21,'#24385333',0,.045],[1.08,'#3a463e63',0,.061],[.95,'#625a53',0,.034],
    [.83,'#887969',0,.032],[.75,'#b4a69698',0,.03],[.1,'#56483988',-.28,.02],
    [.1,'#5345388c',.27,.025],[.18,'#d2c9bf55',0,.072]
  ])for(const [a,b] of lines){
    path(road(a,b),offset,jitter)
    c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  for(const [a,b] of lines){
    const r=road(a,b)
    for(let j=0;j<570;j++){
      const p=r.getPointAt(rand()),v=r.getTangentAt(j/570)
      const d=(j%2?-1:1)*(.46+rand()*.23)
      c.fillStyle=j%3?'#fffbe54d':'#20232d42'
      c.fillRect(p.x+v.z*d,p.z-v.x*d,rand()*.064,rand()*.031)
    }
  }
  for(const [x,z] of Object.values(junction)){
    const g=c.createRadialGradient(x, z,0,x,z,1.9)
    g.addColorStop(0,'#ffc97590');g.addColorStop(1,'#ffba5c00')
    c.fillStyle=g;c.fillRect(x-2,z-2,4,4)
  }
  const data=c.getImageData(0,0,n,n),p=data.data
  for(let i=0;i<p.length;i+=4){
    const noise=(rand()-.5)*24
    p[i]+=noise;p[i+1]+=noise;p[i+2]+=noise
  }
  c.putImageData(data,0,0)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
export function buildValley(scene){
  const ground=new T.Mesh(new T.PlaneGeometry(20,20),new T.MeshLambertMaterial({map:landscape()}))
  ground.rotation.x=-PI/2
  scene.add(ground)
  village(scene)
  // Split rail fencing on the fields inside each bend.
  const rail=new T.BoxGeometry(),m=new T.MeshLambertMaterial({color:0x655044})
  const fence=new T.InstancedMesh(rail,m,92),matrix=new T.Object3D()
  let count=0
  function wood(x,y,z,w,h,d,turn){
    matrix.position.set(x,y,z);matrix.scale.set(w,h,d);matrix.rotation.y=turn
    matrix.updateMatrix()
    fence.setMatrixAt(count++,matrix.matrix)
  }
  for(const [x,z,ang,n] of [[-1.59,-.64,-1.41,6],[1.59,-.66,-1.62,6],[-.95,2.39,-.072,9],[-.91,-1.75,.05,8]]){
    for(let i=0;i<=n;i++){
      const X=x+i*.216*cos(ang),Z=z-i*.216*sin(ang)
      wood(X,.12,Z,.038,.24,.037,0)
      if(i<n)for(const y of [.074,.171])wood(X+.108*cos(ang),y,Z-.108*sin(ang),.225,.036,.019,ang)
    }
  }
  fence.count=count
  scene.add(fence)
}
export function runLights(scene){
  const sky=new T.HemisphereLight(0xfffaff,0x849ec6,1.6)
  scene.add(sky)
  const key=new T.DirectionalLight(0xffe4bb,1.86)
  key.position.set(-6,9,4)
  scene.add(key)
  const noon=sky.color.clone(),dusk=new T.Color(0x89a8ed)
  return f=>{
    sky.color.lerpColors(noon,dusk,f)
    sky.intensity=1.6-.34*f
    key.intensity=1.86-1.57*f
  }
}
function pose(g,t){
  const {at,phase}=g
  let [x,z]=junction[at],turn=yaw[at],travel=0,zoom=phase==='pickup'?1:0
  if(phase==='drive'){
    const dest=nextStop(g),r=road(at,dest)
    const f=T.MathUtils.smoothstep(t,.09,.91),p=r.getPointAt(f),dir=r.getTangentAt(f)
    x=p.x;z=p.z;travel=f*r.getLength()
    const angle=Math.atan2(dir.x,dir.z)
    const lerp=(a,b,f)=>a+Math.atan2(sin(b-a),cos(b-a))*f
    turn=lerp(lerp(turn,angle,T.MathUtils.smoothstep(t,0,.22)),yaw[dest],T.MathUtils.smoothstep(t,.78,1))
    if(g.day===1){
      if(at==='inn'||at==='cafe')zoom=1-T.MathUtils.smoothstep(t,0,.32)
      if(dest==='inn'||dest==='cafe')zoom=max(zoom,T.MathUtils.smoothstep(t,.68,1))
    }
    if(dest==='farm')zoom=.82*T.MathUtils.smoothstep(t,.38,1)
  }
  if(phase==='turn'||phase==='result')zoom=.82
  return {x,z,turn,travel,zoom}
}
export function runStage(canvas){
  if(document.body.classList.contains('fallback'))return stills(canvas)
  const gl=canvas.getContext('webgl2',{antialias:true,powerPreference:'low-power',alpha:false})
  if(!gl)return stills(canvas)
  const renderer=new T.WebGLRenderer({canvas,context:gl})
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-6,6,6,-6,.1,65)
  scene.background=new T.Color(0x748495)
  const sunset=runLights(scene)
  buildValley(scene)
  const van=deliveryVan()
  van.group.scale.setScalar(meters)
  scene.add(van.group)
  let width,height,lastLoad
  function draw(g,t,w,h){
    if(!h||!w)return
    if(width!==w||height!==h){
      width=w;height=h
      const ratio=min(window.devicePixelRatio||1,2.2,1300/max(w,h))
      renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false)
    }
    const {x,z,turn,travel,zoom}=pose(g,t),{span,height:H}=frame(w,h,zoom)
    const feast=g.finale&&g.won
    const evening=g.phase==='result'||g.phase==='turn'
    const fraction=g.phase!=='drive'?0:g.day===2?(g.leg+t)/(g.route.length+1):
      g.leg<2?0:g.leg===2&&nextStop(g)==='jan'?t*.45:g.picked?.45+t*.55:t
    sunset(evening?1:T.MathUtils.smoothstep(fraction,.16,1))
    if(lastLoad!==g.load){van.load(g.load);lastLoad=g.load}
    van.group.position.set(x,.015,z)
    van.group.rotation.y=turn
    van.drive(travel/meters)
    const a=feast?.43:high-.41*zoom
    const cx=feast?(g.route.at(-1)==='inn'?-3.73:3.74):x*zoom
    const cz=feast?-3.25:z*zoom,cy=feast?.87:.48*zoom
    camera.position.set(cx,cy+20*sin(a),cz+20*cos(a))
    camera.lookAt(cx,cy,cz)
    Object.assign(camera,{left:-span/2,right:span/2,top:H/2,bottom:-H/2})
    camera.updateProjectionMatrix()
    renderer.render(scene,camera)
  }
  function dispose(){
    const parts=new Set()
    scene.traverse(o=>{
      if(o.geometry)parts.add(o.geometry)
      if(o.isInstancedMesh)parts.add(o)
      for(const m of [o.material].flat())if(m){
        parts.add(m)
        if(m.map)parts.add(m.map)
      }
    })
    for(const p of parts)p.dispose()
    renderer.dispose()
  }
  return {draw,dispose,real:true}
}

// Browsers without WebGL use two small stills made from these same meshes.
// Route planning, vehicle movement and the load manifest remain playable.
function stills(canvas){
  const c=canvas.getContext('2d')
  let last
  function art(name){
    const img=new Image(),key='materials/run-'+name+'.webp'
    img.onload=()=>{if(last)draw(...last)}
    img.src=window.CELLAR_ASSETS?.[key]||key
    return img
  }
  const map=art('valley'),van=art('van')
  function draw(g,t,w,h){
    if(!c||!w||!h)return
    last=[g,t,w,h]
    if(canvas.width!==2*w||canvas.height!==2*h){canvas.width=w*2;canvas.height=h*2}
    c.setTransform(2,0,0,2,0,0)
    const {x,z,turn,zoom}=pose(g,t)
    const W=w/frame(w,h).span,edge=17*W
    c.fillStyle='#8599a8';c.fillRect(0,0,w,h)
    if(map.naturalWidth)c.drawImage(map,(w-edge)/2,(h-edge)/2,edge,edge)
    if(!van.naturalWidth)return
    const [px,py]=mapPoint(x,z,w,h)
    const d=2.6*W+zoom*(min(w,h)*.88-2.6*W)
    c.translate(px+(w/2-px)*zoom,py+(h/2-py)*zoom-d*.12)
    c.scale(turn<0?-1:1,1)
    drawFlatVan(c,van,g.load,d)
  }
  return {draw,dispose(){last=null;map.onload=van.onload=null},real:false}
}
