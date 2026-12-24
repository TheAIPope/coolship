// A working sample cock and a small tasting shelf. Measurements in the local
// frame are centimetres. Zero is the lower lip of the tap on the oak head.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const pi=Math.PI, v=(...a)=>new T.Vector3(...a), clamp=T.MathUtils.clamp
const turned=(profile,n=40)=>new T.LatheGeometry(profile.map(p=>new T.Vector2(...p)),n)
const brass=0xdfa857,edge=0xffce77,iron=0x705952
// Invert the volume of a truncated cone. A half glass is a little higher
// than half the fill height. Use the same measure for the engraved line.
export const sampleHeight=level=>(Math.cbrt(1+clamp(level,0,1)*1.36)-1)*51.2
function alloy(){
  // Painted cellar reflections are per fragment. No transmission pass,
  // cube camera or additional scene lights on the phone.
  return new T.ShaderMaterial({
    vertexColors:true,
    vertexShader:`
      varying vec3 N,V,K,P;
      void main(){
        K=color; P=position;
        N=normalMatrix*normal;
        vec4 p=modelViewMatrix*vec4(position,1.);
        V=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 N,V,K,P;
      float band(float x,float w){return w*w/(x*x+w*w);}
      float grain(vec3 p){
        vec3 a=fract(p*.1031);
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      void main(){
        vec3 n=normalize(N), view=normalize(V);
        vec3 r=reflect(-view,n);
        float edge=1.-max(dot(n,view),0.);
        float pits=grain(floor(16.*P))-.5;
        float dirt=.84+.057*sin(6.*P.y+sin(16.*P.x)+sin(3.*P.z+2.*P.x))+.13*pits;
        float y=r.y+.008*pits;
        float panes=band(r.x+.74,.25)*smoothstep(-.45,.35,y)*smoothstep(-.32,.22,r.z);
        float key=.33*band(y-.33,.22)+.57*band(y-.86,.21)+.48*band(y+.68,.075);
        float lamp=band(r.x-.81,.12)*band(y-.39,.32);
        float light=max(0.,.86*n.y-.41*n.x+.36*n.z);
        vec3 base=sqrt(K)*(.24+.52*light+.24*edge+key*.68)*dirt;
        vec3 gleam=mix(sqrt(K),vec3(1.),.55)*(.97*panes+.76*lamp+.24*band(y-.55,.038)+.22*band(y+.73,.027));
        float ao=.59+.41*smoothstep(-15.7,-9.,P.z);
        gl_FragColor=vec4((base+gleam*dirt)*ao,1.);
      }`
  })
}

// Keep the turnkey as a separate moving part, including in close-ups.
export function sampleCock(x,y){
  const root=new T.Group()
  root.position.set(x,y-.073,1.207)
  root.scale.setScalar(.01)
  const material=alloy(),parts=[]
  function add(g,tint,x,y,z){
    const attr=g.attributes.position
    const colors=new T.BufferAttribute(new Float32Array(attr.count*3),3)
    const t=new T.Color(tint)
    for(let i=0;i<attr.count;i++)colors.setXYZ(i,t.r,t.g,t.b)
    parts.push(g.setAttribute('color',colors).translate(x,y,z))
  }
  function finish(){
    const m=new T.Mesh(mergeGeometries(parts.splice(0)),material)
    // The soft contact wash is on the cask itself. The scene shadow map
    // is too coarse for a moving, 2 cm handle at this distance.
    root.add(m)
    return m
  }
  const pipe=(profile,color,n)=>add(turned(profile,n).rotateX(pi/2),color,0,7.3,0)
  pipe([[0,-17.4],[7.5,-17.4],[7.5,-16.1],[7.2,-15.9],[0,-15.9]],iron)
  pipe([[6,-16],[6,-14.9],[5.6,-14.6],[4.9,-14.6],[4.7,-14.2],[4.6,-13.6],[3.8,-12.5],[3.2,-9],[3,-7],[2.55,-.1],[0,1.15]],brass)
  pipe([[5.15,-13.8],[5.6,-13.4],[5.6,-11.8],[5.1,-11.5],[3.8,-11.5]],edge,6)
  for(const z of [-15.3,-10.6,-9.7,-1.94])pipe([[3.2,z-.5],[3.65,z-.38],[3.62,z+.2],[3.2,z+.4]],edge)
  add(turned([[0,3.3],[2,3.3],[2.2,3.7],[2.9,4.2],[3.16,10.3],[3.46,10.7],[3.46,11.8],[2.66,12],[2.6,13.3],[1.6,14],[0,14]]),brass,0,0,-6)
  add(turned([[1.4,.7],[1.42,0],[2.32,0],[2.58,.2],[2.58,.98],[2.15,1.37],[2.01,4.3],[2.9,5.9],[2.9,8.44],[2,9.38],[0,9.71]]),brass,0,0,0)
  add(turned([[1.48,.58],[1.5,.17],[0,.16]]),0x1b0c02,0,0,0)
  add(turned([[0,13.1],[1.56,13.31],[1.26,16.38],[0,16.39]]),iron,0,0,-6)
  finish()
  const half=[[0,1.38],[2.2,1.31],[4,.93],[7.6,1.24],[8,1.66],[8.5,1.7],[9,1.45],[9.29,.9],[9.43,0]]
  const grip=half.slice(1).reverse().map(([x,r])=>[r,-x]).concat(half.map(([x,r])=>[r,x]))
  add(turned(grip,28).rotateZ(pi/2),edge,0,0,0)
  add(turned([[0,-1.8],[2,-1.66],[2,1.03],[1.59,1.62],[0,1.64]],8),brass,0,0,0)
  add(new T.CylinderGeometry(.86,.84,.43,6),iron,0,1.74,0)
  const key=finish()
  key.position.set(0,17.17,-6)
  root.userData.key=key
  return root
}

const common=`
  varying vec3 N,V,P;
  varying float u;
  uniform float fill, time, swirl, pour, side;
  uniform vec3 hue;
  float band(float x,float w){return w*w/(x*x+w*w);}
  float noise(vec2 p){
    vec3 a=fract(vec3(p.xyx)*.1031);
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
`
const vertex=`
void main(){
  u=uv.y;
  P=position;
  N=normalMatrix*normal;
  MOTION
  vec4 p=modelViewMatrix*vec4(P,1.);
  V=-p.xyz;
  gl_Position=projectionMatrix*p;
}`
function material(uniforms,shader,motion='',transparent=false){
  return new T.ShaderMaterial({uniforms,transparent,depthWrite:!transparent,
    vertexShader:common+vertex.replace('MOTION',motion),fragmentShader:common+shader})
}
const shell=`
uniform float goal;
void main(){
  vec3 n=normalize(N), view=normalize(V);
  float x=n.x, f=1.-abs(dot(n,view));
  float base=1.-smoothstep(.6,2.55,P.y);
  float top=smoothstep(20.75,21.1,P.y);
  // Thick foot with two rings and a gently rolled rim.
  float rings=.51*band(P.y-.64,.22)+.48*band(P.y-1.91,.18)+.63*band(P.y-21.36,.19);
  float lintel=.32+.65*smoothstep(-.09,.16,abs(P.y-15.8)-.45);
  float window=(.44*band(x+.72,.052)+.24*band(x+.54,.079)+.19*band(x+.88,.067))*lintel;
  float warm=.35*band(x-.73,.048)+.48*band(x-.91,.027)+.21*band(x-.40,.083)*band(P.y-15.,3.);
  float angle=f*f*f;
  vec3 light=vec3(.83,.94,1.)*window+vec3(1.,.76,.46)*warm;
  light+=vec3(1.,.95,.81)*(rings*(.33+band(x-.38,.17)+band(x+.58,.14))+.35*angle+.07*top);
  light+=vec3(.64,.34,.12)*base*min(1.,fill*.14)*band(x+.11,.43);
  // A short etched measure, just on the front wall of the glass.
  float dx=abs(x-.28);
  float dy=abs(P.y-goal);
  float tick=(1.-smoothstep(.30,.34,dx))*band(dy,.092)+band(dx-.32,.018)*band(dy,.39);
  light+=vec3(.77,.72,.56)*tick*step(.6,n.z)*step(u,.5);
  float rim=.43*smoothstep(.78,.97,abs(x));
  float a=clamp(.058+.33*base+rim+.41*angle+max(light.r,light.b),0.,1.);
  gl_FragColor=vec4((vec3(.17,.14,.13)*a+light)/a,a);
}`
const liquorVertex=`
  float t=P.y;
  float dist=length(P.xz*7.);
  P.y=t*fill+swirl*(P.x*1.34+P.z*.55)*t;
  P.y+=.13*pour*t*sin(dist*4.-time*25.);
  P.xz*=5.53+.108*P.y;
`
const liquor=`
void main(){
  vec3 n=normalize(N),view=normalize(V);
  float x=n.x;
  float depth=max(dot(n,view),0.);
  float scatter=.77+.62*depth+.52*u+.53*x;
  vec3 c=exp(-hue*scatter)*vec3(1.,1.,.84);
  c*=1.-.39*band(x-.67,.21)-.23*band(u-.98,.059);
  c+=vec3(.99,.61,.20)*(.26*band(u-.025,.058)+.21*band(x+.82,.09));
  c+=vec3(1.,.83,.51)*(.35*band(x+.31,.23))*(1.-u);
  vec2 p=vec2(x*12.,P.y*1.36-time*2.9);
  p.x+=.18*sin(p.y*.66);
  p.y+=noise(vec2(floor(p.x),.17))*5.;
  vec2 delta=fract(p)-.5;
  float bead=smoothstep(.77,1.,noise(floor(p)))*band(length(delta),.115);
  c+=vec3(.75,.65,.46)*bead*.7;
  if(u>.997){
    float rad=length(P.xz);
    float edge=5.53+.108*P.y-rad;
    float impact=length(P.xz-vec2(side*2.5,0.));
    float foam=noise(floor(P.xz*6.));
    float crest=sin(impact*4.-time*25.)*(.42+.58*foam);
    vec3 head=exp(-hue*.68)*vec3(1.,.93,1.);
    head+=vec3(.98,.91,.76)*(.23*band(P.x+4.,.97)+.14*crest*pour);
    float froth=.93*band(edge-.16,.22+.41*foam)+pour*band(impact,2.42)*(.39+foam*.72);
    froth+=.18*band(edge-1.12,.6)*smoothstep(.65,.97,foam);
    c=mix(head,vec3(1.,.96,.82)*(.91+.15*foam),min(froth,1.));
  }
  gl_FragColor=vec4(c+.031*(noise(gl_FragCoord.xy)-.5),1.);
}`
const streamVertex=`
  float h=max(.1,29.55-fill);
  float y=(1.-u)*h;
  float dt=(sqrt(88.*88.+1962.*y)-88.)/981.;
  float r=1.09*sqrt(pour/(1.+11.*dt));
  P.xz*=r*(.99+.04*sin(time*61.-dt*61.));
  P.x+=.072*sin(time*41.-dt*41.)+side*(5.5-21.*dt);
  P.y=-y;
`
const stream=`
void main(){
  float x=normalize(N).x;
  float a=.42*band(x-.51,.14)+.72*band(x+.68,.15);
  vec3 beer=exp(-hue*(1.+.41*x+.095*sin(1.8*P.y+time*56.)));
  gl_FragColor=vec4(beer+vec3(1.,.93,.78)*a,1.);
}`

// Keep the side wall and the top separate at their shared edge so the beer
// and foam have distinct shading. Radial rings carry the surface ripples.
function volume(){
  const wall=new T.CylinderGeometry(1,1,1,56,4,true).translate(0,.5,0)
  const top=new T.RingGeometry(0,1,56,14).rotateX(-pi/2).translate(0,1,0)
  for(let i=0;i<top.attributes.uv.count;i++)top.attributes.uv.setY(i,1)
  return mergeGeometries([wall,top])
}

// One overhead draw for the droplets thrown off the small impact zone.
// The jet and the droplets follow the same speed and gravity in cm / s.
function droplets(uniforms){
  const geom=Array.from({length:15},(_,n)=>{
    const g=new T.SphereGeometry(.052+.11*(n*.677%1),5,4)
    for(let i=0;i<g.attributes.uv.count;i++)g.attributes.uv.setY(i,n)
    return g
  })
  const spray=new T.Mesh(mergeGeometries(geom),material(uniforms,`
    void main(){
      float flash=max(0.,dot(normalize(N),normalize(vec3(-.7,.5,.6))));
      gl_FragColor=vec4(1.,.63+.37*flash,.18+.82*flash,1.);
    }`,`
    float speed=42.+29.*fract(u*.628);
    float age=fract(time*490.5/speed+u*.41)*speed/490.5;
    float fall=(sqrt(88.*88.+1962.*(29.14-fill))-88.)/981.;
    vec2 launch=vec2(side*(5.5-21.*fall),0.);
    P.xz+=launch+(1.+age*17.)*vec2(cos(u*2.4),sin(u*2.4));
    P.y+=fill-29.14+speed*age-490.5*age*age;
  `))
  spray.frustumCulled=false
  return spray
}

// A salt-glazed measuring jug with a loop handle and an underglaze
// number. The two jugs have distinct painted bands and handles.
function stoneware(){
  const body=turned([[0,-21],[4.32,-21],[5.27,-20.55],[5.41,-20],[5.23,-19.5],
    [5.81,-18.6],[6.4,-15],[6.6,-11],[6.36,-8.2],[5.89,-6.7],[4.59,-5.22],
    [2.39,-4.19],[2.07,-3.3],[2.05,-1.3],[2.49,-1.05],[2.49,-.27],
    [2.18,0],[1.84,-.25],[1.78,-1.15],[1.78,-3.92],[0,-5.3]],44)
  const handle=new T.TubeGeometry(new T.CatmullRomCurve3([
    v(1.68,-3.2,0),v(6,-3.6,0),v(8.52,-6.1,0),v(8.65,-9.49,0),v(6.07,-13,0)
  ]),24,.68,9)
  const glaze=new T.MeshPhongMaterial({color:0xf5ddb1,specular:0xb6a692,shininess:39})
  const bodyMesh=new T.Mesh(mergeGeometries([body,handle]),glaze)
  // Wrap the slip-painted bands around the jar in cylindrical coordinates.
  const {position:p,uv}=bodyMesh.geometry.attributes
  for(let i=0;i<p.count;i++){
    uv.setXY(i,.5+Math.atan2(p.getX(i),p.getZ(i))/(2*pi),(p.getY(i)+21)/21)
  }
  const marks=[1,3].map(id=>{
    const canvas=document.createElement('canvas')
    canvas.width=512;canvas.height=256
    const c=canvas.getContext('2d')
    c.fillStyle='#f2e7d3';c.fillRect(0,0,512,256)
    c.fillStyle=id===1?'#214062':'#732819'
    for(const [y,d] of [[0,16],[34,2],[60,6],[70,3],[199,2],[206,8],[242,12]])c.fillRect(0,y,512,d)
    c.font='600 78px Georgia,serif';c.textAlign='center'
    if(id===1){c.translate(512,0);c.scale(-1,1)}
    c.fillText('0'+id,256,161)
    for(let i=0;i<2400;i++){
      c.fillStyle=i%3?'#6b453933':'#fff4dea0'
      c.fillRect((i*103.7)%512,(i*i*19.125)%256,1+(i%4===0),1)
    }
    const tex=new T.CanvasTexture(canvas)
    tex.colorSpace=T.SRGBColorSpace
    return tex
  })
  return {bodyMesh,tip(side,t){
    bodyMesh.visible=!!side&&t>0&&t<1
    if(!bodyMesh.visible)return
    glaze.map=marks[side<0?0:1]
    const a=clamp(Math.min(t,1-t)/.2,0,1)
    const rest=1-a*a*(3-2*a)
    const angle=1.47+.54*clamp((t-.2)/.6,0,1)
    // Pivot around the lower lip so the stream never loses contact.
    const z=angle*(1-rest)
    bodyMesh.position.set(side*(5.5+2*Math.cos(z)+rest*42),2*Math.sin(z)-rest*56,0)
    bodyMesh.rotation.set(0,0,side*z)
    bodyMesh.scale.x=side
  }}
}

// A separate glass for a reference pour needs its own liquor and reflections,
// but no second tap, stream, mixing jug or camera.
export function restingGlass(root,wood,withShelf=true){
  const glass=new T.Group()
  root.add(glass)
  glass.position.set(0,-31,0)
  const uniforms={time:{value:0},pour:{value:0},fill:{value:0},swirl:{value:0},side:{value:0},hue:{value:new T.Vector3()},
    goal:{value:1.86+sampleHeight(.5)}}
  function add(group,geometry,m,x=0,y=0,z=0){
    const obj=new T.Mesh(geometry,m)
    obj.position.set(x,y,z)
    group.add(obj)
    return obj
  }
  const cup=add(glass,turned([[0,.04],[5.88,.04],[6.13,.21],[6.22,.55],[6.24,1.95],[8.32,21.14],
    [8.27,21.42],[8.11,21.56],[7.94,21.42],[7.92,21.14],[5.51,1.87],[0,1.86]],56),material(uniforms,shell,'',true))
  cup.material.side=T.DoubleSide
  cup.renderOrder=4
  const beer=add(glass,volume(),material(uniforms,liquor,liquorVertex),0,1.86)
  beer.frustumCulled=false

  // A real rest under the glass keeps the sample grounded as the camera
  // shifts. A soft contact shadow lies beneath the thick foot.
  if(withShelf)add(root,new RoundedBoxGeometry(39,3.7,30,2,.56),new T.MeshLambertMaterial({map:wood,color:0x9c6848}),0,-32.85,-.36)
  const shade=add(root,new T.PlaneGeometry(32,25).rotateX(-pi/2),material(uniforms,`
    void main(){
      float r=length(P.xz);
      vec3 color=vec3(.047,.014,.009)+vec3(1.,.47,.11)*band(r-7.2,.75)*.58*smoothstep(0.,7.,P.z)*fill*.05;
      gl_FragColor=vec4(color,.77*(1.-smoothstep(5.9,11.4,r)));
    }`,'',true),0,-30.95,0)
  shade.renderOrder=1
  function setLiquid(level,fruit=36,oak=29){
    beer.visible=level>.001
    uniforms.fill.value=sampleHeight(level)
    uniforms.hue.value.set(.055+oak*.0021, .78+oak*.0057-fruit*.007,2.37+oak*.004)
  }
  return {glass,shade,uniforms,setLiquid}
}

export function sampleFlow(uniforms){
  const jet=new T.Mesh(new T.CylinderGeometry(1,1,1,12,24,true),material(uniforms,stream,streamVertex))
  jet.frustumCulled=false
  return {jet,spray:droplets(uniforms)}
}

export function tastingSet(tap,wood){
  const root=new T.Group()
  tap.add(root)
  const {glass,shade,uniforms,setLiquid}=restingGlass(root,wood)
  const {jet,spray}=sampleFlow(uniforms)
  const jug=stoneware()
  root.add(jet,jug.bodyMesh,spray)
  const cam=new T.PerspectiveCamera()
  const eye=v(-.305,.28,1).normalize()
  const target=v(0,-6.85,-1.8).multiplyScalar(.01).add(tap.position)
  const lens=v().copy(target).addScaledVector(eye,1.22)
  const tapPoint=v(0,17.17,-6).multiplyScalar(.01).add(tap.position)
  const glassPoint=v(0,-19.6,0).multiplyScalar(.01).add(tap.position)
  let points,space,shift,active=false
  function frame(top,bottom,a){
    const span=Math.max(.08,Math.min(bottom-top,a*1.48))
    if(points&&span===space&&cam.aspect===a&&shift===top+bottom-1)return
    space=span
    shift=top+bottom-1
    const fov=360/pi*Math.atan(.586/(2*1.22*space))
    cam.position.copy(lens)
    cam.lookAt(target)
    cam.fov=fov
    cam.aspect=a
    cam.updateProjectionMatrix()
    cam.projectionMatrix.elements[9]=shift
    cam.updateMatrixWorld()
    const project=p=>{
      const q=p.clone().project(cam)
      return [(1+q.x)/2,(1-q.y)/2]
    }
    points={tap:project(tapPoint),glass:project(glassPoint)}
  }
  function set(opts,a){
    root.visible=active=!!opts
    if(!opts){tap.userData.key.rotation.y=0;points=null;return}
    const {top,bottom,flow=0,level=0,swirl=0,fruit,oak,mixer=0,mixTime=0}=opts
    frame(top,bottom,a)
    const side=mixer===1?-1:mixer===3?1:0
    const t=clamp(mixTime,0,1)
    jug.tip(side,t)
    tap.userData.key.rotation.y=clamp(flow,0,1)*1.45
    const run=side?clamp(Math.min(t-.2,.8-t)*24,0,1):clamp(flow,0,1)
    const fullness=clamp(level,0,1)
    setLiquid(fullness,fruit,oak)
    uniforms.pour.value=run
    uniforms.side.value=side
    uniforms.swirl.value=clamp(swirl,-1,1)*Math.min(1,fullness*4)
    // Move the foot beneath the liquid as the drinker swirls, then let
    // the meniscus catch up. The cup stays still while accepting a pour.
    const orbit=side||run ? 0 : uniforms.swirl.value
    glass.position.x=shade.position.x=orbit*1.32
    glass.position.z=shade.position.z=orbit*orbit*.74
    glass.rotation.y=orbit*.18
    jet.visible=run>.001
    spray.visible=run>.28&&fullness>.02
  }
  return {set,hue:uniforms.hue.value,get points(){return points},get active(){return active},get shift(){return shift},
    camera(pos,dest){
      pos.copy(lens);dest.copy(target)
      uniforms.time.value=(performance.now()%60000)/1000
      return cam.fov
    }}
}
