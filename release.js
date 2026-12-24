import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// The engravings, fibres and scuffs belong to the object. Returning to a
// favourite release should not rearrange them or change the simulation seed.
function grain(seed){
  return ()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
}
function texture(w,h,draw){
  const page=document.createElement('canvas')
  page.width=w
  page.height=h
  draw?.(page.getContext('2d'),w,h)
  const map=new T.CanvasTexture(page)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
function wash(c,stops,w,h){
  const g=c.createLinearGradient(0,0,w,h)
  for(const [p,color] of stops)g.addColorStop(p,color)
  c.fillStyle=g
  c.fillRect(0,0,c.canvas.width,c.canvas.height)
}
function fibres(c,seed,count,size){
  const random=grain(seed)
  for(let i=0;i<count;i++){
    c.fillStyle=i%3?'#62320c27':'#fff1be3b'
    c.fillRect(random()*c.canvas.width,random()*c.canvas.height,random()*size+1,.5+random()*1.7)
  }
}

// The same loose, double-stroked chalk line as on the head of cask 04.
function heart(c,w,h){
  const random=grain(41)
  c.translate(w*.48,h*.49)
  c.scale(w/115,h/117)
  c.rotate(-.29)
  c.lineCap='round'
  c.beginPath()
  c.moveTo(4,41)
  c.bezierCurveTo(-52,-7,-39,-60,1,-18)
  c.bezierCurveTo(38,-59,57,-26,1,47)
  c.strokeStyle='#ffe3cb'
  c.lineWidth=8
  c.stroke()
  c.translate(2,-1)
  c.lineWidth=2
  c.stroke()
  c.globalCompositeOperation='destination-out'
  for(let i=0;i<850;i++){
    c.fillStyle='rgba(0,0,0,'+random()*.7+')'
    c.fillRect(random()*100-50,random()*100-50,1.4,2.8)
  }
}

function print(c,r,year){
  const wine='#701f17', ink='#332713', bronze='#926329'
  const t=r.name
  c.save()
  wash(c,[[0,'#a7753e'],[.095,'#dfb875'],[.32,'#f3da9f'],[.69,'#f7e3b0'],[.92,'#e3ba7d'],[1,'#a56e36']],512,0)
  const rand=grain(329)
  for(let j=0;j<82;j++){
    const x=512*rand(),y=512*rand(),radius=3+rand()*39
    const g=c.createRadialGradient(x,y,.2,x,y,radius)
    g.addColorStop(0,j%3?'#ac561121':'#fff6d23b')
    g.addColorStop(1,'#9e4b0400')
    c.fillStyle=g
    c.fillRect(x-radius,y-radius,2*radius,2*radius)
  }
  c.translate(256,0)
  c.textAlign='center'
  for(const margin of [12,24]){
    c.lineWidth=margin===12?7:3
    c.strokeStyle=margin===12?ink:bronze
    c.beginPath()
    if(c.roundRect)c.roundRect(margin-256,margin,512-2*margin,512-2*margin,34-margin*.65)
    else c.rect(margin-256,margin,512-2*margin,512-2*margin)
    c.stroke()
  }
  // Mirrored spandrels and ears of barley, printed in two inks.
  for(const side of [-1,1]){
    c.save()
    c.scale(side,1)
    c.lineWidth=4
    c.strokeStyle=bronze
    c.beginPath()
    c.moveTo(5,35)
    c.bezierCurveTo(132,36,220,11,201,74)
    c.bezierCurveTo(194,99,157,74,185,62)
    c.moveTo(148,167)
    c.bezierCurveTo(219,159,230,59,173,34)
    c.moveTo(80,474)
    c.bezierCurveTo(202,465,235,496,207,333)
    c.bezierCurveTo(195,407,157,455,187,455)
    c.bezierCurveTo(211,454,193,423,186,446)
    c.moveTo(73,172)
    c.lineTo(175,172)
    c.stroke()
    c.fillStyle=wine
    for(let i=0;i<5;i++){
      c.beginPath()
      c.ellipse(168+i*10,162-i*9,9,4,-.35,0,Math.PI*2)
      c.fill()
    }
    c.restore()
  }
  c.fillStyle=ink
  c.font='600 68px "Cormorant Garamond",Georgia,serif'
  c.fillText('Coolship',0,116,328)
  c.font='500 52px "EB Garamond",Georgia,serif'
  c.fillText(year,0,184)
  c.fillStyle=wine
  c.font='500 86px Caveat,"EB Garamond",serif'
  if(t.length>13){
    const mid=Math.round(t.length/2)
    const space=t.lastIndexOf(' ',mid+4)
    const pos=space>mid-6?space:mid
    c.fillText(t.slice(0,pos),0,262,400)
    c.fillText(t.slice(pos).trim(),0,335,400)
  }else c.fillText(t,0,307,398)
  c.fillStyle=ink
  c.font='500 44px "EB Garamond",Georgia,serif'
  c.fillText(r.style,0,392,327)
  c.fillStyle=wine
  c.font=r.signature?'500 52px Caveat,serif':'500 33px "EB Garamond",serif'
  c.fillText(r.signature||'— 75 cl —',0,451,324)
  c.restore()
  fibres(c,141,11500,3.4)
}

// The lathe UVs run from -π to π. Two windows reflect in the front
// quarter and the wire seam sits at the back, out of the light.
function glints(c,w,h){
  const rand=grain(511)
  wash(c,[[0,'#00000000'],[.245,'#00000000'],[.252,'#fff6cfef'],[.28,'#f6cf8c05'],[.42,'#fbe1b408'],[.7,'#fff4de04'],[.729,'#efd3a23e'],[.746,'#ffebbee6'],[.758,'#00000000'],[1,'#00000000']],w,0)
  for(const [x,width,a] of [[.31,3,.71],[.35,18,.31],[.4,9,.22],[.597,2,.31],[.646,6,.48],[.675,2,.94]]){
    for(let y=0;y<h;y++){
      const k=(y>h*.29&&y<h*.31)?.08:1
      c.fillStyle='rgba(255,244,224,'+a*k*(.81+rand()*.19)*(1-.54*y/h)+')'
      c.fillRect(w*x+Math.sin(y*.039)+.41*Math.sin(y*.076),y,width,1)
    }
  }
}

function oak(c,w,h){
  const rand=grain(833)
  wash(c,[[0,'#61391f'],[.31,'#8c542d'],[.8,'#744222'],[1,'#4e2a14']],w,0)
  for(let i=0;i<2000;i++){
    c.lineWidth=.6+rand()*1.3
    c.strokeStyle=i%3?'#1f0e0626':'#f9ca922e'
    const x=rand()*w-w*.19, y=rand()*h
    c.beginPath()
    c.moveTo(x,y)
    c.bezierCurveTo(x+36,y-1,x+86,y+3,x+rand()*340,y-1)
    c.stroke()
  }
  fibres(c,451,8000,12)
}

export function makeDisplay(scene){
  const group=new T.Group()
  group.position.set(0,1.18,3)
  group.visible=false
  scene.add(group)
  let parent=group
  const paint=(color,roughness=.47,metalness=0,options={})=>new T.MeshStandardMaterial({color,roughness,metalness,...options})
  function mesh(geo,material,x=0,y=0,z=0){
    const obj=new T.Mesh(geo,material)
    obj.position.set(x,y,z)
    parent.add(obj)
    return obj
  }
  function flat(geo,material,x,y,z){
    const obj=mesh(geo,material,x,y,z)
    obj.rotation.x=-Math.PI/2
    return obj
  }
  function turn(points,mat,x=-.116,z=0,arc=2*Math.PI){
    const geo=new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),64,-arc/2,arc)
    return mesh(geo,mat,x,0,z)
  }
  const brass=paint(0xdba153,.38,.41)
  const curtain=texture(256,256,(c,w,h)=>{
    const light=c.createRadialGradient(w*.5,h*.45,0,w*.5,h*.45,w*.3)
    light.addColorStop(0,'#b47a3833')
    light.addColorStop(.5,'#3e190f63')
    light.addColorStop(1,'#0f0805ee')
    c.fillStyle=light
    c.fillRect(0,0,w,h)
  })
  const backdrop=mesh(new T.PlaneGeometry(7.6,5),new T.MeshBasicMaterial({map:curtain,transparent:true,depthWrite:false,toneMapped:false}),0,.43,-.9)
  backdrop.renderOrder=-2
  const wood=texture(1024,256,oak)
  const counter=paint(0xead1bc,.69,0,{map:wood,bumpMap:wood,bumpScale:.012})
  const boards=[]
  for(let i=-3;i<=3;i++){
    const board=new T.BoxGeometry(2.1,.095,.123)
    const uv=board.attributes.uv
    for(let k=0;k<uv.count;k++)uv.setY(k,.5+.063*i+.35*(uv.getY(k)-.5))
    boards.push(board.translate(0,-.0475,i*.125))
  }
  mesh(mergeGeometries(boards),counter)
  const shadowMap=texture(128,128,(c,w,h)=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    for(const [t,a] of [[0,1],[.42,.97],[.64,.5],[.83,.11],[1,0]])g.addColorStop(t,'rgba(13,5,1,'+a+')')
    c.fillStyle=g
    c.fillRect(0,0,w,h)
  })
  const shade=new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,toneMapped:false})
  function shadow(x,z,w,h){
    return flat(new T.PlaneGeometry(w,h),shade,x,.002,z)
  }
  const contact=shadow(-.116,.01,.496,.445)
  contact.material=shade.clone()
  shadow(.146,.078,.294,.236)
  const cast=shadow(-.2,-.184,.53,.438)
  cast.material=contact.material

  const mouth=new T.Vector3(-.116,.784,0)
  const bottle=new T.Group()
  const stopper=new T.Group()
  group.add(bottle,stopper)
  parent=bottle

  // Slightly bulbous, dark green blown glass with a deep heel.
  const body=[[.087,.002],[.119,.002],[.129,.012],[.131,.027],[.131,.438],[.128,.466],[.121,.49],[.11,.51],[.092,.53],[.071,.551],[.059,.572],[.051,.596],[.047,.621],[.0395,.75],[.042,.756],[.047,.763],[.048,.778],[.043,.784],[0,.784]]
  const green=paint(0x1a3017,.23,.18)
  turn(body,green)
  const streaks=texture(512,512,glints)
  const reflected=new T.MeshBasicMaterial({map:streaks,transparent:true,depthWrite:false,toneMapped:false,opacity:.6})
  const sheen=turn(body.map(([r,h])=>[r+.00042,h]),reflected)
  const uv=sheen.geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setY(i,sheen.geometry.attributes.position.getY(i)/.79)
  const chalk=texture(192,160,heart)
  const mark=turn(body.slice(4,10).map(([r,h])=>[r+.001,h]),new T.MeshBasicMaterial({map:chalk,transparent:true,depthWrite:false,toneMapped:false}),-.116,0,1.16)
  mark.rotation.y=-.02
  mark.renderOrder=2

  // Aging capsule, compressed cork and hand-twisted retaining wires.
  const wax=texture(256,128,(c,w,h)=>{
    const rng=grain(29)
    c.fillStyle='#fff5dc'
    c.fillRect(0,0,w,h)
    c.fillStyle='#5e1f0c40'
    for(let i=0;i<150;i++)c.fillRect(w*rng(),h*rng(),1,h*rng())
    fibres(c,834,1900,1.5)
  })
  const foil=paint(0x852217,.54,.19,{map:wax,bumpMap:wax,bumpScale:.013})
  turn([[.042,.651],[.047,.653],[.046,.69],[.043,.718],[.042,.75],[.048,.759],[.05,.779],[.046,.785],[.032,.785]],foil)
  for(const [r,y] of [[.047,.656],[.0455,.704],[.046,.712],[.051,.773]]){
    turn([[r,y],[r+.001,y+.002],[r,y+.004]],brass)
  }
  const corkGrain=texture(256,128,(c,w,h)=>{
    c.fillStyle='#c89559'
    c.fillRect(0,0,w,h)
    const rng=grain(273)
    for(let i=0;i<1100;i++){
      c.fillStyle=i%2?'#3421149e':'#edc682ba'
      c.fillRect(w*rng(),h*rng(),.8+rng()*6,.4+rng()*3)
    }
  })
  const opening=flat(new T.CircleGeometry(.032,48),paint(0x100a02),-.116,.786,0)
  parent=stopper
  turn([[0,.741],[.028,.741],[.034,.782],[.041,.794],[.042,.822],[.037,.836],[0,.836]],paint(0xf2e2d1,.9,0,{map:corkGrain}))
  const cage=[]
  for(const y of [.744,.749,.824]){
    cage.push(new T.TorusGeometry(.046,.0027,6,32).rotateX(Math.PI/2).translate(0,y,0))
  }
  for(let i=0;i<4;i++){
    const a=Math.PI*(.25+i*.5)
    const path=[[.045,.744],[.053,.765],[.046,.807],[.044,.827],[.032,.836],[.004,.838]]
      .map(([r,y])=>new T.Vector3(r*Math.sin(a),y,r*Math.cos(a)))
    cage.push(new T.TubeGeometry(new T.CatmullRomCurve3(path),14,.0024,5,false))
  }
  cage.push(new T.TorusGeometry(.019,.0027,6,24).rotateY(-.47).translate(.039,.736,.046))
  mesh(mergeGeometries(cage),brass,-.116)

  parent=bottle
  const label=texture(512,512)
  const labelInk=label.image.getContext('2d')
  mesh(new T.CylinderGeometry(.132,.132,.347,64,1,true,-1.31,2.62),
    paint(0xffffff,.96,0,{map:label,bumpMap:label,bumpScale:.004}),-.116,.24)
  // Independent rigid assemblies pivot about the lip of the bottle.
  for(const assembly of [bottle,stopper]){
    assembly.position.copy(mouth)
    for(const obj of assembly.children)obj.position.sub(mouth)
  }
  parent=group

  // Footed, tapered lambic tumbler. Warm light passes through a cloudy
  // core and escapes along the heavy glass at the bottom.
  const x=.146,z=.078
  const crystal=new T.MeshPhongMaterial({map:streaks,transparent:true,depthWrite:false,specular:0xbebbae,shininess:68,side:T.DoubleSide})
  const tumbler=turn([[0,.004],[.061,.004],[.068,.009],[.069,.031],[.068,.053],[.08,.147],[.097,.296],[.106,.387],[.104,.39],[.101,.389]],crystal,x,z)
  tumbler.renderOrder=3
  const amber=texture(512,384)
  const drink=new T.MeshBasicMaterial({map:amber,toneMapped:false})
  const beer=turn([[.001,.035],[.062,.038],[.064,.055],[.076,.147],[.093,.296],[.095,.326]],drink,x,z)
  const foam=texture(256,64,(c,w,h)=>{
    wash(c,[[0,'#fcf4dc'],[.69,'#ecd5a6'],[1,'#ba8246']],0,h)
    fibres(c,592,1300,2)
  })
  const head=turn([[.095,.324],[.096,.331],[.098,.35],[.094,.346],[.069,.345],[0,.345]],paint(0xfff2de,.93,0,{map:foam}),x,z)
  const edge=new T.MeshBasicMaterial({color:0xffedc6,transparent:true,opacity:.58,depthWrite:false})
  for(const [r,y] of [[.104,.388],[.068,.012],[.068,.034]]){
    turn([[r,y],[r+.001,y+.003]],edge,x,z).renderOrder=4
  }
  const beerUV=beer.geometry.attributes.uv
  for(let i=0;i<beerUV.count;i++)beerUV.setY(i,(beer.geometry.attributes.position.getY(i)-.035)/.292)
  function fillBeer(fruit){
    const c=amber.image.getContext('2d')
    const rand=grain(439)
    wash(c,fruit?[[0,'#800c0b'],[.32,'#b21720'],[.78,'#db3523'],[1,'#ffae40']]:
      [[0,'#853503'],[.37,'#c45c07'],[.82,'#fbad1f'],[1,'#ffe082']],0,384)
    wash(c,[[0,'#200500cc'],[.25,'#240700aa'],[.32,'#f3ac515a'],[.43,'#fff1aa25'],[.58,'#41060236'],[.678,'#280e0aa9'],[.744,'#ff9c495a'],[1,'#400700aa']],512,0)
    for(let i=0;i<400;i++){
      c.fillStyle=i%2?'#fff4bd9c':'#fff2bea0'
      const y=i<100?rand()*18:rand()*384
      const diameter=.5+rand()*2.8
      c.fillRect(rand()*512,y,diameter,diameter)
    }
    amber.needsUpdate=true
  }

  const envelope=texture(512,384,(c,w,h)=>{
    c.fillStyle='#e0c394'
    c.fillRect(0,0,w,h)
    c.strokeStyle='#87563788'
    c.lineWidth=4
    c.beginPath()
    c.moveTo(0,0)
    c.lineTo(256,231)
    c.lineTo(w,0)
    c.moveTo(0,h)
    c.lineTo(208,189)
    c.moveTo(w,h)
    c.lineTo(304,189)
    c.stroke()
    c.font='500 74px Caveat,serif'
    c.fillStyle='#523416'
    c.fillText('Henri',65,336)
    fibres(c,101,4700,3)
  })
  const paper=flat(new T.PlaneGeometry(.39,.292),paint(0xf4d19f,.96,0,{map:envelope}),-.423,.004,.153)
  paper.rotation.z=-.32
  const seal=mesh(new T.CylinderGeometry(.042,.047,.014,24),foil,-.42,.012,.171)
  const lip=flat(new T.TorusGeometry(.038,.004,6,24),foil,-.42,.02,.171)
  const key=mesh(mergeGeometries([
    new T.TorusGeometry(.043,.009,7,24).rotateX(Math.PI/2).translate(-.105,0,0),
    new T.CylinderGeometry(.011,.014,.205,12).rotateZ(Math.PI/2).translate(.036,0,0),
    new T.BoxGeometry(.033,.016,.052).translate(.109,0,.028),
    new T.BoxGeometry(.016,.016,.047).translate(.074,0,.025),
    ...[-.042,.036].map(px=>new T.TorusGeometry(.014,.005,7,16).rotateY(Math.PI/2).translate(px,0,0))
  ]),brass,.414,.017,.17)
  key.rotation.y=-.47
  const keyShade=shadow(.414,.17,.436,.126)
  keyShade.rotation.z=-.47
  const heirloom=[paper,seal,lip,key,keyShade,mark]
  let pour
  let impression=0
  return (release,year)=>{
    const old=release.heirloom===true
    const sealed=old&&release.sealed===true
    if(sealed&&!pour){
      const corkPrint=shadow(0,0,.178,.127)
      corkPrint.material=shade.clone()
      pour=firstPour(group,{mouth,bottle,stopper,corkPrint,contact,opening,beer,head,x,z})
      group.userData.pour=pour
    }
    pour?.reset(sealed)
    for(const prop of heirloom)prop.visible=old
    const fruit=release.sources?.some(b=>b.fruit)
    fillBeer(fruit)
    foil.color.set(fruit?0x9b2237:0x852217)
    const r=old?{name:'Lucie’s Vigil',style:'Gueuze',signature:'Lucie De Smet'}:release
    const serial=++impression
    function stamp(){
      if(serial!==impression)return
      print(labelInk,r,old?1898:year)
      label.needsUpdate=true
    }
    stamp()
    // A first visit may paint before the lettering has downloaded.
    if(document.fonts?.status==='loading')document.fonts.ready.then(stamp)
    return group
  }
}

// The bottle, wire and cork are separate rigid bodies. The spout starts
// just inside the rim of the glass and the stream narrows as it accelerates.
// All coordinates are relative to the counter, so lens shifts and device
// rotation never separate the stream from either vessel.
function firstPour(group,{bottle,stopper,mouth,corkPrint,contact,opening,beer,head,x,z}){
  const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
  const {sin,cos,PI}=Math
  const fluid=beer.geometry.attributes.position,base=fluid.array.slice()
  const sides=12,rings=24,geometry=new T.CylinderGeometry(1,1,1,sides,rings,true)
  const vertices=geometry.attributes.position
  const stream=new T.Mesh(geometry,new T.MeshPhongMaterial({
    color:0xf5a244,emissive:0x9e4809,specular:0xffedd4,shininess:25
  }))
  stream.frustumCulled=false
  group.add(stream)
  const froth=new T.InstancedMesh(new T.SphereGeometry(1,6,5),new T.MeshBasicMaterial({
    color:0xffe2af,toneMapped:false
  }),27)
  froth.frustumCulled=false
  group.add(froth)
  const transform=new T.Object3D()

  function reset(sealed){
    opening.visible=stream.visible=froth.visible=corkPrint.visible=false
    stopper.position.copy(mouth)
    bottle.position.copy(mouth)
    stopper.rotation.set(0,0,0)
    bottle.rotation.set(0,0,0)
    contact.material.opacity=1
    head.visible=beer.visible=!sealed
    head.scale.setScalar(1)
    head.position.set(x,0,z)
    head.rotation.set(0,0,0)
    fluid.array.set(base)
    fluid.needsUpdate=true
  }

  function uncork(t){
    const flight=Math.max(0,t-.14)
    const lift=.044*ease(t,0,.14)
    const land=Math.min(flight,.482)
    const bounce=T.MathUtils.clamp((flight-.482)/.146,0,1)
    const y=mouth.y+lift+1.75*land-7*land*land+.036*sin(PI*bounce)
    const roll=land+.17*bounce
    stopper.position.set(mouth.x-roll*.123,y,roll*.362)
    stopper.rotation.set(land*13,roll*4,land*10+bounce*.31)
    corkPrint.visible=y<.29
    corkPrint.position.set(stopper.position.x,.003,stopper.position.z)
    corkPrint.material.opacity=1-ease(y,.05,.29)
    opening.visible=flight>0
  }

  function liquid(t,aspect){
    const lift=ease(t,.22,.43)-ease(t,2.24,2.54)
    const tilt=ease(t,.33,.963)-ease(t,1.91,2.38)
    const flow=ease(t,.88,.99)-ease(t,1.85,1.959)
    const side=.44+.56*(1-ease(aspect,.35,.98))
    const angle=tilt*(1.727+.083*ease(t,1,1.9))
    const pitch=side*ease(tilt,0,.76)
    bottle.rotation.set(0,-pitch,-angle,'YXZ')
    // Sweep the base away from the glass before coming forward over it.
    const swing=(1-tilt)*sin(PI*tilt)
    bottle.position.set(
      mouth.x+.212*tilt+.335*swing,
      mouth.y+.042*lift+.073*sin(PI*tilt)-.305*tilt*tilt,
      .028*tilt-.284*swing
    )
    contact.material.opacity=1-.92*lift
    const fill=T.MathUtils.clamp((t-1.066)/.999,0,1)
    const level=.035+.291*Math.pow(fill,.78)
    beer.visible=head.visible=fill>0
    if(fill>0){
      // Fit successive fill heights to the taper rather than scaling the
      // whole tumbler. Retain the original heel and heavy crystal foot.
      for(let i=0;i<fluid.count;i++){
        const j=3*i
        const u=(base[j+1]-.035)/.291
        const y=.035+u*(level-.035)
        const taper=(.063+.11*(y-.035))/(.063+.11*(base[j+1]-.035))
        fluid.setXYZ(i,base[j]*taper,y,base[j+2]*taper)
      }
      fluid.needsUpdate=true
      const height=(1+.49*ease(t,1.066,1.72)-.49*ease(t,2.02,2.6))*ease(t,1.066,1.2)
      const width=(.063+.11*(level-.035))/.095
      const wave=.042*sin(18*t)*flow
      head.scale.set(width,height,width)
      head.position.set(x+.324*height*sin(wave),level-.324*height-.001,z)
      head.rotation.z=wave
    }
    // Model the leading and trailing edge of the jet in flight. Radius
    // follows conservation of volume as the falling stream accelerates.
    const lip=bottle.position.y-.024
    const gravity=20,velocity=.27
    const duration=(Math.sqrt(velocity**2+2*gravity*(lip-level))-velocity)/gravity
    const start=Math.max(0,t-1.96),end=Math.min(duration,t-.88)
    stream.visible=end>start
    if(!stream.visible){froth.visible=false;return}
    const dx=bottle.position.x-.006,dz=bottle.position.z-.004
    for(let j=0;j<=rings;j++){
      const dt=start+(end-start)*j/rings
      const speed=velocity+gravity*dt
      const ripple=.0018*sin((t-dt)*48)
      const taper=ease(t-dt,.88,.94)-ease(t-dt,1.885,1.96)
      const radius=taper*.016*Math.sqrt(.65/Math.hypot(.57,speed))*(1+.06*sin((t-dt)*78))
      for(let k=0;k<=sides;k++){
        const a=k*2*PI/sides
        vertices.setXYZ(j*(sides+1)+k,
          dx+.398*dt+radius*sin(a)+ripple,
          lip-velocity*dt-gravity*.5*dt*dt,
          dz+.39*dt+radius*cos(a))
      }
    }
    vertices.needsUpdate=true
    geometry.computeVertexNormals()
    froth.visible=fill>0
    if(!froth.visible)return
    for(let i=0;i<froth.count;i++){
      const f=(i*.618+t*4)%1,a=i*2.4
      const r=(i%3===0?.08:.036)*f
      transform.position.set(x+r*cos(a),level+.019+.04*sin(f*PI),z+r*sin(a))
      transform.scale.setScalar((.003+i%4*.0013)*sin(f*PI)*flow)
      transform.updateMatrix()
      froth.setMatrixAt(i,transform.matrix)
    }
    froth.instanceMatrix.needsUpdate=true
  }
  return {reset,step(t,aspect){uncork(t);liquid(t,aspect)}}
}
