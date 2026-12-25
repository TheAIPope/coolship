// A seat at supper. A low evening view over the bay. The far field and oak
// are painted once per resize. Only the two tumblers move during service.
import * as T from 'three'
const {min,max,sin,cos,PI,round}=Math
const pi2=2*PI,S=.302,C=Math.sqrt(1-S*S)
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const linear=(a,b,t)=>a+(b-a)*t
const clamp=x=>max(0,min(1,x))
const ease=t=>t*t*(3-2*t)
const surface=(w,h)=>{
  const c=document.createElement('canvas')
  c.width=round(w);c.height=round(h)
  return c.getContext('2d')
}
function box(c,x,y,w,h,ink){c.fillStyle=ink;c.fillRect(x,y,w,h)}
function oval(c,x,y,w,h,ink,a=0){
  c.beginPath();c.ellipse(x,y,w,h,a,0,pi2);c.fillStyle=ink;c.fill()
}
function line(c,ink,n,...p){
  c.beginPath();c.strokeStyle=ink;c.lineWidth=n
  for(let j=0;j<p.length;j+=2)c.lineTo(p[j],p[j+1])
  c.stroke()
}
function gradient(c,x,y,u,v,...colors){
  const g=c.createLinearGradient(x,y,u,v)
  colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g
}
function glow(c,x,y,r,ink){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,ink);g.addColorStop(1,ink.slice(0,7)+'00')
  box(c,x-r,y-r,2*r,2*r,g)
}
function windowLight(c,w,h){
  const r=rng(177),bay=h*.208
  box(c,0,0,w,h,gradient(c,0,-.02*h,0,h*.38,'#071523','#30465c','#a66d5a','#516473','#101e2a'))
  for(let k=0;k<140;k++){
    const x=r()*w,y=bay*(r()*.38+.59)
    oval(c,x,y,w*(.01+.14*r()),.015*h,r()<.4?'#ffc99017':'#2734491f',-.04)
  }
  for(let k=0;k<100;k++){
    const x=r()*w,y=bay-h*r()*.046
    box(c,x,y,w*.053,bay-y,'#142533')
  }
  for(let k=0;k<520;k++)box(c,r()*w,bay+r()*h*.14,w*r()*.087,.002*h,r()<.6?'#f39f5b28':'#142f413b')
  for(let k=0;k<48;k++){
    const x=w*r(),y=bay*(1-r()*.155)
    const col=r()<.24?'#a2e1f3':'#ffba60'
    glow(c,x,y,h*.032,col+'55');oval(c,x,y,h*.004,h*.004,col)
    for(let j=0;j<10;j++)box(c,x-h*.007*r(),bay+h*.13*r(),h*r()*.019,h*.003,col+'65')
  }
  for(const i of [.07,.34,.66,.93]){
    const x=w*i
    box(c,x-.016*w,0,.032*w,h,'#140e0b')
    box(c,x-.016*w,0,.005*w,h,'#492923')
  }
  box(c,0,h*.316,w,h*.08,gradient(c,0,h*.316,0,h*.36,'#100f10','#593224','#170e0f'))
  for(const side of [0,1]){
    c.save();if(side){c.translate(w,0);c.scale(-1,1)}
    for(let k=0;k<3;k++){
      const x=w*(.014+.059*k),y=h*.355,a=min(.024*w,h*.046)
      const height=(.335-.059*k)*h
      box(c,x-a*.33,y-height,.66*a,height,'#170f0e')
      box(c,x-a*.43,y-height,.86*a,h*.016,'#231617')
      const body=gradient(c,x-a,0,x+a,0,'#090f14','#52402a','#161915','#0a0b0d','#9d5931')
      oval(c,x,y-height*.65,a,a,body)
      box(c,x-a,y-height*.65,a*2,height*.65,body)
      if(k!==1)box(c,x-a*.88,y-height*.5,a*1.83,height*.32,gradient(c,x-a,0,x+a,0,'#382f25','#c58d5d','#54382a'))
    }
    c.restore()
  }
  for(let k=0;k<16;k++){
    const x=k*w/15,y=h*(.056+.041*sin(k*.56))
    glow(c,x,y,h*.071,'#ffa34294')
    oval(c,x,y,h*.009,h*.009,'#ffce74')
  }
}
function board(c,w,h,r){
  const top=h*.35
  box(c,0,top,w,h,gradient(c,0,top,0,h,'#33180d','#8c4e27','#5d301e','#361e14','#170f10'))
  for(let j=0;j<15;j++){
    const x=w*r()
    box(c,x,top,w*.055,h,'#2711070a')
  }
  for(let k=0;k<1250;k++){
    const y=top+h*r()*.68,f=(y-top)/h,x=w*(r()*1.4-.4),length=w*r()*.68
    line(c,r()<.45?'#e9b27324':'#170c0d40',(.32+r()*1.68)*(.3+f),x,y,x+length*.31,y+r()*2,x+length*.8,y+r()*1.7,x+length,y+r()*3)
  }
  for(const height of [.402,.508,.697,.969]){
    const y=h*height
    line(c,'#e2ae6966',3,0,y,w,y-.5)
    line(c,'#0c0707aa',height*3,0,y+1,w,y+1)
    for(let i=0;i<2;i++)oval(c,w*(.032+.93*i),y-h*.014,4,2,'#291b12')
  }
  for(let j=0;j<3;j++){
    const u=w*(j===0?.5:j===1?.01:.99),v=top+h*.045,sz=w*(j?.14:.22)
    c.save();c.translate(u,v);c.scale(1,h*.5/sz)
    glow(c,0,0,sz,'#f5a44f60')
    c.restore()
    for(let i=0;i<186;i++){
      const y=r(),x=u+(r()+r()-1)*sz*(.24+y)
      box(c,x,v+h*y*.5,w*.024*r(),.5+r()*1.6,y>.32?'#ec964327':'#ffcf7044')
    }
  }
}
function taper(c,x,y,unit){
  c.save();c.translate(x,y);c.scale(unit,unit)
  for(const rad of [1.7,1.35,.8])glow(c,0,-1.52,rad,'#ff8a2447')
  const gold=gradient(c,-.42,0,.42,0,'#3c1f12','#e09948','#482413','#160d09','#673016','#ffbb60','#371d0e')
  oval(c,0,.06,.57,.152,'#0b0505ad')
  oval(c,0,0,.49,.128,gold)
  oval(c,0,-.05,.48,.126,'#331b0c')
  oval(c,0,-.09,.38,.101,gold)
  box(c,-.157,-.62,.314,.54,gradient(c,-.16,0,.16,0,'#492612','#fda94c','#311509','#e79249','#41210c'))
  for(const h of [.09,.195,.391,.457,.595])oval(c,0,-h,.23,.081,gold)
  oval(c,0,-.613,.36,.103,gold)
  oval(c,0,-.64,.36,.084,'#783d12')
  const wax=gradient(c,-.22,0,.22,0,'#81462a','#efb465','#e6a459','#bc6732','#542818')
  box(c,-.224,-1.47,.448,.84,wax);oval(c,0,-.631,.224,.062,wax)
  box(c,-.224,-1.47,.448,.78,gradient(c,0,-1.47,0,-.7,'#fff0b3','#ffa34459','#94311100'))
  oval(c,0,-1.467,.224,.043,'#fffbc9')
  for(const i of [-.18,.13,-.1])oval(c,i,-1.405,.025,i===-.18?.189:.083,'#fff5b68a')
  line(c,'#382311',.035,0,-1.46,.034,-1.67)
  glow(c,0,-1.72,1.09,'#ff8c28b3')
  glow(c,0,-1.72,.42,'#ffd060d9')
  c.beginPath();c.moveTo(.053,-2.16);c.bezierCurveTo(.053,-1.97,.264,-1.55,0,-1.546)
  c.bezierCurveTo(-.165,-1.54,-.129,-1.74,.053,-2.16)
  c.fillStyle='#fff2be';c.fill();oval(c,.008,-1.73,.065,.175,'#ffffff',.085)
  c.restore()
}
function plates(c,w,h,r){
  const s=min(w,h)
  for(let i=0;i<2;i++){
    const x=w*(i?1:0)+s*(i?.073:-.074),y=h*(i?.607:.533)
    c.save();c.translate(x,y);c.scale(s,s*.485)
    for(const [size,ink] of [[.254,'#140b09a9'],[.25,'#65534a'],[.248,'#b5a181'],[.236,'#ead4ad'],[.231,'#365051'],[.228,'#d9bb8c'],[.196,'#a1876b'],[.175,'#e1c69b']])oval(c,0,0,size,size,ink)
    c.scale(1,1.62)
    for(let j=0;j<17;j++){
      const a=pi2*j/17+.093*r(),d=.068+.067*r(),X=cos(a)*d,Y=sin(a)*d*.59
      oval(c,X,Y+.027,.049,.019,'#230e07aa')
      oval(c,X,Y,.034,.038,'#531117')
      glow(c,X+.01,Y-.012,.024,'#d33826')
      oval(c,X+.015,Y-.021,.009,.006,'#f9bd99',.34)
      line(c,'#413411',.0022,X,Y-.028,X+.019,Y-.084,X+.039,Y-.105)
    }
    c.restore()
  }
  c.save()
  c.translate(.103*w,.953*h);c.rotate(.47);c.scale(s,s)
  box(c,-.39,-.11,.58,.38,'#45140f')
  for(let i=0;i<90;i++){
    const ink=i%6===2?'#e7b58285':i%6===0?'#270f0b7a':'#dab77d1e'
    box(c,-.39+.0065*i,-.11,.0038,.38,ink)
    box(c,-.39,-.11+.0065*i,.58,.0038,ink)
  }
  line(c,'#dfb58370',.002,-.38,-.106,.186,-.106,.186,.3)
  c.restore()
}
function backdrop(w,h){
  const c=surface(w,h),blur=surface(w,h*.38),r=rng(482)
  windowLight(blur,w,h)
  c.filter='blur('+max(1,h*.0043)+'px)'
  c.drawImage(blur.canvas,0,0);c.filter='none'
  board(c,w,h,r)
  plates(c,w,h,r)
  taper(c,.5*w,.457*h,min(.102*w,.135*h))
  const shade=c.createRadialGradient(w*.50,h*.5,h*.06,w*.50,h*.5,max(w,h)*.69)
  shade.addColorStop(0,'#180c0800');shade.addColorStop(1,'#0a060bbb')
  box(c,0,0,w,h,shade)
  box(c,0,0,w,h*.19,gradient(c,0,0,0,h*.19,'#100f15db','#0b0c1087','#110d1000'))
  box(c,0,h*.8,w,h*.2,gradient(c,0,h*.8,0,h,'#0a070a00','#100c11c9'))
  const p=c.getImageData(0,0,w,h),d=p.data
  for(let j=0;j<d.length;j+=4){
    const f=(r()-.5)*14
    d[j]+=f;d[j+1]+=f;d[j+2]+=f
  }
  c.putImageData(p,0,0)
  return c.canvas
}

// Trace a view ray through each faceted side to the surface of the liquid.
// A separate render pass for screen-space glass would cost an extra full-
// resolution buffer. Here the glass only needs to refract the still table.
const vertex=`
varying vec3 p;
varying vec2 screen;
void main(){
  p=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  screen=gl_Position.xy*.5+.5;
}`
const water=`
varying vec3 p;
varying vec2 screen;
uniform sampler2D backdrop;
uniform vec3 beer;
uniform float level,light,time,wake,side;
uniform vec2 scale;
float rand(vec2 p){
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}
float line(float d,float size){
  return 1.-smoothstep(size*.5,size*1.25,abs(d));
}
float dots(vec2 uv,float a){
  float k=rand(floor(uv));
  vec2 pt=fract(uv)-vec2(.2+.6*k,.25+.5*fract(k*36.));
  float r=length(pt);
  float rad=a*(.28+k*.72);
  return smoothstep(.48,.98,k)*(line(r-rad,.072)+.45*line(r,.11));
}
void main(){
  // Height above the foot measured in radii, and the height at mid-depth.
  float x=p.x, y=p.y+1.45;
  float Y=y-p.z*.3168;
  float rimZ=sqrt(max(0.,1.-x*x));
  float localR=.77+.079*y;
  float u=clamp(x/localR,-1.,1.);
  float U=abs(u);
  float theta=asin(u);
  float cut=smoothstep(.09,.2,y)*(1.-smoothstep(1.44,1.79+.42*cos(theta*16.),y));
  float ridge=fract(theta*2.54648+.5);
  float center=abs(ridge-.5);
  float split=sin(theta*16.)*cut;
  float a=u+.13*split+.075*cut*sign(ridge-.5);
  float b=abs(a);
  float wall=step(y,2.899);
  float shank=smoothstep(.08,.27,y);
  float foot=1.-shank;
  float edge=smoothstep(.868,1.,U);
  float rimDist=abs(Y-2.9)-rimZ*.3168;
  float rim=line(rimDist,.019);
  float mouth=smoothstep(2.9-.3168*rimZ-.014,2.9-.3168*rimZ+.014,Y);
  vec2 offset=vec2(-.33*a-.69*pow(U,3.)*u,-.19*wall+.14*split+.085*sin(y*2.6));
  offset+=vec2(-u*.67,-.25)*mouth;
  offset.y+=foot*sin(y*23.)*.56;
  vec3 base=pow(texture2D(backdrop,screen+offset*scale).rgb,vec3(.45455));
  vec3 pane=base*vec3(.68,.76,.83)+vec3(.061,.091,.103);
  pane=mix(pane,pane.bgr*.53+.047,mouth*.52);
  pane*=.58+.42*smoothstep(-.32,.018,rimDist);
  pane+=vec3(.22,.25,.27)*mouth*(.4+.6*abs(sin(x*13.5)));
  pane+=vec3(.61,.8,.99)*.10*(1.-mouth);
  float shine=rand(floor((p.xy+p.z*.58)*172.));
  float facet=cut*(line(center-.46,.024)*.62+line(center-.415,.023)*.20);
  pane+=vec3(.13,.12,.075)*cut*split;
  pane=mix(pane,vec3(.067,.041,.028),edge*.53);

  float surface=.235+level*.708;
  float radius=.77+.079*surface-.047;
  float z=(surface-Y)/.3168;
  float top=length(vec2(x,z))/radius;
  float inside=1.-smoothstep(.916,.958,U);
  float foam=.067+.051*wake;
  vec3 head=mix(vec3(.996,.893,.713),vec3(.957,.669,.592),max(0.,1.-2.42*beer.g));
  if(level>.002 && y>.21){
    float amp=(.035*sin(8.*x+time*9.)+.019*sin(18.*x-time*15.))*wake;
    float h=surface+amp;
    float front=1.-smoothstep(h-.025,h+.009,y);
    float lum=.52+.135*U*U+.47*(1.-smoothstep(.24,2.42,y));
    lum+=.119*line(u-side*.56,.29)+.08*line(y-.37,.18);
    vec3 body=beer*vec3(lum,lum*lum,lum*lum*lum)*(1.-.68*smoothstep(.73,.96,U));
    body*=1.+split*.097;
    body+=vec3(.63,.375,.108)*line(y-.27,.049)*(.47+.5*cos(theta*16.));
    vec2 uv=vec2(x*12.,(y-time*.21)*11.);
    uv.y-=rand(vec2(floor(uv.x),4.))*time*5.;
    float bubble=dots(uv,.135)+dots(uv*vec2(1.85,2.14)-time*vec2(0.,3.),.17);
    body+=vec3(.68,.67,.47)*bubble*.54;
    vec3 crown=head*(.72+.19*U+.11*shine);
    body=mix(body,crown,smoothstep(h-foam-.022,h-foam+.025,y+.028*shine));
    pane=mix(pane,body,inside*front);
    // Spherical bubbles catch the window and candle over the meniscus.
    if(top<1.035){
      float froth=rand(floor(vec2(x,z)*68.));
      float ring=dots(vec2(x,z)*13.,.325)+dots(vec2(x,z)*27.,.32);
      float splash=wake*line(fract(top*3.-time*2.)-.5,.27);
      vec3 lid=head*(1.027-.044*z-.152*pow(top,4.)-.09*froth-.135*ring-.09*splash);
      pane=mix(pane,lid,1.-smoothstep(.977,1.022,top));
    }
  }
  float sill=line(y-.069,.035)+line(y-.217,.015)*.83+line(y-.244,.027)*.62;
  pane*=1.-.76*line(y-.152,.073);
  pane+=vec3(.32,.36,.39)*sill*(.57+.41*sin(theta*11.));
  float frosted=line(x,.183)*line(y-.235-.708*clamp(floor((y-.235)/.708+.5),1.,3.),.012);
  float tick=max(frosted,line(x-.136,.024)*line(y-.235-.708*clamp(floor((y-.235)/.708+.5),1.,3.),.026));
  pane*=1.-.37*line(x,.211)*line(y-.223-.708*clamp(floor((y-.235)/.708+.5),1.,3.),.023);
  pane=mix(pane,vec3(1.,.967,.843),tick*.93);
  // Warm point reflections from the candle, blue window behind the viewer.
  float candle=a*side-.718-.038*(y-1.56);
  float glimmer=(.41+.44*line(y-2.26,.47))*line(candle,.033)+.135*line(candle,.17);
  glimmer+=line(a*side-.843,.012)*.55+line(a*side-.697,.015)*line(y-2.2,.31);
  float cool=line(a*side+.72,.116)*(.36-.19*line(y-1.74,.12))+.49*line(a*side+.84,.021);
  cool+=.16*line(a*side+.53,.032)+.1*line(a*side+.107,.041);
  pane+=vec3(.76,.89,1.)*cool*(1.-mouth*.8)*.84;
  pane+=vec3(1.,.91,.65)*glimmer*(1.-mouth*.84)*.86;
  pane+=vec3(.77,.89,1.)*(facet*.46+line(U-.951,.019)*.35+line(U-.984,.013)*.7)*(1.-mouth);
  pane+=vec3(.95,.78,.60)*pow(1.-rimZ,2.)*.45;
  pane+=vec3(1.,.98,.88)*rim*(.73+.32*sin(11.*x+Y*10.));
  pane+=vec3(1.,.67,.23)*light*(line(U-.99,.026)*.31+rim*.15);
  gl_FragColor=vec4(pane+(shine-.5)*.042,1.);
}`

function mat(active){
  const c=surface(336,336)
  c.translate(168,168)
  const gold=active,rand=rng(920)
  const ovalRing=(r,s,ink)=>{
    c.beginPath();c.arc(0,0,r,0,pi2)
    c.lineWidth=s;c.strokeStyle=ink;c.stroke()
  }
  glow(c,0,0,167,'#080405fe')
  if(gold){
    c.shadowColor='#ffc454';c.shadowBlur=26
    ovalRing(110,11,'#ffaf32fa');c.shadowBlur=0
  }
  oval(c,0,4,111,111,'#190d0b')
  oval(c,0,0,110,110,gold?'#694227':'#32231b')
  for(let j=0;j<1300;j++){
    const a=pi2*rand(),r=rand()*105
    oval(c,r*cos(a),r*sin(a),1.5,.89,rand()<.52?'#150c0e53':'#e3b87d35')
  }
  for(const [r,s] of [[110,3.6],[104,1.4],[92,1.1]])ovalRing(r,s,gold?'#ffe494':'#b08a62')
  for(let j=0;j<48;j++){
    c.rotate(pi2/48)
    line(c,gold?'#efcb80':'#8b6345',1.35,0,95,0,100)
  }
  oval(c,0,0,89,89,'#0a060885')
  glow(c,0,0,96,'#000000fd')
  return c.canvas
}
function texture(image){
  const tex=new T.CanvasTexture(image)
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=false;tex.minFilter=T.LinearFilter
  return tex
}
function viewGL(renderer){
  const scene=new T.Scene(),cam=new T.OrthographicCamera(-1,1,1,-1,.1,8500)
  cam.position.z=4000
  const plane=new T.PlaneGeometry(1,1)
  const mats=[mat(false),mat(true)].map(img=>new T.MeshBasicMaterial({transparent:true,map:texture(img),depthWrite:false}))
  const profile=[[0,1.45],[.979,1.45],[.997,1.442],[1,1.421],[.964,.981],[.846,-.52],[.772,-1.34],[.763,-1.415],[.736,-1.45],[0,-1.45]]
  const geo=new T.LatheGeometry(profile.reverse().map(([x,y])=>new T.Vector2(x,y)),72)
  const pour=new T.CylinderGeometry(.091,.054,1,20,27)
  const cups=[0,1].map(i=>{
    const uniforms={backdrop:{value:null},beer:{value:new T.Vector3()},level:{value:0},scale:{value:new T.Vector2()},time:{value:0},wake:{value:0},side:{value:i?-1:1},light:{value:0}}
    const glass=new T.Mesh(geo,new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:water}))
    const coaster=new T.Mesh(plane,mats[0])
    const stream=new T.Mesh(pour,new T.ShaderMaterial({
      depthTest:false,transparent:true,
      uniforms:{time:uniforms.time,color:{value:new T.Vector3()}},
      vertexShader:`
        uniform float time;
        varying vec2 st;
        void main(){
          st=uv;
          vec3 v=position;
          v.x*=1.+.063*sin(uv.y*33.+time*46.);
          v.x+=.007*cos(uv.y*14.+time*25.);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
        }`,
      fragmentShader:`
        varying vec2 st;
        uniform vec3 color;
        uniform float time;
        void main(){
          float u=sin(6.2831853*st.x);
          float v=st.y*32.+time*47.;
          vec3 col=color*(.85+.21*cos(u*2.57)+.066*sin(v));
          col+=vec3(1.,.82,.61)*(.73*(1.-smoothstep(.04,.2,abs(u-.51+.053*sin(v)))))+.23*pow(abs(u),4.);
          gl_FragColor=vec4(col,.96*smoothstep(0.,.02,st.y));
        }`}))
    glass.rotation.x=Math.asin(S)
    scene.add(glass,coaster,stream)
    return {glass,coaster,uniforms,stream}
  })
  let w,h
  function fit(bg,W,H){
    w=W;h=H
    if(scene.background?.image!==bg){
      scene.background?.dispose();scene.background=texture(bg)
    }
    cam.left=-w/2;cam.right=w/2;cam.top=h/2;cam.bottom=-h/2
    cam.updateProjectionMatrix()
  }
  function put({i,x,y,size,active,level,tone,stream,fromJug,elapsed,wake,drawn,angle}){
    const {coaster,glass,uniforms:u,stream:flow}=cups[i]
    u.backdrop.value=scene.background;u.beer.value.fromArray(tone)
    u.level.value=level;u.time.value=elapsed;u.wake.value=wake
    u.scale.value.set(size/w,size/h);u.light.value=active?1:0
    glass.scale.setScalar(size)
    glass.rotation.z=angle;glass.rotation.order='ZXY'
    const X=x-w*.5,Y=h*.5-y,Z=drawn?960:i*110
    glass.position.set(X,Y,Z)
    coaster.material=mats[+active]
    coaster.scale.set(size*3.04,size*1.18,1)
    coaster.position.set(X,Y-size*1.40,-size*2)
    flow.visible=stream>0
    if(flow.visible){
      const bottom=Y+size*(-1.215+level*.708)*C
      const len=(h*.55-bottom)*stream
      flow.material.uniforms.color.value.fromArray(fromJug)
      flow.position.set(X+size*.048,bottom+len*.5,Z+size*.64)
      flow.scale.set(size,len,size)
    }
  }
  function dispose(){
    scene.background?.dispose()
    for(const m of mats){m.map.dispose();m.dispose()}
    geo.dispose();plane.dispose();pour.dispose()
    for(const {glass,stream} of cups){glass.material.dispose();stream.material.dispose()}
    scene.clear()
  }
  return {fit,begin(){},put,end:()=>renderer.render(scene,cam),dispose}
}
function viewCPU(canvas){
  const ctx=canvas.getContext('2d'),mats=[mat(false),mat(true)]
  let table,w,h
  function fit(bg,W,H){table=bg;w=W;h=H}
  function begin(){
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    ctx.drawImage(table,0,0,w,h)
  }
  function put({i,x,y,size,active,level,tone,stream,fromJug,elapsed,wake,angle}){
    const c=ctx,r=rng(824),sign=i?-1:1
    const ink=m=>'rgb('+tone.map(v=>min(255,round(v*m*255))).join(',')+')'
    const foot=1.45*C
    c.save();c.translate(x,y);c.scale(size,size)
    c.drawImage(mats[+active],-1.52,1.40-.59,3.04,1.18)
    c.rotate(angle)
    function body(radius,baseRadius,Y,B,ink){
      c.beginPath()
      c.ellipse(0,Y,radius,radius*S,PI,0,PI)
      c.lineTo(baseRadius,B)
      c.ellipse(0,B,baseRadius,baseRadius*S,0,0,PI)
      c.closePath();c.fillStyle=ink;c.fill()
    }
    function ring(y,R,n,ink){
      c.beginPath();c.ellipse(0,y,R,R*S,0,0,pi2);c.lineWidth=n;c.strokeStyle=ink;c.stroke()
    }
    body(1,.74,-foot,foot,gradient(c,-1,0,1,0,'#ffd79990','#0d1e2ba8','#5e7883a4','#1c252675','#16141888','#73563b7a','#c7bb998c'))
    oval(c,0,foot,.735,.735*S,'#110b08c8')
    ring(foot,.74,.025,'#c6beae')
    ring(foot-.067,.738,.049,'#ab8c6189')
    oval(c,0,-foot,1,S,'#241c1338')
    ring(-foot,.966,.054,'#604631ab')
    const top=(1.215-.708*level)*C,rad=.732+level*.056
    if(level>.002){
      const col=gradient(c,-rad,0,rad,0,ink(.36),ink(.78),ink(1.13),ink(.91),ink(.83),ink(1.18),ink(.42))
      body(rad,.73,top,foot-.234,col)
      body(rad,.73,top,foot-.234,gradient(c,0,top,0,foot,'#270700a8','#41130539','#fabc5416'))
      for(let j=0;j<100;j++){
        const u=r()*1.32-.66
        const px=top+S*Math.sqrt(rad*rad-u*u)
        const py=px+(foot-.243-top)*((r()+11-elapsed*(.11+r()*.17))%1)
        oval(c,u,py,.005+r()*.009,.013,'#ffcf7a87')
      }
      body(rad,rad,top,top+.068+wake*.055,'#e5b778')
      oval(c,0,top,rad,rad*S,tone[1]<.27?'#f5b7a4':'#f4dfbe')
      for(let j=0;j<430;j++){
        const a=pi2*r(),rho=r()*rad*.98
        oval(c,rho*sin(a),top+rho*cos(a)*S,.009+r()*.018,.015,r()<.55?'#91552836':'#fffefbce')
      }
    }
    for(let j=-6;j<=6;j++){
      const n=sin(j*.24),a=1.232, b=.074+r()*.52
      const z=.243*cos(j*.24)
      line(c,'#21191442',.049,n*.735,a+z,n*.852,b+z)
      line(c,'#f8d69e74',.019,n*.735+.028,a+z,n*.852+.028,b+z)
    }
    for(const [X,col,d] of [[-.69,'#b4e6ff60',.168],[-.81,'#daf4ffaf',.038],[.697,'#ffe9b253',.125],[.763,'#ffe6aeca',.033],[.584,'#efc79476',.023],[.955,'#ffeecbba',.021],[-.953,'#e3f7ffba',.025]]){
      const u=X*sign
      line(c,col,d,u,-foot+S*Math.sqrt(1-u*u),u*.767,foot+.06)
    }
    ring(foot-.247,.753,.019,'#ffe5bc84')
    ring(-foot,1,.024,'#fff3d4eb')
    for(let j=1;j<4;j++){
      const Y=(1.215-j*.708)*C+S*(.78+.053*j)
      line(c,'#fff8e1',.024,-.15,Y,.15,Y)
    }
    if(stream>0){
      const len=(y/size+top)*stream
      line(c,'rgb('+fromJug.map(v=>round(v*255)).join(',')+')',.12,0,top-len,0,top)
      line(c,'#fff5d990',.022,.022,top-len,.022,top)
    }
    c.restore()
  }
  return {fit,begin,put,end(){},dispose(){table=null}}
}
function color([house,fruit,amber],ruby=2){
  const n=house+fruit+amber||1
  // Even a small splash of cherry tints the whole glass.
  const tint=1-(1-fruit/n)**4
  const malt=house+amber||1
  return [(house+fruit*.824+amber*.725)/n,
    linear((.65*house+.302*amber)/malt,.039+.012*ruby,tint),
    linear((.076*house+.057*amber)/malt,.096,tint)]
}
const sum=a=>a[0]+a[1]+a[2]
function interp(a,b,q){
  return {x:linear(a.x,b.x,q),y:linear(a.y,b.y,q),size:linear(a.size,b.size,q),
    level:linear(a.level,b.level,q),tone:b.tone.map((t,j)=>linear(a.tone[j],t,q))}
}
export function supperArt(canvas,renderer){
  const view=renderer?viewGL(renderer):viewCPU(canvas)
  let width=0,height=0,table,aspect,deal,swaps,poses=[]
  function draw(v,t,motion,w,h){
    if(!(w&&h))return false
    // An instruction gaining or losing a line moves the panel edge. Keep
    // the same painted table and the current gesture over these small resizes.
    const fresh=deal!==v.shift||w!==width
    if(w!==width||h!==height){
      if(!table||w!==width||Math.abs(w/h/aspect-1)>.19){
        const d=min(1.65,1280/max(w,h))
        table=backdrop(round(w*d),round(h*d));aspect=w/h
      }
      view.fit(table,w,h)
      width=w;height=h
    }
    // Keep track of which real tumbler is travelling to the other setting.
    // A lift and drag starts this arc at the fingertip, without a snap back.
    const swapped=motion&&!fresh&&swaps!==(v.swap??0)
    if(swapped)poses.reverse()
    swaps=v.swap??0
    deal=v.shift
    view.begin()
    let more=false
    for(const i of v.drag?.i===0?[1,0]:[0,1]){
      const drawn=v.drag?.i===i
      const served=v.served[i]
      const cup=v.cups[i],size=min(w*.164,h*.158)
      const dest={
        x:w*(drawn?clamp(v.drag.x):i?.72:.28),
        y:h*(drawn?clamp(v.drag.y):served?.327:.55),
        size:size*(drawn?1.04:served?.59:1),
        level:sum(cup),tone:color(v.blind?[1,0,0]:cup,v.ruby)
      }
      const id=[...cup,served,drawn,v.blind].join(',')
      let q=poses[i]
      if(fresh||!q||!motion||drawn)q=poses[i]={id,cup,start:t-2200,from:dest,last:dest,pour:false}
      if(q.id!==id||swapped){
        const from=q.last
        if(!from.level)from.tone=dest.tone
        const added=cup.map((n,j)=>max(0,n-q.cup[j]))
        const pour=!swapped&&!v.blind&&sum(added)>0&&from.level<dest.level
        q=poses[i]={id,cup,start:t,from,last:from,pour,swapped,fromJug:color(added,v.ruby)}
      }
      const age=t-q.start
      const length=q.swapped?560:q.pour?520:370
      const f=ease(clamp(age/length))
      const k=q.last=interp(q.from,dest,f)
      const wake=q.pour?clamp(1-age/1170):0
      const stream=q.pour?clamp((length-age)/125):0
      const arc=q.swapped?sin(f*PI):0
      k.y+=arc*size*(i?.56:-.96)
      k.size*=1+arc*(i?.088:-.197)
      const angle=drawn?clamp(v.drag.x)*.09-.045:arc*(i?.04:-.04)
      view.put({...k,i,active:v.active===i||v.win,drawn:i===1&&arc>.01||drawn,angle,stream,fromJug:q.fromJug,wake,elapsed:min(age,1830)*.001})
      if(motion&&(age<length||q.pour&&age<1830))more=true
    }
    view.end()
    return more
  }
  return {draw,dispose:view.dispose}
}
