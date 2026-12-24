// Bench coordinates. A bottle is three units tall, on the slide at y=0.
// All stationary forgings share a single draw. Only the spindle, lever and
// valve have their own transforms. The two lights also illuminate the glass.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const {PI:pi,sin,cos}=Math
const angle=f=>.64-1.66*f
export const handlePoint=f=>new T.Vector3(1.72+1.08*cos(angle(f)),2.25+1.08*sin(angle(f)),.38)
const V=(...args)=>new T.Vector3(...args)
const brass=0xd79a4c,pale=0xffce85,copper=0xbd6338,dark=0x603724
const iron=0x414448,black=0x181512,chrome=0xb5aca1
const red=0xbd3516,green=0x1e584e,relief=0x437c69,edge=0x102826
const fleck=(s=21433)=>()=>((s=Math.imul(1664525,s)+1013904223|0)>>>0)/4294967296
function painter(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')
}
function texture(c){
  const t=new T.CanvasTexture(c.canvas)
  t.colorSpace=T.SRGBColorSpace
  return t
}
function fade(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,col)
  g.addColorStop(1,col.slice(0,7)+'00')
  c.fillStyle=g
  c.fillRect(x-r,y-r,2*r,2*r)
}
// The wall is a variegated wash with brick courses, rows of dark glass
// and a single lamp. Blur only this depth plane, never the moving bottle.
function wall(){
  const c=painter(1440,840),random=fleck()
  const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)}
  box(0,0,1440,840,'#665145')
  for(let j=0;j<18;j++)for(let i=-1;i<14;i++){
    const x=i*113+j%2*57,y=j*50
    const shade=random()*40
    box(x,y,109,46,'rgb('+(65+shade)+','+(42+shade*.6)+','+(32+shade*.41)+')')
    box(x+4,y+3,99,13,'#ac8f7312')
    for(let k=0;k<16;k++)box(x+random()*103,y+random()*41,random()*17,random()*8,k%2?'#c7a17623':'#210f0d24')
  }
  fade(c,235,280,377,'#56718cb0')
  for(let s=0;s<2;s++){
    const x=s?931:-25
    box(x,50,548,551,'#1b120bea')
    for(let y of [300,525]){
      fade(c,x+277,y-23,191,'#bb54237d')
      for(let i=0;i<12;i++){
        const bx=x+8+i*45,rise=random()*16
        box(bx,y-117+rise,38,117-rise,'#10110c')
        box(bx+6,y-128+rise,26,19,'#121309')
        box(bx+10,y-169+rise,17,45,'#0f0f09')
        box(bx+8,y-169+rise,21,10,random()<.35?'#a46629':'#494322')
        box(bx+4,y-112+rise,4,95-rise,'#93885e9e')
        box(bx+6,y-115+rise,7,7,'#efdabb')
        if(random()<.58)box(bx,y-80,37,49,'#dbc3935f')
        box(bx+11,y-161+rise,4,34,'#f6bc6394')
      }
      box(x-12,y,574,37,'#382314')
      box(x-12,y,574,7,'#8b5c3b')
      box(x-12,y+32,574,20,'#130b0899')
    }
    box(x,20,13,632,'#543421')
    box(x+535,20,17,632,'#563624')
  }
  box(0,583,1440,257,'#392215')
  box(0,604,1440,236,'#1e130d')
  const pool=c.createLinearGradient(0,80,0,645)
  pool.addColorStop(0,'#030402b0')
  pool.addColorStop(.32,'#00000032')
  pool.addColorStop(.8,'#140f0ab0')
  pool.addColorStop(1,'#150b05e4')
  box(0,0,1440,840,pool)
  // Pendent enamel work light on a twisted flex
  const x=682,y=241
  fade(c,x,y,295,'#fe801db0')
  box(x-3,0,6,y,'#160f08')
  box(x-14,y-42,28,26,'#432713')
  c.fillStyle='#271711'
  c.beginPath();c.moveTo(x-23,y-22);c.lineTo(x+23,y-22);c.lineTo(x+70,y+4);c.lineTo(x-70,y+4);c.fill()
  box(x-70,y+3,140,6,'#efb461')
  c.fillStyle='#ffe4a8'
  c.beginPath();c.arc(x,y+11,18,0,2*pi);c.fill()
  fade(c,x,y+13,86,'#ffc16bdf')
  fade(c,x,y+22,158,'#ffac4c89')
  for(const dx of [-535,-373,378,565])fade(c,x+dx,411+random()*55,54,'#ffe99785')
  const out=painter(1440,840)
  out.filter='blur(3px)'
  out.drawImage(c.canvas,0,0)
  out.filter='none'
  for(let i=0;i<490;i++){
    const px=random()*1440,py=random()*600
    fade(out,px,py,random()*3+.5,py%2<1?'#f4ddae40':'#e9d19e30')
  }
  return texture(out)
}
function timber(){
  const c=painter(1024,256),rand=fleck()
  c.fillStyle='#6c4027';c.fillRect(0,0,1024,256)
  for(let i=0;i<1350;i++){
    const x=rand()*1124-100,y=rand()*256
    c.strokeStyle=rand()<.6?'#1f0a0435':'#dda55c38'
    c.lineWidth=.4+rand()*1.3
    c.beginPath();c.moveTo(x,y)
    c.bezierCurveTo(x+65,y-4,x+91,y+1,x+rand()*269,y+rand()*4);c.stroke()
  }
  for(const y of [58,123,202]){
    c.fillStyle='#291209';c.fillRect(0,y,1024,3)
    c.fillStyle='#ca875581';c.fillRect(0,y+3,1024,1)
  }
  const g=c.createLinearGradient(0,0,0,256)
  g.addColorStop(0,'#160901c2');g.addColorStop(.18,'#25130658');g.addColorStop(1,'#1609059c')
  c.fillStyle=g;c.fillRect(0,0,1024,256)
  return texture(c)
}
// A stretch of lit windows, the bench and cool light from a frosted pane
// are reflected in every turning. This avoids an environment framebuffer.
function metal(){
  const c=painter(256,256),rand=fleck()
  const grad=c.createLinearGradient(0,0,0,256)
  for(const [x,col] of [[0,'#907559'],[.19,'#fff4e5'],[.33,'#d0bfd0'],[.45,'#898282'],[.52,'#796451'],[.57,'#1f1715'],[.76,'#87634b'],[.94,'#30251b'],[1,'#e4e3df']])grad.addColorStop(x,col)
  c.fillStyle=grad;c.fillRect(0,0,256,256)
  for(const [x,w,col] of [[8,8,'#e2ecffcc'],[31,26,'#2a2221ae'],[42,8,'#fff1d079'],[66,5,'#0b0b1388'],[74,30,'#eaf2ffde'],[109,15,'#100c1280'],[127,8,'#d1d7f86c'],[148,19,'#43362d7d'],[170,14,'#fff8dcfc'],[198,4,'#ffefe6c7'],[219,12,'#29191da1'],[238,7,'#fbe9daee']]){
    c.fillStyle=col;c.fillRect(x,32,w,121)
  }
  fade(c,67,78,71,'#ffffffff')
  fade(c,187,102,63,'#ffddad9c')
  const t=painter(128,128)
  t.fillStyle='#f9f7f6';t.fillRect(0,0,128,128)
  for(let n=0;n<4200;n++){
    t.fillStyle=n%9?'#4c403826':'#0101035e'
    t.fillRect(rand()*128,rand()*128,rand()*2.3,rand()*1.4)
  }
  for(let n=0;n<85;n++){
    t.fillStyle=n%5?'#3924141c':'#fbe8caad'
    t.fillRect(rand()*128,rand()*128,rand()*14,.78)
  }
  const map=texture(t)
  map.wrapS=map.wrapT=T.RepeatWrapping
  return new T.MeshMatcapMaterial({vertexColors:true,matcap:texture(c),map})
}
// Merge each mechanical assembly in local coordinates. Cylinders run up
// the y axis. Faces and pinions stand on the z axis.
function fixture(root,material){
  const parts=[]
  function add(geo,x,y,z,color){
    geo.translate(x,y,z)
    const c=new T.Color(color),n=geo.attributes.position.count
    const colors=new Float32Array(n*3)
    for(let i=0;i<n;i++)c.toArray(colors,3*i)
    geo.setAttribute('color',new T.BufferAttribute(colors,3))
    if(!geo.index)geo.setIndex(Array.from({length:n},(_,i)=>i))
    parts.push(geo)
  }
  const box=(x,y,z,w,h,d,col,b=0)=>add(b?new RoundedBoxGeometry(w,h,d,1,b):new T.BoxGeometry(w,h,d),x,y,z,col)
  const pin=(x,y,z,r,d,col,n=20)=>add(new T.CylinderGeometry(r,r,d,n).rotateX(pi/2),x,y,z,col)
  const shaft=(x,y,z,r,h,col,r2=r,n=22)=>add(new T.CylinderGeometry(r2,r,h,n),x,y,z,col)
  const ring=(x,y,z,r,w,col)=>add(new T.TorusGeometry(r,w,7,32),x,y,z,col)
  const bar=(x,y,z,x1,y1,z1,r,col,r2=r)=>{
    const v=V(x1-x,y1-y,z1-z)
    const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),v.clone().normalize())
    add(new T.CylinderGeometry(r2,r,v.length(),12).applyQuaternion(q),(x+x1)/2,(y+y1)/2,(z+z1)/2,col)
  }
  function bolt(x,y,z,r=.044){
    pin(x,y,z,r*1.25,.02,black,12)
    pin(x,y,z+.017,r,.035,chrome,6)
    pin(x,y,z+.04,r*.56,.013,iron,10)
  }
  const finish=()=>{
    const g=mergeGeometries(parts)
    for(const p of parts)p.dispose()
    const o=new T.Mesh(g,material)
    root.add(o)
    return o
  }
  return {box,pin,shaft,ring,bar,bolt,add,finish}
}

function pressBed(s){
  const {box,bolt,bar,shaft,pin,ring}=s
  // The cross slide, a brass wear strip and two anchor flanges.
  box(0,-.092,.02,13.4,.18,2.16,0x979890,.025)
  for(const x of [-1.1,1.1]){
    box(x,-.029,0,1.54,.046,1.91,black,.017)
    box(x,-.021,0,1.49,.042,1.89,chrome,.015)
  }
  box(0,-.117,1.12,13.4,.085,.062,chrome,.02)
  box(0,-.02,1.08,13.4,.033,.05,brass)
  for(let x=-5.6;x<6;x+=.72)bolt(x,-.12,1.166,.027)
  for(const x of [-.35,1.72]){
    const h=x<0?3.44:4.18
    const y=h*.5
    box(x,.048,-.43,.65,.16,.83,green,.045)
    box(x,.16,-.52,.53,.1,.62,edge,.03)
    box(x,y,-.57,.363,h,.38,green,.066)
    box(x,y-.04,-.33,.24,h-.3,.12,relief,.036)
    box(x,y-.04,-.26,.17,h-.38,.04,green,.018)
    for(const d of [-.14,.14]){
      shaft(x+d,.27,-.395,.04,.37,relief)
      shaft(x+d,y-.02,-.415,.034,h-.38,edge)
      bolt(x+d,.111,-.081)
    }
    for(const y of [.2,.38,2.96,h-.18]){
      box(x,y,-.5,.48,.1,.55,green,.032)
      box(x,y+.05,-.5,.455,.026,.52,brass,.011)
      bolt(x,y,-.217,.033)
    }
  }
  // Pressure line comes up the left column to an adjustable needle valve.
  const x=-1.1
  box(-.731,3.47,-.362,1.202,.44,.52,green,.06)
  box(-.735,3.468,-.105,1.15,.286,.062,relief,.027)
  bolt(-.35,3.47,-.056,.084)
  shaft(x,4.49,-.05,.129,1.7,copper)
  for(const y of [3.81,4.64]){
    shaft(x,y,-.05,.186,.078,brass)
    shaft(x,y+.071,-.05,.165,.035,pale)
  }
  shaft(x,3.571,0,.225,.44,brass)
  shaft(x,3.75,0,.238,.07,pale,undefined,8)
  shaft(x,3.336,0,.23,.072,pale,undefined,8)
  shaft(x,3.243,0,.089,.155,brass,.184)
  shaft(x,3.108,0,.073,.116,chrome)
  shaft(x,3.153,0,.092,.041,pale)
  pin(x,3.51,.081,.222,.328,dark)
  pin(x,3.51,.224,.173,.211,brass,8)
  pin(x,3.51,.31,.102,.171,chrome)
  // Return loop behind the castings
  bar(-.356,.25,-.21,-.356,3.058,-.21,.039,brass)
  shaft(-.356,3.146,-.21,.077,.08,copper)
  shaft(-.356,.514,-.21,.055,.108,chrome)
  for(const y of [1,2.91])shaft(-.356,y,-.21,.07,.051,chrome)
  // Fixed head plug and threaded spindle.
  box(1.384,3.916,-.225,1.173,.475,.687,green,.081)
  box(1.38,3.912,.105,1.04,.38,.071,relief,.026)
  box(1.365,3.912,.159,1,.29,.04,green,.02)
  for(const y of [3.801,4.012])bolt(1.717,y,.19)
  shaft(1.1,4.312,0,.103,.58,chrome)
  for(let i=0;i<9;i++)shaft(1.1,4.157+i*.044,0,.132,.029,iron,undefined,15)
  shaft(1.1,4.47,0,.178,.107,brass,undefined,6)
  shaft(1.1,3.902,0,.281,.531,green)
  shaft(1.1,3.696,0,.297,.069,brass)
  shaft(1.1,3.837,0,.284,.019,pale)
  shaft(1.1,4.105,0,.29,.037,pale)
  // Lever boss, teeth, slotted rack behind pinion.
  box(1.762,2.965,-.067,.131,1.41,.111,iron)
  for(const x of [1.667,1.84])shaft(x,3.07,-.033,.028,1.31,chrome)
  for(let i=0;i<15;i++)box(1.767,2.367+i*.087,-.009,.154,.031,.04,chrome)
  pin(1.72,2.25,-.095,.337,.355,green)
  pin(1.72,2.25,.13,.289,.16,iron)
  ring(1.72,2.25,.196,.27,.027,brass)
  for(let i=0;i<6;i++)bolt(1.72+.232*cos(i*pi/3),2.25+.232*sin(i*pi/3),.209,.022)
}

function leverSet(material,scene){
  const u=fixture(scene,material)
  u.pin(0,0,-.06,.183,.13,brass)
  u.ring(0,0,.011,.136,.015,pale)
  u.bolt(0,0,.032,.095)
  u.bar(.078,0,0,.88,0,0,.078,chrome,.049)
  u.bar(.324,0,0,.742,0,0,.065,iron,.048)
  u.bar(.69,0,0,.8,0,0,.089,brass)
  for(const x of [.718,.789,1.287])u.bar(x,0,0,x+.02,0,0,.104,pale)
  // Turned walnut grip with two brass collars and a rounded cap.
  u.bar(.8,0,0,.892,0,0,.073,0x742f1c,.129)
  u.bar(.892,0,0,1.261,0,0,.129,0x974226,.128)
  u.bar(1.261,0,0,1.288,0,0,.128,0x692914,.098)
  for(let i=0;i<13;i++)u.bar(.934+.023*i,0,0,.942+.023*i,0,0,.131,0x692312)
  u.add(new T.SphereGeometry(.099,14,9),1.3,0,0,brass)
  const lever=u.finish()
  lever.position.set(1.72,2.25,.38)
  const v=fixture(scene,material)
  v.shaft(0,.358,0,.113,.531,chrome)
  v.shaft(0,.133,0,.186,.13,brass,.131)
  v.shaft(0,.049,0,.218,.093,brass)
  v.shaft(0,.018,0,.214,.036,iron)
  const ram=v.finish()
  ram.position.x=1.1
  return {lever,ram}
}
function valveSet(material,scene){
  const wheel=fixture(scene,material)
  wheel.ring(0,0,0,.291,.044,red)
  for(let i=0;i<4;i++){
    const a=pi*.5*i
    wheel.bar(0,0,-.015,.283*cos(a),.283*sin(a),0,.038,red,.024)
  }
  wheel.pin(0,0,0,.098,.098,red)
  wheel.pin(0,0,.058,.069,.068,pale,6)
  wheel.pin(.29,0,.088,.044,.148,brass)
  wheel.pin(.29,0,.139,.057,.058,red)
  const dial=wheel.finish()
  dial.position.set(-1.1,3.51,.39)
  return dial
}
function enamel(tool){
  const c=painter(512,76)
  c.fillStyle='#10312b';c.fillRect(0,0,512,76)
  c.strokeStyle='#dda868';c.lineWidth=3
  c.strokeRect(3,3,506,70)
  c.fillStyle='#f9d69b';c.textAlign='center';c.textBaseline='middle'
  c.font='bold 46px Georgia, serif'
  c.fillText(tool,256,42,353)
  for(const x of [47,465]){
    c.beginPath();c.arc(x,40,4,0,2*pi);c.fill()
  }
  return texture(c)
}
export function shiftPress(scene,{bake=false}={}){
  scene.background=new T.Color(0x2a190e)
  scene.add(new T.HemisphereLight(0xfff0d9,0xd78d64,1.4))
  const warm=new T.DirectionalLight(0xffdbad,2.1)
  warm.position.set(-4,6,3)
  const cool=new T.DirectionalLight(0xe0edff,1.4)
  cool.position.set(3,3,-1)
  scene.add(warm,cool)
  const mat=metal(),base=fixture(scene,mat)
  const backdrop=(w,h,x,y,z,map)=>{
    const plane=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
    plane.position.set(x,y,z)
    scene.add(plane)
  }
  backdrop(14.4,8.4,0,1.82,-2.7,wall())
  backdrop(13.9,2,0,-1.17,1.064,timber())
  for(const x of [-1.1,1.1]){
    backdrop(1.61,.245,x,-.381,1.157,enamel(x<0?'V U L K R A A N':'K U R K P E R S'))
    for(const d of [-.758,.758])base.bolt(x+d,-.38,1.177,.033)
  }
  pressBed(base)
  base.finish()
  const dial=valveSet(mat,scene)
  const {lever,ram}=bake?{}:leverSet(mat,scene)
  const update=({press=0,pour=0}={})=>{
    dial.rotation.z=-1.39*pour
    if(!bake){
      lever.rotation.z=angle(press)
      ram.position.y=3.49-.27*press
    }
  }
  update()
  return {update}
}
