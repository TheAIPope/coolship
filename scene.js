import {quietDraft} from './quiet-draft.js'
import {quietTable} from './quiet-table.js'
import {quietArt,quietView} from './quiet-art.js'
import {play} from './audio.js'
import {syncNightRack} from './night-rack.js'
export function displayNightBottles(items){
  if(renderer&&syncNightRack(scene,items))invalidate()
}
import {cameraShot} from './cinema.js'
import {makeDisplay} from './release.js'
import * as T from 'three'
import { rack } from './barrels.js'
import {BARREL_TAG,drawTag,mountBarrelTag} from './barrel-tag.js'
import {tastingSet} from './drawtap.js'
import { buildRoom } from './room.js'
import {longCellar} from './long-cellar.js'
import { buildProps } from './props.js'
import {connection} from './connected.js'
import {bond,houseX} from './bond.js'
import {cellarPlan,bottleEntrance, walker} from './walk.js'
import {hall} from './hall.js'
import {attic} from './attic.js'
import {pourAt} from './pan-volume.js'
import {taproom} from './taproom.js'
import {hangKey, mountMarkers, refreshTour, placeMarkers, placeKeepsake, guide, endGuide} from './landmarks.js'
T.Cache.enabled=true
import { cellarWeather } from './weather.js'
import {walkingBudget,worldRatio} from './walking-quality.js'
import {quality,listenForQuality} from './graphics.js'

const canvas=document.querySelector('#world'), holder=document.querySelector('#scene')
const phone=matchMedia('(pointer:coarse)').matches||
  (navigator.maxTouchPoints>0&&Math.min(screen.width,screen.height)<=820)
// A multisampled full-screen framebuffer multiplies tile storage and has
// to be resolved on every frame. Keep the DOM at native display density.
const ctx=canvas.getContext('webgl2',{antialias:!phone,alpha:false})
const debug=ctx?.getExtension("WEBGL_debug_renderer_info")
const software=!!debug && /SwiftShader|llvmpipe/i.test(ctx.getParameter(debug.UNMASKED_RENDERER_WEBGL))
const renderer=ctx&&new T.WebGLRenderer({canvas,context:ctx,antialias:!phone})
const scene=new T.Scene(), camera=new T.PerspectiveCamera(45,1,.06,52)
const rackButtons=document.getElementById('casks').children
// A separate hit target leaves the barrel’s normal tasting action intact.
const tagButton=document.createElement('button')
tagButton.id='oak-tag'
tagButton.dataset.a='oak-tag'
tagButton.hidden=true
holder.appendChild(tagButton)
let tagMesh,tagData
const classes=document.body.classList
const introScreen=document.getElementById('welcome'),panel=document.getElementById('panel')
const pi=Math.PI, v=(...args)=>new T.Vector3(...args)
let display, printLabel,returns,pendant
let targets=[], moving=true, focused=0, selected=0, climate, aisle
let yaw=.259, pitch=.088, zoom=1, clock=0, last=0, dirty=true, drag, glows=[], motes
function gradient(radial){
  const c=document.createElement('canvas');c.width=256;c.height=128
  const g=c.getContext('2d',{willReadFrequently:true})
  if(radial){
    const a=g.createRadialGradient(128,64,1,128,64,64)
    for (const [p,o] of [[0,1],[.14,.64],[.36,.22],[.74,.042],[1,0]]) a.addColorStop(p,'rgba(255,255,255,'+o+')')
    g.fillStyle=a;g.fillRect(0,0,256,128)
  }else{
    g.fillStyle='#2a1612';g.fillRect(0,0,256,128)
    for (const [x,y,w,h,col] of [[0,30,256,46,'#594032'],[30,35,28,36,'#ffc071'],[120,29,43,40,'#b3e2ff'],[208,33,26,39,'#ffd395']]){
      g.fillStyle=col;g.fillRect(x,y,w,h)
    }
  }
  return new T.CanvasTexture(c)
}
const bloom=gradient(true)
function shine(x,y,z,r,opacity,color){
  const sprite=new T.Sprite(new T.SpriteMaterial({map:bloom,color,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,opacity}))
  sprite.position.set(x,y,z)
  sprite.scale.set(2*r,r,1)
  scene.add(sprite)
  return sprite
}
const invalidate=()=>{dirty=true}
const budget=walkingBudget()
listenForQuality(()=>{budget.reset();invalidate()})
let state, soundEnabled=false, renderedScene, filmTime=null, cinemaMode=false
const builders=[null,hall,attic,taproom], visits=[]
// Keep motes round and under three CSS pixels even beside the camera.
function softenDust(view){
  view.traverse(obj=>{
    if(!obj.isPoints||!obj.material.isPointsMaterial||obj.material.map)return
    Object.assign(obj.material,{map:bloom,sizeAttenuation:false,size:2.4})
  })
}
let waypoint,connected,bottleRoom
let coolshipLevel=1, coolshipHeat=0, coolshipTime, coolshipPour
export function showLevel(progress,heat=0,seconds,pour){
  coolshipTime=seconds
  coolshipPour=pour??(seconds==null?undefined:pourAt(seconds))
  coolshipLevel=progress
  coolshipHeat=heat
  visits[2]?.setFill(progress,heat,coolshipPour)
  invalidate()
}
export function turnInlet(amount){
  visits[2]?.turnInlet(amount)
  invalidate()
}
export function setLouvers(amount){
  visits[2]?.setLouvers(amount)
  invalidate()
}
export function capture(){
  if(!renderer||!walk.active)throw Error('Start walking to frame a photograph.')
  // Copy immediately after the world draw. The default framebuffer can be
  // discarded between frames, especially on phones. DOM markers stay out.
  stopWalk()
  draw(performance.now(),true)
  const print=document.createElement('canvas')
  print.width=canvas.width
  print.height=canvas.height
  print.getContext('2d').drawImage(canvas,0,0)
  return print
}
function updateStreet(inn){
  const {x,z}=camera.position
  const outside=x>=5.06
  document.body.classList.toggle('in-street',outside)
  // Automatic opening also works for guided walks and saved locations.
  const heading=document.querySelector('.tour-heading span')
  const name=outside?'Market lane':'Taproom'
  if(heading&&heading.textContent!==name)heading.textContent=name
  const gap=Math.abs(5.03-x), crossing=gap<(outside?3.3:1.93)&&Math.abs(z+1.02)<(outside?1.05:.70)
  const moved=gap<(inn.previousGap??Infinity)-.002
  inn.previousGap=gap
  if(!inn.doorOpen&&crossing&&(moved||gap<(outside?1.75:.55))){
    inn.setDoor(true,moving)
    if(gap<(outside?1.75:.55))inn.setDoor(true,false)
    play('bell')
  }
  const button=document.querySelector('[data-a="spot-street"]')
  const label=inn.doorOpen?'Close front door':'Open front door'
  if(button&&button.getAttribute('aria-label')!==label){
    button.setAttribute('aria-label',label)
    button.querySelector('span').textContent=label
  }
}
// A guided Sunday uses the actual brewery, without changing the player's
// camera or leaving a prop, a hot pan or an open street door on their farm.
let sundayCamera,sundayLinen
export function sundayStage(){
  if(!renderer)return null
  const inn=areaFor(3), door=inn.doorOpen, pan=[coolshipLevel,coolshipHeat,coolshipTime,coolshipPour]
  let tap,table
  return {
    touchStation(e,room){
      const ray=v(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight,.5).unproject(camera).sub(camera.position).normalize()
      // Project onto the oak head or the shutter wall. Restrict to the
      // visible prop rather than treating an arbitrary swipe as a tap.
      if(ray.z>=0)return false
      const hit=ray.multiplyScalar(((room?-7.92:1.12)-camera.position.z)/ray.z).add(camera.position)
      return room?Math.abs(hit.x)<3.43&&hit.y>1.22&&hit.y<4:Math.hypot(hit.x-2,hit.y-3.212)<1
    },
    air(opening,wind){
      if(!sundayLinen&&opening!=null)sundayLinen=quietDraft(areaFor(2).scene)
      sundayLinen?.draw(opening,wind)
      // Venting clears the mist over this demonstration pan. Its volume
      // stays fixed. The normal real-time transfer has a separate clock.
      if(opening!=null)showLevel(1,.75-.38*opening)
      setLouvers(opening??0)
    },
    table(opts){
      if(opts.count&&!table)table=quietTable(inn.scene)
      table?.draw(opts)
      invalidate()
    },
    door(open){if(open!==inn.doorOpen)inn.setDoor(open,moving&&open)},
    glass(opts){
      if(opts&&!tap)tap=quietArt(scene)
      sundayCamera=opts?quietView(opts.id):null
      tap?.draw(opts||{id:null})
      invalidate()
    },
    close(){
      sundayCamera=null
      tap?.dispose()
      table?.dispose()
      sundayLinen?.dispose()
      sundayLinen=null
      inn.setDoor(door,false)
      showLevel(...pan)
      setLouvers(0)
    }
  }
}
export function streetDoor(){
  const inn=visits[3]
  if(!inn||locationIndex()!==3)return
  if(inn.doorOpen&&camera.position.x>4.41&&camera.position.x<6.78&&Math.abs(camera.position.z+1.02)<1.25)return null
  inn.setDoor(!inn.doorOpen,moving)
  invalidate()
  return inn.doorOpen
}
function areaFor(index){
  if(!index)return cellarPlan
  if(!visits[index]){
    visits[index]=builders[index]({environment:scene.environment,software,invalidate})
    softenDust(visits[index].scene)
    tuneMaterials(visits[index].scene)
    if(index===2)visits[index].setFill(coolshipLevel,coolshipHeat,coolshipPour)
    visits[index].sync(state)
  }
  return visits[index]
}
export function guideWalk(onFrame){
  waypoint=onFrame
  invalidate()
}
// The house label is a shortcut. A short tap directly on a built bay,
// a guest crate or a carpenter's bench should work too. Only accept
// hits past the corker, with a clear line of sight to the back wall.
export function bindRackTaps(visit){
  let origin
  holder.addEventListener('pointerdown',e=>{
    origin=walk.active&&walk.index===0&&camera.position.z>43.3&&e.isPrimary&&e.button===0?
      {x:e.clientX,y:e.clientY}:null
  })
  holder.addEventListener('pointercancel',()=>{origin=null})
  holder.addEventListener('pointermove',e=>{
    if(origin&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)>6)origin=null
  })
  holder.addEventListener('click',e=>{
    if(!origin||!walk.active||walk.index!==0||camera.position.z<=43.3||waypoint||focused||panel.open)return
    const direction=new T.Vector3(2*origin.x/innerWidth-1,1-2*origin.y/innerHeight,.5).unproject(camera).sub(camera.position).normalize()
    origin=null
    if(direction.z<=0)return
    const hit=direction.multiplyScalar((47.19-camera.position.z)/direction.z).add(camera.position)
    const bay=houseX.findIndex(x=>Math.abs(hit.x-x)<1.16)
    if(bay<0||hit.y<.07||hit.y>(bay<(state.racks||1)?2.45:1.6))return
    stopWalk()
    visit(bay)
  })
}
export function stopWalk(){walk.stop();invalidate()}
export function followTo(room,at,lookAt){return walk.follow(room,at,lookAt)}
export function following(){return walk.following}
export function facePoint(at){walk.face(at,moving)}
const walk=walker(invalidate,(active,index,plan)=>{
  drag=null
  drove=false
  if(active&&phone&&!software)prepareAtRest(index)
  mountMarkers(active,index,plan)
  refreshTour(state,soundEnabled)
  if(!active)resetView()
},areaFor)
export const locationIndex=()=>walk.active?walk.index:-1
const roomIndex=()=>focused||!walk.active?0:walk.index
export function station(){
  return {room:locationIndex(),pose:walk.active?walk.pose:[yaw,pitch,zoom]}
}
export function resumeAt(person){
  const {room,station}=person
  if(room>=0)explore(true,room,station?.pose)
  else{
    explore(false)
    if(station?.pose?.length===3&&station.pose.every(Number.isFinite)){
      ;[yaw,pitch,zoom]=station.pose
      invalidate()
    }
  }
}
export function explore(active,index=0,pose){
  if(!renderer)return
  if(index&&active)areaFor(index).sync(state)
  // On a narrow phone the usual walking start cuts off the right edge
  // of 03 and 06. Start back a step to see the whole tagged rack. Saved
  // stations, guided camera positions and free turns are left alone.
  if(active&&!index&&!pose&&tagData&&innerWidth/innerHeight<.64)
    pose=[0,Math.min(10,Math.max(7.1,1.13+3.75*innerHeight/innerWidth)),0,.015]
  walk.mode(active,index,visits[index],pose)
  if(moving&&active){
    holder.animate([{opacity:.12},{opacity:1}],{duration:475,easing:'ease-out'})
  }
}
export function showFrame(time){
  filmTime=time
  cinemaMode=time!==null
  if(!cinemaMode)last=0
  invalidate()
}
export function findInRoom(index,near){
  const target=areaFor(index).points.find(p=>p.key==='find')
  return walk.follow(index,near,target.at)
}
export function faceFind(){
  guide()
  walk.face('find',moving)
}
export function clearGuide(){endGuide();invalidate()}
function lamp(x,y,z){
  const shell=new T.MeshStandardMaterial({color:0x39312a,metalness:.48,roughness:.53})
  const brass=new T.MeshStandardMaterial({color:0x997140,metalness:.68,roughness:.53})
  const lit=new T.MeshBasicMaterial({color:0xfff2ca,toneMapped:false})
  const fitting=new T.Group()
  scene.add(fitting)
  function part(geo,dy,mat,dx=0,dz=0){
    const o=new T.Mesh(geo,mat)
    o.position.set(x+dx,y+dy,z+dz)
    fitting.add(o)
  }
  const cyl=(a,b,h)=>new T.CylinderGeometry(a,b,h,20)
  part(cyl(.011,.011,5.42-y), (5.42-y)/2,shell)
  part(cyl(.065,.073,.17),.201,brass)
  const shade=new T.LatheGeometry([[.06,.235],[.115,.185],[.315,.111],[.316,.094],[.293,.091],[.093,.167],[.055,.18]].map(p=>new T.Vector2(...p)),32)
  shell.side=T.DoubleSide
  part(shade,0,shell)
  part(new T.SphereGeometry(.116,18,12).scale(1,1.22,1),-.007,lit)
  const light=new T.PointLight(0xffd29c,6.8,6.7)
  light.position.set(x,y-.156,z+.06);scene.add(light)
  const halo=shine(x,y-.04,z+.15,2.4,.43,0xffb558)
  fitting.add(halo)
  glows.push([light,halo])
  return fitting
}
// Slanted light in the dust, swept in narrow strips from the high panes.
function windowLight(z) {
  const positions=[],colors=[]
  for(const [a,b] of [[-1.27,-.88],[-.86,-.42],[-.38,-.16],[-.12,.18],[.21,.27],[.28,.62],[.7,1.04],[1.07,1.27]]){
    const br=.022+Math.random()*.023
    for(const dy of [-.68,-.4,.03,.3,.68]){
      for(const [k,t] of [[0,a],[1,a],[1,b],[0,a],[1,b],[0,b]]){
        positions.push(-5.85+6*k,3.55+dy-3.42*k,z+t+k*2.1)
        colors.push(.96, .9,.78,k?0:br)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  const rays=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
  scene.add(rays)
  return rays
}
function lighting(){
  const env=gradient(false)
  env.mapping=T.EquirectangularReflectionMapping;env.colorSpace=T.SRGBColorSpace
  if (!software) scene.environment=env
  scene.environmentIntensity=.39
  scene.fog=new T.FogExp2(0x514739,.033)
  const sky=new T.HemisphereLight(0xfff6e9,0xd1c5b7,.73)
  scene.add(sky)
  const sun=new T.SpotLight(0xffecd1,83,19,.94,.67,1.62)
  sun.position.set(-3.6,4.64,5.91)
  sun.target.position.set(0,1.9,.35)
  sun.castShadow=true
  sun.shadow.mapSize.setScalar(phone?1024:1536)
  sun.shadow.bias=-.000105;sun.shadow.normalBias=.013;sun.shadow.radius=2
  scene.add(sun,sun.target)
  const spill=new T.PointLight(0xe4edff,33,10)
  spill.position.set(-5.18,3.32,.85);scene.add(spill)
  const haze=shine(-5.58,3.16,.22,6.1,.23,0xfff4d8)
  const rays=windowLight(.3)
  const panes=document.createElement('canvas')
  panes.width=768;panes.height=384
  const c=panes.getContext('2d',{willReadFrequently:true})
  c.filter='blur(7px)'
  c.fillStyle='#fff5d0'
  for(let i=0;i<6;i++)for(let j=0;j<6;j++)c.fillRect(26+122*i,21+58*j,105,48)
  const patch=new T.PlaneGeometry(6,3)
  patch.rotateX(-pi/2)
  const p=patch.attributes.position
  for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+p.getX(i)*.42)
  const glow=new T.Mesh(patch,new T.MeshBasicMaterial({map:new T.CanvasTexture(panes),transparent:true,opacity:.088,blending:T.AdditiveBlending,depthWrite:false}))
  glow.position.set(-1.44,.011,3.14)
  scene.add(glow)
  lamp(-3.59,3.83,1.65)
  lamp(3.48,3.56,1.74)
  pendant=lamp(.41,4.12,5.95)
  const coords=[]
  for(let i=0;i<460;i++)coords.push(Math.random()*11-5.5,Math.random()*5,Math.random()*9-1)
  const dust=new T.BufferGeometry()
  dust.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  motes=new T.Points(dust,new T.PointsMaterial({color:0xffeaca,size:.013,transparent:true,opacity:.27,depthWrite:false,blending:T.AdditiveBlending}))
  scene.add(motes)
  return {sky, sun, spill, haze, rays, glow, motes, glows}
}
// Keep the physical material and its texture, with fewer off-angle samples.
// Only do this at construction time, never while rotating the camera.
function tuneMaterials(root){
  if(!phone)return
  root.traverse(mesh=>{
    const m=mesh.material
    if(!m)return
    for(const tex of [m.map,m.bumpMap,m.normalMap,m.roughnessMap])
      if(tex&&tex.anisotropy>2)tex.anisotropy=2
  })
}
function setup(){
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.02
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=software?T.BasicShadowMap:T.PCFShadowMap
  renderer.shadowMap.autoUpdate=false
  renderer.shadowMap.needsUpdate=true
  scene.background=new T.Color(0x18101a)
  const daylight=lighting()
  if(window.CELLAR_ASSETS)T.DefaultLoadingManager.setURLModifier(url=>window.CELLAR_ASSETS[url]||url)
  hangKey(scene)
  cellarPlan.scene=scene
  softenDust(scene)
  const room=buildRoom(scene,invalidate)
  aisle=longCellar(scene,invalidate)
  returns=buildProps(scene,invalidate).getObjectByName("Returns")
  climate=cellarWeather(scene,room,returns,daylight)
  targets=rack(scene,invalidate)
  tuneMaterials(scene)
  if (software) {
    scene.traverse(mesh=>{
      const mat=mesh.material
      if (!mat?.isMeshStandardMaterial) return
      mesh.material=new T.MeshPhongMaterial({
        color:mat.color,vertexColors:mat.vertexColors,map:mat.map,
        side:mat.side,transparent:mat.transparent,opacity:mat.opacity,normalMap:mat.normalMap,specular:new T.Color().setScalar(.025+.24*mat.metalness),
        shininess:16+Math.floor(80*(1-mat.roughness))
      })
      if(Object.hasOwn(mat,'onBeforeCompile')){
        mesh.material.customProgramCacheKey=mat.customProgramCacheKey
        mesh.material.onBeforeCompile=mat.onBeforeCompile
      }
      if(mat.map)mat.map.anisotropy=1
      if(mat.normalMap)mat.normalMap.anisotropy=1
    })
  }
  document.fonts.load('500 163px Caveat').finally(()=>{
    targets.forEach((t,i)=>t.userData.mark.label(rackButtons[i].querySelector('span').textContent,rackButtons[i].classList.contains('empty'),true,rackButtons[i].dataset.nick,rackButtons[i].classList.contains('due'),!!state?.barrels[i].heart,state?.barrels[i].chalk))
    requestAnimationFrame(loop)
  })
}
export function setRackTag(game,tag){
  // The story and a practice walk borrow this room. A real dawn may
  // arrive in the middle of either, but it belongs to the saved farm.
  if(game!==state)return
  tagData=tag
  if(!tag)tagButton.hidden=true
  else{
    tagButton.setAttribute('aria-label','Read Léa’s tag on '+tag.name+', barrel '+tag.id)
    tagButton.dataset.phase=tag.phase
    if(renderer)tagMesh??=mountBarrelTag(scene,invalidate)
    else{
      const c=tagButton.querySelector('canvas')??tagButton.appendChild(document.createElement('canvas'))
      const art=JSON.stringify([tag.id,tag.name,tag.fruit,tag.phase])
      if(c.art!==art){
        c.width=240;c.height=336
        drawTag(c.getContext('2d'),tag)
        c.art=art
      }
    }
  }
  tagMesh?.sync(tag)
  dirty=true
  positionBarrels()
}
export function setScene(game,motion,sound,tag=null){
  state=game
  soundEnabled=sound
  const {turn,barrels,weather}=game, offerName=game.offer?.name
  refreshTour(state,sound)
  for(const room of visits)room?.sync(state)
  bottleRoom?.sync(state)
  moving=motion && !software
  if(renderer) {
    climate.change(turn%4,weather,offerName)
    const overcast=['Gentle rain','Morning mist','Thunderclouds','Soft snow'].includes(weather)
    aisle.light.value.set([0xf8faff,0xfffdef,0xfff2d8,0xfff7e8][turn%4]).multiplyScalar(overcast?.79:1)
    for(let i=0;i<6;i++){
      const face=targets[i]
      face.userData.mark.label(rackButtons[i].querySelector('span').textContent,!barrels[i].liters,false,barrels[i].name,barrels[i].remind<=turn,barrels[i].heart,barrels[i].chalk)
      face.material.color.setScalar(barrels[i].liters ? (i<2 ? .88 : 1) : .62)
    }
  }
  setRackTag(game,tag)
}
export function exhibit(r){
  if(!renderer)return
  printLabel??=makeDisplay(scene)
  display=printLabel(r,Math.floor(r.turn/4)+1900)
  dirty=true
}
// This moment belongs to the current chapter display. Leaving or pausing
// cancels it without committing a tasting in the next scene.
export function pourFirst(done){
  const pour=display?.userData.pour
  let frameId,started,closed=false
  const cleanup=()=>{
    if(closed)return
    closed=true
    cancelAnimationFrame(frameId)
  }
  if(!renderer||!pour||matchMedia('(prefers-reduced-motion: reduce)').matches){
    queueMicrotask(()=>{if(!closed)done()})
    return cleanup
  }
  function tick(now){
    if(closed)return
    started??=now
    const t=(now-started)/1000
    pour.step(Math.min(2.65,t),camera.aspect)
    invalidate()
    if(t<2.65)frameId=requestAnimationFrame(tick)
    else {cleanup();done()}
  }
  frameId=requestAnimationFrame(tick)
  return cleanup
}
export function focus(id=0){
  walk.stop()
  if(id!==4&&sampling?.active)sampleView(null)
  if(focused===id)return
  if(display)display.visible=id===7
  for(const b of targets)b.userData.mark.visible=id!==7
  focused=id
  selected=0
  document.body.classList.toggle('inspecting',!!id)
  dirty=true
}
export function resetView(){
  yaw=.259;pitch=.088;zoom=1;dirty=true
}
// Keep the physical label or cask between the speaker and the action on
// any phone. Lens shift preserves perspective without tipping the bottle.
let frame
let sampling
export function sampleView(options){
  if(!renderer)return
  if(options&&!sampling){
    const {cock,shelf}=targets[3].userData
    sampling=tastingSet(cock,shelf)
  }
  // A viewport rotation can land between touch frames, before the resize
  // event. Project against the very same aspect the buffer uses this frame.
  if(options)camera.aspect=innerWidth/innerHeight
  sampling?.set(options,camera.aspect)
  invalidate()
  return sampling?.hue
}
export const samplePoints=()=>sampling?.points
export function frameSubject(top,bottom,twins=false,left=0,right=1){
  frame=top==null?null:{space:Math.max(.15,bottom-top),shift:top+bottom-1,twins,
    width:Math.max(.22,right-left),horizontal:1-(left+right)}
  invalidate()
}
function placeCamera(dt) {
  const a=camera.aspect, narrow=a<.98
  returns.visible=pendant.visible=narrow && !walk.active && !focused && zoom<1.1 && Math.abs(yaw)<.47 && pitch<.2
  const sample=focused===4&&sampling?.active
  const k=!sample && !frame && !walk.active && !software && moving && last?1-Math.exp(-dt*7):1
  const dest=v(0,2.02,0.76), pos=v()
  let fov,walking=false
  if(sundayCamera){
    dest.fromArray(sundayCamera.target)
    pos.fromArray(sundayCamera.eye)
    fov=sundayCamera.fov
  }else if(sample){
    fov=sampling.camera(pos,dest)
  }else if(focused===7&&frame){
    const scale=Math.min(1.16,frame.space*2.02)
    display.scale.setScalar(scale)
    dest.set(0,1.18+.406*scale,3)
    pos.copy(dest).add(v(.025,.34,1.93))
    fov=53
  }else if(focused&&frame?.twins){
    // Give both candidates equal space in a blind tasting, even after the reveal.
    dest.lerpVectors(targets[4].position,targets[5].position,.5)
    const distance=Math.max(3.96/(a*frame.width),1.75/(frame.space*1.09))
    pos.copy(dest).add(v(0,.23,distance))
    fov=53
  }else if(focused&&frame){
    dest.copy(targets[focused-1].position)
    const distance=1.75/Math.max(.3, Math.min(a*.89,frame.space*1.09))
    pos.copy(dest).add(v(dest.x*.22,.23,distance))
    fov=53
  }else if(focused===7){
    display.scale.setScalar(narrow ? .69 : 1)
    pos.set(.02,1.89,narrow?4.65:4.92)
    dest.set(narrow?0:Math.min(.46,a*.245),narrow ? .884 : 1.596,3)
    fov=narrow?61:37
  }else if(focused){
    const center=targets[focused-1].position
    pos.copy(center).add(v(center.x*.22,.32,3.3))
    dest.copy(center); dest.y+=.06
    fov=narrow?62:45
    if(narrow) dest.y-=.92
    else dest.x+=Math.min(1.8,a*.776)
  }else if(walk.active){
    walking=walk.view(pos,dest,dt)
    fov=narrow?80:63
  }else{
    const d=8.58/zoom, angle=yaw*Math.min(1,a*.7), lift=pitch+(narrow ? .042 : 0)
    pos.copy(dest).add(v(Math.sin(angle)*Math.cos(lift)*d,Math.sin(lift)*d,Math.cos(angle)*Math.cos(lift)*d))
    fov=2*180/pi*Math.atan(Math.max(3.05,3.57/a)/(8.58-.54))
  }
  camera.position.lerp(pos,k)
  if(!camera.userData.target)camera.userData.target=dest.clone()
  const target=camera.userData.target.lerp(dest,k)
  camera.fov=T.MathUtils.lerp(camera.fov,fov,k)
  camera.lookAt(target)
  camera.updateProjectionMatrix()
  const sundayWide=a>=1.2&&classes.contains('sunday')&&classes.contains('story-card')
  if(sundayCamera||sundayWide){
    if(sundayWide)camera.projectionMatrix.elements[8]=.38
    else camera.projectionMatrix.elements[9]=-.08
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }else if(sample||focused&&frame){
    if(!sample&&frame.twins)camera.projectionMatrix.elements[8]=frame.horizontal
    camera.projectionMatrix.elements[9]=sample?sampling.shift:frame.shift
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
  }
  camera.updateMatrixWorld()
  return walking || camera.position.distanceToSquared(pos)>.000005 || Math.abs(camera.fov-fov)>.003
}
// Use one fixed-size hit area per cask. Moving it in the compositor
// avoids laying out six responsive buttons on every camera frame.
const screenCenter=v(),screenTop=v(),tagPoint=v()
function positionTag(w,h){
  const i=tagData.id-1,t=BARREL_TAG
  let x,y,d
  if(!renderer){
    const size=Math.min(w/3.35,h/3.5)
    x=w/2+(i%3-1+.335)*size
    y=h/2+((i>2?.49:-.55)+.075)*size
    d=size*.33
    tagButton.firstChild.style.height=100*d/Math.max(44,d)+'%'
  }else{
    if(roomIndex()||focused||walk.following||camera.position.z<=t.z||camera.position.z>10.75)return false
    const c=targets[i].position
    const p=tagPoint.set(c.x+t.x,c.y+t.y,t.z).project(camera)
    if(p.z<0||p.z>=1)return false
    x=(1+p.x)*w/2;y=(1-p.y)*h/2
    const top=screenTop.set(c.x+t.x,c.y+t.y+t.height/2,t.z).project(camera)
    d=(top.y-p.y)*h
    if(d<9||x<-d/2||x>w+d/2||y<-d/2||y>h+d/2)return false
    // At close range the pin and knot are large enough to tap in their
    // own right. Extend the hit target along the string, away from the tap.
    if(tagButton.long!==(d>=32)){
      tagButton.long=d>=32
      tagButton.classList.toggle('with-cord',tagButton.long)
    }
  }
  const transform='translate('+(x-50).toFixed(1)+'px,'+(y-50).toFixed(1)+'px) scale('+Math.max(.44,d*.01).toFixed(5)+')'
  if(tagButton.projected!==transform){tagButton.style.transform=transform;tagButton.projected=transform}
  return true
}
export function positionBarrels(){
  const w=innerWidth,h=innerHeight
  if(tagData){
    const hide=!positionTag(w,h)
    if(tagButton.hidden!==hide)tagButton.hidden=hide
  }
  if(walk.active&&(classes.contains('pouring')||classes.contains('first-day')||
      classes.contains('legacy')&&document.getElementById('heir').dataset.phase!=='search'))return
  for(let i=0;i<rackButtons.length;i++){
    const el=rackButtons[i]
    if(roomIndex()){
      if(!el.hidden)el.hidden=true
      continue
    }
    if(!renderer) {
      const size=Math.min(w/3.35,h/3.5)
      el.style.left=w/2+(i%3-1)*size+'px'
      el.style.top=h/2+(i>2?.49:-.55)*size+'px'
      el.style.width=size+'px'
      continue
    }
    const center=targets[i].position
    const p=screenCenter.copy(center).project(camera)
    const q=screenTop.set(center.x,center.y+.82,center.z).project(camera)
    const size=(q.y-p.y)*h
    const hide=walk.active&&(p.z>=1||p.z<0||camera.position.z<1.035||size<20||walk.following||camera.position.z>10.75)
    if(el.hidden!==hide)el.hidden=hide
    if(hide)continue
    const transform='translate('+((p.x+1)*w*.5-50).toFixed(1)+'px,'+((1-p.y)*h*.5-50).toFixed(1)+'px) scale('+(size*.01).toFixed(5)+')'
    if(el.projected!==transform){el.style.transform=transform;el.projected=transform}
  }
}

function buildBottles(){
  if(bottleRoom)return
  bottleRoom=bond(scene,invalidate,software)
  bottleRoom.group.visible=false
  tuneMaterials(bottleRoom.group)
  bottleRoom.sync(state)
}
function passages(){
  return connected??=connection(renderer,{software,environment:scene.environment,invalidate},areaFor)
}

// The first view of the long aisle used to build the entire bottle room
// in the middle of a turn. Stage one nearby job per quiet interval. Keep
// the normal synchronous path for players who go straight through a door.
let idleTicket=0, lastInput=0
function prepareAtRest(room){
  const ticket=++idleTicket
  const jobs=[()=>passages().preload?.()]
  if(room===0)jobs.push(buildBottles)
  if(room!==1&&!visits[1])jobs.push(()=>{
    if(visits[1])return
    const hallView=areaFor(1)
    if(ctx.getExtension('KHR_parallel_shader_compile'))renderer.compileAsync(hallView.scene,camera)
  })
  function ready(){
    if(ticket!==idleTicket||!walk.active||!jobs.length)return
    if(!document.hidden&&!walk.driving&&!cinemaMode&&performance.now()-lastInput>650){
      jobs.shift()()
    }
    if(jobs.length)setTimeout(schedule,650)
  }
  function schedule(){
    if(ticket!==idleTicket||!walk.active)return
    if(window.requestIdleCallback)window.requestIdleCallback(ready,{timeout:900})
    else ready()
  }
  setTimeout(schedule,850)
}
function loop(now){
  requestAnimationFrame(loop)
  if(classes.contains('tending-night'))return
  if(!dirty&&introScreen?.dataset.stage==="select")return
  if(document.hidden || document.body.classList.contains('waiting-film') || (cinemaMode&&!dirty) || (!dirty && (software || !moving || panel.open || now-last<38)))return
  draw(now)
}
// The offline film and the live tour share exactly the same cameras, rooms,
// casks and lighting. The encoder supplies the frame clock.
export function renderShot(t){
  showFrame(t)
  clock=t
  draw(t*1000)
  return canvas
}
let drove=false
function draw(now,photo=false){
  const dt=last?Math.min((now-last)/1000,.16):0
  const filming=filmTime!==null
  const strolling=!filming&&walk.active&&!focused&&!photo
  const driving=strolling&&walk.driving
  // The first stick movement after a pause should travel one frame, not
  // the accumulated idle time. Don't count the idle delay against the GPU.
  if(driving){
    lastInput=now
    if(drove&&quality==='auto'&&!software)budget.sample(dt*1000)
  }
  if(!filming)dirty=placeCamera(driving&&!drove?Math.min(dt,1/60):dt)
  drove=driving

  const index=filming?cameraShot(camera,filmTime):roomIndex()
  if(filming){
    dirty=false
    returns.visible=pendant.visible=false
    if(index)areaFor(index)
  }
  last=now
  if(moving) clock+=dt
  const extra=visits[index]
  const view=extra?.scene||scene
  if(renderedScene!==view){
    renderer.shadowMap.needsUpdate=true
    renderedScene=view
  }
  if(index===3&&!filming&&walk.active)updateStreet(extra)
  else document.body.classList.remove('in-street')
  if(index===2)sundayLinen?.tick(clock)
  if(extra)extra.tick(filming?filmTime:(index===2?coolshipTime??clock:clock))
  else {
  climate.tick(clock)
  for(let i=0;i<glows.length;i++){
    const [light,halo]=glows[i], a=1+.022*Math.sin(clock*4+i)+.013*Math.sin(clock*8+i)
    light.intensity=(light.userData.watts??(i===2?4.3:6.8))*a;halo.material.opacity=(halo.userData.gain??.36)*a
  }

  motes.position.y=Math.sin(clock*.3)*.19; motes.rotation.y=clock*.021
  targets.forEach((t,i)=>t.material.emissive.set(i===selected-1?0x4b2406:0))

  }
  if(!extra){
    // Skip the far wing entirely when the rack is in front of the camera.
    aisle.gallery.visible=camera.position.z>9.9||camera.matrixWorld.elements[10]<.65
    // The bottle room and oak aisle have the same floor and scene.
    // Only build its racks when the player can see down the long aisle.
    const visible=aisle.gallery.visible&&!focused&&camera.position.z>8
    if(visible&&!bottleRoom)buildBottles()
    if(bottleRoom)bottleRoom.group.visible=visible
    const inAisle=walk.active&&!filming&&!focused&&camera.position.z>10.85
    document.body.classList.toggle('in-aisle',inAisle)
    document.body.classList.toggle('in-bond',inAisle&&camera.position.z>=bottleEntrance)
  }
  updateBuffer(strolling)
  renderer.render(view,camera)
  if(walk.active&&!focused&&!filming&&!document.body.classList.contains('at-inn')){
    passages()(camera,index,clock,coolshipTime)
    placeKeepsake(camera,index,walk.following)
    if(waypoint)waypoint(camera,walk.points,targets)
    else placeMarkers(camera,index,walk.following)
  }
  if(!focused&&!filming)positionBarrels()
  holder.classList.add("ready")
}
let width=0,height=0,density=0
function updateBuffer(strolling){
  const w=innerWidth,h=innerHeight
  const ratio=worldRatio(devicePixelRatio,w,h,software,phone,strolling,quality,budget.tier)
  if(w===width&&h===height&&ratio===density)return
  width=w;height=h;density=ratio
  renderer.setDrawingBufferSize(w,h,ratio)
}
function resize(){
  const w=innerWidth,h=innerHeight
  camera.aspect=w/h
  if(renderer){
    updateBuffer(walk.active&&!focused&&!cinemaMode)
    dirty=true
  }
  document.body.classList.toggle('portrait',w/h<.98)
  positionBarrels()
}
holder.addEventListener('pointerdown',e=>{
  if(walk.active || !renderer)return
  if(!e.isPrimary){
    drag=null
    return
  }
  drag={x:e.clientX,y:e.clientY,yaw,pitch,active:false}
})
holder.addEventListener('pointermove',e=>{
  if(walk.active || !renderer)return
  const hovered=Number(e.target.closest('.cask')?.dataset.id)||0
  if(!software && hovered!==selected){selected=hovered;dirty=true}
  if(!drag||!e.isPrimary)return
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.active && Math.hypot(dx,dy)<7)return
  holder.setPointerCapture(e.pointerId)
  drag.active=true
  yaw=T.MathUtils.clamp(drag.yaw-dx/innerWidth*1.25,-.59,.59)
  pitch=T.MathUtils.clamp(drag.pitch+dy/innerHeight*.58,.015,.30)
  dirty=true
})
for(const evt of ['pointerup','pointercancel','pointerleave'])holder.addEventListener(evt,()=>{
  drag=null; if(selected)dirty=true; selected=0
})
holder.addEventListener('wheel',e=>{
  if(walk.active)return
  zoom=T.MathUtils.clamp(zoom-e.deltaY*.00072,.977,1.33);dirty=true
},{passive:true})
let pinch
const spread=([a,b])=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
holder.addEventListener('touchstart',e=>{
  if(e.touches.length===2){
    pinch=zoom/Math.max(1,spread(e.touches))
    drag=null
  }
},{passive:true})
holder.addEventListener('touchmove',e=>{
  if(walk.active || !renderer || e.touches.length!==2)return
  zoom=T.MathUtils.clamp(spread(e.touches)*pinch,.977,1.33)
  dirty=true
},{passive:true})
holder.ondblclick=()=>{if(!walk.active)resetView()}
if(renderer)setup()
else document.body.classList.add('fallback')
window.addEventListener('resize',resize)
resize()
