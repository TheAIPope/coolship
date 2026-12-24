// The Lost Blend. A short pour back at the inn after the cellar search.
// All cups share a single profile. The opened cask samples are still lambic,
// with a thin broken collar. Only the bottle beside them has a proper head.
import * as T from 'three'
import {shiftBottle} from './shift-bottle.js'
import {supperScene} from './shift-supper.js'

const clamp=x=>Math.max(0, Math.min(1, x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const flat={real:false,draw(){},dispose(){}}
function mesh(parent,geometry,material,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,material)
  m.position.set(x,y,z)
  parent.add(m)
  return m
}
function free(root){
  const parts=new Set()
  root.traverse(o=>{
    if(o.geometry)parts.add(o.geometry)
    if(o.isInstancedMesh)parts.add(o)
    if(o.material){
      const m=o.material
      parts.add(m)
      if(m.map)parts.add(m.map)
      for(const u of Object.values(m.uniforms||{}))if(u.value?.isTexture)parts.add(u.value)
    }
  })
  for(const p of parts)p.dispose()
}
function paint(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w
  canvas.height=h
  let n=233
  const random=()=>((n=Math.imul(48271,n)>>>0)/4294967296)
  draw(canvas.getContext('2d'),random)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}
function grain(c,rand,w,h){
  for(let i=0;i<w*h/10;i++){
    c.fillStyle=rand()<.5?'#ffe8bf28':'#51180b30'
    c.fillRect(rand()*w,rand()*h,2*rand(),rand()*3)
  }
}
function inn(scene){
  // Use the same lit window and lamps as the supper in Bottling Night.
  // The camera now looks down on an entire length of the oak tabletop.
  supperScene(scene,'give')
  for(const m of [...scene.children])if(m.isMesh){
    if(m.position.z<0){m.position.y=1.34;continue}
    scene.remove(m)
    free(m)
  }
  const map=paint(1536,896,(c,rand)=>{
    const g=c.createRadialGradient(662,476,0,662,476,688)
    g.addColorStop(0,'#b86332')
    g.addColorStop(.57,'#73391c')
    g.addColorStop(1,'#29120a')
    c.fillStyle=g
    c.fillRect(0,0,1536,896)
    for(let i=0;i<23000;i++){
      c.fillStyle=rand()<.44?'#ffd69922':'#1503003a'
      c.fillRect(rand()*1536,rand()*896,rand()**2*220,.7+rand()**4*4)
    }
    for(let i=0;i<5;i++){
      c.fillStyle='#240c05'
      c.fillRect(0,186*i,1536,4)
      c.fillStyle='#fcc77367'
      c.fillRect(0,186*i+4,1536,3)
    }
    // Gingham under the family bottle.
    c.fillStyle='#12060696'
    c.fillRect(391,0,287,896)
    c.fillStyle='#d5af82'
    c.fillRect(390,0,282,896)
    c.fillStyle='#8d1111ae'
    for(let i=392;i<671;i+=40)c.fillRect(i,0,20,896)
    for(let i=0;i<896;i+=40)c.fillRect(390,i,282,20)
    grain(c,rand,1536,896)
    const fade=c.createLinearGradient(0,0,0,896)
    fade.addColorStop(0,'#150503ac')
    fade.addColorStop(.53,'#19050100')
    fade.addColorStop(1,'#100609d6')
    c.fillStyle=fade
    c.fillRect(0,0,1536,896)
  })
  const top=mesh(scene,new T.PlaneGeometry(10.5,6.25),new T.MeshBasicMaterial({map}),0,0,1.04)
  top.rotation.x=-Math.PI/2
  const wood=mesh(scene,new T.PlaneGeometry(10.5,3),new T.MeshBasicMaterial({color:0x31140a}))
  wood.position.set(0,-1.5,4.16)
  const shadow=paint(256,256,c=>{
    const g=c.createRadialGradient(128,128,0,128,128,128)
    for(const [p,t] of [[0,'#070200ff'],[.49,'#0f0704d9'],[.7,'#15070354'],[1,'#17070200']])g.addColorStop(p,t)
    c.fillStyle=g;c.fillRect(0,0,256,256)
  })
  const glow=paint(256,256,c=>{
    const g=c.createRadialGradient(128,128,0,128,128,128)
    for(const [p,t] of [[0,'#ffa23409'],[.3,'#ff8b1520'],[.49,'#f68d14ac'],[.59,'#ffab1459'],[1,'#ffb91a00']])g.addColorStop(p,t)
    c.fillStyle=g;c.fillRect(0,0,256,256)
  })
  return (group,x,z,size)=>{
    for(const [map,dx,dz,w,h] of [[shadow,.056,.035,1.45,1.48],[glow,-.1,.32,1.2,2.04]]){
      const m=mesh(group,new T.PlaneGeometry(size*w,size*h),new T.MeshBasicMaterial({
        map,transparent:true,depthWrite:false,blending:map===glow?T.AdditiveBlending:T.NormalBlending
      }),x+dx*size,.006,z+dz*size)
      m.rotation.x=-Math.PI/2
      m.renderOrder=map===glow?1:0
    }
  }
}

// Handwritten place card made from the page Jeanne brought back.
function note(group,name,medal){
  const map=paint(512,704,(c,rand)=>{
    const g=c.createLinearGradient(0,0,0,704)
    for(const [p,t] of [[0,'#e4bf88'],[.15,'#ffe5b3'],[.48,'#ffdfac'],[.5,'#c7a170'],[.52,'#ffe1a2'],[1,'#ae7845']])g.addColorStop(p,t)
    c.fillStyle=g;c.fillRect(0,0,512,704)
    c.lineWidth=5;c.strokeStyle='#6e3428'
    c.strokeRect(16,16,480,672)
    c.lineWidth=2;c.strokeRect(24,24,464,656)
    c.textAlign='center'
    c.fillStyle='#633421';c.font='bold 36px Georgia,serif'
    c.fillText('1 9 8 8',256,127)
    c.font='bold 82px Georgia,serif';c.fillText(name,256,237,416)
    c.lineWidth=3;c.beginPath();c.moveTo(108,288);c.lineTo(408,288);c.stroke()
    c.translate(250,425);c.rotate(-.094)
    c.fillStyle='#2e2920';c.font='italic 89px "Caveat",serif'
    c.fillText('Jeanne',0,0,418)
    c.resetTransform()
    if(medal){
      c.fillStyle='#772122';c.fillRect(202,550,108,152)
      for(const [r,color] of [[80,'#fcd581'],[68,'#2f3930']]){
        c.fillStyle=color;c.beginPath();c.arc(256,565,r,0,Math.PI*2);c.fill()
      }
      c.fillStyle='#ffd68e'
      for(const sign of [-1,1])for(let i=0;i<3;i++){
        c.beginPath();c.ellipse(256+(18-2*i)*sign,541+i*27,10,23,-sign*.76,0,Math.PI*2);c.fill()
      }
    }
    grain(c,rand,512,704)
  })
  const page=mesh(group,new T.PlaneGeometry(1.24,1.705),new T.MeshBasicMaterial({map}),-1.3,.846,-.11)
  page.rotation.set(-.23,.17,.025)
  const back=mesh(group,new T.PlaneGeometry(1.24,1.705),new T.MeshBasicMaterial({color:0xbe8b58,side:T.DoubleSide}),-1.37,.844,-.48)
  back.rotation.set(.23,.17,.025)
}

const shaderVert=`
varying vec3 p;
varying vec3 v;
void main(){
  p=position;
  v=(modelMatrix*vec4(p,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const shaderFrag=`
varying vec3 p;
varying vec3 v;
uniform float level, foam, t, heat, motion, cherry;
float sat(float x){return clamp(x,0.,1.);}
float line(float x,float w){return w*w/(x*x+w*w);}
float band(float x,float low,float high,float w){
  return smoothstep(low-w,low+w,x)-smoothstep(high-w,high+w,x);
}
float bubble(vec2 pos){
  float n=fract(sin(dot(floor(pos),vec2(12.3104,73.453)))*1794.51);
  vec2 d=fract(pos)-vec2(.29+n*.4,.23+n*.52);
  return smoothstep(.8,.98,n)*(1.-smoothstep(.015,.085,length(d)));
}
void main(){
  float radius=length(p.xz);
  float x=p.x/max(.001,radius), y=p.y;
  float side=smoothstep(.78,1.,abs(x));
  float foot=1.-smoothstep(.05,.16,y);
  float rim=smoothstep(.979,.999,y);
  float facets=fract(atan(p.x,p.z)*3.819719);
  float groove=smoothstep(.18,.93,facets);
  float ribs=smoothstep(.036,.064,y)*(1.-smoothstep(.27,.338+groove*.086,y));
  float y0=.087-.008*cos(x*8.)-.009*x*x;
  float f=sin(y*133.+4.9*x)+.61*cos(213.*y-x*4.);
  float wave=.009*motion*sin(39.*p.x+7.*t)+.0026*cos(56.*p.x-4.*t)*motion;
  float h=v.y-level-wave;
  float body=smoothstep(y0-.008,y0+.002,y)*(1.-smoothstep(.894,.989,abs(x)));
  float beer=(1.-smoothstep(-.005,.003,h))*body;
  float cap=band(h,-.004,foam*(.87+.072*sin(47.*x)+.21*side),.003)*body*sat(foam*150.);
  float alpha=.13+.44*side+.64*foot+.52*rim;
  vec3 col=vec3(.28,.237,.19)+.1*groove*ribs;
  col*=1.-.56*side;
  col+=foot*(.2+.6*line(y-.029,.009))*(.66+.29*sin(x*14.)+f*.12);
  vec3 light=mix(vec3(.567,.179,.015),vec3(1.,.722,.239),heat);
  vec3 amber=light*(.81-.42*side+.24*line(x+.21,.49));
  amber+=vec3(.144,.2,.052)*line(y-.21,.23);
  amber+=vec3(.17,.09,.024)*line(x-.61,.18);
  amber*=1.-.55*side-.28*foot;
  amber+=ribs*(groove-.47)*.17;
  float air=bubble(vec2(37.*p.x,19.*y-t*1.6))+.74*bubble(vec2(65.*p.x,33.*y-t*2.2));
  amber+=air*vec3(.36,.32,.17);
  amber+=vec3(.16,.171,.095)*line(h+.012,.015);
  // In the orchard chapter each trial spent months on fruit. The glass
  // stays clear at the rim and deep ruby through its thicker centre.
  if(cherry>0.){
    vec3 juice=mix(vec3(.27,.006,.044),vec3(.81,.093,.061),heat);
    amber=juice*(.72-.5*side+.39*line(x+.19,.37));
    amber+=vec3(.2,.045,.014)*line(y-.16,.12)+vec3(.14,.027,.007)*line(x-.61,.13);
    amber+=air*vec3(.22,.07,.035)+vec3(.35,.113,.082)*line(h+.01,.012);
  }
  col=mix(col,amber,beer);
  col=mix(col,mix(vec3(.64,.46,.21),vec3(1.,.95,.82),.74+.21*f+.32*air)*(1.-side*.36),cap);
  alpha=mix(alpha,1.,max(beer,cap));
  // The room has one long cold window to the left and a row of lamps.
  float q=x+.002*f+.04*ribs*(groove-.4);
  float window=band(q,-.85,-.71,.013)+band(q,-.676,-.497,.018);
  window*=1.-band(y+.02*x,.695,.735,.006)-band(y+.055*x,.873,.891,.006);
  col+=vec3(.76,.89,.99)*window*(.031+.25*y);
  float glint=.58*line(q+.88,.011)+.43*line(q+.466,.017)*line(y-.81,.18);
  glint+=.67*line(q-.75,.023)+.44*line(q-.81,.01)+.27*line(q-.5,.013)*line(y-.74,.22);
  glint+=.38*ribs*line(facets-.92,.117);
  glint+=.8*line(y-.995,.004)+.29*line(y-.979,.004)+.63*line(y-.012,.005);
  col+=vec3(1.,.945,.81)*glint;
  alpha=sat(alpha+glint+.34*window);
  gl_FragColor=vec4(col,alpha);
}`


const profile=[
  [.174,.002],[.184,.011],[.191,.028],[.195,.064],
  [.209,.317],[.218,.453],[.25,.984],[.251,.996],[.248,1],[.241,1],[.239,.995],[.239,.981]
]
function tumbler(parent,x,z,height,{number,order=5,reference=false,width=1,cherry=false}={}){
  const group=new T.Group()
  group.position.set(x,.012,z)
  group.scale.set(height*width,height,height*width)
  parent.add(group)
  const uniforms={cherry:{value:cherry?1:0}}
  for(const key of ['level','foam','t','heat','motion'])uniforms[key]={value:0}
  const geometry=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a,b)),72)
  const walls=mesh(group,geometry,new T.ShaderMaterial({
    vertexShader:shaderVert,fragmentShader:shaderFrag,uniforms,
    transparent:true,depthWrite:false,side:T.DoubleSide
  }))
  walls.material.forceSinglePass=false
  walls.renderOrder=order
  // The top is a real surface independent of the outside glass. The small
  // irregular pearls catch the lights in the beer just inside the rim.
  const froth=paint(256,256,(c,rand)=>{
    const g=c.createRadialGradient(128,128,4,128,128,128)
    g.addColorStop(0,reference?'#fff5df':'#fcbd50')
    g.addColorStop(.89,reference?'#f3d79b':'#edab49')
    g.addColorStop(1,reference?'#dbb979':'#fff0ae')
    c.fillStyle=g;c.fillRect(0,0,256,256)
    for(let i=0;i<(reference?3400:650);i++){
      const a=rand()*Math.PI*2,r=124*(reference?Math.sqrt(rand()):1-rand()**4)
      c.fillStyle=rand()<.4?'#77441c62':'#fff6d9cb'
      c.beginPath();c.arc(128+Math.sin(a)*r,128+Math.cos(a)*r,.7+rand()**2*3,0,Math.PI*2);c.fill()
    }
  })
  const surface=mesh(group,new T.CircleGeometry(1,72),new T.MeshBasicMaterial({map:froth}))
  surface.rotation.x=-Math.PI/2
  if(number){
    const ticket=paint(256,158,(c,rand)=>{
      const g=c.createLinearGradient(0,0,256,0)
      g.addColorStop(0,'#a2753a')
      g.addColorStop(.46,'#fbde9e')
      g.addColorStop(1,'#b68755')
      c.fillStyle=g;c.fillRect(0,0,256,158)
      c.strokeStyle='#58240d';c.lineWidth=6;c.strokeRect(10,10,236,138)
      c.fillStyle='#401e09';c.textAlign='center';c.font='bold 133px Georgia,serif'
      c.fillText(number,128,122)
      grain(c,rand,256,158)
    })
    mesh(group,new T.CylinderGeometry(.224,.208,.21,28,1,true,-.937,1.874),new T.MeshBasicMaterial({map:ticket}),0,.371,0)
  }
  // Volume rises with the cube of radius in the slightly flared glass.
  // Thus the fourth measure occupies a little less height than the first.
  const radius=y=>.178+.062*y
  const bottom=radius(.096)**3, full=radius(.891)**3
  function fill(parts,bright,time,flow=0,tilt=0){
    const y=(Math.cbrt(bottom+(full-bottom)*clamp(parts))-.178)/.062
    const top=parts>.0001?group.position.y+height*y:-1
    const foam=parts>.0001?height*(reference?.059:.008+.013*flow):0
    uniforms.level.value=tilt?Math.min(top,group.position.y+height*(Math.cos(tilt)-.242*Math.sin(tilt))):top
    uniforms.t.value=time
    uniforms.motion.value=flow
    uniforms.heat.value=bright/100
    uniforms.foam.value=foam
    surface.visible=parts>.0001&&!tilt
    surface.position.y=y+foam/height
    surface.scale.setScalar(radius(y))
    if(cherry)surface.material.color.setRGB(.83,.17,.27)
    else if(!reference)surface.material.color.setRGB(.91,.34+.55*bright/100,.3+.57*bright/100)
    return top
  }
  return {group,fill}
}
// A single measure tipped from just above the rim. Distinct from the two
// labelled glasses on the right, which remain on the board for reference.
function pourer(scene){
  const cup=tumbler(scene,0,.53,1.39,{order:8})
  const jet=mesh(scene,new T.CylinderGeometry(.061,.041,1,12),new T.MeshPhongMaterial({
    color:0xffb239,shininess:83,specular:0xffedab,emissive:0x983c00,transparent:true,opacity:.94,
    depthWrite:false
  }))
  jet.renderOrder=3
  function update(phase,t,bright,level,index){
    const active=phase<1
    jet.visible=false
    cup.group.visible=active
    if(!active)return
    // Pivot around the leading edge of the tilted lip.
    const start=ease(phase/.31),flow=ease((phase-.31)/.44),end=ease((phase-.75)/.25)
    const a=.23+.28*(start-end)+1.09*flow
    cup.group.rotation.z=a
    const x=.055+(index?1.25:.76)*(1-start+end),y=2.515+3.85*(1-start+end)
    cup.group.position.x=x+1.39*(.25*Math.cos(a)+Math.sin(a))
    cup.group.position.y=y+1.39*(.25*Math.sin(a)-Math.cos(a))
    cup.fill(.937*(1-flow),bright,t,1,a)
    const width=clamp((phase-.3)*28)*clamp((.76-phase)*17)
    jet.visible=width>0
    jet.position.set(x+.012*Math.sin(t*16),(.003+y+Math.max(.21,level))/2,.53)
    jet.scale.set(width,Math.max(.01,y-Math.max(.21,level)+.04),width)
    jet.material.color.setRGB(.94,.25+.44*bright/100,.044)
  }
  return update
}
const sampleX=(i,count)=>count===1?1.218:.934+i*.813
const sampleZ=i=>i?-.136:.21
// At dawn the reference pour is hidden. Both tumblers contain complete
// trials, and either can be lifted to commit the tasting.
const blindX=i=>i?1.04:-.42
function blindPair(p){
  const scene=new T.Scene(),shadow=inn(scene)
  const bottle=shiftBottle()
  bottle.group.position.set(-1.72,.012,-.38)
  bottle.update({level:1.57,cork:0,cage:0,label:1,name:p.name,medal:p.medal})
  scene.add(bottle.group)
  const pair=p.casks.map(({number,cherry},i)=>{
    const x=blindX(i)
    const glass=tumbler(scene,x,.5,2.17,{number,cherry,width:1.11})
    shadow(scene,x,.61,1.21)
    return glass
  })
  function render(amounts,served,phase,t,index,show){
    for(const [i,c] of pair.entries()){
      const chosen=served&&this.chosen===i
      c.group.position.y=.012+(chosen?.27*Math.sin(show*Math.PI)**2:0)
      c.group.position.z=.5+(chosen?.43:0)
      c.fill(.942,p.casks[i].bright,t)
    }
  }
  return {scene,render}
}
function build(p){
  if(p.blind)return blindPair(p)
  const scene=new T.Scene(),shadow=inn(scene)
  const main=tumbler(scene,-.042,.53,2.29,{order:7,width:1.07})
  shadow(scene,-.042,.65,1.24)
  const reference=p.choice==='keep'
  if(reference){
    const bottle=shiftBottle()
    bottle.group.position.set(-1.72,.012,-.38)
    bottle.update({level:1.57,cork:0,cage:0,label:1,name:p.name,medal:p.medal})
    scene.add(bottle.group)
    const ref=tumbler(scene,-.975,.21,1.39,{reference:true,order:4})
    shadow(scene,-.975,.21,.79)
    ref.fill(.945,p.target,0)
  }else{
    shadow(scene,-1.32,-.14,1.31)
    note(scene,p.name,p.medal)
  }
  p.casks.forEach(({number,bright},i)=>{
    const x=sampleX(i,p.casks.length),z=sampleZ(i)
    const sample=tumbler(scene,x,z,1.41,{number,width:1.065})
    shadow(scene,x,z,.795)
    sample.fill(.933,bright,0)
  })
  const pour=pourer(scene)
  function render(amounts,served,phase,t,index,show){
    let sum=0,tone=0
    for(let i=0;i<amounts.length;i++){
      sum+=amounts[i]
      tone+=amounts[i]*p.casks[i].bright
    }
    const flow=phase>=1?0:ease((phase-.3)/.07)*(1-ease((phase-.75)/.25))
    const lift=show?Math.sin(show*Math.PI)**2:0
    main.group.position.y=.012+lift*.28
    main.group.position.z=.53+(served?.34:0)
    const level=main.fill(sum/4,tone/(sum||1),t,flow)
    pour(phase,t,p.casks[index]?.bright||0,level,index)
  }
  return {scene,render}
}

function directPour(canvas,onPour,getProps){
  let down
  // Project the actual row onto this resized orthographic view. Pick the
  // nearest cup even on very small screens where the margins touch.
  function slotAt(e){
    const props=getProps()
    if(!props||props.served||!onPour)return -1
    const b=canvas.getBoundingClientRect(),x=e.clientX-b.left,y=e.clientY-b.top
    const count=props.amounts.length,fit=Math.min(b.width/4.56,b.height/3.91)
    let best=-1,dist=Infinity
    for(let i=0;i<count;i++){
      if(props.amounts[i]===4)continue
      if(props.blind){
        if(Math.abs(x-b.width/2-fit*blindX(i))<=fit*.623&&Math.abs(y-b.height/2-fit*.45)<fit*1.13)return i
        continue
      }
      const dx=Math.abs(x-b.width/2-fit*sampleX(i,count))
      const dy=Math.abs(y-b.height/2-fit*(.703+.2*sampleZ(i)))
      if(dx<dist&&dx<=Math.max(22,fit*.385)&&dy<fit*.77){
        best=i
        dist=dx
      }
    }
    return best
  }
  function start(e){
    const slot=slotAt(e)
    down=e.isPrimary&&e.button===0&&slot>=0?{id:e.pointerId,x:e.clientX,y:e.clientY,slot}:null
  }
  function cancel(){down=null;canvas.style.cursor=''}
  function move(e){
    if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>14)down=null
    if(e.pointerType==='mouse')canvas.style.cursor=slotAt(e)>=0?'pointer':''
  }
  function end(e){
    const tap=down
    cancel()
    if(tap&&tap.id===e.pointerId&&Math.hypot(e.clientX-tap.x,e.clientY-tap.y)<=14&&slotAt(e)===tap.slot)onPour(tap.slot)
  }
  const listeners={pointerdown:start,pointerup:end,pointermove:move,pointercancel:cancel,pointerleave:cancel}
  for(const [key,fn] of Object.entries(listeners))canvas.addEventListener(key,fn)
  return ()=>{
    for(const [key,fn] of Object.entries(listeners))canvas.removeEventListener(key,fn)
    cancel()
  }
}

// The no-WebGL atlas was rendered with this camera and the glasses above.
// It contains the empty board, a gift card, both ends of the colour scale,
// and the two bright samples. Crop the beer below the moving surface. This
// keeps the transparent glass, the name and the pour in sync at any size.
function still(canvas,onPour){
  const c=canvas.getContext('2d')
  if(!c)return flat
  const art=new Image(),file='materials/lost-table.webp'
  let props
  const off=directPour(canvas,onPour,()=>props&&({...props,blind:false}))
  art.onload=()=>{if(props)draw(props)}
  art.src=window.CELLAR_ASSETS?.[file]||file
  function draw(p){
    props=p
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h||!art.naturalWidth)return
    const ratio=Math.min(2,devicePixelRatio||1,1280/Math.max(w,h))
    const sw=Math.round(w*ratio),sh=Math.round(h*ratio)
    if(canvas.width!==sw||canvas.height!==sh){canvas.width=sw;canvas.height=sh}
    const fit=Math.min(w/4.56,h/3.91),s=ratio*fit*3.91/816
    c.setTransform(s,0,0,s,sw/2-612*s,sh/2-408*s)
    const left=sw/s/2-612,top=sh/s/2-408
    if(left>0){
      c.drawImage(art,0,0,10,816,-left,0,left,816)
      c.drawImage(art,1214,0,10,816,1224,0,left,816)
    }
    if(top>0){
      c.drawImage(art,0,0,1224,46,0,-top,1224,top)
      c.drawImage(art,0,770,1224,46,0,816,1224,top)
    }
    c.drawImage(art,0,0,1224,816,0,0,1224,816)
    if(art.width<2460)return
    const gift=p.choice==='give'
    if(gift)c.drawImage(art,1224,0,390,816,90,0,390,816)
    c.fillStyle='#64231b';c.textAlign='center';c.font='bold '+(gift?42:28)+'px Georgia,serif'
    c.fillText(p.name,gift?341:253,gift?463:536,gift?214:137)
    if(p.medal){
      const x=gift?344:252,y=gift?633:340
      c.fillStyle='#8d1c0c';c.fillRect(x-21,y-39,42,84)
      c.beginPath();c.arc(x,y,34,0,Math.PI*2);c.fillStyle='#153529';c.fill()
      c.lineWidth=5;c.strokeStyle='#ffc571';c.stroke()
      c.fillStyle='#ffd88c'
      for(const sign of [-1,1])for(let i=0;i<3;i++){
        c.beginPath();c.ellipse(x+sign*9,y-11+12*i,4,10,-sign*.74,0,Math.PI*2);c.fill()
      }
    }
    let total=0,bright=0
    p.casks.forEach((lot,i)=>{
      const x=i?976:807,y=i?553:567
      const dx=i?171:0
      c.globalAlpha=clamp((lot.bright-10)/80)
      c.drawImage(art,2118+dx,0,171,342,724+dx,387,171,342)
      c.globalAlpha=1
      if(lot.cherry){
        c.save()
        c.beginPath()
        c.ellipse(x,y-124,73,14,0,0,Math.PI*2)
        c.moveTo(x-73,y-124);c.lineTo(x-58,y+115);c.quadraticCurveTo(x,y+142,x+58,y+115);c.lineTo(x+73,y-124)
        c.closePath();c.clip()
        c.globalCompositeOperation='multiply'
        c.fillStyle='hsl(339 95% '+(26+lot.bright*.32)+'%)'
        c.fillRect(x-75,y-141,150,282)
        c.restore()
      }
      c.fillStyle='#ead5a3';c.fillRect(x-53,y-33,106,66)
      c.lineWidth=3;c.strokeStyle='#602a17';c.strokeRect(x-49,y-29,98,58)
      c.fillStyle='#3c1c0d';c.font='bold 57px Georgia,serif';c.fillText(lot.number,x,y+20,82)
      total+=p.amounts[i]
      bright+=p.amounts[i]*lot.bright
    })
    if(total>0){
      const radius=Math.cbrt(.184**3+(.233**3-.184**3)*total/4)
      const y=721-468*((radius-.178)/.062),r=511*radius
      const hue=clamp((bright/total-10)/80)
      c.save()
      c.beginPath();c.rect(482,total===4?269:y,242,742-(total===4?269:y));c.clip()
      c.drawImage(art,1614,0,250,816,478,0,250,816)
      c.globalAlpha=hue
      c.drawImage(art,1864,0,250,816,478,0,250,816)
      c.restore()
      if(total<4){
        c.beginPath();c.ellipse(603,y,r,.204*r,0,0,Math.PI*2)
        c.fillStyle='hsl('+(25+14*hue)+' 86% '+(44+14*hue)+'%)';c.fill()
        c.lineWidth=2;c.strokeStyle='#ffecbead';c.stroke()
      }
    }
  }
  return {draw,real:false,dispose(){off();art.onload=null;props=null}}
}


export function lostTable(canvas,{moving,onPour}){
  if(document.body.classList.contains('fallback'))return still(canvas,onPour)
  const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'})
  if(!context)return still(canvas,onPour)
  const renderer=new T.WebGLRenderer({canvas,context})
  const camera=new T.OrthographicCamera(-3,3,3,-3,.1,35)
  camera.position.set(0,3.07,8)
  camera.lookAt(0,1.435,0)
  let props,set,identity,lastFrame,animation,frame,width,height,fit
  const off=directPour(canvas,onPour,()=>props)
  function repaint(now){
    frame=null
    let phase=1,amounts=props.amounts,index=0,show=0
    if(animation){
      const elapsed=(now-animation.start)/animation.duration
      if(elapsed>=1||!moving())animation=null
      else{
        if(animation.serve)show=clamp(elapsed)
        else{
          if(animation.index>=0){
            phase=clamp(elapsed)
            index=animation.index
          }
          // On a full glass the removed part leaves first, during the
          // approach. The replacement begins when the jet meets the beer.
          amounts=amounts.map((v,i)=>{
            const before=animation.from[i]
            const scale=phase===1?ease(elapsed):i===index?ease((phase-.31)/.44):ease(phase/.31)
            return before*(1-scale)+scale*v
          })
        }
      }
    }
    lastFrame=amounts
    set.render(amounts,props.served,phase,now/1000,index,show)
    renderer.render(set.scene,camera)
    if(animation)frame=requestAnimationFrame(repaint)
  }
  function draw(p){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const key=JSON.stringify([p.name,p.medal,p.choice,p.target,p.blind,p.casks.map(c=>[c.number,c.bright,c.cherry])])
    if(key!==identity){
      if(set)free(set.scene)
      set=build(p)
      identity=key
      props=animation=null
    }
    if(width!==w||height!==h){
      width=w;height=h
      const scale=Math.min(2,devicePixelRatio||1,1280/Math.max(w,h))
      renderer.setSize(Math.round(w*scale),Math.round(h*scale),false)
      fit=Math.min(w/4.56,h/3.91)
      camera.left=-(camera.right=w/(2*fit))
      camera.bottom=-(camera.top=h/(2*fit))
      camera.updateProjectionMatrix()
    }
    const now=performance.now()
    if(moving()&&props){
      if(!props.served&&p.served)animation={serve:true,start:now,duration:570}
      else if(props.amounts.some((n,i)=>n!==p.amounts[i])){
        const index=p.amounts.findIndex((n,i)=>n>props.amounts[i])
        animation={index,from:lastFrame,start:now,duration:index>=0?730:230}
      }
    }
    if(p.blind)set.chosen=p.chosen
    props={amounts:[...p.amounts],served:p.served,blind:p.blind}
    if(frame)cancelAnimationFrame(frame)
    repaint(now)
  }
  function dispose(){
    off()
    if(frame)cancelAnimationFrame(frame)
    if(set)free(set.scene)
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return {real:true,draw,dispose}
}

