// The family tasting. A real glass and two bottle pivots share a single
// drawing surface. The corks, torn label and wax are all local textures.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {restingGlass} from './drawtap.js'
import {stain} from './night-still.js'

const {PI:pi,cos,sin}=Math
const {clamp,lerp,smoothstep}=T.MathUtils
const oak=n=>n?String(n).padStart(2,'0'):'·'
const initial=n=>String(n?.name??n??'').trim().slice(0,1).toUpperCase()
const sealed=p=>p==='seal'||p==='book'||p==='dawn'
const tones=['#792217','#114744']
const radius=.188,place=.47
const height=1.025,lip=.865
const size=.027,depth=.28
const lathe=(list,n=48)=>new T.LatheGeometry(list.map(([r,h])=>new T.Vector2(r,h)),n)
function drawing(w,h=w){
  const el=document.createElement('canvas')
  el.width=w;el.height=h
  return el.getContext('2d')
}
function wear(c,n,seed=17){
  const {width:w,height:h}=c.canvas
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  for(let i=0;i<n;i++){
    c.fillStyle=noise()<.6?'#4c230d25':'#fffcdf66'
    c.fillRect(noise()*w,noise()*h,.5+noise()*2.6,.6+noise()*3.1)
  }
}
function printLabel(c,b,i){
  const color=tones[i],cream='#ffedc4'
  const body=c.createRadialGradient(210,140,15,204,180,411)
  body.addColorStop(0,cream)
  body.addColorStop(.62,i?'#e9cf97':'#f6d79e')
  body.addColorStop(1,'#a16e3d')
  c.fillStyle=body;c.fillRect(0,0,512,512)
  c.fillStyle=color
  c.strokeStyle=color
  c.lineWidth=7;c.strokeRect(12,13,488,486)
  c.lineWidth=2;c.strokeRect(21,22,470,468)
  c.textAlign='center'
  c.font='bold 59px Georgia,serif'
  c.fillText('DE SMET',256,90,360)
  c.fillRect(46,115,420,6)
  c.fillRect(46,385,420,6)
  for(const x of [44,468]){
    c.save()
    c.translate(x,253)
    c.fillRect(-2,-103,4,206)
    for(let j=-3;j<=3;j++){
      for(const sign of [-1,1]){
        c.beginPath();c.ellipse(sign*9,29*j,6,18,sign*.55,0,2*pi);c.fill()
      }
    }
    c.restore()
  }
  c.fillStyle='#34190e'
  c.font='bold 304px Georgia,serif'
  c.fillText(oak(b.number),256,349,356)
  c.fillStyle=color
  c.fillRect(36,406,440,72)
  c.fillStyle=cream
  c.font='bold 52px Georgia,serif'
  c.fillText('P A J O T T E N L A N D',256,461,394)
  wear(c,13900,i+11)
}
function printSeal(c,d){
  c.fillStyle='#851d12';c.fillRect(0,0,384,384)
  c.strokeStyle='#f7ba65'
  for(const r of [172,157]){
    c.lineWidth=r===172?9:3
    c.beginPath();c.arc(192,192,r,0,2*pi);c.stroke()
  }
  c.fillStyle='#ffe2a2'
  c.textAlign='center'
  c.font='bold italic 149px Georgia,serif'
  c.fillText(initial(d.maker)+'·'+initial(d.heir),192,234,277)
  for(const y of [94,290]){
    for(let i=-1;i<=1;i++){
      c.beginPath();c.ellipse(192+i*34,y+3,i===0?9:5,i===0?20:14,i*.91,0,2*pi);c.fill()
    }
  }
  wear(c,3200)
}
function group(parent,x=0,y=0,z=0){
  const o=new T.Group()
  o.position.set(x,y,z);parent.add(o)
  return o
}
function mesh(parent,geometry,material,x=0,y=0,z=0){
  const o=new T.Mesh(geometry,material)
  o.position.set(x,y,z);parent.add(o)
  return o
}
function bunch(parent,geos,material){
  const joined=mergeGeometries(geos)
  for(const g of geos)g.dispose()
  return mesh(parent,joined,material)
}
function texture(c){
  const map=new T.CanvasTexture(c.canvas)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=3
  return map
}
function spirit(b,weight=1){
  const p=b.profile
  const tint=new T.Vector3(.055+(p?.[3]??29)*.0021,.78+(p?.[3]??29)*.0057-(p?.[2]??36)*.007,2.37+(p?.[3]??29)*.004)
  stain(tint,b.fruit,p)
  return tint.multiplyScalar(weight)
}
// Resolve the fractional last measure while it is falling. Mix absorbance
// rather than surface colours so a little cherry beer tints all four pours.
function recipe(d,t){
  const parts=[0,0]
  const side=d.pours.at(-1)??0
  const flow=smoothstep(t,.34,.725)
  d.pours.forEach((k,i)=>parts[k]+=i===d.pours.length-1?flow:1)
  const n=parts[0]+parts[1]
  const hue=spirit(d.left,parts[0]).add(spirit(d.right,parts[1])).multiplyScalar(1/Math.max(.001,n))
  return {hue,side,level:n*.212,
    jet:smoothstep(t,.29,.365)*(1-smoothstep(t,.642,.715)),
    tip:smoothstep(t,0,.30)*(1-smoothstep(t,.72,1))}
}
function skin(i){
  // Reflected window, mullions and amber lamplight rotate around the neck.
  return new T.ShaderMaterial({
    uniforms:{tone:{value:i?new T.Vector3(.055,.144,.078):new T.Vector3(.23,.077,.013)}},
    vertexShader:`
    varying vec3 N, V, P;
    void main(){
      P=position;N=normalMatrix*normal;
      vec4 point=modelViewMatrix*vec4(position,1.);
      V=-point.xyz;
      gl_Position=projectionMatrix*point;
    }`,
    fragmentShader:`
    uniform vec3 tone;
    varying vec3 N, V, P;
    float line(float x,float d){return d*d/(x*x+d*d);}
    void main(){
      vec3 n=normalize(N),v=normalize(V);
      float edge=1.-max(0.,dot(n,v));
      float y=P.y;
      float x=n.x+.011*sin(24.*y+P.x*40.)+.004*sin(60.*y);
      float tall=.24+.76*smoothstep(.001,.017,abs(y-.54));
      float light=tall*(.51*line(x+.677,.044)+.18*line(x+.492,.085)+.38*line(x+.886,.027));
      float warm=.67*line(x-.861,.031)+.21*line(x-.61,.062)+.29*line(x-.28,.093)*line(y-.68,.112);
      float shoulder=.38*line(n.y-.76,.077)*line(x+.09,.36);
      float heel=.30*line(y-.027,.008)+.14*line(y-.059,.005)+.33*line(y-1.01,.008);
      vec3 colour=vec3(.023,.032,.019)+tone*(.24+.83*edge+.56*line(y-.07,.09));
      colour+=vec3(.83,.94,1.)*light+vec3(1.,.74,.42)*warm;
      colour+=vec3(.95,.88,.66)*(heel+shoulder+.24*edge*edge*edge);
      gl_FragColor=vec4(colour,1.);
    }`
  })
}

function workbench(renderer,labels,wax,redraw){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(24,1,.08,12)
  const light=new T.DirectionalLight(0xffe0bd,2.73)
  light.position.set(-2,3,3.8)
  const rim=new T.DirectionalLight(0xffce88,2.56)
  rim.position.set(1.5,2,-3)
  scene.add(light,rim,new T.HemisphereLight(0xffead3,0xefab7c,.94))
  const wood=new T.TextureLoader().load(window.CELLAR_ASSETS?.['materials/rough_wood.jpg']||'materials/rough_wood.jpg',redraw)
  wood.wrapS=wood.wrapT=T.RepeatWrapping;wood.colorSpace=T.SRGBColorSpace
  wood.anisotropy=2
  const boards=[]
  for(let i=0;i<6;i++){
    const board=new RoundedBoxGeometry(5,.126,.423,1,.009)
    const {position:p,uv}=board.attributes
    for(let j=0;j<p.count;j++)uv.setXY(j,p.getZ(j)*1.55+i*.342,p.getX(j)*.54+i*.36)
    boards.push(board.translate(0,-.063,i*.424-.92))
  }
  const plank=new T.MeshPhongMaterial({map:wood,color:0x99674b,specular:0x5c3f25,shininess:28})
  bunch(scene,boards,plank)
  const dark=drawing(128)
  const wash=dark.createRadialGradient(64,64,0,64,64,64)
  for(const [pos,shade] of [[0,'#110502'],[.41,'#100603df'],[.63,'#160a0466'],[1,'#230b0300']])wash.addColorStop(pos,shade)
  dark.fillStyle=wash;dark.fillRect(0,0,128,128)
  const soft=new T.MeshBasicMaterial({map:texture(dark),transparent:true,depthWrite:false})
  function shadow(x,z,w,d){
    return mesh(scene,new T.PlaneGeometry(w,d).rotateX(-pi/2),soft,x,.002,z)
  }
  const amber=new T.MeshPhongMaterial({color:0xc88b3d,specular:0xffe5ac,shininess:26})
  const body=lathe([[0,.001],[.157,.001],[.177,.008],[radius,.031],[radius,.078],[.185,.51],[.183,.568],
    [.178,.602],[.168,.624],[.142,.662],[.104,.698],[.083,.734],[.069,.77],[.061,.827],
    [.052,.963],[.062,.971],[.062,.982],[.053,.987],[.0595,.995],[.06,1.019],[.056,height],[.039,height],[.039,.973],[0,.968]])
  const label=new T.CylinderGeometry(.1865,.189,.399,40,1,true,-1.122,2.244)
  const neck=lathe([[.068,.803],[.062,.853],[.061,.898],[.058,.935]])
  const strips=mergeGeometries([.806,.829,.906,.925].map((y,j)=>
    lathe([[j<2?.069:.061,y],[j<2?.069:.061,y+.006]])))
  const collar=lathe([[.064,.844],[.064,.855],[.061,.865]])
  const bottles=labels.map((c,i)=>{
    const side=i===0?-1:1
    const pivot=group(scene),bottle=group(pivot)
    mesh(bottle,body,skin(i))
    const map=texture(c)
    mesh(bottle,label,new T.MeshLambertMaterial({map}),0,.336)
    mesh(bottle,neck,new T.MeshPhongMaterial({color:tones[i],specular:0xa88766,shininess:20,bumpMap:wood,bumpScale:.002}))
    mesh(bottle,strips,amber)
    mesh(bottle,collar,amber)
    const contact=group(scene)
    contact.add(shadow(side*place,0,.62,.52),shadow(side*place+.068,-.023,.85,.68),
      shadow(side*place,0,.51,.48))
    return {pivot,bottle,map,side,contact}
  })
  const cork=new T.MeshPhongMaterial({color:0xdda55e,map:wood,bumpMap:wood,bumpScale:.0029})
  const corks=[]
  for(const side of [-1,1]){
    const x=.47*side,z=.477
    corks.push(new T.CylinderGeometry(.061,.047,.159,20).rotateZ(pi/2).rotateY(.53*side).translate(x,.058,z))
    const cast=shadow(x,z,.35,.205);cast.rotation.y=.53*side
    shadow(x,z,.281,.143).rotation.y=.53*side
  }
  bunch(scene,corks,cork)
  const stage=group(scene,0,0,depth)
  const {glass,shade,uniforms,setLiquid}=restingGlass(stage,wood)
  stage.scale.setScalar(size)
  glass.position.y=0;shade.position.y=.08
  for(const child of stage.children)if(child!==glass&&child!==shade)child.visible=false

  // Thin amber or ruby thread. A slightly curved centre and thinning width
  // follow the accelerating flow from neck to moving beer surface.
  const jet=new T.CylinderGeometry(1,1,1,12,14,true)
  const base=jet.attributes.position.clone()
  const liquid=new T.ShaderMaterial({
    uniforms:{pigment:{value:new T.Vector3()},clock:{value:0}},
    vertexShader:`
      varying float x, y;
      void main(){
        x=(normalMatrix*normal).x;
        y=uv.y;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying float x, y;
      uniform vec3 pigment;
      uniform float clock;
      float band(float v,float w){return w*w/(v*v+w*w);}
      void main(){
        float glint=.49*band(x+.58,.21)+.28*band(x-.71,.14);
        float ripple=sin(clock*57.+17.*y);
        vec3 beer=exp(-pigment*(1.22+.38*x+.095*ripple));
        gl_FragColor=vec4(beer*vec3(.94,.91,.69)+vec3(1.,.89,.67)*glint,1.);
      }`
  })
  const fall=mesh(scene,jet,liquid)
  fall.frustumCulled=false

  const seal=group(scene,0,.21,depth+.20)
  const strip=mesh(seal,new T.CylinderGeometry(.181,.176,.068,40,1,true,-1.82,3.64),
    new T.MeshPhongMaterial({color:0x811c14,specular:0xc25b35,shininess:16,side:T.DoubleSide}),0,0,-.20)
  const stamp=texture(wax)
  const crimson=new T.MeshPhongMaterial({color:0x8d1a11,specular:0xdc6d57,shininess:24})
  const rimSeal=lathe([[.001,-.012],[.099,-.012],[.106,-.009],[.105,.01],[.097,.018],[.091,.017],[.001,.017]],64)
  const v=rimSeal.attributes.position
  for(let i=0;i<v.count;i++){
    const a=Math.atan2(v.getX(i),v.getZ(i))
    const r=1+.045*sin(7*a)+.036*cos(5*a)+.029*sin(11*a)
    v.setXYZ(i,v.getX(i)*r,v.getY(i),v.getZ(i)*r)
  }
  rimSeal.computeVertexNormals()
  mesh(seal,rimSeal,crimson).rotation.x=pi/2
  const medallion=mesh(seal,new T.CircleGeometry(.091,56),new T.MeshLambertMaterial({map:stamp}),0,0,.0185)
  medallion.rotation.z=-.09
  rimSeal.computeBoundingSphere()
  strip.renderOrder=5
  return {
    paint(w,h,d,t,turn){
      const {side,hue,level,jet:run,tip}=recipe(d,t)
      const aspect=w/h
      camera.aspect=aspect
      camera.fov=2*Math.atan(Math.max(.186,.217/aspect))*180/pi
      camera.position.set(0,1.205,3.70)
      camera.lookAt(0,.50,.10)
      camera.updateProjectionMatrix()
      const dawn=d.phase==='dawn'||d.phase==='book'
      light.color.set(dawn?0xfff0d8:0xffdeb3)
      light.intensity=(dawn?3.2:2.73)+tip*.45
      rim.intensity=(dawn?3.17:2.56)+.64*run
      for(const [i,{pivot,bottle,contact,side:dir}] of bottles.entries()){
        const a=side===i?tip:0
        const angle=dir*a*(1.77+.18*smoothstep(t,.29,.72))
        // Travel around the shoulder, then turn about the mouth. The
        // elbow rises faster than the lip to clear the rim of the glass.
        pivot.rotation.z=angle
        pivot.position.set(lerp(dir*place,dir*.127,a)+sin(angle)*height,
          lerp(height,lip,a)+.17*sin(a*pi)-cos(angle)*height,lerp(0,depth,a))
        bottle.rotation.y=(turn[i]-dir*.15)*(1-a)
        contact.visible=a<.065
      }
      seal.visible=sealed(d.phase)&&t>.8
      setLiquid(level)
      uniforms.hue.value.copy(hue)
      uniforms.time.value=2*t
      uniforms.side.value=side?1:-1
      uniforms.pour.value=run
      uniforms.swirl.value=.19*run*sin(t*pi*13)
      fall.visible=run>.005
      if(fall.visible){
        const p=jet.attributes.position
        liquid.uniforms.pigment.value.copy(spirit(side?d.right:d.left))
        liquid.uniforms.clock.value=t
        for(let j=0;j<p.count;j++){
          const f=.5-base.getY(j)
          const r=.022*Math.sqrt(run/(1+f))*(1+.057*sin(49*t-f*4))
          const x=(side?1:-1)*(.127-.065*Math.sqrt(f)+.002*sin(41*t-f*11))
          const top=lerp(height,lip,tip)+.17*sin(tip*pi)
          p.setXYZ(j,r*base.getX(j)+x,lerp(top-.015,(1.84+uniforms.fill.value)*size,f),depth+r*base.getZ(j))
        }
        p.needsUpdate=true
      }
      if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false)
      renderer.render(scene,camera)
    },
    update(){
      for(const b of bottles)b.map.needsUpdate=true
      stamp.needsUpdate=true
    },
    dispose(){
      const all=new Set([wood])
      scene.traverse(o=>{
        if(o.geometry)all.add(o.geometry)
        if(o.material)all.add(o.material)
        if(o.material?.map)all.add(o.material.map)
      })
      for(const r of all)r.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
}

// Keep the same surfaces, hit regions and colours when WebGL is unavailable.
function paper(canvas,labels,wax){
  const c=canvas.getContext('2d')
  const tint=(x,y,w,h,...colours)=>{
    const ramp=c.createLinearGradient(x,y,x+w,y+h)
    colours.forEach((s,i)=>ramp.addColorStop(i/(colours.length-1),s))
    c.fillStyle=ramp
  }
  function bottle(i,turn){
    c.save()
    c.translate(i?96:-96,53)
    tint(-38,0,76,0,'#0d1009','#85807a',i?'#173024':'#42210f','#0a1109','#1a1a0b','#694220','#0c0b06')
    c.beginPath()
    c.moveTo(-11,-184);c.lineTo(-14,-137)
    c.bezierCurveTo(-17,-118,-38,-121,-38,-93)
    c.lineTo(-38,-8);c.quadraticCurveTo(-37,12,38,0);c.lineTo(38,-93)
    c.bezierCurveTo(38,-121,17,-118,14,-137)
    c.lineTo(11,-184)
    c.closePath();c.fill()
    c.save()
    c.clip()
    c.translate(sin(turn)*33,-97)
    c.scale(Math.max(.01,cos(turn)),1)
    c.drawImage(labels[i].canvas,-33,0,66,78)
    c.restore()
    c.fillStyle=tones[i];c.fillRect(-12,-171,24,25)
    c.fillStyle='#c49758'
    for(const y of [-170,-162,-149])c.fillRect(-12,y,24,2)
    c.fillStyle='#111009'
    c.beginPath();c.ellipse(0,-183,11,2.5,0,0,2*pi);c.fill()
    c.strokeStyle='#7d6e4d';c.lineWidth=1.5;c.stroke()
    c.restore()
  }
  return {
    update(){},
    paint(w,h,d,t,turn){
      if(!c)return
      canvas.width=w;canvas.height=h
      const s=Math.min(w/320,h/260)
      c.setTransform(s,0,0,s,w/2,h/2+15*s)
      tint(0,10,0,119,'#2c160d','#995c33','#522d16','#311b10')
      c.fillRect(-w,0,2*w,h)
      c.fillStyle='#14090575'
      for(const x of [-93,0,94]){
        c.beginPath();c.ellipse(x,x?57:79,50,9,0,0,2*pi);c.fill()
      }
      for(const i of [0,1])bottle(i,turn[i])
      const {hue,level}=recipe(d,t)
      tint(-45,0,92,0,'#ffe5bd99','#ffedda20','#ffe8d835','#e8f1ff20','#ffe5bd99')
      c.beginPath();c.moveTo(-44,-42);c.lineTo(-33,77);c.quadraticCurveTo(0,84,33,77)
      c.lineTo(44,-42);c.closePath();c.fill();c.strokeStyle='#fff0cc';c.stroke()
      c.save();c.clip()
      if(level){
        const y=69-level*109
        const r=165+30*hue.x,g=148-53*hue.y
        tint(-42,0,84,0,'#f6bf70','rgb('+r+','+g+',24)','#ffb95b')
        c.fillRect(-46,y,92,72-y)
        c.fillStyle='#ffe8b7';c.fillRect(-44,y,90,3)
      }
      if(sealed(d.phase)){c.fillStyle='#9e2416';c.fillRect(-47,36,91,15)}
      c.restore()
      c.beginPath();c.ellipse(0,-42,44,6,0,0,2*pi);c.stroke()
      if(sealed(d.phase)){
        c.beginPath();c.arc(0,44,22,0,2*pi);c.clip();c.drawImage(wax.canvas,-22,22,44,44)
      }
    },
    dispose(){}
  }
}

export function heirStill(canvas,{onTap,moving=true}={}){
  let disposed=false,frame=0,renderer,current,drag,mark=-Infinity
  const labels=[drawing(512),drawing(512)],wax=drawing(384),turn=[0,0]
  const request=()=>{if(!disposed&&!frame)frame=requestAnimationFrame(paint)}
  try{
    const options={alpha:true,antialias:true,powerPreference:'low-power'}
    const context=canvas.getContext('webgl2',options)
    if(context)renderer=new T.WebGLRenderer({canvas,context,...options})
  }catch{}
  const view=renderer?workbench(renderer,labels,wax,request):paper(canvas,labels,wax)
  function paint(){
    frame=0
    if(disposed||!current)return
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const k=Math.min(window.devicePixelRatio||1,2,1050/w,900/h)
    const ratio=clamp((performance.now()-mark)/720,0,1)
    view.paint(Math.round(w*k),Math.round(h*k),current,ratio,turn)
    if(ratio<1)request()
  }
  function down(e){
    if(drag||e.button!==0)return
    const box=canvas.getBoundingClientRect()
    const x=(e.clientX-box.left-box.width/2)/Math.min(box.width,box.height*1.17)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,side:Math.abs(x)<.155?2:x<0?0:1,base:turn.slice()}
    canvas.setPointerCapture(e.pointerId)
  }
  function move(e){
    if(!drag||drag.id!==e.pointerId)return
    const diff=e.clientX-drag.x
    if(Math.hypot(diff,e.clientY-drag.y)>6)drag.moved=true
    if(!drag.moved)return
    for(let i=0;i<2;i++)if(drag.side===i||drag.side===2)turn[i]=drag.base[i]+diff*9/canvas.clientWidth
    request()
  }
  function end(e){
    if(!drag||drag.id!==e.pointerId)return
    const {moved,side}=drag
    drag=null
    if(!moved&&e.type==='pointerup')onTap?.(side)
  }
  const events={pointerdown:down,pointermove:move,pointerup:end,pointercancel:end,lostpointercapture:end,webglcontextrestored:request}
  const old=canvas.style.touchAction
  canvas.style.touchAction='pan-y'
  for(const [name,fn] of Object.entries(events))canvas.addEventListener(name,fn)
  const observer=new ResizeObserver(request)
  observer.observe(canvas)
  let artKey
  return {
    update(d){
      if(disposed)return
      const pours=[...(d.pours??[])]
      const next={...d,left:d.left||{},right:d.right||{},pours}
      const key=[next.left.number,next.right.number,initial(d.maker),initial(d.heir)].join('/')
      if(key!==artKey){
        artKey=key
        printLabel(labels[0],next.left,0)
        printLabel(labels[1],next.right,1)
        printSeal(wax,d)
        view.update()
      }
      const previous=current?.pours
      const same=previous?.join()===pours.join()
      const finishing=same&&current?.phase==='mix'&&d.phase==='seal'
      if(!finishing&&(current?.phase!==d.phase||!same)){
        const added=previous&&pours.length===previous.length+1&&previous.every((id,i)=>id===pours[i])
        mark=renderer&&moving&&added&&current.phase==='mix'?performance.now():-Infinity
        turn.fill(0)
      }
      current=next
      request()
    },
    dispose(){
      if(disposed)return
      disposed=true
      observer.disconnect()
      for(const [name,fn] of Object.entries(events))canvas.removeEventListener(name,fn)
      canvas.style.touchAction=old
      cancelAnimationFrame(frame);view.dispose()
    }
  }
}
