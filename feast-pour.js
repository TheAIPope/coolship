// The long table. Units are metres, with each setting a hand's span from
// the next. Everything, including the paper and the jug, is in table space.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {PI,max,min,abs,cos,sin}=Math
const tau=2*PI, seats=[0,1,2], lift=[0,1]
const spacing=.165,zCup=.335,zCard=.45,zBeer=.052,bottleX=.155
const px=i=>(i-1)*spacing, sign=i=>i?1:-1
const clip=n=>min(1,max(0,n)), ease=t=>clip(t)**2*(3-2*clip(t))
const wood=0x694129
function pose(aspect){
  const a=.33,d=.83
  return {x:0,y:.14+d*sin(a),z:.365+d*cos(a),pitch:-a,yaw:0,fov:360/PI*Math.atan(max(.23,.285/aspect)/d)}
}
function mesh(parent,geometry,material,x=0,y=0,z=0){
  const m=new T.Mesh(geometry,material)
  m.position.set(x,y,z)
  parent.add(m)
  return m
}
function release(group){
  const all=new Set()
  group.traverse(o=>{
    if(o.geometry)all.add(o.geometry)
    if(o.material){
      all.add(o.material)
      if(o.material.map)all.add(o.material.map)
    }
  })
  all.forEach(p=>p.dispose())
}
function desk(group){
  const parts=[]
  function box(w,h,d,x,y,z,tint){
    const geo=new T.BoxGeometry(w,h,d).translate(x,y,z).toNonIndexed()
    const col=new T.Color(tint),colors=[]
    for(let i=0;i<geo.attributes.position.count;i++)colors.push(...col.toArray())
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
    parts.push(geo)
  }
  box(2.85,.068,1.35,0,-.038,0,wood)
  for(const x of [-1,1]){
    for(const z of [-1,1])box(.12,.77,.12,x*1.18,-.435,z*.48,0x57311b)
    box(2.54,.11,.064,0,-.132,x*.48,0x75431e)
    box(.11,.116,1,x*1.18,-.132,0,wood)
  }
  box(2.41,.135,.12,0,-.58,0,wood)
  mesh(group,mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true}))
}

function paper(w,h,painter){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  if(painter)painter(c.getContext('2d'),w,h)
  return c
}
function texture(c){
  const t=new T.CanvasTexture(c)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=2
  return t
}
const basic=(color,extra)=>new T.MeshBasicMaterial({color,...extra})
const face=(c)=>basic(0xffffff,{map:texture(c)})
const ring=(c,x,y,r)=>{c.beginPath();c.arc(x,y,r,0,tau)}
const grad=(g,...colors)=>{
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col))
  return g
}
function rnd(seed=47){
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
}
function oak(c,w,h){
  const random=rnd()
  c.fillStyle=grad(c.createRadialGradient(w*.51,h*.61,0,w*.5,h*.61,w*.54),'#db8a4b','#9e5727','#693719','#3e1e11')
  c.fillRect(0,0,w,h)
  for(let n=0;n<13200;n++){
    const px=random()*w,py=random()*h
    c.fillStyle=random()<.46?'#fcdd901f':'#1603032b'
    c.fillRect(px,py,random()**3*210+3,.45+random()**4*3.1)
  }
  for(let y=8;y<h;y+=134){
    c.fillStyle='#260f09';c.fillRect(0,y,w,3)
    c.fillStyle='#fac27d6a';c.fillRect(0,y+3,w,2)
    for(const x of [90,w-90]){
      c.fillStyle='#2f150a';ring(c,x,y+20,8);c.fill()
    }
  }
  // Woven linen runner and its stitched selvage.
  const edge=w*.213
  c.fillStyle='#150a05aa';c.fillRect(edge-4,0,w-2*edge+8,h)
  c.fillStyle='#ecd1a0';c.fillRect(edge,0,w-2*edge,h)
  c.save();c.beginPath();c.rect(edge,0,w-2*edge,h);c.clip()
  c.fillStyle='#841728b5'
  for(let n=0;n<w;n+=48){
    c.fillRect(n,0,24,h);c.fillRect(0,n,w,24)
  }
  c.fillStyle='#5f1120a0'
  for(let n=0;n<w;n+=48){
    c.fillRect(n+28,0,2,h);c.fillRect(0,n+28,w,2)
  }
  c.fillStyle='#13050234'
  for(let n=0;n<w;n+=4){c.fillRect(n,0,1,h);c.fillRect(0,n,w,1)}
  c.fillStyle='#ffe3b86a'
  for(const side of [edge,w-edge-2])for(let n=0;n<h;n+=6)c.fillRect(side,n,2,3)
  c.restore()
  c.fillStyle=grad(c.createRadialGradient(w*.51,h*.65,55,w*.51,h*.65,h*.7),'#b75d140d','#6b351446','#1f0904ba')
  c.fillRect(0,0,w,h)
  // Contact shadows, labels, copper drink mats and spill rings are
  // part of the tabletop, so no real-time shadow passes are required.
  c.save();c.translate(w/2,h/2);c.scale(w/2.85,h/1.35)
  function shadow(x,z,r,scale){
    c.save();c.translate(x,z);c.scale(r,scale*r)
    c.fillStyle=grad(c.createRadialGradient(0,0,0,0,0,1),'#120501eb','#210500a0','#22030200')
    c.fillRect(-1,-1,2,2);c.restore()
  }
  for(const i of lift){
    shadow(sign(i)*bottleX-.019,zBeer+.022,.13,.91)
    shadow(sign(i)*bottleX-.027,zBeer+.051,.085,1.67)
  }
  shadow(0,.0,.18,.5)
  for(const i of seats){
    const x=px(i)
    shadow(x-.012,zCup+.012,.093,.86)
    shadow(x,zCard,.101,.41)
    c.fillStyle='#4a1f12';ring(c,x,zCup,.068);c.fill()
    c.fillStyle='#f2c47c';ring(c,x,zCup,.066);c.fill()
    c.fillStyle='#284135';ring(c,x,zCup,.064);c.fill()
    c.strokeStyle='#c08750';c.lineWidth=.0016;ring(c,x,zCup,.06);c.stroke()
    for(let p=0;p<50;p++){
      c.fillStyle='#ffddb1';ring(c,x+.056*cos(p*tau/50),zCup+.056*sin(p*tau/50),.0015);c.fill()
    }
    shadow(x,zCup,.054,1)
  }
  c.restore()
}
function title(c,text,x,y,font,w,ink){
  c.fillStyle=ink;c.textAlign='center';c.font=font
  c.fillText(text,x,y,w)
}
function card(c,name,here,chosen){
  const w=384,h=132
  c.fillStyle=grad(c.createLinearGradient(0,0,0,h),...(chosen?['#fff6c7','#f8bf63','#c48728']:here?['#ffefc8','#ffdfad','#d79e60']:['#dbbc8b','#c59b63','#8a5e39']))
  c.fillRect(0,0,w,h)
  c.strokeStyle='#803c1e';c.lineWidth=4;c.strokeRect(10,9,w-20,h-18)
  c.lineWidth=1.4;c.strokeRect(16,15,w-32,h-30)
  title(c,name,w/2,94,'bold 86px Georgia,serif',319,'#391b12')
}
function label(c,i,g){
  const w=416,h=424,ink=i?'#781329':'#1f4337'
  c.fillStyle=grad(c.createLinearGradient(0,0,w,0),'#976436','#f7d6a0','#ffecc4','#edd19c','#b47f47')
  c.fillRect(0,0,w,h)
  c.fillStyle=ink;c.fillRect(0,31,w,60)
  c.strokeStyle=ink;c.lineWidth=9;c.strokeRect(12,12,w-24,h-24)
  title(c,'DE SMET',208,76,'bold 45px Georgia,serif',282,'#fdf1c9')
  title(c,i?'Kriek':'Lambic',208,198,'bold 98px Georgia,serif',370,ink)
  c.fillStyle='#bf8947';c.fillRect(55,229,w-110,6)
  title(c,i?g.tree:g.name,208,309,'bold 63px Georgia,serif',350,ink)
  title(c,i?'№ '+g.number:'Pajottenland',208,376,'bold 41px Georgia,serif',335,ink)
}
function slate(c,g){
  const w=512,h=356
  c.fillStyle=grad(c.createLinearGradient(0,0,0,h),'#51260f','#b56d32','#34170b')
  c.fillRect(0,0,w,h)
  c.fillStyle=grad(c.createLinearGradient(0,0,w,h),'#152322','#304238','#101e19')
  c.fillRect(15,15,w-30,h-30)
  c.strokeStyle='#ac894c';c.lineWidth=2;c.strokeRect(26,26,w-52,h-52)
  if(g.mark?.length){
    c.beginPath();c.lineJoin='round';c.lineCap='round'
    for(const [x,y] of g.mark)c.lineTo(60+x*110,132+y*108)
    c.strokeStyle='#f8e9c4';c.lineWidth=9;c.stroke()
  }
  title(c,g.name,256,111,'bold 78px Georgia,serif',413,'#fbe8c2')
  title(c,'№ '+g.number,g.mark?.length?308:256,222,'bold 112px Georgia,serif',278,'#ffd190')
  title(c,g.tree+'  ·  '+g.year,256,305,'bold 58px Georgia,serif',394,'#f4daae')
}
const vertexShader=`
varying vec3 p,N;
void main(){
  p=position;
  N=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const glassShader=`
varying vec3 p,N;
uniform float level,red,clock,flow,foam;
float line(float a,float s){return s*s/(a*a+s*s);}
float stripe(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x);}
float bead(vec2 v){
  float k=fract(sin(dot(floor(v),vec2(24.21,13.102)))*3138.53);
  return smoothstep(.71,.997,k)*(1.-smoothstep(.032,.101,length(fract(v)-vec2(.1+.8*k,.9-.77*k))));
}
void main(){
  float x=p.x/max(.00001,length(p.xz)),y=p.y;
  float u=normalize(N).x;
  float edge=smoothstep(.77,.992,abs(u)),rim=smoothstep(.973,.998,y),foot=1.-smoothstep(.032,.15,y);
  float ribs=fract(atan(p.x,p.z)*3.81972);
  float relief=stripe(y,.048,.355+.027*ribs,.011);
  float wave=flow*(.013*sin(11.*clock+x*4.)+.012*cos(25.*p.z-clock*12.));
  float h=y-level-wave;
  float malt=(1.-smoothstep(-.005,.006,h))*smoothstep(.10,.114,y)*(1.-smoothstep(.935,1.,abs(u)));
  float bubbles=bead(vec2(p.x*51.,y*26.-3.*clock))+.86*bead(vec2(p.x*102.,y*39.-5.*clock));
  vec3 gold=vec3(.88,.39,.034)+vec3(.093,.237,.056)*line(u+.28,.31);
  vec3 ruby=mix(vec3(.73,.139,.022),vec3(.39,.005,.062),red);
  ruby+=vec3(.23,.035,.019)*line(u+.28,.26);
  vec3 tint=mix(gold,ruby,smoothstep(0.,.49,red));
  tint*=1.-.5*edge-.28*foot;
  tint+=vec3(.3,.19,.124)*(line(h+.015,.016)+.7*bubbles);
  tint+=vec3(.3,.12,.046)*(line(y-.142,.052)+line(u-.65,.084));
  float cap=stripe(h,.0,foam+.01*edge+.005*sin(x*36.),.004)*step(.01,foam);
  vec3 beer=mix(tint,mix(vec3(.977,.856,.593),vec3(.986,.688,.585),red)*(.93+.13*bubbles-.29*edge),cap);
  vec3 rgb=mix(vec3(.31,.28,.22)+foot*(.15+.18*cos(x*26.)),beer,max(malt,cap));
  rgb+=relief*(.12*ribs+.14*line(ribs-.84,.091));
  float glint=.66*line(u-.82,.02)+.89*line(u+.909,.017)+.66*line(u+.49,.017)*line(y-.63,.3);
  glint+=.63*line(u-.42,.019)*line(y-.77,.13)+.37*line(y-.037,.012)+line(y-.013,.007);
  glint+=.76*line(y-.991,.005)+.32*line(y-.982,.006);
  float panes=stripe(u,.48,.69,.01)+stripe(u,.72,.83,.01);
  panes*=1.-stripe(y+.07*u,.71,.747,.01)-stripe(y+.07*u,.89,.914,.005);
  glint+=(line(y-.509,.006)+line(y-.893,.006))*stripe(x,-.26,.26,.01)*.7;
  rgb+=vec3(1.,.927,.78)*glint+vec3(.82,.91,1.)*panes*(.04+y*.25);
  float opacity=.145+.54*edge+.54*foot+.52*rim+glint+.26*panes;
  gl_FragColor=vec4(rgb,min(1.,max(opacity,max(malt,cap))));
}`
const bottleShader=`
varying vec3 p,N;
uniform float red;
float line(float a,float s){return s*s/(a*a+s*s);}
void main(){
  vec3 n=normalize(N);
  float u=n.x;
  float y=p.y,x=p.x/max(.00001,length(p.xz));
  float edge=smoothstep(.83,1.,abs(u));
  float neck=smoothstep(.62,.9,y);
  float glint=line(u-.68,.027)*.6+line(u+.79,.011)*.73+line(u+.42,.022)*line(y-.51,.24)*.35;
  glint+=.62*line(y-.992,.005)+.41*line(y-.929,.004)+.59*line(y-.971,.005)+.37*line(y-.029,.008);
  float panes=(smoothstep(.46,.5,u)-smoothstep(.68,.7,u))*(1.-line(y+n.y*.13-.71,.018));
  vec3 base=mix(vec3(.121,.153,.043),vec3(.086,.069,.037),red)*(1.-edge*.75);
  base+=vec3(.113,.149,.047)*line(u+.29,.19)+vec3(.09,.126,.067)*neck;
  base+=vec3(.19,.109,.05)*line(n.y-.38,.18)*line(u-.167,.38);
  gl_FragColor=vec4(base+glint*vec3(1.,.9,.77)+panes*vec3(.166,.229,.255),1.);
}`
function lathe(profile,n=40){
  return new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),n)
}
function glass(group,i){
  const uniforms={}
  for(const s of ['level','red','clock','flow','foam'])uniforms[s]={value:0}
  const mat=new T.ShaderMaterial({
    vertexShader,fragmentShader:glassShader,uniforms,transparent:true,depthWrite:false,side:T.DoubleSide
  })
  const root=new T.Group()
  group.add(root)
  root.position.set(px(i),.001,zCup)
  root.scale.setScalar(.152)
  const wall=mesh(root,lathe([[.209,.001],[.223,.016],[.23,.042],[.246,.321],[.267,.564],[.305,.985],[.306,.997],[.299,1],[.289,.998],[.287,.973]]),mat)
  wall.renderOrder=5
  const foam=texture(paper(128,128,(c,w,h)=>{
    const random=rnd(93)
    c.fillStyle=grad(c.createRadialGradient(64,64,2,64,64,64),'#fff7ed','#fffef6','#edd9c5')
    c.fillRect(0,0,w,h)
    for(let n=0;n<650;n++){
      const a=random()*tau,r=62*random()**.47
      ring(c,64+r*cos(a),64+r*sin(a),.55+random()**2*2)
      c.fillStyle=random()<.65?'#ffffffb0':'#7c45144a';c.fill()
    }
  }))
  const surface=mesh(root,new T.CircleGeometry(1,42),basic(0xffffff,{map:foam}))
  surface.rotation.x=-PI/2
  return ({height,foam,red,flow},t)=>{
    uniforms.red.value=red
    uniforms.level.value=height
    uniforms.foam.value=foam
    uniforms.clock.value=t
    uniforms.flow.value=flow
    surface.visible=height>0
    surface.position.y=height+foam
    surface.scale.setScalar(.216+.073*height)
    surface.material.color.setRGB(1,.815-red*.204,.492+red*.045)
  }
}
function bottle(group,i,map){
  const root=new T.Group()
  group.add(root);root.scale.setScalar(.314)
  const geo=lathe([[.131,.0],[.14,.021],[.144,.047],[.144,.516],[.142,.558],[.133,.59],[.12,.622],[.099,.649],[.074,.676],[.056,.709],[.05,.75],[.045,.937],[.057,.941],[.057,.949],[.052,.952],[.052,.963],[.059,.969],[.059,.994],[.053,1],[.034,1],[.032,.96]],32)
  mesh(root,geo,new T.ShaderMaterial({vertexShader,fragmentShader:bottleShader,uniforms:{red:{value:i}}}))
  mesh(root,new T.CylinderGeometry(.145,.145,.326,32,1,true,-1.34,2.68),face(map),0,.304,0)
  mesh(root,new T.CylinderGeometry(.051,.052,.085,24),basic(i?0x9c1b32:0xb3752a),0,.809)
  return ({x,y,z,angle},dim)=>{
    root.position.set(x,y,z);root.rotation.z=angle
    root.children[1].material.color.setScalar(dim?.46:1)
  }
}
function buildGl(group,papers){
  desk(group)
  const top=mesh(group,new T.PlaneGeometry(2.85,1.35),face(papers.oak))
  top.rotation.x=-PI/2
  const cards=seats.map(i=>{
    const card=mesh(group,new T.PlaneGeometry(.137,.047),face(papers.cards[i]),px(i),.024,zCard)
    card.rotation.x=-.389
    return card
  })
  const plaque=mesh(group,new T.PlaneGeometry(.217,.151),face(papers.slate),0,.128,.022)
  plaque.rotation.x=-.167
  const easel=mesh(group,new T.BoxGeometry(.224,.246,.014),basic(0x381b09),0,.121,.012)
  easel.rotation.x=-.167
  const glasses=seats.map(i=>glass(group,i))
  const bottles=lift.map(i=>bottle(group,i,papers.labels[i]))
  const halos=lift.map(i=>{
    const halo=mesh(group,new T.RingGeometry(.055,.060,40),basic(0xffcf61),sign(i)*bottleX,.001,zBeer)
    halo.rotation.x=-PI/2
    return halo
  })
  const stream=mesh(group,new T.CylinderGeometry(.0049,.0033,1,12),basic(0xf39323))
  // Two fallen corks in the light, just beside the left place.
  const cork=mesh(group,new T.CylinderGeometry(.013,.013,.043,16),new T.MeshLambertMaterial({color:0xb98343}),-.23,.013,.158)
  cork.rotation.set(.92,.19,1.21)
  const cap=mesh(group,new T.CylinderGeometry(.016,.017,.016,16),cork.material)
  cap.position.set(0,.022,0).applyQuaternion(cork.quaternion).add(cork.position);cap.quaternion.copy(cork.quaternion)
  return (state,t)=>{
    const {g,dirty,fill,positions,jet}=state
    if(dirty)for(const m of [...cards,plaque])m.material.map.needsUpdate=true
    for(const i of seats)glasses[i](fill[i],t)
    for(const i of lift){
      if(dirty)group.traverse(m=>{
        if(m.material?.map?.image===papers.labels[i])m.material.map.needsUpdate=true
      })
      bottles[i](positions[i],g.mode==='serve'&&g.remaining?.[i]===0)
      halos[i].visible=g.mode==='serve'&&g.bottle===i&&!jet
    }
    stream.visible=!!jet
    if(jet){
      stream.position.set(jet.x,jet.y-jet.h*.5,jet.z)
      stream.scale.set(jet.w,jet.h,jet.w)
      stream.material.color.setHex(jet.kind?0xd62a35:0xffbf49)
    }
  }
}
function physics(g,anim,ms){
  const p=anim?clip((ms-anim.start)/945):1
  const flow=ease((p-.343)/.385)
  const swing=ease(p/.294)*(1-ease((p-.772)/.228))
  const tilt=ease((p-.126)/.197)*(1-ease((p-.675)/.202))
  const fill=seats.map(i=>{
    const arr=g.fills?.[i]||[]
    const live=anim?.seat===i&&p<1
    const n=live?arr.length-1+flow:arr.length
    const cherry=arr.filter(v=>v===1).length-(live&&anim.kind===1?1-flow:0)
    const head=live?ease((p-.343)/.2)*(1-ease((p-.73)/.27)):0
    // Tapered glass, radius .216+.073*y. Equal measures displace
    // progressively less height. Reconstruct the height from the volume.
    const lo=.2241,hi=.278
    const h=(Math.cbrt(lo**3+clip(n/2)*(hi**3-lo**3))-.216)/.073
    return {height:n>0?h:-1,red:n>0?cherry/n:0,foam:n>0?.039+.041*head:0,flow:head}
  })
  let jet=null
  const positions=lift.map(kind=>{
    const x=sign(kind)*bottleX
    if(!anim||anim.kind!==kind||p===1)return {x,y:0,z:zBeer,angle:0}
    const direction=anim.seat===1?sign(kind):1-anim.seat
    const angle=direction*(.13*swing+1.786*tilt)
    const lipY=.214+.015*sin(phase(p)*PI)
    // Reach over the glass before lowering the lip. Pivot around
    // the mouth, then lift the shoulder clear on the return.
    const tx=px(anim.seat),tz=zCup
    const lipX=x+(tx-x)*swing,lipZ=zBeer+(tz-zBeer)*swing
    const h=.314+(lipY-.314)*tilt+.21*sin(PI*swing)
    const w=ease((p-.305)/.078)*(1-ease((p-.668)/.060))
    if(w>0){
      const f=fill[anim.seat]
      const surface=max(.017,(f.height+f.foam)*.152)
      jet={kind,x:lipX,y:h,z:lipZ,h:(h-surface)*ease((p-.305)/.038),w}
    }
    return {x:lipX+sin(angle)*.314,y:h-cos(angle)*.314,z:lipZ,angle}
  })
  return {fill,positions,jet,g}
}
const phase=p=>clip((p-.3)/.445)
export function feastPour({real,canvas,ask,moving}){
  const group=new T.Group()
  const papers={oak:paper(2048,1024,oak),labels:lift.map(()=>paper(416,424)),cards:seats.map(()=>paper(384,132)),slate:paper(512,356)}
  const refresh=real?buildGl(group,papers):null
  let last,prevKey='',anim
  const where=new T.Vector3()
  function locate(x,y,camera){
    const {left,top,width:w,height:h}=canvas.getBoundingClientRect()
    const size=min(w,h*1.24)
    const u=x-left,v=y-top
    function center(x,yy,z,fx,fy){
      if(!real)return [w/2+fx*size,h/2+fy*size]
      const point=group.localToWorld(where.set(x,yy,z)).project(camera)
      return [(point.x+1)*w/2,(1-point.y)*h/2]
    }
    for(const i of lift){
      const [cx,cy]=center(sign(i)*bottleX,.155,zBeer,sign(i)*.213,-.13)
      if(abs(u-cx)<.104*size&&abs(v-cy)<.124*size)return 3+i
    }
    let best=-1,dist=.163*size
    for(const i of seats){
      const [cx,cy]=center(px(i),.076,zCup,(i-1)*.29,.066)
      if(v<cy-.15*size||v>cy+.216*size)continue
      const dx=abs(u-cx)
      if(dx<dist){best=i;dist=dx}
    }
    return best
  }
  function draw(g={},now=performance.now(),ctx,w,h){
    const key=[g.name,g.number,g.tree,g.year,g.guests,g.active,g.choice,g.mode,JSON.stringify(g.mark)].join('|')
    const dirty=prevKey!==key
    if(dirty){
      const tag={name:g.name||'Old Chapel',number:g.number||31,tree:g.tree||'Chapel',year:g.year||2015,mark:g.mark}
      for(const i of seats)card(papers.cards[i].getContext('2d'),g.guests?.[i]||['Jan','Rosa','Léa'][i],g.mode!=='serve'||g.active?.[i],g.choice===i)
      for(const i of lift)label(papers.labels[i].getContext('2d'),i,tag)
      slate(papers.slate.getContext('2d'),tag)
      prevKey=key
    }
    const same=last?.year===g.year&&last?.mode==='serve'&&['serve','night','finish'].includes(g.mode)
    if(!same&&last?.mode!==g.mode||moving?.()===false||g.paused||last?.year!==g.year)anim=null
    else if(same&&g.fills&&last.fills){
      if(seats.some(i=>g.fills[i].length<last.fills[i].length))anim=null
      else for(const i of seats)if(g.fills[i].length===last.fills[i].length+1)anim={seat:i,kind:g.fills[i].at(-1),start:now}
    }
    last=g
    if(anim&&now-anim.start>=945)anim=null
    const state={...physics(g,anim,now),dirty}
    if(real)refresh(state,now*.001)
    else if(ctx)drawFlat(ctx,w,h,state,papers)
    if(anim)ask()
  }
  return {group,draw,pose,locate,dispose:()=>release(group)}
}
const oval=(c,x,y,w,h)=>{
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau)
}
function drawFlat(c,w,h,state,papers){
  const {g,fill,jet,positions}=state
  const size=min(w,h*1.24),unit=size/600
  c.save()
  c.translate(w*.5,h*.5);c.scale(unit,unit)
  const span=w*.5/unit,bottom=h*.5/unit
  c.fillStyle=grad(c.createLinearGradient(0,-bottom,0,-111),'#1b100c47','#341907df','#160905e8')
  c.fillRect(-span,-bottom,2*span,max(0,bottom-94))
  c.fillStyle='#48270f';c.fillRect(-span,-99,2*span,100+bottom)
  // Flatten the perspective strips once. A pour needs just one cloth draw,
  // and the source oak canvas can be released on the fallback path.
  if(!papers.linen){
    papers.linen=paper(1728,512,(tile,width,height)=>{
      for(let n=0;n<height;n++){
        const scale=.54+.59*n/height,row=n*1024/height
        // Reuse a clean stripe beneath the three separate drink mats.
        const stripe=row>=470&&row<=920?row%48+288:row
        const half=1425*scale*1.5
        tile.drawImage(papers.oak,0,stripe,2048,2,width*.5-half,n,2*half,1)
      }
    })
    papers.oak=null
  }
  c.drawImage(papers.linen,-576,-99,1152,342)
  c.fillStyle=grad(c.createLinearGradient(0,240,0,350),'#3c1a0c','#210f08')
  c.fillRect(-span,242,2*span,max(0,bottom-240))
  c.drawImage(papers.slate,-69,-151,138,101)
  function vessel(i,p){
    const s=clip((p.z-zBeer)/(zCup-zBeer))
    const lip=p.x-.314*sin(p.angle)
    const x=lip*(126/bottleX*(1-s)+173/spacing*s)+230*sin(p.angle)
    const y=20+(p.z-zBeer)*225-730*(p.y+.314*cos(p.angle)-.314)-230*(1-cos(p.angle))
    c.save()
    c.translate(x,y)
    c.rotate(-p.angle)
    const glass=grad(c.createLinearGradient(-41,0,41,0),'#0d0e04','#222910','#475420','#1d270a','#33441c','#0d0904')
    c.fillStyle=glass
    c.beginPath();c.moveTo(-11,-225);c.lineTo(-13,-158);c.bezierCurveTo(-16,-136,-38,-138,-38,-104)
    c.lineTo(-38,-9);c.quadraticCurveTo(-38,4,0,4);c.quadraticCurveTo(38,4,38,-9)
    c.lineTo(38,-104);c.bezierCurveTo(38,-138,16,-136,13,-158);c.lineTo(11,-225);c.closePath()
    c.fill()
    c.lineWidth=1.5;c.strokeStyle='#c39859';c.stroke()
    c.fillStyle='#deecce53';c.fillRect(16,-110,8,97)
    c.fillRect(5,-210,3,53);c.fillStyle='#ffffffad'
    c.fillRect(-32,-110,2,98)
    c.fillStyle=glass;c.fillRect(-15,-230,30,17)
    c.strokeStyle='#decc91';c.strokeRect(-15,-230,30,17)
    c.fillStyle=i?'#9e142e':'#b97734';c.fillRect(-13,-195,26,15)
    c.globalAlpha=g.mode==='serve'&&g.remaining?.[i]===0?.55:1
    c.drawImage(papers.labels[i],-38,-100,76,76)
    c.restore()
  }
  for(const i of lift){
    c.fillStyle='#14070598';oval(c,sign(i)*126,16,60,14);c.fill()
    if(g.mode==='serve'&&g.bottle===i&&!jet){
      c.strokeStyle='#ffdb77';c.lineWidth=3;oval(c,sign(i)*126,20,50,14);c.stroke()
    }
  }
  for(const i of lift)if(!positions[i].angle)vessel(i,positions[i])
  for(const i of lift)if(positions[i].angle)vessel(i,positions[i])
  if(jet){
    c.fillStyle=jet.kind?'#bf153c':'#ffc22d'
    const y=20+(jet.z-zBeer)*225-730*(jet.y-.314)-230
    c.fillRect(jet.x*(173/spacing)-4*jet.w,y-1,8*jet.w,jet.h*955+1)
  }
  for(const i of seats){
    const {height,red,foam}=fill[i]
    const x=(i-1)*173
    c.save();c.translate(x,110)
    c.fillStyle='#321309';oval(c,0,5,77,25);c.fill()
    c.fillStyle='#224029';c.strokeStyle='#f2c786';c.lineWidth=2;oval(c,0,4,72,22);c.fill();c.stroke()
    c.fillStyle='#e7caafab';oval(c,0,1,39,10);c.fill()
    if(height>0){
      const y=-147*(height+foam),r=36+height*13
      const col=red>.8?['#370311','#8a061c','#cf1333','#710116','#3d0510']:
        red>.3?['#781515','#bd3715','#ee541f','#cc3523','#771014']:
        ['#932800','#d97406','#ffbd24','#fa9a12','#9c3806']
      c.fillStyle=grad(c.createLinearGradient(-r,0,r,0),...col)
      c.beginPath();c.moveTo(-r,y);c.lineTo(-36,-20);c.quadraticCurveTo(0,-2,36,-20);c.lineTo(r,y)
      c.closePath();c.fill()
      c.fillStyle=red>.5?'#ffcbb8':'#ffedbf'
      oval(c,0,y,r,10);c.fill()
      c.strokeStyle='#fff1bc';c.lineWidth=2;c.stroke()
      c.fillStyle='#fff1b8a0'
      for(let k=0;k<51;k++){
        const q=(k*113.31)%1
        ring(c,(q-.5)*67,-18+(y+26)*((k*13.721)%1),.45+k%3*.28);c.fill()
      }
    }
    c.fillStyle=grad(c.createLinearGradient(-54,0,54,0),'#fff0c68f','#fdecac14','#ffddb200','#eda98e0b','#fffadd8e')
    c.strokeStyle='#fffad9';c.lineWidth=1.65
    c.beginPath();c.moveTo(-51,-149);c.lineTo(-40,0);c.quadraticCurveTo(0,20,40,0);c.lineTo(51,-149);c.stroke();c.fill()
    c.fillStyle='#e4f5ff3c'
    c.beginPath();c.moveTo(27,-137);c.lineTo(20,-13);c.lineTo(28,-13);c.lineTo(39,-137);c.fill()
    c.strokeStyle='#fffde4d0';c.beginPath();c.moveTo(-41,-144);c.lineTo(-32,-10);c.stroke()
    for(const n of [38,80]){
      c.beginPath();c.moveTo(-11,-n);c.lineTo(11,-n);c.stroke()
    }
    c.strokeStyle='#fff5d4';oval(c,0,-149,51,12);c.stroke()
    c.fillStyle='#170602a8';c.fillRect(-81,22,162,54)
    c.drawImage(papers.cards[i],-78,19,156,51)
    c.restore()
  }
  c.restore()
}
