// Local metres. The nose is +Z, the rear gate is -Z, the tyres rest at Y=0.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// The atlas has one empty van, then a 3 by 3 grid of its cargo at the
// same scale. Draw in bed order, from the cab towards the near tailgate.
// Rebuild with node run-bake.mjs after any change to the meshes or lights.
export const crateTypes=['beer','jan','glass']
export const patch=(slot,type)=>({
  x:144-63*slot,y:145+22*slot,sx:192*crateTypes.indexOf(type),sy:512+192*slot,size:192
})
export function drawFlatVan(c,img,items,d){
  c.drawImage(img,0,0,512,512,-d/2,-d/2,d,d)
  items.forEach((type,slot)=>{
    const {x,y,sx,sy,size}=patch(slot,type),k=d/512
    c.drawImage(img,sx,sy,size,size,(x-256)*k,(y-256)*k,size*k,size*k)
  })
}

const Q=Math.PI/2
const cream=0xffdda2, green=0x31664f, gold=0xf6bc59, deep=0x112f2b
const steel=0xa9afa8, bright=0xe7e1c8, black=0x171916, tyre=0x262622
const panes=0x516a79
const tube=(d,h,n=16)=>new T.CylinderGeometry(d/2,d/2,h,n)
const rounded=(w,h,d,r)=>new RoundedBoxGeometry(w,h,d,1,r)
const finish=shine=>new T.MeshPhongMaterial({vertexColors:true,shininess:shine,specular:0x423e37})
function batch(){
  const pieces=[]
  function add(g,tint,x=0,y=0,z=0){
    const color=new T.Color(tint),p=g.attributes.position
    const data=new Float32Array(p.count*3)
    // A horizon reflected in the glass and road dirt near the sills.
    for(let i=0;i<p.count;i++){
      const h=p.getY(i)+y
      const k=tint===panes ? .33+1.3*(h-1.19) : tint===green&&h>=.35 ? .39+.57*h : 1
      data[3*i]=color.r*k
      data[3*i+1]=color.g*k
      data[3*i+2]=color.b*k
    }
    g.setAttribute('color',new T.BufferAttribute(data,3))
    g.translate(x,y,z)
    pieces.push(g.index?g.toNonIndexed():g)
  }
  function box(tint,x,y,z,w,h,d){
    add(new T.BoxGeometry(w,h,d),tint,x,y,z)
  }
  function mesh(mat){
    const geo=mergeGeometries(pieces)
    pieces.length=0
    return new T.Mesh(geo,mat)
  }
  return {add,box,mesh}
}
// A profile drawn on the YZ plane, extruded along the axle.
function panel(path,width,radius){
  const s=new T.Shape(path.map(([z,y])=>new T.Vector2(z,y)))
  return new T.ExtrudeGeometry(s,{depth:width,bevelEnabled:!!radius,
    bevelSegments:2,bevelThickness:radius,bevelSize:radius})
    .translate(0,0,-width/2).rotateY(-Q)
}
function cab(body,light){
  const {add,box}=body
  const rim=[]
  for(let i=0;i<=18;i++){
    const a=Math.PI*i/18
    rim.push([1.436-.433*Math.cos(a),.365+.433*Math.sin(a)])
  }
  add(panel([[.366,.424],[.982,.424],...rim,[1.913,.424],[2.018,.424],
    [2.067,.55],[2.035,1.16],[.366,1.16]],1.597,.054),green)
  add(rounded(1.722,.087,1.80,.04),deep,0,1.118,1.196)
  add(rounded(1.732,.027,1.802,.011),gold,0,1.114,1.196)
  add(panel([[.355,1.181],[2.052,1.181],[1.777,1.955],[.355,1.955]],1.574,.056),cream)
  add(rounded(1.788,.078,1.64,.037),deep,0,1.977,1.084)
  add(rounded(1.77,.171,1.618,.083),cream,0,2.024,1.084)
  for(let i=-2;i<=2;i++)box(0xffeac1,i*.234,2.111,1.086,.026,.009,1.277)
  // The seals, windscreen and wipers all share the rake of the cab.
  const rake=Math.atan(.275/.774)
  const window=(w,h,d,r,c,x,y,z)=>add(rounded(w,h,d,r).rotateX(-rake),c,x,y,z)
  window(1.561,.749,.042,.021,black,0,1.573,1.979)
  window(1.502,.691,.025,.012,panes,0,1.573,1.997)
  window(1.461,.069,.009,.004,0x576d72,0,1.819,1.926)
  window(1.461,.017,.009,.004,0x788685,0,1.873,1.906)
  box(deep,0,1.607,.292,1.31,.52,.025)
  box(panes,0,1.607,.275,1.249,.466,.016)
  box(cream,0,1.607,.262,.051,.477,.01)
  for(const s of [-1,1]){
    add(new T.BoxGeometry(.587,.029,.013).rotateZ(.132).rotateX(-rake),
      black,s*.355,1.336,2.105)
    add(panel([[.496,1.229],[1.931,1.229],[1.697,1.889],[.496,1.889]],.01,.02),
      black,s*.842)
    add(panel([[.529,1.26],[1.891,1.26],[1.671,1.858],[.529,1.858]],.008,.014),
      panes,s*.869)
    add(panel([[.544,1.78],[1.682,1.78],[1.66,1.838],[.544,1.838]],.009,0),0x596e76,s*.891)
    box(black,.894*s,1.558,1.493,.023,.65,.033)
    box(deep,s*.857,.784,.461,.009,.691,.016)
    box(deep,s*.857,.967,1.691,.009,.208,.014)
    box(steel,s*.877,1.005,.677,.076,.041,.197)
    box(black,.949*s,1.333,1.768,.232,.043,.035)
    add(rounded(.153,.251,.072,.029).rotateY(s*.311),deep,1.076*s,1.428,1.764)
    box(bright,1.076*s,1.428,1.726,.098,.203,.015)
    add(new T.TorusGeometry(.428,.033,6,20,Math.PI).rotateY(Q),
      cream,s*.845,.365,1.436)
    box(black,s*.775,.367,.994,.232,.375,.044)
    // Chrome rings and tungsten lamps. A small side indicator wraps the corner.
    for(const [radius,d,z,c] of [[.149,.046,2.108,deep],[.132,.044,2.138,steel],[.117,.015,2.166,gold]])
      add(tube(radius*2,d,24).rotateX(Q),c,s*.651,.747,z)
    light.add(tube(.203,.019,24).rotateX(Q),0xfff3bb,s*.651,.747,2.181)
    light.box(0xff9a32,s*.674,.982,2.111,.15,.064,.034)
    light.box(0xff9a32,s*.856,.949,1.951,.024,.061,.133)
  }
  add(rounded(1.813,.142,.174,.062),steel,0,.409,2.106)
  add(rounded(1.814,.06,.081,.029),black,0,.411,2.168)
  box(black,0,.763,2.11,.934,.383,.049)
  for(let i=-3;i<=3;i++)box(i===3?bright:steel,0,.766+i*.054,2.141,.916,.014,.015)
  add(tube(.193,.042,8).rotateX(Q),gold,0,.769,2.155)
  add(tube(.146,.045,8).rotateX(Q),green,0,.769,2.162)
  box(bright,0,.769,2.188,.086,.032,.008)
  box(bright,0,.41,2.218,.492,.112,.02)
}
function flatbed(body,light){
  const {add,box}=body
  box(black,0,.531,-.365,1.119,.31,3.40)
  for(let i=0;i<11;i++){
    const wood=[0x95613b,0xa9754c,0xbb895a,0xa47347,0x895737][i%5]
    box(wood,(i-5)*.148,.84,-.928,.143,.062,2.384)
  }
  for(const s of [-1,1]){
    box(black,s*.776,.37,-1.783,.24,.43,.042)
    add(new T.CylinderGeometry(.434,.434,.31,24,1,true,0,Math.PI).rotateZ(Q),deep,
      s*.733,.351,-1.343)
    add(new T.TorusGeometry(.434,.022,6,20,Math.PI).rotateY(Q),steel,s*.879,.351,-1.343)
    box(green,s*.821,.788,-.928,.105,.136,2.46)
    box(gold,s*.876,.811,-.928,.01,.018,2.425)
    box(0x754121,s*.836,.936,-.928,.055,.128,2.471)
    box(0xd39d56,s*.837,1.021,-.928,.057,.045,2.477)
    for(let j=0;j<4;j++){
      const z=-2.147+j*.814
      box(deep,.87*s,.934,z,.063,.302,.062)
      add(tube(.033,.024,7).rotateZ(Q),steel,.901*s,.94,z)
    }
    // Headboard behind cab.
    box(deep,s*.8,1.197,.249,.064,.78,.076)
    box(steel,s*.61,.664,-2.117,.478,.139,.113)
    light.box(0xc82619,s*.636,.664,-2.181,.22,.101,.029)
    light.box(0xffab39,s*.799,.664,-2.181,.092,.101,.029)
  }
  box(green,0,.887,-2.143,1.707,.307,.069)
  box(steel,0,.465,-2.066,1.804,.093,.176)
  box(bright,0,.664,-2.141,.501,.123,.027)
  for(let j=0;j<3;j++)box(0x9c6c3b,0,1.038+.23*j,.242,1.581,.127,.04)
}
function axle(){
  const {add,mesh}=batch()
  for(const s of [-1,1]){
    const hub=(r,h,x,c)=>add(tube(r*2,h,24).rotateZ(Q),c,s*x)
    hub(.354,.189,.742,tyre)
    add(new T.TorusGeometry(.293,.057,7,24).rotateY(Q),black,s*.81)
    hub(.242,.044,.838,tyre)
    hub(.211,.034,.863,steel)
    hub(.188,.036,.876,green)
    hub(.1,.058,.885,bright)
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4
      add(tube(.045,.024,7).rotateZ(Q),deep,s*.893,.149*Math.cos(a),.149*Math.sin(a))
    }
  }
  return mesh(finish(43))
}
// One slatted case carries three rows of six bottles. Empty glass keeps its
// raised neck ring. The foil, crown and broad case band travel with full beer.
function caseSet(){
  const body=batch(), paper=batch()
  const {box,add}=body
  box(0x52301e,0,.038,0,1.487,.075,.681)
  for(const s of [-1,1]){
    for(const y of [.113,.268]){
      box(0xab7240,s*.742,y,0,.045,.12,.701)
      box(0xb1834f,0,y,.334*s,1.441,.119,.039)
    }
    for(const t of [-1,1])box(0x845327,s*.725,.177,t*.319,.062,.353,.071)
    box(0xd3a161,s*.742,.333,0,.045,.022,.70)
    paper.box(0xffffff,s*.768,.261,0,.009,.095,.496)
    paper.box(0xffffff,0,.263,.357*s,1.204,.09,.008)
  }
  const shape=[[.085,.04],[.101,.059],[.101,.326],[.092,.382],[.047,.463],
    [.035,.555],[.044,.565],[.044,.597],[.024,.597],[.024,.572],[0,.57]]
  const bottle=new T.LatheGeometry(shape.map(([x,y])=>new T.Vector2(x,y)),8)
  for(let col=0;col<6;col++)for(let row=0;row<3;row++){
    const x=(col-2.5)*.233,z=(row-1)*.208
    add(bottle.clone(),[0x28573f,0x34582e,0x406434][(row+col)%3],x,0,z)
    paper.add(new T.CylinderGeometry(.100,.103,.166,8,1,true),0xffedc9,x,.275,z)
    paper.add(new T.CylinderGeometry(.048,.051,.111,8),0xffffff,x,.554,z)
  }
  bottle.dispose()
  const crate=body.mesh(finish(57))
  const wrap=paper.mesh(finish(21))
  wrap.material.specular.setHex(0x1d160f)
  crate.add(wrap)
  return crate
}

function canvasMap(w,h,paint){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  paint(canvas.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}
function detail(group){
  const ink=canvasMap(768,448,(c,w)=>{
    c.fillStyle='#ffdda2'
    c.textAlign='center'
    c.font='bold 157px Georgia,serif'
    c.fillText('DE SMET',w/2,152,w-25)
    c.font='61px Georgia,serif'
    c.fillText('•   L A M B I C   •',w/2,233)
    c.fillRect(27,12,w-54,7)
    c.fillStyle='#9f2628'
    c.strokeStyle='#9f2628'
    c.lineWidth=11
    c.strokeRect(12,268,w-24,167)
    c.font='bold 154px sans-serif'
    c.fillText('DSM · 088',w/2,410,w-62)
  })
  function print(w,h,x,y,z,angle,plate=false){
    const g=new T.PlaneGeometry(w,h).rotateY(angle).translate(x,y,z)
    const uv=g.attributes.uv
    for(let i=0;i<uv.count;i++){
      uv.setY(i,plate?uv.getY(i)*3/7:(3+uv.getY(i)*4)/7)
    }
    return g
  }
  const panels=mergeGeometries([
    print(.701,.234,.854,.822,.8,Q),print(.701,.234,-.854,.822,.8,-Q),
    print(.678,.226,0,.889,-2.18,Math.PI),
    print(.489,.11,0,.41,2.231,0,true),
    print(.494,.12,0,.664,-2.159,Math.PI,true)
  ])
  group.add(new T.Mesh(panels,new T.MeshBasicMaterial({map:ink,alphaTest:.28,toneMapped:false})))

  const footprint=canvasMap(256,512,(c,w,h)=>{
    c.filter='blur(15px)'
    c.fillStyle='#0d0d12dc'
    c.fillRect(53,64,w-106,h-128)
    c.filter='blur(6px)'
    c.fillStyle='#090706ed'
    for(const x of [64,192])for(const y of [132,376])c.fillRect(x-12,y-22,24,44)
  })
  const shadow=new T.Mesh(new T.PlaneGeometry(3,6).rotateX(-Q),
    new T.MeshBasicMaterial({map:footprint,transparent:true,depthWrite:false,toneMapped:false}))
  shadow.position.y=.023
  group.add(shadow)
  const cone=canvasMap(192,192,(c,w,h)=>{
    const bloom=c.createRadialGradient(w/2,h/2,4,w/2,h/2,w/2)
    bloom.addColorStop(0,'#fff2be')
    bloom.addColorStop(.2,'#ffd584bb')
    bloom.addColorStop(.48,'#ffc66154')
    bloom.addColorStop(1,'#ffb34c00')
    c.fillStyle=bloom
    c.fillRect(0,0,w,h)
  })
  const glow=new T.SpriteMaterial({map:cone,depthWrite:false,transparent:true,
    blending:T.AdditiveBlending,toneMapped:false})
  for(const s of [-1,1]){
    const bloom=new T.Sprite(glow)
    bloom.scale.setScalar(.726)
    bloom.position.set(s*.651,.747,2.248)
    group.add(bloom)
  }
}

export function deliveryVan(){
  const group=new T.Group()
  const body=batch(),light=batch()
  cab(body,light)
  flatbed(body,light)
  group.add(body.mesh(finish(39)),light.mesh(new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})))
  const front=axle(),back=front.clone()
  front.position.set(0,.355,1.436)
  back.position.set(0,.355,-1.343)
  group.add(front,back)
  const crate=caseSet()
  const cases=[crate,crate.clone(),crate.clone()]
  cases.forEach((p,i)=>{
    if(i)p.children[0].material=crate.children[0].material.clone()
    p.position.set(0,.874,-.193-i*.773)
    p.visible=false
    group.add(p)
  })
  if(typeof document!=='undefined')detail(group)
  function load(items){
    cases.forEach((p,i)=>{
      const item=items[i]
      p.visible=!!item
      const wrap=p.children[0]
      wrap.visible=item!=='glass'
      wrap.material.color.setHex(item==='jan'?0x69d3ff:0xffac39)
    })
  }
  function drive(distance){
    front.rotation.x=back.rotation.x=distance/.355
  }
  return {group,load,drive}
}
