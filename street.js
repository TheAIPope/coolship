// In the taproom's local axes the wall of the estaminet runs north–south
// at x = 5. The dairy closes the far end of the courtyard at x = 12.2.
import * as T from 'three'

export const streetPose=[7.13,-.98,-2.83,-.17]
export const visitorPose=[7.72,-1.47,2.385,-.26]
export const streetPoints=[
  {key:'visitor',at:[6.01,1.37,.35]},
  {key:'orchard',at:[8.33,1.48,2.67]}
]
export const streetSolids=[
  [4.54,5.52,-4.8,-1.36],[4.54,5.52,-.64,4.9], // jambs
  [5.52,6.70,-2.04,-1.40], // swung leaf
  [5.52,6.77,-.42,1.21],   // sandwich board
  [8.87,9.65,-2.07,-1.31], // lantern
  [10.76,12.4,-3.13,-1.73],[10.87,12.4,-.11,2.86], // dairy
  [6.20,10.45,1.68,4.65],  // market stall
  [10.2,12.4,2.81,4.65],   // orchard tree
  [5.21,12.4,3.75,4.65],
  [5.21,12.4,-4.85,-4.15]
]

const pi=Math.PI, half=pi/2, tau=2*pi
const vec=(...v)=>new T.Vector3(...v)
const smooth=T.MathUtils.smoothstep
const tint=hex=>new T.Color(hex)


// Outdoor props go through the same static batches as the dairy and cobbles.
// A separate texture for each sign allows a vintage to change in place.
export function marketStreet({
  yard,flat,load,paper,flush,box,turned,plane,rod,base,add,random,pick,trim,contact,
  bloom,shade,exterior,paintwork,daylightBrick,litWindow,enamel,stones,muted,glow
}){
  const timber=paintwork,metal=exterior,chalk=0xebe0ba,brass=0xc39051
  const green=0x315648,leaf=0x527061,black=0x29251f
  const oak=0xc28549, lightOak=0xffd39a
  const stone=[0xf4e4c5,0xe5d6b9,0xd9c49e,0xfffae5]
  const aged=flat(load('lime.jpg'))
  const wood=()=>pick([0xffd5a8,0xc9966d,0xffc98a,0xffedbb,0xe7b375])
  const beam=(m,col,a,b,w,d=w)=>{
    const start=vec(...a),dir=vec(...b).sub(start)
    const q=new T.Quaternion().setFromUnitVectors(vec(0,1,0),dir.clone().normalize())
    const g=new T.BoxGeometry(w,dir.length(),d)
    g.applyQuaternion(q).translate(...start.addScaledVector(dir,.5).toArray())
    add(g,m,col)
  }
  const tube=(m,col,a,b,r,r1=r,n=8)=>{
    const start=vec(...a),dir=vec(...b).sub(start)
    const q=new T.Quaternion().setFromUnitVectors(vec(0,1,0),dir.clone().normalize())
    const g=new T.CylinderGeometry(r1,r,dir.length(),n)
    g.applyQuaternion(q).translate(...start.addScaledVector(dir,.5).toArray())
    add(g,m,col)
  }
  function wall(m,col,x,y,z,width,height,scale=2.6,power=1.74){
    const g=new T.PlaneGeometry(width,height,14,16)
    const uv=g.attributes.uv
    add(g.translate(x,y,z),m,col,power)
    const color=g.attributes.color
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i)
      uv.setXY(i,(x+(u-.5)*width)/scale,(y+(v-.5)*height)/scale)
      const k=(.61+.39*smooth(Math.min(u,v,1-u,1-v),0,.155))*(.84+random()*.30)
      color.setXYZ(i,color.getX(i)*k,color.getY(i)*k,color.getZ(i)*k)
    }
  }
  function bracket(x,y,z){
    box(metal,black,x,y,z,.082,.582,.134)
    box(metal,black,x,y+.21,z+.372,.065,.061,.81)
    beam(metal,black,[x,y-.175,z],[x,y+.21,z+.47],.031)
    box(metal,brass,x,y+.21,z+.735,.086,.098,.103)
  }
  function lantern(x,y,z){
    bracket(x,y,z)
    const p=z+.593
    for(const y0 of [y-.23,y+.073])box(metal,black,x,y0,p,.28,.04,.268)
    box(glow,0xffdd9b,x,y-.079,p,.249,.286,.241)
    for(const dx of [-.121,.121])for(const dz of [-.121,.121])
      rod(metal,0x40362a,x+dx,y-.079,p+dz,.013,.337,0,6)
    add(new T.CylinderGeometry(.023,.211,.131,4).rotateY(pi/4).translate(x,y+.145,p),metal,green)
  }
  function frameWindow(x,y,z,width,height,count=3){
    const w=width/count
    plane(shade,0x211608,x+.015,y-.073,z-.025,width+.8,height+.69)
    box(metal,0x201717,x,y,z+.008,width+.11,height+.14,.082)
    for(let i=0;i<count;i++){
      const u=x+w*(i+.5)-width/2
      plane(litWindow,0xffdda5,u,y,z+.053,w,height)
      box(timber,green,u-w/2,y,z+.074,.058,height,.052)
      for(let j=1;j<4;j++)box(timber,green,u,y+height*(j*.25-.5),z+.075,w,.049,.051)
    }
    trim(x,y,z+.098,width+.034,height+.054,timber,leaf,.091)
    box(muted,0xfff0ce,x,y-height/2-.079,z+.1,width+.25,.131,.302)
    box(muted,0xfedcb4,x,y+height/2+.102,z+.1,width+.27,.181,.207)
    for(const i of [-1,1]){
      box(metal,black,x+i*(width*.5-.026),y,z+.145,.022,height-.102,.024)
      box(muted,0xe8d4ae,x+i*(width*.5+.035),y-.625,z+.083,.148,.213,.199)
    }
  }
  // The exterior of the public house faces across the cobbles. Leave the
  // fanlight and the threshold open so the actual interior stays in view.
  base(5.175,0,-1.02,half)
  for(const [x,w] of [[-3.04,4.52],[2.33,3.1]]){
    wall(daylightBrick,0xffdfbd,x,1.544,0,w,3.346)
    box(muted,0xac9380,x,.19,.041,w,.617,.069)
    box(muted,0xe6d2af,x,.516,.067,w,.095,.137)
    box(metal,0x897659,x,.572,.045,w,.02,.091)
  }
  wall(daylightBrick,0xffdabe,-.71,4.105,0,9.32,1.83)
  wall(aged,0xffe3b4,-.71,5.832,0,9.32,1.621,2.3,2.08)
  for(const x of [-4.41,-2.6,-.79,1.02,2.82])frameWindow(x,5.776,0,1.08,1.236,2)
  for(const y of [4.89,6.58]){
    box(timber,0x754525,-.71,y,.104,9.32,.167,.246)
    box(timber,0xcf9878,-.71,y+.093,.122,9.32,.052,.264)
    for(let x=-5;x<3.9;x+=.72)box(timber,0xa25b34,x,y-.167,.108,.106,.191,.201)
  }
  for(const [x,w] of [[2.506,1.524],[-2.54,2.13],[-4.539,.97]])
    frameWindow(x,1.92,0,w,1.996,w>1.7?4:2)
  for(const s of [-1,1]){
    box(timber,green,s*.791,1.611,.061,.159,3.34,.182)
    box(timber,leaf,s*.879,1.611,.121,.061,3.34,.094)
    box(muted,0xe5dfc4,s*.824,.183,.105,.221,.502,.196)
    box(timber,green,s*.758,1.633,-.084,.072,3.16,.246)
    box(metal,brass,s*.738,1.635,.151,.012,2.58,.019)
  }
  for(const y of [2.474,3.194])box(timber,green,0,y,.074,1.624,.155,.13)
  plane(enamel('ESTAMINET'),0xffffff,0,2.83,.059,1.295,.314)
  box(muted,0xeddcc2,0,3.298,.127,2.046,.155,.426)
  for(let i=-2;i<=2;i++)box(timber,green,.237*i,2.803,.011,.025,.521,.033)
  const houseSign=enamel('BRASSERIE   •   DE SMET',1280,154)
  box(timber,0x70422a,-.725,3.93,.059,7.19,.967,.132)
  plane(houseSign,0xffefd3,-.725,3.93,.142,7.067,.822)
  for(const x of [-4.59,3.137])rod(metal,0x575047,x,3.16,.157,.077,6.54)
  lantern(1.185,2.778,.121)
  bloom(5.873,2.70,-2.207,1.74,.45,0xffc561)
  // Darker Dutch-bond gate wall. A recessed arch, forged hinges and a
  // fresh mortar patch give the opposite lane a different silhouette.
  base(8.49,0,-4.75,0)
  const arch=-.22, radius=1.31, shoulder=1.73
  wall(daylightBrick,0xc7ab92,.04,3.448,-.141,7.32,1.48,2.41,1.27)
  box(muted,0xe5e1d1,.04,4.20,-.057,7.329,.16,.252)
  add(new T.CircleGeometry(1.269,48,0,pi).translate(arch,shoulder,.027),metal,0x211712)
  for(let i=-3;i<=3;i++){
    const x=arch+i*.354
    const h=shoulder+.117+Math.sqrt(radius**2-(x-arch)**2)
    box(timber,pick([0x8e5634,0x936041,0x844d29]),x,h/2-.12,.081,.351,h,.092)
  }
  // Inner reveal and keystone. Each radial stone has a wedge profile.
  function voussoir(i,n){
    const r=1.19,R=i===7?1.572:1.49,z=.264
    const a=i*pi/n+.003,b=(i+1)*pi/n-.003
    const shapes=[]
    for(const depth of [0,z])for(const ang of [a,b])for(const rad of [r,R])
      shapes.push(arch+Math.cos(ang)*rad,shoulder+Math.sin(ang)*rad,depth)
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(shapes,3))
    g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,0,1,1,1,0,0,1,0,0,1,1,1],2))
    g.setIndex([4,5,7,4,7,6,0,4,6,0,6,2,1,3,7,1,7,5,0,1,5,0,5,4,2,6,7,2,7,3])
    g.computeVertexNormals()
    add(g,aged,pick(stone),1.19)
  }
  for(let i=0;i<15;i++)voussoir(i,15)
  for(const k of [-1,1]){
    for(let i=0;i<6;i++)box(aged,pick(stone),arch+k*1.334,.041+.309*i,.119,.294,.303,.259)
    box(muted,0xeedbc4,arch+k*1.334,shoulder-.103,.156,.427,.198,.32)
    for(const y of [.266,1.474]){
      box(metal,0x3d3230,arch+k*.64,y,.158,1.07,.081,.056)
      for(let j=-1;j<=1;j++)rod(metal,0xac8660,arch+k*.64+j*.362,y,.191,.017,.038)
    }
    box(timber,0x61321c,arch+k*.039,1.405,.148,.073,2.953,.062)
    for(const x of [arch+k*1.851,arch+k*2.83])rod(metal,0x554c3f,x,3.012,.025,.04,2.081)
    for(const y of [2.05,2.333,2.63,2.93,3.27,3.54,3.88])rod(metal,0x554c3f,arch+k*2.34,y,.02,.03,1.002,half)
    box(muted,0xceb692,arch+k*2.52,.004,.127,2.048,.197,.265)
  }
  box(metal,0x3b3131,arch-.21,1.009,.192,.187,.282,.044)
  add(new T.TorusGeometry(.087,.016,5,22).translate(arch-.211,.961,.241),metal,0xaf8562)
  plane(enamel('RUE DU MOULIN',768,185),0xfff3d9,arch,3.658,.123,1.891,.449)
  lantern(arch-1.764,2.977,.136)
  bloom(6.506,2.898,-4.012,1.847,.41,0xffc56b)
  // A pitched slate roof and two chimneys above the dairy. The tiny pots
  // in the top courses stay visible when looking up from the doorstep.
  base(5,0,-1.02,-half)
  for(let i=0;i<11;i++){
    const x=-3.62+i*.88
    box(timber,0x423531,x,5.242,-6.894,.117,.194,.347)
  }
  for(let i=0;i<9;i++){
    const z=-7.077-i*.207,y=5.292+i*.174
    beam(muted,pick([0x818e9a,0x697786,0x7c8992]),[-3.878,y,z],[5.441,y,z],.207,.317)
    box(metal,0x353d46,.776,y-.088,z+.155,9.28,.031,.047)
  }
  for(const x of [-2.04,3.61]){
    wall(daylightBrick,0xe9ba9d,x,6.542,-7.977,.845,2.14,2.457,1.24)
    box(metal,0x89513a,x,6.542,-8.22,.842,2.14,.477)
    box(muted,0xe9d5b2,x,7.595,-8.15,.966,.167,.666)
    for(const s of [-1,1]){
      rod(metal,0x9b5939,x+s*.228,7.913,-8.206,.132,.602)
      rod(metal,0xc27b50,x+s*.228,8.188,-8.206,.157,.071)
    }
  }
  // A portable sandwich board at the threshold. Only the lettering changes.
  base(6.01,.119,.35,2.385)
  const menu=flat(paper(512,640,()=>{}))
  box(timber,oak,0,.76,0,.919,1.291,.083)
  plane(menu,0xffffff,0,.76,.052,.846,1.204)
  trim(0,.76,.068,.90,1.269,timber,lightOak,.066)
  for(const k of [-1,1]){
    beam(timber,lightOak,[.41*k,-.118,-.417],[.41*k,1.499,0],.066)
    box(timber,lightOak,k*.443,.62,0,.083,1.481,.094)
    for(const y of [.18,.69,1.32])rod(metal,brass,k*.445,y,.112,.014,.024)
  }
  box(timber,lightOak,0,1.438,0,1.035,.09,.18)
  contact(0,-.095,-.109,1.946,1.09)
  for(const k of [-1,1])contact(k*.43,-.091,0,.29,.34)
  let lastName
  function writeMenu(r){
    const name=r?.name||'Première cuvée'
    const year=r?1900+Math.floor((r.turn||0)/4):null
    const key=[name,year,r?.style].join('|')
    if(key===lastName)return
    lastName=key
    const c=menu.map.image.getContext('2d')
    c.fillStyle='#1b2b26'
    c.fillRect(0,0,512,640)
    c.lineWidth=2;c.strokeStyle='#d7bc89';c.strokeRect(18,18,476,604)
    c.textAlign='center'
    c.fillStyle='#ead89b';c.font='bold 44px Georgia,serif'
    c.fillText('DE SMET',256,91)
    c.font='29px Georgia,serif';c.fillText('•    ESTAMINET    •',256,140)
    c.fillStyle='#fff4d6';c.font='500 77px Caveat, Georgia,serif'
    const words=name.trim().split(/\s+/)
    if(words.length>1&&c.measureText(name).width>422){
      let n=1
      while(n<words.length-1&&words.slice(0,n).join(' ').length<name.length*.43)n++
      c.fillText(words.slice(0,n).join(' '),256,253,421)
      c.fillText(words.slice(n).join(' '),256,335,421)
    }else c.fillText(name,256,290,421)
    c.font='36px Georgia,serif';c.fillStyle='#dfc09c'
    c.fillText(r?.style||'Bière de la maison',256,403,432)
    c.fillText(year?String(year):'◆',256,459)
    c.font='italic 39px Georgia,serif';c.fillStyle='#fff6db'
    c.fillText('Bienvenue !',256,563)
    for(let i=0;i<8200;i++){
      c.fillStyle=i%3?'#e5ead40b':'#0d211e1e'
      c.fillRect(random()*512,random()*640,random()*6,2)
    }
    menu.map.needsUpdate=true
  }
  // Handcart rebuilt as a stall facing the dairy door. The roof cloth
  // hangs between ribs and the scalloped hanging edge moves in a breeze.
  const stallX=8.33,stallZ=3.30
  base(stallX,0,stallZ,pi)
  const poles=0xb17b4f
  for(const k of [-1,1]){
    for(const j of [-1,1]){
      const x=k*1.61,z=.052+j*.789
      box(timber,poles,x,1.109,z,.124,2.461,.117)
      if(j<0)box(timber,poles,x,2.64,z,.124,.93,.117)
      box(metal,0x5c5947,x,.008,z,.141,.228,.144)
      contact(x,-.116,z,.45,.45)
    }
    beam(timber,lightOak,[k*1.61,3.10,-.793],[k*1.61,2.27,1.162],.113)
    beam(timber,lightOak,[k*1.61,1.758,.838],[k*1.61,2.462,.55],.094)
    beam(timber,lightOak,[k*1.61,1.77,.858],[k*1.108,2.329,.858],.093)
  }
  for(let i=0;i<13;i++)box(timber,wood(),(i-6)*.248,.943,-.796,.245,2.106,.071)
  for(const y of [.13,1.375,1.983,2.769])box(timber,oak,0,y,-.715,3.314,.107,.128)
  for(const y of [1.147,1.642]){
    box(timber,lightOak,0,y,-.507,3.143,.075,.353)
    for(let j=-7;j<=7;j++){
      const x=j*.188,z=-.462,h=.197+random()*.109
      turned(metal,pick([0x521b17,0x911e16,0x764023,0x9c4c19]),x,y+.034,z,
        [[.052,0],[.072,.03],[.069,h-.051],[.049,h-.02],[.044,h]],8)
      rod(metal,chalk,x,y+h+.046,z,.067,.059,0,8)
      rod(metal,0xd19871,x,y+.155,z,.073,.071,0,8)
    }
  }
  box(timber,oak,0,.303,.248,3.015,.79,1.117)
  box(timber,lightOak,0,.723,.265,3.246,.11,1.228)
  for(let j=0;j<17;j++)box(timber,wood(),(j-8)*.18,.295,.814,.175,.751,.058)
  box(timber,oak,0,.642,.867,3.05,.066,.051)
  box(timber,oak,0,.054,.866,3.05,.066,.051)
  contact(0,-.114,.429,5.46,3.02)
  // Worn dyed canvas, chalk stripe and stitched hem.
  const fabric=flat(paper(1024,384,(c,w,h)=>{
    c.fillStyle='#ffdfac';c.fillRect(0,0,w,h)
    for(let i=0;i<9;i++){
      const x=i*w/8
      c.fillStyle='#9c3926';c.fillRect(x-32,0,64,h)
      for(const k of [-1,1])c.fillRect(x+40*k,0,3,h)
    }
    for(let i=0;i<9300;i++){
      c.fillStyle=i%3?'#4f271811':'#ffca8b44'
      c.fillRect(random()*w,random()*h,random()*5,1+random()*7)
    }
    c.fillStyle='#57332795';c.fillRect(0,358,w,7)
  }),{side:T.DoubleSide})
  const roof=new T.PlaneGeometry(3.83,2.23,72,8)
  const verts=roof.attributes.position
  for(let i=0;i<verts.count;i++){
    const u=roof.attributes.uv.getX(i),v=roof.attributes.uv.getY(i)
    verts.setXYZ(i,verts.getX(i),2.368+.91*v+.04*Math.cos(16*pi*u)-.051*Math.sin(pi*v),1.22-2.117*v)
  }
  add(roof,fabric,0xfff2ce)
  const roofColor=roof.attributes.color
  for(let i=0;i<verts.count;i++){
    const u=roof.attributes.uv.getX(i)
    const k=.84+.21*Math.sin(u*16*pi+.53)
    roofColor.setXYZ(i,k,k*.94,k*.87)
  }
  const hem=new T.PlaneGeometry(3.83,.231,96,3)
  const pos=hem.attributes.position
  const valance=new T.Mesh(hem,new T.MeshBasicMaterial({map:fabric.map,side:T.DoubleSide,color:0xfff3df}))
  valance.position.set(stallX,2.368,stallZ-1.219)
  valance.rotation.y=pi
  yard.add(valance)
  const farmTag=enamel('VERGER  DE  LÉA',768,146)
  plane(shade,0x201407,0,1.818,.919,3.109,.646)
  plane(farmTag,0xffefd4,0,1.87,1.014,2.021,.335)
  box(timber,lightOak,0,1.873,.967,2.093,.401,.077)
  for(const k of [-1,1])rod(metal,black,k*.746,2.227,.955,.013,.35,0,6)
  for(const y of [1.233,1.724]){
    for(const k of [-1,1]){
      plane(shade,0x090502,k*.78,y,-.356,2.30,.227)
      plane(shade,0x2b1f0e,k*.82,y+.278,-.345,2.51,.149)
    }
  }
  // Wicker basket lined with linen at one corner of the stall.
  const wicker=0xd09849
  for(let i=0;i<9;i++){
    const ring=new T.TorusGeometry(.193+.007*i,.014,4,26).rotateX(half)
    add(ring.translate(-1.359,.093+.029*i,1.131),timber,i%2?wicker:0xf7c47e)
  }
  turned(metal,0x372217,-1.359,.075,1.131,[[.191,0],[.245,.224],[0,.226]])
  for(let i=0;i<14;i++){
    const a=tau*i/14
    const dx=Math.cos(a),dz=Math.sin(a)
    tube(timber,0xf2ca8d,[-1.359+.211*dx,.072,1.131+.211*dz],[-1.359+.254*dx,.327,1.131+.254*dz],.011,.009,5)
  }
  add(new T.TorusGeometry(.229,.019,5,18,pi).translate(-1.359,.30,1.131),timber,0xeebd6a)
  turned(timber,lightOak,-1.359,-.117,1.131,[[.137,0],[.148,.1],[.198,.191],[0,.194]])
  const price=flat(paper(512,164,()=>{}))
  box(timber,wood(),.092,.386,.877,1.431,.426,.064)
  plane(price,0xfff0dc,.092,.386,.923,1.35,.38)
  const produce=[]
  function crate(x,y,z,w,d,h,full=0){
    const foot=h/4
    contact(x,y+.003,z+.03,w*1.72,d*1.49)
    if(y<.1)contact(x,y+.005,z+.125,w*1.466,d*2.54)
    box(timber,wood(),x,y+.017,z,w,.038,d)
    for(const k of [-1,1]){
      for(const j of [-1,1])box(timber,wood(),x+k*(w-.052)*.5,y+h/2,z+j*d*.47,.052,h+.024,.061)
      for(let i=0;i<3;i++){
        const cy=y+foot*(.6+i*1.327)
        box(timber,wood(),x,cy,z+k*d/2,w,foot,.023)
        box(timber,wood(),x+k*w/2,cy,z,.024,foot,d)
        if(k>0)for(const j of [-1,1])rod(metal,0x5a422b,x+j*(w-.056)*.5,cy,z+k*d/2+.014,.009,.019,0,6)
      }
    }
    if(!full)return
    box(metal,0x4f2213,x,y+h-.073,z,w-.05,.036,d-.037)
    const nx=Math.floor(w/.084)-1,nz=Math.floor(d/.084)-1
    for(let ix=0;ix<nx;ix++)for(let iz=0;iz<nz;iz++){
      const a=(ix+.5)/nx-.5,b=(iz+.5)/nz-.5
      const x1=x+a*(w-.056)+.044*(random()-.5),z1=z+b*(d-.03)+.023*(random()-.5)
      const y1=y+h-.032+.080*(1-2*Math.hypot(a,b))+.035*random()
      produce.push([x1,y1,z1,full])
      if((ix*iz+ix+3*iz)%4===0&&Math.hypot(a,b)<.38)
        produce.push([x1+.026,y1+.064,z1+.04,full])
    }
  }
  for(let i=-1;i<=1;i++){
    crate(i*.786+.232,.78,.456,.736,.76,.218,i+2)
    crate(i*.786+.232,-.113,1.122,.722,.453,.319,i+2)
  }
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    if(i*i+j*j>5)continue
    produce.push([-1.359+i*.078,.338+random()*.042,.078*j+1.122,1])
  }
  // Brass pan scale with a marked dial, iron weights and a worn tin bowl.
  const sx=-1.139
  box(metal,green,sx,.831,.395,.448,.102,.433)
  rod(metal,brass,sx,1.014,.349,.062,.366)
  const dial=flat(paper(256,256,c=>{
    c.fillStyle='#f3e6c0';c.beginPath();c.arc(128,128,127,0,tau);c.fill()
    c.translate(128,128)
    for(let i=0;i<40;i++){
      c.rotate(tau/40);c.fillStyle='#362b1f';c.fillRect(-2,85,4,i%5?17:31)
    }
    c.rotate(.54);c.fillStyle='#a3351f';c.fillRect(-4,-93,8,116)
  }),{transparent:true})
  add(new T.CylinderGeometry(.148,.148,.096,24).rotateX(half).translate(sx,1.003,.551),metal,black)
  plane(dial,0xfff9ed,sx,1.003,.603,.263,.263)
  turned(metal,brass,sx,1.172,.393,[[.04,0],[.231,.067],[.239,.096],[.222,.097],[.204,.063],[0,.013]],20)
  for(let i=0;i<3;i++)rod(metal,black,sx+.172,.827+i*.016,.35+.089*i,.034,.086+i*.023)
  // Instancing keeps hundreds of individually posed fruits down to two draws.
  const fruitMaterial=new T.MeshBasicMaterial({vertexColors:true})
  // Small waxy reflection from the sky stays above the fruit as it tumbles
  // from one crate to another. No new lights in the interior scene.
  fruitMaterial.onBeforeCompile=shader=>{
    shader.vertexShader='varying float sheen;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 t=normalize(mat3(modelMatrix*instanceMatrix)*normal);
      sheen=pow(max(0.,dot(t,normalize(vec3(.29,.87,-.43)))),16.);
    `)
    shader.fragmentShader='varying float sheen;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight+=sheen*vec3(.17,.147,.091);
      #include <opaque_fragment>
    `)
  }
  const apple=new T.LatheGeometry([[0,-.8],[.46,-.91],[.93,-.45],[1,.21],[.88,.68],[.51,.909],[0,.835]].map(a=>new T.Vector2(...a)),8)
  function shadeRound(g){
    const n=g.attributes.normal,p=g.attributes.position
    const c=new T.Float32BufferAttribute(new Float32Array(n.count*3),3)
    for(let i=0;i<n.count;i++){
      const k=Math.max(.098,.21+.35*n.getY(i)+.61*smooth(p.getY(i),-.46,.7)+.21*n.getX(i))
      c.setXYZ(i,k,k*.974,k*.931)
    }
    g.setAttribute('color',c)
    return g
  }
  const fruit=new T.InstancedMesh(shadeRound(apple),fruitMaterial,produce.length)
  const stems=new T.InstancedMesh(new T.CylinderGeometry(.0017,.0021,.045,4),new T.MeshBasicMaterial({color:0x734c24}),produce.length)
  const figures=new T.Group()
  figures.position.set(stallX,0,stallZ)
  figures.rotation.y=pi
  figures.add(fruit,stems)
  yard.add(figures)
  const flavors={
    'Sour cherries':[0xd62725,0x83101c,0xae1d22],
    'Golden plums':[0xe59c24,0xfab33a,0xd38616],
    'Wild raspberries':[0xbe2534,0x821f31,0xed5542],
    'Orchard pears':[0x909636,0xb9c350,0xd4b349]
  }
  const sold={ 'Sour cherries':'Cerises','Golden plums':'Prunes','Wild raspberries':'Framboises','Orchard pears':'Poires' }
  const empty=['Pommes d’hiver','Fleurs de mai','Fruits du verger','Cidre & poires']
  const colors=[
    [[0x993019,0xb13717],[0xc7902a,0xbfab30],[0x7e8a35,0x865727]],
    [[0xdcaa56,0x91a141],[0xf2cfbd,0xffeeeb],[0x89972c,0xb55423]],
    [[0xe38a19,0xf4b83c],[0xb61428,0xbd281d],[0x82992b,0xc5bf47]],
    [[0x906439,0x883924],[0xb2a926,0xd2982b],[0xc93f17,0xdc8221]]
  ]
  let lastFruit
  function restock(season,offer){
    const kind=offer?.name||''
    const key=season+kind
    if(lastFruit===key)return
    lastFruit=key
    const obj=new T.Object3D()
    for(let i=0;i<produce.length;i++){
      const [x,y,z,j]=produce[i]
      const focus=j===2&&flavors[kind]
      const r=.036+.014*((i*113)%19)/19
      const h=focus&&kind==='Orchard pears'?1.36:.93+.19*Math.cos(i*1.909)**2
      obj.scale.set(r,h*r,r)
      obj.position.set(x,y,z)
      obj.rotation.set(.27*Math.sin(i*5.16),i*.231,.37*Math.cos(i*6.8))
      obj.updateMatrix()
      fruit.setMatrixAt(i,obj.matrix)
      const fills=focus||colors[season][j-1]
      fruit.setColorAt(i,tint(fills[(i*37+Math.floor(i/11))%fills.length]).multiplyScalar(.43+.61*((i*37)%19)/19))
      obj.position.y+=h*r*.877;obj.scale.setScalar(1)
      obj.updateMatrix()
      stems.setMatrixAt(i,obj.matrix)
    }
    fruit.instanceMatrix.needsUpdate=stems.instanceMatrix.needsUpdate=fruit.instanceColor.needsUpdate=true
    const c=price.map.image.getContext('2d')
    c.fillStyle='#242d26';c.fillRect(0,0,512,164)
    c.font='italic 70px Caveat,Georgia,serif';c.textAlign='center';c.fillStyle='#fff1cd'
    c.fillText(sold[kind]||empty[season],256,104,456)
    price.map.needsUpdate=true
  }
  // Crown of a pollarded fruit tree rises above the low courtyard wall.
  base(10.91,-.117,3.335)
  const bark=0x835539
  tube(timber,bark,[0,0,0],[.02,1.55,.091],.192,.134)
  tube(timber,bark,[.02,1.54,.09],[-.27,3.72,.19],.135,.051)
  for(let i=0;i<6;i++)tube(timber,bark,[0,.42,0],[.331*Math.sin(i),.005,.36*Math.cos(i)],.084,.146)
  const leafPrint=paper(128,128,(c,w,h)=>{
    c.translate(64,64)
    c.rotate(.24)
    for(let i=0;i<9;i++){
      c.rotate(tau/9)
      const h=20+21*random(),r=3+9*random()
      c.fillStyle=pick(['#fff6e5','#ffffed','#fcfff8','#bab9b4','#bab6a2'])
      c.beginPath()
      c.moveTo(0,3)
      c.bezierCurveTo(r,-h*.28,r,-h*.76,.34,-h)
      c.bezierCurveTo(-r,-h*.77,-r,-h*.5,0,3)
      c.fill()
      c.fillStyle='#665d32a1'
      c.fillRect(-.5,-h*.89,1,h*.89)
    }
  })
  const leaves=new T.InstancedMesh(new T.PlaneGeometry(1,1),
    new T.MeshBasicMaterial({map:leafPrint,alphaTest:.47,side:T.DoubleSide}),1008)
  const placement=new T.Object3D()
  for(let i=0;i<12;i++){
    const a=i*2.4,h=1.829+i*.24
    const from=[.12-h*.088,h-.28,.126]
    const mid=[from[0]+.563*Math.sin(a),h+.439,.099+.529*Math.cos(a)]
    tube(timber,bark,from,mid,.064,.039)
    for(let j=0;j<3;j++){
      const u=a+(j-1)*.837
      const end=[mid[0]+.664*Math.sin(u),mid[1]+.639+random()*.48,mid[2]+.822*Math.cos(u)]
      tube(timber,bark,mid,end,.041,.009,6)
      for(let n=0;n<28;n++){
        const idx=(3*i+j)*28+n
        placement.position.set(10.91+end[0]+random()-.48,end[1]+random()-.624,3.335+end[2]+random()-.5)
        placement.scale.set(.362+random()*.354,.458+random()*.24,1)
        placement.rotation.set(random()*pi,random()*pi,random()*pi)
        placement.updateMatrix()
        leaves.setMatrixAt(idx,placement.matrix)
        leaves.setColorAt(idx,tint(0xffffff).multiplyScalar(.42+random()*.782))
      }
    }
  }
  yard.add(leaves)
  flush(yard)
  // Adèle's gift is a vitreous enamel medallion on a projecting bracket,
  // swinging free of the jamb. The lettering always faces into the court.
  const cameraBadge=new T.Group(),supplier=new T.Group()
  yard.add(cameraBadge,supplier)
  const cameraArt=flat(paper(512,512,(c,w,h)=>{
    const bronze=c.createLinearGradient(0,0,w,h)
    bronze.addColorStop(0,'#fff4c4');bronze.addColorStop(.43,'#bd8142')
    bronze.addColorStop(.73,'#edbf67');bronze.addColorStop(1,'#936427')
    function ring(x,y,r,fill){
      c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,tau);c.fill()
    }
    ring(256,256,256,'#0c262b')
    for(const r of [233,218]){
      c.lineWidth=r===233?11:3;c.strokeStyle=bronze
      c.beginPath();c.arc(256,256,r,0,tau);c.stroke()
    }
    // The front and lens board of a folding plate camera.
    c.fillStyle=bronze;c.fillRect(126,175,260,133)
    c.fillStyle='#111d22';c.fillRect(143,187,226,113)
    c.fillStyle=bronze
    for(const x of [148,348])c.fillRect(x,184,14,118)
    c.fillRect(111,303,290,12)
    c.fillRect(174,168,164,7)
    c.fillRect(196,138,8,38);c.fillRect(308,138,8,38)
    c.fillRect(196,133,120,8)
    for(let i=0;i<5;i++){
      const a=16*i
      c.fillRect(167+a,206-a*.17,7,75+a*.34)
    }
    ring(267,243,73,'#06151b');ring(267,243,69,bronze)
    ring(267,243,53,'#203b3e');ring(267,243,46,'#e5c59a')
    ring(267,243,39,'#091619');ring(279,227,12,'#e2f6db')
    c.fillStyle='#fee4a7';c.font='bold 53px Georgia,serif';c.textAlign='center'
    c.fillText('ADÈLE',256,383)
    for(let i=0;i<2200;i++){
      c.fillStyle=i%4?'#fff9c117':'#0717184c'
      c.fillRect(random()*512,random()*512,3,3)
    }
  }))
  base(5.175,0,-1.02,half)
  bracket(-1.167,2.426,.122)
  for(const k of [-1,1])rod(metal,brass,-1.167+k*.078,2.498,.655,.011,.27,0,6)
  flush(cameraBadge)
  // Keep this small batch hinged to the bracket independently of the wall.
  const disc=new T.Group()
  disc.position.set(5.836,2.382,.147)
  disc.rotation.y=half+.57
  cameraBadge.add(disc)
  base(0,0,0)
  add(new T.CylinderGeometry(.358,.358,.078,48).rotateX(half).translate(0,-.324,0),metal,black)
  for(const k of [-1,1]){
    const z=k*.048
    add(new T.TorusGeometry(.339,.022,8,56).translate(0,-.324,z),metal,brass)
    add(new T.CircleGeometry(.326,56).rotateY(k<0?pi:0).translate(0,-.324,z),cameraArt,0xffffff)
  }
  flush(disc)
  base(5.175,0,-1.02,half)
  const filigree=enamel('FOURNISSEUR · BRUXELLES',1024,137)
  box(timber,oak,-2.54,2.748,.184,2.21,.403,.092)
  plane(filigree,0xffedc6,-2.54,2.749,.241,2.139,.332)
  trim(-2.54,2.748,.243,2.176,.367,metal,brass,.028)
  for(const x of [-3.625,-1.455])for(const y of [2.563,2.934])
    add(new T.SphereGeometry(.023,8,6).translate(x,y,.251),metal,0xf8c070)
  flush(supplier)
  cameraBadge.visible=supplier.visible=false
  let honours
  // Variations in exposure on the actual geometry are baked outdoors.
  // This avoids adding moving point lights to the taproom's shaders.
  function bake(){
    for(const mesh of yard.children){
      if(!mesh.isMesh||mesh.isInstancedMesh)continue
      const m=mesh.material
      if(![stones,paintwork,muted,daylightBrick,aged,exterior].includes(m))continue
      const {color:c,position:p,normal:n}=mesh.geometry.attributes
      for(let i=0;i<c.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
        const light=.84+.29*n.getY(i)-.095*n.getZ(i)+.121*n.getX(i)
        // Soft cast shadow under the stall and above each shop window.
        const under=(1-smooth(Math.abs(x-8.33),1.213,2.19))*smooth(z,1.295,3.04)*(1-smooth(y,2.204,2.806))
        const awning=.78+.22*smooth(Math.abs(y-1.61),0,.223)
        const exposure=1-under*(1-.62*awning)
        const floorMask=(1-smooth(y,-.043,.166))*under*.38
        const inside=smooth(Math.min(x-5.14,12.12-x,4.29-z,z+4.8),0,.74)
        const bounce=.43+.57*smooth(y,-.16,1.97)
        const k=(.61+.39*inside)*(.75+.25*bounce)*light*exposure*(1-floorMask)
        c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k)
      }
    }
  }
  function tick(seconds){
    if(cameraBadge.visible)disc.rotation.x=.032*Math.sin(seconds*1.914)
    for(let i=0;i<pos.count;i++){
      const u=hem.attributes.uv.getX(i),v=1-hem.attributes.uv.getY(i)
      pos.setY(i,.045*Math.cos(16*pi*u)-v*(.194+.058*Math.sin(16*pi*u)**2))
      pos.setZ(i,.018*Math.cos(16*pi*u)+v*(.024+.039*Math.sin(u*14+seconds*2.15)))
    }
    pos.needsUpdate=true
  }
  tick(0)
  function sync(state){
    const season=(state.turn||0)%4
    writeMenu(state.releases[0])
    const earned=state.regular?.visits||0,brussels=!!state.regular?.brussels
    if(honours!==earned+':'+brussels){
      cameraBadge.visible=earned>=1
      supplier.visible=brussels&&earned>=3
      honours=earned+':'+brussels
    }
    restock(season,state.offer)
    leaves.visible=season!==0
    leaves.material.color.set([0x986732,0xdab399,0x5b792d,0xb4711c][season])
  }
  return {tick,sync,bake}
}

// A low winter sun through a layer of diffuse cloud. The dome uses a
// procedural texture on the sky alone, never a flat background photograph.
export function courtyardSky(scene){
  const size=128,noise=new Uint8Array(size*size)
  let n=329
  for(let i=0;i<noise.length;i++){
    n=(Math.imul(n,1664525)+1013904223)>>>0
    noise[i]=n>>>24
  }
  const field=new T.DataTexture(noise,size,size,T.RedFormat)
  field.wrapS=field.wrapT=T.RepeatWrapping
  field.magFilter=field.minFilter=T.LinearFilter
  field.needsUpdate=true
  const sky=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,toneMapped:false,
    uniforms:{field:{value:field},time:{value:0},sun:{value:0.}},
    vertexShader:`
      varying vec3 ray;
      void main(){
        ray=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform float time,sun;
      uniform sampler2D field;
      varying vec3 ray;
      void main(){
        vec3 dir=normalize(ray);
        vec2 q=dir.xz/max(.17,dir.y+.055)*.076+vec2(time*.00071,.87);
        float noise=texture2D(field,q).r*.48+texture2D(field,q*2.18).r*.28+
          texture2D(field,q*4.7).r*.16+texture2D(field,q*12.3).r*.08;
        float sunray=pow(max(dot(dir,normalize(vec3(-.46,.64,-.18))),0.),13.);
        vec3 haze=mix(vec3(.73,.742,.755),vec3(1.,.872,.743),sun);
        vec3 blue=mix(vec3(.397,.489,.561),vec3(.212,.438,.674),sun);
        vec3 c=mix(haze,blue,smoothstep(.08,1.,dir.y));
        float cloud=smoothstep(.22+.19*sun,.689,noise);
        c=mix(c,haze+.067+.19*sunray,cloud);
        gl_FragColor=vec4(c+(.319+.18*sun)*sunray,1.);
        #include <colorspace_fragment>
      }`
  })
  const dome=new T.Mesh(new T.SphereGeometry(16,24,12),sky)
  dome.position.set(8.3,0,-.4)
  dome.renderOrder=-2
  scene.add(dome)
  return sky.uniforms
}
