// The family reserve. A single lit wooden bench with a row of sample bottles
// and two blending glasses. Keep all rendering and input in table coordinates.
import * as T from 'three'
const {PI,min,max,abs,sin,cos}=Math,TAU=2*PI
const bottles=[0,1,2],glasses=[0,1]
const bx=i=>(i-1)*.182,gx=i=>(i?1:-1)*.115
const distance=1.18,angle=.58,scale=.638,back=-.145,front=.117
const clip=x=>min(1,max(0,x)),ease=t=>clip(t)**2*(3-2*clip(t))
const depth=(y,z)=>distance-(y-.09)*sin(angle)-z*cos(angle)
const project=(x,y,z)=>{
  const f=distance/scale/depth(y,z)
  return [x*f,(z*sin(angle)-(y-.09)*cos(angle))*f]
}
const colours=['#c65d17','#ee9c16','#ffdc6b']
function grad(g,...stops){
  stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s))
  return g
}
function paper(w,h,paint){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  paint?.(c.getContext('2d'),w,h)
  return c
}
function ellipse(c,x,y,w,h,fill,stroke,lineWidth=1){
  c.beginPath();c.ellipse(x,y,w,h,0,0,TAU)
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=lineWidth;c.stroke()}
}
function timber(c,w,h,dawn=false){
  let seed=732
  const rnd=()=>((seed=Math.imul(seed,48271)>>>0)/4294967296)
  c.fillStyle=grad(c.createRadialGradient(822,515,26,822,515,728),'#cf8851','#a95627','#552510','#24120d')
  c.fillRect(0,0,w,h)
  for(let i=0;i<17000;i++){
    c.fillStyle=rnd()>.44?'#34100638':'#ffca853d'
    c.fillRect(rnd()*w,rnd()*h,rnd()**3*262+3,.5+rnd()**2*1.8)
  }
  for(let j=66;j<h;j+=151){
    c.fillStyle='#220f0bcc';c.fillRect(0,j,w,3)
    c.fillStyle='#edb478aa';c.fillRect(0,j+3,w,2)
    for(const i of [302,1239])ellipse(c,i,j+19,6,6,'#32130a','#d9a470',1)
  }
  // Backlit oak through the mullions, ageing copper stains and book pages.
  c.save();c.transform(1,.08,-.28,1,-30,-200)
  for(let x=486;x<w+200;x+=161)for(let y=130;y<1140;y+=317){
    c.fillStyle='#ffde971d';c.fillRect(x,y,142,281)
    c.fillStyle='#ffecad0f';c.fillRect(x+4,y+4,134,273)
  }
  c.restore()
  for(let n=0;n<24;n++){
    const x=rnd()*w,y=rnd()*h,r=25+rnd()*47
    ellipse(c,x,y,r,r,null,'#2e0b051c',rnd()*6)
  }
  c.save();c.translate(1192,631);c.rotate(-.19)
  c.fillStyle='#1709079f';c.fillRect(-14,-15,347,365)
  c.fillStyle='#462718';c.fillRect(-10,-25,339,368)
  c.fillStyle=grad(c.createLinearGradient(0,0,328,0),'#a57748','#d9ae73','#764421','#ebcca0','#986d45')
  c.fillRect(1,-10,318,337)
  for(let j=55;j<298;j+=20){
    c.fillStyle='#70422b80';c.fillRect(8,j,304,1)
    for(let i=16;i<286;i+=160){
      c.fillStyle='#40231ac9';c.font='italic 15px Georgia,serif'
      c.fillText((1860+Math.floor(j/20))+'    '+(rnd()*8).toFixed(2),i,j-4)
    }
  }
  c.restore()
  c.save();c.scale(w/1.52,h/.94);c.translate(.76,.436)
  if(!dawn)for(const i of bottles){
    const x=bx(i)
    // Brass tasting board beneath the source bottles.
    ellipse(c,x,back,.08,.08,'#5b2d17','#e5b976',.0025)
    ellipse(c,x,back,.075,.075,'#2a1710','#c5944f',.0015)
  }
  if(dawn)c.translate(0,-.135)
  for(const i of glasses){
    const x=gx(i)
    ellipse(c,x,front,.088,.088,'#461d0b','#3f1e0a',.001)
    ellipse(c,x,front,.085,.085,'#1c3330','#fed08a',.004)
    ellipse(c,x,front,.078,.078,null,'#aa773a',.002)
    for(let k=0;k<60;k++)ellipse(c,x+.072*cos(k*TAU/60),front+.072*sin(k*TAU/60),.0015,.0015,'#eac988')
    ellipse(c,x,.224,.117,.03,'#180b07bd')
  }
  for(const i of dawn?[3,4]:[0,1,2,3,4]){
    const x=i<3?bx(i):gx(i-3),z=i<3?back:front
    for(const [dx,dz,r,col] of [[-.014,.033,.095,'#0d0402eb'],[0,0,.069,'#0b0403f0'],[.019,.088,.059,'#ffaf355e']]){
      c.save();c.translate(x+dx,z+dz);c.scale(r,r*1.3)
      c.fillStyle=grad(c.createRadialGradient(0,0,0,0,0,1),col,col.slice(0,7)+'00')
      c.fillRect(-1,-1,2,2);c.restore()
    }
  }
  c.restore()
  c.fillStyle=grad(c.createRadialGradient(770,528,315,770,528,685),'#1f090400','#180a0773','#0e0806f9')
  c.fillRect(0,0,w,h)
}
function wall(c,w,h){
  c.fillStyle='#1e0e07';c.fillRect(0,0,w,h)
  c.save();c.filter='blur(5px)'
  for(let i=0;i<9;i++){
    const x=49+i*116
    if(i>3&&i<6)continue
    for(let j=0;j<4;j++){
      const y=25+j*142
      ellipse(c,x,y,68,68,'#30170e','#0e0705',9)
      ellipse(c,x,y,56,56,'#52341e','#27150c',6)
      c.fillStyle='#b57e4655';c.fillRect(x-38,y-42,33,76)
    }
  }
  c.fillStyle='#788d92';c.fillRect(413,0,204,223)
  c.fillStyle='#1e160f';for(let i=0;i<6;i++)c.fillRect(413,37*i,204,11)
  c.fillRect(510,0,11,223)
  for(const x of [335,680]){
    c.fillStyle=grad(c.createRadialGradient(x,137,1,x,137,147),'#fff2a3','#fc942881','#ff771300')
    c.fillRect(x-147,-10,294,294)
    c.fillStyle='#150c06';c.fillRect(x-2,0,4,125);c.fillRect(x-38,112,76,17)
    ellipse(c,x,139,10,14,'#fff6cb')
  }
  c.restore()
  c.fillStyle=grad(c.createLinearGradient(0,0,0,h),'#110b095b','#180c0b30','#130a09e8')
  c.fillRect(0,0,w,h)
}
function tag(c,g,i){
  const n=g.remaining[i],m=g.marks?.[i]
  c.fillStyle=grad(c.createLinearGradient(0,0,360,0),'#80582e','#eaca90','#ffe6b6','#e8bf7b','#9d682c')
  c.fillRect(0,0,360,320)
  c.strokeStyle='#754017';c.lineWidth=6;c.strokeRect(10,10,340,300)
  c.fillStyle=['#632919','#813816','#47491a'][g.values[i]]
  c.fillRect(16,16,328,60)
  if(m?.length){
    c.strokeStyle='#fff4d2';c.lineJoin='round';c.lineCap='round';c.lineWidth=8;c.beginPath()
    for(const [x,y] of m)c.lineTo(128+104*x,16+58*y)
    c.stroke()
  }else{
    c.fillStyle='#ffdc92';c.fillRect(116,45,122,4)
  }
  c.fillStyle='#371907';c.font='bold 176px Georgia,serif';c.textAlign='center'
  c.fillText(g.numbers[i],180,225,248)
  if(n){
    const step=min(55,235/n)
    for(let k=0;k<n;k++)ellipse(c,180+(k-(n-1)/2)*step,267,step*.349,18,'#451d09')
  }else{
    c.fillStyle='#662b16';c.fillRect(91,260,178,7)
  }
}
function card(c,g,i){
  const selected=g.cup===i
  c.fillStyle=grad(c.createLinearGradient(0,0,0,134),...(selected?['#ffe098','#edac4a','#986025']:['#d5b67b','#9e6d3e','#71431e']))
  c.fillRect(0,0,438,134)
  c.fillStyle=selected?'#21423a':'#281c14'
  c.fillRect(9,9,420,116)
  c.fillStyle=selected?'#ffe5a9':'#f2deb6';c.textAlign='center';c.font='bold 93px Georgia,serif'
  c.fillText(g.labels[i],219,99,370)
}
function mesh(s,geometry,material,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,material)
  s.add(m);m.position.set(x,y,z)
  return m
}
function mapped(p){
  const map=new T.CanvasTexture(p)
  map.anisotropy=2;map.colorSpace=T.SRGBColorSpace
  return new T.MeshBasicMaterial({map})
}
function lathe(parts,sides=40){
  return new T.LatheGeometry(parts.map(([r,y])=>new T.Vector2(r,y)),sides)
}
const vertexShader=`
varying vec3 p,N;
void main(){
  p=position;
  N=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const shader=`
varying vec3 p,N;
uniform float flavour,level,motion,t,source,dim;
float line(float x,float w){return w*w/(x*x+w*w);}
float stripe(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x);}
void main(){
  vec3 n=normalize(N);
  float x=n.x,y=p.y;
  float edge=smoothstep(.65,.998,abs(x)),foot=1.-smoothstep(.013,.046,y);
  float shine=.84*line(x-.836,.026)+.32*line(x-.615,.109)+.92*line(x+.853,.018)+.33*line(x+.378,.014)*line(y-.072,.041);
  float panes=stripe(x,.35,.68,.012)*(1.-line(x-.562,.019))*(1.-line(y+.017*x-.084,.002));
  vec3 tint=mix(vec3(.68,.17,.016),vec3(.99,.49,.043),min(flavour,1.));
  tint=mix(tint,vec3(.971,.739,.195),max(0.,flavour-1.));
  vec3 gold=tint*(.76-.48*edge)+vec3(.184,.192,.061)*line(x+.28,.32)+vec3(.201,.088,.014)*line(x-.656,.13);
  vec3 reflection=vec3(1.,.938,.873)*shine+vec3(.75,.891,.972)*panes*.246;
  if(source>.5){
    float lip=line(y-.241,.0012)+.6*line(y-.229,.00089)+.6*line(y-.007,.0016);
    vec3 bottle=gold*(.15+.35*line(y-.123,.015)+.46*line(y-.014,.014));
    bottle+=vec3(.07,.132,.026)*smoothstep(.124,.186,y);
    bottle+=vec3(.25,.193,.13)*line(n.y-.72,.075)*line(x+.21,.49);
    bottle+=reflection*.59+vec3(.6,.507,.31)*lip;
    gl_FragColor=vec4(bottle*(1.-.58*dim),1.);
  }else{
    float d=y-level-motion*.002*(sin(t*11.+39.*p.x)+cos(t*13.+54.*p.z));
    float inside=(1.-smoothstep(-.0007,.00075,d))*smoothstep(.026,.033,y)*(1.-smoothstep(.927,1.,abs(x)));
    float rim=line(y-.14,.00074);
    float facets=fract(atan(p.x,p.z)*3.8197);
    float ribs=facets*stripe(y,.018,.061+.004*facets,.002);
    float measures=(line(y-.058,.00058)+line(y-.086,.00058)+line(y-.115,.00058))*stripe(p.x,-.011,.011,.001);
    gold+=vec3(.26,.191,.133)*line(d+.001,.0011)+vec3(.33,.169,.03)*line(y-.041,.013);
    gold+=vec3(.2,.21,.14)*line(d,.0012)*motion;
    vec3 body=vec3(.472,.479,.417)+foot*(.17+.18*cos(p.x*556.));
    vec3 rgb=mix(body,gold,inside)+.13*ribs+reflection*.78+vec3(.84,.73,.66)*(rim+measures);
    float opacity=max(.15+.39*edge+shine+.5*rim+.63*foot+.47*measures+.22*panes,inside);
    gl_FragColor=vec4(rgb,min(opacity,1.));
  }
}`
function vessel(source){
  const uniforms={}
  for(const k of ['flavour','level','motion','t','dim'])uniforms[k]={value:0}
  uniforms.source={value:source?1:0}
  return new T.ShaderMaterial({vertexShader,fragmentShader:shader,uniforms,transparent:!source,depthWrite:source,
    side:T.DoubleSide,forceSinglePass:source})
}
function build(scene,p){
  mesh(scene,new T.PlaneGeometry(1.54,.77),mapped(p.wall),0,.276,-.456)
  const oak=mesh(scene,new T.PlaneGeometry(1.52,.94),mapped(p.oak),0,0,.034)
  oak.rotation.x=-PI/2
  mesh(scene,new T.BoxGeometry(1.52,.105,.94),new T.MeshBasicMaterial({color:0x362016}),0,-.053,.034)
  const jugs=bottles.map(i=>{
    const root=new T.Group(),mat=vessel(true)
    scene.add(root)
    mesh(root,lathe([[.047,0],[.051,.004],[.054,.011],[.054,.111],[.051,.125],[.046,.131],[.03,.146],[.018,.165],[.015,.178],[.015,.228],[.021,.229],[.021,.241],[.019,.244],[.011,.244],[.011,.235],[0,.235]]),mat)
    const face=mesh(root,new T.CylinderGeometry(.0544,.0544,.087,36,1,true,-1.26,2.52),mapped(p.tags[i]),0,.065)
    const neck=mesh(root,new T.CylinderGeometry(.0163,.0163,.017,30),new T.MeshBasicMaterial({color:0xbc8827}),0,.191)
    return (pos,dirty,g)=>{
      const dim=!g.remaining[i]
      if(dirty)face.material.map.needsUpdate=true
      face.material.color.setScalar(dim?.29:1)
      neck.material.color.setHex(dim?0x43301c:[0x8d4122,0xd08427,0xe8b755][g.values[i]])
      root.position.set(pos.x,pos.y,pos.z);root.rotation.z=pos.a
    root.rotation.y=-pos.x*.56*(1-abs(pos.a)/1.92)
      root.visible=g.mode!=='dawn'
      mat.uniforms.flavour.value=g.values[i]
      mat.uniforms.dim.value=Number(dim)
    }
  })
  const bowls=glasses.map(i=>{
    const x=gx(i),root=new T.Group()
    scene.add(root)
    const plaque=mesh(root,new T.PlaneGeometry(.174,.052),mapped(p.cards[i]),x,.025,.223)
    plaque.rotation.x=-.426
    const mat=vessel(false)
    mesh(root,lathe([[.035,.001],[.039,.006],[.041,.014],[.04,.023],[.047,.094],[.046,.115],[.042,.14],[.04,.14],[.04,.139]]),mat,x,.001,front)
    const top=mesh(root,new T.CircleGeometry(1,38),new T.MeshBasicMaterial({map:new T.CanvasTexture(p.foam)}),x,0,front)
    top.rotation.x=-PI/2
    const hoop=mesh(root,new T.RingGeometry(.076,.081,64),new T.MeshBasicMaterial({color:0xffd77a}),x,.0008,front)
    hoop.rotation.x=-PI/2
    return (f,t,dirty,g,over)=>{
      if(dirty)plaque.material.map.needsUpdate=true
      const u=mat.uniforms
      u.flavour.value=f.value;u.level.value=f.height
      u.t.value=t;u.motion.value=f.motion
      hoop.visible=(over>=0?over:g.cup)===i
      top.visible=f.height>0;top.position.y=f.height+.001
      top.scale.setScalar(.038+min(.007,f.height*.066))
      top.material.color.setHex(0xc4540e).lerp(new T.Color(0xffc334),f.value*.5)
      root.position.z=g.mode==='dawn'?-.135:0
    }
  })
  const jet=mesh(scene,new T.CylinderGeometry(.0042,.0028,1,12),new T.MeshBasicMaterial())
  return (s,t)=>{
    const {dirty,g,pos,f,stream,over}=s
    if(s.newBoard)oak.material.map.needsUpdate=true
    for(const i of bottles)jugs[i](pos[i],dirty,g)
    for(const i of glasses)bowls[i](f[i],t,dirty,g,over)
    jet.visible=!!stream
    if(stream){
      jet.material.color.set(colours[stream.kind])
      jet.position.set(stream.x,stream.y-stream.h/2,front)
      jet.scale.set(stream.w,stream.h,stream.w)
    }
  }
}

// Three equal trial measures, in glasses gently tapered towards the heel.
function animate(g,move,p,drag){
  const q=ease((p-.32)/.39)
  const f=glasses.map(i=>{
    const active=move?.cup===i
    const list=g.fills[i],n=list.length-(active?1-q:0)
    const sum=list.reduce((v,j)=>v+g.values[j],0)-(active?g.values[move.bottle]*(1-q):0)
    const height=.03+(Math.cbrt(.041**3+(.047**3-.041**3)*n/3)-.041)*.085/.006
    return {height:n>0?height:0,value:n>0?sum/n:0,motion:active?sin(q*PI):0}
  })
  const pos=bottles.map(i=>({x:bx(i),y:0,z:back,a:0}))
  let stream=null
  if(move){
    const {bottle:i,cup}=move,side=cup?-1:1
    const reach=ease(p/.295)*(1-ease((p-.78)/.22))
    const tilt=ease((p-.14)/.164)*(1-ease((p-.708)/.163))
    const a=side*(.13*reach+1.79*tilt)
    const x=bx(i)+(gx(cup)-bx(i))*reach,z=back+(front-back)*reach
    const y=.244+.115*sin(reach*PI)-.057*tilt
    // Anchor on the lip while tilting, then tip back before setting down.
    pos[i]={x:x+.244*sin(a),y:y-.244*cos(a),z,a}
    const w=ease((p-.273)/.092)*(1-ease((p-.637)/.073))
    if(w>0)stream={kind:g.values[i],x,y,w,h:(y-max(.03,f[cup].height))*ease((p-.273)/.047)}
  }else if(drag){
    const z=min(.113,max(back,drag.v*.56-.01)),x=min(.23,max(-.23,drag.u*scale))
    // Keep the heel clear of the glass rim while crossing the front row.
    pos[drag.i]={x,y:.062+.101*ease((z+.128)/.124),z,a:drag.u<0?.25:-.25}
  }
  return {g,f,pos,stream,over:drag?.to??-1}
}

// An interactive painted version for devices without WebGL. The geometry
// above and the silhouettes here use the same project() and pour timing.
function flat(c,w,h,state,p){
  const {g,f,pos,stream,over}=state
  const size=min(w,h*1.26),unit=size/600,W=300*w/size,H=300*h/size
  c.save();c.translate(w*.5,h*.5);c.scale(unit,unit)
  c.fillStyle='#21120c';c.fillRect(-W,-H,W*2,H*2)
  c.drawImage(p.wall,-578,-415,1156,407)
  if(!p.projection){
    p.projection=paper(1536,826,(ctx,width,height)=>{
      for(let n=0;n<height;n++){
        const y=(n-200)/600
        const z=(y*scale*(distance+.09*sin(angle))-.09*distance*cos(angle))/(distance*sin(angle)+y*scale*cos(angle))
        if(z<-.436||z>.504)continue
        const row=project(.76,0,z)[0]*600
        ctx.drawImage(p.oak,0,(z+.436)*1024/.94,1536,3,width*.5-row,n,2*row,1)
      }
    })
  }
  c.drawImage(p.projection,-768,-200)
  function jug(i){
    const {x,y,z,a}=pos[i]
    const [u,v]=project(x-.244*sin(a),y+.244*cos(a),z),[X,Y]=project(x,y,z)
    const mag=.001*600*distance/(scale*depth(y,z))
    c.save()
    c.transform(mag*cos(a),-mag*sin(a),(X-u)*600/210,(Y-v)*600/210,600*u,600*v)
    c.translate(0,210)
    if(!g.remaining[i])c.globalAlpha=.55
    const shade=grad(c.createLinearGradient(-54,0,54,0),'#190e07','#6c471d','#75400e','#35200d','#201105','#4e2d0d','#1c140c')
    c.fillStyle=shade
    c.beginPath();c.moveTo(-16,-214);c.lineTo(-16,-153);c.bezierCurveTo(-16,-126,-54,-125,-54,-97)
    c.lineTo(-54,-7);c.quadraticCurveTo(-54,7,0,7);c.quadraticCurveTo(54,7,54,-7)
    c.lineTo(54,-97);c.bezierCurveTo(54,-125,16,-126,16,-153);c.lineTo(16,-214);c.closePath()
    c.fill();c.strokeStyle='#e5bc88';c.lineWidth=1.3;c.stroke()
    c.fillStyle=colours[g.values[i]];c.fillRect(-17,-179,34,15)
    c.fillStyle='#ffffffaa';c.fillRect(-12,-205,2.7,53);c.fillRect(-47,-99,2,93)
    c.fillStyle='#ceefff55';c.fillRect(30,-110,9,100)
    ellipse(c,0,-209,20,5,'#170d07','#d0a56a',2)
    c.drawImage(p.tags[i],-49,-94,98,83)
    c.restore()
  }
  if(g.mode!=='dawn'){
    for(const i of bottles)if(!pos[i].a)jug(i)
    for(const i of bottles)if(pos[i].a)jug(i)
  }
  for(const i of glasses){
    const y=g.mode==='dawn'?front-.135:front
    const [u,v]=project(gx(i),.001,y),[tx,ty]=project(gx(i),.141,y)
    const high=600*(v-ty),x=u*600
    c.save();c.translate(x,600*v)
    if((over>=0?over:g.cup)===i)ellipse(c,0,0,79,45,'#17312d','#ffda80',4)
    ellipse(c,0,0,39,16,'#ccbd9180','#fff9d5b6',2)
    const fill=f[i]
    if(fill.height){
      const top=-high*fill.height/.14
      const r=min(45,37+fill.height*63)
      const t=fill.value
      const rgb='rgb('+(183+min(1,t)*67)+' '+(50+63*t)+' '+(5+18*t)+')'
      c.fillStyle=grad(c.createLinearGradient(-r,0,r,0),'#73330b',rgb,'#ffcd6f',rgb,'#6a2904')
      c.beginPath();c.moveTo(-r,top);c.lineTo(-37,-24);c.quadraticCurveTo(0,4,37,-24);c.lineTo(r,top);c.fill()
      ellipse(c,0,top,r,21,rgb,'#ffdba3',3)
    }
    c.fillStyle=grad(c.createLinearGradient(-46,0,46,0),'#f5faf277','#ffdeac22','#ffebb811','#cde2e144','#ffffff99')
    c.strokeStyle='#fff9dc';c.lineWidth=1.5;c.beginPath()
    c.moveTo(-44,-high);c.bezierCurveTo(-51,-71,-39,-42,-39,0)
    c.quadraticCurveTo(0,30,39,0);c.bezierCurveTo(39,-42,51,-71,44,-high)
    c.fill();c.stroke()
    c.fillStyle='#fff6dac2';c.fillRect(-39,-high+8,3,high*.73)
    c.fillStyle='#ffffff55';c.fillRect(26,-high+4,8,high*.79)
    c.fillStyle='#ffefcca6'
    for(const yy of [.058,.086,.115])c.fillRect(-11,-high*yy/.14,22,1.8)
    ellipse(c,0,-high,44,19,null,'#fffbdd',2)
    c.drawImage(p.cards[i],-92,20,184,54)
    c.restore()
  }
  if(stream){
    const [x,y]=project(stream.x,stream.y,front)
    const [u,v]=project(stream.x,stream.y-stream.h,front)
    c.strokeStyle=colours[stream.kind];c.lineWidth=8*stream.w
    c.beginPath();c.moveTo(600*x,600*y);c.lineTo(600*u,600*v);c.stroke()
  }
  c.restore()
}
function dispose(scene){
  const remove=new Set()
  scene.traverse(o=>{
    if(o.geometry)remove.add(o.geometry)
    if(o.material){remove.add(o.material);if(o.material.map)remove.add(o.material.map)}
  })
  for(const x of remove)x.dispose()
}
export function reserveBench(canvas,{moving,onPour,onCup}){
  const gl=!document.body.classList.contains('fallback')&&canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'})
  const real=!!gl,renderer=real?new T.WebGLRenderer({canvas,context:gl}):null
  const ctx=!real&&canvas.getContext('2d')
  const camera=new T.PerspectiveCamera(36,1,.12,6),scene=new T.Scene()
  camera.position.set(0,.09+distance*sin(angle),distance*cos(angle))
  camera.rotation.x=-angle;scene.background=new T.Color(0x190e08)
  const papers={oak:paper(1536,1024,timber),wall:paper(1024,512,wall),
    tags:bottles.map(()=>paper(360,320)),cards:glasses.map(()=>paper(438,134)),
    foam:paper(128,128,c=>{
      c.fillStyle=grad(c.createRadialGradient(64,64,21,64,64,64),'#dba05a','#f5b769','#dea15c','#ffe6b6')
      c.fillRect(0,0,128,128)
      for(let j=0;j<269;j++){
        const t=j*137.508,r=62-((j*.1756)%1)**4*9
        ellipse(c,64+r*sin(t),64+r*cos(t),.45+j%4*.41,.5+j%4*.39,'#fff9ee')
      }
    })}
  const show=real&&build(scene,papers)
  let g,pending=[],start,frame=0,key='',w,h,closed=false,press,drag
  const ask=()=>{if(!frame&&!closed&&g)frame=requestAnimationFrame(render)}
  function render(now){
    frame=0
    if(closed||!g||document.hidden)return
    const {width,height}=canvas.getBoundingClientRect()
    if(!width||!height)return
    if(width!==w||height!==h){
      w=width;h=height
      const d=min(devicePixelRatio||1,real?1.6:2,1270/max(w,h))
      if(real){
        renderer.setSize(Math.round(w*d),Math.round(h*d),false)
        camera.aspect=w/h
        camera.fov=360/PI*Math.atan(scale*.5/distance*max(1/1.26,h/w))
        camera.updateProjectionMatrix()
      }else{
        canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
        ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
      }
    }
    // If the player pours very quickly the hand speeds up. Every measure
    // still reaches its own glass in order, then drawing stops completely.
    if(moving?.()===false||g.paused)pending=[]
    while(pending.length&&now-start>=pending[0].ms)start+=pending.shift().ms
    const move=pending[0]
    const selected=g.mode==='dawn'?g.choice??-1:g.fills.every(f=>f.length===3)?-1:g.cup
    const data={...(move?.g??g),cup:selected}
    const next=[data.numbers,data.remaining,data.values,data.cup,data.labels,data.mode,JSON.stringify(data.marks)].join('|')
    const state=animate(data,move,move?clip((now-start)/move.ms):1,drag)
    if(!!papers.blind!==(g.mode==='dawn')){
      papers.blind=g.mode==='dawn'
      timber(papers.oak.getContext('2d'),1536,1024,papers.blind)
      papers.projection=null
      state.newBoard=true
    }
    state.dirty=key!==next
    if(state.dirty){
      for(const i of bottles)tag(papers.tags[i].getContext('2d'),data,i)
      for(const i of glasses)card(papers.cards[i].getContext('2d'),data,i)
      key=next
    }
    if(real){show(state,now*.001);renderer.render(scene,camera)}
    else flat(ctx,w,h,state,papers)
    if(move)ask()
  }
  function draw(view){
    if(closed)return
    const old=g
    g=view
    const serving=view.mode==='finish'&&old?.mode==='bench'
    if((view.mode!==old?.mode&&!serving)||view.paused||old?.paused||moving?.()===false){
      pending=[];press=drag=null
    }else if(view.mode==='bench'){
      // Only animate an individual added measure. Reflect exchanges, undo
      // or an entire remembered recipe on both glasses in a single frame.
      const added=glasses.map(j=>view.fills[j].length-old.fills[j].length)
      const changed=glasses.some(j=>old.fills[j].some((x,k)=>view.fills[j][k]!==x))
      if(changed||added[0]+added[1]>1)pending=[]
      else if(added.includes(1)){
        const i=added.indexOf(1)
        const now=performance.now()
        if(!pending.length)start=now
        pending.push({cup:i,bottle:g.fills[i].at(-1),g,ms:720})
        if(pending.length>1){
          const first=pending[0],progress=clip((now-start)/first.ms)
          const ms=min(first.ms,940/pending.length)
          start=now-ms*progress
          for(const step of pending)step.ms=ms
        }
      }
    }
    ask()
  }
  function locate(e){
    const r=canvas.getBoundingClientRect(),size=min(r.width,r.height*1.26)
    const u=(e.clientX-r.x-r.width*.5)/size,v=(e.clientY-r.y-r.height*.5)/size
    const i=Math.round(u/.267)+1,j=u>0?1:0
    const blind=g.mode==='dawn'
    const source=!blind&&i>=0&&i<3&&v>-.364&&v<-.007&&abs(u-bx(i)*1.47)<.128?i:-1
    const cup=abs(u)<.4&&v>(blind?-.164:-.007)&&v<(blind?.239:.39)?j:-1
    return {u,v,source,cup}
  }
  const input=()=>g&&!closed&&!g.paused&&(g.mode==='bench'||g.mode==='dawn'&&g.choice==null)
  const previous=canvas.style.touchAction
  canvas.style.touchAction='none'
  const abort=new AbortController()
  const bind=(el,k,fn)=>el.addEventListener(k,fn,{signal:abort.signal})
  bind(canvas,'pointerdown',e=>{
    if(!input()||press||e.button!==0||!e.isPrimary)return
    const {source,cup}=locate(e)
    if(source<0&&cup<0||source>=0&&!g.remaining[source])return
    press={id:e.pointerId,x:e.clientX,y:e.clientY,source,cup}
    canvas.setPointerCapture(e.pointerId)
  })
  bind(canvas,'pointermove',e=>{
    if(!input())return
    const {u,v,source,cup}=locate(e)
    if(!press){
      if(e.pointerType==='mouse')canvas.style.cursor=source>=0&&g.remaining[source]?'grab':cup>=0?'pointer':'auto'
      return
    }
    if(e.pointerId!==press.id)return
    if(press.source>=0&&(drag||Math.hypot(e.clientX-press.x,e.clientY-press.y)>10)){
      drag={i:press.source,to:cup,u,v}
      pending=[];ask()
    }
  })
  for(const k of ['pointerup','pointercancel','lostpointercapture'])bind(canvas,k,e=>{
    if(!press||press.id!==e.pointerId)return
    const {source:i,cup:j}=press
    const moved=drag||Math.hypot(e.clientX-press.x,e.clientY-press.y)>10
    drag=press=null;ask()
    if(!input()||k!=='pointerup')return
    const {source,cup}=locate(e)
    if(moved&&i>=0&&cup>=0){if(g.fills[cup].length<3)onPour(i,cup);return}
    if(moved)return
    if(i>=0&&source===i)onPour(i)
    if(j>=0&&cup===j)onCup(j)
  })
  bind(document,'visibilitychange',ask)
  bind(canvas,'webglcontextrestored',ask)
  const resize=new ResizeObserver(ask);resize.observe(canvas)
  return {real,draw,dispose(){
    closed=true;abort.abort();resize.disconnect();cancelAnimationFrame(frame)
    canvas.style.touchAction=previous;canvas.style.cursor=''
    dispose(scene);renderer?.dispose()
  }}
}
