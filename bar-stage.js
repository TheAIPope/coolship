// A cask on the oak counter. One render pass. The stage sleeps between
// gestures. Table lamps, glasses and bottles count what the inn has sold.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {PI,sin,cos,min,max,abs}=Math
const tau=2*PI
const box=(...args)=>new T.BoxGeometry(...args)
const spin=(points,n=32)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),n)
const torus=(r,t)=>new T.TorusGeometry(r,t,6,48).rotateX(-PI/2)
function film(size){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  return canvas.getContext('2d')
}
function chalk(c,id,age){
  c.clearRect(0,0,384,384)
  c.save()
  c.translate(192,192)
  c.rotate(-.078)
  c.textAlign='center'
  c.lineCap=c.lineJoin='round'
  c.fillStyle='#fff6db'
  c.strokeStyle='#fff5d8'
  c.shadowColor='#170700'
  c.shadowBlur=8
  c.shadowOffsetY=3
  function write(text,size,y,width){
    c.font='500 '+size+'px Caveat, cursive'
    c.fillText(text,0,y,width)
    c.lineWidth=1.6
    c.strokeText(text,0,y,width)
  }
  write('#0'+id,142,7,218)
  c.lineWidth=3
  c.beginPath()
  c.moveTo(-96,26)
  c.quadraticCurveTo(-7,22,101,26)
  c.stroke()
  write(age+(age===1?' year':' years'),71,95,196)
  c.restore()
}

export function barStage(canvas){
  if(document.body.classList.contains('fallback'))return null
  const gl=canvas.getContext('webgl2',{antialias:true,powerPreference:'low-power'})
  if(!gl)return null
  const renderer=new T.WebGLRenderer({canvas,context:gl})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.1,40)
  camera.position.set(0,3.76,7.65)
  camera.lookAt(0,1.45,0)
  scene.add(camera)
  scene.background=new T.Color(0x28130d)
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let disposed=false,frame=0,last=null,width=0,height=0,dragged=0,travel=1
  const resources=[]
  const own=v=>(resources.push(v),v)
  const group=(parent=scene)=>{
    const g=new T.Group()
    parent.add(g)
    return g
  }
  const mesh=(parent,geometry,material,x=0,y=0,z=0)=>{
    const object=new T.Mesh(geometry,material)
    object.position.set(x,y,z)
    parent.add(object)
    return object
  }
  const render=()=>{if(!disposed&&last&&width&&height)renderer.render(scene,camera)}
  const loader=new T.TextureLoader()
  function texture(name,tint){
    const path='materials/'+name
    const t=own(loader.load(window.CELLAR_ASSETS?.[path]||path,render,undefined,()=>{
      if(disposed)return
      const c=film(1)
      c.fillStyle=tint
      c.fillRect(0,0,1,1)
      t.image=c.canvas
      t.needsUpdate=true
      render()
    }))
    t.colorSpace=T.SRGBColorSpace
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.anisotropy=2
    return t
  }
  const basic=opts=>own(new T.MeshBasicMaterial(opts))
  const finish=opts=>own(new T.MeshPhongMaterial({vertexColors:true,...opts}))
  const still=texture('saturday.webp','#342319')
  still.wrapS=still.wrapT=T.ClampToEdgeWrapping
  const plane=own(new T.PlaneGeometry(1,1))
  const windowView=mesh(camera,plane,basic({map:still,color:0xc7b6ad}),0,0,-23)
  const wood=texture('rough_wood.jpg','#936749'),heads=texture('heads.webp','#965c32')
  const oak=finish({map:wood,specular:0x261509,shininess:19})
  const brass=finish({specular:0xb68e5b,shininess:40})
  const iron=finish({map:wood,specular:0x847265,shininess:22})
  const unlit=basic({vertexColors:true})
  scene.add(new T.HemisphereLight(0xffe8d8,0xbe8a60,.7))
  const key=new T.PointLight(0xffdaa3,21,10,1.9)
  key.position.set(-1.7,3.58,2.95)
  const rim=new T.DirectionalLight(0xffc078,2.3)
  rim.position.set(1,1,-2.3)
  const fill=new T.DirectionalLight(0xd0e0ff,.82)
  fill.position.set(2,.15,1)
  scene.add(key,rim,fill)

  // Bake highlights into the small glassware. A whole setting takes a
  // single draw, with no sorting of translucent fragments behind the cask.
  function batch(){
    const pieces=[]
    return {
      add(g,color,x=0,y=0,z=0,uvScale=0){
        const {position:p,uv}=g.attributes,col=new T.Color()
        const colors=new T.BufferAttribute(new Float32Array(p.count*3),3)
        if(typeof color!=='function')col.set(color)
        for(let i=0;i<p.count;i++){
          const a=p.getX(i),b=p.getY(i),d=p.getZ(i)
          if(typeof color==='function')color(col,a,b,d)
          colors.setXYZ(i,col.r,col.g,col.b)
          if(uvScale)uv.setXY(i,(b+d*.67)*uvScale,(a+.2*d)*uvScale)
        }
        g.setAttribute('color',colors)
        pieces.push(g.translate(x,y,z))
      },
      bake(){
        const result=own(mergeGeometries(pieces))
        pieces.forEach(p=>p.dispose())
        return result
      }
    }
  }
  function radial(stops){
    const c=film(128)
    const grad=c.createRadialGradient(64,64,0,64,64,64)
    for(const [key,color] of stops)grad.addColorStop(key,color)
    c.fillStyle=grad
    c.fillRect(0,0,128,128)
    const map=own(new T.CanvasTexture(c.canvas))
    map.colorSpace=T.SRGBColorSpace
    return basic({map,transparent:true,depthWrite:false})
  }
  const bloom=radial([[0,'#fff7bcec'],[.12,'#ffa531a8'],[.37,'#fd8b2236'],[1,'#ff810000']])
  const glow=radial([[0,'#ff9c39d8'],[.42,'#f8933565'],[1,'#f89c2600']])
  const shade=radial([[0,'#0d0402fd'],[.37,'#0d0302e8'],[.64,'#10050198'],[1,'#12060100']])
  const patch=(parent,m,x,y,z,w,d)=>{
    const shadow=mesh(parent,plane,m,x,y,z)
    shadow.rotation.x=-PI/2
    shadow.scale.set(w,d,1)
    return shadow
  }
  function glass(b,x,z){
    const part=(g,col,y=0)=>b.add(g,col,x,y,z)
    part(spin([[0,0],[.225,0],[.225,.012],[.211,.018],[0,.018]]),0x6a4730)
    part(spin([[.223,.012],[.21,.018],[0,.018]]),0xb4996a)
    part(torus(.199,.005),0x7e3322,.018)
    const bright=new T.Color(0xfffedf),warm=new T.Color(0xffbb5e)
    part(spin([[.14,.021],[.15,.038],[.158,.045],[.16,.052],[.16,.074],[.16,.081],[.161,.09],
      [.162,.102],[.166,.17],[.17,.38],[.181,.62],[.184,.676],[.184,.687],
      [.184,.704],[.185,.732],[.186,.737],[.186,.757],[.18,.77],[.17,.742],[0,.742]],64),
      (c,u,h,v)=>{
        const n=u/(Math.hypot(u,v)||1)
        if(h>.75)c.set(0xffefc7)
        else if(h>.736)c.set(0xffe8bf)
        else if(h>.686)c.set(0xffdc93).multiplyScalar(1-.49*n*n)
        else if(h<.045)c.set(0x482311)
        else if(h<.081)c.set(h<.05||h>.071?0xe9b366:0x97552b)
        else c.set(0xee7307).multiplyScalar(max(.041,(1-n*n)*(.57+.42*cos((h-.29)*7))))
        if(abs(n+.64)<.042||abs(n-.92)<.02)c.lerp(bright,.7)
        else if(abs(n+.54)<.05||abs(n-.27)<.026)c.lerp(warm,.24)
        else if(abs(n+.8)<.04||abs(n-.77)<.04)c.lerp(bright,.3)
        else if(h>.49&&h<.62&&abs(n-.4)<.045)c.lerp(bright,.34)
      })
    part(torus(.181,.006),0xfff9ea,.765)
    // A few streams of rising bubbles catch the lamplight, with a head
    // of uneven foam just under the lip.
    for(let i=0;i<36;i++){
      const top=i<14,w=sin(12.98*i)*.5+.5
      const r=.0014+.003*w
      const y=top?.742:.136+.49*w
      const a=top?i*2.4:.4*sin(i*3.95)
      const radius=top?.05+w*.11:.167+.029*y
      const bead=new T.SphereGeometry(r,5,3)
      if(top)bead.scale(3.9,1.8,3.9)
      b.add(bead,top?0xf8cf8e:0xffcf66,x+sin(a)*radius,y,z+cos(a)*radius)
    }
  }
  const setting=batch()
  glass(setting,0,0)
  const pint=setting.bake()
  const deck=batch(),edge=batch(),trim=batch()
  // Lower panelling and the turned chair legs continue down behind the counter.
  deck.add(box(22,3,.08),0x401d0c,0,-.62,-5.84,.27)
  deck.add(box(22,.13,.32),0x9a5331,0,.91,-5.77,.27)
  for(let i=-20;i<21;i++)deck.add(box(.052,1.89,.06),0x63351e,i*.5,-.127,-5.75,.29)
  for(let row=0;row<6;row++){
    deck.add(box(13,.17,.765),row%2?0xb67f56:0xb27a52,0,-.085,2.27-row*.77,.24)
  }
  edge.add(box(13,.064,.04),0xcda578,0,.025,-1.97)
  edge.add(box(13,.1,.08),0xc59663,0,-.02,2.68)
  mesh(scene,deck.bake(),oak)
  mesh(scene,edge.bake(),brass)
  const furniture=batch()
  furniture.add(spin([[.17,-2.57],[.18,-1.13],[.127,-.22],[.52,-.09],[1.02,-.088],[1.06,-.05],[1.055,-.01],[1.025,0],[0,0]],48),0x8a522c,0,0,0,.55)
  for(const x of [-1,1]){
    const chair=(g,color,px,py,pz)=>furniture.add(g,color,x*(.9+px),py,pz-.54,.41)
    for(const k of [-1,1]){
      chair(box(.072,2.98,.075),0xa1693b,k*.34,-.87,0)
      chair(box(.068,1.77,.07),0x93572f,k*.34,-1.34,.61)
      chair(box(.055,.055,.63),0x9e6744,k*.34,-1.03,.31)
    }
    for(const y of [.53,.31])chair(box(.71,.115,.075),0x935832,0,y,0)
    chair(box(.78,.135,.78),0x805135,0,-.42,.34)
  }
  trim.add(torus(1.057,.012),0xd5a867,0,-.036,0)
  trim.add(spin([[0,.01],[.17,.013],[.13,.07],[.045,.084],[.045,.31],[.12,.35],[.114,.46],[0,.47]]),0xc18d5b,0,0,-.27)
  trim.add(spin([[.302,.406],[.31,.435],[.188,.695],[.176,.71],[0,.71]]),0x836034,0,0,-.27)
  const shadeLit=batch()
  shadeLit.add(spin([[.315,.408],[.325,.44],[.203,.714],[.12,.714],[0,.714]],24),
    (c,x,y)=>c.set(y<.43?0xffdf95:0xffdfa1),0,0,-.27)
  shadeLit.add(new T.SphereGeometry(.065,12,6),0xfffce8,0,.35,-.27)
  const tables=[]
  const tableTop=furniture.bake(),tableEdge=trim.bake(),lit=shadeLit.bake()
  for(const side of [0,-1,1]){
    const g=group()
    mesh(g,tableTop,oak)
    mesh(g,tableEdge,brass)
    const filled=group(g)
    mesh(filled,lit,unlit)
    const halo=mesh(filled,plane,bloom,0,.52,.064)
    halo.scale.setScalar(1.88)
    patch(filled,glow,0,.014,0,2.19,2.19)
    for(const s of [-1,1])mesh(filled,pint,unlit,s*.54,.012,.25+.11*s)
    tables.push({g,side,filled})
  }
  // The old brass tap is on the café side. The neighbour's corked bottles
  // collect in the tray on the cellar side, one per joint release.
  const tap=group(),tray=group(),plumbing=batch(),rack=batch()
  // The brass reflects two bright tavern windows to either side.
  function patina(c,x,y,z){
    const n=x/(Math.hypot(x,z)||1)
    c.set(0xaa6931).multiplyScalar(.12+.4*n*n)
    if(abs(n-.6)<.071||abs(n+.29)<.04)c.set(0xf3c474)
    else if(abs(n+.6)<.04)c.set(0xab722b)
    else if(abs(n+.88)<.04)c.set(0xc69449)
  }
  plumbing.add(spin([[.39,0],[.39,.05],[.28,.08],[.21,.18],[.13,.2],[.12,.94],[.16,.97],[.135,1.05],[.13,1.32],[.19,1.42],[.143,1.56],[0,1.61]],56),patina)
  for(const [r,h] of [[.393,.038],[.264,.103],[.139,.23],[.15,.9],[.163,1],[.15,1.28],[.16,1.53]]){
    plumbing.add(torus(r,.021),0xaa773a,0,h)
  }
  plumbing.add(spin([[.125,0],[.124,.14],[.158,.17],[.158,.25],[.097,.29],[.091,.61],[.121,.63],[.108,.68],[0,.72]]).rotateZ(-PI/2),(c,x,y,z)=>patina(c,y,x,z),0,1.15)
  plumbing.add(spin([[.075,0],[.064,.18],[.132,.25],[.12,.38],[.042,.45],[.038,.53],[.032,.68]]),patina,.62,.846)
  plumbing.add(spin([[.035,0],[.083,.276],[.069,.306],[0,.323]]),0x412417,.62,1.456)
  plumbing.add(torus(.087,.022),0xac693a,.62,.851)
  plumbing.add(torus(.092,.022),0xc78e49,.62,1.415)
  mesh(tap,plumbing.bake(),brass)
  patch(tap,shade,0,.012,0,1.5,1.1)
  rack.add(box(1.43,.055,.48),0x997244,0,.03,0,.6)
  for(const s of [-1,1]){
    rack.add(box(1.46,.21,.05),0xbb884c,0,.135,s*.23,.7)
    rack.add(box(.066,.29,.49),0x926632,s*.7,.166,0,.7)
  }
  mesh(tray,rack.bake(),oak)
  patch(tray,shade,0,.01,0,2.5,1.7)
  const bottle=batch(),paper=batch()
  bottle.add(spin([[0,0],[.167,0],[.188,.04],[.187,.705],[.178,.762],[.148,.839],[.116,.876],[.075,.955],[.065,1.28],[.08,1.297],[.083,1.37],[.058,1.408],[0,1.408]],36),0x1e291a)
  paper.add(spin([[.194,.288],[.194,.65]]),0xe5bf88)
  paper.add(spin([[.202,.318],[.202,.356]]),0x702313)
  paper.add(spin([[.071,1.227],[.074,1.272],[.089,1.298],[.089,1.378],[.07,1.409],[0,1.417]]),0x9a6234)
  paper.add(new T.CircleGeometry(.064,20),0x7e2e10,0,.497,.198)
  paper.add(torus(.065,.008).rotateX(PI/2),0x9d7540,0,.497,.198)
  const brown=bottle.bake(),label=paper.bake()
  const bottles=[],flight=group(),tasters=[]
  for(const i of [0,-1,1]){
    const b=group(tray)
    mesh(b,brown,brass)
    mesh(b,label,brass)
    b.position.set(i*.42,.056,0)
    bottles.push(b)
    const goblet=group(flight)
    mesh(goblet,pint,unlit)
    patch(goblet,shade,0,.004,0,.85,.87)
    goblet.position.x=i*1.18
    goblet.scale.setScalar(2.36)
    tasters.push(goblet)
  }

  // A sample in a clear tumbler near the front lip of the counter.
  // The glass and its foot stay still as the amber meniscus rises.
  const sample=group(),shell=batch(),rings=batch()
  shell.add(spin([[.164,.04],[.189,.773]],48),(c,x,y,z)=>{
    const n=x/Math.hypot(x,z)
    c.set(abs(n+.64)<.064||abs(n-.92)<.043?0xfff9e0:0x795039)
  })
  rings.add(torus(.188,.007),0xffefd0,0,.775)
  rings.add(torus(.161,.008),0xd9ab77,0,.049)
  mesh(sample,shell.bake(),basic({vertexColors:true,transparent:true,opacity:.31,depthWrite:false}))
  mesh(sample,rings.bake(),unlit)
  patch(sample,shade,0,.005,0,.87,.88)
  const sip=mesh(sample,pint,unlit)
  function raise(t){
    const u=t*(1.55-.55*t)
    sip.scale.set(.87+.11*u,.095+.85*u,.87+.11*u)
  }
  sample.visible=false
  const moving=group(),axis=group(moving)
  patch(moving,shade,.26,.014,0,3.63,3.46)
  patch(moving,shade,0,.018,.18,1.36,2.96)
  const staves=batch(),hoops=batch(),pegs=batch()
  const barrel=z=>1-.104*z*z
  // Axial texture coordinates keep each stave's grain parallel to its length.
  for(let i=0;i<28;i++){
    const geom=new T.LatheGeometry(Array.from({length:10},(_,j)=>{
      const z=j*.24-1.08
      return new T.Vector2(barrel(z),z)
    }),3,tau*i/28,tau/28-.0038).rotateX(PI/2)
    const {uv}=geom.attributes
    for(let k=0;k<uv.count;k++)uv.setXY(k,(i+uv.getX(k))*.097,uv.getY(k)*.76)
    staves.add(geom,new T.Color(0xae7344).multiplyScalar(1+.14*cos(i*91)))
  }
  for(const sign of [-1,1])for(const end of [.194,.657,1.017]){
    const w=end>1?.066:.047,z=end*sign
    const g=spin([[-w,0],[-w,.02],[w,.021],[w,0]].map(([off,r])=>[barrel(z+off)+r,z+off]),64).rotateX(PI/2)
    hoops.add(g,0x908579,0,0,0,.36)
    // Raised fasteners in the outer hoop.
    for(let k=0;k<8;k++){
      const theta=tau*k/8+sign*.27
      const r=barrel(z)+.018
      pegs.add(new T.SphereGeometry(.015,6,4),0x95775d,sin(theta)*r,cos(theta)*r,z)
    }
  }
  for(let i=0;i<12;i++){
    const a=tau*i/12
    pegs.add(new T.SphereGeometry(.019,10,6),0x92765c,.862*sin(a),.862*cos(a),1.089)
  }
  pegs.add(spin([[.063,0],[.071,.04],[.062,.055],[0,.056]],16).rotateX(PI/2),0x936136,0,-.672,1.064)
  mesh(axis,staves.bake(),oak)
  mesh(axis,hoops.bake(),iron)
  mesh(axis,pegs.bake(),brass)
  const face=own(spin([[.903,1.07],[.878,1.084],[.801,1.089],[.774,1.011],[0,1.011]],64).rotateX(PI/2))
  const head=own(new T.MeshPhongMaterial({map:heads,specular:0x281808,shininess:17}))
  mesh(axis,face,head)
  const paint=film(384)
  const words=own(new T.CanvasTexture(paint.canvas))
  words.colorSpace=T.SRGBColorSpace
  const writing=mesh(axis,plane,basic({map:words,transparent:true,depthWrite:false}),0,0,1.023)
  writing.scale.setScalar(1.766)
  function write(){
    if(!last?.id)return
    const {id,age}=last
    const {position:p,uv}=face.attributes
    for(let i=0;i<p.count;i++)uv.setXY(i,((id-1)%3+.5+p.getX(i)/1.825)/3,
      (id>3?.5:1.5)/2+p.getY(i)/3.65)
    uv.needsUpdate=true
    chalk(paint,id,age)
    words.needsUpdate=true
  }
  if(!document.fonts.check('500 96px Caveat'))document.fonts.load('500 96px Caveat').then(()=>{
    if(!disposed){write();render()}
  }).catch(()=>{})

  function pose(dx){
    dragged=dx
    const x=travel*dx
    moving.position.x=x
    moving.rotation.y=-.183+.09*dx
    axis.position.y=1.02
    axis.rotation.z=-x/1.02
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h||disposed)return
    const s=min(2,window.devicePixelRatio||1)
    if(width===Math.round(w*s)&&height===Math.round(h*s))return
    width=Math.round(w*s);height=Math.round(h*s)
    renderer.setSize(width,height,false)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    const ratio=camera.aspect,span=46*Math.tan(PI/12)
    windowView.scale.set(span*max(ratio,1.77),span*max(1,ratio/1.77),1)
    windowView.position.y=(span-windowView.scale.y)*.5
    travel=ratio*2.42+1.62
    for(const {side,g} of tables){
      g.position.set(side*ratio*1.97,side?1.365:1.6,side?-3.44:-4.26)
      g.scale.setScalar(min(1.17,ratio*.744))
    }
    tap.position.set(-ratio*1.97,0,-1.39)
    tray.position.set(ratio*1.68,0,-1.29)
    sample.position.set(-max(1.52,1.1*ratio),0,1.002)
    sample.scale.set(1.45,1.16,1.45)
    pose(dragged)
    render()
  }
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  function draw(state,motion=true){
    if(disposed)return
    cancelAnimationFrame(frame)
    const changed=last?.id!==state.id||last?.age!==state.age
    const arrive=changed&&last&&state.id&&motion&&!reduce.matches
    const pour=state.taste&&state.id&&(changed||!last?.taste)&&motion&&!reduce.matches
    last={...state}
    sample.visible=!!(state.taste&&state.id)
    if(sample.visible)raise(pour?0:1)
    if(!width)resize()
    moving.visible=!!state.id
    flight.visible=!state.id
    if(changed)write()
    for(let i=0;i<3;i++){
      tables[i].filled.visible=i<state.tables
      bottles[i].visible=i<state.shares
      tasters[i].visible=i<state.shares
      if(i<state.shares)tasters[i].position.x=(i-(min(3,state.shares)-1)/2)*1.18
    }
    if(pour){
      const start=performance.now()
      pose(0)
      function fillGlass(now){
        const t=max(0,min(1,(now-start)/408))
        raise(t)
        render()
        if(t<1)frame=requestAnimationFrame(fillGlass)
      }
      fillGlass(start)
    }else if(arrive){
      const start=performance.now()
      function settle(now){
        const t=max(0,min(1,(now-start)/226))
        pose(-.28*(1-t)**3/travel)
        render()
        if(t<1)frame=requestAnimationFrame(settle)
      }
      settle(start)
    }else{
      pose(0)
      render()
    }
  }
  function drag(dx){
    if(disposed||!last?.id)return
    cancelAnimationFrame(frame)
    sample.visible=!!last.taste&&!dx
    if(sample.visible)raise(1)
    pose(max(-1,min(1,dx))*.39)
    frame=requestAnimationFrame(render)
  }
  function roll(side,motion=true){
    if(disposed||!last?.id)return
    cancelAnimationFrame(frame)
    sample.visible=false
    const start=performance.now(),origin=dragged
    function tick(t){
      const u=max(0,min(1,(t-start)/344))
      pose(origin+(side-origin)*u*u*(1.66-.66*u))
      render()
      if(u<1)frame=requestAnimationFrame(tick)
    }
    if(motion&&!reduce.matches)frame=requestAnimationFrame(tick)
    else tick(start+400)
  }
  function dispose(){
    disposed=true
    observer.disconnect()
    cancelAnimationFrame(frame)
    resources.forEach(r=>r.dispose())
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return {draw,drag,roll,dispose}
}
