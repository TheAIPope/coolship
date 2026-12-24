import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Cabinet 1 is straight ahead. The next two flank it. The active
// reservation keeps its physical shelf even after a house release sells.
export const houseX=[0,2.5,-2.5]
export function rackContents(s,i){
  const visit=s?.rackVisit
  if(i>=(s?.racks||1))return 'build'
  if(visit&&i>=visit.start&&i<visit.start+visit.used)return 'guests'
  const slot=visit&&i>=visit.start+visit.used?i-visit.used:i
  return s?.lots?.[slot]?slot:'empty'
}

// The same oak case goes from the loading table into the 3D cellar.
// Origin at the centre, label facing +Z. One mesh per case, shared resources.
const caseModels=[]
export function rackCrate(kind){
  if(caseModels[kind])return caseModels[kind].clone()
  const [name,paint]=[['Mieke','#b57526'],['Victor','#236b78'],['Léa','#a33940']][kind]
  let seed=7501+kind
  const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  // Upper half of the atlas holds the stencil. Bare timber, then a
  // white strip for the iron, glass and cork share the rest of it.
  const sheet=document.createElement('canvas')
  sheet.width=sheet.height=512
  const c=sheet.getContext('2d')
  const gloss=c.createLinearGradient(0,0,0,512)
  for(let i=0;i<6;i++){
    gloss.addColorStop(i/6,'#785333')
    gloss.addColorStop((i+.18)/6,'#c19461')
    gloss.addColorStop((i+.98)/6,'#945f35')
  }
  c.fillStyle=gloss;c.fillRect(0,0,512,512)
  c.fillStyle=paint;c.fillRect(13,8,486,214)
  for(let i=0;i<2200;i++){
    const x=random()*630-130,y=random()*512
    c.fillStyle=i%4?'#2e120a25':'#eac89238'
    c.fillRect(x,y,random()*185,.5+1.4*random())
  }
  c.strokeStyle=c.fillStyle='#ffe9b9'
  c.lineWidth=3
  c.strokeRect(37,19,438,192)
  c.beginPath();c.arc(135,115,77,0,Math.PI*2);c.stroke()
  c.font='bold 142px Georgia,serif'
  c.textAlign='center'
  c.fillText(kind+1,135,164)
  c.font='bold 79px Georgia,serif'
  c.fillText(name,335,140,213)
  const patina=c.createLinearGradient(0,0,0,232)
  for(const [y,color] of [[0,'#fffac440'],[.42,'#fff1bf05'],[1,'#32170770']])
    patina.addColorStop(y,color)
  c.fillStyle=patina
  c.fillRect(0,0,512,232)
  for(let i=0;i<3600;i++){
    c.fillStyle=i%3?'#47220633':'#a8794077'
    c.fillRect(random()*512,random()*235,1+5*random(),1.3)
  }
  c.fillStyle='#fff';c.fillRect(0,476,512,36)
  const map=new T.CanvasTexture(sheet)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=2
  const pieces=[]
  function piece(g,tint,plank=false){
    const {position:p,uv,normal:n}=g.attributes,col=new T.Color(tint)
    const rgb=new T.BufferAttribute(new Float32Array(p.count*3),3)
    for(let i=0;i<p.count;i++){
      const stamped=plank&&p.getZ(i)*n.getZ(i)>.33
      let shade=.77+.18*n.getZ(i)+.23*n.getY(i)-.14*n.getX(i)
      if(plank&&!stamped)shade*=.66+.28*p.getY(i)
      rgb.setXYZ(i,col.r*shade,col.g*shade,col.b*shade)
      if(stamped){
        uv.setXY(i,p.getX(i)*Math.sign(n.getZ(i))+.5,.777+p.getY(i))
      }else if(plank){
        uv.setXY(i,uv.getX(i),.11+uv.getY(i)*.36)
      }else uv.setXY(i,.5,.03)
    }
    g.setAttribute('color',rgb)
    pieces.push(g)
  }
  const board=(x,y,z,w,h,d,t,wood=false)=>piece(new T.BoxGeometry(w,h,d).translate(x,y,z),t,wood)
  board(0,-.202,0,.99,.042,.69,0x402a1b)
  for(const s of [-1,1]){
    for(let j=-1;j<=1;j++){
      board(0,.15*j,.326*s,.991,.144,.034,0xfff6eb,true)
      board(.473*s,.15*j,0,.033,.144,.621,0xeec49e,true)
    }
    for(const e of [-1,1]){
      board(.464*s,0,.345*e,.066,.45,.01,0x574336)
      board(.495*s,0,.294*e,.01,.45,.112,0x382f27)
      for(const y of [-.158,.158])piece(new T.CircleGeometry(.014,8).rotateY(e<0?Math.PI:0).translate(s*.464,y,e*.351),0xffce81)
    }
  }
  const shoulder=[[.099,-.17],[.099,.044],[.04,.127],[.037,.179],[.046,.181],[.046,.2]]
    .map(([r,y])=>new T.Vector2(r,y))
  for(const i of [-1.5,-.5,.5,1.5])for(const j of [-1,0,1]){
    const x=i*.21,z=j*.205
    piece(new T.LatheGeometry(shoulder,8).translate(x,0,z),0x21312a)
    piece(new T.CylinderGeometry(.039,.046,.013,8).translate(x,.206,z),0x875f37)
    piece(new T.CircleGeometry(.035,8).rotateX(-Math.PI/2).translate(x,.214,z),0xe3ae65)
  }
  const mesh=new T.Mesh(mergeGeometries(pieces),new T.MeshBasicMaterial({map,vertexColors:true,fog:false,toneMapped:false}))
  mesh.name=name+' · Lambic'
  caseModels[kind]=mesh
  return mesh.clone()
}

// Beneath the bottling loft, past the long cellar. The bins on the back
// wall belong to this career. Side bins hold family bottles and returns.
export function bond(scene,invalidate,software){
  const group=new T.Group()
  group.name='La bouteillerie'
  scene.add(group)
  let seed=1074
  const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const pi=Math.PI, smooth=T.MathUtils.smoothstep
  const loader=new T.TextureLoader()
  function material(name){
    const map=name?loader.load('materials/'+name+'.jpg',invalidate):null
    if(map){
      map.colorSpace=T.SRGBColorSpace
      map.anisotropy=4
      map.wrapS=map.wrapT=T.RepeatWrapping
    }
    return new T.MeshBasicMaterial({map,vertexColors:true,fog:false,toneMapped:false})
  }
  const brick=material('factory_brick'),lime=material('lime'),oak=material('rough_wood')
  const tile=material('worn_tile_floor'),metal=material(),lit=material()
  // The metal surface carries oxidation from the lime texture and an
  // edge of window light. Keep the finish even in software WebGL.
  metal.customProgramCacheKey=()=> 'conditioning-iron'
  metal.onBeforeCompile=shader=>{
    shader.uniforms.oxide={value:lime.map}
    const fields='varying vec3 pos; varying vec3 norm;\n'
    shader.vertexShader=fields+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      pos=position;
      norm=normal;
    `)
    shader.fragmentShader='uniform sampler2D oxide;\n'+fields+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 n=normalize(norm),v=normalize(cameraPosition-pos),reflection=reflect(-v,n);
      vec3 incidence=normalize(vec3(1.56,2.82,42.29)-pos);
      float wear=texture2D(oxide,pos.xy*1.31+pos.z*.79).r;
      float lit=pow(max(0.,dot(reflection,incidence)),13.);
      float col=pow(max(reflection.x,0.),22.);
      float fresnel=pow(1.-max(0.,dot(v,n)),3.);
      diffuseColor.rgb*=min(1.2,.26+wear*2.);
      diffuseColor.rgb+=vec3(.93,.85,.65)*(.045*fresnel+(.14+.78*wear)*(.66*lit+.32*col));
    `)
  }
  const lamps=[[1.56,2.82,42.29],[-2.67,2.74,43.06],[.07,2.93,45.96]]
  // One contiguous draw per room material. The window slides right as
  // we build, trading each pile of timber for its corresponding rack.
  // [parts II, parts III, permanent room, fitted II, fitted III]
  const stages=[new Map(),new Map(),new Map(),new Map(),new Map()]
  let stack=stages[2]
  const basis=new T.Matrix4(),ink=new T.Color(),n=new T.Vector3()
  const world=(x=0,z=0,a=0)=>basis.makeRotationY(a).setPosition(x,0,z)
  const brass=0xc38a46,iron=0x464640
  function bake(g,m,tint,intensity=1){
    g.applyMatrix4(basis)
    const {position:p,normal,uv}=g.attributes
    const rgb=new T.BufferAttribute(new Float32Array(p.count*3),3)
    ink.set(tint)
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      n.fromBufferAttribute(normal,i)
      if(m===brick||m===lime||m===tile){
        const scale=m===brick?1.92:2.66
        uv.setXY(i,(Math.abs(n.x)>.6?z:x)/scale,(Math.abs(n.y)>.6?z:y)/scale)
      }
      if(m===lit){rgb.setXYZ(i,ink.r*intensity,ink.g*intensity,ink.b*intensity);continue}
      const margin=Math.min(5-Math.abs(x),z-38,48-z)
      let shade=(.31+.69*smooth(y+.09*Math.max(0,n.y),0,.45))*
        (.48+.52*smooth(margin,0,.7))
      if(m===tile){
        // Broad contact shadows beneath the loading bench and the skids.
        const foot=Math.hypot(Math.max(0,Math.abs(x-2)-1.14),Math.max(0,Math.abs(z-42.4)-.53))
        shade=(.28+.72*smooth(foot,.05,.85))*(.19+.81*smooth(margin,.58,1.53))
        for(const a of [1,-1])for(const b of [1,-1]){
          const dist=Math.hypot(x-2.01-a*1.05,z-42.398-b*.42)
          shade*=.13+.87*smooth(dist,0,.30)
        }
        if(z<39.5&&Math.abs(x)<.88)shade=.7
      }
      let amber=0
      for(const [a,b,c] of lamps){
        const X=a-x,Y=b-y,Z=c-z,d=X*X+Y*Y+Z*Z
        const incidence=Math.max(0,(n.x*X+n.y*Y+n.z*Z)/Math.sqrt(d+.001))
        amber+=(.18+.82*incidence)*(.15+.85*smooth(Y,-.11,.3))*5.7/(.63+d)
      }
      let day=0
      for(const az of [40.24,45.1]){
        const dx=4.8-x,dy=3.08-y,dz=az-z
        day+=(.1+.9*Math.max(0,n.x*dx+n.y*dy+n.z*dz)/Math.hypot(dx,dy,dz,.01))*7/(2+dx*dx+dy*dy+dz*dz)
        day+=.23*Math.exp(-Math.pow(z-az-.23*(5-x),2)*1.9)
      }
      const sky=.243+.08*n.y+day*.66
      const power=intensity*shade
      rgb.setXYZ(i,ink.r*power*(sky*.88+amber),ink.g*power*(sky*.94+.604*amber),ink.b*power*(sky+.319*amber))
    }
    g.setAttribute('color',rgb)
    if(!stack.has(m))stack.set(m,[])
    stack.get(m).push(g)
  }
  function box(m,tint,x,y,z,w,h,d,k=1){
    const steps=Math.max(w,h,d)>3?3:1.12
    const g=new T.BoxGeometry(w,h,d,Math.ceil(w*steps),Math.ceil(h*steps),Math.ceil(d*steps))
    if(m===oak){
      const off=random()
      const {uv,position:p,normal:n}=g.attributes
      for(let i=0;i<p.count;i++){
        let u=n.getX(i)?p.getZ(i):p.getX(i)
        let v=n.getY(i)?p.getZ(i):p.getY(i)
        if((n.getX(i)?d:w)>(n.getY(i)?d:h))[u,v]=[v,u]
        uv.setXY(i,u*.48+off,v*.48+off)
      }
    }
    bake(g.translate(x,y,z),m,tint,k)
  }
  function turned(m,t,x,y,z,rings,sides=24,k=1){
    bake(new T.LatheGeometry(rings.map(p=>new T.Vector2(...p)),sides).translate(x,y,z),m,t,k)
  }
  function rod(m,t,a,b,r,k=1,sides=10){
    const p=new T.Vector3(...a),q=new T.Vector3(...b)
    const g=new T.CylinderGeometry(r,r,p.distanceTo(q),sides)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),q.clone().sub(p).normalize()))
    bake(g.translate(...p.lerp(q,.5).toArray()),m,t,k)
  }

  // Old masonry above a damp-proof skirting, quarry tiles and ribbed vault.
  bake(new T.PlaneGeometry(10,10,54,54).rotateX(-pi/2).translate(0,0,43),tile,0xe0d8bc,1.19)
  for(const s of [-1,1]){
    box(brick,0xfff0dc,s*5.09,2.1,43,.18,4.2,10,1.63)
    box(lime,0x867969,s*5,.36,43,.14,.72,10)
    for(let j=0;j<4;j++)box(brick,0xffebcb,s*4.923,1.77,39.04+j*2.61,.265,3.54,.38,1.58)
  }
  box(brick,0xffecdc,0,2.1,48.09,10,4.2,.18,1.6)
  function rise(x){return 4.2-.045*x*x}
  const vault=new T.PlaneGeometry(10,10,36,25).rotateX(pi/2)
  const pv=vault.attributes.position
  for(let i=0;i<pv.count;i++)pv.setY(i,rise(pv.getX(i)))
  vault.computeVertexNormals()
  bake(vault.translate(0,0,43),lime,0xf6e6d9,1.07)
  for(const z of [39.04,41.65,44.26,46.87]){
    const g=new T.BoxGeometry(10,.26,.36,30)
    const p=g.attributes.position
    for(let i=0;i<p.count;i++)p.setY(i,p.getY(i)+rise(p.getX(i))-.106)
    g.computeVertexNormals()
    bake(g.translate(0,0,z),brick,0xffe2ce,1.6)
    rod(metal,iron,[-5,3.025,z],[5,3.025,z],.024)
    rod(metal,iron,[0,3.025,z],[0,4.14,z],.016)
  }
  for(const z of [40.24,45.1]){
    box(lime,0x796f5e,4.84,2.974,z,.22,.628,1.87)
    box(lit,0xf7fbff,4.71,2.985,z,.09,.459,1.72)
    for(let i=-3;i<=3;i++)box(metal,iron,4.644,2.98,z+i*.284,.064,.54,.036)
    for(const y of [2.72,2.98,3.23])box(metal,iron,4.618,y,z,.043,.032,1.79)
    box(lime,0xdfd7bd,4.64,2.66,z,.56,.13,1.97,1.5)
  }
  // Soft halation around the hot bulb inside its enamel shade.
  const glow=document.createElement('canvas')
  glow.width=glow.height=96
  const halo=glow.getContext('2d')
  const falloff=halo.createRadialGradient(48,48,0,48,48,48)
  for(const [at,opacity] of [[0,1],[.10,.56],[.28,.28],[.59,.084],[1,0]])
    falloff.addColorStop(at,'rgba(255,210,115,'+opacity+')')
  halo.fillStyle=falloff
  halo.fillRect(0,0,96,96)
  const flare=new T.SpriteMaterial({map:new T.CanvasTexture(glow),blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.56,toneMapped:false,fog:false})
  for(const [x,y,z] of lamps){
    const haze=new T.Sprite(flare)
    haze.scale.set(1.51,1.04,1)
    haze.position.set(x,y-.119,z)
    group.add(haze)
    rod(metal,iron,[x,y,z],[x,rise(x),z],.014)
    const shade=[[.27,.007],[.288,0],[.289,.022],[.143,.104],[.082,.192],[.074,.219],[.036,.235],[0,.235]]
    turned(metal,0x294038,x,y,z,shade)
    turned(lit,0xffd896,x,y,z,[[.283,.004],[.112,.105],[0,.105]].reverse())
    turned(lit,0xfff6d4,x,y,z,[[0,-.095],[.049,-.067],[.064,-.027],[.041,.04],[0,.065]],16)
    turned(metal,brass,x,y+.209,z,[[.055,0],[.055,.036],[.027,.064],[0,.064]])
    bake(new T.TorusGeometry(.286,.007,6,28).rotateX(pi/2).translate(x,y,z),metal,brass)
  }
  for(const x of [-3.42,-3.12]){
    rod(metal,0x95532b,[x,3.28,38],[x,3.28,48],.067)
    for(const z of [39,41,43,45,47]){
      rod(metal,0xa68b59,[x,3.28,z-.04],[x,3.28,z+.04],.084)
      rod(metal,iron,[x,3.28,z],[x,3.77,z],.012)
    }
  }
  // One mesh per bank, with a punt, foot, shoulder, sealing ring and a
  // compressed cork on each bottle. Saddle the next tier on the one below.
  const sticker=document.createElement('canvas')
  sticker.width=512;sticker.height=224
  const pen=sticker.getContext('2d')
  pen.fillStyle='#ecd9af';pen.fillRect(0,0,512,224)
  pen.strokeStyle='#754521'
  for(const d of [5,11])pen.strokeRect(d,d,512-d*2,224-d*2)
  pen.textAlign='center'
  for(const [copy,y,style] of [
    ['BRASSERIE',43,'bold 20px Georgia'],
    ['De Smet',104,'bold 55px Georgia'],
    ['PAJOTTENLAND',145,'18px Georgia'],
    ['✧  BELGIQUE  ✧',188,'bold 15px Georgia']
  ]){
    pen.fillStyle=y===104?'#381e13':'#832315'
    pen.font=style;pen.fillText(copy,256,y)
  }
  for(let i=0;i<1700;i++){
    pen.fillStyle='#613a1927'
    pen.fillRect(random()*512,random()*224,2,1)
  }
  const print=new T.CanvasTexture(sticker)
  print.colorSpace=T.SRGBColorSpace
  print.anisotropy=4
  const bottleMat=material()
  bottleMat.onBeforeCompile=shader=>{
    shader.uniforms.stickerMap={value:print}
    const fields='varying vec3 bp; varying vec3 bn; varying float matte; varying vec3 st;\n'
    shader.vertexShader=fields+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      bp=(instanceMatrix*vec4(position,1.)).xyz;
      bn=mat3(instanceMatrix)*normal;
      matte=step(.18,color.r);
      st=vec3(uv,step(.815,color.r));
    `)
    shader.fragmentShader='uniform sampler2D stickerMap;\n'+fields+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 n=normalize(bn),v=normalize(cameraPosition-bp);
      vec3 mirror=reflect(-v,n);
      vec3 ray=normalize(vec3(1.56,2.82,42.29)-bp);
      vec3 light=normalize(vec3(-2.67,2.74,43.06)-bp);
      vec3 spot=normalize(vec3(.07,2.93,45.96)-bp);
      float dust=smoothstep(.39,.99,n.y);
      if(st.z>.5)diffuseColor.rgb*=texture2D(stickerMap,st.xy).rgb;
      float edge=pow(1.-max(dot(n,v),0.),3.);
      float gold=pow(max(0.,max(dot(mirror,ray),max(dot(mirror,spot),dot(mirror,light)))),55.);
      float sky=smoothstep(.85,.98,mirror.x)*smoothstep(.0,.21,mirror.y)*(1.-smoothstep(.42,.48,mirror.y));
      float fill=.41+.28*n.y+.36*max(dot(n,ray),0.);
      float rack=1.-smoothstep(.59,1.47,min(5.-abs(bp.x),48.-bp.z));
      float band=smoothstep(.18,.74,mod(bp.y-0.16,1.08));
      fill*=1.-rack*.42*band;
      diffuseColor.rgb*=fill;
      float glow=(1.-matte)*(1.-rack*(.44+.22*band));
      diffuseColor.rgb+=glow*(
        vec3(.87,.76,.65)*dust*.024+vec3(.084,.106,.104)*edge+
        vec3(1.,.63,.25)*gold*.44+vec3(.8,.91,1.)*sky*.45);
    `)
  }
  const mould=(detail,distant=false)=>{
    const sides=distant?6:detail?16:software?9:10
    function piece(g,tint){
      const c=new T.Color(tint),count=g.attributes.position.count
      const rgb=new T.BufferAttribute(new Float32Array(count*3),3)
      for(let i=0;i<count;i++)rgb.setXYZ(i,c.r,c.g,c.b)
      g.setAttribute('color',rgb)
      return g
    }
    const outline=distant?[[0,.007],[.053,.007],[.053,.235],[.021,.31],[.021,.393],[0,.393]]:[[0,.017],[.035,.017],[.043,0],[.054,.012],[.054,.228],[.05,.25],[.023,.291],[.018,.383],[.022,.386],[.022,.402],[0,.402]]
    const hull=piece(new T.LatheGeometry(outline.map(t=>new T.Vector2(...t)),sides),0x314330)
    const cork=piece(detail
      ?new T.CylinderGeometry(.017,.016,.02,sides).translate(0,.41,0)
      :new T.CircleGeometry(.018,sides).rotateX(-pi/2).translate(0,distant?.394:.403,0),0xc69461)
    const bits=[hull,cork]
    if(detail&&!distant){
      const wire=piece(new T.CylinderGeometry(.021,.019,.008,18).translate(0,.42,0),0xbe9464)
      const label=piece(new T.CylinderGeometry(.055,.055,.142,16,1,true).translate(0,.135,0),0xeed8ae)
      const neck=piece(new T.CylinderGeometry(.021,.023,.031,16,1,true).translate(0,.359,0),0xbb6938)
      bits.push(wire,label,neck)
    }
    return mergeGeometries(bits)
  }
  const darkGlass=mould(false),reserve=mould(true),low=mould(false,true)
  function batch(detail=false){
    const matrices=[],colours=[]
    function put(x,y,z,a=0,roll=0,k=1){
      const m=new T.Matrix4().makeRotationX(a).multiply(new T.Matrix4().makeRotationY(roll))
      const height=.977+random()*.042
      m.scale(new T.Vector3(.98,height,.98)).setPosition(x,y,z)
      matrices.push(m.premultiply(basis))
      colours.push(new T.Color().setRGB(.76+random()*.53,.8+random()*.26,.65+random()*.45).multiplyScalar(k*(.65+.4*random())))
    }
    function mount(){
      // Once the opening is small on screen only the rear bins remain
      // visible down the aisle. Keep the closer glass and cork profiles
      // for when a player approaches the shelves.
      const lod=new T.LOD()
      const center=lod.position
      center.setFromMatrixPosition(matrices[Math.floor(matrices.length/2)])
      function level(shape,distance){
        const mesh=new T.InstancedMesh(shape,bottleMat,matrices.length)
        matrices.forEach((m,i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,colours[i])})
        mesh.position.copy(center).negate()
        lod.addLevel(mesh,distance,.09)
      }
      level(detail?reserve:darkGlass,0)
      if(!detail)level(low,4.5)
      if(Math.abs(center.x)>1.4)lod.addLevel(new T.Group(),14)
      group.add(lod)
      return lod
    }
    return {put,mount}
  }
  // White crayon on slate. Draw release names as plain texture text,
  // with the same rack counts and dates as the player's cellar book.
  const signs=[]
  function plate(x,y,z,w,h,fixed,house=false){
    const sheet=document.createElement('canvas')
    sheet.width=512
    sheet.height=Math.round(512*h/w)
    const map=new T.CanvasTexture(sheet)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    const panel=new T.Mesh(new T.PlaneGeometry(w,h).rotateY(pi).translate(x,y,z).applyMatrix4(basis),
      new T.MeshBasicMaterial({map,fog:false,toneMapped:false}))
    group.add(panel)
    const c=sheet.getContext('2d'),H=sheet.height
    let previous,subtitle,style
    const draw=(first,second,bright)=>{
      if(previous===first&&subtitle===second&&style===bright)return
      previous=first;subtitle=second;style=bright
      const ready=bright==='ready',visiting=bright==='guest',building=bright==='build'
      const g=c.createLinearGradient(0,0,512,H)
      g.addColorStop(0,ready?'#926333':visiting?'#325957':'#46382a')
      g.addColorStop(.4,ready?'#704218':visiting?'#1a4242':'#272b24')
      g.addColorStop(1,ready?'#42290e':visiting?'#12292b':'#171d18')
      c.fillStyle=g;c.fillRect(0,0,512,H)
      c.strokeStyle=ready?'#ffdc8b':visiting?'#83c2bb':'#a18c69';c.lineWidth=2
      c.strokeRect(6,6,500,H-12)
      c.textAlign='center';c.textBaseline='middle'
      c.font=second?'500 '+H*(house?.48:.39)+'px Caveat,Georgia':'bold '+Math.round(H*.53)+'px Georgia'
      c.fillStyle=ready?'#ffde7d':building?'#e6c593':'#fce9cc'
      const name=Array.from(first)
      const display=name.length>23?name.slice(0,22).join('')+'…':first
      c.fillText(display,256,H*(second?.38:.54),470)
      if(second){
        c.font='bold '+Math.round(H*(house?.245:.19))+'px Georgia'
        c.fillStyle=ready||visiting?'#fff0cc':'#d2b182';c.fillText(second,256,H*.76,460)
      }
      for(let i=0;i<4500;i++){
        c.fillStyle=i%2?'#aa997415':'#36261e27'
        c.fillRect(random()*512,random()*H,1+random()*3,1.2)
      }
      map.needsUpdate=true
    }
    if(fixed)draw(fixed)
    return draw
  }
  function bank(x,z,angle,id,kind){
    world(x,z,angle)
    const house=kind==='house'
    const wood=0xb79374
    for(let i=-4;i<=4;i++)box(oak,0x9d7955,i*.235,1.2,.598,.229,2.33,.055,1.6)
    for(const y of [.35,1.43,2.13])box(oak,0xa98664,0,y,.523,2.01,.11,.076,1.72)
    for(const a of [-1,1]){
      box(oak,wood,a*1.067,1.217,.29,.155,2.43,.61,2.5)
      box(metal,iron,a*1.06,1.28,-.044,.064,2.39,.032)
      for(const y of [.19,1.19,2.32])rod(metal,brass,[a*1.06,y,-.06],[a*1.06,y,-.09],.019,1.7,6)
    }
    for(const y of [.16,1.19,2.28]){
      box(oak,wood,0,y,.287,2.00,.121,.615,2.2)
      box(metal,iron,0,y-.067,.221,2.23,.022,.5)
      for(const a of [-1,1])box(metal,iron,.922*a,y-.017,-.041,.241,.08,.042)
    }
    box(oak,0xbd976c,0,2.398,.259,2.37,.111,.728,2.3)
    const bottom=batch(),top=batch(kind==='archive')
    // Side bins carry the family reserve. Both shelves of a house rack
    // empty when its own release sells. Borrowed racks take cases above.
    const tiers=house?4+id%2:4+id
    for(let tier=0;tier<tiers;tier++){
      const parity=tier%2
      for(let i=0;i<17-parity-(tier===tiers-1?2+id*3:0);i++){
        const xx=(i-8+parity*.5)*.112
        const neck=(tier+id)%4===2
        bottom.put(xx,.276+tier*.098,(neck?.464:.074)+random()*.026,neck?-pi/2:pi/2,random()*pi,.37+tier*.083)
      }
    }
    const reserve=bottom.mount()
    if(kind==='archive'){
      for(let i=0;i<11;i++)top.put((i-5)*.158,1.253,.162,0,(random()-.5)*.76,1.22)
    }else{
      for(let i=0;i<(house?6:2);i++)for(let j=0;j<17-(i%2);j++){
        top.put((j-8+i%2*.5)*.112,1.31+i*.098,.447+random()*.058,-pi/2,random()*pi,1.2-i*.045)
      }
    }
    const bottles=top.mount()
    if(house){
      // The sign rests on the trestle until the joiner bolts it to the rail.
      for(const s of [-1,1]){
        for(const y of [.164,1.19,2.28]){
          box(oak,0xc39e6d,s*.881,y,-.031,.137,.101,.014,1.86)
          rod(metal,brass,[s*.884,y,-.042],[s*.884,y,-.06],.022,1.8,8)
        }
        box(metal,0x594633,s*.666,1.19,-.059,.071,.288,.073)
      }
      // A folded inventory slip with a brass clip on the upright.
      box(metal,0xe8d6ae,.991,1.506,-.092,.139,.209,.015,1.31)
      box(metal,brass,.991,1.609,-.109,.053,.046,.036)
      for(let j=0;j<6;j++)box(metal,0x42251b,.987,1.556-.023*j,-.102,.065+random()*.04,.006,.004)
      stack=stages[2]
    }
    const wide=house?1.68:1.324,tall=house?.438:.34,y=house?1.032:1.19
    box(oak,0x98774d,0,y,-.08,wide,tall,.093,1.8)
    if(house)for(const s of [-1,1])for(const a of [-1,1])
      rod(metal,brass,[.797*s,y+.177*a,-.12],[.797*s,y+.177*a,-.15],.016,1.7,8)
    const draw=plate(0,y,-.13,wide-.034,tall-.033,null,house)
    if(kind==='returns')draw(['GUEUZE','KRIEK','LAMBIC'][id], 'CAISSES  ·  RETOUR')
    else signs.push({kind,id,draw,bottles,reserve})
  }
  for(let j=0;j<3;j++){
    bank(-4.174,40.85+2.61*j,-pi/2,j,'archive')
    bank(4.174,40.28+2.61*j,pi/2,j,'returns')
  }
  function joinery(id){
    const s=id===1?1:-1
    // Boards leaning against the rear wall, narrow rails below the
    // saw horse. Everything sits inside the finished rack's footprint.
    for(let i=0;i<5;i++){
      const h=1.65+.71*random(),w=.21+.035*random()
      const x=(.22*i+.087)*s
      const lean=.098+.073*random()
      const g=new T.BoxGeometry(w,h,.058,1,4)
      const uv=g.attributes.uv,off=random()
      for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*.133+off,uv.getY(j)+off)
      g.rotateX(lean).rotateZ(.035*s).translate(x,h*.496,.707-lean*h*.5)
      bake(g,oak,i%2?0xcaa578:0xf8d9ae,2.25)
    }
    for(const a of [-1,1]){
      for(const b of [-1,1]){
        const g=new T.BoxGeometry(.108,.768,.098)
        g.rotateX(-b*.18).translate(a*.771,.381,.148+b*.173)
        bake(g,oak,0xc69b73,2.55)
      }
      box(oak,0x987858,a*.771,.196,.141,.119,.118,.617,2.5)
      rod(metal,brass,[a*.771,.717,-.036],[a*.771,.717,-.054],.021,1.8,6)
    }
    for(let i=0;i<5;i++)for(let j=0;j<2;j++)
      box(oak,i%2?0xac805a:0xd5b485,.074*random()-.04,.291+i*.074,.049+.19*j,2.09+.105*random(),.071,.184,2.8)
    box(oak,0xe3c398,0,.761,.125,2.22,.113,.429,1.98)
    for(const x of [-.655,.655])box(metal,iron,x,.936,.005,.044,.406,.086)
    // Carpenter's square and a timber mallet on the edge of the bench.
    box(metal,iron,-s*.933,.626,-.103,.097,.494,.018)
    box(metal,brass,-s*.871,.854,-.109,.292,.073,.042,1.4)
    for(let i=0;i<11;i++)box(metal,0xc59051,-s*.959,.761-i*.033,-.115,i%5?.019:.036,.006,.006)
    rod(oak,0xcd9a66,[s*1.01,.882,.054],[s*.46,.835,.313],.031,2.1)
    box(oak,0x966241,s*.996,.898,.067,.116,.154,.244,2.4)
  }
  for(const [id,x] of houseX.entries()){
    if(id){
      stack=stages[id-1]
      world(x,47.22)
      joinery(id)
    }
    stack=stages[2+id]
    bank(x,47.22,0,id,'house')
  }
  world()
  box(oak,0xb1976d,0,2.881,47.89,3.71,.563,.168,2.3)
  plate(0,2.881,47.80,3.62,.483,'MISE EN BOUTEILLES')
  // The corking bench. The yoke, sliding ram, toothed rack, quadrant
  // and handwheel are separate solid parts on an iron machine casting.
  world(2.01,42.398)
  const worn=0xbe9770,oxide=0x336058
  for(const s of [-1,1]){
    for(const t of [-1,1]){
      box(oak,worn,s*1.052,.494,t*.416,.132,.988,.147,2.38)
      box(metal,iron,s*1.052,.084,t*.416,.145,.159,.158)
      rod(metal,brass,[s*1.052,.821,t*.52],[s*1.052,.821,t*.544],.025,1.04,6)
    }
    box(oak,worn,0,.833,.447*s,2.22,.209,.121,2.06)
    box(oak,worn,1.052*s,.34,0,.12,.168,1,1.63)
  }
  for(let i=-2;i<=2;i++){
    box(oak,worn,0,.998,i*.218,2.386,.107,.216,1.72)
    box(oak,worn,0,.364,i*.177,2.196,.048,.172,1.12)
  }
  const table=1.0515
  turned(metal,oxide,0,table,0,[[.252,0],[.248,.054],[.17,.072],[.154,.109],[0,.11]])
  for(const x of [-.152,.152]){
    turned(metal,oxide,x,table,.084,[[.068,.019],[.066,.135],[.048,.151],[.036,.231],[.038,.65],[.058,.67],[.057,.745],[0,.745]])
    rod(metal,brass,[x,1.477,.084],[x,1.521,.084],.046)
  }
  box(metal,oxide,0,1.666,.05,.319,.104,.161)
  turned(metal,brass,0,1.568,0,[[.032,0],[.074,.06],[.078,.13],[.047,.17],[0,.17]],24)
  box(metal,iron,0,1.931,0,.065,.473,.078)
  for(let i=0;i<11;i++)box(metal,brass,0,1.752+i*.037,.047,.057,.025,.026)
  rod(metal,iron,[-.24,1.769,.108],[.297,1.769,.108],.035)
  for(const r of [.16,.19])
    bake(new T.TorusGeometry(r,.015,8,36).rotateY(pi/2).translate(.25,1.769,.108),metal,brass)
  for(let i=0;i<8;i++){
    const angle=i*pi/4
    rod(metal,oxide,[.25,1.769,.108],[.25,1.769+.165*Math.cos(angle),.108+.165*Math.sin(angle)],.013)
  }
  rod(metal,iron,[-.232,1.769,.108],[-.232,2.16,-.25],.018)
  rod(metal,0x812615,[-.232,2.16,-.25],[-.232,2.32,-.396],.034)
  // Maker’s brass cartouche and dark footprints on the seasoned oak.
  bake(new T.CircleGeometry(.033,24).rotateY(pi).translate(0,1.655,-.08),metal,0x503721)
  bake(new T.TorusGeometry(.033,.003,6,24).translate(0,1.655,-.082),metal,brass)
  for(const tilt of [-.75,0,.75]){
    rod(metal,0xffc15d,[0,1.635,-.086],[.022*Math.sin(tilt),1.666,-.086],.002)
  }
  bake(new T.CircleGeometry(.279,28).rotateX(-pi/2).translate(0,table+.002,0),oak,0x492811)
  const finished=batch(true)
  finished.put(0,1.162,0)
  for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
    const x=.63+i*.139,z=.112+j*.147
    finished.put(x,table+.003,z,0,random()-.4)
    bake(new T.CircleGeometry(.062,14).rotateX(-pi/2).translate(x,table+.002,z),oak,0x553b25)
  }
  const empties=batch()
  for(let j=0;j<8;j++)empties.put((j-4)*.18,.391,-.202,0,0,.37)
  empties.mount()
  finished.mount()
  // A tray still full of bungs and an open order book.
  box(oak,0xc39d6f,.672,1.092,-.265,.718,.083,.289,2)
  for(const s of [-1,1]){
    box(oak,worn,.672+s*.354,1.15,-.265,.019,.092,.317,1.89)
    box(oak,worn,.672,1.15,-.265+s*.148,.72,.092,.021,1.89)
  }
  for(let i=0;i<81;i++){
    const x=.358+random()*.62,z=-.373+random()*.195,a=random()*pi,y=1.149+random()*.035
    rod(metal,0xbd8040,[x,y,z],[x+.047*Math.cos(a),y+.012,z+.047*Math.sin(a)],.019,.74,9)
  }
  world(1.27,42.234,.16)
  box(metal,0x672e0f,0,1.063,0,.538,.021,.382)
  for(const s of [-1,1]){
    box(metal,0xf4deb0,s*.13,1.078,0,.249,.022,.351,.75)
    for(let j=0;j<13;j++){
      const extent=.077+random()*.125
      box(metal,0x987757,s*.128,1.0906,j*.022-.116,extent,.002,.004)
    }
  }
  rod(oak,0x692a0c,[-.218,1.096,-.09],[.021,1.096,.05],.008)
  rod(metal,brass,[.021,1.096,.05],[.04,1.096,.061],.007)
  // Pyramids of old wooden cases set aside by the door.
  const ready=batch()
  for(let h=0;h<3;h++)for(let j=0;j<2;j++){
    if(h===2&&j===1)continue
    world(-2.808,38.67+.58*j,.035*random())
    const y=.499*h
    box(oak,worn,0,y+.036,0,.923,.069,.549,1.43)
    for(const s of [-1,1]){
      for(let i=0;i<3;i++)box(oak,worn,0,y+.123+i*.122,s*.268,.929,.104,.038,2.35)
      box(oak,worn,s*.439,y+.282,0,.038,.429,.531,2.4)
    }
    for(let a=-2;a<=2;a++)for(let b=-1;b<=1;b++)ready.put(a*.144,y+.071,b*.141,0,0,.65)
  }
  ready.mount()
  const adjustable=[]
  for(const material of stack.keys()){
    const list=[],offsets=[0]
    let count=0
    for(const stage of stages){
      for(const g of stage.get(material)||[]){
        count+=g.index.count
        list.push(g)
      }
      offsets.push(count)
    }
    const assembled=mergeGeometries(list)
    if(material===oak||material===metal)adjustable.push({assembled,offsets})
    group.add(new T.Mesh(assembled,material))
    for(const g of list)g.dispose()
  }
  for(const stage of stages)stage.clear()

  const seasons=['Winter','Spring','Summer','Autumn'],numbers=['I','II','III']
  // At most one draw per visiting house, no work while walking. The same
  // two columns the player packed sit in each borrowed bay until pickup.
  const guests=[]
  const placement=new T.Matrix4().makeRotationY(pi).scale(new T.Vector3(.7,.7,.7))
  function loadCases(visit){
    for(const mesh of guests)if(mesh)mesh.count=0
    if(visit)for(const [column,cases] of visit.stacks.entries()){
      const x=houseX[visit.start+Math.floor(column/2)]+(column%2?-.447:.447)
      for(const [tier,kind] of cases.entries()){
        if(!guests[kind]){
          const {geometry,material}=rackCrate(kind)
          const mesh=new T.InstancedMesh(geometry,material,6)
          mesh.count=0
          guests[kind]=mesh
          group.add(mesh)
        }
        const mesh=guests[kind]
        placement.setPosition(x,1.41+tier*.315,47.49)
        mesh.setMatrixAt(mesh.count++,placement)
      }
    }
    for(const mesh of guests)if(mesh){
      mesh.visible=mesh.count>0
      if(mesh.visible){
        mesh.instanceMatrix.needsUpdate=true
        mesh.computeBoundingSphere()
      }
    }
  }
  function sync(s){
    const lots=s?.lots||[],releases=s?.releases||[]
    const built=s?.racks||1,visit=s?.rackVisit
    for(const {assembled,offsets} of adjustable){
      const start=offsets[built-1]
      assembled.setDrawRange(start,offsets[built+2]-start)
    }
    loadCases(visit)
    for(const {kind,id,draw,bottles,reserve} of signs){
      if(kind==='archive'){
        const r=releases[id]
        draw(r?.name||['Lucie’s Vigil','Vieille Réserve','Fête des Moissons'][id],
          'ARCHIVES   ·   '+(r?1900+Math.floor(r.turn/4):1898-id))
      }else{
        const slot=rackContents(s,id)
        const l=typeof slot==='number'&&lots[slot]
        reserve.visible=bottles.visible=!!l
        if(slot==='guests'){
          const ready=visit.due<=s.turn
          draw('Guest cases',ready?'Pickup today':seasons[visit.due%4]+' pickup',ready?'ready':'guest')
        }else if(l){
          const ready=l.due<=s.turn
          draw(l.name,l.bottles+'  ·  '+(ready?'READY':seasons[l.due%4]+' '+(1900+Math.floor(l.due/4))),ready?'ready':'house')
        }else if(id<built)draw('Rack '+numbers[id],'EMPTY')
        else draw('Build rack '+numbers[id],'OAK  ·  IRON','build')
      }
    }
  }
  sync()
  return {group,sync}
}
