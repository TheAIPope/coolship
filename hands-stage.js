// The mixing table. The room supplies every tick of a pour. No animation
// loop survives it. Keep one copy of the labels and the oak for both paths.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {PI,sin,cos,min,max}=Math
const tau=2*PI,W=1080,S=384
const centre=i=>(i+.5)*W/3
const sampleX=.81,sampleY=.814
const clamp=(v,a=0,b=1)=>max(a,min(v,b))
const ease=t=>.5-.5*cos(PI*clamp(t))
function surface(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')
}
function tones(g,...ink){
  ink.forEach((v,i)=>g.addColorStop(i/(ink.length-1),v))
  return g
}
function box(c,x,y,w,h,ink){
  c.fillStyle=ink;c.fillRect(x,y,w,h)
}
function disk(c,x,y,r,ink,h=r){
  c.beginPath();c.ellipse(x,y,r,h,0,0,tau);c.fillStyle=ink;c.fill()
}
function ring(c,x,y,r,ink,w,a=0,b=tau){
  c.beginPath();c.arc(x,y,r,a,b);c.strokeStyle=ink;c.lineWidth=w;c.stroke()
}
function glow(c,x,y,r,...colors){
  box(c,x-r,y-r,r*2,r*2,tones(c.createRadialGradient(x,y,0,x,y,r),...colors))
}
function plank(c,x,y,w,h,wood,stain){
  box(c,x,y,w,h,'#714322')
  if(wood.naturalWidth){
    c.save();c.translate(x,y+h);c.rotate(-PI/2)
    c.drawImage(wood,0,0,h,w)
    c.restore()
  }
  box(c,x,y,w,h,stain)
  box(c,x,y,w,3,'#ffdf8b73')
  box(c,x,y+h-3,w,4,'#130804a8')
}
function bench(c,wood,h,r,service,trial){
  const cy=.24*h,beam=cy+r
  const wash=(y,hh,...inks)=>box(c,0,y,W,hh,tones(c.createLinearGradient(0,y,0,y+hh),...inks))
  box(c,0,0,W,h,'#28170e')
  // The shelf under an old double row of casks.
  plank(c,0,0,W,.55*h,wood,'#1c0904dc')
  for(const x of [0,360,720,1080]){
    plank(c,x-24,0,48,.56*h,wood,'#250d079c')
    box(c,x-26,0,7,.56*h,'#13060477')
    disk(c,x,23,8,'#120804')
    disk(c,x,21,6,'#a16d44')
  }
  for(let i=0;i<3;i++){
    const x=centre(i)
    glow(c,x,cy,r*1.48,'#080201','#080201fd','#100501ee','#12090500')
    c.save();c.translate(x,cy);c.scale(r/150,r/150)
    for(const side of [-1,1]){
      c.save();c.rotate(-.51*side)
      plank(c,-36,145,72,32,wood,'#452211a8')
      disk(c,11,162,6,'#170906');disk(c,11,160,4,'#bb7c43')
      c.restore()
    }
    // Contact shadow under the rolled lip.
    disk(c,0,3,154,'#0d0803')
    ring(c,-2,0,151,'#ebc47d73',3,3.08,4.44)
    c.restore()
  }
  plank(c,0,beam,W,.58*h-beam,wood,'#3d1b0fc2')
  wash(beam,.58*h-beam,'#1f0d06ba','#19070540','#130803ce')
  for(const x of [54,311,410,671,770,1028]){
    disk(c,x,beam+14,7,'#0a0604')
    disk(c,x,beam+12,6,'#956743')
    disk(c,x-1,beam+10,3,'#ffce88')
  }
  plank(c,0,.55*h,W,.45*h,wood,'#61200695')
  for(const f of [.656,.779,.919]){
    wash(h*f-4,8,'#3d180508','#190602d7','#ffc1894f')
    for(const x of [85,991])disk(c,x,h*f-12,4.5,'#311605',2.8)
  }
  wash(.55*h,.45*h,'#0a0301fb','#3e16047c','#c17e303a','#20100737','#140804c7')
  c.save();c.translate(0,.55*h);c.transform(1,0,-.71,1,0,0)
  for(let i=0;i<4;i++)box(c,235+i*94,0,79,.42*h,tones(c.createLinearGradient(0,0,0,.42*h),'#fffada00','#ffd87827','#ffdf9212','#fff7e200'))
  c.restore()
  for(const [x,y,r] of [[102,.88,83],[826,.722,71],[284,.7,68],[973,.809,55]]){
    c.save();c.translate(x,h*y);c.scale(1,.32)
    ring(c,0,4,r,'#4218058c',7,1,5.7)
    ring(c,0,0,r,'#ffd78d51',5,1,5.7)
    c.restore()
  }
  for(let i=0;i<60;i++){
    const x=125+i*13+87*sin(i*2),y=(.75+.08*cos(i*31)+.024*sin(i*7))*h
    disk(c,x,y,3.9,'#230f0481',2.4);disk(c,x-1,y-2,2.2,'#ffe19299',1.5)
  }
  glow(c,450,cy,780,'#ffd99609','#ffbc5211','#0c0504a7','#090405fa')
  const shadows=service?[[.325,.52],[.5,.5],[.675,.5]]:[[.5,1]]
  if(trial)shadows.push([sampleX,.5,sampleY+.003])
  for(const [x,k,y=.911] of shadows){
    c.save();c.translate(W*x,h*y);c.scale(k*h/735,h/735*.222)
    glow(c,65,-5,221,'#080301ea','#150903da','#0a040800')
    glow(c,0,0,142,'#090403','#090405fb','#13050300')
    glow(c,35,36,118,'#ffb936ac','#ffb3224a','#ff883400')
    c.restore()
  }
}
function labels(c,heads){
  for(let i=0;i<3;i++){
    c.save();c.translate((i+.5)*S,S/2);c.scale(S/512,S/512)
    box(c,-256,-256,512,512,'#854629')
    if(heads.naturalWidth)c.drawImage(heads,i*512,0,512,512,-256,-256,512,512)
    box(c,-256,-256,512,512,tones(c.createLinearGradient(-54,-251,158,277),'#ffdb9929','#48180043','#140601b8'))
    glow(c,7,142,99,'#110503f9','#12070271','#230f0300')
    ring(c,0,0,232,'#f7df993a',4,3.5,4.55)
    c.rotate([-.053,.022,-.044][i])
    c.shadowColor='#100400fc';c.shadowBlur=8;c.shadowOffsetY=4
    c.font='500 204px Caveat, serif';c.fillStyle='#ffefd4';c.textAlign='center'
    c.fillText('0'+(i+1),0,19,271)
    c.restore()
  }
}
const gold=[[255,181,36],[232,118,17],[179,64,6]]
function colour(parts,total){
  return gold[0].map((_,k)=>Math.round(parts.reduce((v,n,j)=>v+gold[j][k]*n,0)/max(.001,total)))
}
function composition({parts,left,pair=[],archive=true,selected=-1,drag,pour,phase,compare},h){
  const service=phase!=='mix'
  const r=min(156,.218*h),cy=.24*h
  const i=drag?.i??pour?.i??selected
  const t=clamp(pour?.t??1),flow=ease((t-.29)/.61)
  const mix=parts.map((n,j)=>max(0,n-(pour&&i===j?1-flow:0)))
  const total=mix.reduce((a,b)=>a+b,0)
  const tint=colour(mix,total)
  const trial=!service&&compare?colour(compare,compare.reduce((a,b)=>a+b,0)):null
  const size=min(.00139*h,1.25)
  const jx=.5*W
  const jy=.908*h
  const side=i===2?1:-1
  const x=centre(i),y=cy+r*.84
  let cup
  if(drag||pour){
    const handX=clamp(drag?.x??pour?.x??x/W,.07,.93)*W
    const handY=clamp(drag?.y??pour?.y??y/h,.11,.87)*h
    const arrive=drag?0:ease(t/.42)
    const tip=drag?0:ease((t-.12)/.17)
    const s=drag?1:1-ease((t-.85)/.15)
    const cx=handX+(jx+side*79*size-handX)*arrive
    const yy=handY+(.478*h-handY)*arrive
    // The mug tips just enough for the falling liquid level to meet the
    // lip. At half-full the surface reaches the opposite bottom corner.
    const f=.9*(1-flow),slope=f>.5?(1-f)*2:.5/max(.01,f)
    const a=side*tip*Math.atan(slope)
    const spoutX=cx+(-side*41*cos(a)-47*sin(a))*s*size
    const spoutY=yy+(-47*cos(a)+side*41*sin(a))*s*size
    const length=max(0,jy-(18+164*total/6)*size-spoutY)
    cup={x:cx,y:yy,a,s:s*size,i,t,flow:drag?0:flow,
      spray:drag?0:ease((t-.29)/.1)*(1-ease((t-.78)/.105)),
      sx:spoutX,sy:spoutY,len:drag?0:length*ease((t-.3)/.12)}
  }
  return {h,r,cy,service,left,i,tint,total,size,jx,jy,cup,pair,archive,trial}
}

function spun(...p){return new T.LatheGeometry(p.map(([r,y])=>new T.Vector2(r,y)),64)}
function fused(list){
  const m=mergeGeometries(list)
  for(const g of list)g.dispose()
  return m
}
function face(index){
  const g=spun([.1,0],[122,0],[128,4],[131,16],[135,17],[143,18],[149,16],[150,10]).rotateX(PI/2)
  const {position:p,uv}=g.attributes
  for(let j=0;j<p.count;j++)uv.setXY(j,(index+.5+p.getX(j)/303)/3,.5+p.getY(j)/303)
  return g
}
function spigot(){
  const ring=spun([0,0],[31,0],[31,5],[27,8],[26,11],[23,13],[22,18],[18,19],[13,19],[13,40],[0,40]).rotateX(PI/2)
  const valve=spun([0,-42],[14,-42],[14,-38],[11,-37],[10,-19],[16,-16],[17,-12],[14,-11],[14,14],[17,16],[15,20],[11,22],[9,22],[9,34],[0,35]).translate(0,0,42)
  const bar=new T.CapsuleGeometry(7,50,4,12).rotateZ(PI/2).translate(0,36,42)
  const handle=[-1,1].map(k=>new T.SphereGeometry(10,14,8).translate(k*30,36,42))
  return fused([ring,valve,bar,...handle]).rotateX(.21).translate(0,-67,0)
}
function pitcher(){
  const handle=new T.CatmullRomCurve3([[101,179],[148,178],[170,146],[143,61],[115,44]].map(([x,y])=>new T.Vector3(x,y,0)))
  const g=spun([93,0],[104,1],[111,5],[112,10],[111,12],[111,16],[114,26],[116,49],[116,174],[112,186],[107,195],[109,202],[115,208],[115,212],[111,215],[105,212],[102,207],[101,196])
  const p=g.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    if(x<0&&y>174&&Math.abs(z)<50){
      const f=(y-174)/41*(1-Math.abs(z)/50)**1.5
      p.setXYZ(i,x-39*f,y+9*f,z)
    }
  }
  g.computeVertexNormals()
  return fused([g,new T.TubeGeometry(handle,30,12,10)])
}
const vertexShader=`
  varying vec3 n,p;
  void main(){
    n=normalMatrix*normal;p=position;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`
function shader(body,uniforms={},extra={}){
  return new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:`
    varying vec3 n,p;
    uniform vec3 tint;
    uniform float amount,flash;
    float band(float x,float mid,float width){return 1.-smoothstep(0.,width,abs(x-mid));}
    float grain(vec2 q){return fract(sin(dot(floor(q),vec2(17.75,34.9)))*3357.31);}
    void main(){
      vec3 v=normalize(n);
      float x=atan(v.x,v.z);
      float y=p.y;
      vec3 daylight=vec3(.91,.96,1.),sun=vec3(1.,.85,.58);
      float windowLight=.42*band(x,-.74,.26)+.68*band(x,-.87,.055)+.41*band(x,-.6,.054);
      float copper=.49*band(x,.74,.23)+.58*band(x,1.,.065)+.35*band(x,1.29,.09);
      float fresnel=pow(1.-abs(v.z),2.);
      ${body}
    }`,...extra})
}
function glassware(jug=false){
  return shader(`
    float ref=windowLight*(1.-.63*band(y,142.,9.));
    float edge=band(y,9.,6.)+.67*band(y,2.,3.)+band(y,211.,6.);
    vec3 col=mix(vec3(.26,.17,.12),sun,.4*edge+.17*fresnel);
    float dash=0.;
    ${jug?`if(y>32.&&y<189.&&p.z>0.){
      float stepNo=floor((y-18.)/27.33+.5);
      dash=band(y,18.+stepNo*27.33,3.)*(1.-smoothstep(15.,18.,abs(p.x-39.)));
    }`:''}
    col+=daylight*(ref+.36*fresnel)+sun*(copper+edge*.49+dash);
    float opacity=.18+.55*fresnel+.69*ref+.41*copper+edge*.58+.9*dash;
    gl_FragColor=vec4(col,min(1.,opacity));`,
    {},{transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true})
}
function liquid(shot=false){
  return shader(`
    ${shot?'if(y>.90-amount*p.x/82.)discard;':''}
    vec3 syrup=mix(tint,vec3(1.,.87,.28),.37);
    float glow=clamp(.65+.22*v.x-.56*fresnel-.39*y,0.,1.);
    vec3 col=mix(tint*.4,syrup,glow);
    col+=sun*.21*band(y,.06,.12);
    if(grain(p.xy*vec2(.45,47.))>.987)col+=vec3(.21,.16,.11);
    if(y>.997){
      float dist=length(p.xz)/108.;
      float foam=band(dist,.93,.062)+band(dist,.85,.08)*grain(p.xz);
      col=mix(tint,syrup,.83-.39*dist);
      col+=sun*(.58*foam+.19*band(p.z+.32*p.x,13.,18.));
      float waves=sin(length(p.xz)*.21-amount*24.);
      col+=waves*flash*vec3(.22,.19,.14);
    }
    gl_FragColor=vec4(col,1.);`,{tint:{value:new T.Vector3()},flash:{value:0},amount:{value:0}})
}
function greenGlass(){
  return shader(`
    if(y>275.&&amount<.5)discard;
    float label=step(39.,y)*(1.-step(143.,y));
    vec3 glass=vec3(.08,.087,.037)+vec3(.12,.17,.02)*(1.-fresnel)*band(y,179.,100.);
    glass+=.5*daylight*windowLight+.41*sun*copper+.22*daylight*band(y,271.,4.);
    glass+=sun*.27*(band(y,8.,5.)+band(y,262.,3.));
    vec3 paper=vec3(.94,.8,.56)*(.6+.4*v.z)+grain(p.xy)*.05;
    paper*=1.-.65*(band(y,47.,3.)+band(y,135.,3.));
    float circle=length(vec2(p.x,y-91.));
    float leaf=abs(p.x)*1.75+abs(y-91.);
    float ink=band(circle,31.,4.)+step(leaf,24.);
    paper=mix(paper,vec3(.42,.12,.064),clamp(ink,0.,1.));
    vec3 col=mix(glass,paper,label);
    if(amount<.5)col*=.39;
    if(y>275.)col=vec3(.72,.48,.27)*(.45+.48*v.z+grain(p.xy*.56)*.31);
    gl_FragColor=vec4(col,1.);`,{amount:{value:1}})
}
const tilt=.205
function volume(renderer,bg,atlas){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(0,W,0,-704,1,2400)
  camera.position.z=1300
  const texture=c=>{
    const t=new T.CanvasTexture(c.canvas)
    t.colorSpace=T.SRGBColorSpace
    return t
  }
  const deck=texture(bg),oak=texture(atlas)
  scene.background=deck
  const mesh=(geo,mat,order=0)=>{
    const m=new T.Mesh(geo,mat);m.renderOrder=order;scene.add(m);return m
  }
  const heads=[],taps=[]
  const brass=shader(`
    float light=.5+.34*v.y-.17*v.x;
    vec3 col=mix(vec3(.25,.105,.032),vec3(1.,.76,.37),light);
    col*=.6+.4*abs(v.z);
    col+=daylight*(windowLight*.55+.58*band(v.y,.71,.21))+sun*copper*.62;
    col*=1.-.34*band(v.y,-.32,.24);
    gl_FragColor=vec4(col,1.);`)
  for(let i=0;i<3;i++){
    heads.push(mesh(face(i),new T.MeshBasicMaterial({map:oak,side:T.DoubleSide})))
    taps.push(mesh(spigot(),brass))
  }
  const marker=mesh(new T.TorusGeometry(149,4.5,8,64),new T.MeshBasicMaterial({color:0xffdf8f}))
  const jug=mesh(pitcher(),glassware(true),2)
  const beer=mesh(spun([0,0],[107,0],[109,.013],[109,.985],[108,1],[0,1]),liquid())
  const glasses=[0,1].map(()=>mesh(spun([88,0],[104,2],[110,6],[111,12],[110,15],[115,211],[113,215],[108,214]),glassware(),2))
  const pours=glasses.map(()=>mesh(beer.geometry,liquid()))
  const bottle=mesh(spun([0,0],[47,0],[51,4],[53,10],[53,152],[51,174],[47,185],[38,196],[29,205],[24,219],[21,242],[21,257],[24,260],[24,273],[21,275],[18,275],[17,291],[0,291]),greenGlass())
  const scoop=mesh(spun([31,-47],[38,-46],[41,-39],[47,44],[46,47],[42,45]),glassware(),3)
  const shot=mesh(spun([0,0],[35,0],[41,1],[0,1]),liquid(true))
  const stream=mesh(new T.CylinderGeometry(8,6,1,18),shader(`
     gl_FragColor=vec4(tint*(.78+.21*v.z)+sun*(windowLight+.52*copper),1.);`,{tint:{value:new T.Vector3()}}))
  const place=(m,x,y,z,k)=>{
    m.position.set(x,-y,z)
    m.scale.setScalar(k)
  }
  return {
    refresh(){deck.needsUpdate=oak.needsUpdate=true},
    draw(w,height,{h,r,cy,i,left,size,jx,jy,service,total,tint,cup,pair,archive,trial}){
      if(renderer.domElement.width!==w||renderer.domElement.height!==height)renderer.setSize(w,height,false)
      if(camera.bottom!==-h){camera.bottom=-h;camera.updateProjectionMatrix()}
      for(let j=0;j<3;j++){
        const k=r/150
        place(heads[j],centre(j),cy,-45,k)
        heads[j].material.color.setScalar(left[j]>.01?1:.18)
        place(taps[j],centre(j),cy,-36,k)
        taps[j].visible=left[j]>0||cup?.i===j
      }
      marker.visible=i>=0
      if(marker.visible)place(marker,centre(i),cy,-16,r/150)
      bottle.visible=service
      if(service){
        place(bottle,.325*W,jy,185,size)
        bottle.rotation.x=.05
        bottle.material.uniforms.amount.value=Number(archive)
      }
      function fill(bowl,fluid,x,kx,ky,rgb,n,visible,y=jy){
        bowl.visible=visible
        fluid.visible=visible&&n>0
        if(!visible)return
        place(bowl,x,y,200,ky)
        bowl.scale.x=bowl.scale.z=kx
        bowl.rotation.x=tilt
        if(n>0){
          place(fluid,x,y-18*ky,200,kx)
          fluid.rotation.x=tilt
          fluid.scale.y=164*ky*n/6
          fluid.material.uniforms.tint.value.fromArray(rgb).multiplyScalar(1/255)
          fluid.material.uniforms.flash.value=y===jy?cup?.spray||0:0
          fluid.material.uniforms.amount.value=n
        }
      }
      fill(jug,beer,jx,size,size,tint,total,!service)
      for(let k=0;k<2;k++)fill(glasses[k],pours[k],jx+k*.175*W,size*.54,size*.82,gold[pair[k]]||tint,pair.length>k?6:0,service)
      // Reuse one of the two service glasses here, including its shader.
      if(trial)fill(glasses[0],pours[0],sampleX*W,size*.54,size*.82,trial,6,true,sampleY*h)
      scoop.visible=!!cup&&cup.s>0
      shot.visible=scoop.visible&&cup.flow<1
      stream.visible=!!cup?.spray&&cup.len>0
      if(scoop.visible){
        const {x,y,s,a,flow,sx,sy,len,spray}=cup
        place(scoop,x,y,467,s)
        scoop.rotation.set(.15,0,a)
        place(shot,x,y,467,s)
        shot.rotation.copy(scoop.rotation)
        shot.translateY(-40*s)
        shot.scale.y=s*82
        shot.material.uniforms.amount.value=Math.tan(a)
        shot.material.uniforms.tint.value.fromArray(gold[i]).multiplyScalar(1/255)
        if(stream.visible){
          place(stream,sx,sy+len/2,250,spray*size)
          stream.scale.y=len
          stream.material.uniforms.tint.value.copy(shot.material.uniforms.tint.value)
        }
      }
      renderer.render(scene,camera)
    },
    dispose(){
      const all=new Set([deck,oak])
      for(const m of scene.children){all.add(m.geometry);all.add(m.material)}
      for(const x of all)x.dispose()
      renderer.dispose();renderer.forceContextLoss()
    }
  }
}
function brassTap(c){
  const brass=tones(c.createLinearGradient(-18,0,17,0),'#643615','#efaf55','#fff0bf','#b67b2f','#663112','#ffc97b')
  disk(c,0,72,31,'#4b220b');disk(c,0,70,29,brass)
  disk(c,0,72,23,'#593018');disk(c,0,72,20,brass)
  box(c,-10,48,20,64,brass)
  for(const y of [53,70,83,106])box(c,-14,y,28,7,brass)
  box(c,-32,37,64,13,tones(c.createLinearGradient(0,37,0,50),'#b88739','#fff6c5','#713917'))
  for(const k of [-1,1])disk(c,29*k,43,9,'#ebbd6f')
}
function vessel(c,hue,f,kind){
  const wide=kind==='jug'
  const tint='rgb('+hue.join(' ')+')'
  const col=(n,...inks)=>tones(c.createLinearGradient(-n,0,n,0),...inks)
  if(wide){
    for(const [ink,w] of [['#ffe7bbad',26],['#332110c4',18],['#fbedcb5f',7]]){
      c.beginPath();c.moveTo(109,-174);c.bezierCurveTo(189,-200,187,-63,108,-53)
      c.lineWidth=w;c.strokeStyle=ink;c.stroke()
    }
  }
  const glass=col(114,'#f9e6c89e','#32120930','#ffefc330','#fff5d45a','#6f442858','#ffdebcb2')
  disk(c,0,-10,109,'#130b05b0',23)
  box(c,-111,-210,222,193,glass)
  if(f>0){
    const top=-18-f*164
    box(c,-107,top,214,-18-top,col(110,'#492008',tint,'#ffda5d',tint,'#3e1907'))
    disk(c,0,-19,107,tint,20)
    disk(c,0,top,107,col(111,tint,'#ffdc74',tint),22)
    c.save();c.translate(0,top);c.scale(1,.2)
    ring(c,0,0,101,'#ffe5b5b5',7)
    c.restore()
  }
  for(const k of [-1,1]){
    box(c,105*k,-209,5,203,'#fae4bdcc')
    box(c,81*k,-198,5,179,'#fff8e599')
    box(c,65*k,-194,10,160,'#fff5d961')
  }
  for(const y of [-212,-10,-4]){
    c.save();c.translate(0,y);c.scale(1,.205)
    ring(c,0,0,111,'#fff4dca5',6)
    ring(c,0,0,113,'#fff8e5',6,2,4.2)
    c.restore()
  }
  if(wide)for(let k=1;k<=6;k++)box(c,21,-18-k*27.3+21,36,4,'#fff5e8e0')
}
function flat(c,bg,atlas){
  return {refresh(){},dispose(){},draw(w,height,{h,r,cy,i,left,size,jx,jy,service,total,tint,cup,pair,archive,trial}){
    if(c.canvas.width!==w||c.canvas.height!==height){c.canvas.width=w;c.canvas.height=height}
    c.setTransform(w/W,0,0,w/W,0,0)
    c.drawImage(bg.canvas,0,0,W,h)
    for(let j=0;j<3;j++){
      c.save();c.translate(centre(j),cy);c.scale(r/150,r/150)
      c.beginPath();c.arc(0,0,150,0,tau);c.clip()
      c.drawImage(atlas.canvas,j*S,0,S,S,-150,-150,300,300)
      if(j===i)ring(c,0,0,146,'#ffe69f',9)
      if(left[j]>0||cup?.i===j)brassTap(c)
      else disk(c,0,0,150,'#0d0908a8')
      c.restore()
    }
    if(service){
      c.save();c.translate(.325*W,jy);c.scale(size,size)
      if(!archive)c.globalAlpha=.57
      const glass=tones(c.createLinearGradient(-54,0,55,0),'#0b0e05','#4a552e','#131606','#121205','#344315','#080702')
      if(archive)box(c,-18,-291,36,18,'#c0995e')
      box(c,-21,-275,42,80,glass)
      disk(c,0,-153,53,glass,63);box(c,-53,-153,106,155,glass)
      disk(c,0,0,53,glass,8)
      box(c,-53,-143,106,104,'#dbb976');disk(c,0,-91,25,'#98321b')
      for(const k of [-1,1])box(c,k*39,-165,6,153,'#fff1bd49')
      c.restore()
    }
    for(let k=0;k<(service?2:1);k++){
      c.save();c.translate(jx+k*.175*W,jy);c.scale(size*(service?.54:1),size*(service?.82:1))
      if(service)vessel(c,gold[pair[k]]||tint,Number(pair.length>k),'glass')
      else vessel(c,tint,total/6,'jug')
      c.restore()
    }
    if(trial){
      c.save();c.translate(sampleX*W,sampleY*h);c.scale(size*.54,size*.82)
      vessel(c,trial,1,'glass');c.restore()
    }
    if(cup){
      const {sx,sy,len,spray,x,y,s,a,flow}=cup
      if(spray&&len){
        box(c,sx-7*spray,sy,spray*14,len,'rgb('+gold[i].join(' ')+')')
        box(c,sx+3*spray,sy,3*spray,len,'#fff9c9b0')
      }
      c.save();c.translate(x,y);c.scale(s,s);c.rotate(-a)
      c.save();c.beginPath();c.moveTo(-41,-44);c.lineTo(41,-44);c.lineTo(37,40);c.lineTo(-37,40);c.closePath();c.clip()
      c.rotate(a)
      if(flow<1)box(c,-75,-34*cos(a),150,150,tones(c.createLinearGradient(-52,0,52,0),'#712902','rgb('+gold[i].join(' ')+')','#ffe58a'))
      c.restore()
      c.scale(.39,.43);c.translate(0,106)
      vessel(c,gold[i],0,'cup');c.restore()
    }
  }}
}
export function handsStage(canvas){
  const bg=surface(W,720),atlas=surface(S*3,S)
  const wood=new Image(),heads=new Image()
  const options={alpha:false,antialias:true,powerPreference:'low-power'}
  let renderer,layout,last,dead=false
  try{
    const context=canvas.getContext('webgl2',options)
    if(context)renderer=new T.WebGLRenderer({canvas,context,...options})
  }catch{}
  const stage=renderer?volume(renderer,bg,atlas):flat(canvas.getContext('2d'),bg,atlas)
  function update(state){
    if(dead)return
    last=state
    const cw=canvas.clientWidth,ch=canvas.clientHeight
    if(!cw||!ch)return
    const ratio=min(1.75,devicePixelRatio||1,1100/cw,800/ch)
    const w=Math.round(cw*ratio),height=Math.round(ch*ratio)
    const view=composition(state,W*height/w)
    const key=w+'-'+height+'-'+view.service+'-'+!!view.trial
    if(layout!==key){
      // WebGL texture storage is immutable. Repaint at the new aspect
      // ratio without changing the backing canvas's allocated dimensions.
      bg.setTransform(1,0,0,bg.canvas.height/view.h,0,0)
      bench(bg,wood,view.h,view.r,view.service,view.trial)
      stage.refresh();layout=key
    }
    stage.draw(w,height,view)
  }
  function refresh(){
    if(dead)return
    labels(atlas,heads);layout=null
    if(last)update(last)
  }
  canvas.addEventListener('webglcontextrestored',refresh)
  for(const [im,file] of [[wood,'rough_wood.jpg'],[heads,'heads.webp']]){
    const path='materials/'+file
    im.onload=refresh
    im.src=window.CELLAR_ASSETS?.[path]||path
  }
  refresh()
  document.fonts?.load('500 40px Caveat').then(refresh).catch(()=>{})
  return {update,dispose(){
    if(dead)return
    dead=true;wood.onload=heads.onload=null
    canvas.removeEventListener('webglcontextrestored',refresh)
    stage.dispose()
  }}
}
