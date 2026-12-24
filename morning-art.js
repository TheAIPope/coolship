// At the end of the cellar table, facing the pale light of the yard.
// The tiny cask, glasses and sealed note are distinct pickable meshes.
// A soft-focus alcove and window are painted once, off the render path.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {sampleCock,restingGlass} from './drawtap.js'
import {stain} from './night-still.js'
import {paintSign} from './chalk-sign.js'

const {PI:pi,cos,sin}=Math
const canvas2=(w,h=w)=>{
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')
}
function gradient(g,...inks){
  inks.forEach((ink,i)=>g.addColorStop(i/(inks.length-1),ink))
  return g
}
function glow(c,x,y,r,...inks){
  c.fillStyle=gradient(c.createRadialGradient(x,y,0,x,y,r),...inks)
  c.fillRect(x-r,y-r,r*2,r*2)
}
function flecks(c,w,h){
  for(let i=0;i<3100;i++){
    c.fillStyle=i%2?'#5f2e0c18':'#fffbd861'
    c.fillRect(i*53.113%w,i*i*63.57%h,1+i%3,1.6)
  }
}
function windowLight(){
  const c=canvas2(960,420)
  c.fillStyle='#27160e';c.fillRect(0,0,960,420)
  // Flemish bond. Warm lime joints and a high, inset sash.
  for(let j=0;j<20;j++)for(let i=0;i<=20;i++){
    const x=i*50-(j%2)*25,y=j*21
    const v=48+16*sin(i*36+j*17)
    c.fillStyle='rgb('+v+' '+v*.51+' '+v*.35+')'
    c.fillRect(x,y,48,18)
    c.fillStyle='#87573d80';c.fillRect(x,y+18,50,2)
  }
  const x=510,y=33,w=225,h=270
  c.fillStyle='#27160e';c.fillRect(x-18,y,w+36,h+18)
  c.fillStyle=gradient(c.createLinearGradient(x,y,x,y+h),'#e3edf1','#fff8d8','#ffc585','#ca8551')
  c.fillRect(x,y,w,h)
  c.save()
  c.beginPath();c.rect(x,y,w,h);c.clip()
  // Roof line and bare branches in the orchard.
  c.fillStyle='#74472d'
  c.beginPath();c.moveTo(x-5,145);c.lineTo(x+103,225);c.lineTo(x+103,319);c.lineTo(x-5,319);c.fill()
  c.fillRect(x+36,131,17,61)
  c.strokeStyle='#79472c'
  function shoot(x,y,r,a){
    const u=x+cos(a)*r,v=y+sin(a)*r
    c.lineWidth=r*.088
    c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
    if(r>14){
      shoot(u,v,r*.76,a-.41)
      shoot(u,v,r*.68,a+.57)
    }
  }
  shoot(732,301,98,-1.88)
  c.restore()
  c.fillStyle='#482819'
  for(let i=0;i<5;i++)c.fillRect(x-3+i*60,y,i===2?13:6,h)
  for(let i=0;i<3;i++)c.fillRect(x,y+h-i*77,w,6)
  c.fillStyle='#24120b';c.fillRect(x-32,310,w+64,26)
  c.fillStyle='#b47946';c.fillRect(x-32,310,w+64,6)
  for(let i=0;i<4;i++){
    const x=36+i*115
    c.fillStyle='#170c0a';c.fillRect(x,0,106,420)
    for(let j=0;j<4;j++){
      for(let b=0;b<4;b++){
        const x1=x+b*23+6,y=100*j+99
        const ht=52+8*sin(3.9*i+7.5*b+1.7*j)
        c.fillStyle='#120c07'
        c.fillRect(x1,y-ht,20,ht);c.fillRect(x1+6,y-ht-26,7,28)
        c.beginPath();c.arc(x1+10,y-ht,10,0,2*pi);c.fill()
        c.fillStyle='#8d593b';c.fillRect(x1+17,y-ht-3,3,ht)
        c.fillStyle='#a67642';c.fillRect(x1+7,y-ht-26,7,4)
        if((i+j+b)%3){
          c.fillStyle='#b59964';c.fillRect(x1+2,y-ht+13,16,21)
          c.fillStyle='#582416';c.fillRect(x1+3,y-ht+23,14,5)
        }
      }
      c.fillStyle='#3f2316';c.fillRect(x,j*100,110,10)
      c.fillStyle='#80512f';c.fillRect(x,j*100,108,3)
    }
    c.fillStyle='#4f2e1d';c.fillRect(x+101,0,12,420)
    c.fillStyle='#96603f';c.fillRect(x+111,0,2,420)
  }
  glow(c,603,133,285,'#ffffeee9','#ffbd643d','#ffbb5500')
  const image=canvas2(960,420)
  image.filter='blur(2px)'
  image.drawImage(c.canvas,-6,-6,972,432)
  return image.canvas
}
function oakFace(c,heads,d){
  c.fillStyle='#7e4b2a';c.fillRect(0,0,512,512)
  const i=T.MathUtils.clamp((Number(d.number)||1)-1,0,5)
  if(heads.naturalWidth)c.drawImage(heads,(i%3)*512,Math.floor(i/3)*512,512,512,0,0,512,512)
  glow(c,252,234,273,'#18070312','#1205021a','#13070167')
  glow(c,256,394,69,'#150601','#220a0277','#18080100')
  c.save()
  c.translate(248,188);c.rotate(-.07)
  c.textAlign='center';c.shadowColor='#1e0803';c.shadowBlur=8
  c.lineCap='round';c.fillStyle='#fff7db';c.strokeStyle='#fff2d7'
  c.font='500 144px Caveat,serif'
  c.fillText(d.number?String(d.number).padStart(2,'0'):'',0,20,202)
  c.font='500 70px Caveat,serif'
  c.fillText(d.name||'De Smet',0,111,365)
  c.lineWidth=4
  c.beginPath();c.moveTo(-92,34);c.quadraticCurveTo(11,26,99,34);c.stroke()
  c.restore()
  if(Array.isArray(d.mark)&&d.mark.length){
    c.save();c.translate(-199,-44);c.scale(1.42,1.42);paintSign(c,d.mark);c.restore()
  }else if(d.mark==='heart'){
    c.beginPath();c.moveTo(359,159);c.bezierCurveTo(299,103,345,74,358,117)
    c.bezierCurveTo(397,79,417,116,359,159)
    c.lineWidth=7;c.strokeStyle='#fff8dc';c.stroke()
  }
  flecks(c,512,512)
}
function paper(w,h,letter){
  const c=canvas2(w,h)
  c.fillStyle=gradient(c.createLinearGradient(0,0,w,h),'#a0743f','#d2aa72','#f4da9e','#e9be78')
  c.fillRect(0,0,w,h)
  c.strokeStyle='#72370b';c.lineWidth=3
  if(letter){
    c.beginPath();c.moveTo(0,h);c.lineTo(w*.5,h*.24);c.lineTo(w,h);c.stroke()
    c.beginPath();c.moveTo(0,0);c.lineTo(w,0);c.lineTo(w*.51,h*.68)
    c.quadraticCurveTo(w*.5,h*.69,w*.48,h*.67);c.closePath()
    c.fillStyle=gradient(c.createLinearGradient(0,0,w,0),'#e0ba80','#f1d8a3','#ffe9bb')
    c.shadowColor='#481e0c';c.shadowOffsetY=3;c.shadowBlur=14;c.fill();c.stroke()
    c.shadowBlur=0;c.shadowOffsetY=0
    c.fillStyle='#491c13';c.font='italic 76px Georgia,serif'
    c.textAlign='center';c.fillText('Louise',w/2,89,w*.48)
    glow(c,w/2,h*.61,98,'#3a0e06','#57270ca0','#6d391000')
  }else{
    c.strokeRect(16,16,w-32,h-32)
    for(let y=66;y<305;y+=42){
      c.fillStyle='#5b301661';c.fillRect(31,y,w-61,3)
      for(let i=62;i<431;i+=11)c.fillRect(i,y-8-9*sin(y+i*2),7,12)
    }
    c.fillStyle='#671c0d';c.font='italic 59px Georgia,serif';c.fillText('De Smet',269,h-35,200)
  }
  flecks(c,w,h)
  return c.canvas
}
function sealArt(){
  const c=canvas2(192)
  glow(c,101,105,140,'#650d09','#a21c11','#751008')
  c.lineWidth=5;c.strokeStyle='#ee8751';c.fillStyle='#f5b870'
  c.beginPath();c.arc(96,96,82,0,2*pi);c.stroke()
  c.font='bold italic 130px Georgia,serif';c.textAlign='center';c.fillText('L',92,141)
  return c.canvas
}
const raw=['watch','signature','case']
function arrange(d){
  const has=id=>d.available.includes(id)
  const watch=has('watch'),signature=has('signature'),mail=has('case')
  // Keep the heavy keg on the same side as glasses are taken away.
  return {
    watch:[signature?-.51:mail?-.31:-.08,-.14,.32],
    signature:[watch?.59:mail?.23:0,.015,-.11],
    case:[watch?(signature?.22:.34):signature?-.26:0,watch||signature?.838:.08,-.116]
  }
}
const lathe=(p,n=48)=>new T.LatheGeometry(p.map(a=>new T.Vector2(...a)),n)
function add(parent,g,m,x=0,y=0,z=0){
  const o=g?new T.Mesh(g,m):new T.Group()
  o.position.set(x,y,z);parent.add(o)
  return o
}
const tex=image=>{
  const map=new T.CanvasTexture(image)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=2
  return map
}
function assemble(parent,pieces,m){
  const g=mergeGeometries(pieces)
  for(const piece of pieces)piece.dispose()
  add(parent,g,m)
}
const varnish=(map,color=0xffcf98)=>new T.MeshPhongMaterial({map,color,bumpMap:map,bumpScale:.006,specular:0x3e2415,shininess:20})
const ink=(image,color=0xffffff)=>new T.MeshLambertMaterial({map:tex(image),color})
const flat=(w,h)=>new T.PlaneGeometry(w,h).rotateX(-pi/2)
function smallCask(group,head,wood){
  const r=z=>.499-.24*z*z,side=.491,height=.654
  const profile=Array.from({length:14},(_,i)=>{
    const z=(i/13-.5)*side*2
    return [r(z),z]
  })
  const body=lathe(profile,64).rotateX(pi/2)
  const uv=body.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*2.62,uv.getY(i)*.83)
  const material=varnish(wood,0xe5ad7c)
  add(group,body,material,0,height)
  const iron=new T.MeshPhongMaterial({map:wood,color:0x74635d,specular:0xa48d74,shininess:16,bumpMap:wood,bumpScale:.006})
  const hoops=[]
  for(const z of [-.456,-.28,-.11,.11,.28,.456]){
    const half=Math.abs(z)>.4?.035:.023,a=z-half,b=z+half
    hoops.push(lathe([[r(a)-.002,a],[r(a)+.009,a],[r(a)+.012,a+.006],[r(b)+.012,b-.006],[r(b)+.008,b],[r(b)-.002,b]],64)
      .rotateX(pi/2).translate(0,height,0))
    for(const a of [.71+z*.33,.8+z*.33]){
      hoops.push(new T.CylinderGeometry(.009,.014,.014,8).rotateZ(a).translate(-(r(z)+.016)*sin(a),height+(r(z)+.016)*cos(a),z))
    }
  }
  const face=lathe([[.445,.004],[.44,.022],[.426,.024],[.4,.022],[.393,0],[.36,-.003],[0,-.003]],72).rotateX(pi/2)
  const {position:p,uv:uvs}=face.attributes
  for(let i=0;i<p.count;i++)uvs.setXY(i,.5+p.getX(i)/.89,.5+p.getY(i)/.89)
  add(group,face,varnish(head,0xfff1db),0,height,side)
  const chocks=[]
  for(const z of [-.326,.326]){
    chocks.push(new RoundedBoxGeometry(.987,.142,.147,1,.009).translate(0,.071,z))
    for(const sign of [-1,1]){
      chocks.push(new RoundedBoxGeometry(.286,.164,.14,1,.008).rotateZ(sign*.56).translate(sign*.34,.198,z))
      hoops.push(new T.CylinderGeometry(.023,.025,.032,6).rotateX(pi/2).translate(sign*.4,.08,z+.079))
    }
  }
  assemble(group,hoops,iron)
  assemble(group,chocks,varnish(wood,0xc89b71))
  add(group,new T.CylinderGeometry(.061,.053,.086,24),material,0,height+.49,0)
  const tap=sampleCock(0,0)
  tap.scale.setScalar(.0094)
  tap.position.set(0,height-.31,side+.152)
  group.add(tap)
}
function letter(group,note,seal){
  add(group,new RoundedBoxGeometry(.987,.018,.574,1,.004),new T.MeshLambertMaterial({color:0xc6a066}),0,.009)
  add(group,flat(.982,.57),ink(note),0,.0186)
  // The softened wax spreads unevenly past the brass die.
  const wax=lathe([[0,0],[.104,0],[.115,.006],[.112,.011],[.095,.027],[.084,.023],[0,.024]])
  const p=wax.attributes.position
  for(let i=0;i<p.count;i++){
    const a=Math.atan2(p.getX(i),p.getZ(i)),v=1+.066*sin(a*7)+.043*cos(a*11)
    p.setXYZ(i,p.getX(i)*v,p.getY(i),p.getZ(i)*v)
  }
  wax.computeVertexNormals()
  add(group,wax,new T.MeshPhongMaterial({color:0x961c0c,specular:0xff864c,shininess:18}),0,.018,.065)
  add(group,new T.CircleGeometry(.086,40).rotateX(-pi/2),ink(seal),0,.043,.065)
}
function pair(group,recipe,wood){
  add(group,flat(1.045,.795),ink(recipe,0xe4bf8c),0,.009)
  const pours=[]
  for(const side of [-1,1]){
    const stage=add(group,null,null,side*.229,.012,-side*.144)
    stage.scale.setScalar(.0283)
    const {glass,shade,setLiquid,uniforms}=restingGlass(stage,wood)
    glass.position.y=0;shade.position.y=-.055
    shade.raycast=()=>{}
    for(const item of stage.children)if(item!==glass&&item!==shade)item.visible=false
    pours.push(fruit=>{
      setLiquid(side<0?.58:.73,side<0?37:56,side<0?32:18)
      stain(uniforms.hue.value,fruit)
    })
  }
  return fruit=>pours.forEach(pour=>pour(fruit))
}
// Map the light from the sash and contact shadows onto one plane.
// The light can be repainted on selection without a shadow-map pass.
function lightMap(c,d){
  const s=c.canvas.width/4
  c.setTransform(s,0,0,s,s*2,s*1.5)
  c.clearRect(-2,-1.5,4,3)
  c.fillStyle=gradient(c.createLinearGradient(0,-1.5,0,1.5),'#120703cd','#2712034a','#41280c0f','#20090265')
  c.fillRect(-2,-1.5,4,3)
  c.save()
  c.transform(1,0,-.73,1,.16,0)
  c.fillStyle=gradient(c.createLinearGradient(0,-1.36,0,1.4),'#fff9b457','#ffa63c47','#ffad3717')
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    c.fillRect(-.79+i*.565,-1.34+j*.817,.487,.71)
  }
  c.restore()
  // Rings from earlier tastings still catch the light near the short edge.
  for(const [x,z] of [[-.73,.873],[-.773,.871],[.918,.633],[.805,.924]]){
    for(let i=0;i<41;i++){
      c.beginPath();c.arc(x,z,.19+sin(i*19)*.006,i*.16,i*.16+.1)
      c.lineWidth=.016
      c.strokeStyle=i%3?'#390d0464':'#ffe7a21b'
      c.stroke()
    }
  }
  function shadow(x,z,w,h,alpha){
    c.save();c.translate(x,z);c.scale(w,h);c.globalAlpha=alpha
    glow(c,0,0,1,'#0d0401','#100503dc','#17080200')
    c.restore()
  }
  for(const [id,[x,z,a]] of Object.entries(arrange(d))){
    if(!d.available.includes(id))continue
    c.save();c.translate(x,z);c.rotate(-a)
    if(id===d.selected)glow(c,0,0,.92,'#ffc152cc','#ffcc6275','#ffd07b00')
    shadow(-.08,.04,.82,id==='case'?.44:.61,.65)
    if(id==='watch'){
      shadow(-.54,.56,1.07,.86,.59)
      shadow(0,0,.91,.89,.87)
      for(const side of [-1,1])shadow(0,side*.326,.79,.206,.87)
    }else{
      const w=id==='case'?.493:.523,h=id==='case'?.286:.399
      c.fillStyle='#120603be';c.fillRect(-w-.024,-h+.008,w*2,h*2+.016)
    }
    c.restore()
  }
}
function build(renderer,images,request){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(24,1,.1,15)
  const ray=new T.Raycaster()
  const {head,room,note,seal,recipe}=images
  const wood=new T.TextureLoader().load(window.CELLAR_ASSETS?.['materials/rough_wood.jpg']||'materials/rough_wood.jpg',request)
  wood.wrapS=wood.wrapT=T.RepeatWrapping
  wood.colorSpace=T.SRGBColorSpace
  wood.anisotropy=2
  const barrelHead=tex(head.canvas)
  const wash=canvas2(768,576),light=tex(wash.canvas)
  const windowPlane=add(scene,new T.PlaneGeometry(6.86,3.00),new T.MeshBasicMaterial({map:tex(room)}),0,.38,-2.72)
  const sun=new T.DirectionalLight(0xffd085,5.2)
  const fill=new T.DirectionalLight(0xeee8e4,1.66)
  sun.position.set(1.7,1.8,-3);fill.position.set(-1.7,1.44,3.9)
  scene.add(sun,fill,new T.HemisphereLight(0xfff1e1,0x995b41,1.22))
  const boards=[]
  for(let i=0;i<7;i++){
    const g=new RoundedBoxGeometry(5,.077,.409,1,.007)
    const {position:p,uv}=g.attributes
    for(let j=0;j<p.count;j++)uv.setXY(j,p.getZ(j)*.93+i*.724,p.getX(j)*.62+i*.71)
    boards.push(g.translate(0,-.039,i*.413-1.12))
  }
  assemble(scene,boards,varnish(wood,0x965a36))
  add(scene,flat(4,3),new T.MeshBasicMaterial({map:light,transparent:true,depthWrite:false}),0,.001)
  const groups=Object.fromEntries(raw.map(id=>[id,add(scene)]))
  smallCask(groups.watch,barrelHead,wood)
  letter(groups.case,note,seal)
  const glasses=pair(groups.signature,recipe,wood)
  let last
  return {
    render(w,h,d){
      const pos=arrange(d)
      for(const [id,g] of Object.entries(groups)){
        g.visible=d.available.includes(id)
        const [x,z,a]=pos[id]
        g.position.set(x,0,z);g.rotation.y=a
      }
      if(last!==d){
        glasses(d.fruit)
        lightMap(wash,d)
        light.needsUpdate=barrelHead.needsUpdate=true
        last=d
      }
      const aspect=w/h
      camera.aspect=aspect
      // Compose for the short edge. Keep the envelope within reach even
      // in a shallow landscape crop. No letterboxing in tall orientation.
      const near=d.available.length===1&&d.available[0]!=='watch'?.81:1
      camera.fov=2*Math.atan(Math.max(.223,.270/aspect)*near)*180/pi
      camera.position.set(0,2.02,4.37);camera.lookAt(0,d.available.length===1&&d.available[0]==='case'?.224:.39,.15)
      camera.updateProjectionMatrix()
      windowPlane.scale.setScalar(Math.max(1,.87/aspect,.505*aspect))
      if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false)
      renderer.render(scene,camera)
    },
    hit(x,y,d){
      ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),camera)
      const hits=ray.intersectObjects(d.available.map(id=>groups[id]),true)
      for(const {object} of hits){
        let node=object
        while(node.parent!==scene&&node.visible)node=node.parent
        if(node.visible&&node.parent===scene)return raw.find(id=>groups[id]===node)
      }
    },
    dispose(){
      const all=new Set()
      scene.traverse(o=>{
        if(o.geometry)all.add(o.geometry)
        if(o.material)all.add(o.material)
        if(o.material?.map)all.add(o.material.map)
      })
      for(const item of all)item.dispose()
      renderer.dispose();renderer.forceContextLoss()
    }
  }
}

function fallback(canvas,{room,head,note,recipe,seal},request){
  const grain=new Image()
  grain.onload=request;grain.src=window.CELLAR_ASSETS?.['materials/rough_wood.jpg']||'materials/rough_wood.jpg'
  const c=canvas.getContext('2d')
  let spots=[]
  function disk(x,y,r,h,tint){
    c.fillStyle=tint;c.beginPath();c.ellipse(x,y,r,h,0,0,2*pi);c.fill()
  }
  function cup(x,y,i,red){
    c.save();c.translate(x,y)
    disk(0,0,21,6,'#1d0b04b0')
    c.strokeStyle='#fff0c9';c.lineWidth=1.6
    c.beginPath();c.moveTo(-25,-71);c.lineTo(-19,-1);c.quadraticCurveTo(0,6,19,-1);c.lineTo(25,-71)
    c.fillStyle='#fcf7dc4d';c.fill();c.stroke()
    c.save();c.clip()
    const colours=red?['#661509','#e16a36','#580a0b','#af3416','#f49049']:['#87511d','#ebb151','#8c330e','#d6721c','#fdbb38']
    c.fillStyle=gradient(c.createLinearGradient(-25,0,25,0),...colours)
    c.fillRect(-25,-49+i*4,50,44-i*4)
    c.fillStyle='#fff9da90';c.fillRect(-15,-75,3,62);c.fillRect(13,-75,2,62)
    c.restore()
    disk(0,-49+i*4,23,7,red?'#e7894a':'#ffce71')
    c.beginPath();c.ellipse(0,-71,25,7,0,0,2*pi);c.stroke()
    c.restore()
  }
  return {
    render(w,h,d){
      if(!c)return
      canvas.width=w;canvas.height=h
      const s=Math.min(w/320,h/225),pos=arrange(d)
      c.drawImage(room,0,0,w,h*.61)
      c.fillStyle=gradient(c.createLinearGradient(0,h*.5,0,h),'#492312','#bd8242','#5d2c17','#2d140b')
      c.fillRect(0,h*.51,w,h)
      if(grain.naturalWidth){
        c.save();c.translate(w,h*.51);c.rotate(pi/2)
        c.globalCompositeOperation='overlay'
        c.drawImage(grain,0,0,h*.49,w);c.restore()
      }
      c.setTransform(s,0,0,s,w/2,h/2)
      spots=[]
      for(const id of raw){
        if(!d.available.includes(id))continue
        const x=pos[id][0]*123,y=id==='watch'?-23:id==='case'?(d.available.length===1?31:73):-8
        c.save();c.translate(x,y)
        disk(0,id==='case'?4:53,91,24,'#16090475')
        if(id===d.selected)glow(c,0,0,108,'#ffeb8ef4','#ffcc7740','#fbe2aa00')
        if(id==='watch'){
          c.fillStyle=gradient(c.createLinearGradient(0,41,0,71),'#b7824f','#552a15','#391807');c.fillRect(-58,45,128,25)
          for(const n of [-46,59])disk(n,59,3,3,'#291507')
          const wood=gradient(c.createLinearGradient(0,-77,0,57),'#aa6934','#68402a','#391704')
          const iron=gradient(c.createLinearGradient(0,-77,0,57),'#ddbe89','#614b36','#17100b')
          for(let i=-22;i<14;i+=3){
            const r=61+6*cos(i*.11)
            disk(i,i*.5,r,r,i%12?wood:iron)
          }
          c.save();c.translate(14,7)
          c.beginPath();c.arc(0,0,61,0,pi*2);c.clip()
          c.drawImage(head.canvas,-61,-61,122,122)
          c.restore()
          disk(14,40,11,11,'#9e622b');disk(15,41,6,6,'#efb861')
          c.fillStyle='#d89248';c.fillRect(11,35,7,29);c.fillRect(1,31,25,4)
        }else if(id==='signature'){
          c.drawImage(recipe, -63,12,127,49)
          const red=d.fruit==='Sour cherries'||d.fruit==='Wild raspberries'
          cup(29,33,-1,red);cup(-25,49,1,red)
        }else{
          c.rotate(.08)
          c.drawImage(note,-70,-32,140,65)
          c.save();c.beginPath();c.arc(0,9,15,0,2*pi);c.clip();c.drawImage(seal,-15,-6,30,30);c.restore()
        }
        c.restore();spots.unshift({x,y,id})
      }
    },
    hit(x,y){
      const s=Math.min(canvas.width/320,canvas.height/225)
      return spots.find(t=>Math.abs((x-.5)*canvas.width/s-t.x)<72&&Math.abs((y-.5)*canvas.height/s-t.y)<(t.id==='case'?39:69))?.id
    },
    dispose(){grain.onload=null}
  }
}

export function morningArt(canvas,onTap){
  let renderer,disposed=false,frame,drag,current
  const images={room:windowLight(),head:canvas2(512),recipe:paper(512,392,false),note:paper(512,303,true),seal:sealArt()}
  const request=()=>{if(!disposed&&!frame)frame=requestAnimationFrame(paint)}
  const heads=new Image()
  const refresh=()=>{
    if(disposed||!current)return
    oakFace(images.head,heads,current)
    current={...current}
    request()
  }
  heads.onload=refresh;heads.src=window.CELLAR_ASSETS?.['materials/heads.webp']||'materials/heads.webp'
  document.fonts?.load('500 68px Caveat').then(refresh).catch(()=>{})
  try{
    const opts={alpha:true,antialias:true,powerPreference:'low-power'}
    const context=canvas.getContext('webgl2',opts)
    if(context)renderer=new T.WebGLRenderer({canvas,context,...opts})
  }catch{}
  const view=renderer?build(renderer,images,request):fallback(canvas,images,request)
  function paint(){
    frame=0
    if(disposed||!current)return
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const k=Math.min(window.devicePixelRatio||1,2,1024/w,900/h)
    view.render(Math.round(w*k),Math.round(h*k),current)
  }
  function down(e){
    if(drag||e.button!==0)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
    canvas.setPointerCapture(e.pointerId)
  }
  function move(e){
    if(drag?.id===e.pointerId&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8)drag=null
  }
  function end(e){
    move(e)
    if(drag?.id!==e.pointerId)return
    drag=null
    if(e.type!=='pointerup'||!current)return
    const b=canvas.getBoundingClientRect()
    // Try the exact mesh first. Let a thumb catch a narrow lip or
    // a paper corner when it missed the visible edge by a few pixels.
    for(const [dx,dy] of [[0,0],[0,-9],[0,9],[-9,0],[9,0]]){
      const key=view.hit((e.clientX-b.left+dx)/b.width,(e.clientY-b.top+dy)/b.height,current)
      if(key){onTap?.(key);return}
    }
  }
  const events={pointerdown:down,pointermove:move,pointerup:end,pointercancel:end,lostpointercapture:end,webglcontextrestored:request}
  const prior=canvas.style.touchAction
  canvas.style.touchAction='pan-y'
  for(const [key,fn] of Object.entries(events))canvas.addEventListener(key,fn)
  const observer=new ResizeObserver(request)
  observer.observe(canvas)
  return {
    show(d){
      if(disposed)return
      current={...d,available:raw.filter(id=>(d.available||raw).includes(id))}
      refresh()
    },
    dispose(){
      if(disposed)return
      disposed=true;heads.onload=null
      observer.disconnect()
      for(const [key,fn] of Object.entries(events))canvas.removeEventListener(key,fn)
      canvas.style.touchAction=prior
      cancelAnimationFrame(frame);view.dispose()
    }
  }
}
