import {Mesh, PlaneGeometry, PerspectiveCamera, Scene, ShaderMaterial, WebGLRenderer} from 'three'

// Trace the tapered outer wall and the inner volume in one pass. This avoids
// sorting nested transparent surfaces and needing a transmission render target.
const vertexShader = `
varying vec3 ray;
void main(){
  vec2 scale = vec2(projectionMatrix[0][0], projectionMatrix[1][1]);
  ray = vec3(position.xy / scale, -1.) * mat3(viewMatrix);
  gl_Position = vec4(position.xy, 0., 1.);
}`
const fragmentShader = `
varying vec3 ray;
uniform float level, time, tilt;
uniform vec3 absorption;

const float heel = .23;
const float height = 2.58;
const float slope = .103;
const vec3 light = vec3(1.,.91,.69);

float square(float x){ return x*x; }
float sat(float x){ return clamp(x,0.,1.); }
float band(float a, float b, float edge, float x){
  return smoothstep(a-edge,a+edge,x) - smoothstep(b-edge,b+edge,x);
}
float line(float x, float width){ return 1./(1.+square(x/width)); }
float noise(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
}

// Solve x² + z² = (radius + y * slope)² for the two wall crossings.
vec3 wall(vec3 d, float radius){
  vec3 o=cameraPosition;
  float r=radius+slope*o.y, k=slope*d.y;
  float a=dot(d.xz,d.xz)-k*k;
  float b=dot(d.xz,o.xz)-k*r;
  float c=dot(o.xz,o.xz)-r*r;
  float disc=b*b-a*c;
  vec2 cuts=(-b+vec2(-1.,1.)*sqrt(max(disc,0.)))/a;
  return vec3(cuts,disc);
}

// Elongated reflections from the mullioned window and a warm side lamp.
vec3 reflection(float x,float y){
  x+=.004*sin(y*18.+x*3.)+.003*cos(y*46.+x*9.);
  float pane=band(-.83,-.615,.015,x)+band(-.58,-.48,.013,x)*.64;
  float bars=1.-.85*band(1.81,1.87,.016,y+.16*x);
  float sky=bars*pane*(.045+.27*smoothstep(.89,2.62,y));
  float glow=.95*line(x+.815,.012)*smoothstep(.15,2.6,y)
             +.58*line(x-.79,.014)*band(.22,1.99,.46,y)
             +.17*line(x-.76,.044)+.43*line(x-.93,.008);
  float lamp=line(x-.39,.027)*line(y-2.32,.22);
  return (sky+.32*lamp)*vec3(.92,.96,1.)+light*glow;
}

// Very little foam on a cellar sample. Fine bubbles rise at different rates.
float beads(vec2 p){
  float col=floor(p.x);
  p.y-=time*(1.2+noise(vec2(col,2.))*.94);
  vec2 cell=floor(p);
  float n=noise(cell);
  vec2 offset=vec2(noise(cell+2.),noise(cell+5.));
  vec2 delta=fract(p)-.19-.62*offset;
  float r=length(delta);
  return smoothstep(.72,.99,n)*(1.-smoothstep(.03,.16,r));
}
vec3 sampleBeer(vec3 nearPoint,float distanceInBeer,vec3 surface){
  float r=.75+slope*surface.y;
  float edge=r-length(surface.xz);
  float x=nearPoint.x/(.75+slope*nearPoint.y);
  float y=sat((nearPoint.y-heel)/max(.001,surface.y-heel));
  float path=.68+.51*distanceInBeer+.52*y-.3*x*x+.44*x;
  vec3 c=exp(-absorption*path)*vec3(1.04,.99,.81);
  // A darker band beneath the surface, with a caustic at the heavy base.
  c*=1.-.2*y-.24*line(y-.993,.084)-.36*line(x-.648,.124);
  c+=vec3(1.,.68,.28)*line(y-.057,.058)*.26;
  c+=light*(.01+.18*line(x+.27,.28))*(1.-y);
  c+=vec3(1.,.94,.78)*beads(nearPoint.xy*vec2(10.,9.))*.5;
  c+=.043*(noise(gl_FragCoord.xy)-.5);
  vec3 top=exp(-absorption*.86)*vec3(.79,.71,.72);
  top+=light*(.08+.18*line(surface.x+.42,.26))+.11*surface.z;
  float film=noise(floor(surface.xz*66.));
  float lace=.042+.04*sin(surface.x*11.+surface.z*3.);
  top+=light*line(edge-.035,lace+.014)*(.09+.75*film);
  c=mix(c,top,smoothstep(-.036,.035,edge));
  c+=light*line(edge,.021)*(.37+.34*film);
  return c;
}

void main(){
  vec3 d=normalize(ray), o=cameraPosition;
  vec3 wallHit=wall(d,.81);
  vec3 front=o+wallHit.x*d, back=o+wallHit.y*d;
  vec3 foot=o-(o.y/d.y)*d;
  float floorR=length(foot.xz);
  float shadow=.8*exp(-square(floorR*.97)*1.57);
  float coverage=smoothstep(-.019,.019,wallHit.z)
    *smoothstep(-.012,.012,min(height-back.y,front.y));
  if(coverage<=0.){
    gl_FragColor=vec4(.046,.021,.012,shadow);
    return;
  }
  float x=front.x/(.81+slope*front.y);
  float y=front.y, side=abs(x);
  vec3 lip=o+((height-o.y)/d.y)*d;
  float rim=.81+slope*height-length(lip.xz);
  float opening=smoothstep(-.03,.032,rim);
  float base=1.-smoothstep(.16,.29,y);
  float thickness=.13+.6*base+.63*pow(side,6.);
  vec3 clear=vec3(.32,.24,.16)+vec3(.11,.13,.14)*side;
  clear+=vec3(.39,.42,.45)*line(x-.58,.13)*opening;
  vec3 rgb=clear*thickness;
  float alpha=thickness;

  // A tilted free surface settles back to horizontal after each pour.
  float full=smoothstep(0.,.032,level);
  vec3 inner=wall(d,.75);
  vec3 a=o+inner.x*d;
  float topT=(heel+level*2.15-o.y)/(d.y-d.x*tilt);
  vec3 surface=o+topT*d;
  float depth=min(inner.y,(heel-o.y)/d.y)-max(inner.x,topT);
  float liquid=full*smoothstep(-.017,.017,inner.z)*smoothstep(-.04,.04,depth);
  if(liquid>0.){
    vec3 beer=sampleBeer(a,depth,surface);
    rgb=mix(rgb,beer,liquid);
    alpha=mix(alpha,1.,liquid);
  }

  float glint=line(side-.976,.009)*.94+line(side-.94,.017)*.24;
  float facets=line(y-.048,.019)*(.3+.52*line(x+.41,.3))
      +line(y-.167,.01)*.45+line(floorR-.71,.027)*.42;
  vec3 shine=reflection(x,y)*(1.-opening)+light*glint+facets*vec3(.95,.9,.77);
  vec3 filtered=exp(-absorption*.91)*full;
  shine+=filtered*(base*.6*line(x+.23,.41)+line(y-.105,.031)*.44);
  shine+=filtered*line(side-.89,.041)*.32*step(y,heel+2.15*level);
  float roll=band(-.031,.064,.038,rim);
  float flash=line(lip.x+.69,.12)+line(lip.x-.54,.21);
  shine+=vec3(.98,.98,.91)*roll*(.21+.87*flash+.56*line(rim-.008,.019));
  float gleam=max(max(shine.x,shine.y),shine.z);
  alpha=clamp(alpha+gleam, .12,1.);
  rgb+=shine;
  gl_FragColor=vec4(rgb/alpha,mix(shadow,alpha,coverage));
}`

// One small offscreen renderer serves every visit to the bench. The canvas in
// the dialog can be replaced without allocating another WebGL context.
const width=216, height=268
let shared
function makeRenderer(){
  const canvas=document.createElement('canvas')
  const context=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:false,powerPreference:'low-power'})
  if(!context) return null
  const debug=context.getExtension('WEBGL_debug_renderer_info')
  const software=debug && /SwiftShader|llvmpipe/i.test(context.getParameter(debug.UNMASKED_RENDERER_WEBGL))
  const renderer=new WebGLRenderer({canvas,context,alpha:true,premultipliedAlpha:false})
  renderer.setSize(width,height,false)
  const camera=new PerspectiveCamera(19.45,width/height,.1,20)
  camera.position.set(0,4.12,9.25)
  camera.lookAt(0,1.26,0)
  const scene=new Scene()
  const uniforms={level:{value:0},tilt:{value:0},time:{value:0},absorption:{value:[0,0,0]}}
  const material=new ShaderMaterial({vertexShader,fragmentShader,uniforms,depthWrite:false,depthTest:false})
  const mesh=new Mesh(new PlaneGeometry(2,2),material)
  mesh.frustumCulled=false
  scene.add(mesh)
  return {software,draw(ctx,level,absorption,time,tilt){
    if(context.isContextLost())return drawFlat(ctx,level,absorption)
    uniforms.level.value=level
    uniforms.absorption.value=absorption
    uniforms.time.value=time
    uniforms.tilt.value=tilt
    renderer.render(scene,camera)
    ctx.drawImage(canvas,0,0)
  }}
}

function drawFlat(ctx,level,absorption){
  const tint=density=>'rgb('+absorption.map(a=>Math.round(246*Math.exp(-a*density))).join(',')+')'
  ctx.save()
  ctx.translate(width/2,0)
  const oval=(y,rh,rv,color)=>{
    ctx.beginPath()
    ctx.ellipse(0,y,rh,rv,0,0,2*Math.PI)
    ctx.fillStyle=color
    ctx.fill()
    ctx.stroke()
  }
  ctx.strokeStyle='#f7e4ba77'
  ctx.lineWidth=2
  oval(232,65,22,'#26150488')
  if(level>.001){
    const y=214-175*level, size=57+24*level
    ctx.beginPath()
    ctx.moveTo(-size,y)
    ctx.lineTo(-57,214)
    ctx.bezierCurveTo(-57,241,57,241,57,214)
    ctx.lineTo(size,y)
    const beer=ctx.createLinearGradient(-size,0,size,0)
    for(const [position,density] of [[0,.82],[.2,1.21],[.69,2.54],[1,1.13]])beer.addColorStop(position,tint(density))
    ctx.fillStyle=beer
    ctx.fill()
    oval(y,size,19-6*level,tint(.85))
  }
  ctx.strokeStyle='#fff4dbbb'
  ctx.beginPath()
  ctx.moveTo(-90,29)
  ctx.lineTo(-65,232)
  ctx.bezierCurveTo(-65,262,65,262,65,232)
  ctx.lineTo(90,29)
  const glass=ctx.createLinearGradient(-90,0,90,0)
  for(const [position,a] of [[0,.44],[.07,.1],[.15,.34],[.18,.035],[.76,.015],[.86,.32],[.88,.03],[1,.26]]){
    glass.addColorStop(position,'rgba(255,251,238,'+a+')')
  }
  ctx.fillStyle=glass
  ctx.fill()
  ctx.stroke()
  oval(29,90,14,'#ffedbc11')
  ctx.restore()
}

function tintFor(fruit,oak,red,plum){
  // Absorption is higher in green and blue for a cherry or raspberry lot.
  const wood=oak/100, bright=fruit/100, ruby=Math.sqrt(red), violet=Math.sqrt(plum)
  return [.048+.158*wood+.148*ruby+.21*violet,
    .53+.29*wood-.22*bright+1.79*ruby+.86*violet,
    1.68+.19*wood+.09*bright-.37*violet]
}

export function glass(canvas){
  if(shared===undefined)shared=makeRenderer()
  canvas.width=width
  canvas.height=height
  const ctx=canvas.getContext('2d')
  let frame, disposed=false, moving=false, started=0, last=0, goal=0
  let origin=0, level=0, tint, from, to
  function paint(now){
    const t=moving?Math.min(1,Math.max(0,(now-started)/520)):1
    const settle=1-(1-t)**3
    level=origin+(goal-origin)*settle
    tint=to.map((v,i)=>from[i]+(v-from[i])*settle)
    const tilt=Math.sin(t*10)*(1-t)**2*Math.sign(goal-origin)*.09
    ctx.clearRect(0,0,width,height)
    if(shared) shared.draw(ctx,level,tint,now/1000,tilt)
    else drawFlat(ctx,level,tint)
    last=now
    if(t<1 || (moving && goal && shared && !shared.software))frame=requestAnimationFrame(step)
  }
  function step(now){
    if(disposed || !canvas.isConnected)return
    const interval=now-started<520?32:62
    if(now-last<interval)frame=requestAnimationFrame(step)
    else paint(now)
  }
  function update({liters=0,fill,fruit=0,oak=0,red=0,plum=0,moving:animate=true}){
    if(disposed)return
    cancelAnimationFrame(frame)
    moving=animate && !shared?.software
    origin=level
    // The sample is a visual shorthand for the whole lot. Small draws remain
    // visible and even a full cellar's release leaves room above the meniscus.
    goal=fill??Math.sqrt(liters/(liters+100))
    to=liters || !tint ? tintFor(fruit,oak,red,plum) : tint
    from=origin && tint ? tint : to
    started=performance.now()
    paint(started)
  }
  return {update,dispose(){disposed=true;cancelAnimationFrame(frame)}}
}
