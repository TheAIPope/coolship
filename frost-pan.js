// The Maine coolship. Distances in metres. The pan occupies 4 m by 2.35 m.
// Levels are snapshots between watches, not a second continuous brew clock.
// The first portion is already in the pan on arrival. Only *increasing*
// volume opens the inlet. Returning from a reload never restarts a transfer.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
const {PI,cos,sin,max,min,abs,hypot,floor}=Math,TAU=2*PI
const clamp=x=>min(1,max(0,x))
const smooth=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,k)=>a+(b-a)*k
const level=f=>.674+.242*f
const mastX=1.63,tieY=1.48
const random=()=>{let n=75293;return ()=>((n=Math.imul(n,16807)>>>0)/4294967296)}
function watch(){
  let now=0,prev=-1,settle=0,signature,start=0,from,to,clock=0
  let charge=0,begin=0,feeding=false
  return (g,ms,motion)=>{
    const upwind=g.wind<0?g.left:g.right
    const draft=g.left&&g.right?1:upwind?.75:(g.left||g.right)?.29:0
    const next={f:clamp(g.fill),s:clamp(g.steam),h:clamp(g.heat),
      x:-g.wind*(.36+.216*g.speed)*draft,l:+g.left,r:+g.right}
    const sig=[g.mode,g.turn,g.batch,next.f,next.h,next.s,next.x,next.l,next.r].join('/')
    const current=()=>{
      const k=smooth((ms-start)/640),t=clamp((ms-begin)/(feeding?1810:850))
      return {f:mix(charge,to.f,smooth(t)),s:mix(from.s,to.s,k),h:mix(from.h,to.h,k),
        l:mix(from.l,to.l,k),r:mix(from.r,to.r,k),x:mix(from.x,to.x,k),
        flowing:feeding&&t<1?sin(t*PI):0}
    }
    if(!to||!motion){
      from=to=next;charge=next.f;start=begin=ms;feeding=false
      settle=motion?ms+4050:0;signature=sig
    }
    else if(sig!==signature){
      from=current()
      // The charge and shutters have separate timelines. A player can
      // change the draft many times during a single transfer.
      if(next.f!==to.f){
        feeding=next.f>to.f&&g.mode==='watch'&&g.heat===1
        // Finish draining before the second portion arrives, even if
        // the two actions were closer than one animation apart.
        charge=feeding&&!to.f?0:next.f>to.f&&!feeding?next.f:from.f
        begin=ms
      }
      start=ms;to=next;signature=sig;settle=ms+4050
    }
    const dt=prev<0?0:min(100,max(0,ms-prev))*.001
    prev=ms
    const v=current()
    if(motion&&ms<settle){
      clock+=dt
      now+=dt*v.x
    }
    return {...v,t:clock,dx:now,go:motion&&ms<settle}
  }
}

// Tileable turbulence table. R carries bubbles. G and B give the longer
// currents in the mirror, the mist and the reflection in the steel.
function tile(){
  const n=256,bytes=new Uint8Array(n*n*4),noise=new Float32Array(n*n),rand=random()
  const byte=a=>min(255,max(0,128+153*a))
  for(let m=4;m<=n;m*=2){
    const grid=Float32Array.from({length:m*m},()=>rand()-.5)
    const amp=(4/m)**.36
    for(let j=0;j<n;j++){
      const y=j*m/n,y0=floor(y),y1=(y0+1)%m,b=smooth(y-y0)
      for(let i=0;i<n;i++){
        const x=i*m/n,x0=floor(x),x1=(x0+1)%m,a=smooth(x-x0)
        const q=j*n+i
        noise[q]+=amp*mix(mix(grid[y0*m+x0],grid[y0*m+x1],a),mix(grid[y1*m+x0],grid[y1*m+x1],a),b)
        if(m===16)bytes[q*4+1]=byte(noise[q])
        if(m===32)bytes[((q+32192)%(n*n))*4+2]=byte(noise[q])
      }
    }
  }
  for(let i=0;i<n*n;i++){bytes[4*i]=byte(noise[i]);bytes[4*i+3]=255}
  const tex=new T.DataTexture(bytes,n,n,T.RGBAFormat)
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.generateMipmaps=tex.needsUpdate=true
  return tex
}
const uniform=value=>({value})
const common=`
varying vec3 wp;
uniform sampler2D pattern;
uniform vec2 shutters;
uniform float heat,mist,depth,air,time,wind,feed;
vec3 lamp(vec3 q,vec3 R,float wide){
  vec3 d=normalize(q-wp)-R;
  float t=wide/(wide+dot(d,d));
  return vec3(1.,.72,.4)*(t*1.1+t*t*2.2)/(1.+.05*distance(q,wp));
}
vec3 room(vec3 R,float wide){
  // Intersect a reflected view ray with the barn's window wall. Reuse the
  // actual positions of box lamps and shutters without a reflection pass.
  vec3 p=wp+R*(4.2+wp.z)/max(.01,-R.z);
  float side=p.x<0.?shutters.x:shutters.y;
  float pane=(1.-smoothstep(.72,.82,abs(abs(p.x)-1.36)))*
    (1.-smoothstep(.72,.82,abs(p.y-1.98)))*step(.01,-R.z);
  float slat=.4+.6*smoothstep(.11,.3,abs(fract(p.y*5.4)-.5));
  vec3 wall=mix(vec3(.12,.077,.046),vec3(.37,.26,.16),.52+.48*R.y);
  wall*=.72+.28*smoothstep(.0,.09,abs(fract((R.z-R.x)*4.)-.5));
  wall+=vec3(.49,.76,1.)*pane*(.14+.74*side)*slat;
  wall+=lamp(vec3(0.,2.95,-.2),R,wide);
  wall+=lamp(vec3(sign(R.x)*2.75,2.95,sign(R.z)*2.65),R,wide);
  return wall;
}
vec3 haze(vec3 c){
  float f=smoothstep(1.2,8.,distance(wp,cameraPosition));
  return mix(c,vec3(.74,.69,.64),f*mist*.33);
}
`
const vertex=`
varying vec3 wp;
varying vec3 face,metal;
attribute vec3 finish;
varying vec2 tex;
void main(){
  face=normal;metal=finish;tex=uv;
  wp=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
const steel=common+`
varying vec3 face,metal;
varying vec2 tex;
void main(){
  vec3 n=normalize(face);
  if(!gl_FrontFacing)n=-n;
  if(metal.b>1.){
    vec2 q=fract(vec2(wp.x+wp.z,wp.y+step(.99,abs(n.y))*wp.z)*70.)-.5;
    if(dot(q,q)<.087)discard;
  }
  vec3 O=normalize(cameraPosition-wp);
  float f=1.-max(0.,dot(n,O));
  vec2 q=vec2(wp.x-wp.z,.36*wp.z+.75*wp.x+wp.y);
  vec3 grain=texture2D(pattern,q*1.37).rgb-.5;
  float scratch=texture2D(pattern,vec2(q.x*.5,(wp.y+dot(n.y*wp.xz,vec2(.52,.86)))*14.)).r-.5;
  vec3 R=reflect(-O,normalize(n+.032*grain+.022*scratch));
  float diffuse=dot(n,normalize(vec3(-.24,1.,.12)))*.19+.53;
  float ao=.67+.33*smoothstep(.0,.67,wp.y);
  ao*=.78+.22*smoothstep(.667,.98,wp.y);
  float seam=abs(fract((wp.x+wp.z)*.92+.5)-.5);
  vec3 tint=min(metal,vec3(1.));
  vec3 base=vec3(1.,.84,.7)*diffuse*(.46+.14*grain.r+.18*scratch);
  vec3 c=(base+(.8+.58*f)*room(R,.023))*tint;
  c+=tint*(smoothstep(.9,1.,n.y)*.08+.14*f);
  c*=.87+.13*smoothstep(0.,.008,seam);
  if(metal.b<.05)c=tint*vec3(.9,.68,.65)*(.52+diffuse+.3*grain.r);
  gl_FragColor=vec4(haze(c*ao),1.);
}`
const wort=common+`
void main(){
  vec2 u=wp.xz;
  vec2 drift=vec2(.03*time+.17*air,-.031*time);
  vec3 a=texture2D(pattern,u*.47-drift).rgb;
  vec3 b=texture2D(pattern,u*vec2(1.06,2.4)+drift*.43+.06*a.gb).rgb;
  vec3 fine=texture2D(pattern,u*vec2(11.,13.)-.062*drift).rgb;
  float pores=texture2D(pattern,u*vec2(36.,28.)-.1*drift).r;
  vec2 spill=u-vec2(1.46,-.71);
  float dist=length(spill);
  float shock=feed*exp(-dist*1.42)*sin(32.*dist-10.*time+1.73*a.r);
  vec2 slope=(a.gb-.5)*.072+(b.gb-.5)*.057;
  slope+=vec2(.042,.0)*wind*wind*(b.r-.5)+.16*shock*spill/max(.01,dist);
  vec3 n=normalize(vec3(slope.x,1.,slope.y));
  vec3 O=normalize(cameraPosition-wp);
  float f=pow(max(0.,1.-dot(n,O)),3.);
  vec3 reflection=room(reflect(-O,n),.0027);
  vec3 beer=mix(vec3(.77,.35,.07),vec3(.48,.185,.023),depth)*(.82+.23*a.r);
  float rim=min(1.962-abs(u.x),1.137-abs(u.y));
  float thin=1.-smoothstep(.004,.14,rim);
  // The steep-sided pan already holds one charge. Heat keeps a thin
  // blanket over the wort. The blanket drifts apart as it cools.
  float curd=dot(vec3(a.r,b.r,fine.g),vec3(.56,.33,.11));
  float raft=smoothstep(.81,.91,curd+.5*heat+.23*thin+.15*feed*(1.-smoothstep(.12,1.13,dist)));
  float bubble=.47*fine.r+.27*b.b+.26*pores;
  float speck=smoothstep(.36,.67,bubble);
  vec3 head=mix(vec3(.87,.68,.41),vec3(1.,.94,.8),smoothstep(.24,.66,curd));
  head*=.89+.12*speck+.13*(pores-.5)-.14*(1.-smoothstep(.21,.38,bubble));
  float blanket=smoothstep(.62,.96,heat);
  vec3 c=mix(beer,head,max(raft,blanket*(.81+.15*speck)));
  c+=reflection*(.26+.38*f-.13*raft);
  c*=.69+.31*smoothstep(.0,.088,rim);
  c+=vec3(.32,.23,.14)*(1.-smoothstep(.001,.015,rim));
  c*=.7+.3*smoothstep(.23,.54,length(spill*vec2(.8,1.14)));
  gl_FragColor=vec4(haze(c),1.);
}`
const point=`
varying vec3 wp;
void main(){
  wp=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
}`
function steamCloud(uniforms){
  const n=44,tmp=new T.PlaneGeometry(1,1)
  const geo=new T.InstancedBufferGeometry().copy(tmp)
  geo.instanceCount=n
  const rand=random(),points=[]
  for(let i=0;i<n;i++){
    const zone=i<25?0:1
    points.push((rand()-.5)*(zone?6.2:3.5),(rand()-.5)*(zone?5.4:1.86),rand(),zone)
  }
  geo.setAttribute('origin',new T.InstancedBufferAttribute(new Float32Array(points),4))
  const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float mist,heat,depth,wind,time;
      attribute vec4 origin;
      varying vec2 tex;
      varying float intensity,seed,lit;
      void main(){
        seed=origin.z;
        float zone=origin.w;
        float t=fract(seed+time*mix(.225,.072,zone));
        vec3 p=vec3(origin.x,.674+.242*depth,origin.y);
        float rise=mix(1.61,2.78,zone);
        p.y+=rise*t+zone*.35;
        p.x+=wind*t*(1.27+zone*.41)+.24*t*sin(time*1.38+seed*31.);
        p.z+=.17*t*cos(time*.81+seed*22.);
        vec4 q=viewMatrix*vec4(p,1.);
        float angle=.54*sin(seed*21.+time*.92);
        vec2 v=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*position.xy;
        q.xy+=v*vec2(1.23,1.51)*(.5+t+1.36*zone);
        tex=uv;
        float fade=smoothstep(.0,.19,t)*(1.-smoothstep(.61,1.,t))*smoothstep(.12,.95,-q.z);
        intensity=mix(.089*heat+.43*mist,.41*mist,zone)*fade;
        lit=.6+.4*smoothstep(.29,3.1,p.y)-.18*smoothstep(1.,2.5,abs(p.x));
        gl_Position=projectionMatrix*q;
      }`,
    fragmentShader:`
      uniform float wind,time;
      uniform sampler2D pattern;
      varying vec2 tex;
      varying float intensity,seed,lit;
      void main(){
        vec2 u=tex-.5;
        float edge=max(0.,1.-4.*dot(u,u));
        vec2 flow=vec2(.039*wind*time,-time*.032);
        vec3 field=texture2D(pattern,u*.58+flow+seed*3.4).rgb;
        float drift=texture2D(pattern,u*1.12-flow+.061*field.gb+seed).r;
        float density=clamp((.38*field.g+.24*field.b+.38*drift)*1.9-.34,.04,1.);
        gl_FragColor=vec4(vec3(1.,.923,.83)*lit,intensity*edge*edge*density);
      }`})
  const mesh=new T.Mesh(geo,m)
  mesh.frustumCulled=false;mesh.raycast=()=>{}
  return mesh
}

const tin=[.91,.95,1],bright=[1,1,1],iron=[.36,.38,.41],dark=[.14,.14,.15],brass=[1,.735,.36],
  copper=[1,.504,.267],red=[.89,.256,.033],screen=[.82,.88,1.1]
function parts(){
  const items=[],vec=(...v)=>new T.Vector3(...v)
  function place(geo,c,x,y,z){
    if(geo.index)geo=geo.toNonIndexed()
    const n=geo.attributes.position.count,colors=new Float32Array(n*3)
    for(let i=0;i<n;i++)colors.set(c,i*3)
    geo.setAttribute('finish',new T.BufferAttribute(colors,3))
    geo.translate(x,y,z);items.push(geo)
  }
  const box=(c,x,y,z,w,h,d)=>place(new T.BoxGeometry(w,h,d),c,x,y,z)
  function tube(c,x,y,z,X,Y,Z,r,N=10){
    const a=vec(x,y,z),b=vec(X,Y,Z),d=b.clone().sub(a)
    const geo=new T.CylinderGeometry(r,r,d.length(),N)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(vec(0,1,0),d.normalize()))
    place(geo,c,(x+X)/2,(y+Y)/2,(z+Z)/2)
  }
  const post=(c,x,y,z,r,h)=>tube(c,x,y,z,x,y+h,z,r)
  // Adjustable feet, load rails, cross ties and broad satin-finished tray.
  for(const s of [-1,1]){
    for(const x of [-1.77,0,1.77]){
      post(dark,x,.003,s*.992,.086,.024);post(tin,x,.028,s*.992,.023,.084)
      post(iron,x,.087,s*.992,.066,.52)
      post(bright,x,.075,s*.992,.068,.035)
      post(bright,x,.525,s*.992,.068,.035)
      if(x!==0)tube(iron,x,.28,s*.992,x*.84,.576,s*.992,.027)
    }
    box(iron,0,.596,s*.992,3.835,.108,.135)
    box(tin,0,.79,s*1.155,4,.268,.04)
    tube(bright,-2.01,.919,s*1.155,2.01,.919,s*1.155,.019)
    tube(tin,-2,.668,s*1.161,2,.668,s*1.161,.017)
    box(tin,s*1.98,.79,0,.04,.268,2.27)
    tube(bright,s*1.98,.919,-1.16,s*1.98,.919,1.16,.019)
    tube(tin,s*1.99,.668,-1.16,s*1.99,.668,1.16,.017)
    for(let i=-8;i<=8;i++){
      const x=i*.23
      tube(brass,x,.873,s*1.175,x,.873,s*1.183,.009,6)
      if(i%4===0)box(iron,x,.689,s*1.178,.057,.082,.012)
    }
    for(const z of [-1.144,1.144])post(tin,s*1.982,.668,z,.038,.257)
    // Telltales are intentionally upwind of the vessel, outside the wort.
    post(brass,s*mastX,.918,-1.15,.014,tieY-.9)
    post(iron,s*mastX,.918,-1.15,.032,.041)
    post(brass,s*mastX,tieY+.012,-1.15,.021,.036)
  }
  for(const x of [-1.67,-.56,.56,1.67])box(iron,x,.605,0,.086,.087,2.268)
  box(tin,0,.66,0,3.98,.026,2.306)
  for(const x of [-1,0,1])box(iron,x,.674,0,.006,.001,2.25)
  // Drain to the manifold, interrupted by a brass ball valve.
  tube(tin,-1.53,.645,.55,-1.53,.394,.55,.053)
  tube(tin,-1.53,.394,.55,-1.53,.394,1.206,.053)
  tube(brass,-1.53,.394,1.035,-1.53,.394,1.187,.084,8)
  post(brass,-1.53,.465,1.105,.024,.057)
  box(red,-1.414,.527,1.105,.295,.018,.04)
  post(iron,-1.53,.022,1.205,.054,.38)
  post(tin,-1.53,.39,1.205,.059,.033)
  for(const y of [.025,.235,.318])post(tin,-1.53,y,1.205,.068,.03)
  // A removable perforated hop basket, rigid feed and short elbow. The
  // hose rises just behind the rail, clear of the aisle.
  const x=1.47,z=-.742
  for(const s of [-1,1]){
    box(screen,x,.989,z+s*.266,.787,.142,.012)
    box(screen,x+s*.39,.989,z,.012,.142,.54)
    box(bright,x,1.063,z+s*.266,.811,.016,.019)
    box(bright,x+s*.39,1.063,z,.018,.018,.549)
    box(iron,x+s*.26,.921,z,.031,.027,.85)
    for(const d of [-1,1]){
      post(tin,x+s*.39,.914,z+d*.264,.014,.159)
      post(iron,x+s*.253,.683,z+d*.186,.012,.242)
    }
    const end=x+s*.256
    place(new T.TorusGeometry(.044,.006,5,16),brass,end,1.093,z-.266)
  }
  box(screen,x,.923,z,.782,.009,.535)
  const r=random()
  for(let i=0;i<23;i++){
    const geo=new T.DodecahedronGeometry(.035+r()*.027,0)
    geo.scale(1,.53,1.2)
    place(geo,[.42+.42*r(),.33+.25*r(),.16],x+(r()-.5)*.6,.96,z+(r()-.5)*.377)
  }
  const px=1.854,pz=-1.208
  post(iron,px,.025,pz,.046,.97)
  post(copper,px,.91,pz,.051,.28)
  for(const y of [.025,.22,.893,.95,1.106])post(tin,px,y,pz,.066,.027)
  const ax=1.464,az=-.74
  const path=new T.CatmullRomCurve3([
    vec(px,1.11,pz),vec(px,1.221,pz),vec(px-.055,1.28,pz+.065),
    vec(ax+.061,1.28,az-.069),vec(ax,1.218,az),vec(ax,1.137,az)
  ])
  place(new T.TubeGeometry(path,22,.049,14,false),copper,0,0,0)
  for(const t of [.311,.344,.651,.684]){
    const a=path.getPoint(t),b=path.getPoint(t+.027)
    tube(tin,...a.toArray(),...b.toArray(),.058,14)
  }
  post(brass,ax,1.14,az,.064,.039)
  post(dark,ax,1.135,az,.042,.009)
  tube(brass,px,1.118,pz,1.992,1.118,pz,.029)
  box(red,1.997,1.118,pz+.069,.017,.031,.22)
  const all=mergeGeometries(items,false)
  for(const geo of items)geo.dispose()
  return all
}
function ribbonAt(x,q,t,phase,sign){
  // Gravity pulls both ribbons down in still air. Even with both shutters
  // open neither enters the basket or lies across the fill line.
  const a=clamp(abs(q.x)*1.28)
  const flutter=sin(12*t+phase-8*x)*(.027+.014*a)*x
  const reach=x*.352
  const drift=q.x<0?-1:1
  return [drift*reach*a+.32*(1-a)*flutter,
    -reach*(1-.91*a)+flutter*a+sign*.035*(1-x*.19)*a,
    -.046*x+.015*sin(14*x-4*t+phase)*x+sign*.035*(1-x*.19)*(1-a)]
}
function flagGeometry(){
  const geo=new T.BufferGeometry(),segments=12,verts=2*(segments+1)*2
  const position=new T.BufferAttribute(new Float32Array(verts*3),3)
  const bands=new T.BufferAttribute(new Float32Array(verts*3),3)
  const indices=[]
  for(let i=0;i<2;i++)for(let j=0;j<=segments;j++){
    const k=(i*(segments+1)+j)*2
    if(j<segments)indices.push(k,k+1,k+2,k+2,k+1,k+3)
    const color=j===10||j===1?[1,.81,.58]:[.96,.28,.09]
    bands.setXYZ(k,...color);bands.setXYZ(k+1,...color)
  }
  geo.setAttribute('position',position);geo.setAttribute('color',bands);geo.setIndex(indices)
  function move(q){
    for(let i=0;i<2;i++)for(let j=0;j<=segments;j++)for(let side=0;side<2;side++){
      const [x,y,z]=ribbonAt(j/segments,q,q.t,i*PI,side*2-1)
      position.setXYZ((i*(segments+1)+j)*2+side,(i?1:-1)*mastX+x,tieY+y,-1.15+z)
    }
    position.needsUpdate=true
  }
  return {geo,move}
}
function contact(){
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,
    vertexShader:point,
    fragmentShader:`varying vec3 wp;
    void main(){
      vec2 q=max(abs(wp.xz)-vec2(1.81,1.),vec2(0.));
      gl_FragColor=vec4(.035,.017,.009,.62*(1.-smoothstep(.0,.68,length(q))));
    }`})
  const mesh=new T.Mesh(new T.PlaneGeometry(5.07,3.42).rotateX(-PI/2),mat)
  mesh.position.y=.011;mesh.raycast=()=>{}
  return mesh
}
// One stream hits the basket. Smaller threads join the surface through the
// perforations. Their ends are hidden by the rising wort and steel bottom.
function feedPipe(uniforms){
  const items=[]
  function add(x,z,r,y,h){
    const geo=new T.CylinderGeometry(r,r*.76,h,9,1,true)
    const roots=new Float32Array(geo.attributes.position.count*2)
    for(let i=0;i<roots.length;i+=2){roots[i]=x;roots[i+1]=z}
    geo.setAttribute('root',new T.BufferAttribute(roots,2))
    geo.translate(0,y-h/2,0)
    items.push(geo)
  }
  add(1.464,-.74,.042,1.156,.236)
  const rnd=random()
  for(let i=0;i<21;i++)add(1.174+.03*i,-.955+.407*rnd(),.008+.008*rnd(),.924,.25)
  const geo=mergeGeometries(items,false)
  for(const g of items)g.dispose()
  const material=new T.ShaderMaterial({uniforms,vertexShader:`
    varying vec3 wp;
    varying vec3 n;
    attribute vec2 root;
    uniform float time,feed;
    void main(){
      float ripple=sin(position.y*57.+time*18.+root.x*125.);
      vec2 offset=position.xz*sqrt(feed)*(1.+.089*ripple);
      vec3 p=position;p.xz=root+offset;
      wp=p;n=normal;
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }`,
    fragmentShader:`varying vec3 wp,n;
    uniform float time;
    void main(){
      vec3 d=normalize(cameraPosition-wp);
      float f=abs(dot(d,normalize(n)));
      float glint=pow(max(0.,1.-abs(f-.67)),9.);
      glint*=.55+.45*sin(152.*wp.y+wp.x*43.+time*13.);
      gl_FragColor=vec4(vec3(.85,.52,.086)+vec3(.26,.35,.21)*f+glint*.48,1.);
    }`})
  const stream=new T.Mesh(geo,material)
  stream.frustumCulled=false
  return stream
}
export function frostPan(scene){
  const group=new T.Group()
  group.name='Jules · cooling pan'
  const uniforms={pattern:uniform(tile()),shutters:uniform(new T.Vector2())}
  for(const k of ['heat','mist','depth','air','time','wind','feed'])uniforms[k]=uniform(0)
  const shell=new T.Mesh(parts(),new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:steel,uniforms,side:T.DoubleSide
  }))
  const pool=new T.Mesh(new T.PlaneGeometry(3.923,2.275).rotateX(-PI/2),new T.ShaderMaterial({
    vertexShader:point,fragmentShader:wort,uniforms
  }))
  const stream=feedPipe(uniforms)
  const flag=flagGeometry()
  const flags=new T.Mesh(flag.geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
  flags.frustumCulled=false
  const mist=steamCloud(uniforms)
  const shadow=contact()
  group.add(shell,pool,flags,stream,shadow,mist)
  scene.add(group)
  const advance=watch()
  function draw(g,t,motion){
    const q=advance(g,t,motion)
    uniforms.shutters.value.set(q.l,q.r)
    uniforms.heat.value=q.h;uniforms.mist.value=q.s;uniforms.depth.value=q.f
    uniforms.wind.value=q.x;uniforms.time.value=q.t;uniforms.air.value=q.dx;uniforms.feed.value=q.flowing
    pool.visible=q.f>.001;pool.position.y=level(q.f)
    stream.visible=q.flowing>.001
    mist.visible=q.s>.006
    flag.move(q)
    return q.go
  }
  return {draw,group,dispose(){
    scene.remove(group)
    for(const item of group.children){item.geometry.dispose();item.material.dispose()}
    uniforms.pattern.value.dispose()
  }}
}

// No WebGL. Keep all four rails, supports, liquid and the two telltales in
// the same world projection so moving and looking behave like the 3D room.
export function frostPanFlat(c){
  const advance=watch(),rand=random()
  const veil=document.createElement('canvas')
  veil.width=veil.height=160
  const b=veil.getContext('2d')
  for(let i=0;i<38;i++){
    const a=rand()*TAU,d=rand()*52,r=rand()*17+12
    const x=80+cos(a)*d,y=80+sin(a)*d
    const g=b.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,'#ffeecc6b');g.addColorStop(1,'#ffeedd00')
    b.fillStyle=g;b.fillRect(0,0,160,160)
  }
  const cloud=Array.from({length:36},(_,j)=>[(rand()-.5)*(j<24?3.47:5.6),(rand()-.5)*(j<24?2:5),rand()])
  const specks=Array.from({length:434},()=>[(rand()-.5)*3.96,(rand()-.5)*2.26,.007+.17*rand(),rand()])
  const foam=document.createElement('canvas')
  foam.width=foam.height=96
  const tile=foam.getContext('2d')
  for(let i=0;i<540;i++){
    const a=rand()*TAU,d=rand()*41,r=1+5*rand()
    tile.fillStyle=i%3?'#ffeedba6':'#e7cc9f66'
    tile.beginPath();tile.arc(48+cos(a)*d,48+sin(a)*d,r,0,TAU);tile.fill()
  }
  function draw(g,time,motion,P){
    const q=advance(g,time,motion),h=level(q.f),W=c.canvas.width,H=c.canvas.height
    c.save()
    const area=(a,style,line=0)=>{
      if(a.length<3)return
      c.beginPath();a.forEach(p=>c.lineTo(p[0],p[1]));c.closePath()
      c.fillStyle=style;c.fill()
      if(line){c.strokeStyle='#38221b';c.lineWidth=line;c.stroke()}
    }
    const seg=(a,b,width,style)=>{
      if(!a||!b||a[2]<=.02||b[2]<=.02)return
      c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1])
      c.strokeStyle=style;c.lineWidth=width;c.stroke()
    }
    const paint=(a,b,colors)=>{
      const l=c.createLinearGradient(a[0],a[1],b[0],b[1])
      colors.forEach((col,i)=>l.addColorStop(i/(colors.length-1),col))
      return l
    }
    function clip(vs){
      const a=[]
      for(let j=0;j<vs.length;j++){
        const v=vs[j],w=vs[(j+1)%vs.length],u=P(...v),b=P(...w)
        if(!u||!b)continue
        const d=u[2],e=b[2]
        if(d>.03)a.push(u)
        if(d>.03!==e>.03){
          const t=(.03-d)/(e-d)
          a.push(P(mix(v[0],w[0],t),mix(v[1],w[1],t),mix(v[2],w[2],t)))
        }
      }
      return a
    }
    const rim=[[-2,-1.175],[2,-1.175],[2,1.175],[-2,1.175]]
    const wall=(j,inside)=>{
      const [x,z]=rim[j],[u,v]=rim[(j+1)%4]
      const a=clip([[x,.655,z],[u,.655,v],[u,.928,v],[x,.928,z]])
      if(a.length<3)return
      const fill=paint(a[0],a.at(-1),inside?['#765f49','#bfaa8c','#978578','#bca999','#e8d3b1']:
        ['#2d2a27','#655b50','#655a4e','#9b8068','#51453c','#937b62','#a28d76','#67564a'])
      area(a,fill,1)
      const w=max(1,min(18,H*.016/max(.2,a[0][2])))
      seg(a.at(-1),a.at(-2),w*1.9,'#67584f')
      seg(a.at(-1),a.at(-2),w,'#ffe3bb')
      for(let k=1;k<13;k++){
        const p=P(mix(x,u,k/13),.875,mix(z,v,k/13))
        if(!p||p[2]<.03)continue
        const r=min(8,.006*H/p[2])
        c.fillStyle='#3e3431';c.beginPath();c.arc(p[0],p[1],r,0,TAU);c.fill()
        c.fillStyle='#dabc91';c.beginPath();c.arc(p[0],p[1]-r*.24,r*.66,0,TAU);c.fill()
      }
    }
    const visible=j=>{
      const [x,z]=rim[j],[u,v]=rim[(j+1)%4]
      const a=clip([[x,.655,z],[u,.655,v],[u,.928,v],[x,.928,z]])
      return a.reduce((d,p,k)=>{const b=a[(k+1)%a.length];return d+p[0]*b[1]-b[0]*p[1]},0)>0
    }
    const rect=(x,y,z,a,b)=>clip([[x-a,y,z-b],[x+a,y,z-b],[x+a,y,z+b],[x-a,y,z+b]])
    area(rect(0,.01,0,2.09,1.22),'#140c0873')
    const A=P(1.86,1.23,-1.21),B=P(1.46,1.26,-.74),D=P(1.46,1.135,-.74)
    const w=.064*H/max(.5,B[2])
    function pipe(a,b){
      seg(a,b,w,'#70412a');seg(a,b,w*.54,'#c67b4f');seg(a,b,w*.12,'#fff1cc')
    }
    pipe(P(1.86,0,-1.21),A)
    for(const z of [-1,1]){
      const t=P(-1.9,.6,z),u=P(1.9,.6,z)
      seg(t,u,H*.092/max(.4,(t[2]+u[2])*.5),'#302821')
      for(const x of [-1.77,0,1.77]){
        const a=P(x,.64,z),b=P(x,0,z)
        if(!a||a[2]<.02)continue
        const w=H*.093/a[2]
        seg(a,b,w,'#211d1c');seg(a,b,w*.49,'#514842');seg(a,b,w*.14,'#a18f78')
        seg(P(x,.065,z),b,w*1.19,'#322822')
      }
    }
    const visiblePanels=rim.map((_,i)=>visible(i))
    for(let i=0;i<4;i++)if(!visiblePanels[i])wall(i,true)
    const pool=rect(0,h,0,1.99,1.16)
    if(pool.length>=3){
      const high=q.h>.69&&q.f>0
      area(pool,paint(pool[0],pool[2],high?['#b68a58','#e0b983','#efd3a2','#f5e2bf','#cfad84']:
        q.f>.001?['#733314','#be641e','#bc6620','#bf8047','#6c2d11']:['#735a4a','#dfb78f','#827060','#dabf9f','#776451']))
      c.save();c.clip()
      for(const [x,z,r,k] of specks){
        const p=P(x+.04*sin(k*12+q.t)+.04*q.x,h,z)
        if(!p||p[2]<.03||p[0]<-W||p[0]>W*2||p[1]<-H||p[1]>H*2)continue
        const radius=min(W*.52,r*H*1.26/p[2])
        if(q.f>.001&&k<q.h*q.h){
          c.globalAlpha=.68
          c.drawImage(foam,p[0]-radius,p[1]-radius*.31,2*radius,radius*.62)
        }else{
          c.globalAlpha=.24
          c.fillStyle=k<.45?'#fff3e66f':'#78401744'
          c.beginPath();c.ellipse(p[0],p[1],radius,radius*.038,.1*(k-.5),0,TAU);c.fill()
        }
      }
      c.restore()
    }
    // Far corner basket and curved feed.
    pipe(P(1.86,.92,-1.21),A)
    for(const x of [1.198,1.741])for(const z of [-.912,-.551])seg(P(x,h,z),P(x,.92,z),w*.31,'#574638')
    if(q.flowing)for(let i=0;i<12;i++){
      const x=1.18+.052*i
      seg(P(x,h,-.65),P(x,.92,-.65),w*q.flowing*.18,'#efbd58')
    }
    for(const x of [1.08,1.86])area(clip([[x,.919,-1.01],[x,.919,-.48],[x,1.063,-.48],[x,1.063,-1.01]]),'#837460',1)
    area(rect(1.47,1.053,-.742,.4,.26),'#776c57',2)
    area(rect(1.47,1.057,-.742,.375,.24),'#4a3721',.8)
    for(const z of [-1.01,-.48]){
      area(clip([[1.08,.919,z],[1.86,.919,z],[1.86,1.063,z],[1.08,1.063,z]]),'#a19178',1)
      for(let k=0;k<14;k++)seg(P(1.11+k*.055,.94,z),P(1.11+k*.055,1.041,z),w*.13,'#4a392a')
      seg(P(1.08,1.063,z),P(1.86,1.063,z),w*.19,'#fff4cd')
    }
    pipe(A,B);pipe(B,D)
    if(q.flowing)seg(D,P(1.46,1.061,-.74),w*q.flowing,'#efbd58')
    for(const x of [-mastX,mastX]){
      const a=P(x,tieY+.032,-1.15)
      if(!a||a[2]<.02)continue
      seg(a,P(x,.926,-1.15),H*.019/a[2],'#bb9058')
      const ps=[]
      for(const side of [-1,1])for(let i=0;i<=8;i++){
        const [a,b,d]=ribbonAt((side>0?8-i:i)/8,q,q.t,x<0?0:PI,side)
        ps.push([x+a,tieY+b,-1.15+d])
      }
      area(clip(ps),'#e95326')
    }
    for(let i=0;i<4;i++)if(visiblePanels[i])wall(i,false)
    if(q.s>0){
      for(let i=0;i<cloud.length;i++){
        const [x,z,seed]=cloud[i],room=i>=24
        const t=(seed+q.t*(room?.071:.224))%1
        const p=P(x+q.x*t*1.63+.14*sin(seed*14+q.t*2),h+(room?2.57:1.56)*t,z)
        if(!p||p[2]<.38)continue
        const r=H*.54*(.5+t+Number(room)*1.3)/p[2]
        if(p[0]<-r||p[0]>W+r||p[1]<-r||p[1]>H+r)continue
        c.globalAlpha=q.s*.36*sin(PI*t)*smooth(p[2]-.38)
        c.drawImage(veil,p[0]-r,p[1]-r,r*2,r*2)
      }
    }
    c.restore();return q.go
  }
  return {draw,dispose(){foam.width=foam.height=veil.width=veil.height=1}}
}
