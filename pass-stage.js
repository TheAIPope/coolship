import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const tau=Math.PI*2
const roll=[-.074,.039,.095,-.051,-.086,.063]
const pos=i=>[i%3-1,i<3?1:-1]
const smooth=x=>T.MathUtils.smoothstep(x,0,1)

// Project each numbered head on its own cell of the original cellar atlas.
// The cooper's lip and rolled iron stand proud of a recessed wooden face.
function cask(id){
  const profile=[[0,0],[.58,0],[.74,0],[.752,.045],[.763,.072],
    [.833,.076],[.863,.052],[.874,.018]]
  const geometry=new T.LatheGeometry(profile.reverse().map(v=>new T.Vector2(...v)),64).rotateX(Math.PI/2)
  const {uv,position:p}=geometry.attributes
  for(let i=0;i<uv.count;i++)uv.setXY(i,((id-1)%3+.5+p.getX(i)/1.769)/3,
    (id>3?.5:1.5)/2+p.getY(i)/3.538)
  return geometry.rotateZ(roll[id-1])
}

function inscription(c,{id,note,marked}){
  c.clearRect(0,0,256,256)
  c.save()
  c.translate(128,128)
  c.textAlign='center'
  c.lineJoin=c.lineCap='round'
  c.rotate(-roll[id-1]*.54)
  c.fillStyle='#fffae3'
  c.shadowColor='#180b04'
  c.shadowBlur=8
  c.shadowOffsetY=2
  function chalk(text,size,y,width){
    c.font='500 '+size+'px Caveat, cursive'
    c.fillText(text,0,y,width)
    c.strokeStyle=c.fillStyle
    c.lineWidth=1.45
    c.strokeText(text,0,y,width)
  }
  chalk(String(id).padStart(2,'0'),note?91:111,note?-8:28,126)
  if(note){
    c.strokeStyle='#f9dbad'
    c.lineWidth=2.65
    c.beginPath();c.moveTo(-55,6);c.quadraticCurveTo(-10,3,55,5);c.stroke()
    chalk(note,75,66,158)
  }
  if(marked){
    c.translate(-76,note?-45:-36)
    c.rotate(-.23)
    c.strokeStyle='#ffcb58'
    c.lineWidth=6
    c.beginPath()
    for(let i=0;i<=5;i++){
      const a=i*tau*2/5
      c.lineTo(Math.sin(a)*25,-Math.cos(a)*25)
    }
    c.stroke()
  }
  c.restore()
}

// Independent close-up for the family game. All action is event-driven.
// The underlying cellar's renderer, textures and camera remain untouched.
export function passStage(canvas){
  if(document.body.classList.contains('fallback'))return null
  const gl=canvas.getContext('webgl2',{antialias:true,powerPreference:'low-power'})
  if(!gl)return null
  const renderer=new T.WebGLRenderer({canvas,context:gl})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.1,30)
  scene.background=new T.Color(0x140c07)
  camera.position.z=2/Math.tan(camera.fov*Math.PI/360)
  let disposed=false,frame=0,items,width=0,height=0,pitch=2,radius=1,animation
  const render=()=>{if(!disposed&&items&&width&&height)renderer.render(scene,camera)}
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)')
  const resources=[]
  const own=item=>(resources.push(item),item)
  const loader=new T.TextureLoader()
  function grain(path,fallback){
    const t=own(loader.load('materials/'+path,render,undefined,()=>{
      if(disposed)return
      // Keep the chalk playable on a patchy connection.
      const dot=document.createElement('canvas')
      dot.width=dot.height=1
      const ctx=dot.getContext('2d')
      ctx.fillStyle=fallback
      ctx.fillRect(0,0,1,1)
      t.image=dot
      t.needsUpdate=true
      render()
    }))
    t.colorSpace=T.SRGBColorSpace
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=2
    return t
  }
  const wood=grain('rough_wood.jpg','#936a46'),heads=grain('heads.webp','#7e4f2b'),brick=grain('factory_brick.jpg','#75482c')
  const timber=own(new T.MeshLambertMaterial({map:wood,vertexColors:true}))
  const stones=own(new T.MeshLambertMaterial({map:brick,color:0x846855}))
  const hide=own(new T.MeshPhongMaterial({map:heads,specular:0x201714,shininess:23}))
  const iron=own(new T.MeshPhongMaterial({vertexColors:true,specular:0x867560,shininess:22}))
  const picked=own(new T.MeshBasicMaterial({color:0xffd074}))
  scene.add(new T.HemisphereLight(0xffefd6,0xbc9377,.82))
  const key=new T.PointLight(0xffdfb5,17,9,1.8)
  key.position.set(-1.46,2.45,3.28)
  const rim=new T.DirectionalLight(0xffedd9,.73)
  rim.position.set(3,.07,2)
  scene.add(key,rim)
  const mesh=(parent,g,m)=>{
    const obj=new T.Mesh(g,m)
    parent.add(obj)
    return obj
  }
  const wall=own(new T.PlaneGeometry(13,8))
  const uv=wall.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*3,uv.getY(i)*2)
  mesh(scene,wall,stones).position.z=-2.04

  // Merge the woodwork and its metal fasteners. Preserve the grain scale
  // on each individual timber. Darken buried surfaces and the back rails.
  function batch(){
    const list=[]
    return {
      add(g,tint,x,y,z,angle=0){
        g.rotateZ(angle).translate(x,y,z)
        const {position:p,uv,normal:n}=g.attributes,col=new T.Color(tint)
        const rgb=new T.BufferAttribute(new Float32Array(p.count*3),3)
        for(let i=0;i<p.count;i++){
          const a=p.getX(i),b=p.getY(i),d=p.getZ(i)
          const light=Math.max(.18,Math.min(1,1+d*.47))*(.84+.12*n.getZ(i)+.13*n.getY(i))
          rgb.setXYZ(i,col.r*light,col.g*light,col.b*light)
          uv.setXY(i,a*.42+d*.26,b*.66+d*.45)
        }
        g.setAttribute('color',rgb)
        list.push(g)
      },
      finish(){
        const g=own(mergeGeometries(list))
        for(const piece of list)piece.dispose()
        return g
      }
    }
  }
  const oak=batch(),bolts=batch(),wedges=batch()
  const board=(w,h,d)=>new T.BoxGeometry(w,h,d)
  for(const x of [-3,-1,1,3]){
    oak.add(board(.135,4.32,.235),0xa48159,x,0,-.26)
    for(const y of [-2,0,2]){
      bolts.add(board(.22,.149,.046),0x594336,x,y,-.088)
      bolts.add(new T.CylinderGeometry(.051,.064,.04,6).rotateX(Math.PI/2),0xd7ac68,x,y,-.049,.19*x)
    }
  }
  for(const y of [-2,0,2]){
    oak.add(board(7.8,.184,.23),0xcd9867,0,y,-.232)
    oak.add(board(7.8,.14,1.57),0xa37555,0,y,-1.136)
  }
  for(const side of [-1,1])wedges.add(board(.39,.23,.555),0xc18d61,side*.52,.196,-.382,side*.49)
  const upright=new T.Group()
  scene.add(upright)
  mesh(upright,oak.finish(),timber)
  mesh(upright,bolts.finish(),iron)
  const pair=wedges.finish()
  const chocks=Array.from({length:6},()=>mesh(scene,pair,timber))

  const shell=batch(),bands=batch(),cork=batch()
  const lathe=profile=>new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),48).rotateX(Math.PI/2)
  const profile=z=>.94-.078*(z+.86)**2
  shell.add(lathe(Array.from({length:11},(_,i)=>{const z=-1.76+i*.176;return [profile(z),z]})),0x96633c,0,0,0)
  for(const z of [-1.63,-1.11,-.68,-.31,-.029]){
    const w=z>-.2?.06:.043,r=profile(z-w),q=profile(z+w)
    bands.add(lathe([[r-.009,z-w],[r+.025,z-w],[q+.025,z+w],[q+.009,z+w]]),0x59463d,0,0,0)
  }
  for(let i=0;i<12;i++){
    const a=tau*i/12+.14
    bands.add(new T.SphereGeometry(.019,8,5),0xcea679,.85*Math.sin(a),.85*Math.cos(a),.069)
  }
  bands.add(new T.CylinderGeometry(.073,.084,.047,16).rotateX(Math.PI/2),0x5a4635,0,-.677,.023)
  cork.add(new T.CylinderGeometry(.053,.061,.096,16).rotateX(Math.PI/2),0xc8905b,0,-.677,.061)
  const body=shell.finish(),hoops=bands.finish(),bung=cork.finish()
  const halo=own(new T.TorusGeometry(.883,.018,6,64))
  const headsById=Array.from({length:6},(_,i)=>{
    const g=new T.Group()
    scene.add(g)
    mesh(g,body,timber)
    mesh(g,hoops,iron)
    mesh(g,own(cask(i+1)),hide)
    const plug=mesh(g,bung,timber)
    const ring=mesh(g,halo,picked)
    ring.position.z=.085
    const image=document.createElement('canvas')
    image.width=image.height=256
    const ctx=image.getContext('2d')
    const map=own(new T.CanvasTexture(image))
    map.colorSpace=T.SRGBColorSpace
    const paint=own(new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
    mesh(g,own(new T.PlaneGeometry(1.57,1.57)),paint).position.z=.013
    return {g,plug,ring,map,ctx,paint}
  })
  function write(item){
    const obj=headsById[item.id-1]
    inscription(obj.ctx,item)
    obj.map.needsUpdate=true
  }
  if(!document.fonts.check('500 80px Caveat'))document.fonts.load('500 80px Caveat').then(()=>{
    if(disposed||!items)return
    items.forEach(write)
    render()
  }).catch(()=>{})

  function layout(progress){
    for(const [i,item] of items.entries()){
      const {g,ring,plug,paint}=headsById[item.id-1]
      const [col,row]=pos(i),[x,y]=[col*pitch,row-1+.888*radius+.108]
      const start=animation?.from[item.id-1]
      const u=start?progress:1
      const ease=smooth(u)
      const bump=Math.sin(Math.PI*ease)
      const moving=start&&start.slot!==i
      g.visible=!item.empty||!!(start?.served&&u<1)
      ring.visible=!!item.selected
      chocks[i].position.set(x,row-1,0)
      chocks[i].scale.setScalar(radius)
      g.scale.setScalar(radius)
      g.position.set(x,y,0)
      g.rotation.set(0,0,0)
      plug.position.z=0
      paint.opacity=1
      if(start?.served&&u<1){
        // Lift the pair clear of their chocks, then roll out to either
        // side. Keep the old inscriptions in view until both have gone.
        const direction=col||(row===1?-1:1)
        g.position.z=smooth(u*3)*2.05
        g.position.y+=.16*bump
        g.position.x+=direction*(2.3*pitch-Math.abs(x))*smooth((u-.2)/.8)
        g.rotation.z=-direction*ease*.63
      }else if(moving&&u<1){
        const [sx,sy]=pos(start.slot)
        g.position.x+=(sx-col)*pitch*(1-ease)
        g.position.y+=(sy-row)*(1-ease)+.28*Math.sign(col-sx)*bump
        g.position.z=(.22+.13*item.id)*bump
        g.rotation.z=(col-sx)*-.12*bump
      }else if(start?.reveal&&u<1){
        g.position.z=.16*bump
        g.rotation.z=.035*bump
        plug.position.z=.22*bump
        if(item.note)paint.opacity=.3+.7*ease
      }
    }
  }
  function size(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h||disposed)return
    const scale=Math.min(2,devicePixelRatio||1)
    if(width===Math.round(w*scale)&&height===Math.round(h*scale))return
    width=Math.round(w*scale);height=Math.round(h*scale)
    if(canvas.width!==width||canvas.height!==height)renderer.setSize(width,height,false)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    pitch=4*camera.aspect/3
    radius=Math.min(1,pitch*.5)
    upright.scale.x=pitch*.5
  }
  function tick(time){
    const u=animation.progress=T.MathUtils.clamp((time-animation.start)/animation.duration,0,1)
    layout(u)
    render()
    if(u<1)frame=requestAnimationFrame(tick)
    else animation=null
  }
  const observer=new ResizeObserver(()=>{
    const oldW=width,oldH=height
    size()
    if(items&&(width!==oldW||height!==oldH)){layout(animation?.progress??1);render()}
  })
  observer.observe(canvas)
  function draw(next,motion=true){
    if(disposed)return
    cancelAnimationFrame(frame)
    animation=null
    const old=items
    items=next.map(item=>({...item}))
    const from=[]
    let reorder=false,reveal=false,serve=false
    for(const [i,item] of items.entries()){
      const slot=old?.findIndex(obj=>obj.id===item.id)??-1
      const before=old?.[slot]
      const changed=before?.note!==item.note||before?.marked!==item.marked
      if(!item.empty&&(changed||!before||before.empty))write(item)
      if(slot<0)continue
      if(i!==slot)reorder=true
      const show=!!item.note&&item.note!==before.note||item.marked!==before.marked||item.selected&&!before.selected
      if(show)reveal=true
      const served=item.empty&&!before.empty
      if(served)serve=true
      from[item.id-1]={slot,reveal:show,served}
    }
    if(motion&&!reduce.matches&&(reorder||reveal||serve)){
      animation={start:performance.now(),duration:reorder?580:serve?360:235,from,progress:0}
    }
    if(!width)size()
    if(animation)tick(performance.now())
    else {layout(1);render()}
  }
  return {draw,dispose(){
    disposed=true
    cancelAnimationFrame(frame)
    observer.disconnect()
    for(const resource of resources)resource.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }}
}
