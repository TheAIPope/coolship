// Open Doors. Six bottles, three cellars. Baked glass reflections and printed
// labels share a single atlas. Only the short pour needs more than one frame.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const {PI,min,max,sin,cos}=Math
const span=8.82,step=span/3,cx=i=>(i-1)*step
const h=3.52,r=.559,wide=320,tall=1024
const shape=[[0,0],[.49,0],[.546,.03],[r,.096],[r,1.89],[.55,2.01],
  [.53,2.09],[.49,2.17],[.345,2.37],[.276,2.48],[.245,2.58],
  [.202,2.94],[.192,3.26],[.221,3.28],[.223,3.34],[.211,3.37],
  [.216,3.41],[.233,3.43],[.225,3.50],[.209,h],[0,h]]
const wax=['#bc8029','#a12728','#147266']
const inks=['#321804','#ffdda0','#ffdf99']
function surface(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')
}
function wash(g,...palette){
  for(let i=0;i<palette.length;i++)g.addColorStop(i/(palette.length-1),palette[i])
  return g
}
function oval(c,x,y,w,h,ink){
  c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);c.fillStyle=ink;c.fill()
}
function glow(c,x,y,r,...colors){
  c.fillStyle=wash(c.createRadialGradient(x,y,0,x,y,r),...colors)
  c.fillRect(x-r,y-r,r*2,r*2)
}
function bottle(c,i){
  c.save()
  c.translate(i*wide,0)
  const band=(y,d,...colors)=>{
    c.fillStyle=wash(c.createLinearGradient(0,0,wide,0),...colors)
    c.fillRect(0,y,wide,d)
  }
  // Long window reflections taper beneath the shoulder of the bottle.
  band(0,tall,'#070905','#414427','#212d18','#120f07','#060807','#0a0c07','#473114','#080604')
  band(0,tall,'#ffbb695d','#ffffff00','#3020021c','#62773280','#18130500','#05030203','#120e01a3')
  for(const [x,y,w,d,ink] of [[56,238,24,311,'#9ed2ed4b'],[51,318,5,95,'#d0f0f5a1'],
    [37,342,2,72,'#fffde979'],[207,198,3,129,'#ffeaae7c'],[255,330,10,109,'#ffbb4754'],
    [287,405,2,540,'#ebc0788f'],[93,285,1,320,'#aacde781']])oval(c,x,y,w,d,ink)
  for(const [x,y,m] of [[69,358,38],[239,346,22],[149,302,14],[274,390,10]]){
    glow(c,x,y,m,'#fff0c2a8','#ffcc8721','#ffa93d00')
    oval(c,x,y,m*.16,m*.09,'#fff2c2ee')
  }
  // Cream paper, lacquer red and bottle green. A different orchard mark
  // keeps the three houses distinct even in the absence of colour.
  const ink=inks[i]
  c.fillStyle=['#f8d68a','#af1f27','#17675b'][i]
  c.fillRect(0,448,320,414)
  c.strokeStyle=ink;c.lineWidth=5;c.strokeRect(8,461,304,388)
  c.lineWidth=2;c.strokeRect(16,469,288,372)
  c.beginPath();c.arc(160,633,109,0,PI*2);c.stroke()
  c.lineWidth=4;c.beginPath();c.arc(160,633,101,0,PI*2);c.stroke()
  c.save()
  c.translate(160,635)
  c.lineCap='round';c.lineJoin='round'
  c.fillStyle=ink;c.lineWidth=8
  if(i===0){
    c.beginPath();c.moveTo(-2,-48)
    c.bezierCurveTo(-38,-45,-14,-16,-43,9)
    c.bezierCurveTo(-87,84,77,91,49,12)
    c.bezierCurveTo(13,-30,40,-47,-2,-48);c.fill()
    c.beginPath();c.moveTo(-3,-46);c.quadraticCurveTo(0,-72,14,-76);c.stroke()
    c.rotate(.56);oval(c,-51,-34,25,10,ink)
  }else if(i===1){
    oval(c,-39,24,32,33,ink);oval(c,34,37,33,34,ink)
    c.beginPath();c.moveTo(-40,10);c.quadraticCurveTo(-41,-17,14,-65)
    c.quadraticCurveTo(24,-14,36,8);c.stroke()
    c.rotate(-.5);oval(c,12,-64,30,9,ink)
  }else{
    // A spreading oak over a short trunk.
    for(const [x,y] of [[-42,-11],[-23,-37],[16,-43],[36,-26],[48,-7],[0,-13]])oval(c,x,y,30,29,ink)
    c.beginPath();c.moveTo(0,1);c.lineTo(0,56);c.moveTo(-36,56);c.lineTo(36,56)
    c.moveTo(-43,5);c.lineTo(0,31);c.lineTo(36,6);c.stroke()
  }
  c.restore()
  c.fillStyle=ink;c.textAlign='center';c.font='600 37px Georgia,serif'
  c.fillText(i===1?'K R I E K':'L A M B I C',160,793,238)
  c.font='bold 23px Georgia,serif';c.fillText('P A J O T T E N L A N D',160,506,221)
  for(let j=0;j<2000;j++){
    c.fillStyle=j%2?'#3f1d0452':'#faf9db33'
    c.fillRect((j*43.1)%320,451+(j*j*17.5)%411,1.2,1.7)
  }
  c.fillStyle=wax[i];c.fillRect(0,0,320,195)
  for(const y of [0,18,30,53,146,158,187,438,871])band(y,6,'#65412b','#ffe5a3','#b77c32','#ffdda0','#925426')
  for(let j=0;j<14;j++){
    c.fillStyle='#2415047f';c.fillRect(1+23*j,5,8,17)
  }
  band(0,196,'#160d09ba','#ffdfb954','#33300b0c','#00060194','#ecb15a32','#22190ac4')
  c.font='bold 84px Georgia,serif';c.fillStyle='#ffdf96';c.save();c.translate(160,124);c.scale(1.7,1);c.fillText('97',0,0);c.restore()
  band(448,414,'#0e1009df','#2019034e','#ffeff22d','#2c13030d','#2107044d','#070b05ba')
  c.fillStyle=wash(c.createLinearGradient(0,795,0,1000),'#18100200','#281406b8','#0e0705ee')
  c.fillRect(0,795,320,229)
  c.restore()
}
function wall(c,photo,oak,stop){
  const {width:w,height:h}=c.canvas
  const hue=['#e79433','#acf0ff','#f8873b'][stop]
  c.fillStyle=['#61391a','#4f5d67','#351f18'][stop];c.fillRect(0,0,w,h)
  if(photo.naturalWidth){
    c.save();c.filter='blur(6px)'
    if(stop===2){
      for(let j=0;j<3;j++){
        const i=2+j
        c.drawImage(photo,(i%3)*512,Math.floor(i/3)*512,512,512,j*438-63,58,454,454)
      }
    }else c.drawImage(photo,-32,-45,w+64,h*1.03)
    c.restore()
  }
  c.fillStyle='#150b0852';c.fillRect(0,0,w,h)
  for(let n=0;n<22;n++){
    const x=w*(.5+.48*sin(14.34*(n+stop))),y=h*(.37+.21*cos(17*n))
    const radius=1+6*(1+sin(n*33))
    glow(c,x,y,radius*3,hue+'8a',hue+'33',hue+'00')
    oval(c,x,y,radius,radius,'#ffdf9b70')
  }
  glow(c,stop===1?175:706,183,411,hue+'6b',hue+'26',hue+'00')
  if(stop===2){
    c.save();c.translate(w/2,0)
    for(let x of [-395,395]){
      glow(c,x,118,162,'#ffffd1c9','#ff8b2778','#f5892600')
      c.fillStyle='#24120c';c.fillRect(x-3,0,6,70)
      oval(c,x,88,28,18,'#ffefd8')
      oval(c,x,79,57,11,'#30180e')
      glow(c,x,99,67,'#ffffdfa0','#ffb54c59','#ffa91900')
    }
    c.restore()
  }
  const top=481
  c.fillStyle='#452617';c.fillRect(0,top,w,h)
  if(oak.naturalWidth){
    c.save();c.translate(0,h);c.rotate(-PI/2)
    c.drawImage(oak,0,0,h-top,w);c.restore()
  }
  c.fillStyle=wash(c.createLinearGradient(0,top,0,h),'#4b230c8e','#160b06fd','#4e2914ba')
  c.fillRect(0,top,w,h-top)
  glow(c,w/2,h/2,740,'#130d0500','#210e0104','#0a0604cf')
}
function rail(c,oak){
  const {width:w,height:h}=c.canvas
  c.fillStyle='#8b5f34';c.fillRect(0,0,w,h)
  if(oak.naturalWidth){
    c.save();c.translate(0,h);c.rotate(-PI/2);c.drawImage(oak,0,0,h,w);c.restore()
  }
  c.fillStyle=wash(c.createLinearGradient(0,0,0,h),'#b17736bd','#562f11ac','#391701c9','#190b05df')
  c.fillRect(0,0,w,h)
  for(let i=0;i<84;i++){
    const x=(i*353.91)%w,y=2+((i*i*27.67)%(h-3)),l=7+57*(1+sin(i*72))
    c.fillStyle=i%3?'#230e0a3b':'#fed38a2b'
    c.fillRect(x,y,l,1)
  }
  for(let x of [19,409,791,1181]){
    c.fillStyle=wash(c.createLinearGradient(x-20,0,x+20,0),'#1f1513','#7f5133','#4b2f1d','#19100b')
    c.fillRect(x-19,0,38,h)
    for(let y of [26,h-27]){
      oval(c,x,y+2,10,11,'#160a05')
      oval(c,x,y,9,9,'#b67e3a')
      oval(c,x-1,y-3,6,4,'#e0af60')
    }
  }
  c.fillStyle='#ffeab883';c.fillRect(0,0,w,4)
  for(let i=0;i<3;i++){
    const x=(i+.5)*400
    c.fillStyle='#130b07b2';c.fillRect(x-112,22,224,62)
    c.strokeStyle='#ac7d3e';c.lineWidth=3;c.strokeRect(x-112,21,224,62)
    c.fillStyle='#ffe1a5';c.textAlign='center';c.font='bold 36px Georgia,serif'
    c.fillText(['I','II','III'][i],x,65)
    for(const a of [-1,1])oval(c,x+a*94,51,4,4,'#deb774')
  }
}
const beer=['#e29521','#a31d26','#b56a1c']
const base=.655,top=2.39
const glassX=q=>cx(q.pour)+(q.stock[q.pour] ? .635 : 0)
function pourState(t){
  const fill=min(t/.83,1)
  return {y:base+(top-base)*fill,stream:min(1,(1-t)*7)}
}
function fallback(c,bg,art,wood){
  // Project each label through the same lathed profile, once. This keeps
  // the window reflection smooth across the shoulder even without WebGL.
  const cut=surface(wide*3,tall)
  for(let n=1;n<shape.length;n++){
    const [a,b]=shape[n-1],[d,e]=shape[n]
    if(e===b)continue
    const last=Math.round(tall*(1-b/h))
    for(let j=Math.round(tall*(1-e/h));j<last;j++){
      const x=.5*wide/r*(a+(d-a)*(h*(1-j/tall)-b)/(e-b))
      for(let i=0;i<3;i++)cut.drawImage(art.canvas,i*wide,j,wide,1,(i+.5)*wide-x,j,2*x,1)
    }
  }
  return {
    changed(){},dispose(){},
    draw(w,height,q,t){
      if(c.canvas.width!==w||c.canvas.height!==height){c.canvas.width=w;c.canvas.height=height}
      const crop=min(750,1200*height/w)
      c.drawImage(bg.canvas,0,(750-crop)/2,1200,crop,0,0,w,height)
      c.save()
      const k=w/span
      c.translate(w*.5,height*.5);c.scale(k,-k);c.translate(0,-1.82)
      c.fillStyle='#241308';c.fillRect(-4.29,.32,8.58,.62)
      function plate(src,x,y,wide,h,sx=0,sw=src.width){
        c.save();c.scale(1,-1)
        c.drawImage(src,sx,0,sw,src.height,x,-y-h,wide,h);c.restore()
      }
      for(let x of [-4.25,-1.47,1.47,4.25]){
        c.fillStyle='#442517';c.fillRect(x-.077,.45,.154,.58)
      }
      for(let i=0;i<3;i++){
        const picked=i===q.selected
        for(let j=0;j<q.stock[i];j++){
          plate(cut.canvas,cx(i)+(j-.5)*1.27-r,picked ? .202 : .077,r*2,h,i*wide,wide)
        }
      }
      plate(wood.canvas,-4.32,.015,8.64,.67)
      if(q.selected>=0){
        c.lineWidth=.033;c.strokeStyle='#ffe19d'
        c.strokeRect(2.88*(q.selected-1)-.81,.16,1.62,.38)
      }
      if(q.pour>=0){
        c.translate(glassX(q),0)
        c.beginPath();c.rect(-.6,.683,1.2,5);c.clip()
        const {y,stream}=pourState(t)
        c.fillStyle='#e2cab52d';c.fillRect(-.48,.49,.96,2.1)
        oval(c,0,.63,.47,.044,'#ffdfa0be')
        oval(c,0,2.59,.48,.052,'#fff0dc91')
        c.fillStyle=wash(c.createLinearGradient(-.46,0,.46,0),'#311104',beer[q.pour],'#50150a')
        c.fillRect(-.46,base,.92,y-base)
        c.lineWidth=.022;c.strokeStyle='#fff4d0';c.strokeRect(-.48,.49,.96,2.1)
        c.fillStyle='#ffffff89';c.fillRect(-.406,.55,.045,2)
        if(stream){c.fillStyle=beer[q.pour];c.fillRect(-.06*stream,y,.12*stream,4)}
        oval(c,0,y,.46,.085,'#edc283')
        oval(c,0,y+.042,.46,.063,'#fff1c8')
      }
      c.restore()
    }
  }
}
function build(renderer,bg,art,wood){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(15,2,.5,52)
  camera.position.set(0,6.3,28);camera.lookAt(0,1.82,0)
  const textured=c=>{
    const t=new T.CanvasTexture(c.canvas)
    t.colorSpace=T.SRGBColorSpace
    return t
  }
  const back=textured(bg),face=textured(wood),label=textured(art)
  scene.background=back
  const group=new T.Group()
  scene.add(group)
  function add(geo,material,parent=scene){
    const o=new T.Mesh(geo,material);parent.add(o);return o
  }
  const basic=(color,m={})=>new T.MeshBasicMaterial({color,...m})
  const spec=(color,m={})=>new T.MeshPhongMaterial({color,shininess:42,specular:0x766352,...m})
  const box=(x,y,z,w,h,d)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
  const spin=(s,n=44)=>new T.LatheGeometry(s.map(p=>new T.Vector2(...p)),n,-PI)
  const shell=[box(0,.44,-.73,8.58,.7,.1),box(0,.024,0,8.58,.09,1.45)]
  for(const x of [-4.22,-1.47,1.47,4.22])shell.push(box(x,.55,0,.14,1.06,1.53))
  const rear=mergeGeometries(shell),uv=rear.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,.047+uv.getX(i)*.016,.04+uv.getY(i)*.91)
  add(rear,spec(0xb7a197,{map:face,specular:0x211911}))
  const rail=box(0,.36,.77,8.58,.676,.13),tex=rail.attributes.uv
  for(let i=0;i<tex.count;i++)if(rail.attributes.normal.getZ(i)<.5)tex.setY(i,.91+tex.getY(i)*.06)
  add(rail,basic(0xffffff,{map:face}))
  const mark=add(mergeGeometries([box(0,.19,0,1.62,.031,.012),box(0,-.19,0,1.62,.031,.012),
    box(-.8,0,0,.032,.41,.012),box(.8,0,0,.032,.41,.012)]),basic(0xffdf9e))
  const paper=spec(0xffffff,{map:label,shininess:125,specular:0x3e3934})
  const bottles=[]
  for(let i=0;i<3;i++){
    const g=spin(shape)
    const {position:p,uv}=g.attributes
    for(let j=0;j<p.count;j++){
      const u=.5+.488*sin(2*PI*uv.getX(j)-PI)
      uv.setXY(j,(i+u)/3,p.getY(j)/h)
    }
    for(let j=0;j<2;j++){
      const mesh=add(g,paper)
      mesh.position.set(cx(i)+(j-.5)*1.27,.075,j ? .027 : -.018)
      mesh.rotation.y=.072*sin(25.8*(i*2+j+1))
      bottles.push(mesh)
    }
  }
  const dark=new T.HemisphereLight(0xffeed9,0x915226,1.7)
  const fill=new T.DirectionalLight(0xffefd5,1.86)
  fill.position.set(-3,6,7)
  const rim=new T.DirectionalLight(0xffac67,2.65)
  rim.position.set(4,4,-2)
  scene.add(dark,fill,rim)
  const glass=add(spin([[0,.45],[.453,.45],[.493,.49],[.493,2.57],[.487,2.595],[.471,2.59]]),
    spec(0xffecbc,{transparent:true,opacity:.15,shininess:79,specular:0xffffff,depthWrite:false}),group)
  glass.renderOrder=1
  const details=[]
  for(const y of [.46,.52,.605,2.585])details.push(new T.TorusGeometry(.486,.012,6,40).rotateX(PI/2).translate(0,y,0))
  for(let x of [-.397,-.345,.43]){
    details.push(box(x,1.526,Math.sqrt(.493**2-x*x),x===-.397?.035:.012,1.98,.009))
  }
  const glint=add(mergeGeometries(details),basic(0xfff5de,{transparent:true,opacity:.76}),group)
  glint.renderOrder=2
  // Transmitted light falls away through the beer. Leave a physical step
  // below the head so the foam and the fill never share a depth plane.
  const liquidGeo=new T.CylinderGeometry(.456,.456,1,40)
  const pos=liquidGeo.attributes.position
  const light=new T.BufferAttribute(new Float32Array(pos.count*3),3)
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i)
    const power=.14+(.5+y*.58)*1.42*Math.exp(-13*(x+.089)**2)+.5*Math.exp(-100*(x-.36)**2)
    light.setXYZ(i,power,power,power)
  }
  liquidGeo.setAttribute('color',light)
  const liquid=add(liquidGeo,basic(0xffffff,{vertexColors:true}),group)
  const stream=add(new T.CylinderGeometry(.066,.056,1,9),spec(0xffffff),group)
  const head=add(spin([[.469,-.06],[.469,.047],[.463,.076],[.4,.069],[.13,.056],[.06,.024],[0,.025]]),
    spec(0xffecc0,{shininess:3,specular:0x474534}),group)
  return {
    changed(){back.needsUpdate=face.needsUpdate=true},
    draw(w,h,q,t){
      if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false)
      const a=w/h
      camera.aspect=a;camera.fov=360/PI*Math.atan(span/(56.7*a))
      camera.updateProjectionMatrix()
      back.repeat.y=min(1,1200/(750*a));back.offset.y=(1-back.repeat.y)/2
      bottles.forEach((o,j)=>{
        const i=Math.floor(j/2)
        o.visible=(j%2)<q.stock[i]
        o.position.y=i===q.selected ? .201 : .075
      })
      mark.visible=q.selected>=0
      mark.position.set((q.selected-1)*2.86,.37,.85)
      group.visible=q.pour>=0
      if(group.visible){
        group.position.set(glassX(q),0,.013)
        const p=pourState(t)
        liquid.material.color.set(beer[q.pour]);stream.material.color.copy(liquid.material.color)
        liquid.scale.y=max(.001,p.y-base)
        liquid.position.y=(p.y+base)/2
        stream.visible=p.stream>0
        stream.scale.set(p.stream,5-p.y,p.stream)
        stream.position.y=(p.y+5)/2
        head.position.y=p.y
      }
      renderer.render(scene,camera)
    },
    dispose(){
      scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
      for(const m of [back,label,face])m.dispose()
      renderer.dispose();renderer.forceContextLoss()
    }
  }
}
export function doorStage(canvas,onPick){
  const bg=surface(1200,750),wood=surface(1200,106),art=surface(wide*3,tall)
  const places=[new Image(),new Image(),new Image()],oak=new Image()
  for(let i=0;i<3;i++)bottle(art,i)
  let renderer,dead=false,frame=0,q,dirty=true,started=-1000
  const opts={alpha:false,antialias:true,powerPreference:'low-power'}
  try{
    const context=canvas.getContext('webgl2',opts)
    if(context)renderer=new T.WebGLRenderer({canvas,context,...opts})
  }catch{}
  const v=renderer?build(renderer,bg,art,wood):fallback(canvas.getContext('2d'),bg,art,wood)
  function refresh(){
    if(!dead&&!frame)frame=requestAnimationFrame(draw)
  }
  function draw(){
    frame=0
    if(!q||dead)return
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    if(dirty){
      wall(bg,places[q.stop],oak,q.stop)
      rail(wood,oak);dirty=false;v.changed()
    }
    const t=min(1,(performance.now()-started)/630)
    const scale=min(2,window.devicePixelRatio||1,1280/w,736/h)
    v.draw(Math.round(w*scale),Math.round(h*scale),q,t)
    if(t<1)refresh()
  }
  const resized=new ResizeObserver(refresh)
  resized.observe(canvas)
  function pick(e){
    const {left,width}=canvas.getBoundingClientRect()
    if(q&&width&&!dead)onPick?.(min(2,max(0,Math.floor(3*(e.clientX-left)/width))))
  }
  function reload(){dirty=true;refresh()}
  canvas.addEventListener('click',pick)
  canvas.addEventListener('webglcontextrestored',reload)
  const assets=[...places,oak]
  assets.forEach((im,i)=>{
    const path='materials/'+['quietbar.jpg','quietkettle.jpg','heads.webp','rough_wood.jpg'][i]
    im.onload=()=>{if(i===3||i===q?.stop)reload()}
    im.src=window.CELLAR_ASSETS?.[path]||path
  })
  return {
    paint({stock,selected=-1,stop=0,pour=-1}){
      if(dead)return
      stop=max(0,min(2,stop))
      if(selected==null)selected=-1
      if(pour==null)pour=-1
      if(stop!==q?.stop)dirty=true
      if(pour<0||matchMedia('(prefers-reduced-motion:reduce)').matches)started=-1000
      else if(pour!==q?.pour||q.stock[pour]!==stock[pour])started=performance.now()
      q={stock:[...stock],selected,stop,pour}
      refresh()
    },
    dispose(){
      if(dead)return
      dead=true
      resized.disconnect();cancelAnimationFrame(frame)
      for(const im of assets)im.onload=null
      canvas.removeEventListener('click',pick)
      canvas.removeEventListener('webglcontextrestored',reload)
      v.dispose()
    }
  }
}
