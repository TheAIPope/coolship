// A six-bottle case. Five still in their slots, one on the bar for a closer
// look. The neck bow belongs to Louise. The loose label stays after a sale.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {restingGlass} from './drawtap.js'
import {stain} from './night-still.js'

const {PI:pi, sin, cos} = Math
const {clamp} = T.MathUtils
const lathe = (points,n=40) => new T.LatheGeometry(points.map(p => new T.Vector2(...p)),n)
const numbered = number => number?String(number).padStart(2,'0'):'✶'
const empty = phase => phase==='sold'||phase==='memory'
const reserved = phase => phase==='held'||phase==='dawn'
function picture(w,h){
  const surface = document.createElement('canvas')
  surface.width=w
  surface.height=h
  return surface.getContext('2d')
}

// Split at a word break close to the centre. Keep long player names inside
// the printable portion of the curved paper regardless of available fonts.
function print(c,{label='De Smet',number,year},brand=false){
  const w=c.canvas.width,h=c.canvas.height
  c.clearRect(0,0,w,h)
  c.textAlign='center'
  c.textBaseline='middle'
  if(brand){
    c.fillStyle='#291306'
    c.font='bold 86px Georgia,serif'
    c.fillText('DE SMET',190,69,300)
    c.fillRect(26,16,318,3)
    c.fillRect(26,117,318,3)
    c.fillStyle='#291306bf'
    c.fillRect(359,3,152,122)
    c.fillStyle='#ffedba'
    c.font='bold 122px Georgia,serif'
    c.fillText(numbered(number),434,73,137)
    c.globalCompositeOperation='destination-out'
    for(let i=0;i<2400;i++)c.fillRect(512*(i*.51723%1),128*(i*i*.34229%1),1+i%5,1)
    c.globalCompositeOperation='source-over'
    return
  }
  const paper = c.createRadialGradient(241,220,68,225,206,381)
  paper.addColorStop(0,'#fff4d4')
  paper.addColorStop(.82,'#ecd092')
  paper.addColorStop(1,'#bd8750')
  c.fillStyle=paper
  c.fillRect(0,0,w,h)
  for(let i=0;i<13500;i++){
    c.fillStyle=i%3?'#95551d1f':'#fffaec97'
    c.fillRect(512*(i*.41729%1),512*(i*i*.238997%1),1+(i%4),1+i%2)
  }
  c.strokeStyle='#7e351c'
  c.lineWidth=6
  c.strokeRect(15,15,482,482)
  c.lineWidth=2
  c.strokeRect(25,25,462,462)
  c.fillStyle='#80311c'
  c.font='bold 48px Georgia,serif'
  c.fillText('DE SMET',256,65,316)
  for(const x of [60,452]){
    c.save()
    c.translate(x,245)
    for(let i=-3;i<=3;i++){
      c.beginPath()
      c.ellipse(0,i*42,10,20,i%2?.4:-.4,0,2*pi)
      c.fill()
    }
    c.restore()
  }
  c.fillStyle='#331a0c'
  const name=String(label).trim()
  const splits=name.split('').map((ch,i)=>ch===' '?i:null).filter(Boolean)
  const mid=splits.sort((a,b)=>Math.abs(a-name.length/2)-Math.abs(b-name.length/2))[0]
  const lines=mid&&name.length>7?[name.slice(0,mid),name.slice(mid+1)]:[name]
  c.font='bold 96px Georgia,serif'
  for(let i=0;i<lines.length;i++){
    c.fillText(lines[i],256,196+(i-(lines.length-1)*.5)*87,346)
  }
  c.fillStyle='#812c18'
  c.fillRect(110,293,292,4)
  c.font='bold 125px Georgia,serif'
  c.fillText(numbered(number),256,366,246)
  c.fillStyle='#4f2e14'
  c.font='bold 46px Georgia,serif'
  c.fillText(String(year??''),256,458,256)
}

function greenGlass(){
  // Broad tavern windows on the left and narrow amber lamplight to the
  // right. Draw directly in display space, like the tasting set's glass.
  return new T.ShaderMaterial({
    vertexShader:`
      varying vec3 N,V;
      varying float y;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        N=normalMatrix*normal;
        V=-p.xyz;
        y=position.y;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 N,V;
      varying float y;
      float line(float x,float d){return d*d/(x*x+d*d);}
      void main(){
        vec3 n=normalize(N), v=normalize(V);
        float x=n.x+.009*sin(13.*y);
        float edge=1.-max(0.,dot(n,v));
        float sash=.40+.60*smoothstep(.003,.026,abs(y-.56));
        float window=(.39*line(x+.66,.042)+.19*line(x+.43,.095)+.26*line(x+.88,.031))*sash;
        float lamp=.56*line(x-.83,.037)+.27*line(x-.61,.059)+.16*line(x-.38,.13)*line(y-.68,.08);
        float shoulder=.59*line(n.y-.76,.08)*line(x-.04,.36);
        float heel=.32*line(y-.025,.009)+.12*line(y-.054,.006);
        vec3 g=vec3(.032,.048,.026)+vec3(.082,.113,.018)*edge;
        g+=vec3(.20,.16,.016)*(line(x-.71,.19)+.52*line(x+.75,.21))*line(y-.09,.13);
        g+=vec3(.81,.86,.89)*window+vec3(1.,.69,.32)*lamp;
        g+=vec3(1.,.86,.62)*(shoulder+heel+.25*edge*edge*edge);
        gl_FragColor=vec4(g,1.);
      }`
  })
}

function group(parent,x=0,y=0,z=0){
  const g=new T.Group()
  g.position.set(x,y,z)
  parent.add(g)
  return g
}
function mesh(parent,geo,mat,x=0,y=0,z=0){
  const m=new T.Mesh(geo,mat)
  m.position.set(x,y,z)
  parent.add(m)
  return m
}
function batch(parent,pieces,mat){
  const merged=mergeGeometries(pieces)
  for(const piece of pieces)piece.dispose()
  return mesh(parent,merged,mat)
}
function bow(parent){
  const tie=group(parent,.006,.782,.059)
  tie.rotation.z=-.18
  const silk=new T.MeshPhongMaterial({color:0xa31714,specular:0xff8863,shininess:27,side:T.DoubleSide})
  const v=(...p)=>new T.Vector3(...p)
  // Wavy silk strips, broad at the folds and gathered at the knot.
  const strips=[]
  for(const sign of [-1,1]){
    const loop=new T.CatmullRomCurve3([
      v(0,0,0),v(.09*sign,.049,.006),v(.147*sign,.044,-.018),
      v(.14*sign,-.004,-.041),v(.081*sign,-.016,-.022),v(0,0,-.009)
    ])
    const tail=new T.CatmullRomCurve3([
      v(0,0,0),v(.06*sign,-.08,.03),v(.117*sign,-.146,.04),v(.175*sign,-.224,.032),
      v(.198*sign,sign===1?-.321:-.262,.016)
    ])
    for(const curve of [loop,tail]){
      const strip=new T.PlaneGeometry(1,1,1,28)
      const p=strip.attributes.position
      for(let i=0;i<p.count;i++){
        const t=Math.floor(i/2)/28,a=curve.getPoint(t),d=(i%2?1:-1)*(.012+.016*sin(t*pi*.8))
        if(curve===loop)a.add(v(.24*d,d*sin(t*6.2+.82),d*cos(t*6.2+.82)))
        else a.add(v(d*sign,d*.46,d*sin(t*9)))
        p.setXYZ(i,...a.toArray())
      }
      strip.computeVertexNormals()
      strips.push(strip)
    }
  }
  batch(tie,strips,silk)
  mesh(tie,new RoundedBoxGeometry(.052,.047,.04,2,.015),silk)
  mesh(tie,lathe([[.065,-.016],[.062,.024]]),silk,0,0,-.059)
  return tie
}

function tableau(renderer,ink,brand,invalidate){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(25,1,.08,12)
  const key=new T.DirectionalLight(0xffdfb5,2.55)
  key.position.set(-2,3,2.7)
  const rim=new T.DirectionalLight(0xffc370,2.15)
  rim.position.set(2,3,-3)
  scene.add(key,rim,new T.HemisphereLight(0xffe8d3,0xe9ae83,1.03))

  const wood=new T.TextureLoader().load(window.CELLAR_ASSETS?.['materials/rough_wood.jpg']||'materials/rough_wood.jpg',invalidate)
  wood.wrapS=wood.wrapT=T.RepeatWrapping
  wood.colorSpace=T.SRGBColorSpace
  wood.anisotropy=2
  function printMap(c){
    const map=new T.CanvasTexture(c.canvas)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    return map
  }
  const label=printMap(ink),stamp=printMap(brand)
  const paper=new T.MeshLambertMaterial({map:label})
  const plank=(w,h,d,x,y,z,index=0)=>{
    const b=new RoundedBoxGeometry(w,h,d,1,.008)
    const {position:p,uv,normal:n}=b.attributes
    for(let i=0;i<uv.count;i++){
      const u=Math.abs(n.getX(i))>.7?p.getZ(i):p.getX(i)
      const v=Math.abs(n.getY(i))>.7?p.getZ(i):p.getY(i)
      uv.setXY(i,v*1.24+index*.37,u*.65+index*.31)
    }
    return b.translate(x,y,z)
  }
  const counter=[]
  for(let i=0;i<6;i++)counter.push(plank(5,.098,.42,0,-.049,i*.425-.96,i))
  batch(scene,counter,new T.MeshPhongMaterial({color:0x88654f,map:wood,specular:0x4d3521,shininess:31}))

  const wash=picture(128,128)
  const shade=wash.createRadialGradient(64,64,0,64,64,64)
  shade.addColorStop(0,'#160b04')
  shade.addColorStop(.46,'#150902d8')
  shade.addColorStop(.7,'#13050177')
  shade.addColorStop(1,'#16070100')
  wash.fillStyle=shade
  wash.fillRect(0,0,128,128)
  const shadowMat=new T.MeshBasicMaterial({map:printMap(wash),transparent:true,depthWrite:false})
  const shadow=(container,w,d,x,z)=>mesh(container,new T.PlaneGeometry(w,d).rotateX(-pi/2),shadowMat,x,.003,z)

  const crate=group(scene,-.223,0,-.24)
  const boards=[plank(1.14,.057,.787,0,.029,0)]
  const corners=[],nails=[]
  for(const s of [-1,1]){
    for(const j of [0,1]){
      const y=.15+.216*j
      boards.push(plank(1.15,.19,.044,0,y,s*.383,2*j+4+s))
      boards.push(plank(.044,.19,.72,.553*s,y,0,8+j+s))
      for(const a of [-1,1])for(const dy of [-.049,.049]){
        nails.push(new T.SphereGeometry(.012,8,5).translate(a*.532,y+dy,s*.411))
      }
    }
    for(const a of [-1,1]){
      boards.push(plank(.061,.421,.059,a*.50,.247,s*.33,a*4+s))
      corners.push(plank(.065,.38,.009,a*.532,.252,s*.408))
      corners.push(plank(.01,.38,.066,a*.578,.252,s*.373))
    }
  }
  batch(crate,boards,new T.MeshLambertMaterial({color:0xf7c896,map:wood}))
  batch(crate,corners,new T.MeshPhongMaterial({color:0x887564,map:wood,specular:0x805e39}))
  batch(crate,nails,new T.MeshPhongMaterial({color:0x956a35,specular:0xffe3ad,shininess:12}))
  mesh(crate,new T.PlaneGeometry(.73,.176),new T.MeshBasicMaterial({map:stamp,transparent:true,depthWrite:false}),-.086,.366,.406)
  shadow(crate,1.9,1.17,.035,.025)
  shadow(crate,1.58,1.09,-.046,.085)
  shadow(crate,1.77,.30,0,.355)
  mesh(crate,new T.PlaneGeometry(1.057,.716).rotateX(-pi/2),new T.MeshBasicMaterial({color:0x1c0b03,transparent:true,opacity:.68}),0,.063)

  const sash=group(crate,0,.15,0)
  const satin=new T.MeshPhongMaterial({color:0x931815,specular:0xc35731,shininess:13})
  const wrapCase=[]
  for(const s of [-1,1]){
    wrapCase.push(plank(1.18,.079,.012,0,0,s*.422))
    wrapCase.push(plank(.012,.079,.847,s*.585,0,0))
  }
  batch(sash,wrapCase,satin)
  const card=picture(384,128)
  card.fillStyle='#f4dcaa'
  card.fillRect(0,0,384,128)
  card.strokeStyle='#9d5a2a'
  card.lineWidth=3
  card.strokeRect(9,9,366,110)
  card.fillStyle='#491e0c'
  card.font='italic bold 99px Georgia,serif'
  card.textAlign='center'
  card.fillText('Adèle',192,96,307)
  const note=mesh(sash,new T.PlaneGeometry(.398,.133),new T.MeshLambertMaterial({map:printMap(card)}),.065,0,.431)
  note.rotation.z=.052

  const body=lathe([[0,.001],[.133,.001],[.151,.008],[.16,.027],[.16,.061],[.157,.504],[.154,.551],
    [.144,.59],[.124,.625],[.089,.665],[.064,.715],[.053,.766],[.044,.941],[.052,.947],
    [.052,.958],[.047,.964],[.051,.991],[.048,1.003],[.032,1.003],[.032,.969],[0,.969]],52)
  const skin=greenGlass()
  const wrap=new T.CylinderGeometry(.1587,.1607,.374,40,1,true,-1.23,2.46)
  const filled=group(crate)
  const focus=group(scene,.49,0,.374)
  const neck=lathe([[.054,.858],[.05,.931],[.057,.949],[.054,.97],[.056,.995],[.055,1.022],
    [.058,1.044],[.052,1.063],[.045,1.068],[0,1.068]],32)
  const rings=mergeGeometries([.861,.877,.948,.984,1.047].map((y,i)=>
    lathe([[i<2?.055:.058,y],[i<2?.055:.058,y+.006]],32)))
  const wax=new T.MeshPhongMaterial({color:0x9f2918,specular:0xffb379,shininess:22,bumpMap:wood,bumpScale:.0021})
  const gilt=new T.MeshPhongMaterial({color:0xe8aa57,specular:0xffe7a3,shininess:29})
  const inShade=new T.MeshLambertMaterial({map:label,color:0xd7c4a4})
  function bottle(g){
    mesh(g,body,skin)
    mesh(g,wrap,g===focus?paper:inShade,0,.314)
    const closed=group(g)
    mesh(closed,neck,wax)
    mesh(closed,rings,gilt)
    return closed
  }
  for(let i=0;i<5;i++){
    const beer=group(filled,(i%3-1)*.342,.063,i<3?-.169:.169)
    beer.rotation.y=sin(i*5.3)*.62
    bottle(beer)
  }
  const stopper=bottle(focus)
  const tie=bow(focus)
  shadow(focus,.66,.52,.032,-.013)
  shadow(focus,.47,.407,0,0)
  const keepsake=group(scene,.33,.012,.436)
  mesh(keepsake,new T.PlaneGeometry(.434,.428),paper,0,.1985).rotation.x=-.36
  shadow(keepsake,.64,.248,0,.058)
  const stand=group(scene,.099,0,.447)
  const {glass,shade:foot,uniforms,setLiquid}=restingGlass(stand,wood)
  stand.scale.setScalar(.0201)
  glass.position.y=0
  foot.position.y=.05
  // The glass rests directly on the bar. Its built-in tasting shelf is hidden.
  for(const child of stand.children)if(child!==glass&&child!==foot)child.visible=false

  return {
    update({phase,fruit},reprint){
      if(reprint)label.needsUpdate=stamp.needsUpdate=true
      filled.visible=!empty(phase)&&phase!=='shared'
      focus.visible=!empty(phase)
      keepsake.visible=empty(phase)
      tie.visible=sash.visible=reserved(phase)
      stopper.visible=phase!=='shared'
      stand.visible=phase==='shared'
      key.color.set(phase==='dawn'?0xfff2db:0xffdfb5)
      if(stand.visible){
        setLiquid(.82)
        stain(uniforms.hue.value,fruit)
      }
    },
    paint(w,h,turn,progress){
      const aspect=w/h
      camera.aspect=aspect
      camera.fov=2*Math.atan(Math.max(.238,.294/aspect))*180/pi
      camera.position.set(0,1.23,3.035)
      camera.lookAt(-.012,.496,.06)
      camera.updateProjectionMatrix()
      crate.rotation.y=-.29+turn*.15
      focus.rotation.y=-.14+turn
      keepsake.rotation.y=-.18+turn*.38
      tie.scale.setScalar(1-(1-progress)**2*cos(6*progress))
      sash.position.y=.15+.07*(1-progress)**2
      if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false)
      renderer.render(scene,camera)
    },
    dispose(){
      const resources=new Set()
      scene.traverse(item=>{
        if(item.geometry)resources.add(item.geometry)
        if(item.material)resources.add(item.material)
        if(item.material?.map)resources.add(item.material.map)
      })
      for(const r of resources)r.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
}

// Preserve the case, its stamp and the same gestures when iOS declines
// another WebGL context while the walk camera remains in the background.
function flat(canvas,ink,brand){
  const c=canvas.getContext('2d')
  let state
  function tint(x,y,w,h,colors){
    const ramp=c.createLinearGradient(x,y,x+w,y+h)
    colors.forEach((color,i)=>ramp.addColorStop(i/(colors.length-1),color))
    c.fillStyle=ramp
  }
  function bottle(x,y,scale,front){
    c.save()
    c.translate(x,y)
    c.scale(scale,scale)
    tint(-32,0,64,0,['#0b1309','#77795e','#21301a','#090f09','#1b2415','#776238','#0a1105'])
    c.beginPath()
    c.moveTo(-10,-200)
    c.lineTo(-13,-152)
    c.bezierCurveTo(-13,-130,-32,-135,-32,-104)
    c.lineTo(-32,-7)
    c.quadraticCurveTo(-32,8,32,0)
    c.lineTo(32,-104)
    c.bezierCurveTo(32,-135,13,-130,13,-152)
    c.lineTo(10,-200)
    c.fill()
    c.drawImage(ink.canvas,-29,-101,58,75)
    if(!front||state.phase!=='shared'){
      tint(-12,0,24,0,['#732213','#ef954d','#9f2819','#631809'])
      c.fillRect(-11,-215,22,42)
      c.fillStyle='#d9aa72'
      for(const t of [-211,-191,-177])c.fillRect(-12,t,24,2)
    }
    if(front&&reserved(state.phase)){
      c.fillStyle='#b42819'
      for(const s of [-1,1]){
        c.beginPath()
        c.ellipse(s*15,-159,18,8,s*-.34,0,2*pi)
        c.fill()
        c.rotate(-.54*s)
        c.fillRect(76*s-6,-142,11,62)
        c.rotate(.54*s)
      }
    }
    c.restore()
  }
  return {
    update(next){state=next},
    paint(w,h,turn){
      if(!c)return
      canvas.width=w
      canvas.height=h
      const scale=Math.min(w/320,h/260)
      c.setTransform(scale,0,0,scale,w/2,h/2)
      tint(0,10,0,105,['#342111','#9c693c','#492c1c'])
      c.fillRect(-w,10,w*2,h)
      c.fillStyle='#301807c9'
      c.fillRect(-143,66,204,22)
      if(!empty(state.phase)&&state.phase!=='shared'){
        for(let i=0;i<5;i++)bottle(-107+i%3*60+(i<3?17:0),i<3?48:78,i<3?.72:.816,false)
      }
      tint(0,0,0,92,['#945d35','#e1ad6e','#9f6536','#6e4021'])
      c.fillRect(-138,0,196,38)
      c.fillRect(-138,42,196,39)
      c.drawImage(brand.canvas,-122,4,148,33)
      c.fillStyle='#3e2719'
      for(const x of [-135,47])c.fillRect(x,0,9,80)
      if(reserved(state.phase)){
        c.fillStyle='#931815'
        c.fillRect(-138,53,196,14)
        c.fillStyle='#f4dcaa'
        c.fillRect(-51,49,68,22)
        c.fillStyle='#491e0c'
        c.textAlign='center'
        c.font='bold italic 18px Georgia,serif'
        c.fillText('Adèle',-17,66,62)
      }
      if(empty(state.phase))c.drawImage(ink.canvas,0,14,88,86)
      else bottle(84+turn*8,111,1,true)
      if(state.phase==='shared'){
        tint(-24,0,63,0,['#fffac4',/cherr|rasp/i.test(state.fruit)?'#8b130e':'#d5841e','#f7ac47','#f7df90'])
        c.fillRect(-24,37,63,77)
        c.strokeStyle='#fff8cd'
        c.strokeRect(-24,30,63,86)
      }
    },
    dispose(){}
  }
}

export function caseStill(canvas,{onTap,moving=true}={}){
  const ink=picture(512,512),brand=picture(512,128)
  let frame=0,disposed=false,turn=0,drag=null,renderer
  function invalidate(){
    if(!disposed&&!frame)frame=requestAnimationFrame(paint)
  }
  try{
    const options={alpha:true,antialias:true,powerPreference:'low-power'}
    const context=canvas.getContext('webgl2',options)
    if(context)renderer=new T.WebGLRenderer({canvas,context,...options})
  }catch{}
  const view=renderer?tableau(renderer,ink,brand,invalidate):flat(canvas,ink,brand)
  let previous,tieAt=-Infinity
  function paint(){
    frame=0
    if(disposed||!previous)return
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const scale=Math.min(window.devicePixelRatio||1,2,1100/w,850/h)
    const progress=clamp((performance.now()-tieAt)/320,0,1)
    view.paint(Math.round(w*scale),Math.round(h*scale),turn,progress)
    if(progress<1)invalidate()
  }
  function start(e){
    if(drag||e.button!==0)return
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,base:turn,moved:false}
    canvas.setPointerCapture(e.pointerId)
  }
  function move(e){
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x
    if(Math.hypot(dx,e.clientY-drag.y)>6)drag.moved=true
    if(!drag.moved)return
    turn=clamp(drag.base+dx*5.8/canvas.clientWidth,-pi,pi)
    invalidate()
  }
  function end(e){
    if(!drag||drag.id!==e.pointerId)return
    const tap=e.type==='pointerup'&&!drag.moved
    drag=null
    if(tap)onTap?.()
  }
  const old=canvas.style.touchAction
  canvas.style.touchAction='pan-y'
  const events={pointerdown:start,pointermove:move,pointerup:end,pointercancel:end,lostpointercapture:end,webglcontextrestored:invalidate}
  for(const [event,fn] of Object.entries(events))canvas.addEventListener(event,fn)
  const observer=new ResizeObserver(invalidate)
  observer.observe(canvas)
  return {
    update(next){
      if(disposed)return
      if(next.phase!==previous?.phase||next.label!==previous?.label){
        turn=0
        drag=null
      }
      if(next.phase!==previous?.phase)tieAt=moving&&next.phase==='held'&&previous?.phase==='offer'?performance.now():-Infinity
      const reprint=next.label!==previous?.label||next.year!==previous?.year||next.number!==previous?.number
      if(reprint){
        print(ink,next)
        print(brand,next,true)
      }
      view.update(next,reprint)
      previous={...next}
      invalidate()
    },
    dispose(){
      if(disposed)return
      disposed=true
      cancelAnimationFrame(frame)
      observer.disconnect()
      for(const [event,fn] of Object.entries(events))canvas.removeEventListener(event,fn)
      canvas.style.touchAction=old
      view.dispose()
    }
  }
}
