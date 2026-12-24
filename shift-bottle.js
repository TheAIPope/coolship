import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// The same vertical profile is used at the press and on the finished bottle.
// All heights are local to the base, including the actual beer and foam marks.
const pi=Math.PI,turn=2*pi
const profile=[
  [0,.337],[.006,.383],[.019,.407],[.034,.419],[.06,.427],
  [.102,.429],[.115,.43],[.137,.427],[.16,.429],[.43,.43],
  [1.48,.43],[1.62,.427],[1.69,.421],[1.746,.411],[1.804,.392],
  [1.862,.362],[1.916,.324],[1.968,.279],[2.014,.24],[2.06,.208],
  [2.12,.18],[2.185,.159],[2.252,.149],[2.34,.145],[2.71,.14],
  [2.76,.136],[2.788,.133],[2.8,.139],[2.812,.17],[2.824,.175],
  [2.85,.17],[2.863,.151],[2.882,.151],[2.891,.175],[2.903,.177],
  [2.967,.176],[2.987,.17],[3,.147],[3,.104],[2.99,.096],[2.88,.096]
]
export function levelRadius(y){
  if(y<=0)return profile[0][1]
  for(let i=1;i<profile.length;i++){
    const [b,r]=profile[i]
    if(b>=y){
      const [a,q]=profile[i-1]
      return q+(r-q)*(y-a)/(b-a)
    }
  }
  return .147
}
const lathe=(points,n=48)=>new T.LatheGeometry(points.map(([h,r])=>new T.Vector2(r,h)),n)
const mesh=(group,geo,material)=>{
  const m=new T.Mesh(geo,material)
  group.add(m)
  return m
}
function painter(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  const g=c.getContext('2d')
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  return {g,map}
}
function randomSource(){
  let n=3
  return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
}
// One small repeating texture, reused for the irregular bubbles and the
// glints on rising beads. The camera sees less than one tile across.
function bubbles(){
  const {g,map}=painter(256,256),random=randomSource()
  map.colorSpace=T.NoColorSpace
  g.fillStyle='#bbb'
  g.fillRect(0,0,256,256)
  for(let i=0;i<3100;i++){
    const x=random()*256,y=random()*256,r=.45+3.5*random()**3
    g.beginPath()
    g.arc(x,y,r,0,turn)
    g.fillStyle=random()<.36?'#aaa':'#ddd'
    g.fill()
    g.strokeStyle='rgba(0,0,0,.43)'
    g.lineWidth=.7
    g.stroke()
    g.beginPath()
    g.arc(x,y,r*.67,.65,2.29)
    g.strokeStyle='#fff'
    g.stroke()
  }
  return map
}
const vertexShader=`
varying vec3 pos,N;
void main(){
  pos=position;
  N=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
// Paint the projected fluid and a moving pouring jet directly on the lathed
// glass. No separate refractive pass or transparent depth-sorting of layers.
// Fixed workshop reflections are authored in display RGB.
const fragmentShader=`
uniform float level,foam,pour,spill,t;
uniform sampler2D suds;
varying vec3 pos,N;

float sat(float x){return clamp(x,0.,1.);}
float line(float x,float w){return w*w/(x*x+w*w);}
float band(float x,float a,float b,float w){return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x);}
float bead(vec2 v){
  float k=fract(sin(dot(floor(v),vec2(12.9898,78.233)))*4375.545);
  vec2 d=fract(v)-vec2(.19+k*.54,.74-.48*k);
  return smoothstep(.83,.99,k)*(1.-smoothstep(.037,.097,length(d)));
}
void main(){
  vec3 n=normalize(N);
  float y=pos.y, x=pos.x, r=length(pos.xz);
  float q=x/r;
  float side=smoothstep(.66,.99,abs(q));
  float lip=smoothstep(2.79,2.83,y);
  float atBase=1.-smoothstep(.07,.197,y);
  float grain=texture2D(suds,vec2(x,y)*.75).r-.7;
  float thick=sat(.14+side+.66*atBase+.36*lip);
  float lamp=line(q-.56,.24);
  vec3 rgb=mix(vec3(.285,.348,.124),vec3(.016,.044,.022),thick);
  rgb+=vec3(.095,.119,.016)*lamp+vec3(.11,.088,.015)*line(y-1.95,.12);
  float alpha=.41+thick*.51;

  // The glass is thick at the punt. The upper gold edge follows the amount
  // of beer, while the pale cap settles independently of it.
  float wave=sin(23.*x+t*7.)*.58+cos(43.*x-t*10.)*.3+grain*.48;
  float h=y-level-.011*side-.009*wave*pour;
  float beer=1.-smoothstep(-.005,.005,h);
  float foot=.084+.117*(1.-smoothstep(.015,.30,abs(x)));
  float bottom=smoothstep(foot-.005,foot+.005,y);
  float head=band(h,.002,foam+wave*.014,.006)*sat(foam*72.);
  vec3 ale=mix(vec3(.43,.149,.021),vec3(.903,.514,.061),1.-sat(abs(q+.13)));
  ale+=vec3(.125,.097,.022)*(lamp+line(y-.35,.25));
  ale+=vec3(.13,.214,.15)*line(h+.02,.021);
  ale-=vec3(.24,.153,.021)*smoothstep(.1,2.34,-h);
  float beads=bead(vec2(x*13.,(y-t*.35)*11.))+.76*bead(vec2(x*25.,(y-t*.49)*16.));
  ale+=vec3(.49,.41,.23)*beads;
  ale*=1.-side*.69;
  ale+=vec3(.129,.084,.016)*line(q-.59,.12);
  // A narrow green seam remains visible on the sides and across the punt.
  ale=mix(ale,rgb,.72*smoothstep(.84,.967,abs(q)));
  rgb=mix(rgb,ale,beer*bottom);
  float cap=texture2D(suds,vec2(x,y-t*.018)).r;
  vec3 cream=mix(vec3(.645,.426,.244),vec3(1.12,1.057,.876),cap);
  cream+=vec3(.04,.075,.11)*smoothstep(0.,max(.003,foam),h);
  cream*=1.-.36*side;
  rgb=mix(rgb,cream,head*bottom);
  alpha=mix(alpha,.98,max(head,beer)*bottom);
  if(pour>.0){
    float dx=x+.006*sin(13.*y+31.*t)+.002*cos(43.*y-16.*t);
    float w=.041-.015*sat(2.78-y)+.007*sin(7.*y+24.*t);
    float jet=(1.-smoothstep(w-.006,w+.004,abs(dx)))*pour*smoothstep(.0,.012,h-foam);
    rgb=mix(rgb,vec3(.84,.4,.035)+vec3(.39,.4,.18)*line(dx+w*.59,.007),jet);
    alpha=mix(alpha,.925,jet);
  }

  if(spill>.0){
    float drips=line(q-.38+.085*sin(y*9.),.135)+line(q+.22,.089)+line(q+.69,.087);
    float drops=sat(drips*2.5+smoothstep(2.86,3.,y))*smoothstep(2.83-2.32*spill,3.,y);
    rgb=mix(rgb,cream,spill*drops);
    alpha=mix(alpha,1.,spill*drops);
  }
  // The sloping shoulder catches a higher row of panes than the belly.
  float u=q+.008*sin(5.*y)+.003*sin(21.*y)+.016*grain;
  float v=y+.55*n.y+.16*u;
  float window=band(u,-.815,-.649,.014)+.78*band(u,-.606,-.469,.012);
  float mullion=1.-.91*(band(v,1.22,1.264,.009)+band(v,1.768,1.82,.012));
  float glint=window*mullion*(.042+.305*smoothstep(.85,2.01,v));
  glint+=line(u+.857,.018)*(.39+.46*sat(y*.5));
  glint+=.58*line(u-.775,.02)+.18*line(u-.845,.043);
  glint+=.32*line(u+.45,.012)*line(v-1.64,.57);
  glint+=.48*line(u-.37,.067)*line(n.y-.53,.18);
  glint+=.27*line(u-.465,.078)*line(y-.16,.36);
  glint+=.56*line(u+.21,.18)*line(n.y-.54,.15);
  glint+=.63*line(u+.07,.47)*line(y-2.969,.007);
  glint+=.39*line(y-.07,.005)*(.45+.45*sin(q*45.));
  glint*=1.-.72*side;
  rgb+=vec3(1.,.942,.787)*glint;
  rgb+=vec3(.093,.142,.195)*window*mullion;
  rgb+=vec3(.061,.078,.043)*line(y-2.827,.015);
  rgb+=vec3(grain*.073);
  alpha=sat(alpha+glint*.86);
  gl_FragColor=vec4(rgb,alpha);
}`
// The cork texture wraps the compressed plug and the swollen mushroom.
function stopper(){
  const {g,map}=painter(512,128),random=randomSource()
  g.fillStyle='#c18e59';g.fillRect(0,0,512,128)
  for(let i=0;i<3500;i++){
    g.fillStyle=random()<.5?'#ffeec25c':'#4922126b'
    g.fillRect(random()*512,random()*128,1+random()**4*9,random()**4*3+.55)
  }
  g.textAlign='center';g.fillStyle='#4d280e';g.font='bold 16px serif'
  g.fillText('D E   S M E T',256,69)
  const shape=lathe([[0,.091],[.24,.094],[.25,.146],[.27,.161],[.365,.165],[.389,.158],[.411,.138],[.418,.106],[.418,0]],32)
  shape.rotateY(pi)
  return new T.Mesh(shape,new T.MeshPhongMaterial({map,shininess:3,specular:0x342816}))
}
// Build wire in one buffer. Four twisted legs wrap a gold crown over
// the cork and end in a tensioning loop at the lip.
function wirehood(){
  const group=new T.Group(),wires=[]
  function strand(points,r=.007){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    wires.push(new T.TubeGeometry(curve,Math.max(10,points.length*2),r,5,false))
  }
  for(let i=0;i<4;i++){
    const angle=i*pi/2+pi/4,x=Math.sin(angle),z=Math.cos(angle)
    for(const s of [1,-1]){
      const points=[]
      for(let n=0;n<=20;n++){
        const a=n/20,d=.180+.014*Math.sin(a*pi),j=.006*s*Math.cos(6*pi*a)
        points.push([d*x+j*z,2.785+a*.397,d*z-j*x])
      }
      points.push([.152*x,3.211,.152*z],[.109*x,3.232,.109*z])
      strand(points,.006)
    }
  }
  for(const y of [2.777,2.793,3.19]){
    wires.push(new T.TorusGeometry(y>3?.17:.168,.0085,6,40).rotateX(pi/2).translate(0,y,0))
  }
  strand([[0,2.79,.17],[.028,2.767,.19],[.069,2.719,.189],[.038,2.66,.163],[-.038,2.66,.163],[-.065,2.719,.189],[-.031,2.77,.19],[0,2.79,.17]],.009)
  const mat=new T.MeshPhongMaterial({color:0xae8355,specular:0xffe5b4,shininess:22})
  mesh(group,mergeGeometries(wires),mat)
  mesh(group,lathe([[3.187,.149],[3.21,.159],[3.224,.144],[3.233,.088],[3.233,0]],32),
    new T.MeshPhongMaterial({color:0x893625,specular:0xffbc7a,shininess:35}))
  return group
}
function drawPaper(g,name){
  const random=randomSource()
  const w=640,h=512,blue='#243e3a',red='#8b3525',gold='#ad7932'
  const paper=g.createLinearGradient(0,0,w,0)
  for(const [x,color] of [[0,'#956436'],[.17,'#dace99'],[.43,'#fff1c6'],[.74,'#f0dba8'],[1,'#8f693c']])paper.addColorStop(x,color)
  g.fillStyle=paper;g.fillRect(0,0,w,h)
  for(const [margin,color,weight] of [[10,blue,10],[24,gold,5],[32,blue,2]]){
    g.lineWidth=weight;g.strokeStyle=color;g.strokeRect(margin,margin,w-margin*2,h-margin*2)
  }
  // A woodcut farmhouse vignette with a chimney, framed in barley.
  g.save();g.translate(w/2,155)
  g.lineWidth=4;g.strokeStyle=gold;g.beginPath();g.arc(0,0,87,pi,turn);g.stroke()
  for(let i=0;i<23;i++){
    const a=pi+i*pi/22
    g.beginPath();g.moveTo(Math.cos(a)*37,Math.sin(a)*37);g.lineTo(Math.cos(a)*81,Math.sin(a)*81);g.stroke()
  }
  for(const side of [-1,1]){
    g.save();g.scale(side,1);g.translate(107,-70);g.rotate(.43)
    g.fillStyle=gold;g.beginPath();g.moveTo(0,0);g.lineTo(0,120);g.stroke()
    for(let j=0;j<7;j++){
      g.beginPath();g.ellipse((j%2?-1:1)*9,j*14,6,18,(j%2?-1:1)*.65,0,turn);g.fill()
    }
    g.restore()
  }
  g.fillStyle=blue
  g.beginPath();g.moveTo(-95,11);g.lineTo(-57,-33);g.lineTo(66,-33);g.lineTo(96,11);g.fill()
  g.fillRect(-82,4,166,40);g.fillRect(27,-69,18,56);g.fillRect(24,-75,24,8)
  g.fillStyle='#f5ce83';g.fillRect(-12,14,24,30)
  for(const x of [-64,-42,37,59])g.fillRect(x,15,12,15)
  g.restore()
  g.textAlign='center'
  g.fillStyle=blue;g.font='bold 36px Georgia,serif';g.fillText('D E   S M E T',320,262)
  g.fillStyle=red;g.font='bold 81px Georgia,serif';g.fillText(name,320,352,464)
  g.lineWidth=4;g.strokeStyle=gold;g.beginPath();g.moveTo(123,376);g.lineTo(517,376);g.stroke()
  g.fillStyle=blue;g.font='bold 42px Georgia,serif';g.fillText('Pajottenland',320,430)
  for(let n=0;n<16000;n++){
    g.fillStyle=random()<.5?'#59330113':'#fffacd14'
    g.fillRect(random()*w,random()*h,random()*3,1+random()*3)
  }
}
function shadow(group){
  const {g,map}=painter(128,128)
  const fade=g.createRadialGradient(64,64,0,64,64,64)
  for(const [at,c] of [[0,'#080300e8'],[.54,'#0b0502ac'],[.71,'#0c070448'],[1,'#0e070400']])fade.addColorStop(at,c)
  g.fillStyle=fade;g.fillRect(0,0,128,128)
  const m=mesh(group,new T.PlaneGeometry(1.47,1.32).rotateX(-pi/2),new T.MeshBasicMaterial({transparent:true,map,depthWrite:false}))
  m.position.set(.026,.003,0)
}
// The family seal is an actual relief on a ribbon. Its small bevels catch
// the light as the last bottle turns out of the press. Batch it in one draw
// and only build it the first time this bench earns a seal.
function familySeal(){
  const parts=[]
  function add(geo,tint){
    if(geo.index)geo=geo.toNonIndexed()
    const color=new T.Color(tint)
    const n=geo.attributes.position.count
    const data=new Float32Array(n*3)
    for(let i=0;i<n;i++)color.toArray(data,3*i)
    geo.setAttribute('color',new T.BufferAttribute(data,3))
    parts.push(geo)
  }
  const gold=0xf1b94f,pale=0xffda7a,bronze=0xa35c17
  add(lathe([[2.05,.222],[2.12,.187]],36),0x831628)
  add(lathe([[2.097,.201],[2.11,.194]],36),pale)
  for(const sign of [-1,1]){
    const silk=new T.PlaneGeometry(1,1,8,1)
    const pos=silk.attributes.position
    for(let j=0;j<2;j++)for(let i=0;i<=8;i++){
      const x=i/8-.5
      pos.setXYZ(j*9+i,sign*(j?.072:.138)+x*.146,j?1.81:2.09,j?.429:Math.sqrt(Math.max(.001,.044-(sign*.138+x*.146)**2)))
    }
    silk.computeVertexNormals()
    add(silk,0xb8212a)
    // Swallowtail ends visible beneath the seal.
    const end=new T.Shape()
    end.moveTo(-.076,.11);end.lineTo(.076,.11);end.lineTo(.076,-.17)
    end.lineTo(0,-.096);end.lineTo(-.076,-.17)
    add(new T.ShapeGeometry(end).rotateZ(sign*.32).translate(sign*.116,1.585,.448),0xa81925)
  }
  function relief(geo,tint){
    add(geo.rotateX(-.21).translate(0,1.75,.433),tint)
  }
  const ring=(r,d,z,tint)=>relief(new T.TorusGeometry(r,d,7,40).translate(0,0,z),tint)
  const disc=(r,z,tint)=>relief(new T.CylinderGeometry(r,r,.022,40).rotateX(pi/2).translate(0,0,z),tint)
  disc(.205,0,bronze)
  disc(.198,.014,gold)
  disc(.153,.029,0x13392c)
  ring(.196,.009,.027,pale)
  ring(.151,.007,.043,bronze)
  ring(.143,.004,.046,pale)
  for(let i=0;i<24;i++){
    const a=i*turn/24
    relief(new T.SphereGeometry(.009,6,4).translate(.173*Math.sin(a),.173*Math.cos(a),.028),pale)
  }
  function leaf(x,y,a){
    const g=new T.SphereGeometry(1,10,6)
    g.scale(.025,.049,.008).rotateZ(a).translate(x,y,.05)
    relief(g,pale)
  }
  leaf(0,.083,0)
  leaf(0,-.082,0)
  for(const s of [-1,1])for(let i=0;i<3;i++){
    leaf(s*(.054-.005*i),.062-.043*i,-s*.84)
  }
  return new T.Mesh(mergeGeometries(parts),new T.MeshPhongMaterial({
    side:T.DoubleSide,vertexColors:true,specular:0xb29b73,shininess:76
  }))
}
export function shiftBottle(){
  const group=new T.Group()
  shadow(group)
  const stopperMesh=stopper(),wire=wirehood()
  group.add(stopperMesh,wire)
  const uniforms={suds:{value:bubbles()}}
  for(const key of ['level','foam','t','pour','spill'])uniforms[key]={value:0}
  const skin=mesh(group,lathe(profile),new T.ShaderMaterial({
    uniforms,vertexShader,fragmentShader,toneMapped:false,transparent:true,depthWrite:false
  }))
  skin.renderOrder=2
  const mouth=mesh(group,new T.CylinderGeometry(.041,.042,.056,10),new T.MeshBasicMaterial({color:0xe0932c}))
  mouth.position.y=3.024
  const {g,map}=painter(640,512)
  const paper=mesh(group,new T.CylinderGeometry(.435,.435,.903,44,1,true,-1.399,2.798),
    new T.MeshBasicMaterial({map}))
  paper.position.y=.95
  let prior,seal
  function update({level=0,foam=0,pour=0,cork=0,cage=0,label=0,medal=false,name='Old Chapel',spill=0,time=0}={}){
    uniforms.level.value=level
    uniforms.foam.value=foam
    uniforms.pour.value=pour
    uniforms.t.value=time
    uniforms.spill.value=spill
    mouth.visible=pour>0
    mouth.scale.x=mouth.scale.z=pour
    stopperMesh.visible=cork>0
    stopperMesh.position.y=3.455-.235*cork-.418
    wire.visible=cage>0
    wire.scale.x=wire.scale.z=1+.23*(1-cage)
    wire.position.y=.19*(1-cage)
    paper.visible=label>0
    if(medal&&label>.7&&!seal){
      seal=familySeal()
      group.add(seal)
    }
    if(seal){
      seal.visible=medal&&label>.7
      seal.rotation.y=pi*(1-label)
    }
    if(label>0){
      paper.rotation.y=pi*(1-label)
      if(name!==prior){
        drawPaper(g,name)
        map.needsUpdate=true
        prior=name
      }
    }
  }
  update()
  return {group,update}
}
