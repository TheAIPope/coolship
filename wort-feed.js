import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

import {pan,peakRate} from './pan-volume.js'

const PI=Math.PI
// The first quarter turn takes up the slack in the handwheel. From there
// the existing valve ramp takes over, reaching the very same open stop.
export const valveAngle=(flow,slack=0)=>.15+PI*(2.7*flow+.5*slack*(1-flow))
const v=(...a)=>new T.Vector3(...a)
const outlet=[1.706,1.315,2.814]
const basketX=1.54, basketZ=2.68, basketBottom=1.028
const panHit=[pan.x,pan.z]
const width=1.124,depth=.91,basketTop=1.269
const bottom=pan.floor, top=bottom+pan.depth
const bore=.076,gravity=9.81,slope=.425
const speed=peakRate/(PI*bore*bore)

// The rising main comes through the floor in front of the pan. Its swept
// elbows and pipework share the attic's existing copper and brass batches.
function riser({scene,copper,iron,add,rod,spin,field}){
  const x=2.07,z=3.403, radius=.062, bend=.133, h=1.352
  const bronze=0xa56931, worn=0x87663d, pipe=0xc0967c, black=0x423933
  // Reuse the loft's curling cloud noise as the rubbed, tarnished patches
  // under the polished lip. This adds no texture downloads.
  const brass=new T.MeshPhongMaterial({vertexColors:true,specular:0x72553c,shininess:42})
  brass.customProgramCacheKey=()=> 'worn-brass'
  brass.onBeforeCompile=s=>{
    s.uniforms.ageMap=field
    s.vertexShader='varying vec3 casting;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      casting=position;
    `)
    s.fragmentShader='varying vec3 casting; uniform sampler2D ageMap;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 st=casting.xy+casting.z*vec2(.58,-.75);
      float wear=texture2D(ageMap,st*2.28).r;
      float scratches=texture2D(ageMap,st*vec2(24.,12.)).r;
      diffuseColor.rgb*=.45+.65*wear+.56*scratches;
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.043,.091,.067),smoothstep(.63,.92,wear-.16*scratches));
    `)
  }
  const direction=v(outlet[0]-x,0,outlet[2]-z).normalize()
  const up=v(0,1,0),start=v(x,h,z)
  const along=(a,dir,k)=>a.clone().addScaledVector(dir,k)
  function collar(p,axis,r,len,tint=bronze,mat=brass){
    rod(mat,tint,along(p,axis,-len/2).toArray(),along(p,axis,len/2).toArray(),r,24)
  }
  function elbow(p,tangent){
    const g=new T.TorusGeometry(bend,radius+.007,18,15,PI*.5)
    g.applyMatrix4(new T.Matrix4().makeBasis(tangent,up,tangent.clone().cross(up)))
    add(g.translate(...along(along(p,tangent,-bend),up,-bend).toArray()),brass,0x924a29)
  }
  rod(copper,pipe,[x,0,z],[x,h-bend,z],radius,24)
  elbow(start,direction.clone().negate())
  const run=d=>along(start,direction,d)
  rod(copper,pipe,run(bend).toArray(),run(.56).toArray(),radius,24)
  for(const y of [.165,.642,1.198])collar(v(x,y,z),up,.081,.054)
  for(const y of [.195,.674,1.164])collar(v(x,y,z),up,.074,.012,black,iron)
  for(const [d,r,w,col] of [[.157,.078,.041,bronze],[.278,.076,.021,black],[.336,.095,.081,worn],
    [.398,.089,.04,black],[.441,.108,.029,bronze],[.49,.096,.062,worn]]){
    collar(run(d),direction,r,w,col)
  }
  // Short cast elbow flaring into a broad downward-facing chute.
  const q=new T.Quaternion().setFromUnitVectors(v(0,1,0),direction)
  for(let j=0;j<6;j++){
    const a=j*PI/3
    const p=v(.099*Math.sin(a),0,.099*Math.cos(a)).applyQuaternion(q).add(run(.453))
    rod(iron,black,along(p,direction,-.027).toArray(),along(p,direction,.026).toArray(),.012,6)
  }
  const lip=new T.TubeGeometry(new T.QuadraticBezierCurve3(run(.508),run(.604),v(...outlet)),10,.085,32,false)
  add(lip,brass,bronze)
  const mouthDir=direction.clone().addScaledVector(up,-.425).normalize()
  const mouth=v(...outlet)
  collar(mouth,mouthDir,.079,.012,0x20120e,iron)
  const ring=new T.TorusGeometry(.081,.008,8,32)
  ring.applyQuaternion(new T.Quaternion().setFromUnitVectors(v(0,0,1),mouthDir))
  add(ring.translate(...outlet),brass,worn)
  spin(iron,black,x,0,z,[[.188,0],[.188,.031],[.12,.045],[.09,.15],[.087,.18]])
  for(let i=0;i<8;i++){
    const phase=2*PI*i/8
    const dx=Math.sin(phase),dz=Math.cos(phase)
    collar(v(x+.151*dx,.041,z+.151*dz),up,.016,.028,worn)
    rod(iron,black,[x+.118*dx,.748,z+.118*dz],[x+.118*dx,.82,z+.118*dz],.012,6)
  }
  for(const y of [.77,.80])collar(v(x,y,z),up,.142,.026,worn)
  collar(v(x,.785,z),up,.141,.006,black,iron)
  spin(brass,bronze,x,.815,z,[[.095,0],[.095,.035],[.131,.102],[.129,.18],[.098,.253],[.098,.303],[.076,.332]])
  const forward=v(-.865,0,.502).normalize(), hub=v(x,.98,z)
  for(const [distance,r,len] of [[.1,.064,.16],[.162,.078,.03],[.19,.022,.066]])
    collar(along(hub,forward,distance),forward,r,len)
  // A single movable mesh for the painted handwheel, crank and spindle.
  const parts=[]
  function part(g,tint){
    const a=g.index?g.toNonIndexed():g
    const data=new Float32Array(a.attributes.position.count*3)
    const col=new T.Color(tint)
    for(let i=0;i<data.length;i+=3)col.toArray(data,i)
    a.setAttribute('color',new T.BufferAttribute(data,3))
    parts.push(a)
  }
  part(new T.TorusGeometry(.169,.018,10,44),0x7c1910)
  for(let i=0;i<6;i++){
    const t=i*PI/3
    part(new T.CylinderGeometry(.009,.015,.17,8).translate(0,.085,0).rotateZ(t),0x691c10)
    part(new T.TorusGeometry(.169,.0186,10,2,.04).rotateZ(t*.93+.44),0x756149)
  }
  part(new T.CylinderGeometry(.042,.053,.041,24).rotateX(PI/2),black)
  part(new T.CylinderGeometry(.028,.028,.021,6).rotateX(PI/2).translate(0,0,.029),0xe29849)
  part(new T.CylinderGeometry(.012,.012,.014,16).rotateX(PI/2).translate(0,0,.045),0x5d5141)
  part(new T.CylinderGeometry(.018,.024,.054,16).rotateX(PI/2).translate(0,.169,.029),worn)
  const wheel=new T.Mesh(mergeGeometries(parts),brass)
  wheel.scale.setScalar(.87)
  wheel.position.copy(along(hub,forward,.206))
  wheel.rotation.order='YXZ'
  wheel.rotation.y=Math.atan2(forward.x,forward.z)
  scene.add(wheel)
  return wheel
}

// The pierced sheet is opaque where there is metal. Light, droplets and
// the back face of the basket can all be seen through the punched holes.
function strainer({add,rod,iron,brass},field) {
  const tinned=0x817e72, ironEdge=0x685741
  const plate=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x4b433f,shininess:24})
  const n=256
  const c=document.createElement('canvas')
  c.width=c.height=n
  const ink=c.getContext('2d')
  ink.fillStyle='#e6e2dc';ink.fillRect(0,0,n,n)
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const x=i*32+12+(j%2)*8,y=j*32+16
    ink.beginPath();ink.arc(x,y,9.8,0,PI*2)
    const gradient=ink.createLinearGradient(x,y-9,x,y+9)
    gradient.addColorStop(0,'#483b37')
    gradient.addColorStop(1,'#c9bda4')
    ink.fillStyle=gradient;ink.fill()
    ink.beginPath()
    ink.arc(x,y,7.5,0,PI*2)
    ink.globalCompositeOperation='destination-out'
    ink.fillStyle='black';ink.fill()
    ink.globalCompositeOperation='source-over'
  }
  const tex=new T.CanvasTexture(c)
  tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=4
  plate.map=tex
  plate.alphaTest=.41
  plate.alphaToCoverage=true
  plate.onBeforeCompile=s=>{
    s.uniforms.ageMap=field
    s.fragmentShader='uniform sampler2D ageMap;\n'+s.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      float old=texture2D(ageMap,vMapUv*.39).r;
      diffuseColor.rgb*=(.49+.8*old);
    `)
  }
  const h=basketTop-basketBottom
  function panel(x,z,w,d,yaw,floor=false){
    const g=new T.PlaneGeometry(w,d)
    const uv=g.attributes.uv
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,uv.getX(i)*Math.round(w/.128),uv.getY(i)*Math.round(d/.122))
    }
    g.rotateX(floor?-PI/2:0).rotateY(yaw)
    add(g.translate(x,floor?basketBottom:basketBottom+h/2,z),plate,tinned)
  }
  const X=basketX,Z=basketZ,W=width/2,D=depth/2
  const bar=(x,y,z,w,h,d,mat=iron,col=tinned)=>add(new T.BoxGeometry(w,h,d).translate(x,y,z),mat,col)
  panel(X,Z,width,depth,0,true)
  for(const s of [-1,1]){
    panel(X,Z+s*D,width,h,0)
    panel(X+s*W,Z,depth,h,PI/2)
    for(const y of [basketTop,basketBottom]){
      bar(X,y,Z+s*D,width+.024,.026,.024)
      bar(X+s*W,y,Z,.024,.026,depth+.024)
      if(y===basketTop){
        rod(brass,ironEdge,[X-W,y+.016,Z+s*D],[X+W,y+.016,Z+s*D],.009)
        rod(brass,ironEdge,[X+s*W,y+.016,Z-D],[X+s*W,y+.016,Z+D],.009)
      }
    }
    // Two loop handles set on the narrow ends, clear of the feed line.
    for(const k of [-1,1]){
      const x=X+s*W,z=Z+k*D
      bar(x,basketTop-h/2,z,.032,h,.032)
      for(const y of [basketBottom+.03,basketTop-.03])
        add(new T.IcosahedronGeometry(.011,1).translate(x-.012,y,z+.013),brass,0xb7925c)
    }
    const handle=new T.TorusGeometry(.055,.009,8,20,PI).rotateY(PI/2)
    add(handle.translate(X+s*W,basketTop+.013,Z-.194),brass,0xab924e)
    // Two slender feet on the inner side. The others are rim hooks.
    const x=X-W+.036,z=Z+s*(D-.032)
    rod(iron,tinned,[x,bottom,z],[x,basketBottom,z],.014)
    rod(iron,ironEdge,[x,bottom-.004,z],[x,bottom+.016,z],.031)
    // Flat straps folded back over the two adjoining rims.
    bar(X+s*.331,1.218,Z+D,.04,.131,.015)
    bar(X+s*.331,1.201,3.203,.04,.013,.168)
    bar(X+s*.331,1.165,3.28,.04,.076,.013)
    bar(X+W,1.218,Z+s*.283,.015,.131,.04)
    bar(2.19,1.201,Z+s*.283,.185,.013,.04)
    bar(2.28,1.165,Z+s*.283,.013,.076,.04)
  }
}

// The screened wort fans through the side perforations and drips under
// the floor. Each filament shares one draw call and curves toward gravity.
function drips(scene,clock,level,impact,pool,cover,hit){
  const lines=[]
  function thread(x,y,z,dx,dz,id){
    const g=new T.CylinderGeometry(1,1,1,5,7,true)
    const p=g.attributes.position
    g.setAttribute('source',new T.Float32BufferAttribute(new Float32Array(p.count*3),3))
    g.setAttribute('arc',new T.Float32BufferAttribute(new Float32Array(p.count*3),3))
    for(let j=0;j<p.count;j++){
      g.attributes.source.setXYZ(j,x,y,z)
      g.attributes.arc.setXYZ(j,dx,dz,id)
    }
    lines.push(g)
  }
  for(let i=0;i<22;i++){
    const d=(i+.5)/22-.5
    thread(basketX-width/2,basketBottom+.008+(i%3)*.008,basketZ+depth*d,-.087,0,i)
    thread(basketX+width*d,basketBottom+.009+(i%2)*.010,basketZ-depth/2,0,-.096,22+i)
    thread(basketX+width*d*.82,basketBottom,basketZ+.28*Math.sin(i*9),-.11,-.08,44+i)
    thread(basketX+width*d*.78,basketBottom,basketZ+.26*Math.sin(i*5),-.083,-.05,66+i)
  }
  const shader=new T.ShaderMaterial({
    uniforms:{clock,level,impact,pool,cover,hit},
    vertexShader:`
      uniform float clock,level,impact,pool,cover;
      uniform vec2 hit;
      attribute vec3 source,arc;
      varying float flash,froth;
      void main(){
        float t=1.-uv.y;
        float seed=arc.z*39.419;
        // Only wet holes release wort, first under the thin stream and
        // finally through the perforations along the sides of the screen.
        float reach=length(source.xz-vec2(${basketX},${basketZ})-hit);
        if(source.y>pool||reach>cover+.086||source.y<=level){
          gl_Position=vec4(2.,2.,2.,1.);
          return;
        }
        float drop=source.y-level;
        float variance=sin(seed+clock*9.-t*2.3);
        float head=max(.001,drop);
        vec3 p=source;
        p.y-=head*t*t;
        p.xz+=arc.xy*t*sqrt(head*3.)*(.83+.19*sin(seed)+.05*variance)*sqrt(impact);
        p.xz+=t*.011*vec2(variance,sin(clock*17.+seed-t*3.));
        froth=smoothstep(.77+.12*variance,1.,t);
        // A faster falling thread narrows. Its width scales with the
        // square root of the outflow, not the height of the pan.
        float size=mix(.009,.015,step(44.,arc.z))*(1.+.32*variance+.23*sin(seed)+.82*froth)
          *sqrt(impact)*inversesqrt(1.+2.3*t);
        p.xz+=position.xz*size;
        flash=.48+.34*sin(seed+clock*19.-9.*t)+.19*normal.x;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying float flash,froth;
      void main(){
        vec3 gold=mix(vec3(.055,.009,.001),vec3(.62,.233,.038),flash);
        gold+=vec3(.86,.78,.61)*smoothstep(.79,1.,flash);
        gl_FragColor=vec4(mix(gold,vec3(.84,.59,.32),froth),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const rain=new T.Mesh(mergeGeometries(lines),shader)
  rain.frustumCulled=false
  scene.add(rain)
  return rain
}

// A variable-radius jet. Distance fallen is quadratic in time. Its
// cross-section decreases as the stream accelerates toward the liquid.
function cascade(scene,field,clock){
  const flow={value:0}, lead={value:0}, trail={value:0}, level={value:top}
  const travel={value:new T.Vector2()},fall={value:new T.Vector2()}
  const material=new T.ShaderMaterial({
    uniforms:{field,clock,flow,lead,trail,level,travel,fall},
    vertexShader:`
      varying vec3 point,n;
      varying vec2 coord;
      uniform float flow,lead,trail,clock,level;
      uniform vec2 travel,fall;
      void main(){
        float t=mix(trail,lead,1.-uv.y);
        // fall.x is the downward velocity times flight time, fall.y
        // is half g times flight time squared. The stream crosses the
        // pool at t=1 without stretching as the pool level changes.
        float drop=(fall.x+fall.y*t)*t;
        float slope=(fall.x+2.*fall.y*t)/max(.001,length(travel));
        float speedRatio=sqrt((1.+slope*slope)/(1.+.425*.425));
        float r=${bore}*sqrt(flow/((.5+.5*sqrt(flow))*speedRatio));
        vec3 p=position;
        float spin=25.13274*uv.x+clock*6.-t*3.;
        float beads=sin(t*15.-clock*42.);
        p.xz*=r*(1.+t*(.09*sin(spin)+(.18-.12*flow)*beads));
        p.x+=.004*t*sin(14.*clock-t*6.);
        p.z+=.004*t*sin(18.*clock-t*7.);
        // Turn the cross section with the short curved path, keeping
        // the stream in contact with the mouth even at shallow angles.
        vec2 axis=vec2(-.5547,-.832);
        float parallel=dot(axis,p.xz);
        float tilt=inversesqrt(1.+slope*slope);
        p.xz+=axis*(slope*tilt-1.)*parallel;
        p.y=-drop+parallel*tilt;
        p.xz+=travel*t;
        // Initially the trickle runs off the bottom edge of the chute.
        vec2 lip=vec2(-.026,-.059)*(1.-sqrt(flow));
        p.xz+=axis*lip.x;
        p.y+=lip.y;
        coord=vec2(uv.x,t-clock*2.1);
        point=(modelMatrix*vec4(p,1.)).xyz;
        float along=dot(axis,normal.xz);
        n=vec3(normal.x,along*tilt,normal.z);
        n.xz+=axis*(slope*tilt-1.)*along;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec3 point,n;
      varying vec2 coord;
      uniform sampler2D field;
      void main(){
        vec3 eye=normalize(cameraPosition-point);
        vec3 flecks=texture2D(field,coord*vec2(4.,1.1)).rgb;
        float fold=texture2D(field,coord*vec2(2.,.18)).g;
        vec3 norm=normalize(n+vec3(fold-.5,flecks.b-.5,flecks.g-.5)*.57);
        float rim=1.-max(0.,dot(norm,eye));
        vec3 reflected=reflect(-eye,norm);
        float stripe=dot(reflected,normalize(vec3(-.75,.7,.3)));
        vec3 color=mix(vec3(.093,.019,.002),vec3(.84,.37,.037),fold);
        color*=.51+.75*flecks.r;
        color+=vec3(.21,.18,.11)*pow(rim,3.);
        color+=vec3(.59,.71,.83)*smoothstep(.84,.99,abs(reflected.x));
        color+=vec3(1.5,1.1,.57)*pow(max(0.,stripe),14.)*(.6+flecks.r);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const jet=new T.Mesh(new T.CylinderGeometry(1,1,1,18,30,true),material)
  jet.position.set(...outlet)
  scene.add(jet)
  return {jet,flow,lead,trail,level,travel,fall}
}

export function feed(options,field,clock){
  const wheel=riser({...options,field})
  strainer(options,field)
  const {jet,flow,lead,trail,level:pool,travel,fall}=cascade(options.scene,field,clock)
  const fill={value:1},impact={value:0},level={value:top}
  const runoff={value:0},reach={value:0}
  const uniforms={fill,impact,level,runoff,reach,spout:{value:new T.Vector2(...panHit)}}
  const hit={value:new T.Vector2()}
  const cover={value:0}
  const rain=drips(options.scene,clock,level,runoff,pool,cover,hit)
  const head=new T.Mesh(new T.PlaneGeometry(width-.004,depth-.004).rotateX(-PI/2),
    new T.ShaderMaterial({
      uniforms:{clock,impact,cover,field,hit},
      transparent:true,depthWrite:false,
      vertexShader:`
        varying vec2 u;
        void main(){
          u=position.xz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform float clock,impact,cover;
        uniform vec2 hit;
        uniform sampler2D field;
        varying vec2 u;
        void main(){
          float d=length(u-hit);
          vec3 w=texture2D(field,u*3.7+clock*.072).rgb;
          float l=texture2D(field,u*12.-clock*.21).r;
          if(d>.086+cover+(.063*w.r))discard;
          float a=sin(55.*d-clock*14.+6.*w.g+2.*l);
          float disturbed=d+.125*(w.r-.5)+.05*(l-.5);
          float foam=smoothstep(.29,.78,l+.22*a+.31*w.r)
            *(1.-smoothstep(.019,.127+.29*impact,disturbed));
          vec3 gold=mix(vec3(.077,.012,.001),vec3(.38,.105,.01),w.g)*(.77+.43*w.r);
          float edge=min(.562-abs(u.x),.455-abs(u.y));
          float shine=pow(max(a,0.),10.)*l*(.09+.88*impact*w.b);
          vec3 col=mix(gold,vec3(.99,.67,.35)*(.67+.61*l),foam)+vec3(1.,.71,.39)*shine;
          col*=.34+.66*smoothstep(.0,.085,edge);
          gl_FragColor=vec4(col,smoothstep(0.,.045,cover));
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }))
  options.scene.add(head)
  // A tight crown of tiny ballistic drops, batched into one submission.
  const spray=new T.InstancedMesh(new T.IcosahedronGeometry(.009,0),new T.MeshBasicMaterial({color:0xffdda4}),44)
  spray.frustumCulled=false
  spray.instanceMatrix.setUsage(T.DynamicDrawUsage)
  options.scene.add(spray)
  const m=new T.Matrix4()
  let slack=0
  function turnInlet(amount){
    slack=T.MathUtils.clamp(amount,0,1)
    wheel.rotation.z=valveAngle(flow.value,slack)
  }
  function setFill(pour){
    if(pour.flow>=1||pour.filled>.05)slack=0
    wheel.rotation.z=valveAngle(pour.flow,slack)
    lead.value=pour.lead
    trail.value=pour.trail
    flow.value=pour.flow
    impact.value=pour.impact
    runoff.value=pour.runoff
    fill.value=pour.filled
    level.value=pour.level
    reach.value=pour.reach
    // Distinct waterlines. The basket holds only the amount waiting to
    // filter through, leaving the base of the screen clear of the main pan.
    const wet=Math.min(1,Math.sqrt(pour.retained/.008))
    cover.value=wet
    pool.value=basketBottom+(wet?pour.retained/(width*depth*wet):0)
    // Q = area * speed at the mouth. The velocity carries the stream
    // out over the screen and gravity supplies the rest of the fall.
    const vx=speed*(.5+.5*Math.sqrt(pour.flow))/Math.hypot(1,slope)
    const vy=vx*slope
    const lip=1-Math.sqrt(pour.flow)
    const drop=outlet[1]-.059*lip-pool.value
    const flight=(Math.sqrt(vy*vy+2*gravity*drop)-vy)/gravity
    travel.value.set(-.5547,-.832).multiplyScalar(vx*flight)
    fall.value.set(vy*flight,.5*gravity*flight*flight)
    hit.value.set(outlet[0]-basketX,outlet[2]-basketZ)
      .addScaledVector(travel.value,1-.026*lip/(vx*flight))
    jet.visible=pour.flow>0
    head.position.set(basketX,pool.value,basketZ)
    head.visible=pour.retained>0
    spray.visible=pour.impact>0
    rain.visible=pour.runoff>0
  }
  function tick(seconds){
    if(spray.visible){
      for(let i=0;i<spray.count;i++){
        const t=(seconds*(2.14+i%8*.197)+i*.38197)%1
        const angle=i*2.39996
        const radius=.034+t*(.094+.204*(i%7)/7)*impact.value
        const size=(.43+.66*(i%5)/5)*impact.value*(1-t*t)
        const y=pool.value+(1-t)*t*(.315+.383*((i*3)%11)/11)*impact.value
        m.makeScale(size,size*1.5,size).setPosition(basketX+hit.value.x+radius*Math.cos(angle),y,basketZ+hit.value.y+radius*Math.sin(angle))
        spray.setMatrixAt(i,m)
      }
      spray.instanceMatrix.needsUpdate=true
    }
  }
  return {setFill,tick,uniforms,turnInlet,valve:wheel.position.toArray()}
}
