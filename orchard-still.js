// Léa leaves a few pieces of the chosen fruit on the front plank. Each
// variety is built only when first seen. Three draws include the soft shadows.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const pi=Math.PI,v=(...xyz)=>new T.Vector3(...xyz)
// x, depth, radius, tilt, skin in light/shade. Last two numbers are the
// stem tip's x and length of the folded leaf (signed for direction).
const fruit={
  'Sour cherries':[
    [-.236,1.26,.052,.27,0xd72229,0x550313, -.124,-.184],
    [-.122,1.235,.057,-.16,0x970d24,0x420618,-.124,0],
    [-.043,1.319,.052,.45,0xdf2e23,0x82041f, .086,0],
    [.087,1.234,.056,-.24,0xc0101f,0x660319,.019,.188],
    [.185,1.327,.051,-.58,0x980b28,0x490919, .285,0]
  ],
  'Golden plums':[
    [-.168,1.224,.087,.18,0xffba39,0xa94a24,-.193,-.151],
    [.006,1.298,.09,-.85,0xfbb327,0xb64a18,.115,0],
    [.16,1.194,.083,-.36,0xf9d651,0xbf8134,.208,.123]
  ],
  'Orchard pears':[
    [-.107,1.245,.115,.125,0xe0bd4d,0xa2591a,-.163,-.135],
    [.154,1.282,.104,-1.313,0xc6bf57,0x9b6225,.37, .118]
  ],
  'Wild raspberries':[
    [-.223,1.316,.052,-1.07,0xd52545,0x7d091e],
    [-.125,1.233,.06,.472,0xe0323f,0x880b1e,-.177,-.153],
    [-.048,1.326,.059,.8,0xf5483c,0x980f28],
    [.048,1.223,.051,-.4,0xd71b48,0x850420,.125,.168],
    [.101,1.338,.056,-1.4,0xc11544,0x720414],
    [.205,1.249,.061,-.2,0xcb1123,0x690d16]
  ]
}
function tint(geo,bright,dark,amount){
  const p=geo.attributes.position,c=new T.Color(),a=new T.Color(dark),b=new T.Color(bright)
  const attr=new T.Float32BufferAttribute(new Float32Array(p.count*3),3)
  for(let i=0;i<p.count;i++){
    c.copy(a).lerp(b,T.MathUtils.clamp(amount(p.getX(i),p.getY(i),p.getZ(i),i),0,1))
    attr.setXYZ(i,c.r,c.g,c.b)
  }
  return geo.setAttribute('color',attr)
}
function leaf(stalk,start,length){
  const shape=new T.PlaneGeometry(1,1,2,12)
  const mid=[],p=shape.attributes.position
  for(let i=0;i<=12;i++){
    const t=i/12,f=Math.sin(pi*t)
    const pt=start.clone().add(v(t*length,.033*f-.041*t,.04*f))
    mid.push(pt)
    for(const j of [-1,0,1]){
      const w=.24*Math.abs(length)*f
      p.setXYZ(i*3+j+1,pt.x+j*w*.25,pt.y+j*w*.72-Math.abs(j)*w*.34,pt.z-j*w*.79)
    }
  }
  shape.computeVertexNormals()
  stalk.push(tint(shape,0xb6c04e,0x244521,(x,y,z,i)=>i%3===1?.48:(i%3)*.092))
  stalk.push(tint(new T.TubeGeometry(new T.CatmullRomCurve3(mid),12,.0018,4),0xd7c349,0x93a124,()=>.6))
}
function drupe(pear,cherry){
  const skin=new T.SphereGeometry(1,24,18),p=skin.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    const seam=Math.exp(-x*x*42)*Math.max(0,z)
    const dimple=Math.exp(-(x*x+z*z)*7)
    const neck=pear?1-.55*Math.max(0,Math.tanh((y+.04)*2.3)):1
    const r=neck*(1+.024*Math.cos(z*5+x*4)*Math.sin(y*5))
    p.setXYZ(i,x*r+(pear?.136*Math.max(0,y*y*y):0),
      (pear?1.266:cherry?.924:1.04)*y-(y>0?cherry?.277:.133:-.105)*dimple,
      (z-(pear?.025:.084)*seam)*r)
  }
  skin.computeVertexNormals()
  return skin
}
function raspberry(){
  const kernels=[]
  for(const [row,[r,y,n]] of [[.13,-.90,3],[.38,-.715,6],[.606,-.398,9],[.74,-.06,11],[.747,.316,12],[.646,.611,10]].entries()){
    for(let k=0;k<n;k++){
      const a=2*pi*(k+row*.445)/n
      const seed=new T.SphereGeometry(.24+.017*Math.sin(19*k+row),7,5)
      seed.translate(Math.cos(a)*r,y+.05*Math.sin(a*3),Math.sin(a)*r)
      kernels.push(seed)
    }
  }
  return mergeGeometries(kernels)
}
function arrange(group,name,shade){
  const cherry=name==='Sour cherries',pear=name==='Orchard pears',berry=name==='Wild raspberries'
  const sample=berry?raspberry():drupe(pear,cherry)
  const skins=[],stalks=[],shadows=[]
  for(const [i,[x,z,r,angle,light,dark,end,width]] of fruit[name].entries()){
    const geo=sample.clone()
    const speckle=berry?.22:cherry?.08:.135
    tint(geo,light,dark,(x,y,z,j)=>.57+y*.4-.29*x+Math.sin((j*j+17)*9.17)*speckle)
    geo.scale(r,r,r).rotateY(i*1.64-.21).rotateX(.225).rotateZ(angle)
    geo.computeBoundingBox()
    const base=-geo.boundingBox.min.y
    skins.push(geo.translate(x,base,z))
    shadows.push(new T.PlaneGeometry(r*3.9,r*2.9).rotateX(-pi/2).translate(x-r*.2,.001,z-r*.11))
    if(end===undefined)continue
    const a=v(0,pear?1.02:berry?.56:.53,0).multiplyScalar(r).applyAxisAngle(v(0,0,1),angle).add(v(x,base,z))
    const b=v(end,a.y+(cherry?.134:berry?.072:pear?.038:.051),berry?z-.04:z+.032)
    if(cherry&&i===1)b.z=fruit[name][0][1]+.032
    const mid=a.clone().lerp(b,.52).add(v(.021,.014,-.035))
    const stem=new T.TubeGeometry(new T.QuadraticBezierCurve3(a,mid,b),10,pear?.008:.0042,6)
    stalks.push(tint(stem,0xbdb250,0x4b3520,(x,y)=>cherry?y*2+.11:y*1.1))
    if(width)leaf(stalks,b,width)
  }
  const skin=new T.MeshPhongMaterial({vertexColors:true,shininess:cherry?67:berry?32:19,specular:cherry?0xa99086:berry?0x642537:0x574532})
  const leaves=new T.MeshPhongMaterial({vertexColors:true,shininess:8,side:T.DoubleSide,specular:0x273314})
  const contact=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false})
  const shadow=new T.Mesh(mergeGeometries(shadows),contact)
  shadow.renderOrder=-1
  group.add(new T.Mesh(mergeGeometries(skins),skin),new T.Mesh(mergeGeometries(stalks),leaves),shadow)
}

export function orchardStill(scene,shade){
  const bunches=new Map()
  let active
  return name=>{
    if(active?.name===name)return
    if(active)active.visible=false
    if(!Object.hasOwn(fruit,name)){active=null;return}
    if(!bunches.has(name)){
      const group=new T.Group()
      group.name=name
      arrange(group,name,shade)
      scene.add(group)
      bunches.set(name,group)
    }
    active=bunches.get(name)
    active.visible=true
  }
}

export function orchardFlat(c,name){
  if(!Object.hasOwn(fruit,name))return
  const pear=name==='Orchard pears',cherry=name==='Sour cherries',berry=name==='Wild raspberries'
  const layout=fruit[name].map(([x,z,r,...extra])=>[x*120,(z-1.23)*46,r*110,...extra])
  c.fillStyle='#170704b5'
  for(const [px,py,scale] of layout){
    c.beginPath();c.ellipse(px,py+scale*.89,scale*1.4,scale*.36,0,0,2*pi);c.fill()
  }
  for(const [px,py,scale,angle,light,dark,end,width] of layout){
    c.save()
    c.translate(px,py)
    if(end!==undefined){
      const dx=end*120-px,dy=-scale*(pear?1.25*Math.cos(angle):1)-(cherry?10:5)
      c.strokeStyle='#a6a040';c.lineWidth=pear?2:1
      c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(dx*.5+5,dy*.82,dx,dy);c.stroke()
      if(width){
        c.fillStyle='#5c812b'
        c.beginPath();c.ellipse(dx+width*55,dy+2,Math.abs(width)*60,4,-.22,0,2*pi);c.fill()
      }
    }
    c.rotate(-angle)
    const g=c.createRadialGradient(-.32*scale,-.54*scale,0,0,0,scale*1.14)
    g.addColorStop(0,'#fff2b9')
    g.addColorStop(.23,'#'+light.toString(16));g.addColorStop(1,'#'+dark.toString(16))
    c.fillStyle=g
    c.beginPath()
    if(pear){
      c.arc(0,0,scale,-.61,pi+.61)
      c.bezierCurveTo(-.39*scale,-1.26*scale,-.54*scale,-1.62*scale,0,-1.62*scale)
      c.bezierCurveTo(.54*scale,-1.62*scale,.39*scale,-1.26*scale,.82*scale,-.57*scale)
    }else c.arc(0,0,scale,0,2*pi)
    c.fill()
    if(berry){
      c.fillStyle='#ff947472'
      for(let i=0;i<17;i++){
        const d=scale*.2*Math.sqrt(i)
        c.beginPath();c.arc(d*Math.cos(i*2.4),d*Math.sin(i*2.4),scale*.105,0,2*pi);c.fill()
      }
    }
    c.restore()
  }
}
