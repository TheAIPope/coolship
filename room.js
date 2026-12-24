import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const PI = Math.PI
const wallHeight = 5.4

function image(size, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  draw(canvas.getContext("2d",{willReadFrequently:true}),size)
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}

// Periodic noise at several scales keeps exposed brick visible through the
// worn surface and gives the wettest patches a little vertical streaking.
function patina(random) {
  return image(512,(ctx,n)=>{
    const pixels = ctx.createImageData(n,n)
    const value = new Float32Array(n*n)
    for (let count=4; count<=256; count*=2) {
      const cells = Float32Array.from({length:count*count},()=>random()-.5)
      const weight = .49 * (4/count)**.34
      for(let j=0; j<n; j++) {
        const y=j*count/n, a=Math.floor(y), b=(a+1)%count
        for(let i=0; i<n; i++) {
          const x=i*count/n, l=Math.floor(x), r=(l+1)%count
          const top = cells[a*count+l]*(1-x+l) + cells[a*count+r]*(x-l)
          const bottom = cells[b*count+l]*(1-x+l) + cells[b*count+r]*(x-l)
          value[j*n+i] += (top*(1-y+a) + bottom*(y-a))*weight
        }
      }
    }
    for(let i=0; i<n*n; i++) {
      const x = 4*i
      pixels.data[x] = pixels.data[x+1] = pixels.data[x+2] = 255*(.5+value[i]+.14*(random()-.5))
      pixels.data[x+3] = 255
    }
    ctx.putImageData(pixels,0,0)
  })
}

function limewash(map,normalMap,dirt,ceiling=false) {
  const mat = new T.MeshStandardMaterial({
    map, normalMap, normalScale:new T.Vector2(.87,.87), roughness:.91, vertexColors:true
  })
  // Keep the mortar relief through the lime coat. Height is measured in the
  // wall's local UV frame. The shallow ceiling vaults have a fuller coat.
  mat.customProgramCacheKey = () => 'aged-brick-'+ceiling
  mat.onBeforeCompile = shader => {
    shader.uniforms.wear = {value:dirt}
    shader.fragmentShader = 'uniform sampler2D wear;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 p = vMapUv * 1.86;
      float cloud = texture2D(wear,p*vec2(.23,.21)).r;
      float streak = texture2D(wear,p*vec2(1.7,.18)+.56).r;
      float coat = ${ceiling?'0.82':'0.54 + .33*smoothstep(1.53,1.57,p.y)'};
      float old = smoothstep(.345,.73,coat + .58 - cloud - .25*streak);
      float stain = .60 + .46*streak + .33*cloud;
      float grain = dot(diffuseColor.rgb,vec3(.38,.46,.16));
      vec3 chalk = vec3(.61,.592,.515) * (.61 + 2.15*grain);
      float plinth = ${ceiling?'1.0':'smoothstep(1.52,1.55,p.y+.018*streak)'};
      vec3 earth = mix(vec3(grain),diffuseColor.rgb,.46);
      diffuseColor.rgb = mix(earth, chalk, old*.94) * stain * mix(.64,1.,plinth);
    `)
  }
  return mat
}

// The drain runs across a low, wet part of the floor. Mirror the two arched
// windows and lamp filaments in the worn tiles, breaking the reflections on
// the normal map. This is all in the floor draw, without a second camera.
function dampTiles(material,dirt){
  material.customProgramCacheKey=()=> 'cellar-paving'
  material.onBeforeCompile=shader=>{
    shader.uniforms.seepage={value:dirt}
    shader.fragmentShader=`
      uniform sampler2D seepage;
      float filament(vec2 hit,vec2 lamp){
        vec2 d=(hit-lamp)*vec2(2.08,1.);
        return 1./(1.+dot(d,d)*3.);
      }
    `+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 p=vMapUv*vec2(1.84,-1.84);
      vec2 eye=cameraPosition.xz-p;
      vec2 grain=texture2D(normalMap,vMapUv).rg-.5;
      vec2 pits=texture2D(seepage,p*.31).rg-.5;
      float pool=1.-smoothstep(.21,1.35,abs(p.y-3.+pits.x));
      float wet=smoothstep(.04,.39,pits.x+pool*.32+grain.r*.23);
      float mirror=.32+.68*wet;
      vec2 rough=(grain*2.2+pits*.62)*(1.37-.56*wet);

      // Intersection of the reflected ray with the window wall, in metres.
      float t=(p.x+6.)/max(.1,eye.x);
      vec2 hit=vec2(p.y-eye.y*t,cameraPosition.y*t)+rough;
      hit-=vec2(hit.x<3.85?.3:7.4,3.);
      vec2 pane=abs(hit)+vec2(0.,.2*hit.x*hit.x*step(.0,hit.y));
      float arch=(1.-smoothstep(1.,1.72,pane.x))*(1.-smoothstep(1.3,1.93,pane.y));
      vec2 bars=smoothstep(vec2(.0),vec2(.22),abs(fract(hit*vec2(2.14,1.84)+.5)-.5));
      vec2 glint=p-eye*(3.7/max(cameraPosition.y,.4))+rough*1.54;
      float wick=filament(glint,vec2(-3.59,1.65))+filament(glint,vec2(3.48,1.74));
      vec3 glass=vec3(.065,.127,.216)*arch*(.38+.62*bars.x*bars.y);
      vec3 fire=vec3(1.,.38,.078)*wick;
      outgoingLight=outgoingLight*(.89-.28*wet)+mirror*(glass+.83*fire);
      #include <opaque_fragment>
    `)
  }
}

function glassTexture(rand) {
  const glass = image(768,(c,n)=>{
    const g = c.createLinearGradient(0,0,0,n)
    for (const [p,col] of [[0,'#d7c6a2'],[.09,'#fff8e4'],[.58,'#fffbec'],[.86,'#f6eacb'],[1,'#af9e80']])
      g.addColorStop(p,col)
    c.fillStyle=g
    c.fillRect(0,0,n,n)
    for(let i=0;i<80;i++) {
      const x=rand()*n, y=rand()*n, r=18+rand()*85
      const fog=c.createRadialGradient(x,y,0,x,y,r)
      fog.addColorStop(0,'#6a634813');fog.addColorStop(1,'#6a634800')
      c.fillStyle=fog
      c.fillRect(x-r,y-r,2*r,2*r)
    }
    for(let j=0;j<6;j++) for(let i=0;i<6;i++) {
      c.fillStyle='rgba(76,73,65,'+(rand()*.10)+')'
      c.fillRect(128*i,128*j,128,128)
      for(let r=1;r<15;r++) {
        c.strokeStyle='rgba(100,76,46,'+(.29/r)+')'
        c.lineWidth=1.3
        c.strokeRect(128*i+r,128*j+r,128-2*r,128-2*r)
      }
    }
    for(let i=0;i<1000;i++) {
      c.fillStyle='#553e1910'
      c.fillRect(rand()*n,rand()*n,rand()*2,rand()**4*57+1)
    }
    for(let i=0;i<32000;i++) {
      c.fillStyle=rand()<.5?'#7c673c16':'#ffffff2c'
      c.fillRect(rand()*n,rand()*n,1.8,1.8)
    }
  })
  glass.colorSpace=T.SRGBColorSpace
  return glass
}

// Loose silk follows the corners of the timbers, missing a few strands.
// Keep the whole room's threads in one translucent line draw.
function cobwebs(root,rand){
  const positions=[],tints=[]
  function web(x,y,z,width,drop,depth,lit){
    const color=new T.Color(lit)
    const anchors=[]
    const point=(u,r=1)=>{
      const t=u*(1-u)
      return [x+width*u*r,y-(drop*(1-u)+.17*t)*r,z+depth*u*r+.06*t]
    }
    function strand(a,b,slack,opacity){
      let prev=a
      for(let j=1;j<=5;j++){
        const t=j/5
        const next=a.map((val,k)=>val+(b[k]-val)*t-(k===1?slack*t*(1-t):0))
        const alpha=opacity*(.35+.65*rand())
        positions.push(...prev,...next)
        for(let k=0;k<2;k++)tints.push(color.r,color.g,color.b,alpha)
        prev=next
      }
    }
    for(let i=0;i<=8;i++){
      const u=(i+(i===0||i===8?0:rand()*.7-.35))/8
      anchors.push(u)
      strand(point(u,0),point(u),.066,.18)
    }
    for(let j=0;j<=8;j++){
      let prev
      for(const u of anchors){
        const next=point(u,.14+j*.108+.032*rand())
        if(prev&&rand()>.26)strand(prev,next,.052,.076+.095*rand())
        prev=next
      }
    }
  }
  web(-3.055,2.16,.866,.59,.56,.099,0xffd7a7)
  web(3.05,2.16,.855,-.65,.56,.104,0xc2d9f2)
  web(3.05,.195,.861,-.45,.17,.068,0xa2aabc)
  web(-5.39,4.56,-1.95,.91,.69,.013,0xc2d7ff)
  web(5.36,4.56,3.33,-.83,.84,-.16,0xffe6be)
  web(5.38,4.56,9.79,-1.04,.78,-.141,0xb2c4d9)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('color',new T.Float32BufferAttribute(tints,4))
  const line=new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,toneMapped:false})
  root.add(new T.LineSegments(g,line))
}

export function buildRoom(scene, invalidate) {
  const root = new T.Group()
  root.name='Brewhouse masonry'
  scene.add(root)
  let seed=1900
  function rand() {return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
  const loader = new T.TextureLoader()
  function texture(path, color = true) {
    const map = loader.load(path,invalidate)
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=4
    if(color) map.colorSpace=T.SRGBColorSpace
    return map
  }
  const brickMap = texture('materials/factory_brick.jpg')
  const brickNormal = texture('materials/factory_brick_nor_gl.jpg',false)
  const woodMap = texture('materials/rough_wood.jpg')
  const floorMap = texture('materials/worn_tile_floor.jpg')
  const floorNormal = texture('materials/worn_tile_floor_nor_gl.jpg',false)
  const wear=patina(rand)
  const walls=limewash(brickMap,brickNormal,wear)
  const vault=limewash(brickMap,brickNormal,wear,true)
  const standard=opt=>new T.MeshStandardMaterial({roughness:.82,vertexColors:true,...opt})
  const pier=standard({map:brickMap,normalMap:brickNormal})
  const metal=standard({map:wear,metalness:.39,roughness:.55})
  const wood=standard({map:woodMap,roughness:.83})
  const sill=standard({map:wear,roughness:.92})
  const floorMat=standard({map:floorMap,normalMap:floorNormal,roughness:.62, normalScale:new T.Vector2(.84,.84)})
  dampTiles(floorMat,wear)
  const glass = new T.MeshBasicMaterial({map:glassTexture(rand),toneMapped:false,vertexColors:true})
  const swatch = new T.Color()
  const iron = 0x515151, rust=0x98684b
  const pieces = new Map()
  let base=new T.Matrix4()
  function plane(x,y,z,rotation=0) {
    base = new T.Matrix4().makeRotationY(rotation).setPosition(x,y,z)
  }
  // All model parts are baked to world coordinates and grouped by material.
  function add(geo,mat,col=0xffffff,gain=1) {
    if(geo.index) geo=geo.toNonIndexed()
    geo.applyMatrix4(base)
    const cols=new T.BufferAttribute(new Float32Array(geo.attributes.position.count*3),3)
    const p=geo.attributes.position
    for(let i=0;i<cols.count;i++) {
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
      let k=gain
      if(mat!==glass) {
        const rack=Math.max(Math.abs(x)-3.18,Math.abs(z)-1.14)
        k*=.4+.6*T.MathUtils.smoothstep(y,0,.58)
        if(mat===floorMat) {
          const edge=Math.min(6-Math.abs(x),z+4,11-z)
          k=2.42*(.4+.6*T.MathUtils.smoothstep(edge,0,.77))*(.28+.72*T.MathUtils.smoothstep(rack,-.6,.49))
          k*=.92+.17*Math.sin(x*.82+z*2.01)*Math.cos(z*.91-x*.35)
        } else if(mat===walls || mat===pier) {
          k*=1-.8*T.MathUtils.smoothstep(y,3.91,5.38)
          // Slate-blue shade in the blind arches, with a dark tide line
          // where the limewash meets the lower brickwork.
          if(z< -3.61)k*=.38+.34*T.MathUtils.smoothstep(y,.86,3.81)
          if(mat===walls)k*=.69+.31*T.MathUtils.smoothstep(y,.3,1.75)
        }
      }
      swatch.set(col).multiplyScalar(k)
      cols.setXYZ(i,swatch.r,swatch.g,swatch.b)
    }
    geo.setAttribute('color',cols)
    if(!pieces.has(mat)) pieces.set(mat,[])
    pieces.get(mat).push(geo)
  }
  function box(mat,col,x,y,z,w,h,d,angle=0) {
    const g = new T.BoxGeometry(w,h,d)
    const uv = g.attributes.uv
    for(let i=0;i<uv.count;i++) {
      const face=Math.floor(i/8)
      const a=face===0?d:w, b=face===1?d:h
      const unit=mat===pier?1.86:mat===wood?.91:mat===metal?.39:1
      uv.setXY(i,(uv.getX(i)*a+x-a/2)/unit,(uv.getY(i)*b+y-b/2)/unit)
    }
    g.rotateZ(angle).translate(x,y,z)
    add(g,mat,col)
  }
  function mesh(mat,col,xyz,uv,idx,gain=1) {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(idx)
    g.computeVertexNormals()
    add(g,mat,col,gain)
  }
  function wallPatch(l,r,b,t0,t1=t0) {
    const g=new T.PlaneGeometry(r-l,1,Math.ceil((r-l)*2),10)
    const pos=g.attributes.position
    for(let i=0;i<pos.count;i++) {
      const x=pos.getX(i)+(l+r)/2, top=T.MathUtils.lerp(t0,t1,(x-l)/(r-l))
      const y=b+(pos.getY(i)+.5)*(top-b)
      pos.setXY(i,x,y)
      g.attributes.uv.setXY(i,x/1.86,y/1.86)
    }
    add(g,walls,0xf2e4d8)
  }
  function structuralPier(x) {
    box(pier,0xb9a396,x,2.7,.115,.59,5.4,.26)
    box(sill,0xada496,x,.155,.169,.674,.31,.34)
    box(sill,0x998575,x,.336,.154,.646,.062,.32)
    box(pier,0xc5b198,x,4.79,.165,.745,.28,.37)
    box(sill,0x968777,x,4.932,.21,.78,.089,.41)
  }

  // Splayed reveals and individually jointed radial bricks carry each
  // segmental opening. The glass is recessed behind the iron glazing bars.
  function arch(cx,r,spring,rise,cut=true) {
    const radius=(r*r+rise*rise)/(2*rise)
    const center=spring+rise-radius
    const halfAngle=Math.asin(r/radius)
    const point=(a,d=0)=>[cx+Math.sin(a)*(radius+d),center+Math.cos(a)*(radius+d)]
    const count=2*Math.floor(r/.083)+1
    for(let i=0;i<count;i++) {
      const lo=(i/count*2-1)*halfAngle, hi=((i+1)/count*2-1)*halfAngle
      const [x0,y0]=point(lo),[x1,y1]=point(hi)
      const [x2,y2]=point(hi,.245),[x3,y3]=point(lo,.245)
      if(cut) mesh(walls,0x998475,
        [x0,y0,0,x1,y1,0,x1,5.4,0,x0,5.4,0],
        [x0,y0,x1,y1,x1,5.4,x0,5.4].map(x=>x/1.86),[0,1,2,0,2,3])
      const z=.076+.012*rand(), u=rand(), q=rand()
      mesh(pier,0xf5c9ae,
        [x0,y0,z,x1,y1,z,x2,y2,z,x3,y3,z, x0,y0,-.20,x1,y1,-.20, x2,y2,0,x3,y3,0],
        [u,q,u,q+.063,u+.136,q+.063,u+.136,q,u-.137,q,u-.137,q+.063,u+.21,q+.063,u+.21,q],
        [0,1,2,0,2,3,4,5,1,4,1,0,3,2,6,3,6,7],.4+rand()*.62)
      const angle=Math.atan2(y1-y0,x1-x0)
      const span=Math.hypot(y1-y0,x1-x0)
      box(metal,iron,(x0+x1)/2,(y0+y1)/2-.021,-.123,span+.005,.05,.105,angle)
    }
    return x=>center+Math.sqrt(Math.max(0,radius*radius-(x-cx)**2))
  }
  function opening(x) {
    const radius=1.4, bottom=1.37, spring=4.15, rise=.48
    wallPatch(x-radius,x+radius,0,bottom)
    const top=arch(x,radius,spring,rise)
    for(const side of [-1,1]) {
      const at=x+radius*side
      box(pier,0xb6987d,at+side*.124,2.76,-.066,.25,2.82,.31)
      box(metal,iron,at-side*.028,2.76,-.114,.062,2.82,.14)
    }
    box(sill,0xcdbca5,x,1.299,.056,3.30,.145,.57)
    box(sill,0x99816f,x,1.198,.042,3.20,.063,.39)
    for(let i=-2;i<=2;i++) {
      const at=x+i*radius/3, h=top(at)-bottom
      box(metal,iron,at,bottom+h/2,-.107,i===0 ? .044 : .022,h,.088)
    }
    for(let i=0;i<=5;i++) {
      const y=bottom+(spring+rise-bottom)*i/6
      box(metal,iron,x,y,-.10,2.8,i===0||i===3 ? .05 : .026,.081)
    }
    const pane=new T.PlaneGeometry(2.8,spring+rise-bottom)
    pane.translate(x,(bottom+spring+rise)/2,-.19)
    add(pane,glass)
    for(const dir of [-1,1]) {
      const cx=x+dir*.69
      box(metal,rust,cx,2.993,-.048,.175,.094,.042)
      box(metal,iron,cx,2.91,-.016,.038,.169,.065,.17)
      for(let k=0;k<2;k++)box(metal,iron,cx+dir*.66,1.83+k*.82,-.045,.12,.09,.091)
    }
  }

  // The open cellar stairs retain the arched fanlight and strap hinges.
  function door(cx) {
    arch(cx,1.22,3.07,.37)
    const top=new T.PlaneGeometry(2.5,.46)
    top.translate(cx,3.24,-.175)
    add(top,glass,0xd2c4a2)
    for(let i=-2;i<=2;i++) box(metal,iron,cx+i*.382,3.23,-.10,.027,.39,.08)
    for(const side of [-1,1]) {
      box(pier,0xd0baa1,cx+side*1.348,1.53,.006,.28,3.06,.325)
      box(wood,0x654331,cx+side*1.075,1.33,-.027,.29,2.66,.37)
      box(wood,0x95643d,cx+side*1.159,1.33,.161,.074,2.66,.04)
      for(const y of [.215,1.365,2.49]) {
        box(metal,iron,cx+side*1.104,y,.197,.337,.088,.049)
        for(let i=0;i<3;i++)box(metal,rust,cx+side*(.965+.123*i),y,.226,.023,.022,.017)
      }
    }
    box(wood,0x73442e,cx,2.865,-.019,.41,2.49,.385,PI/2)
    box(sill,0x887968,cx,.002,.02,2.56,.012,.45)
    const plate=image(512,c=>{
      c.scale(1,4)
      c.fillStyle='#15271f';c.fillRect(0,0,512,128)
      c.strokeStyle='#d4b577';c.lineWidth=4;c.strokeRect(7,7,498,114)
      c.fillStyle='#fff1dd';c.textAlign='center';c.font='bold 68px Georgia,serif'
      c.fillText('BRASSERIE',256,87,470)
    })
    plate.colorSpace=T.SRGBColorSpace
    add(new T.PlaneGeometry(1.459,.339).translate(cx,2.865,.18),
      new T.MeshBasicMaterial({map:plate,toneMapped:false,vertexColors:true}),0xe2d3bc)
  }
  plane(-6,0,0,PI/2)
  wallPatch(-11,-8.8,0,wallHeight)
  opening(-7.4)
  wallPatch(-6,-1.7,0,wallHeight)
  opening(-.3)
  wallPatch(1.1,4,0,wallHeight)
  for(const x of [-9.93,-3.5,2.1]) structuralPier(x)
  plane(6,0,0,-PI/2)
  wallPatch(-4,4.78,0,wallHeight)
  door(6)
  wallPatch(7.22,11,0,wallHeight)
  for(const x of [-2.1,3.5,9.93]) structuralPier(x)
  for(const z of [-4,11]) {
    plane(0,0,z,z===-4?0:PI)
    if(z===11){
      wallPatch(-6,-1.633,0,wallHeight)
      wallPatch(1.633,6,0,wallHeight)
    }else wallPatch(-6,6,0,wallHeight)
    for(const x of [-5.71,-1.90,1.90,5.71]) structuralPier(x)
    for(const x of [-3.81,0,3.81]) {
      const passage=z===11&&x===0
      arch(x,1.633,3.86,.53,passage)
      for(const side of [-1,1])box(pier,0xab9284,x+side*1.687,1.932,.058,.106,3.86,.14)
      if(z===11&&!passage) {
        box(sill,0x191923,x,3.34,.024,1.10,.52,.069)
        for(let i=0;i<7;i++) box(metal,iron,x,3.14+i*.065,.083,1.14,.028,.069)
        for(const side of [-1,1])box(metal,iron,x+side*.523,3.34,.11,.06,.556,.078)
      }
    }
  }

  plane(0,0,0)
  // Cast iron uprights with flared capitals, wall ties and broad footings.
  for(const z of [-2.1,3.50,9.93]) {
    box(wood,0x975e3d,0,4.745,z,.34,11.4,.35,PI/2)
    for(const sign of [-1,1]) {
      const x=5.48*sign
      const profile=[[.28,.074],[.28,.20],[.21,.263],[.203,.49],[.22,.53],[.22,.59],[.168,.63],
        [.143,.74],[.107,4.016],[.15,4.078],[.15,4.16],[.121,4.175],[.175,4.343],[.277,4.424],[.278,4.48]]
      const col=new T.LatheGeometry(profile.map(([r,y])=>new T.Vector2(r,y)),18)
      col.translate(x,0,z)
      add(col,metal,0x48484a)
      box(metal,iron,x,.055,z,.65,.11,.614)
      box(metal,iron,x,4.501,z,.62,.134,.51)
      for(const dir of [-1,1])for(const side of [-1,1])
        box(metal,rust,x+.245*dir,.13,z+.242*side,.048,.041,.048)
      box(wood,0x875038,x-.603*sign,4.057,z,.19,1.52,.223,sign*PI/4)
      box(metal,iron,x-1.23*sign,4.737,z,.15,.386,.383)
    }
  }
  // Eight shallow brick jack arches spring from the iron flanges.
  const span=15/8
  for(let i=0;i<8;i++) {
    const z=-4+i*span
    const n=16, pos=[], uv=[], ids=[]
    for(let j=0;j<=n;j++) {
      const f=j/n, y=4.98+1.68*f*(1-f)
      pos.push(-6,y,z+span*f,6,y,z+span*f)
      uv.push(-6/1.86,f,6/1.86,f)
      const a=2*j
      if(j<n) ids.push(a,a+1,a+2,a+2,a+1,a+3)
    }
    mesh(vault,0xa88b6d,pos,uv,ids,.57)
    box(metal,iron,0,4.94,z,12,.095,.102)
    box(metal,iron,0,4.906,z,12,.043,.204)
  }
  // Worn paving continues underneath the rack, with a cast drain cover.
  const ground=new T.PlaneGeometry(12,15,48,60)
  ground.rotateX(-PI/2).translate(0,0,3.5)
  for(let i=0;i<ground.attributes.uv.count;i++) {
    const p=ground.attributes.position
    ground.attributes.uv.setXY(i,p.getX(i)/1.84,-p.getZ(i)/1.84)
  }
  add(ground,floorMat)
  box(metal,0x292320,0,.003,2.995,2.325,.006,.174)
  for(let i=-24;i<=24;i++)box(metal,0x867665,i*.047,.008,2.995,.027,.008,.166)
  for(const z of [2.909,3.081]) box(metal,iron,0,.008,z,2.358,.014,.018)

  for(const [mat,geos] of pieces) {
    const geo=mergeGeometries(geos)
    const part=new T.Mesh(geo,mat)
    part.receiveShadow=mat!==glass
    part.castShadow=mat!==glass&&mat!==floorMat
    root.add(part)
    geos.forEach(g=>g.dispose())
  }
  cobwebs(root,rand)
  return root
}
