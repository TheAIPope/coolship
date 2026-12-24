import * as T from 'three'
import {streetPoints,streetSolids,marketStreet,courtyardSky} from './street.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {hangHops,winterGlass} from './lamplight.js'

// The family estaminet. Distances include space for a person's shoulders.
const bounds=[-4.54,11.47,-4.24,4.23]
const solids=[
  [-4.6,2.1,-4.8,-.90], [2.06,4.6,-4.8,-3.16],
  [-4.6,-1.95,-.12,2.67], [1.08,3.68,-.04,2.85],
  [-4.6,-1.88,3.71,4.9],[2.05,4.7,3.83,4.9],
  ...streetSolids
]
const fx=3.468 // Centre of the chimney and the photographs over the mantel.
export const firstBottle=[-1.79,1.243+.665,-1.626]
const points=[
  {key:'flight',at:[.38,1.43,-1.41]},
  {key:'archive',at:[-1.34,1.62,-1.54]},
  {key:'letter',at:[2.35,1.04,1.38]},
  {key:'portraits',at:[fx,3.09,-3.83]},
  {key:'street',at:[4.835,.83,-1.02]},
  {key:'hall',at:[0,1.65,4.37]},
  {key:'find',at:[-3.3,1.85,4.64]},
  ...streetPoints
]
export const taproomPlan={bounds,solids,points,spawn:[.15,3.32,-.042,-.095]}
const pi=Math.PI
const half=pi/2
const tau=pi*2
const v=(...coords)=>new T.Vector3(...coords)
function paper(w,h,draw){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const ctx=c.getContext('2d',{willReadFrequently:true})
  draw(ctx,w,h)
  const map=new T.CanvasTexture(c)
  map.anisotropy=4
  map.colorSpace=T.SRGBColorSpace
  return map
}

function chalkboard(c,w,h){
  c.fillStyle='#18221f';c.fillRect(0,0,w,h)
  c.strokeStyle='#ccb991'
  c.lineWidth=2
  for(const inset of [18,26])c.strokeRect(inset,inset,w-inset*2,h-inset*2)
  c.fillStyle='#fff5d7'
  c.font='600 106px "Cormorant Garamond",Georgia'
  c.textAlign='center'
  c.fillText('De Smet',512,135)
  for(const side of [-1,1]){
    c.save();c.translate(512,0);c.scale(side,1)
    c.beginPath();c.moveTo(30,172);c.lineTo(328,172);c.stroke()
    c.beginPath();c.moveTo(267,130);c.quadraticCurveTo(370,115,415,83);c.stroke()
    for(let i=0;i<6;i++){
      const x=331+i*16,y=114-i*6
      for(const s of [-1,1]){
        c.beginPath();c.ellipse(x,y+s*9,13,4,-.35+s*.65,0,tau);c.fill()
      }
    }
    c.restore()
  }
  c.font='54px "EB Garamond", Georgia';c.fillText('◆',512,188)
  c.font='500 86px Caveat, Georgia'
  c.fillText('Lambic    ·    Gueuze',512,286)
  c.fillText('Kriek',512,391)
  c.fillStyle='#e3cda2';c.font='33px "EB Garamond", Georgia'
  c.fillText('P  A  J  O  T  T  E  N  L  A  N  D',512,458)
  for(let i=0;i<18000;i++){
    c.fillStyle=i%8?'#292a2044':'#a3ad8c24'
    c.fillRect(Math.random()*w,Math.random()*h,2+Math.random()*5,1+Math.random()*3)
  }
}
function label(c,r,slot){
  const color=['#792e23','#634c22','#444f2a','#6c3840'][slot]
  const name=r?.name||['De Smet','Lambic','De Smet','Gueuze'][slot]
  const year=r ? 1900+Math.floor(r.turn/4) : 1899-slot
  c.fillStyle='#f6dfac';c.fillRect(0,0,512,512)
  c.strokeStyle=color;c.fillStyle=color
  c.lineWidth=9;c.strokeRect(14,14,484,484);c.lineWidth=2;c.strokeRect(25,25,462,462)
  c.textAlign='center'
  c.font='600 65px "Cormorant Garamond",Georgia';c.fillText('Coolship',256,102)
  c.font='39px "EB Garamond",Georgia';c.fillText('◆  '+year+'  ◆',256,161)
  c.fillStyle='#3a2218';c.font='500 82px Caveat,Georgia'
  if(name.length>12){
    const mid=Math.round(name.length/2)
    const space=name.lastIndexOf(' ',mid+4)
    const split=space>mid-6?space:mid
    c.fillText(name.slice(0,split),256,247,395)
    c.fillText(name.slice(split).trim(),256,323,395)
  }else c.fillText(name,256,287,399)
  c.fillStyle=color;c.font='46px "EB Garamond",Georgia'
  c.fillText(r?.style||'Pajottenland',256,406,390)
  c.font=r?.signature?'500 49px Caveat':'32px "EB Garamond",Georgia'
  c.fillText(r?.signature||'—  75 cL  —',256,460,375)
}
function ace(c,w,h){
  c.fillStyle='#f3ddb3';c.fillRect(0,0,w,h)
  c.fillStyle='#8f251f';c.strokeStyle='#724127';c.lineWidth=3;c.strokeRect(8,8,w-16,h-16)
  c.textAlign='center';c.font='155px Georgia';c.fillText('♥',w/2,h*.59)
  c.font='48px Georgia';c.fillText('A',40,62);c.fillText('♥',40,107)
  c.font='500 51px Caveat, Georgia';c.fillStyle='#35231c';c.fillText('De Smet',w/2,h*.82)
}
function whist(c){
  for(const [i,suit] of ['♣','♦','♠','♥'].entries()){
    c.save()
    c.translate(i*128,0)
    c.fillStyle='#f3ddb3';c.fillRect(0,0,128,192)
    c.strokeStyle='#8e744c';c.strokeRect(4,4,120,184)
    c.fillStyle=i%2?'#932f26':'#241913'
    c.textAlign='center'
    c.font='30px Georgia';c.fillText([4,7,2,8][i],23,32);c.fillText(suit,23,56)
    c.translate(64,96)
    for(let k=0;k<2;k++){
      c.rotate(pi)
      for(const x of [-26,26]){
        c.fillText(suit,i===2?0:x,-36)
        if(i===1||i===3)c.fillText(suit,x,-8)
        if(i===2)break
      }
    }
    c.restore()
  }
}
function lace(c,w,h){
  c.fillStyle='#ffffea6b';c.fillRect(0,0,w,h)
  c.fillStyle='#fff4d7';c.strokeStyle='#fff3df'
  for(let x=0;x<w;x+=6)c.fillRect(x,0,1,h)
  for(let y=0;y<h;y+=6)c.fillRect(0,y,w,1)
  for(const y of [8,17,h-9,h-18,h-68])c.fillRect(0,y,w,3)
  c.lineWidth=4
  for(let i=0;i<7;i++)for(let j=0;j<8;j++){
    c.save()
    c.translate(i*w/6+(j%2)*w/12,j*57+43)
    for(let k=0;k<6;k++){
      c.rotate(pi/3);c.beginPath();c.ellipse(0,13,5,10,0,0,tau);c.stroke()
    }
    c.restore()
  }
}

// Aged flashed glass. Texture highlights wrap tightly around each bottle.
function stripes(c,w,h){
  const g=c.createLinearGradient(0,0,w,0)
  for(const [u,a] of [[0,.1],[.04,.45],[.07,.14],[.12,.08],[.16,.7],[.18,.16],[.3,.06],
    [.72,.02],[.8,.2],[.82,.7],[.84,.04],[.96,.08],[.98,.65],[1,.1]])g.addColorStop(u,'rgba(253,247,221,'+a+')')
  c.fillStyle=g;c.fillRect(0,0,w,h)
}

export function taproom({environment,software,invalidate}){
  const scene=new T.Scene()
  if(environment&&!software)scene.environment=environment
  scene.environmentIntensity=.39
  scene.background=new T.Color(0x281c19)
  scene.fog=new T.FogExp2(0x736357,.027)
  let seed=2263
  const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const pick=a=>a[Math.floor(random()*a.length)]
  const loader=new T.TextureLoader()
  function load(name){
    const tex=loader.load('materials/'+name,invalidate)
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=4
    return tex
  }
  const planks=load('rough_wood.jpg')
  const masonry=load('factory_brick.jpg')
  const paving=load('worn_tile_floor.jpg')
  const etchings=load('patrons.webp')
  function finish(map=null,roughness=.85,metalness=0,opt={}){
    if(!software)return new T.MeshStandardMaterial({vertexColors:true,map,roughness,metalness,...opt})
    return new T.MeshPhongMaterial({vertexColors:true,map,specular:new T.Color().setScalar(.018+.18*metalness),
      shininess:12+60*(1-roughness),...opt})
  }
  const flat=(map=null,options={})=>new T.MeshBasicMaterial({vertexColors:true,map,...options})
  const wood=finish(planks,.53,0,software?{}:{bumpMap:planks,bumpScale:.02})
  const brick=finish(masonry,.88,0,software?{}:{bumpMap:masonry,bumpScale:.05})
  const floor=finish(paving,.54,0,software?{}:{bumpMap:paving,bumpScale:.035})
  const iron=finish(null,.4,.46), satin=finish(), bottle=finish(null,.2,.29)
  const art=finish(etchings)
  const board=finish(paper(1024,512,chalkboard))
  const card=finish(paper(320,460,ace))
  const hand=finish(paper(512,192,whist))
  const doorplate=finish(paper(512,128,(c,w,h)=>{
    c.fillStyle='#432313';c.fillRect(0,0,w,h)
    c.strokeStyle=c.fillStyle='#f1d394'
    c.strokeRect(8,8,w-16,h-16)
    c.textAlign='center';c.font='600 70px "Cormorant Garamond",Georgia'
    c.fillText('BRASSERIE',256,87,460)
  }))
  const glow=flat(null,{toneMapped:false})
  const shade=flat(paper(64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'#fff');g.addColorStop(.48,'#ffffffb5');g.addColorStop(1,'#fff0')
    c.fillStyle=g;c.fillRect(0,0,64,64)
  }),{transparent:true,opacity:.77,depthWrite:false})
  const glass=flat(paper(128,64,stripes),{transparent:true,depthWrite:false})
  const dark=0x381d12,honey=0xca8352,oak=0xa75b33,brass=0xc99858,black=0x281f19
  const pieces=new Map()
  let frame=new T.Matrix4()
  function base(x,y,z,yaw=0){frame=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z)}
  function add(g,m,color,brightness=1){
    if(!g.index)throw new Error('Expected indexed taproom geometry')
    g.applyMatrix4(frame)
    const p=g.attributes.position
    const attr=new T.BufferAttribute(new Float32Array(p.count*3),3)
    const rgb=new T.Color(color).multiplyScalar(brightness)
    for(let i=0;i<p.count;i++){
      const y=p.getY(i)
      const t=m.isMeshBasicMaterial?1:m===floor?1.71:.69+.31*T.MathUtils.smoothstep(y,0,.47)
      attr.setXYZ(i,rgb.r*t,rgb.g*t,rgb.b*t)
    }
    g.setAttribute('color',attr)
    if(!pieces.has(m))pieces.set(m,[])
    pieces.get(m).push(g)
  }
  function box(m,col,x,y,z,w,h,d,rz=0){
    const g=new T.BoxGeometry(w,h,d)
    if(m.map===planks||m===brick){
      const uv=g.attributes.uv
      const scale=m===brick?1.76:1.14
      for(let i=0;i<uv.count;i++){
        const side=Math.floor(i/8),a=side? w:d,b=side===1?d:h
        const u=(uv.getX(i)*a+x)/scale,v=(uv.getY(i)*b+y+z)/scale
        if(m.map===planks&&a>b)uv.setXY(i,v,u)
        else uv.setXY(i,u,v)
      }
    }
    g.rotateZ(rz).translate(x,y,z)
    add(g,m,col)
  }
  function plane(m,col,x,y,z,w,h,rx=0,ry=0,rz=0){
    const g=new T.PlaneGeometry(w,h)
    g.rotateZ(rz).rotateX(rx).rotateY(ry).translate(x,y,z)
    add(g,m,col)
  }
  function contact(x,y,z,w,d){
    plane(shade,0x130803,x,y+.002,z,w,d,-half)
  }
  function turned(m,col,x,y,z,points,n=16){
    const g=new T.LatheGeometry(points.map(([r,p])=>new T.Vector2(r,p)),n)
    g.translate(x,y,z)
    add(g,m,col)
  }
  function rod(m,col,x,y,z,r,h,rz=0,n=12){
    const g=new T.CylinderGeometry(r,r,h,n)
    g.rotateZ(rz).translate(x,y,z)
    add(g,m,col)
  }
  function rim(x,y,z,r,t,col=brass){
    const g=new T.TorusGeometry(r,t,5,24)
    g.rotateX(half).translate(x,y,z)
    add(g,iron,col)
  }
  function trim(x,y,z,w,h,m=wood,col=honey,th=.055){
    for(const s of [-1,1]){
      box(m,col,x+s*w/2,y,z,th,h+th,th)
      box(m,col,x,y+s*h/2,z,w,th,th)
    }
  }
  function print(x,y,z,w,i){
    const h=w*.32
    box(wood,dark,x,y,z,w+.18,h+.18,.071)
    trim(x,y,z+.05,w+.10,h+.10,wood,oak,.055)
    trim(x,y,z+.075,w+.03,h+.03,iron,brass,.018)
    const g=new T.PlaneGeometry(w,h)
    const uv=g.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setY(j,(2-i+uv.getY(j)*.95+.028)/3)
    g.translate(x,y,z+.043)
    add(g,art,0xffebca)
  }
  // The tiled floor lies between tall timber wainscots.
  const tile=new T.PlaneGeometry(10,9.6,42,42)
  const tileUV=tile.attributes.uv
  for(let i=0;i<tileUV.count;i++)tileUV.setXY(i,tileUV.getX(i)*5.2,tileUV.getY(i)*5)
  tile.rotateX(-half)
  add(tile,floor,0xd8c3a9)
  for(let i=0;i<tileUV.count;i++){
    const x=tile.attributes.position.getX(i),z=tile.attributes.position.getZ(i)
    const side=5-Math.abs(x)
    const edge=Math.min(side,x<1.72?z+1.42:z+4,Math.abs(x)>1.58?3.95-z:4.8-z)
    const k=.28+.72*T.MathUtils.smoothstep(edge,0,.54)
    const col=tile.attributes.color
    col.setXYZ(i,col.getX(i)*k,col.getY(i)*k,col.getZ(i)*k)
  }
  for(const [x,z,a,width] of [[0,-4.8,0,10],[0,4.8,pi,10],[-5,0,half,9.6],[5,0,-half,9.6]]){
    base(x,0,z,a)
    const passage=a===pi
    // The public door has a full opening below its glazed fanlight.
    const publicDoor=a===-half
    const spans=passage?[[-2.965,4.07],[2.965,4.07]]:
      publicDoor?[[-3.30,3],[2.28,5.04]]:[[0,width]]
    for(const [u,w] of spans){
      box(brick,0xe8baa3,u,2,-.081,w,4,.16)
      box(wood,0x784128,u,.61,.038,w,1.22,.085)
      for(const y of [.092,1.14,1.23])box(wood,oak,u,y,.10,w,y<1?.18:.066,.088)
    }
    if(passage)box(brick,0xe8baa3,0,3.33,-.081,1.86,1.34,.16)
    if(publicDoor)box(brick,0xe8baa3,-1.02,3.595,-.081,1.56,.81,.16)
    for(let b=-6;b<=6;b++)if((!passage||Math.abs(b)>1)&&(!publicDoor||Math.abs(b*.746+1.02)>.82))box(wood,oak,b*.746,.59,.096,.061,1,.038)
    for(const y of [3.62,3.86])box(wood,0x704128,0,y,.092,width,.16,.184)
  }
  base(0,0,0)
  for(let i=-15;i<=15;i++)box(wood,pick([0xb57d56,0xa16b43,0xb1774a]),i*.325,4,0,.324,.08,9.68)
  for(let i=-2;i<=2;i++){
    box(wood,0x925935,0,3.76,i*2.04,10,.36,.24)
    for(const j of [-1,1]){
      box(wood,0x734527,j*4.84,1.88,i*2.04,.21,3.74,.23)
      box(wood,0x935738,j*4.41,3.23,i*2.04,.17,1.25,.18,j*.766)
    }
  }
  // Cotton lace is pleated in front of the lower leaded lights.
  const curtain=flat(paper(512,512,lace),{transparent:true,depthWrite:false,side:T.DoubleSide})
  const daylight=flat(paper(256,256,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    for(const [at,col] of [[0,'#c2d0d3'],[.47,'#fff7dd'],[.85,'#f0d5a9'],[1,'#998669']])g.addColorStop(at,col)
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let i=0;i<170;i++){
      c.fillStyle='#655b4110';c.beginPath()
      c.arc(random()*w,192+random()*h/3,3+random()*20,0,tau);c.fill()
    }
  }),{toneMapped:false})
  const seasonGlass=winterGlass(daylight,6,4,invalidate)
  base(-5,0,0,half)
  for(const x of [-3.03,-1,1.02]){
    box(wood,dark,x,2.27,.066,1.73,2.18,.11)
    plane(daylight,0xffffff,x,2.27,.127,1.55,2)
    trim(x,2.27,.178,1.63,2.08,wood,honey,.095)
    box(wood,honey,x,1.21,.22,1.87,.095,.32)
    for(let i=-1;i<=1;i++)box(wood,0x815231,x+i*.39,2.27,.15,.04,2,.05)
    for(let i=-2;i<=2;i++)box(wood,0x885531,x,2.27+i*.336,.146,1.59,.03,.045)
    rod(iron,brass,x,2.12,.28,.014,1.7,half)
    const cloth=new T.PlaneGeometry(1.6,.75,52,5)
    const p=cloth.attributes.position
    for(let i=0;i<p.count;i++){
      const a=p.getX(i)*pi*13
      p.setXYZ(i,p.getX(i)+x,1.73+p.getY(i)+Math.cos(a)*.009,.286+Math.sin(a)*.043)
    }
    add(cloth,curtain,0xb3afa4)
  }
  // The publican's counter. All bottles use real surfaces of revolution,
  // including the four display labels that can change as the game progresses.
  base(0,0,0)
  const labels=[]
  const shelfPaper=finish(paper(192,144,(c,w,h)=>{
    c.fillStyle='#e9d5a7';c.fillRect(0,0,w,h)
    c.strokeStyle=c.fillStyle='#642511'
    c.lineWidth=4;c.strokeRect(5,5,182,134)
    c.lineWidth=1;c.strokeRect(12,12,168,120)
    c.font='bold 22px Georgia';c.textAlign='center'
    c.fillText('DE SMET',96,39)
    c.font='italic 35px Georgia';c.fillText('Lambic',96,82)
    c.font='15px Georgia';c.fillText('PAJOTTENLAND',96,112)
  }),.82)
  function wine(x,y,z,h,slot){
    const show=slot!==undefined
    const col=show?0x18372a:pick([0x2d391b,0x192d20,0x3d2512,0x26301a])
    const shape=[[.119,0],[.145,.026],[.145,.535],[.128,.584],[.079,.64],[.052,.715],[.042,.935],[.056,.948],[.056,.992],[0,.992]]
    turned(bottle,col,x,y,z,shape.map(([r,t])=>[r*h,t*h]),show?32:10)
    if(show){
      const maps=paper(512,512,c=>label(c,null,slot))
      labels.push(maps)
      const material=finish(maps,.77)
      const g=new T.CylinderGeometry(h*.146,h*.146,h*.37,32,1,true,-1.32,2.64).translate(x,y+h*.301,z)
      add(g,material,0xffffff)
      const cap=[0x73201b,0x944620,0x914223,0x572014][slot]
      turned(iron,cap,x,y,z,[[.054,.796],[.05,.927],[.059,.95],[.059,.995],[0,.996]].map(([r,t])=>[h*r,h*t]))
      for(const dy of [.807,.943,.982])rim(x,y+dy*h,z,.056*h,.002)
      contact(x,y,z,h*.48,h*.47)
    }else{
      if(random()>.44){
        const wrap=new T.CylinderGeometry(h*.149,h*.149,h*.34,9,1,true,-1.04+.24*Math.sin(x*16),2.12)
        add(wrap.translate(x,y+h*.31,z),shelfPaper,pick([0xf7efdc,0xd2bd96,0xf0d9b6]))
      }
      if(random()>.4)rod(iron,0x9c6d40,x,y+h*.938,z,h*.058,h*.114,0,10)
    }
  }
  function tumbler(x,y,z,drink){
    const h=drink ? .252 : .205
    const outer=[[.047,0],[.056,.009],[.058,.032],[.084,h],[.082,h+.002],[.078,h],[.054,.041],[0,.04]]
    turned(glass,0xf6f2de,x,y,z,outer,drink?24:12)
    if(drink){
      const liquid=[[0,.036],[.054,.038],[.074,.188],[0,.188]]
      turned(bottle,drink,x,y,z,liquid,24)
      rod(satin,0xffdf9f,x,y+.199,z,.075,.023,0,24)
      rim(x,y+h,z,.082,.0017,0xe9dfc8)
      rim(x,y+.014,z,.057,.002,0xebd6b8)
      contact(x,y,z,.215,.215)
    }
  }
  const bar=-1.35
  box(wood,0x713c23,bar,.565,-1.88,5.95,1.13,.94)
  for(let i=-3;i<=3;i++){
    const x=bar+i*.84
    trim(x,.62,-1.39,.72,.75,wood,honey,.066)
    trim(x,.62,-1.36,.588,.63,wood,0xa06335,.028)
    box(wood,oak,x,.62,-1.388,.53,.54,.047)
    box(wood,0x935a31,x+.411,.58,-1.327,.082,1.072,.181)
    for(const y of [.164,.986])box(wood,honey,x+.411,y,-1.318,.115,.078,.211)
    rod(iron,brass,x+.411,.168,-1.177,.024,.306)
    contact(x+.411,.003,-1.18,.27,.25)
    contact(x,0,-1.42,1.68,.71)
  }
  rod(iron,brass,bar,.29,-1.166,.031,6.1,half)
  for(const [y,w,h,d] of [[.106,5.98,.17,1.12],[1.042,6.03,.105,1.08],[1.142,6.105,.113,1.21]]){
    box(wood,y>1?honey:oak,bar,y,-1.854,w,h,d)
    box(iron,brass,bar,y+.018,-1.854+d*.5,w,.012,.015)
  }
  // Raised leather mats under a tasting tray and the house collection.
  for(const [x,w] of [[-1.34,1.44],[.38,.99]]){
    box(wood,dark,x,1.212,-1.703,w,.035,.549)
    box(satin,0x483023,x,1.236,-1.703,w-.034,.013,.513)
    trim(x,1.224,-1.422,w-.017,.026,iron,brass,.011)
  }
  for(let i=0;i<4;i++)wine(firstBottle[0]+i*.296,firstBottle[1]-.665,firstBottle[2],.665,i)
  for(let i=0;i<3;i++)tumbler(.093+i*.285,1.243,-1.606,[0xcc750a,0xb5310a,0xec9b16][i])
  // Salt-glazed lambic pitcher and a striped linen bar towel. Keep the
  // pitcher left of the bottle display so the first label stays in view.
  const pitcher=-2.98,top=1.199
  contact(pitcher,top,-1.711,.57,.48)
  base(pitcher,top,-1.711,.31)
  turned(bottle,0xdcc5a0,0,0,0,[[.103,0],[.109,.006],[.111,.02],[.116,.034],
    [.139,.102],[.142,.154],[.131,.207],[.092,.284],[.086,.322],[.087,.36],[.096,.37],
    [.083,.37],[.074,.32],[.084,.276],[.119,.195],[.12,.097],[0,.03]],28)
  const handle=new T.CubicBezierCurve3(v(-.079,.327,0),v(-.267,.398,0),v(-.236,.177,0),v(-.125,.18,0))
  add(new T.TubeGeometry(handle,14,.021,8),bottle,0xd5bf99)
  for(const [y,r,t] of [[.032,.116,.004],[.053,.123,.006],[.213,.128,.004],[.231,.119,.007],[.25,.109,.003],[.364,.092,.009]]){
    rim(0,y,0,r,t,0x2b425c)
  }
  base(0,0,0)
  const linen=new T.PlaneGeometry(1,1,44,12)
  const weave=linen.attributes.position
  for(let i=0;i<weave.count;i++){
    const u=weave.getX(i),t=.5-weave.getY(i),d=Math.max(0,t-.4)
    const fold=.009*Math.cos(23*u+t*3)+.006*Math.sin(u*56-t*6)+.009*Math.sin(14*u+t)
    const a=half*T.MathUtils.smoothstep(t,.36,.44)
    const x=-2.492+u*(.43+.04*t)+.046*t
    const y=top+.011-d*(.604-.046*u+fold)+Math.cos(a)*(.003+fold*.5)
    const z=-1.245+Math.min(0,t-.4)*.81+Math.sin(a)*(.062+fold*.8)
    weave.setXYZ(i,x,y,z)
  }
  linen.computeVertexNormals()
  add(linen,satin,0xe2d2b1)
  for(let i=0;i<weave.count;i++){
    const stripe=Math.abs(i%45-22)
    if(stripe===15||stripe===18||stripe===19)linen.attributes.color.setXYZ(i,.23,.024,.016)
  }
  // Recessed back bar with turned pilasters either side of the writing slate.
  box(wood,0x542d1a,bar,1.671,-4.537,6.525,3.342,.338)
  for(const [y,w,h,d] of [[1.078,6.66,.12,.74],[3.22,6.63,.104,.58],[3.33,6.73,.123,.71],[3.419,6.84,.072,.81]]){
    box(wood,honey,bar,y,-4.32,w,h,d)
    rod(iron,brass,bar,y+h*.27,-4.32+d*.51,.013,w,half)
  }
  for(const x of [-4.55,-2.169,.701,1.88]){
    box(wood,oak,x,2.169,-4.208,.199,2.18,.34)
    turned(wood,honey,x,1.18,-3.975,[[.114,0],[.12,.09],[.076,.119],[.078,.151],[.105,.191],[.068,.259],
      [.07,.42],[.062,1.569],[.094,1.624],[.09,1.659],[.064,1.66],[.064,1.72],[.119,1.77],[.119,1.82],[.138,1.84],[.138,2]])
    for(const y of [1.26,1.43,2.791,2.991])rim(x,y,-3.975,.099,.012)
  }
  for(const [x,w,n] of [[-3.362,2.155,12],[1.294,1.04,5]]){
    for(let i=0;i<3;i++){
      const y=1.173+i*.66
      if(i>0)box(wood,honey,x,y-.048,-4.127,w,.085,.526)
      for(let j=0;j<n;j++){
        if(random()<.09)continue
        const xx=x+((j+.5)/n-.5)*w
        if(i===1&&j%5<3)tumbler(xx,y,-4.053)
        else wine(xx,y,-4.123+random()*.087,.445+random()*.113)
      }
    }
  }
  plane(board,0xfffbe8,-.727,2.34,-4.112,2.46,1.23)
  trim(-.727,2.34,-4.106,2.53,1.306,wood,honey,.088)
  trim(-.727,2.34,-4.072,2.46,1.23,iron,brass,.014)
  for(let j=0;j<9;j++)tumbler(-1.65+j*.235,1.14,-4.168)
  // Chimney built out of the rear wall. Layered coals sit behind fire irons.
  base(fx,0,-4.8)
  box(brick,0xc68960,0,2,.19,2.32,4,.35)
  box(brick,0xc67249,0,2.566,.518,2.268,2.859,.534)
  box(brick,0x371607,0,.65,.498,1.748,1.309,.198)
  for(const sign of [-1,1]){
    box(brick,0xad6141,sign*.974,.66,.62,.446,1.313,.568)
    box(satin,0x685041,sign*.96,.19,.65,.484,.285,.582)
    box(satin,0x83664d,sign*.973,1.23,.626,.49,.16,.613)
  }
  box(satin,0x6d5e53,0,.065,.85,2.61,.13,1.15)
  box(wood,honey,0,1.435,.706,2.764,.147,.669)
  box(wood,oak,0,1.331,.65,2.613,.082,.611)
  // Three mounted albumen prints occupy the same frame. Share the large
  // photograph and crop each plate with UVs to keep just one texture in VRAM.
  const contactSheet=loader.load('materials/founders.webp',invalidate)
  contactSheet.colorSpace=T.SRGBColorSpace
  contactSheet.anisotropy=4
  const albumen=finish(contactSheet,.69,0,{emissive:0x836c58,emissiveMap:contactSheet})
  const centre=2.388,spacing=.605
  box(wood,dark,0,centre,.83,2.116,1.378,.09)
  box(satin,0xe6cb98,0,centre,.88,1.91,1.176,.014)
  trim(0,centre,.886,2.03,1.294,wood,0x8d4628,.078)
  trim(0,centre,.922,2.018,1.28,iron,brass,.013)
  trim(0,centre,.898,1.943,1.206,wood,oak,.049)
  trim(0,centre,.911,1.893,1.157,iron,0xdfb46d,.016)
  for(const side of [-1,1]){
    box(wood,oak,0,centre+side*.681,.888,2.194,.056,.164)
    box(iron,brass,0,centre+side*.655,.961,2.16,.009,.014)
    for(const top of [-1,1]){
      box(iron,brass,side*1.012,centre+top*.629,.933,.063,.063,.014,pi/4)
      box(wood,dark,side*1.012,centre+top*.629,.944,.029,.029,.012,pi/4)
    }
  }
  for(let i=0;i<3;i++){
    const x=(i-1)*spacing
    trim(x,centre,.891,.555,1.061,iron,0xa57640,.008)
    trim(x,centre,.897,.521,1.027,wood,dark,.017)
    const g=new T.PlaneGeometry(.506,1.012)
    const uv=g.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setXY(j,(i+.13+.74*uv.getX(j))/3,.20+.80*uv.getY(j))
    g.translate(x,centre,.892)
    add(g,albumen,0xfff7eb)
  }
  // The ribbon is pinned beneath the member the player is following.
  const ribbon=paper(128,256,c=>{
    c.beginPath()
    c.moveTo(18,26);c.lineTo(110,26);c.lineTo(110,250)
    c.lineTo(64,206);c.lineTo(18,250);c.closePath()
    c.fillStyle='#792419';c.fill()
    c.strokeStyle='#d5a35c';c.lineWidth=5;c.stroke()
    c.save();c.translate(64,58);c.rotate(pi/4)
    c.fillStyle='#ba782e';c.fillRect(-38,-38,76,76)
    c.strokeStyle='#ffe2a1';c.strokeRect(-34,-34,68,68)
    c.fillStyle='#ffdb85';c.fillRect(-16,-16,32,32)
    c.restore()
  })
  const pin=new T.Mesh(new T.PlaneGeometry(.12,.24),new T.MeshBasicMaterial({map:ribbon,alphaTest:.5}))
  pin.position.set(fx,1.65,-3.82)
  scene.add(pin)
  box(iron,black,0,.244,.972,1.455,.086,.495)
  for(let i=-6;i<=6;i++)rod(iron,black,i*.11,.325,1.243,.015,.309)
  for(const y of [.29,.438])rod(iron,black,0,y,1.241,.021,1.436,half)
  for(let i=0;i<3;i++)rod(wood,0x582710,0,.318+i*.081,.963+i*.091,.083,1.15,half+(i-1)*.08)
  for(let i=0;i<32;i++)rod(glow,pick([0xd45211,0xe69728]),random()*1.31-.654,.309+random()*.08,.902+random()*.31,.021+random()*.024,.022,0,6)
  const flameMap=paper(128,256,(c,w,h)=>{
    const g=c.createRadialGradient(61,179,0,61,179,154)
    g.addColorStop(0,'#fff8bc');g.addColorStop(.44,'#ffa422d8')
    g.addColorStop(.79,'#dc2b076d');g.addColorStop(1,'#bd330000')
    c.fillStyle=g
    c.beginPath();c.moveTo(63,h)
    c.bezierCurveTo(-50,242,39,82,99,0)
    c.bezierCurveTo(63,87,152,188,63,h)
    c.fill()
  })
  const flames=[]
  const flameMat=new T.SpriteMaterial({map:flameMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
  for(let i=-6;i<=6;i++){
    const fire=new T.Sprite(flameMat)
    fire.position.set(fx+i*.097,.59,-3.68+random()*.071)
    scene.add(fire);flames.push(fire)
  }
  // Two wooden tables, turned legs and slatted cafe chairs.
  function table(x,z,cards=false){
    base(x,0,z,cards?-.11:.03)
    contact(0,.006,0,2.48,2.82)
    for(const i of [-1,1])for(const j of [-1,1]){
      const px=.64*i,pz=.61*j
      contact(px,.01,pz,.41,.41)
      turned(wood,oak,px,0,pz,[[.059,0],[.069,.044],[.049,.084],[.063,.129],[.038,.192],[.059,.467],
        [.042,.531],[.064,.589],[.06,.643],[.078,.661],[.072,.732],[.073,.84]],12)
      box(wood,oak,px,.785,pz,.145,.198,.145)
    }
    box(wood,0x93542d,0,.796,0,1.438,.139,1.341)
    for(let j=-3;j<=3;j++)box(wood,pick([honey,0xc38555,0xd39561]),0,.914,j*.222,1.681,.093,.22)
    for(const sign of [-1,1]){
      const pz=sign*.924
      for(const j of [-1,1])for(const k of [-1,1])box(wood,oak,j*.21,.247,pz+k*.215,.046,.496,.053)
      box(wood,honey,0,.53,pz,.541,.064,.529)
      for(const j of [-1,1])box(wood,oak,j*.221,.811,pz+sign*.229,.053,.679,.048)
      for(const y of [.912,1.064])box(wood,honey,0,y,pz+sign*.229,.442,.095,.046)
    }
    if(cards){
      plane(satin,0xbda67f,0,.963,0,1.475,.911,-half)
      for(const j of [-1,1])for(const k of [0,.026])plane(satin,0x7a271a,0,.964,(.394+k)*j,1.475,.012,-half)
      plane(satin,0xedce90,.017,.967,0,.359,.218,-half,0,.074)
      for(const j of [-1,1])plane(wood,0x53301e,.015+.091*j,.968,-.02,.212,.003,-half,0,-.51*j)
      rod(satin,0x962414,0,.971,-.04,.033,.009)
      for(let i=0;i<4;i++){
        const face=new T.PlaneGeometry(.143,.205)
        const uv=face.attributes.uv
        for(let j=0;j<uv.count;j++)uv.setX(j,(i+uv.getX(j))/4)
        face.rotateZ(.11-i*.208).rotateX(-half).translate(-.496+i*.062,.966+i*.001,.15+i*.019)
        add(face,hand,0xffffff)
      }
      for(let i=0;i<5;i++)rod(iron,brass,.08+random()*.27,.97,-.21+random()*.039,.032,.013)
    }
    if(!cards){
      tableGlasses()
      wine(-.138,.962,-.21,.465)
    }
  }
  function tableGlasses(){
    for(const sign of [-1,1])tumbler(.51*sign,.966,-.386*sign,0x9f5c17)
  }
  const letterTable=[2.35,1.38]
  table(...letterTable,true)
  table(-3.28,1.22)
  base(5,0,0,-half)
  print(-2.98,2.232,.083,1.413,1)
  print(3.073,2.232,.083,1.413,0)
  // Open return to the brewhouse and the framed ace above the sideboard.
  base(0,0,4.8,pi)
  for(const s of [-1,1]){
    box(wood,dark,s*1.032,1.33,.088,.204,2.66,.286)
    box(wood,honey,s*1.024,1.33,.237,.107,2.66,.038)
    for(const h of [.118,2.6])box(wood,oak,s*1.053,h,.165,.239,h<1?.236:.12,.199)
  }
  box(iron,brass,0,.002,.055,1.86,.012,.2)
  box(wood,dark,0,2.86,.088,2.354,.4,.286)
  for(const h of [2.684,3.047])box(wood,honey,0,h,.237,2.434,.046,.106)
  plane(doorplate,0xffffff,0,2.864,.255,1.244,.292)
  trim(0,2.864,.255,1.26,.306,iron,brass,.016)
  for(const x of [-3.26,3.3]){
    box(wood,oak,x,.472,.361,2.186,.938,.568)
    box(wood,honey,x,.963,.369,2.21,.075,.637)
    for(let i=-1;i<=1;i++){
      trim(x+i*.721,.51,.673,.592,.736,wood,honey)
      rod(iron,brass,x+i*.721,.756,.725,.029,.063)
    }
    contact(x,0,.691,2.831,.644)
  }
  print(-3.26,2.07,.089,2.20,2)
  box(wood,dark,3.3,1.85,.092,.536,.698,.057)
  trim(3.3,1.85,.137,.498,.648,iron,brass,.035)
  plane(card,0xffffff,3.3,1.85,.133,.36,.529)
  for(const x of [2.49,2.72,3.99,-4.12,-3.91,-2.56])wine(x,1.001,.354,.483+random()*.06)
  // A single brass candlestick among the keepsakes.
  turned(iron,brass,3.649,1.002,.477,[[.118,0],[.109,.028],[.035,.046],[.027,.165],[.041,.19],[.037,.22],[.081,.26],[.086,.269],[0,.273]])
  rod(satin,0xffe7bb,3.649,1.377,.477,.036,.212)
  turned(glow,0xffedb2,3.649,1.483,.477,[[0,0],[.019,.009],[.021,.034],[.012,.067],[0,.098]])
  // Opaline pendant shades with spun brass collars and pools of lamplight.
  base(0,0,0)
  hangHops(scene,[[-3.43,3.59,-2.04,.93],[-3.12,3.59,-2.04,.73],
    [-2.8,3.59,-2.04,.96],[1.437,3.59,-2.04,.89],[1.75,3.59,-2.04,.77],
    [-4.06,3.59,2.04,.97],[-3.74,3.59,2.04,.75]])
  function point(color,position,power,reach){
    const o=new T.PointLight(color,power,reach)
    o.position.set(...position);scene.add(o)
    return o
  }
  function bloom(x,y,z,size,opacity,color){
    const sprite=new T.Sprite(new T.SpriteMaterial({map:shade.map,color,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
    sprite.position.set(x,y,z)
    sprite.scale.setScalar(size)
    scene.add(sprite)
  }
  for(const [x,y,z] of [[-1.817,2.88,-1.937],[.899,2.88,-1.937],[2.35,2.741,1.38],[-3.28,2.74,1.22]]){
    rod(iron,black,x,(4+y)/2,z,.013,4-y)
    turned(iron,brass,x,y,z,[[.116,-.02],[.097,.112],[.052,.138],[.029,.25]])
    turned(glow,0xffedbe,x,y,z,[[0,-.218],[.182,-.213],[.334,-.196],[.343,-.168],[.244,-.128],[.164,-.048],[.116,0]],28)
    rim(x,y-.185,z,.341,.013)
    const bulb=new T.SphereGeometry(.098,16,10).translate(x,y-.244,z)
    add(bulb,glow,0xfff4d7)
    bloom(x,y-.34,z+.064,2.024,.321,0xffbf68)
    if(z<0)point(0xffc88a,[x,y-.36,z+.09],8.8,5.63)
  }
  const hearth=point(0xff8131,[fx,.623,-3.41],4.1,4.41)
  bloom(fx,.62,-3.36,2.46,.34,0xff912e)
  const candle=point(0xffb354,[-3.649,1.577,4.3],.74,2.542)
  bloom(-3.649,1.535,4.312,.631,.34,0xffc683)
  point(0xffb465,[2.19,2.31,1.25],7.3,5.72)
  const sun=new T.SpotLight(0x92c5ff,94,15,.971,.625,1.68)
  sun.position.set(-4.61,3.32,1.23);sun.target.position.set(.31,.633,-.85)
  sun.castShadow=true
  sun.shadow.mapSize.set(1024,1024)
  sun.shadow.camera.near=.2
  sun.shadow.bias=-.00025;sun.shadow.normalBias=.009
  const domeLight=new T.HemisphereLight(0xc4d8ff,0xb58c70,.69)
  scene.add(sun,sun.target,domeLight)
  // A few fine shafts of light across the dust beside the west windows.
  const beam=new T.BufferGeometry(),coords=[],colors=[]
  for(const center of [-1.03,1,3.03]){
    bloom(-4.857,2.674,center,3.12,.12,0xc2daff)
    for(let j=0;j<13;j++){
      const z=center+random()*1.327-.663,y=2.17+random()*1.042
      const w=.061+random()*.174,k=.012+random()*.026
      for(const [a,b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        coords.push(-4.72+a*5.35,y-a*2.85,z+b*w-a*1.981)
        colors.push(1,.859,.609,a?0:k)
      }
    }
  }
  beam.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  beam.setAttribute('color',new T.Float32BufferAttribute(colors,4))
  const shafts=flat(null,{transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending})
  scene.add(new T.Mesh(beam,shafts))
  const dust=new T.BufferGeometry()
  const specks=[]
  for(let i=0;i<240;i++)specks.push(-4.6+random()*5.566,.29+random()*3.23,random()*6.117-3.23)
  dust.setAttribute('position',new T.Float32BufferAttribute(specks,3))
  const motes=new T.Points(dust,new T.PointsMaterial({color:0xffe0b0,transparent:true,opacity:.27,blending:T.AdditiveBlending,size:.013,depthWrite:false}))
  scene.add(motes)
  function flush(target,cast=false,service){
    for(const [material,list] of pieces){
      const mesh=new T.Mesh(mergeGeometries(list),material)
      if(service){
        const end=service.get(material)??0
        if(end!==list.length)serviceMeshes.push([mesh.geometry,list.slice(0,end).reduce((n,g)=>n+g.index.count,0)])
      }
      mesh.receiveShadow=!material.isMeshBasicMaterial
      mesh.castShadow=cast&&mesh.receiveShadow&&material!==floor
      target.add(mesh)
      list.forEach(g=>g.dispose())
    }
    pieces.clear()
  }
  // The street entrance is a separate wall opening. Its leaf swings out
  // into the yard, so the customer aisle stays clear even at half travel.
  const pine=0x416054,edge=0x68806c,moss=0x2e453b
  const enamel=(label,w=768,h=168)=>flat(paper(w,h,(c)=>{
    c.fillStyle='#17352d';c.fillRect(0,0,w,h)
    c.strokeStyle='#dbbf86'
    for(const i of [6,13]){c.lineWidth=i===6?4:1.5;c.strokeRect(i,i,w-i*2,h-i*2)}
    c.fillStyle='#fff1c7'
    c.textAlign='center'
    c.font='bold '+Math.round(h*.66)+'px Georgia,serif'
    c.fillText(label,w/2,h*.737,w-60)
    for(let i=0;i<1900;i++){
      c.fillStyle=random()>.5?'#edd0a921':'#24180942'
      c.fillRect(random()*w,random()*h,random()*5,random()*3)
    }
  }))
  const sign=enamel('ESTAMINET')
  const openSign=enamel('OUVERT',512,186)
  const mat=finish(paper(512,320,(c,w,h)=>{
    c.fillStyle='#98714c';c.fillRect(0,0,w,h)
    for(const i of [14,21,39]){
      c.strokeStyle=i===39?'#7a5430':'#452e1b';c.lineWidth=i===14?8:3
      c.strokeRect(i,i,w-2*i,h-2*i)
    }
    for(let i=0;i<35000;i++){
      c.fillStyle=pick(['#ffdf9b4c','#34231277','#2915004d'])
      c.fillRect(random()*w,random()*h,1,random()*7)
    }
    for(const x of [155,284,333]){
      c.save();c.translate(x,112+random()*80);c.rotate(random()-.45)
      for(let i=0;i<800;i++){
        c.fillStyle='rgba(31,22,12,'+random()*.24+')'
        c.fillRect((random()+random()-1)*53,random()*107-52,random()*9,random()*9)
      }
      c.restore()
    }
  }))
  base(5,0,-1.02,-half)
  const pane=flat(null,{transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide})
  for(const s of [-1,1]){
    box(wood,moss,s*.75,1.60,-.049,.091,3.20,.271)
    box(wood,pine,s*.788,1.614,.096,.162,3.23,.125)
    box(wood,edge,s*.85,1.614,.179,.045,3.23,.04)
    box(wood,edge,s*.733,1.593,.163,.029,3.186,.027)
    box(wood,moss,s*.803,.115,.109,.201,.23,.171)
    box(wood,pine,s*.801,.225,.111,.216,.043,.193)
    box(iron,brass,s*.801,.218,.21,.208,.01,.013)
  }
  for(const y of [2.47,3.175]){
    box(wood,moss,0,y,.002,1.691,.169,.307)
    box(wood,edge,0,y+.049,.168,1.72,.038,.06)
  }
  box(wood,pine,0,3.315,.08,1.806,.131,.211)
  box(wood,edge,0,3.395,.091,1.873,.052,.295)
  plane(pane,0xbde6ee,0,2.817,.022,1.415,.543)
  for(let i=-2;i<=2;i++)box(wood,pine,i*.24,2.826,.089,.027,.571,.055)
  box(wood,dark,0,2.823,.137,1.282,.321,.053)
  plane(sign,0xffedcc,0,2.823,.167,1.258,.293)
  trim(0,2.823,.172,1.283,.317,iron,brass,.018)
  box(floor,0xb8ab92,0,-.047,-.146,1.579,.15,.453)
  box(iron,brass,0,.034,.044,1.399,.02,.066)
  box(satin,0x482e1d,0,.012,.676,1.552,.025,.906)
  plane(mat,0xe9d4b5,0,.026,.676,1.55,.901,-half)
  // A brass bell over the door, a peg rail and a visitor's felt hat.
  box(iron,black,.638,2.542,.212,.044,.064,.232)
  turned(iron,brass,.638,2.326,.303,[[.098,0],[.099,.015],[.078,.038],[.063,.135],[.036,.16],[.013,.167],[.013,.231]],28)
  rim(.638,2.351,.303,.085,.007)
  rod(iron,black,.638,2.318,.303,.014,.073)
  add(new T.SphereGeometry(.028,12,8).translate(.638,2.277,.303),iron,brass)
  box(wood,oak,2.04,2.099,.045,1.748,.17,.105)
  for(let j=0;j<5;j++){
    const x=1.34+j*.347
    box(iron,black,x,2.114,.172,.024,.026,.163)
    rod(iron,brass,x,2.129,.25,.023,.085)
    add(new T.SphereGeometry(.036,12,8).translate(x,2.175,.25),iron,brass)
  }
  const felt=0x564b41
  function hat(radius,height,col,y,z){
    add(new T.CylinderGeometry(radius,radius+.006,height,32).rotateX(1.28).translate(2.372,y,z),satin,col)
  }
  hat(.276,.022,felt,1.972,.19)
  hat(.171,.167,felt,2.001,.275)
  hat(.178,.041,0x2f241e,1.989,.228)
  // Light cast on the tiles changes as the leaf opens.
  const wash=point(0xffe3ba,[4.13,1.98,-1.36],3.53,4.58)
  // Keep the two ordinary glasses last in each material batch. A visitor
  // can clear this table without splitting any of the room's draw calls.
  const serviceMeshes=[]
  const service=new Map([...pieces].map(([m,list])=>[m,list.length]))
  base(letterTable[0],0,letterTable[1],-.11)
  tableGlasses()
  flush(scene,true,service)
  scene.userData.clearTable=clear=>{
    for(const [geometry,end] of serviceMeshes)geometry.setDrawRange(0,clear?end:Infinity)
  }

  // Door leaf and glazing, assembled in a frame with its origin on the hinge pin.
  const leaf=new T.Group()
  leaf.position.set(5.032,0,-1.724)
  scene.add(leaf)
  base(.704,0,0)
  const width=1.397
  for(const y of [.22,1.271,2.164])rod(iron,brass,-.695,y,.046,.022,.147)
  for(const side of [-1,1]){
    box(wood,pine,side*.625,1.21,0,.147,2.355,.079)
    box(wood,edge,side*.546,1.694,.047,.028,1.207,.034)
    box(wood,moss,side*.268,.579,-.019,.547,.684,.04)
    box(wood,edge,side*.268,.579,.016,.405,.557,.055)
    trim(side*.268,.579,.045,.422,.579,wood,edge,.024)
    trim(side*.268,.579,.044,.493,.653,wood,pine,.018)
    plane(pane,0x9ec9e1,side*.269,1.683,-.003,.545,1.2)
    for(const y of [1.50,1.894])box(wood,pine,side*.272,y,.008,.548,.042,.052)
  }
  for(const [y,h] of [[.157,.231],[1.01,.183],[2.313,.15]]){
    box(wood,pine,0,y,0,1.102,h,.081)
    box(wood,edge,0,y+.5*h-.018,.047,1.109,.037,.026)
  }
  box(wood,pine,0,1.205,.001,.053,2.096,.08)
  box(iron,0xad8044,0,.113,.046,width-.051,.111,.017)
  box(iron,0xc7954b,.621,1.159,.049,.08,.398,.032)
  box(iron,black,.621,1.067,.067,.019,.047,.009)
  for(const y of [1.126,1.274])box(iron,brass,.621,y,.105,.027,.032,.103)
  rod(iron,brass,.621,1.2,.148,.022,.209)
  for(const y of [.107,.916,1.305,2.341])for(const s of [-1,1])add(new T.SphereGeometry(.011,8,6).translate(s*.621,y,.052),iron,brass)
  box(wood,dark,0,1.599,.074,.579,.224,.038)
  plane(openSign,0xffefca,0,1.599,.095,.558,.204)
  for(const s of [-1,1])rod(iron,brass,s*.108,1.785,.081,.005,.284,s*.877)
  flush(leaf)

  // A short cobbled lane. All the frames, gate, rainwater pipe and stone
  // courses sit at their own depth outside, even when glimpsed through glass.
  base(5,0,-1.02,-half)
  const yard=new T.Group()
  scene.add(yard)
  // Inside the taproom the street is visible only through the door and
  // its glazed fanlight. Keep a margin around the entire opening, including
  // the outer jambs, and stop culling altogether at the threshold.
  const opening=new T.Box3(v(4.73,-.16,-1.92),v(5.3,3.31,-.12))
  const projection=new T.Matrix4(),view=new T.Frustum()
  scene.onBeforeRender=(_,__,camera)=>{
    yard.visible=camera.position.x>=4.54||
      view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)).intersectsBox(opening)
  }
  const stones=flat(load('paving.jpg'))
  const exterior=flat()
  const paintwork=flat(planks)
  const muted=flat(paving)
  const daylightBrick=flat(masonry)
  const pavement=new T.PlaneGeometry(9.2,7.6,32,26)
  const pavingUV=pavement.attributes.uv
  for(let i=0;i<pavingUV.count;i++)pavingUV.setXY(i,pavingUV.getX(i)*6,pavingUV.getY(i)*4.97)
  add(pavement.rotateX(-half).translate(.78,-.118,-3.735),stones,0xe9e1ce,3.36)
  const laneColor=pavement.attributes.color
  for(let i=0;i<laneColor.count;i++){
    const x=pavingUV.getX(i)/6,z=pavingUV.getY(i)/4.97
    const inset=Math.min(x,1-x,z,1-z)
    const tone=(.15+.85*T.MathUtils.smoothstep(inset,0,.29))*(.68+.48*random())
    laneColor.setXYZ(i,laneColor.getX(i)*tone,laneColor.getY(i)*tone,laneColor.getZ(i)*tone)
  }
  // Raised stone curb and shallow rain gutter across the lane.
  for(let j=-4;j<=5;j++){
    box(muted,0xf5eddb,j+.22,-.07,-6.533,.991,.113,1.294)
    box(muted,j%3?0xf7f3df:0xded9cf,j+.22,-.031,-5.775,.992,.164,.23)
  }
  box(exterior,0x4b4940,.73,-.112,-5.537,9.08,.012,.121)
  for(const s of [-1,1])box(muted,0xe3daca,s*1.761,-.061,-.457,1.872,.155,.826)
  for(const x of [-3.21,-2.633,-2.056,-1.477,-.9,.9,1.477,2.056,2.633,3.21])
    box(muted,0x949493,x,-.072,-.929,.571,.094,.127)
  const sky=courtyardSky(yard)
  // The dairy across the lane catches the late sky in upper panes.
  const litWindow=flat(paper(256,384,(c,w,h)=>{
    const g=c.createLinearGradient(0,0,0,h)
    g.addColorStop(0,'#c9e0e9');g.addColorStop(.36,'#8a999b');g.addColorStop(.38,'#435455')
    g.addColorStop(.83,'#2f3631');g.addColorStop(1,'#6d6754')
    c.fillStyle=g;c.fillRect(0,0,w,h)
    for(let i=0;i<28;i++){
      const x=random()*w
      c.fillStyle=i%2?'#302a225e':'#e4baa51d';c.fillRect(x,random()*105,random()*6,294)
    }
    c.fillStyle='#fffde679';c.fillRect(0,237,w,148)
    for(let x=0;x<w;x+=3){c.fillStyle='#36271744';c.fillRect(x,237,2,149)}
    for(let i=0;i<1800;i++){
      c.fillStyle=random()>.5?'#0e1c2835':'#fff1bc4e'
      c.fillRect(random()*w,random()*h,2,random()*4)
    }
  }))
  function brickwork(x,z,w,h,angle=0){
    const g=new T.PlaneGeometry(w,h,22,15)
    const uv=g.attributes.uv
    add(g.rotateY(angle).translate(x,h/2-.119,z),daylightBrick,0xffd8b4,1.87)
    const clr=g.attributes.color
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i)
      uv.setXY(i,u*w/2.4,v*h/2.4)
      const k=(.21+.79*T.MathUtils.smoothstep(Math.min(u,v,1-u,1-v),0,.21))*(.78+random()*.45)
      clr.setXYZ(i,clr.getX(i)*k,clr.getY(i)*k,clr.getZ(i)*k)
    }
  }
  for(const s of [-1,1]){
    const x=.78+4.55*s
    brickwork(x,-3.8,7.64,2.89,-s*half)
    box(exterior,0xbcae9b,x,2.81,-3.8,.27,.13,7.63)
  }
  brickwork(.78,-7.24,9.2,5.14)
  for(const [x,w] of [[-1.92,3.95],[3.62,3.66]]){
    box(muted,0x8a8477,x,.163,-7.196,w,.562,.087)
    box(muted,0xb9ad9b,x,.481,-7.104,w,.114,.176)
  }
  box(exterior,0x473428,.78,4.96,-7.068,9.2,.21,.38)
  box(exterior,0x766257,.78,5.144,-6.971,9.2,.28,.36)
  rod(exterior,0x574a3b,-.232,2.455,-7.088,.068,4.966)
  for(const y of [.15,.71,2.54,4.47])rod(exterior,0x907969,-.232,y,-7.088,.086,.061)
  plane(shade,0x391703,-.18,2.45,-7.232,.663,8.93)
  for(const x of [-2.64,-1.04,2.624,4.07]){
    for(const y of [1.703,3.865]){
      plane(shade,0x391703,x+.063,y-.228,-7.23,2.768,2.95)
      box(exterior,0x392917,x,y,-7.161,1.104,1.582,.139)
      plane(litWindow,0xffffff,x,y,-7.081,1.02,1.48)
      for(let j=-1;j<=1;j++)box(paintwork,0xfbf0d0,x+j*.481,y,-7.065,.06,1.553,.075)
      for(let i=-2;i<=2;i++)box(paintwork,0xfffee5,x,y+i*.361,-7.063,1.031,.06,.071)
      for(const s of [-1,1])box(muted,s<0?0xd0cbbb:0xb9ae9a,x,y+s*.804,-7.078,1.241,.153,.286)
    }
  }
  const gate=.949
  box(exterior,0x352515,gate,1.307,-7.211,1.64,2.688,.036)
  for(let i=-4;i<=4;i++)box(paintwork,pick([0x8ca991,0x81a498,0x879e93]),gate+i*.18,1.334,-7.14,.177,2.714,.122)
  for(const y of [.202,1.223,2.41])for(const j of [-1,1]){
    box(paintwork,0x718b7a,gate+j*.401,y,-7.041,.786,.142,.094)
    box(exterior,0x484334,gate+j*.455,y,-6.962,.598,.046,.057)
    for(const i of [-1,1])add(new T.SphereGeometry(.018,8,6).translate(gate+j*.455+i*.212,y,-6.93),exterior,0x968762)
  }
  box(paintwork,0x789082,gate,1.303,-6.984,.074,2.665,.084)
  for(const k of [-1,1])box(muted,0xd5c8b4,gate+k*.875,1.31,-7.088,.136,2.84,.262)
  box(muted,0xd5c8b4,gate,2.819,-7.031,1.99,.266,.366)
  box(paintwork,0x6d4734,gate,3.735,-7.191,1.684,.572,.067)
  plane(enamel('LAITERIE',512,124),0xffeed4,gate,3.737,-7.145,1.601,.479)
  // Tinned milk churns outside the dairy.
  for(const [x,z,h] of [[-1.562,-6.481,.89],[-1.147,-6.56,.837],[-1.313,-6.229,.631]]){
    turned(muted,0xe5dee2,x,-.016,z,[[.162,0],[.175,.029],[.16,.66*h],[.117,.77*h],[.114,.904*h],[.123,.927*h],[.118,.984*h],[.048,h],[0,h]],12)
    for(const y of [.024,.62*h,.653*h])rod(exterior,0x565545,x,y,z,.172,.024)
    for(const j of [-1,1])box(exterior,0x736f60,x+j*.175,.60*h,z,.049,.109,.096)
    contact(x,-.014,z,.731,.47)
  }
  // A bicycle left leaning against the shutters.
  const spoke=(x1,y1,x2,y2,r,z,color=0x3c3628)=>{
    rod(exterior,color,(x1+x2)*.5,(y1+y2)*.5,z,r,Math.hypot(x2-x1,y2-y1),Math.atan2(y1-y2,x1-x2)-half,6)
  }
  for(const x of [1.709,2.922]){
    add(new T.TorusGeometry(.368,.023,6,36).translate(x,.378,-6.514),exterior,0x2a2521)
    rod(exterior,0xbabbbb,x,.379,-6.515,.036,.067)
    for(let j=0;j<12;j++)spoke(x-.36*Math.cos(j*pi/12),.378-.36*Math.sin(j*pi/12),
      x+.36*Math.cos(j*pi/12),.378+.36*Math.sin(j*pi/12),.003,-6.514,0x858888)
    contact(x,-.014,-6.514,1.159,.281)
  }
  for(const [l,h,x,y] of [[1.709,.378,2.132,.955],[1.709,.378,2.251,.357],[2.251,.357,2.117,1.023],
    [2.251,.357,2.75,.822],[2.132,.955,2.723,.955],[2.922,.378,2.68,1.105],[2.68,1.105,2.827,1.157]])
    spoke(l,h,x,y,.019,-6.484)
  box(paintwork,0x7f4e2c,2.117,1.051,-6.49,.279,.062,.141)
  box(exterior,0x2b221e,2.827,1.157,-6.49,.033,.03,.444)
  add(new T.TorusGeometry(.105,.017,6,22).translate(2.251,.357,-6.442),exterior,0x605d50)
  // Lamp post with a flared cast-iron foot, glazed lantern and rain cap.
  const lampX=-.664,lampZ=-4.257
  bloom(5-lampZ,2.809,lampX-1.02,1.72,.42,0xffc174)
  turned(iron,0x393b32,lampX,-.116,lampZ,[[.173,0],[.16,.277],[.113,.338],[.099,.809],[.079,.874],
    [.066,1.112],[.043,2.546],[.132,2.596],[.114,2.739]],16)
  box(exterior,0x4f4536,lampX,2.573,lampZ,.377,.058,.377)
  box(glow,0xffe7ac,lampX,2.809,lampZ,.361,.442,.361)
  for(const i of [-1,1])for(const j of [-1,1])rod(iron,0x3c3528,lampX+.18*i,2.811,lampZ+.18*j,.022,.485)
  add(new T.CylinderGeometry(.057,.379,.251,4).rotateY(pi*.25).translate(lampX,3.151,lampZ),iron,black)
  rod(iron,black,lampX,3.341,lampZ,.029,.193)
  for(const [x,z,k] of [[-.664,-4.26,1.3],[-.757,-4.36,.717],[.54,-5.57,4.16]])
    contact(x,-.115,z,k,k*.712)
  // Broken joints in four courses of fieldstone along the curb.
  for(let j=0;j<4;j++)for(let i=-8;i<11;i++){
    const x=i*.459+j%2*.229
    box(muted,pick([0xfff4e8,0xe7e3d9,0xf4f0e9]),x,-.128,-5.36+j*.224,.446,.061,.211)
  }
  // Cool winter light between the brick walls, warmer beneath the lamp.
  const haze=flat(shade.map,{transparent:true,opacity:.31,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
  plane(haze,0xffc680,lampX,-.105,lampZ,3.67,2.24,-half)
  const street=marketStreet({yard,flat,load,paper,flush,box,turned,plane,rod,base,add,random,pick,trim,contact,
    bloom,shade,exterior,paintwork,daylightBrick,litWindow,enamel,stones,muted,glow})
  street.bake()

  // Reuse a single batch of particles. The sky here follows the same season
  // and weather as the glazing in the cellar on the other side of the house.
  const flurry=new T.BufferGeometry()
  const flakes=new Float32Array(256*3)
  for(let i=0;i<flakes.length;i+=3){
    flakes[i]=5.6+random()*5.85
    flakes[i+1]=random()*4.74
    flakes[i+2]=-3.68+random()*5.54
  }
  flurry.setAttribute('position',new T.BufferAttribute(flakes.slice(),3))
  const snow=new T.Points(flurry,new T.PointsMaterial({map:shade.map,color:0xfff9e6,size:.033,opacity:.86,transparent:true,depthWrite:false}))
  snow.visible=false
  yard.add(snow)
  function daylightAtDoor(season,weather){
    seasonGlass(season)
    const winter=season===0
    sun.color.set(winter?0x8dc4ff:0xffefd5)
    sun.intensity=winter?93:106
    domeLight.color.set(winter?0xc0dbff:0xfff8ee)
    scene.fog.color.set(winter?0x58697f:0x74593e)
    shafts.color.set(winter?0x81acff:0xffffff)
    sky.sun.value=weather==='Thunderclouds'?0:[.15,.56,.99,.48][season]
    snow.visible=weather==='Soft snow'
    const tone=[0xdbe9ff,0xfffbec,0xffedd3,0xffdfbb][season]
    for(const material of [stones,daylightBrick,paintwork,muted,exterior]){
      material.color.set(tone).multiplyScalar(snow.visible?1.57:1.16)
    }
  }
  let doorOpen=false,progress=0,lastDoorTime=0
  function updateDoor(){
    const now=performance.now()
    const goal=Number(doorOpen)
    if(goal!==progress){
      const d=Math.min(1,(now-lastDoorTime)/780)
      progress=doorOpen?Math.min(1,progress+d):Math.max(0,progress-d)
      lastDoorTime=now
      if(progress!==goal)invalidate()
    }
    const angle=T.MathUtils.smoothstep(progress,0,1)
    leaf.rotation.y=-half+1.64*angle
    wash.intensity=3.53+angle*4.82
  }
  function setDoor(open,animated=true){
    doorOpen=!!open
    lastDoorTime=performance.now()
    if(!animated)progress=Number(doorOpen)
    updateDoor()
    invalidate()
  }
  function tick(seconds){
    updateDoor()
    sky.time.value=seconds
    if(yard.visible)street.tick(seconds)
    if(yard.visible&&snow.visible){
      const p=flurry.attributes.position
      for(let i=0;i<p.count;i++){
        const time=seconds*(.482+.029*(i%13))+flakes[3*i+1]
        p.setXYZ(i,flakes[i*3]+.21*Math.sin(.9*time+i),4.74-time%4.74,flakes[i*3+2]+.36*Math.cos(time*1.412))
      }
      p.needsUpdate=true
    }
    motes.position.y=Math.sin(seconds*.284)*.16
    motes.rotation.y=seconds*.015
    const a=Math.sin(seconds*10.43)+.641*Math.sin(seconds*16.418)
    hearth.intensity=4.2+a*.386
    candle.intensity=.74+.049*a
    flames.forEach((f,i)=>{
      const h=(.78+.177*Math.sin(seconds*6.41+i*3.43)+.14*Math.sin(seconds*11.241+i*8.43))*(1-Math.abs(i-6)*.098)
      f.position.y=.369+h*.371
      f.scale.set(.256+.057*Math.sin(seconds*4.38+i*4.63),h,1)
    })
  }
  let lastKey
  function sync(state){
    street.sync(state)
    daylightAtDoor((state.turn||0)%4,state.weather)
    const active=state.house?.active??0
    pin.visible=active>=0&&active<3
    pin.position.x=fx+(active-1)*spacing
    const key=JSON.stringify(state.releases.slice(0,4).map(r=>[r.turn,r.name,r.style,r.signature]))
    if(key===lastKey)return
    lastKey=key
    labels.forEach((map,i)=>{
      label(map.image.getContext('2d'),state.releases[i],i)
      map.needsUpdate=true
    })
  }
  tick(0)
  return {scene,...taproomPlan,tick,sync,setDoor,get doorOpen(){return doorOpen}}
}
