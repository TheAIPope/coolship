// Jules' trial bench, Maine. Distances are in the same units on both
// renderers. The liquid and brass sight marks use a single volume scale.
import * as T from 'three'

const {PI,min,max,sin,cos,abs,sqrt}=Math,TAU=2*PI
const clamp=x=>min(1,max(0,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x))
const pitch=.118,C=cos(pitch),S=sin(pitch)
const rad=y=>118+y*.062
// The glass tapers up from the thick foot. For a frustum the fill volume
// is proportional to r³ − r₀³. Start with Jules' 100 ml, add up to 100 ml.
const bottom=(rad(41)-5)**3,range=(rad(435)-5)**3-bottom
const height=v=>(Math.cbrt(bottom+range*(1+v)/2)-113)/.062
const amber=['#37160a','#a94609','#ee8f0c','#fdc342','#ffc135','#eb830c','#a84206','#582206']
function paper(w,h,paint){
  const p=document.createElement('canvas')
  p.width=w;p.height=h;paint?.(p.getContext('2d'),w,h)
  return p
}
function texture(g,...colours){
  colours.forEach((col,i)=>g.addColorStop(i/(colours.length-1),col))
  return g
}
function seed(n=15301){return ()=>((n=Math.imul(n,48271)>>>0)/4294967296)}
function rect(c,fill,...p){c.fillStyle=fill;c.fillRect(...p)}
function line(c,stroke,width,...p){
  c.strokeStyle=stroke;c.lineWidth=width;c.beginPath()
  for(let i=0;i<p.length;i+=2)c.lineTo(p[i],p[i+1])
  c.stroke()
}
function oval(c,x,y,w,h,fill,stroke,width=1){
  c.beginPath();c.ellipse(x,y,w,h,0,0,TAU)
  if(fill){c.fillStyle=fill;c.fill()}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
}
function bloom(c,x,y,r,a,b){
  rect(c,texture(c.createRadialGradient(x,y,0,x,y,r),a,b,'#ffa54b00'),x-r,y-r,r*2,r*2)
}
// Beyond the wavy glass. Paint once, with no external asset requests.
function harbour(c,w,h){
  const random=seed(),dusk='#503938',sun=627
  rect(c,texture(c.createLinearGradient(0,130,0,645),'#223346','#526775','#c2907e','#ffce7c'),0,0,w,h)
  for(let i=0;i<212;i++){
    const x=random()*w,y=random()*565
    oval(c,x,y,6+random()**3*143,random()**2*8,i%3?'#e6aa8e1c':'#211e3a1c')
  }
  rect(c,texture(c.createLinearGradient(0,629,0,935),'#edb67b','#768595','#37434a'),0,629,w,325)
  for(let i=0;i<4800;i++){
    const x=random()*w,y=633+random()*304
    rect(c,abs(x-sun)<random()*(y-500)*.33?'#ffe8aa87':i%2?'#ece2bd30':'#1a34573b',x,y,6+random()*58,random()*3)
  }
  // Dark islands, firs, cottages, harbour light and its bell house.
  for(let x=0;x<w;x++){
    const head=601+10*sin(x*.013)+6*sin(x*.032)+max(0,104-abs(x-sun)*.67)
    if(head>=642)continue
    rect(c,dusk,x,head-random()*6,1,646-head)
    if(random()>.32)continue
    const ht=random()**2*52
    line(c,dusk,2,x,head,x,head-ht)
    for(let i=0;i<ht;i+=3)line(c,dusk,3,x-.16*i,head-ht+i,x+.16*i,head-ht+i)
  }
  const house=(x,y,d)=>{
    rect(c,'#c9b697',x,y,d,d*.46)
    rect(c,'#67443a',x+d*.65,y,d*.37,d*.46)
    c.beginPath();c.moveTo(x-5,y);c.lineTo(x+d*.16,y-d*.28);c.lineTo(x+d*.83,y-d*.28);c.lineTo(x+d+5,y)
    c.fillStyle='#4f2928';c.fill()
    rect(c,'#ffdd81',x+d*.72,y+d*.12,6,8)
  }
  house(1065,597,94);house(1281,588,77)
  c.save();c.translate(728,658)
  for(let i=0;i<160;i++){
    const x=16+i*.057
    rect(c,'#f8d7ae',-x,i-160,x,1)
    rect(c,'#6b4436',0,i-160,x,1)
  }
  for(let i=0;i<3;i++)rect(c,dusk,-8,-138+i*46,6,11)
  rect(c,'#201c27',-25,-164,50,9);rect(c,'#302730',-16,-191,32,28)
  rect(c,'#f8c879',-12,-187,24,15);rect(c,'#573428',0,-187,2,15)
  c.beginPath();c.moveTo(-27,-188);c.lineTo(0,-209);c.lineTo(27,-188);c.fillStyle='#3a2125';c.fill()
  line(c,'#2f2022',3,0,-200,0,-220);bloom(c,-6,-180,38,'#fffad8','#ffc85645')
  house(22,-50,91)
  for(let i=0;i<105;i++){
    const r=random()
    oval(c,r*236-77,random()*24-3,random()*42,random()*16+4,i%3?'#30292b':'#573831')
  }
  c.restore()
  bloom(c,sun,596,373,'#ffed92ef','#ff954c44')
  oval(c,sun,596,26,26,'#fff5be')
  for(const [x,y] of [[565,493],[793,388],[532,462],[594,432]])line(c,'#3f3042bd',3,x-14,y-4,x-2,y,x+2,y+5,x+12,y-7,x+21,y-8)
  for(let i=0;i<73;i++){
    const x=120+random()*1330,y=632+random()*150
    oval(c,x,y,2+random()**3*13,2+random()**2*6,i%3?'#fff6b949':'#f79d334a')
  }
  function post(x,y,a,b){
    rect(c,texture(c.createLinearGradient(x,y,x+a,y+b*.002),'#060c15','#39251c','#140e0a','#231511','#583321'),x,y,a,b)
    rect(c,'#e79b5961',x+a-1,y,2,b)
    rect(c,'#4c240f78',x+a-6,y,3,b)
  }
  post(195,0,234,980);post(495,0,41,980);post(886,0,29,980);post(1251,0,43,980)
  post(1310,0,450,980);post(0,0,246,980)
  for(const j of [331,788]){
    rect(c,'#130f10',300,j,1144,29);rect(c,'#d69355',300,j,1144,4)
  }
  for(let i=0;i<360;i++){
    const x=random()*w,y=random()*h
    oval(c,x,y,.4+random()*4,.5+random()*4,'#f9e4c71b')
  }
  // Shadowed rows of bottles against the sill.
  for(const [x,y] of [[353,613],[411,571],[454,648],[1355,476],[1282,600],[1411,571],[1214,633],[1093,668]]){
    rect(c,'#22180e',x-12,y,24,120);rect(c,'#35231a',x-18,y,36,17)
    oval(c,x,y+119,38,39,'#211506')
    rect(c,'#211506',x-38,y+119,76,220)
    rect(c,'#ffd180',x-24,y+115,3,173);rect(c,'#ffc76b',x-12,y+9,3,72)
    oval(c,x-16,y+96,7,10,'#f8cf88')
    rect(c,'#8b6740',x-38,y+160,76,76)
  }
  bloom(c,sun,598,147,'#ffdd8188','#ffaa5926')
  rect(c,texture(c.createRadialGradient(sun,597,146,sun,597,614),'#14060705','#190d099f','#08070aee'),0,0,w,h)
}
function desk(c,w,h){
  const random=seed(51520)
  rect(c,texture(c.createLinearGradient(0,0,0,h),'#140e0b','#9c582a','#4b240d','#1c0c08','#130c09'),0,0,w,h)
  for(let i=0;i<9600;i++){
    const x=random()*w,y=random()*h,a=4+random()**4*183
    rect(c,random()>.43?'#1609024d':'#f5c5854c',x,y,a,.15+random()**4*2.5)
  }
  for(const y of [24,74,144,224,339,461]){
    rect(c,'#160b06de',0,y,w,3);rect(c,'#ffc87582',0,y+3,w,2)
  }
  for(let i=0;i<4;i++)oval(c,462+random()*730,200+random()*90,131,19,null,'#2508005a',3)
  c.save();c.transform(1,0,-.65,1,0,0)
  for(let i=0;i<3;i++){
    const x=580+i*323
    rect(c,i===0?'#ffc46255':'#ffce9825',x,0,271,169)
    rect(c,'#ffe3bc3e',x,179,262,211)
  }
  c.restore()
  rect(c,texture(c.createRadialGradient(748,220,168,748,220,526),'#29130705','#30100a77','#130807'),0,0,w,h)
  // Dark base, hammered brass rim, green worn leather.
  c.save();c.translate(840,179);c.scale(1,S)
  bloom(c,-186,80,298,'#ffae3180','#ef8c2137')
  for(let j=0;j<7;j++)oval(c,15+j*7,61+6*j,230+j*10,235+j*16,'#10070424')
  for(let i=42;i>=0;i-=2){
    const col=texture(c.createLinearGradient(-228,0,228,0),'#5e3210','#fee097','#aa7634','#4c2711','#b4864e','#f9da90','#503518')
    oval(c,0,i,225,225,i<12||i>29?col:'#1a1008')
  }
  oval(c,0,0,218,218,'#2a1b0f','#ffe7ac',3)
  oval(c,0,0,203,203,'#163334','#aa7f48',4)
  for(let i=0;i<126;i++)oval(c,187*cos(TAU*i/126),187*sin(TAU*i/126),2,9,'#bf995f')
  oval(c,0,0,166,166,'#112524','#152222',2)
  oval(c,0,0,141,145,'#080906')
  c.restore()
}
function brass(c,g){
  c.clearRect(0,0,360,440)
  const metal=texture(c.createLinearGradient(32,90,310,339),'#683317','#d9ad5c','#e6ca96','#ad6632','#62300f','#815624')
  c.save()
  c.shadowBlur=17;c.shadowOffsetY=13;c.shadowColor='#12080399'
  oval(c,180,246,157,157,'#6f411c')
  c.restore()
  oval(c,180,245,157,157,'#834917')
  oval(c,180,238,157,157,metal,'#ffdf9d',3)
  oval(c,180,238,139,139,'#351a12','#6f3b1a',9)
  oval(c,180,238,127,127,'#381b11',metal,3)
  for(let i=0;i<88;i++)oval(c,148*cos(TAU*i/88)+180,148*sin(TAU*i/88)+238,3,3,'#653516bb')
  c.textAlign='center';c.fillStyle='#ffe3a8';c.font='bold 139px Georgia,serif'
  c.fillText(g.number,180,284,196)
  if(g.mark?.length){
    c.beginPath();c.lineCap=c.lineJoin='round';c.lineWidth=7;c.strokeStyle='#faebc2'
    for(const [x,y] of g.mark)c.lineTo(148+x*64,122+y*54)
    c.stroke()
  }else oval(c,180,145,11,11,metal)
  c.fillStyle='#f1d08a';c.font='bold 32px Georgia,serif'
  c.fillText((g.name||'').toUpperCase(),180,331,149)
  line(c,'#32180b',23,180,8,180,93)
  line(c,'#e6bd74',12,177,8,177,93)
  oval(c,180,93,11,11,'#371708',metal,5)
}
function surfaces(){
  const shore=paper(1680,959,harbour)
  const wall=paper(1680,959,c=>{
    c.filter='blur(4px)';c.drawImage(shore,0,0)
  })
  return {wall,wood:paper(1680,512,desk),tag:paper(360,440),
    noise:paper(256,256,c=>{
      const random=seed(2277)
      rect(c,'#895a2a',0,0,256,256)
      for(let j=0;j<1850;j++){
        const x=random()*256,y=random()*256,r=.2+random()**5*3.7
        oval(c,x,y,r,r,'#482206','#fff5a4',r*.36)
      }
    })}
}
function back(c,w,h,s,p){
  c.save();c.setTransform(s.k,0,0,s.k,s.x,s.y)
  rect(c,'#120b08',-s.x/s.k,-s.y/s.k,w/s.k,h/s.k)
  c.drawImage(p.wall,-840,-1120)
  c.drawImage(p.wood,-840,-179)
  c.restore()
}
const vertex=`
varying vec3 p,n;
void main(){
  p=position;
  n=normalMatrix*normal;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const optics=`
varying vec3 p,n;
uniform float low,high,level,spout,t,wave,match;
uniform sampler2D specks;
float l(float x,float w){return w*w/(x*x+w*w);}
float between(float a,float b,float x,float w){return smoothstep(a-w,a+w,x)-smoothstep(b-w,b+w,x);}
vec3 sunset=vec3(1.,.78,.39);
vec3 white=vec3(1.,.96,.87);
vec3 brass(float x){
  return mix(vec3(.58,.27,.03),vec3(1.,.9,.54),.7*l(x+.72,.24)+.25+.6*l(x-.6,.25));
}
vec3 virtualWindow(vec3 normal, float y){
  vec3 r=reflect(vec3(0.,0.,-1.),normal);
  float u=atan(r.x,r.z);
  float v=r.y+y*.0017;
  float amber=between(-2.58,-.83,u,.036)*between(-.17,1.26,v,.03);
  float posts=1.-l(u+2.18,.047)-l(u+1.49,.037);
  float crossbar=1.-l(v-.52,.028);
  float blue=between(.97,1.53,u,.019)*between(.04,.89,v,.037);
  vec3 a=vec3(.93,.83,.64)*amber*crossbar*posts*.3+vec3(1.,.88,.57)*l(u+1.88,.085)*l(v-.23,.13);
  vec3 b=vec3(.6,.74,.93)*blue*.22*(1.-l(u-1.14,.034));
  float spark=l(u-.68,.014)*.33+l(u-1.77,.025)*.22+l(u+1.1,.021)*.34;
  float edge=l(u+2.59,.092)+.82*l(u-2.594,.032)+.33*l(u-2.46,.09);
  return a+b+sunset*edge+white*spark;
}`
const bottle=optics+`
void main(){
  vec3 N=normalize(n);
  float y=p.y;
  float x=p.x/(26.+61.*smoothstep(133.,241.,y));
  float neck=between(0.,157.,y,6.);
  float gold=between(109.,134.,y,.82);
  float glint=l(y-3.,1.3)+.7*l(y-21.,1.)+l(y-25.,.94)+l(y-62.,1.);
  vec3 col=vec3(.045,.049,.022);
  col+=vec3(.23,.19,.06)*(.16+neck*.63+.26*l(y-205.,47.))*(1.-.7*x*x);
  col+=vec3(.29,.21,.02)*l(y-579.,18.);
  col+=virtualWindow(N,350.-y)*.91+sunset*glint;
  col+=vec3(.57,.51,.47)*l(N.y-.4,.042)*l(y-220.,53.);
  col=mix(col,brass(x)+.4*(l(y-112.,.89)+l(y-130.,1.)),gold);
  float stripe=between(295.,511.,y,.9);
  col=mix(col,(vec3(.91,.77,.51)-.19*l(x-.04,.81))*(.82-.39*x+.11*cos(y*.2)),stripe);
  col*=1.-.74*(between(309.,314.,y,1.)+between(486.,493.,y,1.)+.6*between(367.,429.,y,1.));
  gl_FragColor=vec4(col,1.);
}`
const glass=optics+`
void main(){
  vec3 N=normalize(n);
  float y=p.y,x=p.x/(118.+y*.062),e=abs(x);
  float edge=smoothstep(.59,.999,e);
  float d=y-level-wave*(sin(27.*x+t*11.)+cos(12.*x-t*9.))*.89-4.*edge;
  float beer=(1.-smoothstep(-1.,1.,d))*smoothstep(36.,45.,y)*(1.-smoothstep(.939,.99,e));
  float lip=l(y-475.,2.)+l(y-469.,1.);
  vec3 pane=virtualWindow(N,y-43.);
  float foot=1.-smoothstep(31.,49.,y);
  float facets=sin(46.*asin(clamp(x,-.999,.999)));
  float ribs=pow(abs(facets),4.)*between(14.,135.+.5*facets*10.,y,4.);
  float froth=between(-4.-wave*2.,1.,d,1.35);
  vec2 b=vec2(p.x*.003,y*.0023);
  float grain=texture2D(specks,b).r;
  float bubbles=texture2D(specks,vec2(b.x,b.y-t*.096+.06*wave*sin(p.x))).r;
  vec3 base=vec3(.17,.13,.081)+foot*(.131+.085*cos(p.x*.083));
  base+=vec3(.42,.33,.19)*(l(y-32.,3.)+.7*l(y-13.,3.)+.6*l(y-6.,1.));
  vec3 liquid=mix(vec3(1.,.747,.13),vec3(.47,.122,.01),smoothstep(.26,.98,e));
  liquid+=vec3(.09,.19,.038)*l(y-66.,65.)+sunset*.106*l(x+.31,.18);
  liquid*=.9-.19*between(-30.,0.,d,13.)-.044*smoothstep(120.,290.,y)+.06*grain;
  liquid+=vec3(.29,.132,.02)*l(y-47.,11.);
  liquid+=.49*white*max(0.,bubbles-.61)*(.77+wave*.43);
  liquid*=1.-.68*l(d+7.+wave*2.,1.97);
  liquid=mix(liquid,vec3(1.,.96,.79)*(.84+.38*grain),froth);
  vec3 col=mix(base,liquid,beer)+.088*ribs;
  col+=.77*pane+lip*white+.62*sunset*l(y-3.,1.9);
  float a=clamp(.068+.36*edge+.87*max(pane.r,pane.b)+lip+.84*foot+.28*ribs+beer,0.,1.);
  // Etched graduations and a brass collar. Leave the centre clear so
  // the brewer can line the meniscus up with the far edge of the band.
  float radius=113.+y*.062;
  float ml=200.*(radius*radius*radius-${bottom.toFixed(1)})/${range.toFixed(1)}-100.;
  float ticks=between(-2.,102.,ml,.3)*l(mod(ml+5.,10.)-5.,.8)*between(-.79,-.57,x,.013);
  col=mix(col,white,ticks);a=max(a,ticks*.95);
  float outer=between(low-3.,high+3.,y,.86)*smoothstep(.50,.51,e);
  float inner=between(low,high,y,1.)*smoothstep(.53,.54,e);
  float rims=between(low,low+3.4,y,1.)+between(high-3.4,high,y,1.);
  float mark=max(min(rims,.54),outer);
  vec3 target=mix(vec3(.14,.065,.02),brass(x)+vec3(.27,.13,.02)+.44*rims,inner);
  target=mix(target,vec3(.62,1.,.72),match*inner*.67);
  col=mix(col,target,mark);a=max(a,mark);
  float notch=abs(y-(low+high)*.5)-27.*(e-.33);
  float pointer=(1.-smoothstep(-1.,1.,notch))*between(.30,.65,e,.01);
  col=mix(col,mix(vec3(.16,.062,.014),white,.8*l(notch+4.,.95)),pointer);
  a=max(a,pointer);
  gl_FragColor=vec4(col,a);
}`
const surface=optics+`
void main(){
  float r=length(p.xy);
  float d=distance(p.xy,vec2(spout,0.));
  float ripple=wave*sin(d*24.-t*23.)*.18;
  float a=texture2D(specks,.63*p.xy+.08*ripple).r;
  float foam=smoothstep(.72,.92,r)+wave*(1.-smoothstep(.0,.57,d));
  vec3 col=vec3(.94,.53,.08)+ripple+vec3(.1,.16,.08)*a;
  col=mix(col,vec3(1.,.97,.82)*(.78+.29*a),clamp(foam,0.,1.));
  gl_FragColor=vec4(col,1.);
}`
const jet=`
uniform float t;
varying vec3 n,p;
void main(){
  float x=normalize(n).x;
  float y=p.y;
  float band=.5+.5*sin(y*28.+t*32.);
  float shimmer=1.-smoothstep(.0,.29,abs(x+.4+.07*band));
  vec3 col=mix(vec3(.65,.21,.013),vec3(1.,.79,.24),.97-x*x*.84+.16*band);
  col+=vec3(.72,.78,.8)*shimmer+vec3(.67,.69,.46)*smoothstep(.81,.94,abs(x));
  gl_FragColor=vec4(col,1.);
}`
function lathe(profile){
  return new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),64)
}
function create(scene,art){
  const texture=new T.CanvasTexture(art.noise)
  texture.wrapS=texture.wrapT=T.RepeatWrapping
  const uniforms={specks:{value:texture}}
  for(const k of ['low','high','level','wave','match','spout','t'])uniforms[k]={value:0}
  const mesh=(parent,geom,fragmentShader,extra={})=>{
    const mat=typeof fragmentShader==='string'?new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader,...extra}):fragmentShader
    const obj=new T.Mesh(geom,mat);parent.add(obj);return obj
  }
  const hand=new T.Group()
  scene.add(hand)
  mesh(hand,lathe([[17,8],[18,1],[31,1],[34,5],[34,20],[29,24],[27,27],[26,55],[27,132],[31,155],[42,174],[68,201],[78,214],[84,229],[87,246],[87,571],[86,585],[81,592],[72,595],[0,595]]),bottle,{side:T.DoubleSide})
  const neck=mesh(hand,new T.CircleGeometry(19,28),new T.MeshBasicMaterial({color:0x180f09}))
  neck.rotation.x=PI/2;neck.position.y=5
  const tagMap=new T.CanvasTexture(art.tag);tagMap.colorSpace=T.SRGBColorSpace
  const disc=mesh(scene,new T.PlaneGeometry(138,168),new T.MeshBasicMaterial({map:tagMap,transparent:true,depthWrite:false}))
  disc.rotation.x=-pitch
  const tumbler=mesh(scene,lathe([[0,2],[113,2],[119,8],[122,22],[121,44],[147.45,475],[143,475],[142.5,473]]),glass,{transparent:true,depthWrite:false})
  tumbler.renderOrder=2
  const lip=mesh(scene,new T.TorusGeometry(145.3,2.4,8,72),new T.MeshBasicMaterial({color:0xffedc8}))
  lip.position.y=474;lip.rotation.x=PI/2
  const top=mesh(scene,new T.CircleGeometry(1,72),surface)
  top.rotation.x=-PI/2
  const pour=mesh(scene,new T.CylinderGeometry(1,.62,1,15,19),jet)
  return (a,dirty)=>{
    const {g,body,tag,t,wave,y,r,stream}=a
    if(dirty)tagMap.needsUpdate=true
    hand.position.set(body.x,body.y,0);hand.rotation.z=-body.angle
    disc.position.set(tag.x,tag.y,81)
    uniforms.level.value=y
    uniforms.low.value=height(g.low);uniforms.high.value=height(g.high)
    uniforms.t.value=t;uniforms.match.value=Number(!!g.perfect&&(!g.eye||g.mode==='finish'))
    uniforms.wave.value=wave;uniforms.spout.value=stream.end/r
    top.position.y=y;top.scale.setScalar(r-5)
    pour.visible=stream.w>0
    if(pour.visible){
      const {x,y,h,w,end}=stream
      pour.position.set((x+end)*.5,y-h*.5,0)
      pour.rotation.z=-Math.atan2(x-end,h)
      pour.scale.set(w,Math.hypot(x-end,h),w)
    }
  }
}
function flat(c,w,h,s,p,a){
  const {g,t,y,r,wave,stream,tag,body}=a
  c.drawImage(p.bg,0,0)
  c.save();c.translate(s.x,s.y);c.scale(s.k,s.k)
  c.save();c.translate(body.x,-C*body.y);c.scale(1,C);c.rotate(body.angle-PI)
  c.fillStyle=texture(c.createLinearGradient(-87,0,87,0),'#201e09','#665129','#281808','#423212','#211807','#120b06','#574822','#090908')
  c.strokeStyle='#ab9054';c.lineWidth=2.5
  c.beginPath();c.moveTo(-27,10);c.lineTo(-27,134);c.bezierCurveTo(-25,179,-87,201,-87,245)
  c.lineTo(-87,579);c.quadraticCurveTo(-87,596,-71,596);c.lineTo(73,596);c.quadraticCurveTo(87,597,87,579)
  c.lineTo(87,246);c.bezierCurveTo(87,195,30,180,27,134);c.lineTo(27,10);c.closePath()
  c.fill();c.stroke()
  const brass=texture(c.createLinearGradient(-29,0,29,0),'#552407','#ffe295','#b17a3f','#f9dc98','#744b20')
  rect(c,'#e5de949d',-22,24,3.5,114);rect(c,'#d6dafb7e',11,24,8,111)
  rect(c,brass,-29,116,58,22)
  rect(c,texture(c.createLinearGradient(-34,0,34,0),'#1d1105','#9e8f47','#423610','#171307','#765e2f','#181006'),-34,0,68,25)
  oval(c,0,0,34,7,'#261704','#dbb961',3)
  line(c,'#fff5d132',14,63,261,63,586);line(c,'#ffeab3b5',2,-71,237,-71,571)
  rect(c,texture(c.createLinearGradient(-87,0,87,0),'#58472a','#deb47c','#c69861','#432714'),-87,295,174,206)
  rect(c,'#51301b',-87,306,174,4);rect(c,'#51301b',-87,484,174,4)
  c.restore()
  c.drawImage(p.tag,tag.x-69,-C*tag.y+S*81-84,138,168)
  c.save();c.scale(1,-C)
  oval(c,0,14,122,14,'#544638','#dbbb7f',3)
  c.beginPath();c.moveTo(-122,22);c.lineTo(-147,475);c.lineTo(147,475);c.lineTo(122,22);c.closePath()
  c.fillStyle='#e5efd422';c.fill();c.strokeStyle='#ffeab8ce';c.lineWidth=3;c.stroke()
  c.fillStyle=texture(c.createLinearGradient(-r,0,r,0),...amber)
  c.beginPath();c.moveTo(-r+4,y);c.lineTo(-116,41);c.quadraticCurveTo(2,12,116,41);c.lineTo(r-4,y);c.fill()
  for(let i=0;i<129;i++){
    const x=110*sin(i*127.7),v=42+(y-42)*((i*.4162+t*.171)%1)
    oval(c,x,v,i%3+1,i%3+1,'#ffffcd5e')
  }
  oval(c,0,y,r-5,r*S,'#ffb428','#ffe5a8',4+wave*6)
  oval(c,0,y,r-18,r*S*.84,'#d36b12','#f3b352',4)
  oval(c,0,y-4,r-5,r*S,'#00000000','#612507',2.7)
  oval(c,0,y,r-5,r*S,null,'#ffefca',4)
  if(stream.w>0){
    const {x,y:Y,h,w,end}=stream
    line(c,'#ad5214',2*w,x,Y,end,Y-h)
    line(c,'#ffce60',1.42*w,x,Y,end,Y-h)
    line(c,'#fffbe7',w*.4,x-w*.43,Y,end-w*.35,Y-h)
  }
  if(wave)oval(c,stream.end,y,45*wave,10*wave,'#ffe4ab')
  for(const x of [-.921,-.718,-.6,.673,.912]){
    line(c,x===-.718?'#ffeab049':'#fff8d994',x===-.718?21:4,x*119,16,x*147,470)
  }
  for(let i=0;i<=10;i++){
    const yy=height(i/10),d=rad(yy)
    line(c,'#fff5dd',2.5,-d*.82,yy,-d*.61,yy)
  }
  oval(c,0,475,146,17,null,'#fff5df',3.4)
  oval(c,0,470,143,16,null,'#deb78b',1.8)
  for(const side of [-1,1]){
    // Project the collar onto the front of the glass at the same depth
    // as the meniscus. Both tapered pointers indicate the middle.
    const rr=rad(height((g.low+g.high)*.5)),z=.94*rr*S/C
    const x=side*rr,low=height(g.low)-z,high=height(g.high)-z,mid=(low+high)*.5
    rect(c,'#382009',x,low-4,-x*.51,high-low+8)
    rect(c,texture(c.createLinearGradient(x,0,x*.54,0),'#b67c29',g.perfect&&(!g.eye||g.mode==='finish')?'#b4f9c0':'#ffde83','#aa6518'),x,low,-x*.47,high-low)
    rect(c,'#ffeda8',x,low,-x*.47,3);rect(c,'#ffeda8',x,high-3,-x*.47,3)
    c.beginPath();c.moveTo(.33*x,mid);c.lineTo(.65*x,mid+8);c.lineTo(.65*x,mid-8)
    c.fillStyle='#341606';c.fill()
  }
  c.restore();c.restore()
}
function pose(g,time,tilt,wave){
  const t=time*.001,y=height(g.level),r=rad(y)
  const body={x:61+7*(1-tilt),y:639-17*tilt,angle:1.42+.502*tilt}
  const tag={x:body.x+182*sin(body.angle),y:body.y+182*cos(body.angle)-78}
  // The discharge starts at the lower lip. A falling thread narrows as
  // it accelerates and the remaining tail drops away when the neck lifts.
  const h=body.y-16-y
  const x=body.x+18*cos(body.angle)
  const stream={x,y:body.y-16,h,w:10*smooth((tilt-.35)/.65)*(1+.048*sin(27*t)),end:x-.174*h}
  return {g,t,y,r,body,tag,wave,stream}
}
function teardown(scene){
  const all=new Set([scene.background])
  scene.traverse(o=>{
    if(o.geometry)all.add(o.geometry)
    if(o.material){
      all.add(o.material);all.add(o.material.map)
      all.add(o.material.uniforms?.specks?.value)
    }
  })
  for(const item of all)item?.dispose()
}
export function oceanPour(canvas,{onPress,onRelease,moving}){
  const gl=!document.body.classList.contains('fallback')&&canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'})
  const real=!!gl,renderer=gl?new T.WebGLRenderer({canvas,context:gl}):null
  const c=!real&&canvas.getContext('2d')
  const camera=new T.OrthographicCamera(-500,500,500,-500,1,3000)
  camera.position.set(0,1300*S,1300*C);camera.rotation.x=-pitch
  const scene=new T.Scene(),art=surfaces(),show=real&&create(scene,art)
  let prevW,prevH,frame,g,closed=false,s,key,tilt=0,initial=0,change=0,pressed=null,wasFlow=false
  function size(w,h){
    prevW=w;prevH=h
    const d=min(devicePixelRatio||1,real?1.6:2,1280/max(w,h))
    const W=Math.round(w*d),H=Math.round(h*d)
    const space=min(80*d,H*.152),k=min(W/680,(H-space)/854)
    s={x:.445*W,y:H-.09*(H-space)-.23*(H-space-k*854),k}
    art.bg=paper(W,H,ctx=>back(ctx,W,H,s,art))
    if(real){
      scene.background?.dispose()
      scene.background=new T.CanvasTexture(art.bg)
      scene.background.colorSpace=T.SRGBColorSpace
      scene.background.generateMipmaps=false
      scene.background.minFilter=T.LinearFilter
      renderer.setSize(W,H,false)
      camera.left=-s.x/k;camera.right=(W-s.x)/k
      camera.top=s.y/k;camera.bottom=(s.y-H)/k
      camera.updateProjectionMatrix()
    }else{
      canvas.width=W;canvas.height=H
    }
  }
  function ask(){if(!frame&&!closed&&g)frame=requestAnimationFrame(render)}
  function render(now){
    frame=0
    if(closed||document.hidden||!g)return
    const {width:w,height:h}=canvas.getBoundingClientRect()
    if(!w||!h)return
    if(prevW!==w||prevH!==h)size(w,h)
    const dirty=g.number!==key
    if(dirty){brass(art.tag.getContext('2d'),g);key=g.number}
    const motion=moving?.()!==false
    const elapsed=motion?max(0,now-change):1e4
    const goal=g.flow?1:0
    tilt=initial+(goal-initial)*smooth(elapsed/(g.flow?102:153))
    const wave=motion?(g.flow?smooth(elapsed/175):1-smooth(elapsed/691)):0
    const a=pose(g,motion?now:0,tilt,wave)
    if(real){show(a,dirty);renderer.render(scene,camera)}
    else flat(c,w,h,s,art,a)
    if(motion&&(g.flow||wave>0))ask()
  }
  function draw(view){
    if(!g||!!view.flow!==wasFlow){
      initial=tilt;wasFlow=!!view.flow
      change=g?performance.now():-10000
    }
    g=view
    canvas.style.cursor=g.live&&g.mode==='pour'?'pointer':'auto'
    ask()
  }
  const abort=new AbortController()
  const previous=canvas.style.touchAction
  canvas.style.touchAction='none'
  const on=(where,event,callback)=>where.addEventListener(event,callback,{signal:abort.signal})
  function release(e){
    if(pressed===null||(e?.pointerId!=null&&e.pointerId!==pressed))return
    pressed=null;onRelease()
  }
  on(canvas,'pointerdown',e=>{
    if(pressed!==null||!e.isPrimary||e.button!==0||!g?.live||g.mode!=='pour')return
    pressed=e.pointerId;canvas.setPointerCapture(e.pointerId)
    e.preventDefault();onPress()
  })
  for(const name of ['pointerup','pointercancel','lostpointercapture'])on(canvas,name,release)
  on(window,'blur',release)
  on(window,'pagehide',release)
  on(document,'visibilitychange',()=>document.hidden?release():ask())
  on(canvas,'webglcontextrestored',ask)
  const resize=new ResizeObserver(ask);resize.observe(canvas)
  return {real,draw,dispose(){
    if(closed)return
    closed=true;abort.abort();cancelAnimationFrame(frame);resize.disconnect()
    canvas.style.touchAction=previous;canvas.style.cursor=''
    teardown(scene);renderer?.dispose()
  }}
}
