import * as T from 'three'
import {paintSign} from './chalk-sign.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {sampleCock as workingCock} from './drawtap.js'

const pi=Math.PI
const loader=new T.TextureLoader()
function grain(source,ready) {
  const tex=loader.load('materials/'+source,ready)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  return tex
}
function makeCanvas(size) {
  const image=document.createElement('canvas')
  image.width=image.height=size
  return image.getContext('2d',{willReadFrequently:true})
}
// Cask heads turn a few degrees as they settle on their chocks. The bung
// turns with the head, but cellar hands still chalk the number upright.
const roll=[-.062,.036,.098,-.047,-.091,.071]
const spiles=[0,-.29,0,.274,0,0]
function weathering(c,i){
  c.save()
  c.translate(256,256)
  // Brands survive under the chalk, in slightly different places on the oak.
  const stamp=['D.S.','240 L','','','D.S.','240 L'][i]
  if(stamp){
    c.save()
    c.translate(i%2?148:-149,36-9*i)
    c.rotate(roll[i]*1.5)
    c.font='bold 24px monospace'
    c.fillStyle='#120d09af'
    c.textAlign='center'
    c.fillText(stamp,0,0,58)
    c.fillRect(-28,4,55,1.7)
    c.restore()
  }
  if(i===3){
    // An old cooper's burn below Lucie's chalk heart.
    c.save()
    c.translate(-143,53)
    c.rotate(-.15)
    c.scale(1,.85)
    c.strokeStyle='#180b03a1'
    c.lineWidth=2
    for(const r of [29,33]){
      c.beginPath()
      c.arc(0,0,r,0,2*pi)
      c.stroke()
    }
    c.textAlign='center'
    c.fillStyle='#190903cb'
    c.font='bold 23px Georgia,serif'
    c.fillText('D S',0,5)
    c.font='bold 11px Georgia,serif'
    c.fillText('240 L',0,20)
    c.fillRect(-11,-16,22,1.8)
    c.restore()
  }
  if(spiles[i]){
    c.translate(spiles[i]*512/1.4,.46*512/1.4)
    if(i===3){
      const shadow=c.createRadialGradient(12,20,4,12,20,55)
      shadow.addColorStop(0,'#120907cd')
      shadow.addColorStop(1,'#150a0600')
      c.fillStyle=shadow
      c.fillRect(-43,-35,110,110)
    }
    const wash=c.createRadialGradient(0,0,12,0,5,39)
    wash.addColorStop(0,'#190d05cd')
    wash.addColorStop(1,'#21130800')
    c.fillStyle=wash
    c.fillRect(-42,-40,84,85)
    const stain=c.createLinearGradient(0,6,0,64)
    stain.addColorStop(0,'#2d15098a')
    stain.addColorStop(1,'#2d150900')
    c.fillStyle=stain
    for(let j=-3;j<4;j++) c.fillRect(j*4,7,4+Math.sin(j+i),34+21*Math.cos(j*4+i))
  }
  c.restore()
}
function chalk(i) {
  const c=makeCanvas(512), tex=new T.CanvasTexture(c.canvas)
  tex.colorSpace=T.SRGBColorSpace
  tex.anisotropy=4
  const mark=new T.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false,depthWrite:false})
  const obj=new T.Mesh(new T.PlaneGeometry(1.4,1.4),mark)
  let last
  obj.label=(age,empty,refresh=false,name='',due=false,heart=false,signature)=>{
    const state=JSON.stringify([age,empty,name,due,heart,signature])
    if(state===last&&!refresh)return
    last=state
    c.clearRect(0,0,512,512)
    weathering(c,i)
    c.save()
    c.translate(256,238);c.rotate([-.042,.026,-.08,-.1,.05,-.07][i])
    c.fillStyle=empty?'#e2d5ba':'#fff5d9'
    c.shadowBlur=13;c.shadowColor='rgba(14,8,3,.97)'
    c.textAlign='center'
    if(name){
      c.font='500 78px Caveat'
      c.fillText(name,signature?-45:0,-115,signature?232:322)
      c.translate(0,22)
    }
    c.font='500 '+(name?157:198)+'px Caveat'
    c.fillText('0'+(i+1),0,2)
    c.font='500 93px Caveat'
    c.fillText(age,0,122,345)
    c.lineCap='round';c.lineWidth=3.5;c.strokeStyle='#dfd0ae'
    c.beginPath();c.moveTo(-75,32);c.quadraticCurveTo(-30,25,78,29);c.stroke()
    if(heart){
      c.save()
      c.translate(-149,-51)
      c.rotate(-.29)
      c.strokeStyle='#ffe2d1'
      c.lineWidth=8
      c.beginPath()
      c.moveTo(4,41)
      c.bezierCurveTo(-52,-7,-39,-60,1,-18)
      c.bezierCurveTo(38,-59,57,-26,1,47)
      c.stroke()
      c.lineWidth=2
      c.translate(3,2)
      c.stroke()
      c.restore()
    }
    if(due){
      c.strokeStyle='#ffda89';c.lineWidth=7
      c.beginPath()
      for(let j=0;j<=10;j++){
        const a=j*pi/5-1.3, r=j%2?14:32
        c.lineTo(151+r*Math.cos(a),-46+r*Math.sin(a))
      }
      c.stroke()
    }
    c.restore()
    if(signature)paintSign(c,signature)
    c.globalCompositeOperation='destination-out'
    for(let k=0;k<19500;k++){
      c.fillStyle='rgba(0,0,0,'+Math.random()*.84+')'
      c.fillRect(Math.random()*512,Math.random()*512,Math.random()*2+1,Math.random()*4+1)
    }
    c.globalCompositeOperation='source-over'
    tex.needsUpdate=true
    mark.opacity=empty ? .85 : .98
  }
  return obj
}
function oxidizedIron(){
  const c=makeCanvas(256)
  let seed=442
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  c.fillStyle='#605e58'
  c.fillRect(0,0,256,256)
  for(let n=0;n<500;n++){
    const x=rand()*256, y=rand()*256
    c.fillStyle=n%3?'#28221d30':'#b86a3738'
    c.beginPath()
    c.ellipse(x,y,rand()*19,rand()*26,rand(),0,2*pi)
    c.fill()
  }
  for(let n=0;n<12000;n++){
    c.fillStyle=n%2?'#d9b08a51':'#0c0d1052'
    c.fillRect(rand()*256,rand()*256,1,1+rand()*3)
  }
  const tex=new T.CanvasTexture(c.canvas)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.colorSpace=T.SRGBColorSpace
  return tex
}

// A little miner's lamp hung from the end of the rail. Bake the warm
// reflected light on the cage, rolled brass edges and hook in one draw.
function inspectionLamp(scene){
  const x=-3.084,y=1.604,z=1.203
  const iron=0x35251e,brass=0x744526,parts=[]
  function add(g,tint,px,py,pz,rx=0,ry=0){
    g.rotateX(rx).rotateY(ry).translate(px-x,py-y,pz-z)
    const {position:p,normal:n}=g.attributes
    const color=new T.BufferAttribute(new Float32Array(p.count*3),3)
    const base=new T.Color(tint),edge=new T.Color(0xff9936)
    for(let i=0;i<p.count;i++){
      const u=p.getX(i),h=p.getY(i),v=p.getZ(i)
      const a=n.getX(i),b=n.getY(i),d=n.getZ(i)
      const key=Math.max(0,.53*d-.68*a+.52*b)
      const lit=Math.max(0,-(a*u+b*h+d*v)/Math.hypot(u,h,v))
      const c=base.clone().multiplyScalar(.26+key*.54)
      c.add(edge.clone().multiplyScalar(lit*lit*1.2+key**16*.4))
      color.setXYZ(i,c.r,c.g,c.b)
    }
    g.setAttribute('color',color)
    parts.push(g)
  }
  function turned(profile,mat){
    add(new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),20),mat,x,y,z)
  }
  turned([[0,-.239],[.134,-.239],[.139,-.216],[.116,-.205],[.116,-.155],
    [.131,-.149],[.129,-.13],[.082,-.128],[.07,-.115],[0,-.115]],brass)
  turned([[0,.134],[.131,.134],[.136,.151],[.096,.183],[.085,.239],
    [.108,.254],[.108,.264],[.059,.282],[.041,.293],[0,.293]],iron)
  const wire=(a,b,r,mat=iron)=>{
    const start=new T.Vector3(...a),end=new T.Vector3(...b)
    const path=new T.LineCurve3(start,end)
    add(new T.TubeGeometry(path,1,r,6),mat,x,y,z)
  }
  for(let i=0;i<6;i++){
    const u=.111*Math.sin(i*pi/3+.48),v=.111*Math.cos(i*pi/3+.48)
    wire([u,-.142,v],[u,.15,v],.008)
  }
  for(let i=0;i<10;i++){
    const a=i*pi/5
    wire([.096*Math.sin(a),.17,.096*Math.cos(a)],[.082*Math.sin(a),.247,.082*Math.cos(a)],.008,brass)
  }
  for(const [v,r] of [[-.126,.112],[.131,.112],[-.044,.115],[.036,.115],[.156,.127]]){
    add(new T.TorusGeometry(r,.005,5,20),brass,x,y+v,z,pi/2)
  }
  add(new T.TorusGeometry(.058,.008,6,20),brass,x,y+.336,z)
  add(new T.TorusGeometry(.079,.013,6,20,pi*1.4),iron,x,y+.432,z,.71,pi/2)
  wire([0,.645,-.37],[0,.645,.067],.018)
  wire([0,.437,.052],[0,.645,.052],.018)
  wire([0,.645,-.318],[0,.477,.052],.012)

  // A hot centre and cooler edges, with a soft diffusion in the dusty air.
  const glass=new T.LatheGeometry([[.067,-.12],[.087,-.083],[.092,-.028],[.083,.066],[.081,.14]]
    .map(p=>new T.Vector2(...p)),20)
  const white=new T.BufferAttribute(new Float32Array(glass.attributes.position.count*3).fill(1),3)
  parts.push(glass.setAttribute('color',white))
  const mantle=new T.MeshBasicMaterial({toneMapped:false,vertexColors:true})
  mantle.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec2 lampN;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      lampN=vec2((normalMatrix*normal).z,color.b>.95?position.y:2.);`)
    shader.fragmentShader='varying vec2 lampN;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      float core=smoothstep(.23,.94,lampN.x-2.8*abs(lampN.y+.028));
      if(lampN.y<1.)outgoingLight=mix(vec3(1.,.198,.018),vec3(1.,.94,.61),core);
      #include <opaque_fragment>`)
  }
  const mesh=new T.Mesh(mergeGeometries(parts),mantle)
  mesh.position.set(x,y,z)
  const flame=new T.PointLight(0xff9a38,4.1,3.57)
  flame.position.set(x+.073,y,z+.274)
  const c=makeCanvas(128)
  const wash=c.createRadialGradient(64,64,0,64,64,64)
  for(const [stop,alpha] of [[0,.7],[.14,.47],[.35,.15],[.62,.058],[1,0]])
    wash.addColorStop(stop,'rgba(255,255,255,'+alpha+')')
  c.fillStyle=wash
  c.fillRect(0,0,128,128)
  const halo=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c.canvas),
    color:0xff8527,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
  halo.position.set(x,y,z+.144)
  halo.scale.set(1.41,1.58,1)
  scene.add(mesh,flame,halo)
}
// Mesh a recessed head and its projecting coopered rim. UVs are radial in one
// of the six square cells so each cask keeps its own knots and tide marks.
function headGeo(i) {
  const profile=[[0,0],[.35,0],[.69,0],[.718,0],[.728,.056],[.745,.077],[.815,.075],[.826,.079],[.842,.079],[.85,.053]]
  const positions=[],uv=[],indices=[]
  const count=64
  for(let j=0;j<profile.length;j++){
    const [r,z]=profile[j]
    for(let n=0;n<=count;n++){
      const a=n*pi*2/count,x=Math.cos(a)*r,y=Math.sin(a)*r
      positions.push(x,y,z)
      uv.push((i%3+.5+x/1.715)/3,(1-Math.floor(i/3)+.5+y/1.715)/2)
      if(j&&n){
        const v=j*(count+1)+n
        indices.push(v-count-2,v-1,v,v-count-2,v,v-count-1)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(indices);geo.computeVertexNormals()
  return geo
}
export function rack(scene,invalidate){
  const heads=grain('heads.webp',invalidate)
  const wood=grain('rough_wood.jpg',invalidate)
  const sides=grain('rough_wood.jpg',invalidate)
  sides.repeat.set(2.5,1.2)
  const oak=new T.MeshStandardMaterial({color:0xb39371,map:wood,roughness:.93,bumpMap:wood,bumpScale:.018})
  const staves=new T.MeshStandardMaterial({color:0xd7bc9d,map:sides,bumpMap:sides,bumpScale:.027,roughness:.86})
  const oxidation=oxidizedIron()
  const iron=new T.MeshStandardMaterial({metalness:.42,roughness:.68,map:oxidation,bumpMap:oxidation,bumpScale:.005})
  const brass=new T.MeshStandardMaterial({color:0xd9ac5b,metalness:.52,roughness:.37,bumpMap:oxidation,bumpScale:.003})
  const seam=new T.MeshStandardMaterial({color:0x180e0b,roughness:.94})
  const groups=new Map()
  const stores=new T.Group()
  // Preserve the shared vertices of each curved surface when batching.
  // The bevelled timber is the only unindexed shape in the rack.
  let bevelIndex
  function add(geo,mat,x,y,z,rx=0,ry=0,rz=0) {
    geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz);geo.translate(x,y,z)
    if(!groups.has(mat))groups.set(mat,[])
    groups.get(mat).push(geo)
  }
  function beam(x,y,z,w,h,d,a=0,mat=oak) {
    const geo=new RoundedBoxGeometry(w,h,d,1,.012)
    bevelIndex ??= new T.BufferAttribute(Uint16Array.from({length:geo.attributes.position.count},(_,i)=>i),1)
    geo.setIndex(bevelIndex)
    // Keep one timber scale across the long stretchers and short uprights.
    // Stretching one copy across six metres turned all the grain into stripes.
    if(mat===oak){
      const uv=geo.attributes.uv
      for(let i=0;i<uv.count;i++){
        const side=Math.floor(i*3/uv.count)
        const u=(side===0?d:w)*uv.getX(i), v=(side===1?d:h)*uv.getY(i)
        uv.setXY(i,u*.81+x*.26+z*.37,v*.81+y*.14)
      }
    }
    add(geo,mat,x,y,z,0,0,a)
  }
  function lathe(points,segments=48,start=0,arc=pi*2) {
    return new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),segments,start,arc).rotateX(pi/2)
  }
  function sampleCock(x,y){
    const rod=(top,bottom,h)=>new T.CylinderGeometry(top,bottom,h,12)
    add(rod(.071,.075,.017),iron,x,y,1.043,pi/2)
    add(rod(.049,.057,.032),brass,x,y,1.061,pi/2)
    add(rod(.024,.038,.145),brass,x,y,1.139,pi/2)
    add(new T.CylinderGeometry(.052,.052,.021,6),brass,x,y,1.086,pi/2)
    for(const z of [1.11,1.178])add(rod(.036,.035,.009),brass,x,y,z,pi/2)
    add(rod(.032,.03,.096),brass,x,y+.006,1.147)
    add(rod(.014,.017,.052),iron,x,y+.074,1.147)
    add(rod(.036,.033,.011),brass,x,y+.053,1.147)
    add(rod(.012,.012,.149),brass,x,y+.099,1.147,0,0,pi/2)
    for(const side of [-1,1])add(new T.SphereGeometry(.018,10,7),brass,x+.074*side,y+.099,1.147)
    add(rod(.021,.021,.021),iron,x,y+.103,1.147)
    add(new T.SphereGeometry(.021,10,8),brass,x,y,1.207)
    add(rod(.022,.023,.083),brass,x,y-.026,1.207)
    add(rod(.026,.026,.014),brass,x,y-.066,1.207)
    add(rod(.018,.018,.003),seam,x,y-.073,1.207)
  }
  for(const z of [-.74,.74]){
    for(const x of [-3.06,3.06])beam(x,1.35,z,.16,2.66,.24)
    for(const y of [.275,2.239]){
      beam(0,y,z,.176,6.4,.29,pi/2)
      for(const x of [-3.04,-1,1,3.04]){
        beam(x,y,z+.14,.146,.172,.017,0,iron)
        add(new T.CylinderGeometry(.042,.042,.034,6),iron,x,y,z+.16,pi/2)
      }
    }
    for(const x of [-2,0,2])for(const y of [.442,2.405])for(const k of [-1,1]){
      const skew=Math.sin(9*x+5*y+k)
      beam(x+(.536+.014*skew)*k,y,z+.024*skew,.31,.259,.29,k*(.46+.045*skew))
    }
  }
  for (const x of [-3.06,-1.02,1.02,3.06]){
    beam(x,.114,0,.284,.218,1.95)
    beam(x,2.18,0,.166,.155,1.83)
  }
  const targets=[]
  for(let i=0;i<6;i++){
    const x=(i%3-1)*2,y=i<3?3.212:1.25
    const mat=new T.MeshStandardMaterial({map:heads,bumpMap:heads,bumpScale:.026,roughness:.83})
    const geo=headGeo(i).rotateZ(roll[i])
    const face=new T.Mesh(geo,mat)
    face.position.set(x,y,1.034)
    face.receiveShadow=true
    stores.add(face.clone())
    scene.add(face);targets.push(face)
    add(geo.clone(),mat,x,y,-1.034,0,pi)
    const mark=chalk(i)
    face.userData.mark=mark
    mark.position.set(x,y,1.041)
    scene.add(mark)
    const radius=z=>.955-.091*z*z
    const body=Array.from({length:13},(_,j)=>{
      const z=(j-6)*.18
      return [radius(z),z]
    })
    const skin=lathe(body)
    const uv=skin.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)+i*.179,uv.getY(j)+i*.317)
    add(skin,staves,x,y,0)
    for(let j=0;j<28;j++){
      const a=2*pi*j/28
      const strip=new T.LatheGeometry(body.map(([r,z])=>new T.Vector2(r+.0015,z)),1,a,.007)
      add(strip,seam,x,y,0,pi/2)
    }
    for(const axis of [-1.037,-.73,-.356,.356,.73,1.037]){
      const z=axis+(Math.abs(axis)>1?0:.028*Math.sin(i*2+axis*8))
      const w=Math.abs(z)>1?.06:.044
      const r=radius(z-w),q=radius(z+w)
      const hoop=lathe([[r-.005,z-w],[r+.017,z-w],[q+.017,z+w],[q-.005,z+w]])
      const uv=hoop.attributes.uv
      for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*8+i*.37,uv.getY(j)+z*.51)
      add(hoop,iron,x,y,0)
      // The hoop ends overlap at one short, hand-riveted join.
      const a=1.42+i*2.62+z*3.06
      add(lathe([[r+.015,z-w],[r+.028,z-w],[q+.028,z+w],[q+.015,z+w]],4,a-.116,.232),iron,x,y,0)
      for(const t of [a-.064,a+.064]){
        const rad=radius(z)+.03
        add(new T.CylinderGeometry(.017,.023,.013,8),iron,x+rad*Math.sin(t),y-rad*Math.cos(t),z,0,0,t+pi)
      }
    }
    const bx=x+.645*Math.sin(roll[i]),by=y-.645*Math.cos(roll[i])
    add(new T.CylinderGeometry(.067,.077,.055,16),oak,bx,by,1.057,pi/2)
    if(i===3){
      const tap=workingCock(x+spiles[i],y-.46)
      face.userData.cock=tap
      face.userData.shelf=wood
      scene.add(tap)
    }else if(spiles[i])sampleCock(x+spiles[i],y-.46)
    add(new T.CylinderGeometry(.064,.084,.052,16),oak,x,y+.966,0)
  }
  inspectionLamp(scene)
  for(const [mat,geos] of groups){
    const mesh=new T.Mesh(mergeGeometries(geos),mat)
    mesh.castShadow=mesh.receiveShadow=true
    scene.add(mesh)
    stores.add(mesh.clone())
    for (const g of geos)g.dispose()
  }
  for(const side of [-1,1]){
    const bank=stores.clone()
    bank.rotation.y=-side*Math.PI/2
    bank.position.set(side*5.05,0,side>0?8.45:6.36)
    bank.scale.setScalar(side>0 ? .425 : .696)
    scene.add(bank)
  }
  return targets
}
