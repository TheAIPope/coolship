import * as T from 'three'

// One texture for the orchard throughout the year. Red stores the bare branches,
// green the leaves and blue the flowers. The silhouette stays familiar in winter.
function orchard() {
  const image = document.createElement('canvas')
  image.width = 1024
  image.height = 512
  const g = image.getContext('2d')
  g.fillStyle = 'black'
  g.fillRect(0,0,1024,512)
  g.globalCompositeOperation = 'lighter'
  g.lineCap = 'round'
  g.strokeStyle = '#f00000'
  const rand = planted(1894)
  function branch(x, y, a, length, width, depth) {
    const x1=x+Math.sin(a)*length, y1=y-Math.cos(a)*length
    g.lineWidth=width
    g.beginPath()
    g.moveTo(x,y)
    g.quadraticCurveTo((x+x1)/2+(rand()-.5)*length*.23,(y+y1)/2,x1,y1)
    g.stroke()
    if(depth<2){
      for(let i=0;i<13;i++){
        const t=rand()
        const px=x+(x1-x)*t+(rand()-.5)*28, py=y+(y1-y)*t+(rand()-.5)*25
        g.fillStyle=i<2?'#0000ce':'#004500'
        g.beginPath()
        g.ellipse(px,py,2.1+rand()*2,1.2+rand()*1.5,rand()*Math.PI,0,Math.PI*2)
        g.fill()
      }
    }
    if(!depth)return
    for(const sign of [-1,1]){
      const angle=a*.76+sign*(.21+rand()*.68)
      branch(x1,y1,angle,length*(.52+rand()*.35),Math.max(.82,width*(.52+rand()*.22)),depth-1)
    }
  }
  for(const x of [78,327,579,880]){
    const lean=rand()-.5
    branch(x,490,lean*.55,113,14,7)
    branch(x+lean*43,397,lean+.32,92,9,6)
  }
  const map = new T.CanvasTexture(image)
  map.wrapS=T.RepeatWrapping
  return map
}

function planted(seed) {
  return () => (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
}

// The plane is the actual glass recessed in the arch. Only the window fragments
// need scenery, so no particle systems or landscape meshes run behind the walls.
function glazing(room) {
  const panes = room.children.find(mesh=>mesh.material.isMeshBasicMaterial)
  const uniforms={
    orchardMap:{value:orchard()}, outsideTime:{value:0},
    foliage:{value:new T.Color()}, daylight:{value:new T.Color()},
    // leaf cover, blossom, wind strength and contrast
    growth:{value:new T.Vector4()},
    // rain, snow, petals or autumn leaves
    drift:{value:new T.Vector3()}
  }
  const glass=panes.material
  glass.customProgramCacheKey=()=> 'orchard-glass'
  glass.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.vertexShader='varying vec3 pane;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      pane=(modelMatrix * vec4(position,1.)).xyz;`)
    shader.fragmentShader=`
      uniform sampler2D orchardMap;
      varying vec3 pane;
      uniform vec3 daylight, foliage, drift;
      uniform vec4 growth;
      uniform float outsideTime;

      // Lattice with a different offset per cell. Streaks are long in rain
      // and short, drifting and slow in the snow.
      float flurry(vec2 p,float t,float wet){
        p.x+=p.y*.13 + (1.-wet)*.21*sin(1.63*t+p.y);
        p.y+=t*mix(.54,3.9,wet);
        p*=mix(vec2(4.2,3.),vec2(8.,2.4),wet);
        vec2 id=floor(p);
        vec2 h=fract(id*vec2(.1031,.1137));
        h+=dot(h,h.yx+23.13);
        vec2 cell=fract(p)-.22-.56*fract(h*vec2(31.37,12.91));
        cell*=mix(vec2(1.,1.25),vec2(2.3,.32),wet);
        return 1.-smoothstep(.012,.092,length(cell));
      }
    `+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 direction=(pane.zy-cameraPosition.zy)/max(abs(cameraPosition.x-pane.x),.3);
      float t=outsideTime;
      vec2 nearPoint=pane.zy+direction*1.62;
      vec2 farPoint=pane.zy+direction*9.;
      float sway=sin(t*1.4+nearPoint.y*.68)+.4*sin(t*2.8+nearPoint.x);
      nearPoint.x+=growth.z*sway*smoothstep(.5,4.4,nearPoint.y);
      vec3 tree=texture2D(orchardMap,nearPoint/vec2(20.,10.)+vec2(.5,.05),.76).rgb;
      vec3 field=texture2D(orchardMap,farPoint/vec2(26.,11.)+vec2(.31,.05),1.75).rgb;
      float horizon=smoothstep(-1.,3.8,farPoint.y);
      vec3 view=daylight*mix(.61,1.23,horizon);
      view=mix(view,foliage,(field.r+field.g*growth.x)*.28);
      view=mix(view,vec3(.038,.057,.068),tree.r*.89);
      view=mix(view,foliage,tree.g*growth.x);
      view=mix(view,vec3(1.,.84,.81),tree.b*growth.y);

      float wet=step(.01,drift.x);
      if(dot(drift,vec3(1.))>0.){
        float light=flurry(pane.zy+direction*.38,t,wet);
        float shade=flurry(1.35*(pane.zy+direction*.94),t*1.35+5.,wet);
        view+=vec3(.53,.61,.66)*(light*.81+shade*.42)*(drift.x+drift.y);
        vec3 leaf=mix(foliage,vec3(1.,.81,.76),growth.y);
        view=mix(view,leaf,light*drift.z);
      }
      // Preserve the uneven film, scratches, grime and putty at the edges.
      // The entrance fanlight on the other wall sees the sky only.
      vec3 wash=pane.x<0. ? mix(daylight,view,growth.w) : daylight;
      diffuseColor.rgb*=wash*vec3(1.05,1.09,1.23);`)
  }
  return uniforms
}

// A window mask on the existing shadow-casting light. Its pattern falls across
// both the cooperage and the ironwork, so the highlights move with neither.
function sash(){
  const image=document.createElement('canvas')
  image.width=image.height=384
  const c=image.getContext('2d'),rand=planted(174)
  c.fillStyle='#393939'
  c.fillRect(0,0,384,384)
  c.translate(192,192)
  c.transform(1,-.15,.04,1,0,0)
  c.filter='blur(5px)'
  for(let x=-4;x<4;x++)for(let y=-4;y<4;y++){
    const v=Math.round(220+rand()*35)
    c.fillStyle='rgb('+[v,v,v]+')'
    c.fillRect(64*x+(x===0?1:-1),51*y,Math.abs(x+.5)<1?56:61,y===0?43:48)
  }
  return new T.CanvasTexture(image)
}

// Weather affects both transmitted light and the band of sunshine on the floor.
// The lamps stay lit as the sky turns. No moving light needs a new shadow map.
const conditions={
  //                  sun       sky       light rays wind clarity rain snow leaves
  'Clear frost':    [0xffecd1,0xe1eaff,  1,   1,  .013, .78, 0,   0,   0],
  'Soft snow':      [0xeeeafa,0xc4d8f7, .84, .42, .019, .64, 0,  1.2,  0],
  'North wind':     [0xffebcf,0xc2d6ea, .92, .69, .112, .87, 0,   0,   0],
  'First bloom':    [0xfff3df,0xf8f9dd, 1.1, 1.1, .042, .86, 0,   0, .89],
  'Gentle rain':    [0xeae9de,0xc2d9da, .89, .24, .073, .74, .78, 0,   0],
  'Morning mist':   [0xffeee0,0xe4e9d9, .98, .42, .014, .37, 0,   0,   0],
  'Golden sun':     [0xffe4b1,0xffedb5,1.24,1.48, .026, .83, 0,   0,   0],
  'Dry heat':       [0xffdda8,0xffe3ad,1.16,1.19, .01,  .59, 0,   0,   0],
  'Thunderclouds':  [0xd9e3f5,0xa8bdd6, .76, .12, .121, .85, 1,   0,   0],
  'Early frost':    [0xffe3bd,0xe0dfda,1.02, .92, .049, .82, 0,   0, .61],
  'Amber haze':     [0xffd099,0xffce97,1.12,1.22, .072, .72, 0,   0, .96],
  'Long rain':      [0xeae2d5,0xb9c9cf, .89, .19, .099, .71, .96, 0, .43]
}

export function cellarWeather(scene,room,returns,{sky,sun,spill,haze,rays,glow,motes,glows}) {
  const panes=glazing(room)
  const baskets=harvestBaskets(scene,returns)
  const flooring=fallenLeaves(scene)
  sun.map=sash()
  sun.position.set(-5.24,4.45,6.28)
  sun.target.position.set(-.85,1.89,.95)
  sun.angle=.77
  sun.penumbra=.65
  sky.groundColor.set(0x8c7774)
  scene.environmentIntensity=.22
  scene.fog.density=.039
  // The eye adapts to the light falling in through the windows. The lamps
  // are especially warm on a winter night, paler in the summer sun.
  for(const [i,[bulb,halo]] of glows.entries()){
    bulb.color.set(0xffad56)
    halo.material.color.set(0xff8b32)
    halo.scale.set(4.6,2.3,1)
    halo.userData.gain=i===2?.46:.64
    const lamp=halo.parent
    for(const part of lamp.children){
      if(part.geometry?.isBufferGeometry&&part.material?.isMeshBasicMaterial)
        part.material.color.set(0xffeaa9)
    }
  }
  // Size here includes the transparent feather of the sprite. Its bright
  // core is only one or two pixels. Vary the opacity so only a few motes
  // at a time catch the light as they drift through the room.
  const dust=planted(1900)
  const n=motes.geometry.attributes.position.count
  const tones=new T.BufferAttribute(new Float32Array(n*3),3)
  for(let i=0;i<n;i++){
    const t=.13+.87*dust()**2
    tones.setXYZ(i,t,t*.87,t*.66)
  }
  motes.geometry.setAttribute('color',tones)
  Object.assign(motes.material,{size:4.6,vertexColors:true,toneMapped:false})
  let previous
  function change(season,weather,offerName){
    baskets.show(offerName)
    const key=season+' '+weather
    if(key===previous)return
    previous=key
    const [beam,air,light,ray,wind,contrast,rain,snow,leaves]=conditions[weather]||
      conditions[['Clear frost','First bloom','Golden sun','Amber haze'][season]]
    const hour=new T.Color([0x6998d0,0x8cbcd2,0xe1c08f,0xaf98a8][season])
    const tint=new T.Color(air).lerp(hour,.86)
    sky.intensity=.47*(.55+.45*light)
    sky.color.copy(tint)
    scene.fog.color.set(0x263e56).lerp(tint,.09)
    sun.color.set(beam).lerp(tint,season===0?.91:.66)
    sun.intensity=129*light
    spill.color.copy(tint)
    spill.intensity=34*light
    haze.material.color.copy(tint)
    haze.material.opacity=.18+.11*ray
    glow.material.color.copy(tint)
    glow.material.opacity=.088*ray
    rays.material.color.copy(tint)
    rays.material.opacity=ray*1.12
    motes.material.opacity=.41+.23*ray
    panes.daylight.value.copy(tint)
    for(const [i,[bulb]] of glows.entries()){
      bulb.userData.watts=[10.5,13.4,10.9][i]*(1.18-.18*light)
      bulb.intensity=bulb.userData.watts
    }
    panes.foliage.value.set([0x8f8171,0x9eaa66,0x6d7439,0xc5782b][season])
    panes.growth.value.set([0,.61,.93,.73][season],season===1 ? .96 : 0,wind,contrast)
    panes.drift.value.set(rain,snow,leaves)
    flooring.visible=season===3
  }
  function tick(clock){
    panes.outsideTime.value=clock
    baskets.place()
  }
  return {change,tick}
}

// A shallow willow trug. Alternate each row over and under the stakes, with a
// rolled edge. The same trug is unpacked at the foot of the rack in Walk mode.
function willow(){
  const rand=planted(87), points=[], colors=[], faces=[]
  const steps=128, rows=16
  let ring=0
  function band(radius,y,wave,tint){
    for(let i=0;i<steps;i++){
      const theta=Math.PI*2*i/steps
      const bend=Math.cos(theta*16)*wave
      const r=radius+bend*.008
      const c=new T.Color(0xc79962).multiplyScalar(tint*(.8+rand()*.19+bend*.09))
      points.push(Math.cos(theta)*r,y,Math.sin(theta)*r)
      colors.push(c.r,c.g,c.b)
      if(ring){
        const a=ring*steps+i,b=ring*steps+(i+1)%steps
        faces.push(a-steps,a,b,b,b-steps,a-steps)
      }
    }
    ring++
  }
  for(let j=0;j<rows;j++){
    const r=.219+j*.0056, y=.019+j*.016
    const sign=j%2?1:-1
    band(r,y,0,.28)
    band(r+.005,y+.006,sign,.69+j*.028)
    band(r+.006,y+.012,sign,.84+j*.036)
  }
  band(.315,.278,0,.51)
  band(.321,.289,.29,1.08)
  band(.315,.301,.32,1.32)
  band(.294,.3,.31,1.23)
  band(.288,.285,0,.64)
  band(.273,.23,0,.38)
  band(.0001,.23,0,.16)
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  const basket=new T.Mesh(geo,new T.MeshPhongMaterial({vertexColors:true,specular:0x17130c}))
  basket.receiveShadow=true
  const shadow=new T.RingGeometry(.001,.51,24,3).rotateX(-Math.PI/2)
  const shades=[]
  for(let i=0;i<shadow.attributes.position.count;i++){
    const r=Math.hypot(shadow.attributes.position.getX(i),shadow.attributes.position.getZ(i))
    shades.push(.016,.01,.006,.9*(1-T.MathUtils.smoothstep(r,.145,.45)))
  }
  shadow.setAttribute('color',new T.Float32BufferAttribute(shades,4))
  const shade=new T.Mesh(shadow,new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false}))
  shade.position.y=.012
  basket.add(shade)
  return basket
}

function harvestBaskets(scene,returns){
  const types={
    'Sour cherries':[.025,0xa32227,0x5c1021,1],
    'Wild raspberries':[.021,0xb42948,0x731522,1.18],
    'Golden plums':[.042,0xf1b437,0xb47629,1.11],
    'Orchard pears':[.054,0xc7ac48,0xa1a235,1.52]
  }
  const trug=willow()
  trug.visible=false
  scene.add(trug)
  // A dimple around the cherry stem, an uneven shoulder and neck on the pear.
  const round=new T.SphereGeometry(1,9,7)
  const cherry=round.clone(), pear=round.clone()
  for(const shape of [cherry,pear]){
    const p=shape.attributes.position
    for(let i=0;i<p.count;i++){
      const x=p.getX(i), y=p.getY(i), z=p.getZ(i)
      if(shape===cherry) p.setY(i,y-Math.max(0,y)**12*.21)
      else{
        const waist=1-.41*T.MathUtils.smoothstep(y,-.36,.78)
        p.setXYZ(i,x*waist+.14*y,y,z*waist)
      }
    }
    shape.computeVertexNormals()
  }
  const fruit=new T.InstancedMesh(round,
    new T.MeshPhongMaterial({specular:0x63483a,shininess:44}),240)
  const stem=new T.InstancedMesh(new T.CylinderGeometry(.0016,.002,1,4),
    new T.MeshLambertMaterial({color:0x59562b}),240)
  trug.add(fruit,stem)
  const transform=new T.Object3D(), dye=new T.Color()
  let last, portrait
  function show(name){
    if(name===last)return
    last=name
    trug.visible=!!types[name]
    if(!trug.visible)return
    const rand=planted(159)
    const [r,lit,dark,height]=types[name]
    const a=new T.Color(lit), b=new T.Color(dark)
    const berries=name==='Wild raspberries'
    fruit.geometry=name==='Sour cherries'?cherry:name==='Orchard pears'?pear:round
    stem.visible=!berries
    fruit.material.shininess=berries?8:48
    fruit.material.specular.set(berries?0x170e0d:0x644d35)
    let n=0
    // Pack the top layer in staggered rows over a domed base.
    const count=Math.ceil(.29/r)
    for(let i=-count;i<=count;i++)for(let j=-count;j<=count;j++){
      const x=(i+(j%2)*.5)*r*1.93, z=j*r*1.69
      const d=x*x+z*z
      if(d>(.29-r*.71)**2) continue
      const size=r*(.93+rand()*.14)
      const y=.286+.058*(1-d/.08)+r*(rand()-.5)*.57
      transform.position.set(x,y,z)
      transform.rotation.set((rand()-.5)*.9,rand()*Math.PI,(rand()-.5)*.8)
      transform.scale.set(size,height*size,size*.97)
      transform.updateMatrix()
      fruit.setMatrixAt(n,transform.matrix)
      fruit.setColorAt(n,dye.copy(a).lerp(b,rand()))
      transform.translateY(size*height*(fruit.geometry===cherry ? 1.12 : 1.2))
      if(fruit.geometry===pear)transform.translateX(size*.14)
      transform.scale.set(1,size*.78,1)
      transform.updateMatrix()
      stem.setMatrixAt(n++,transform.matrix)
    }
    for(const instances of [fruit,stem]){
      instances.count=n
      instances.instanceMatrix.needsUpdate=true
      instances.computeBoundingSphere()
    }
    fruit.instanceColor.needsUpdate=true
  }
  function place(){
    if(portrait===returns.visible)return
    portrait=returns.visible
    if(portrait)trug.position.set(-.42,0,4.56)
    else trug.position.set(-3.71,0,2.08)
  }
  return {show,place}
}

// A few curled pear leaves have caught at the drain and under the door.
function fallenLeaves(scene){
  const rand=planted(19), xyz=[], colors=[], faces=[]
  for(const [x,z,n] of [[5.47,6.11,15],[3.36,4.61,7],[1.24,3.22,8],[-.84,2.87,6],[-3.63,1.85,9]]){
    for(let i=0;i<n;i++){
      const a=rand()*Math.PI*2, width=.026+rand()*.029, length=.105+rand()*.116
      const px=x+(rand()-.5)*1.03, pz=z+(rand()-.5)*1.22
      const start=xyz.length/3
      const dye=new T.Color([0xd88f27,0xb36521,0xa03c18,0xb17436,0x835724][i%5])
      for(let j=0;j<7;j++){
        const u=j/6, along=(u-.5)*length
        for(const side of [-1,0,1]){
          const cross=width*side*Math.sin(Math.PI*u)
          const lift=.018+Math.abs(cross)*(.16+.17*rand())+.034*u**4
          xyz.push(px+along*Math.cos(a)+cross*Math.sin(a),lift,pz+along*Math.sin(a)-cross*Math.cos(a))
          const c=dye.clone().multiplyScalar(side===0?.72:rand()*.34+.78)
          colors.push(c.r,c.g,c.b)
          if(j&&side!==-1){
            const k=start+j*3+side+1
            faces.push(k-4,k-1,k,k,k-3,k-4)
          }
        }
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geo.setIndex(faces)
  geo.computeVertexNormals()
  const leaves=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}))
  leaves.receiveShadow=true
  scene.add(leaves)
  return leaves
}
