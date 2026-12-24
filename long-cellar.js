import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {cooperage} from './foeders.js'

const pi=Math.PI
export const aisleView=()=>innerWidth<innerHeight
  ? [1.09,11.26,pi-.024,-.071]
  : [.55,11.36,pi-.07,-.076]

// This wing continues beyond the old brick arch, in the same world space.
// Light from the high windows is baked into vertex colours, with shallow
// reflections calculated from the actual viewing angle in the material.
export function longCellar(scene,invalidate){
  const gallery=new T.Group()
  gallery.name='The long cellar'
  scene.add(gallery)
  let seed=1876
  const rand=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const loader=new T.TextureLoader()
  function tex(file,onLoad=invalidate){
    const map=loader.load('materials/'+file+'.jpg',onLoad)
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=4
    return map
  }
  let loaded
  const oakReady=new Promise(resolve=>{loaded=resolve})
  const oak=tex('rough_wood',loaded), lime=tex('lime'), brick=tex('factory_brick')
  const stone=tex('paving')
  const light={value:new T.Color(1,1,1)}
  const lampZ=15.34,step=9.52
  function material(map,finish=''){
    const m=new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false,fog:false})
    m.customProgramCacheKey=()=>'aisle-'+finish
    m.onBeforeCompile=shader=>{
      shader.uniforms.skyTint=light
      shader.vertexShader='varying vec3 cellP; varying vec3 cellN;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          cellP=(instanceMatrix*vec4(position,1.)).xyz;
          cellN=mat3(instanceMatrix)*normal;
        #else
          cellP=position; cellN=normal;
        #endif
      `)
      shader.fragmentShader='varying vec3 cellP; varying vec3 cellN; uniform vec3 skyTint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        float value=dot(diffuseColor.rgb,vec3(.32,.56,.12));
        vec3 n=normalize(cellN);
        vec3 eye=normalize(cameraPosition-cellP);
        float along=cellP.z;
        float rake=pow(1.-clamp(dot(n,eye),0.,1.),3.);
        float side=sin(along*1.096+.6);
        float distanceFade=smoothstep(2.,36.,length(cameraPosition-cellP));
        float level=smoothstep(0.,2.85,cellP.y);
        float sweep=along-.49*cellP.x-.4*cellP.y;
        float w=fract((sweep-14.12)/5.72);
        float shaft=smoothstep(.04,.155,w)*(1.-smoothstep(.41,.55,w));
        float shade=.51+.68*shaft+.19*cos(.31*sweep+1.6);
        // A single evaluation for the nearest pendant, even at the far end
        // of the aisle. The enamel shade keeps most of its light below it.
        float lamp=${lampZ}+clamp(floor(.5+(along-${lampZ})/${step}),0.,2.)*${step};
        vec3 toLamp=vec3(.04,3.06,lamp)-cellP;
        float down=1.-smoothstep(-.07,.43,-toLamp.y);
        float lampGain=(.17+max(0.,dot(normalize(toLamp),n)))*
                       (.09+.91*down)/(1.+.32*dot(toLamp,toLamp));
        vec3 warmth=vec3(1.,.39,.115);
        ${finish==='floor'?`
          vec2 uv=cellP.xz;
          float fleck=texture2D(map,uv*.69+.09).g;
          float mottle=texture2D(map,uv*.107-.34).r;
          float grain=texture2D(map,uv*2.4).b;
          float patina=clamp(.46+2.6*fleck+2.*mottle+1.4*grain,.28,1.55);
          float wet=smoothstep(.078,.158,mottle+.33*fleck);
          diffuseColor.rgb=mix(vec3(value),diffuseColor.rgb,.24)*patina;
          float sky=pow(max(0.,-eye.z),8.)*(.61+.39*side);
          float sheen=(sky*.95+wet*.47)*rake*(.09+4.*fleck);
          diffuseColor.rgb+=vec3(.83,.86,.88)*sheen*.22;
          // Repeated shadows of the two stone pads and the hoops, softened
          // along the margins of the aisle. Keep the paving clear in the middle.
          float offset=mod(along-14.18+1.43-step(0.,-uv.x)*.12,2.86)-1.43;
          float foot=length(max(abs(vec2(abs(uv.x)-2.35,abs(offset)-.694))-vec2(.20,.21),0.));
          float dark=1.-smoothstep(.0,.39,foot);
          float runoff=length(vec2((abs(uv.x)-1.81)*.64,offset));
          float spill=1.-smoothstep(.07,.45,runoff+fleck-.13);
          float row=smoothstep(12.15,12.99,along)*(1.-smoothstep(35.12,35.92,along));
          diffuseColor.rgb*=1.-row*(.56*smoothstep(1.35,2.14,abs(uv.x))+.33*dark+.44*spill);
          diffuseColor.rgb*=1.-.54*(1.-smoothstep(.00,.085,foot))*row;
          float pail=min(length(uv-vec2(1.80,14.18)),min(length(uv-vec2(-1.76,22.88)),length(uv-vec2(1.85,31.34))));
          diffuseColor.rgb*=.20+.8*smoothstep(.087,.31,pail);
          diffuseColor.rgb*=1.04+.36*shaft+.41*smoothstep(16.,36.,along);
          // The old return crates at the threshold sit directly on the paving.
          float stack=length(max(abs(vec2(abs(uv.x)-1.97,along-37.28))-vec2(.99,.29),0.));
          diffuseColor.rgb*=.26+.74*smoothstep(.0,.19,stack);
          vec2 q=uv-(cameraPosition.xz-uv)*(3.06/max(cameraPosition.y,.4));
          q.x=(q.x-.04)*3.;
          q.y-=${lampZ}+clamp(floor(.5+(q.y-${lampZ})/${step}),0.,2.)*${step};
          q+=vec2(fleck-.1,grain-.09)*3.9;
          diffuseColor.rgb+=warmth*(wet*.45+.082)/(1.+dot(q,q)*1.8);
        `:finish==='wall'?`
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(value),.74);
          diffuseColor.rgb*=.75+texture2D(map,vMapUv*.41+.23).r*1.05;
        `:finish==='iron'?`
          float grain=texture2D(map,vMapUv*4.).r;
          vec3 reflected=reflect(-eye,n);
          float ref=pow(max(dot(reflected,normalize(vec3(-.48,.81,.28))),0.),14.);
          float scratch=.37+1.92*grain;
          float highlight=smoothstep(.52,.98,reflected.y)+smoothstep(.86,.998,abs(reflected.z));
          diffuseColor.rgb=vec3(.035+.34*value+.26*grain);
          diffuseColor.rgb+=vec3(.90,.93,1.)*(ref*.85+rake*.18+highlight*.93)*scratch;
        `:finish==='glass'?`
          vec3 r=reflect(-eye,n);
          float band=smoothstep(.77,.995,abs(r.x))*(1.-smoothstep(.49,.61,r.y));
          float bars=smoothstep(.021,.11,abs(fract(r.z*5.)-.5));
          float glint=pow(max(0.,dot(r,normalize(vec3(-.56,.77,-.49)))),28.);
          float rim=pow(max(0.,1.-abs(dot(n,eye))),2.);
          diffuseColor.rgb=vec3(.15+.36*rim+max(0.,n.y)*.35);
          #include <color_fragment>
          diffuseColor.rgb+=vec3(.78,.81,.83)*(.23*glint+.16*band*bars+.095*rim);
        `:finish==='wood'?`
          diffuseColor.rgb=mix(vec3(value),diffuseColor.rgb,.60);
          diffuseColor.rgb*=.68+1.25*texture2D(map,vMapUv*.327).r;
        `:finish==='heads'?`
          diffuseColor.rgb=mix(vec3(value),diffuseColor.rgb,.76);
          diffuseColor.rgb*=.57+.57*level+.2*shaft;
          diffuseColor.rgb+=rake*vec3(.11,.129,.16)*(.14+value*1.6);
        `:''}
        ${finish==='glass'?'':'#include <color_fragment>'}
        vec3 skylight=skyTint*mix(vec3(.36,.58,.97),vec3(.59,.74,1.),level)*shade;
        diffuseColor.rgb*=skylight+warmth*(lampGain*${finish==='floor'?'1.83':'3.06'});
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.24,.37,.53),distanceFade*.13);
      `)
    }
    return m
  }
  const wood=material(oak,'wood'),wall=material(lime,'wall'),iron=material(lime,'iron')
  const paving=material(stone,'floor'),masonry=material(brick,'wall')
  const sun=new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false})
  const pieces=new Map()
  const colour=new T.Color(),p=new T.Vector3(),n=new T.Vector3(),origin=new T.Matrix4()
  const local=(x=0,y=0,z=0,a=0)=>origin.makeRotationY(a).setPosition(x,y,z)
  function add(g,m,tint,k=1,shade){
    g.applyMatrix4(origin)
    if(!g.index)throw Error('Expected indexed gallery geometry')
    const {position,normal}=g.attributes
    const cols=new Float32Array(position.count*3)
    const c=colour.set(tint).multiplyScalar(k)
    for(let j=0;j<position.count;j++){
      p.fromBufferAttribute(position,j)
      n.fromBufferAttribute(normal,j)
      const {x,y,z}=p
      const bay=.5+.5*Math.cos((z-14.06)*1.095)
      const direct=Math.max(0,n.x*.77+n.y*.53-n.z*.31)
      let lum=(.39+.62*bay+.63*T.MathUtils.smoothstep(z,30,37))*(.68+.36*n.y+.68*direct)
      lum*=.28+.72*T.MathUtils.smoothstep(y,0,1.14)
      if(m===paving)lum=1
      else if(m===sun)lum=1
      else if(Math.abs(x)>2.15&&y<3.3&&z>12.8&&z<35.5)lum*=1-.86*T.MathUtils.smoothstep(Math.abs(x),2.15,4.25)
      if(shade)lum*=shade(p,n,bay)
      const q=j*3
      cols[q]=c.r*lum
      cols[q+1]=c.g*lum
      cols[q+2]=c.b*lum
    }
    g.setAttribute('color',new T.BufferAttribute(cols,3))
    if(!pieces.has(m))pieces.set(m,[])
    pieces.get(m).push(g)
  }
  function box(m,col,x,y,z,w,h,d,k=1,roll=0,scale=1){
    const g=new T.BoxGeometry(w,h,d)
    const a=g.attributes.uv
    const u=rand(),v=rand()
    for(let i=0;i<a.count;i++){
      const face=i>>3
      let tx=(face===0?d:w)*a.getX(i)/scale, ty=(face===1?d:h)*a.getY(i)/scale
      if(m===wood&&(face===0?d:w)>(face===1?d:h))[tx,ty]=[ty,tx]
      a.setXY(i,tx+u,ty+v)
    }
    g.rotateZ(roll).translate(x,y,z)
    add(g,m,col,k)
  }
  function rod(m,col,x,y,z,r,h,axis='y',k=1,sides=10){
    const g=new T.CylinderGeometry(r,r,h,sides)
    if(axis==='x')g.rotateZ(pi/2)
    if(axis==='z')g.rotateX(pi/2)
    add(g.translate(x,y,z),m,col,k)
  }
  function patch(m,col,x,y,z,w,h,rx,ry,scale=2,k=1,shade){
    const g=new T.PlaneGeometry(w,h,Math.ceil(w*3.3),Math.ceil(h*3.3))
    const a=g.attributes.uv
    for(let i=0;i<a.count;i++)a.setXY(i,a.getX(i)*w/scale,a.getY(i)*h/scale)
    add(g.rotateX(rx).rotateY(ry).translate(x,y,z),m,col,k,shade)
  }
  const dark=0x555556, brown=0x9e7a59
  // Large flags with old repairs, a central traffic path and individual
  // contact shadows where each load reaches the ground.
  const stain=(p,n,bay)=>{
    const dist=Math.abs(p.x)
    const pool=.5+.5*Math.cos((p.z-14.24)*2*pi/2.86)
    const edge=T.MathUtils.smoothstep(dist,1.24,2.58)
    const bounce=T.MathUtils.smoothstep(p.z,29,38)
    const window=Math.exp(-Math.pow((p.z-13.6-.51*p.x)%5.72-2.1,2)*.74)
    return (.87+.41*bay+.89*bounce+.5*window)*(1-edge*(.83+.11*pool))
        *(.44+.56*T.MathUtils.smoothstep(p.z,11,12.95))
        *(.24+.76*T.MathUtils.smoothstep(38-p.z,0,1.75))
  }
  patch(paving,0xfff9f2,0,0,24.5,10,27,-pi/2,0,5,2.34,stain)
  for(let i=0;i<13;i++){
    const z=11.025+i*2.14
    box(iron,0x948a77,0,.001,z,9,.002,.006,.6)
    box(wall,0xab9e8e,0,.001,z+.009,9,.002,.009,2.1)
    for(let j=0;j<3;j++)box(iron,0x89705b,-2.85+j*2.6+(i%2)*.85,.001,z+1.07,.006,.002,2.14,.62)
  }
  for(const z of [11.6,24.26,35.91]){
    box(iron,0x211a13,0,.004,z,4.18,.008,.123)
    for(let j=-40;j<=40;j++)box(iron,0x766e63,j*.05,.008,z,.032,.009,.123,2)
    for(const a of [-1,1])box(iron,0x887564,0,.009,z+.067*a,4.21,.011,.017,1.5)
  }

  // Whitewashed brick, heavy lintels and low vaults between cross beams.
  const base=0x514237
  for(const s of [-1,1]){
    patch(masonry,0xb8a28e,s*4.98,1.7,24.5,27,3.4,0,-s*pi/2,1.86,.58)
    box(wall,0xbbb5a9,s*4.95,3.73,24.5,.2,.74,27)
    box(wall,0xc6b8a0,s*3.38,2.01,11.12,3.44,4.02,.21,1.3)
    box(wood,0x604d3f,s*1.606,2.0,11.17,.158,4,.26)
  }
  box(wood,0x6f5946,0,4.12,11.2,10.04,.35,.26)
  for(let i=0;i<10;i++){
    const start=11+i*2.7
    const vault=new T.PlaneGeometry(10,2.7,22,16).rotateX(pi/2)
    const p=vault.attributes.position
    for(let j=0;j<p.count;j++){
      const f=p.getZ(j)/2.7+.5
      p.setY(j,4.12+1.12*f*(1-f))
      vault.attributes.uv.setXY(j,p.getX(j)*.41,f)
    }
    vault.computeVertexNormals()
    add(vault.translate(0,0,start+1.35),wall,0xf4e9d5,3.84)
    box(iron,dark,0,4.065,start,10,.156,.074,1.16)
    box(iron,0x795c44,0,3.974,start,10,.038,.178,1.5)
  }
  for(const s of [-1,1]){
    box(wood,0xb79a76,s*1.99,3.737,24.5,.22,.417,27,1.36)
    for(let j=0;j<4;j++){
      const z=12.65+5.72*j
      const x=s*2.24
      box(wall,0xe5dccb,x,1.713,z,.257,3.426,.237,2.88)
      box(iron,0x695641,x,.172,z,.314,.344,.293)
      box(iron,dark,x,3.39,z,.322,.16,.32)
      box(wood,0x8c7150,x,3.543,z,.86,.139,.23,1.5)
      // Glazing along the window wall, looking across the tops of the tuns.
      const zz=z+1.41
      box(sun,0xbfd9fa,s*4.78,3.727,zz,.032,.648,3.12,s<0?1.1:.64)
      for(let k=-3;k<=3;k++)box(iron,dark,s*4.74,3.737,zz+k*.52,.09,.687,.038)
      box(iron,dark,s*4.74,3.706,zz,.09,.027,3.12)
    }
  }
  // Match the enamel pendant lamps over the family rack. The iron shades,
  // flex and bulbs are part of the existing aisle geometry batches.
  const veil=document.createElement('canvas')
  veil.width=veil.height=96
  const brush=veil.getContext('2d')
  const halo=brush.createRadialGradient(48,48,0,48,48,48)
  for(const [r,a] of [[0,.89],[.1,.49],[.26,.17],[.58,.058],[1,0]])
    halo.addColorStop(r,'rgba(255,255,255,'+a+')')
  brush.fillStyle=halo
  brush.fillRect(0,0,96,96)
  const flare=new T.SpriteMaterial({map:new T.CanvasTexture(veil),color:0xff9f45,
    depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
  for(let i=0;i<3;i++){
    const z=lampZ+i*step,x=.04
    rod(iron,0x40362a,x,3.831,z,.011,1.2)
    rod(iron,0xb57943,x,3.32,z,.064,.19,'y',1.74)
    const shade=[[.062,.19],[.12,.146],[.28,.095],[.284,.076],[.27,.072],[.078,.142],[.062,.19]]
    add(new T.LatheGeometry(shade.map(p=>new T.Vector2(...p)),20).translate(x,3.06,z),iron,0x574233)
    add(new T.SphereGeometry(.093,12,9).scale(1,1.26,1).translate(x,3.06,z),sun,0xffe6a6)
    const bloom=new T.Sprite(flare)
    bloom.position.set(x,3.04,z)
    bloom.scale.set(2.02,1.94,1)
    gallery.add(bloom)
  }
  // Old pipes run across the rack. Slender hangers, collars and wall plates.
  for(const [j,z] of [16.19,27.73,35.77].entries()){
    for(const side of [-1,1]){
      const y=3.535+.118*side
      const col=j===2?0x8b7e60:0x555953
      rod(iron,col,0,y,z,.055,9.75,'x',1.32,12)
      for(const x of [-2.52,-1.25,1.31,3.37])rod(iron,col,x,y,z,.076,.089,'x',1.44,12)
    }
    for(const x of [-1.25,1.31])rod(iron,dark,x,3.88,z,.014,.85)
  }
  // Iron rings for the cooper's hoist.
  for(const [x,z] of [[.51,19.1],[-1.26,32.6]]){
    box(iron,0x53493c,x,3.94,z,.31,.134,.264)
    rod(iron,dark,x,3.83,z,.039,.23)
    add(new T.TorusGeometry(.129,.021,6,24).rotateY(.46).translate(x,3.62,z),iron,dark,1.35)
  }
  // The return yard and the bottle room share a load-bearing cellar wall.
  // Cut the opening through both faces, continuing the curved lintel beneath.
  const plaster=p=>.53+.62*T.MathUtils.smoothstep(p.y,1.14,2.83)
  for(const side of [-1,1]){
    patch(wall,0xf9f3e9,2.95*side,2.21,37.81,4.1,4.42,0,pi,2.51,3.06,plaster)
    patch(masonry,0xf2c692,2.95*side,2.21,38,4.1,4.42,0,0,1.86,2.48,plaster)
    box(wall,base,2.95*side,.62,37.746,4.1,1.24,.126)
    box(wood,brown,side*.984,1.177,37.9,.178,2.354,.298,1.45)
    box(wall,0x95785e,side*1.012,.16,37.88,.245,.32,.35)
    box(wall,0xc6b197,side*1.012,2.317,37.88,.245,.085,.35)
  }
  const rise=x=>2.69-.34*(x/.9)**2
  for(const side of [-1,0,1]){
    const g=new T.PlaneGeometry(1.8,1,20,side?7:1)
    const {position:p,uv}=g.attributes
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),t=uv.getY(i),h=rise(x)
      const y=side?h+(4.42-h)*t:h
      const z=side?side===1?38:37.81:37.81+.19*t
      p.setXYZ(i,x,y,z)
      uv.setXY(i,x*.54,side?y*.54:z)
    }
    if(side===-1){
      const a=g.index.array
      for(let i=0;i<a.length;i+=3)[a[i+1],a[i+2]]=[a[i+2],a[i+1]]
    }
    g.computeVertexNormals()
    add(g,side===-1?wall:masonry,side===-1?0xf9f3e9:0xf2c692,side===-1?3.06:2.48,plaster)
  }
  for(let j=0;j<15;j++){
    const x=(j-7)*.126
    const angle=Math.atan(-.68*x/.81)
    const ht=j===7?.23:.15
    box(wall,j===7?0xf2deb1:0xb6a286,x-.063*Math.sin(angle),rise(x)+.059,37.895,
      .123/Math.cos(angle),ht,.321,1.4,angle)
  }
  box(wall,0xb4a088,0,.009,37.87,1.796,.018,.34,2.19)
  // Two narrow, open plank doors, folded back into the bottle room.
  for(const side of [-1,1]){
    const x=side*1.44
    for(let i=-3;i<=3;i++)box(wood,i%3?0xa17044:0x885c40,x+i*.126,1.19,38.083,.124,2.298,.065,1.99)
    for(const y of [.27,1.976]){
      box(iron,0x392e26,x,y,38.125,.826,.066,.028)
      for(let j=-1;j<=1;j++)rod(iron,0x7c6750,x+.312*j,y,38.148,.016,.03,'z',.94,6)
      rod(iron,dark,side*1.019,y,38.114,.027,.22)
    }
    rod(iron,0xba8d54,x+.324*side,1.022,38.141,.041,.07,'z',2.32)
    add(new T.TorusGeometry(.064,.009,6,16).translate(x+.324*side,.96,38.169),iron,0x917045,2)
    // Small frosted panes face the aisle. The bottle room is lined in brick.
    const win=2.28*side
    box(sun,0xbfd9fa,win,3.31,37.761,2.13,1.16,.08,1.14)
    for(let j=-3;j<=3;j++)box(iron,dark,win+j*.355,3.31,37.69,.041,1.197,.079)
    for(const j of [-1,0,1])box(iron,dark,win,3.31+j*.581,37.68,2.14,.036,.076)
    box(wall,0xe4deca,win,2.672,37.648,2.29,.114,.361)
  }

  // Cut enamel and worn stencilled crate plates share the same atlas.
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=768
  const ctx=canvas.getContext('2d')
  for(const [i,legend] of ['CAVE AUX BOUTEILLES','CAVE AUX FÛTS','DE SMET'].entries()){
    ctx.save()
    ctx.translate(0,256*i)
    const stencil=i===2
    ctx.fillStyle=stencil?'#b48f61':'#16302c'
    ctx.fillRect(0,0,1024,256)
    ctx.strokeStyle=stencil?'#392215':'#d8b986'
    ctx.lineWidth=6
    ctx.strokeRect(12,13,1000,230)
    ctx.fillStyle=stencil?'#432918':'#ffeac0'
    ctx.textAlign='center'
    ctx.font=stencil?'bold 150px Georgia,serif':'bold 124px Georgia,serif'
    ctx.fillText(legend,512,174,893)
    for(const x of [43,981])for(const y of [43,213]){
      ctx.fillStyle='#110f0b'
      ctx.beginPath();ctx.arc(x,y,9,0,2*pi);ctx.fill()
      ctx.fillStyle='#cbad88'
      ctx.beginPath();ctx.arc(x-1,y-1,5,0,2*pi);ctx.fill()
    }
    for(let d=0;d<6000;d++){
      ctx.fillStyle=rand()<.2?'#fff4c429':'#2e170932'
      ctx.fillRect(rand()*1024,rand()*256,rand()**6*14+1,rand()**4*3+.5)
    }
    ctx.restore()
  }
  const decal=new T.CanvasTexture(canvas)
  decal.anisotropy=4
  decal.colorSpace=T.SRGBColorSpace
  const plate=new T.MeshBasicMaterial({map:decal,vertexColors:true,toneMapped:false,fog:false})
  function sign(i,w,h,y,z){
    const g=new T.PlaneGeometry(w,h).rotateY(i===1?0:pi)
    const uv=g.attributes.uv
    for(let j=0;j<4;j++)uv.setY(j,(2.01-i+.98*uv.getY(j))/3)
    add(g.translate(0,y,z),plate,0xffffff,i===0?.76:i===1?.51:.79)
  }
  box(wood,brown,0,3.192,37.737,2.201,.469,.11)
  sign(0,2.16,.434,3.192,37.678)
  box(wood,brown,0,3.192,38.044,1.768,.463,.08)
  sign(1,1.73,.431,3.192,38.09)

  // Real open-sided crates. Each rail, nail and upright is batched with the
  // larger structure. Glass uses one instanced silhouette for all returns.
  const bottles=[]
  const glass=material(null,'glass')
  glass.vertexColors=false
  for(const s of [-1,1])for(let j=0;j<2;j++){
    const height=j?1+(s===-1?1:0):s===1?2:3
    for(let tier=0;tier<height;tier++){
      local(s*(1.478+j*1.054),.413*tier,37.274-.081*j,(rand()-.5)*.16)
      const tint=[0xc49060,0x987c64,0xac754a,0xe8c290][Math.floor(rand()*4)]
      const bright=1.92-.27*tier
      // The uppermost carrier is a shallow tray. Its side handles rise
      // above the two front rails so the necks and shoulders stay visible.
      const tray=tier===height-1
      const rails=tray?[.077,.194]:[.09,.231,.372]
      for(let n=-1;n<2;n++)box(wood,tint,0,.019,n*.176,.912,.038,.172,bright)
      for(const side of [-1,1]){
        for(const edge of [-1,1]){
          box(wood,tint,side*.419,tray?.168:.225,edge*.223,.074,tray?.26:.376,.074,bright)
          for(const y of rails)rod(iron,dark,side*.419,y,edge*.293,.007,.009,'z',1,7)
        }
        if(tray)box(wood,tint,side*.466,.276,0,.02,.052,.517,bright)
        for(const y of rails){
          box(wood,tint,0,y,side*.276,.938,.082,.032,bright,(rand()-.5)*.003)
          box(wood,tint,side*.466,y,0,.02,.082,.517,bright)
        }
      }
      if(!j||tier===0)sign(2,.329,.074,rails[1],-.295)
      // Empty positions show the dividers, the base boards and the opposite rail.
      for(let k=-2;k<=2;k++)box(wood,0x895c31,k*.115,.125,0,.009,.174,.381,1.03)
      for(let i=0;i<6;i++)for(let k=-1;k<=1;k++){
        if(rand()<(tier===height-1?.19:.04))continue
        const x=(i-2.5)*.115+(rand()-.5)*.005,z=k*.119+(rand()-.5)*.014
        const y=.038
        const scale=.918+rand()*.105
        const matrix=origin.clone().multiply(new T.Matrix4().makeScale(1,scale,1).setPosition(x,y,z))
        const col=[0x37561d,0x64592a,0x142e1c,0x263c21,0x45270f][Math.floor(rand()*5)]
        bottles.push({matrix,col})
        if(rand()<.24)rod(wood,0xdab587,x,y+.354*scale,z,.014,.026,'y',2.15)
      }
    }
  }
  local()
  const profile=[[0,.002],[.039,.002],[.046,.01],[.047,.17],[.044,.205],[.036,.223],
    [.025,.243],[.018,.26],[.015,.32],[.021,.326],[.021,.336],[.019,.339],[.019,.35],
    [.013,.35],[.013,.326],[0,.326]]
  const vessel=new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),12)
  const lot=new T.InstancedMesh(vessel,glass,bottles.length)
  for(const [index,b] of bottles.entries()){
    lot.setMatrixAt(index,b.matrix)
    lot.setColorAt(index,new T.Color(b.col))
  }
  // From the other end of the aisle a return bottle is only a few pixels
  // across. Keep its full height, foot and lip, and reuse every placement.
  const distantProfile=[[0,.002],[.047,.01],[.047,.205],[.018,.26],[.015,.32],[.021,.326],[.019,.35],[0,.35]]
  const distant=new T.InstancedMesh(new T.LatheGeometry(distantProfile.map(p=>new T.Vector2(...p)),8),glass,bottles.length)
  distant.instanceMatrix=lot.instanceMatrix
  distant.instanceColor=lot.instanceColor
  const returns=new T.LOD()
  returns.position.set(0,.63,37.24)
  for(const mesh of [lot,distant])mesh.position.copy(returns.position).negate()
  returns.addLevel(lot,0)
  returns.addLevel(distant,11,.1)
  gallery.add(returns)
  cooperage({wood,wall,iron,oak,oakReady,add,box,rod,local,material,rand,invalidate})
  // Three battered drip pails sit under the taps.
  for(const [x,z,scale] of [[1.80,14.18,1.02],[-1.76,22.88,.89],[1.85,31.34,.82]]){
    local(x,0,z,rand()*pi)
    const tin=0xb6b4a9,h=.33*scale
    const shape=[[.121,.018],[.165,h],[.154,h],[.115,.031],[0,.031]]
    add(new T.LatheGeometry(shape.map(([r,y])=>new T.Vector2(r,y)),28),iron,tin,2.8)
    rod(iron,0x22190e,0,.076,0,.124,.03,'y',.44,24)
    for(const [r,y] of [[.125,.022],[.16,h-.037],[.166,h]])
      add(new T.TorusGeometry(r,.009,6,24).rotateX(pi/2).translate(0,y,0),iron,tin,4.8)
    const handle=new T.TorusGeometry(.166,.006,6,24,pi)
    add(handle.rotateX(2.38).translate(0,h-.044,0),iron,tin,2.8)
  }
  local()
  // A sphere around a 27 m aisle reaches deep into the next room. Use
  // tight bounds for the static architecture and batch the heavy hoops
  // and staves by bay so turning to read a head skips the other bays.
  const bounds=new T.Box3()
  function intersectsFrustum(frustum){
    return frustum.intersectsBox(bounds.copy(this.geometry.boundingBox).applyMatrix4(this.matrixWorld))
  }
  function mount(list,m){
    const mesh=new T.Mesh(mergeGeometries(list),m)
    mesh.geometry.computeBoundingBox()
    mesh.intersectsFrustum=intersectsFrustum
    gallery.add(mesh)
    for(const g of list)g.dispose()
  }
  for(const [m,list] of pieces){
    if(m===wood||m===iron){
      const bays=[[],[],[]]
      for(const g of list){
        bounds.setFromBufferAttribute(g.attributes.position)
        const z=(bounds.min.z+bounds.max.z)*.5
        bays[z<21.4?0:z<29.9?1:2].push(g)
      }
      for(const bay of bays)if(bay.length)mount(bay,m)
    }else mount(list,m)
  }
  return {gallery,light}
}
