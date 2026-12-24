import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {feed} from './wort-feed.js'
import {loftAir} from './loft-air.js'
import {pan,pourForFill} from './pan-volume.js'

const PI=Math.PI
const V=(x,y,z)=>new T.Vector3(x,y,z)
const lampPositions=[[-2.9,3.48,4.86],[.35,3.12,-2.72],[3.24,3.14,.55]]

// Both the shuttered opening and its reflection use the same feathered sky.
function painted(w,h,draw) {
  const image=document.createElement('canvas')
  image.width=w
  image.height=h
  draw(image.getContext('2d',{willReadFrequently:true}),w,h)
  const tex=new T.CanvasTexture(image)
  tex.colorSpace=T.SRGBColorSpace
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.anisotropy=2
  return tex
}
function night(rand,moon) {
  return painted(1024,384,(c,w,h)=>{
    const sky=c.createLinearGradient(0,0,0,h)
    sky.addColorStop(0,'#517aa1')
    sky.addColorStop(.64,'#95bdd4')
    sky.addColorStop(1,'#dac0a2')
    c.fillStyle=sky;c.fillRect(0,0,w,h)
    for(let i=0;i<56;i++) {
      const x=w*rand(),y=h*rand(),r=rand()*90+24
      const g=c.createRadialGradient(x,y,0,x,y,r)
      g.addColorStop(0,'#35456124');g.addColorStop(1,'#35456100')
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
    }
    for(let i=0;i<4;i++) {
      c.fillStyle=['#7799b1','#648494','#455567','#202d3b'][i]
      c.beginPath()
      let top=h-122+i*26
      c.moveTo(-1,h)
      for(let x=-1;x<=w+4;x+=3) {
        const y=top+Math.sin(x*.008+i*.6)*22+Math.sin(x*.022+4*i)*7
        c.lineTo(x,y+rand()*7+rand()**4*9)
      }
      c.lineTo(w+4,h);c.fill()
    }
    for(let i=0;i<34;i++) {
      const x=w*rand(),y=303+60*rand()
      c.fillStyle='#e5b882'
      c.fillRect(x,y,1+rand()*3,1+rand()*3)
    }
    if(moon){
      const x=867,y=95
      const g=c.createRadialGradient(x,y,0,x,y,155)
      for(const [p,k] of [[0,1],[.24,.88],[.36,.35],[.64,.11],[1,0]])
        g.addColorStop(p,'rgba(239,250,255,'+k+')')
      c.fillStyle=g;c.fillRect(x-160,y-160,320,320)
      c.fillStyle='#fcfffb';c.beginPath();c.arc(x,y,33,0,2*PI);c.fill()
      // The village spire rises above the distant winter orchard.
      c.fillStyle='#394f68'
      c.beginPath()
      c.moveTo(182,329);c.lineTo(182,282);c.lineTo(197,207);c.lineTo(211,282);c.lineTo(211,330);c.fill()
      c.fillRect(196,198,1.5,17);c.fillRect(192,202,9,2)
    }
  })
}

function copperSkin(rand){
  return painted(1024,256,(c,w,h)=>{
    const shade=c.createLinearGradient(0,0,0,h)
    for(const [p,col] of [[0,'#e9a377'],[.13,'#bb6035'],[.49,'#9f593a'],[.84,'#8d4c32'],[1,'#734634']])shade.addColorStop(p,col)
    c.fillStyle=shade;c.fillRect(0,0,w,h)
    const stains=['#32180616','#ffeaa118','#4b21091c','#6b3c2a14','#f4bf7918']
    const patch=(x,y,r,dye)=>{
      c.fillStyle=dye
      c.beginPath();c.ellipse(x,y,r*.76,r,rand()*PI,0,2*PI);c.fill()
    }
    for(const [count,size] of [[120,70],[800,16],[4800,5]]){
      for(let i=0;i<count;i++)patch(w*rand(),h*rand(),rand()*size,stains[Math.floor(rand()*5)])
    }
    for(let i=0;i<280;i++){
      c.fillStyle=rand()<.5?'#30170516':'#ecb97521'
      c.fillRect(rand()*w,rand()*h,rand()*2,rand()*137)
    }
    for(let i=0;i<95;i++){
      const x=w*rand(),y=h*(1-Math.pow(rand(),2)*.48),r=rand()*26
      for(let j=0;j<16;j++)
        patch(x+r*(rand()-.5),y+(rand()-.6)*r,rand()*5,rand()<.54?'#30584748':'#74af9364')
    }
    const im=c.getImageData(0,0,w,h),d=im.data
    for(let i=0;i<d.length;i+=4){
      const k=28*(rand()+rand()-1)
      d[i]+=k;d[i+1]+=k;d[i+2]+=k
    }
    c.putImageData(im,0,0)
  })
}

// Repeatable multi-scale field. Ripples and steam share this single small map.
function air(rand) {
  const n=256, pixels=new Uint8Array(n*n*4),field=new Float32Array(n*n)
  // R retains the fine grain of hammered copper. G and B carry smoother,
  // independent currents so the steam curls without crawling pixel noise.
  const byte=x=>T.MathUtils.clamp(128+x*136,0,255)
  for(let m=4;m<=n;m*=2){
    const a=Float32Array.from({length:m*m},()=>rand()-.5)
    for(let j=0;j<n;j++){
      const y=j*m/n,low=Math.floor(y),hi=(low+1)%m,fy=y-low
      for(let i=0;i<n;i++){
        const x=i*m/n,left=Math.floor(x),right=(left+1)%m,fx=x-left
        const top=a[low*m+left]*(1-fx)+a[low*m+right]*fx
        const base=a[hi*m+left]*(1-fx)+a[hi*m+right]*fx
        const index=j*n+i
        field[index]+=(top*(1-fy)+base*fy)*Math.pow(4/m,.32)
        if(m===16)pixels[4*index+1]=byte(field[index])
        if(m===32)pixels[4*((index+10839)%(n*n))+2]=byte(field[index])
      }
    }
  }
  for(let i=0;i<n*n;i++){
    pixels[4*i]=byte(field[i])
    pixels[4*i+3]=255
  }
  const tex=new T.DataTexture(pixels,n,n,T.RGBAFormat)
  tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter
  tex.generateMipmaps=true
  tex.needsUpdate=true
  return tex
}

// Analytically reflect the three lamps and the three walls of louvres.
// This avoids drawing a second view of the entire attic on each frame.
function surface(scene,field,clock,sky,feed) {
  const liquid=new T.ShaderMaterial({
    uniforms:{
      field, clock, ...feed,
      gable:{value:sky},
      bulbs:{value:lampPositions.map(p=>V(...p))}
    },
    vertexShader:`
      varying vec3 point;
      void main(){
        point=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform sampler2D field, gable;
      uniform float clock,fill,runoff,heat,dawn,reach,level,slatWidth;
      uniform vec2 spout;
      uniform vec3 bulbs[3];
      varying vec3 point;
      void main(){
        vec2 u=point.xz;
        vec2 flow=vec2(clock*.026,clock*.017);
        vec3 swell=texture2D(field,u*vec2(.71,.93)+flow).rgb;
        vec3 wind=texture2D(field,u*vec2(1.48,3.81)-flow*2.).rgb;
        float mainRipple=swell.g;
        float wave=wind.b;
        float grain=texture2D(field,u*vec2(7.,11.)+flow*3.).r;
        vec2 delta=u-spout;
        // The first two ribbons of froth skate out along the walls. The
        // liquid reaches the far corner well before the head follows it.
        float surge=reach;
        vec2 along=clamp(vec2(1.54,2.68)-u,vec2(0.),vec2(max(0.,surge-.74)));
        float front=length(u-vec2(1.54,2.88)+vec2(along.x,0.));
        float side=length(u-vec2(1.8,2.68)+vec2(0.,along.y));
        float edge=texture2D(field,u*.45-flow*1.8).r;
        float ribbon=min(surge,.48+.84*fill)-min(front,side)
          +.73*(edge-.5)+.201*(mainRipple-.5)+.041*(wave-.5);
        // Only a thin film has a moving wet edge. Once the bottom is
        // covered, the flow adds depth uniformly across the rectangle.
        float roughness=min(1.,reach)*(.21*(edge-.5)+.072*(mainRipple-.5));
        float wet=reach-length(delta)+roughness;
        if(wet<0.)discard;
        vec2 tray=max(abs(u-vec2(1.54,2.68))-vec2(.56,.455),vec2(0.));
        float d=length(tray)+.08*(mainRipple-.5)*smoothstep(.035,.21,length(tray));
        float ring=d*31.-clock*12.+1.85*(mainRipple-.5)+.85*(wave-.5)+.5*sin(d*23.-clock*8.);
        float rolling=runoff*exp(-1.24*d);
        float bulge=.112*sin(ring)+.049*sin(ring*1.87+.69*wave);
        vec2 slopes=((swell.gb-.5)*vec2(.028,.051)+(wind.gb-.5)*vec2(.013,.027))*(.53+.36*heat+.22*runoff);
        slopes+=rolling*(delta/max(.001,length(delta))*bulge+.18*(wind.rb-.5));
        vec3 n=normalize(vec3(slopes.x,1.,slopes.y));
        vec3 eye=normalize(cameraPosition-point);
        vec3 ray=reflect(-eye,n);
        float fresnel=.063+.78*pow(1.-clamp(dot(n,eye),0.,1.),3.8);
        vec2 pane=(vec2(5.5,8.)-u*sign(ray.xz))/max(abs(ray.xz),vec2(.001));
        vec3 hit=point+ray*min(pane.x,pane.y);
        bool endWall=pane.y<pane.x;
        float x=endWall?hit.x/6.4+.5:hit.z/7.85;
        float y=(hit.y-1.41)/2.35;
        float opening=smoothstep(0.,.04,y)*smoothstep(0.,.03,1.-y);
        if(endWall && (hit.z>0. || x<0. || x>1.))opening=0.;
        float post=smoothstep(.023,.075,abs(fract(x*4.+.5)-.5));
        float halfWidth=endWall?slatWidth:.335;
        float blade=smoothstep(halfWidth-.125,halfWidth+.125,abs(fract(y*12.)-.5));
        vec3 light=endWall?texture2D(gable,vec2(x,y)).rgb:vec3(.18,.39,.61);
        light+=dawn*vec3(1.05,.47,.095)*(.41+.59*smoothstep(-3.,4.,hit.x));
        vec3 mirror=vec3(.028,.016,.009)+opening*light*post*(.18+1.02*blade);
        float nearEdge=min(${pan.width/2}-abs(u.x),${pan.length/2}-abs(u.y));
        // Copper shows through the advancing shallows. In the deepening
        // pool only the light from above survives the round trip.
        vec3 beer=mix(vec3(.206,.061,.007),vec3(.058,.012,.001),sqrt(fill));
        beer*=.81+.28*mainRipple+.14*wave;
        // See the hammered base and the three soldered seams through
        // the shallows. The longer light path in deeper wort hides them.
        float depth=level-${pan.floor};
        vec3 through=refract(-eye,n,.752);
        vec2 base=u+through.xz*depth/max(.3,-through.y);
        float seam=abs(base.y-clamp(floor(base.y/1.58+.5),-1.,1.)*1.58);
        float join=1.-smoothstep(.009,.017+fwidth(base.y),seam);
        vec3 copper=vec3(.23,.042,.009)*(.46+edge*.77+grain*.46);
        copper*=1.-.74*join;
        copper+=vec3(.18,.061,.012)*join*step(.86,fract(base.x/.14+.5));
        beer=mix(beer,copper,exp(-42.*depth/max(.3,-through.y)));
        vec3 lit=vec3(0.);
        float diffuse=0.;
        for(int i=0;i<3;i++) {
          vec3 v=bulbs[i]-point;
          float spread=length(ray-normalize(v));
          float intensity=1./(1.+dot(v,v)*.13);
          diffuse+=intensity;
          float shine=.009/(.001+spread*spread);
          lit+=vec3(1.,.49,.156)*intensity*(.026+.28*shine+shine*shine*.81);
        }
        vec3 col=mix(beer,mirror,fresnel)+lit*(.66+grain*.53);
        // The turbulent crown keeps replenishing a moving blanket of
        // protein foam. Its front follows the amount delivered to the pan,
        // so revisiting the loft or shutting the valve never resets it.
        float wake=d+.23*(wave-.5)+.14*(mainRipple-.5);
        float foam=(1.-smoothstep(.10,.32,wake))*runoff;
        float froth=smoothstep(.28,.74,grain+.32*wind.r+.15*sin(ring));
        float lace=smoothstep(.43,.81,.5*wind.r+.43*edge+.25*grain-.22*ribbon);
        float film=smoothstep(-.012,.019,ribbon);
        float fringe=(1.-smoothstep(.012,.16,nearEdge))*heat*edge*edge;
        vec3 raft=texture2D(field,u*vec2(.35,.43)+flow*.63+.084*(swell.gb-.5)).rgb;
        float curd=.44*raft.r+.25*edge+.21*swell.r+.1*grain;
        float lead=8.55*fill-length(delta)+1.98*(curd-.5)+.34*(wind.r-.5);
        float blanket=smoothstep(-.17,.22,lead);
        float cover=max(blanket,max(foam*froth,min(1.,(film+fringe)*lace)));
        // Dense little rafts coalesce, with a darker honey-coloured web
        // between them. They soften the reflections rather than erasing
        // the moving glints, light through the slats and shadows at the rim.
        float pores=.61*grain+.39*wind.r;
        float pits=1.-smoothstep(.19,.36,pores);
        float bubbles=.49+.36*smoothstep(.26,.64,curd)+.44*pores-.32*pits;
        float seams=1.-smoothstep(.20,.42,curd+.13*(wave-.5));
        vec3 milk=mix(vec3(.91,.763,.559),vec3(.49,.263,.105),seams);
        milk*=bubbles*(.45+.45*diffuse);
        milk+=.21*min(lit,vec3(2.))+.16*mirror;
        // Keep the head after runoff stops. Only the cooling at first
        // light breaks it into islands and exposes the amber pool again.
        cover*=1.-smoothstep(.52+.26*curd,.8+.19*curd,dawn);
        col=mix(col,milk,cover);
        float edgeGlint=smoothstep(.2,.6,grain)*(.48+.52*-delta.x/max(.001,length(delta)));
        col+=vec3(1.,.77,.43)*rolling*(.006+.62*wind.r*edgeGlint*pow(max(sin(ring),0.),12.));
        col*=.38+.62*smoothstep(.0,.18,d);
        col+=vec3(.27,.17,.05)*(1.-smoothstep(.0,.016,wet));
        col*=.41+.59*smoothstep(0.,.21,nearEdge);
        col+=vec3(.81,.47,.14)*(1.-smoothstep(.005,.017,nearEdge))*(.06+.41*grain);
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
  const sheet=new T.Mesh(new T.PlaneGeometry(pan.width,pan.length).rotateX(-PI/2),liquid)
  sheet.position.y=pan.floor
  scene.add(sheet)
  return sheet
}

function vapour(scene,rand,field,clock,feed) {
  // A low drifting layer, taller billows, and faster curls rising where
  // the stream strikes the screen. All three share one instanced draw.
  const mist=new T.ShaderMaterial({
    uniforms:{field,clock,...feed},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float clock,level,impact,heat,reach;
      uniform vec2 spout;
      varying vec2 vUv;
      varying vec3 light;
      varying float phase,seed,density,height;
      void main(){
        vec3 origin=instanceMatrix[3].xyz;
        float group=instanceMatrix[0].x;
        seed=fract(group);
        float jet=step(2.,group);
        float low=1.-step(1.,group);
        float wet=smoothstep(0.,.45,reach-length(spout-origin.xz));
        float flux=mix(wet,impact,jet)*heat;
        phase=fract(seed+clock*(.071+.054*fract(seed*19.)+.18*jet));
        float life=smoothstep(0.,.23,phase)*(1.-smoothstep(.42,1.,phase));
        float draft=.79+sin(15.*seed+clock*.46)*.29;
        float lift=phase*(.52*low+(1.-low)*(2.47+.82*seed-.85*jet));
        float base=mix(level,1.18,jet);
        origin.y=base+.12+lift;
        origin.xz+=vec2(-.72,-.35)*phase*phase*draft*(1.-.59*jet);
        origin.xz+=vec2(sin(phase*7.+clock*.32+seed*13.),cos(clock*.51+seed*9.))*.17;
        vec4 center=modelViewMatrix*vec4(origin,1.);
        float scale=(.82+phase*.79)*(.89+seed*.32)*(1.-.59*jet);
        vec2 size=vec2(1.35+.54*low,2.02-1.07*low)*scale;
        height=origin.y+position.y*size.y-base;
        center.xy+=position.xy*size;
        vUv=uv;
        // Cool backlight from the shutters cuts through amber lamplight.
        float warmth=exp(-.18*dot(origin.xz-vec2(.35,-2.72),origin.xz-vec2(.35,-2.72)));
        warmth+=.8*exp(-.25*dot(origin.xz-vec2(2.7,.74),origin.xz-vec2(2.7,.74)));
        warmth+=.5*exp(-.19*dot(origin.xz-vec2(-2.2,3.55),origin.xz-vec2(-2.2,3.55)));
        light=mix(vec3(.57,.72,.84),vec3(.98,.84,.65),warmth);
        density=life*flux*(.61+.04*low-.31*jet)*smoothstep(.16,1.,-center.z);
        gl_Position=projectionMatrix*center;
        if(density<.001)gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`
      uniform sampler2D field;
      uniform float clock;
      varying vec2 vUv;
      varying vec3 light;
      varying float phase,seed,density,height;
      void main(){
        vec2 q=vUv-.5;
        float core=1.-smoothstep(.045,.248,dot(q,q));
        float fade=smoothstep(.012,.21,height);
        // Advect thin filaments with a second, slower eddy field. No
        // hard sprite boundaries even as the viewer walks past the rim.
        vec2 st=vUv*vec2(.92,.77)+vec2(seed*7.+clock*.032,-clock*.067);
        vec2 curl=texture2D(field,st*.62+vec2(-clock*.031,phase*.17)).gb-.5;
        vec3 cloud=texture2D(field,st+curl*.32).rgb;
        float plume=texture2D(field,st*2.17+cloud.gb*.27+clock*.015).r;
        float body=smoothstep(.38,.82,.49*cloud.g+.16*cloud.b+.22*plume+.13*cloud.r);
        float alpha=core*fade*density*(.018+body*.85);
        gl_FragColor=vec4(light*(.87+.18*cloud.b),alpha);
      }`
  })
  const steam=new T.InstancedMesh(new T.PlaneGeometry(1,1),mist,64)
  steam.frustumCulled=false
  steam.renderOrder=1
  for(let i=0;i<steam.count;i++){
    const layer=i<24?0:i<54?1:2
    const x=layer===2?feed.spout.value.x+(rand()-.5)*.69:((i%4+rand())/4-.5)*3.97
    const z=layer===2?feed.spout.value.y+(rand()-.5)*.60:(((i%6)*4+Math.floor(i/6)%4+rand())/24-.5)*5.93
    steam.setMatrixAt(i,new T.Matrix4().makeScale(layer+rand(),1,1).setPosition(x,0,z))
  }
  scene.add(steam)
  return steam
}

export function attic({environment,software,invalidate}) {
  let seed=7147
  const rand=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const scene=new T.Scene()
  scene.background=new T.Color(0x28222a)
  scene.fog=new T.FogExp2(0x615d57,.032)
  if(environment&&!software) scene.environment=environment
  scene.environmentIntensity=.29
  const loader=new T.TextureLoader()
  const texture=(name,srgb=true)=>{
    const map=loader.load('materials/'+name+'.jpg',invalidate)
    map.wrapS=map.wrapT=T.RepeatWrapping
    if(srgb)map.colorSpace=T.SRGBColorSpace
    map.anisotropy=software?1:4
    return map
  }
  const wood=texture('rough_wood')
  const sheet=copperSkin(rand)
  const material=(config={})=>new T.MeshPhongMaterial({vertexColors:true,specular:0x191613,shininess:19,...config})
  const oak=material({map:wood,bumpMap:software?null:wood,bumpScale:.013,specular:0x100d0a})
  const brick=material({map:texture('factory_brick'),normalMap:texture('factory_brick_nor_gl',false)})
  const iron=material({shininess:28,specular:0x634f34})
  const copper=software?material({map:sheet,bumpMap:sheet,bumpScale:.006,shininess:36,specular:0xd39374}):
    new T.MeshStandardMaterial({map:sheet,bumpMap:sheet,bumpScale:.006,roughness:.38,metalness:.6,vertexColors:true})
  const brass=material({specular:0xdcab71,shininess:64})
  const sky=night(rand,true),sideSky=night(rand,false)
  const windowPane=map=>new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false})
  const north=windowPane(sky), east=windowPane(sideSky), light=windowPane(null)
  // The filament stays bright at the centre of its scattered halo.
  light.fog=false
  const field={value:air(rand)},clock={value:0}
  const swatch=new T.Color()
  const batches=new Map()
  // Planks, trusses and fittings use real world texture scales, then bake
  // down to one submission per surface, including all the small fasteners.
  function add(g,mat,col,gain=1){
    if(g.index)g=g.toNonIndexed()
    const p=g.attributes.position
    const c=new T.BufferAttribute(new Float32Array(3*p.count),3)
    swatch.set(col).multiplyScalar(gain)
    for(let i=0;i<p.count;i++){
      const x=Math.abs(p.getX(i)),y=p.getY(i),z=Math.abs(p.getZ(i))
      let k=1
      if(mat===oak||mat===brick){
        k=(.48+.52*T.MathUtils.smoothstep(y,0,.32))*(1-.36*T.MathUtils.smoothstep(y,3.56,7.7))
        if(y<=.008)k*=.19+1.7*T.MathUtils.smoothstep(Math.max(x-2.29,z-3.24),-.07,.47)
      }else if(mat===brass&&col===rimTint){
        // Tarnish is darker on the underside, worn smooth where hands rest.
        const t=p.getX(i)*1.71+p.getZ(i)*1.23
        k=(.69+.12*Math.sin(5.8*t)+.19*Math.sin(17.*t+y*29))*(.51+.57*T.MathUtils.smoothstep(y,1.121,1.17))
      }
      c.setXYZ(i,swatch.r*k,swatch.g*k,swatch.b*k)
    }
    g.setAttribute('color',c)
    if(!batches.has(mat))batches.set(mat,[])
    batches.get(mat).push(g)
  }
  function cuboid(w,h,d,m,segments=1){
    const g=new T.BoxGeometry(w,h,d,1,segments,1)
    if(m===oak||m===brick||m===copper){
      const p=g.attributes.position, normal=g.attributes.normal
      const a=rand(),b=rand()
      for(let i=0;i<p.count;i++){
        const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
        const u=normal.getX(i)?z:x,v=normal.getY(i)?z:y
        const tu=m===copper?u/2.23+a:u/1.91+a
        const tv=m===copper?(normal.getY(i)?v/1.73+b:v/h+.5):v/1.91+b
        g.attributes.uv.setXY(i,tu,tv)
      }
    }
    return g
  }
  function box(m,tint,x,y,z,w,h,d,rx=0,ry=0,rz=0,k=1){
    const g=cuboid(w,h,d,m)
    g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz)
    add(g.translate(x,y,z),m,tint,k)
  }
  function beam(a,b,w,d=w,col=0xc89b76,seg=1){
    const dir=V(...b).sub(V(...a)),l=dir.length(),mid=V(...a).lerp(V(...b),.5)
    const q=new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize())
    const g=cuboid(w,l,d,oak,seg)
    add(g.applyQuaternion(q).translate(...mid.toArray()),oak,col,.77+rand()*.42)
  }
  function rod(m,col,a,b,r,n=10){
    const v=V(...b).sub(V(...a))
    const g=new T.CylinderGeometry(r,r,v.length(),n,col===rimTint?Math.ceil(v.length()*8):1)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()))
    add(g.translate(...V(...a).lerp(V(...b),.5).toArray()),m,col)
  }
  function spin(m,tint,x,y,z,shape,n=24){
    const g=new T.LatheGeometry(shape.map(pair=>new T.Vector2(...pair)),n)
    add(g.translate(x,y,z),m,tint)
  }
  function pin(x,y,z,size=.023,col=0xa98965){
    add(new T.IcosahedronGeometry(size,0).translate(x,y,z),iron,col)
  }
  const rimTint=0xcf885c
  function rivet(x,y,z){
    // A dark seating ring grounds the brass heads against the copper,
    // instead of leaving a row of overbright floating pinpricks.
    const seat=new T.CircleGeometry(.0215,9)
    if(Math.abs(x)>2.21)seat.rotateY(Math.sign(x)*PI/2)
    else if(z<0)seat.rotateY(PI)
    add(seat.translate(x,y,z),iron,0x442719)
    pin(x,y,z,.015,Math.sin(24*x+52*y+38*z)>.6?0xae6f47:0xcc8955)
  }

  // Floor with staggered joints and pegged boards.
  box(iron,0x181415,0,-.14,0,11.1,.13,16.1)
  for(let i=0;i<40;i++){
    const x=(i-19.5)*.275
    let from=-8
    for(let k=0;k<4;k++){
      const to=k===3?8:from+3.65+rand()*.74
      beam([x,-.049,from],[x,-.049,to-.007],.269,.098,0xe1bb95,11)
      for(const side of [-1,1])pin(x+.089*side,-.003,from+.044,.012,0x494133)
      from=to
    }
  }
  // Gable masonry with exposed brick and a high recessed bank of shutters.
  for(const z of [-8,8]){
    if(z>0){
      for(const s of [-1,1])box(brick,0xe0ceba,3.215*s,1.96,z,4.57,3.92,.16)
      box(brick,0xe0ceba,0,3.29,z,1.86,1.26,.16)
    }
    else{
      box(brick,0xe0ceba,0,.706,z,11,1.412,.16)
      for(const dir of [-1,1])box(brick,0xe0cfbf,4.35*dir,2.67,z,2.3,2.52,.16)
    }
    box(brick,0xd7bea4,0,5.93,z,11,4.04,.16)
    for(const x of [-4.54,4.54])box(brick,0xffeddb,x,2.04,z*.978,.55,4.08,.42)
  }
  const woodDark=0x997859
  for(const s of [-1,1]){
    // Roof boards, purlins and horizontal louvres running down each side.
    const peak=7.81, slope=Math.atan2(4,5.5)
    box(brick,0xddc8b2,s*5.5,.735,0,.16,1.47,16)
    for(let i=0;i<24;i++){
      const t=(i+.5)/24
      box(oak,0x946f55,s*5.51*t,peak-4*t,0,.281,16.04,.078,PI/2,0,-s*slope,.58+rand()*.47)
    }
    box(oak,woodDark,s*2.75,5.917,0,6.89,16.09,.077,PI/2,0,-s*slope)
    for(let i=0;i<6;i++){
      const x=i*1.1
      beam([x*s,peak-x*4/5.5-.18,-8],[x*s,peak-x*4/5.5-.18,8],.15,.2)
    }
    for(let z=-7.9;z<8;z+=1.32)beam([0,7.59,z],[5.47*s,3.62,z],.169,.14,woodDark)
    for(const y of [.18,1.41,3.76])beam([5.35*s,y,-8],[5.35*s,y,8],.28,.19)
    for(let z=-8;z<=8;z+=2)beam([5.36*s,1.4,z],[5.36*s,3.82,z],.22,.16)
    for(let j=0;j<12;j++){
      const y=1.41+(j+.5)*2.35/12
      box(oak,0xb09378,s*5.39,y,0,.12,15.97,.14,PI/2,0,s*.235)
    }
    for(const z of [-4,4]){
      const panel=new T.PlaneGeometry(8,2.37).rotateY(-s*PI/2)
      add(panel.translate(s*5.51,2.58,z),east,0xdeecff)
    }
  }
  add(new T.PlaneGeometry(6.46,2.44).translate(0,2.61,-8.02),north,0xffffff)
  for(let i=-2;i<=2;i++)beam([i*1.6,1.34,-7.86],[i*1.6,3.84,-7.86],.16,.22)
  // One set of pivots along the grain, driven by a common shutter rod.
  const blade=cuboid(.14,6.42,.037,oak).rotateZ(PI/2)
  const tint=new T.Color(0xb7a187)
  const vertexTint=new T.BufferAttribute(new Float32Array(3*blade.attributes.position.count),3)
  for(let i=0;i<vertexTint.count;i++)vertexTint.setXYZ(i,tint.r,tint.g,tint.b)
  blade.setAttribute('color',vertexTint)
  const slats=new T.InstancedMesh(blade,oak,12)
  slats.receiveShadow=slats.castShadow=true
  scene.add(slats)
  const slatWidth={value:0}
  let opening=-1
  function setLouvers(amount){
    if(amount===opening)return
    opening=amount
    const angle=.27+amount*1.2
    // Update the analytic reflection without a second render pass.
    slatWidth.value=(.14*Math.cos(angle)+.037*Math.sin(angle))*6/2.35
    const pose=new T.Matrix4().makeRotationX(-angle)
    for(let j=0;j<slats.count;j++)
      slats.setMatrixAt(j,pose.setPosition(0,1.41+(j+.5)*2.35/12,-7.92))
    slats.instanceMatrix.needsUpdate=true
  }
  setLouvers(0)
  for(const y of [1.405,3.813])beam([-3.34,y,-7.84],[3.34,y,-7.84],.194,.29)
  for(let z=-7.55;z<=7.56;z+=3.775){
    beam([-5.44,3.73,z],[5.44,3.73,z],.328,.284)
    beam([0,3.74,z],[0,7.48,z],.255,.28)
    for(const s of [-1,1]){
      beam([s*5.05,0,z],[s*5.05,3.76,z],.322,.34)
      beam([s*5.05,2.01,z],[s*3.21,3.73,z],.185,.242)
      beam([s*5.22,3.62,z],[0,7.42,z],.295,.324)
      beam([s*.07,3.84,z],[s*2.41,5.69,z],.177,.218)
      box(iron,0x4f4134,s*5.05,.13,z,.358,.266,.383)
      for(const dir of [-1,1]){
        box(iron,0x62422c,s*5.05,3.54,z+dir*.18,.302,.54,.025)
        box(iron,0x544539,s*.073,3.94,z+dir*.15,.14,.641,.022)
        for(const h of [3.35,3.58,3.8])pin(s*5.05,h,z+dir*.201,.04)
        for(const h of [3.73,3.91,4.16])pin(s*.073,h,z+dir*.17,.034)
        pin(s*4.98,2.15,z+dir*.176,.046)
      }
    }
  }

  // Hand-beaten pan. A folded rim and paired riveted seams catch the lamps.
  box(copper,0xdcbfa2,0,.717,0,4.414,.067,6.54)
  // Sweated lap joints along the empty pan disappear beneath the first film.
  for(const z of [-1.58,0,1.58]){
    box(brass,0x77391d,0,.751,z,4.31,.002,.023)
    for(let i=-15;i<=15;i++)pin(i*.14,.747,z,.007,0x874a1c)
  }
  const patina=0xe7e1d9
  for(const sign of [-1,1]){
    box(copper,patina,0,.946,3.235*sign,4.424,.412,.068)
    box(copper,patina,2.19*sign,.946,0,.068,.412,6.469)
    rod(brass,rimTint,[-2.23,1.151,3.224*sign],[2.23,1.151,3.224*sign],.033)
    rod(brass,rimTint,[2.20*sign,1.151,-3.242],[2.20*sign,1.151,3.242],.033)
    for(let j=-16;j<=16;j++){
      rivet(j*.13,1.098,3.271*sign)
      if(j===0||Math.abs(j)===16)for(let k=0;k<4;k++)rivet(j*.13,1.03-k*.071,3.271*sign)
    }
    for(let j=-24;j<=24;j++){
      rivet(2.225*sign,1.098,j*.13)
      if(j%12===0)for(let k=0;k<4;k++)rivet(2.225*sign,1.03-k*.071,j*.13)
    }
    beam([2.185*sign,.633,-3.31],[2.185*sign,.633,3.31],.277,.231,0xf4dbb6)
    beam([-2.294,.633,3.24*sign],[2.294,.633,3.24*sign],.236,.213,0xeed2a7)
    for(const z of [-3.09,-1.02,1.02,3.09]){
      beam([2.153*sign,0,z],[2.153*sign,.58,z],.206,.21,0xd8b693)
      beam([2.157*sign,.105,z],[1.54*sign,.594,z],.125,.136)
      if(Math.abs(z)<2)for(const dir of [-1,1])
        beam([sign*2.156,.093,z],[sign*2.156,.56,z+.55*dir],.147,.112)
      box(iron,0x675044,2.334*sign,.632,z,.023,.24,.09)
      pin(2.354*sign,.648,z,.033)
    }
    for(const x of [-2.12,0,2.12]){
      box(iron,0x594232,x,.633,3.36*sign,.084,.24,.02)
      pin(x,.633,3.383*sign,.031)
    }
  }
  // Blackened graduations on riveted brass. The liquid itself occludes
  // each tick as it rises, so a fixed camera can read the changing depth.
  function gauge(x,z,angle,height=.33){
    const mark=(dx,y,dz,w,h,d,tint,m=brass)=>{
      box(m,tint,x+dx*Math.cos(angle)+dz*Math.sin(angle),pan.floor+y,
        z-dx*Math.sin(angle)+dz*Math.cos(angle),w,h,d,0,angle,0)
    }
    mark(0,height/2,0,.098,height,.008,0xefbd78)
    for(let n=1;n*.02<height-.02;n++){
      const major=n%3===0
      mark(major?0:-.022,n*.02,.005,major?.086:.039,major?.006:.003,.003,0x362315,iron)
    }
    for(const h of [.012,height-.012])mark(0,h,.006,.012,.012,.005,0x734531)
  }
  gauge(.15,-3.194,0)
  // Short dip rule fastened to the inboard corner of the strainer.
  gauge(.8,2.26,-.79,.285)
  rod(brass,0xcca464,[.8,1.023,2.26],[1.015,1.023,2.26],.01)
  rod(brass,0xb7935a,[.8,pan.floor,2.26],[.8,pan.floor+.013,2.26],.057)
  for(const side of [-1,1]){
    gauge(side*2.149,1.65,-side*PI/2)
    gauge(side*2.149,-1.65,-side*PI/2)
  }
  const inlet=feed({scene,brass,copper,iron,add,rod,spin},field,clock)
  const heat={value:0}
  const dawn={value:0}
  const wort={...inlet.uniforms,heat,dawn}
  const liquid=surface(scene,field,clock,sky,{...wort,slatWidth})
  const steam=vapour(scene,rand,field,clock,wort)
  const clearAir=new T.Color(0x323b45),litMist=new T.Color(0x5f666f)
  const morning=new T.Color(0xd0a07b)
  const moonlight=new T.Color(0x80baff),sunlight=new T.Color(0xffbf80)
  const lamplight=[]
  function setFill(progress,temperature,pour=pourForFill(progress)){
    const p=pour.filled
    if(p===0)setLouvers(0)
    inlet.setFill(pour)
    // Volume and temperature are independent. A closed valve leaves a hot
    // pan for a returning player, while a cooled batch still reflects light.
    heat.value=T.MathUtils.clamp(temperature??T.MathUtils.smoothstep(p,.014,.39),0,1)
    // Accumulate vapour throughout the room while hot wort arrives.
    // Volume and temperature survive a visit downstairs or a saved night.
    const cloud=airborne.value=heat.value*T.MathUtils.smoothstep(p,.045,.735)
    steam.visible=heat.value>.001&&p>.01
    // As the pan cools, the first light passes through the slats and
    // catches the last curls of steam. Keep the highlights in the water.
    const day=dawn.value=p>=1?T.MathUtils.smoothstep(1-heat.value,.015,.965):0
    north.color.setRGB(1+2.25*day,1+.51*day,1-.05*day)
    east.color.copy(north.color)
    crossLight.color.copy(moonlight).lerp(sunlight,day)
    crossLight.intensity=33+48*day
    sunHaze.material.opacity=.32*day
    raysMaterial.color.setRGB(1+3.9*day,1+1.16*day,1-.24*day)
    scene.fog.color.copy(clearAir).lerp(litMist,cloud).lerp(morning,day*.46)
    scene.fog.density=.029+.024*cloud
    for(const sprite of lamplight){
      sprite.visible=cloud>.01
      sprite.material.opacity=.35*cloud
    }
    liquid.visible=inlet.uniforms.fill.value>0
    liquid.position.y=inlet.uniforms.level.value
  }
  // The same house name and date as the brewhouse badge, lightly worn.
  const plate=painted(512,128,(c,w,h)=>{
    const sheen=c.createLinearGradient(0,0,w,h)
    for(const [p,col] of [[0,'#906235'],[.24,'#be9450'],[.57,'#ddbb79'],[1,'#976537']])sheen.addColorStop(p,col)
    c.fillStyle=sheen;c.fillRect(0,0,w,h)
    c.strokeStyle=c.fillStyle='#311d0d'
    c.lineWidth=4;c.strokeRect(8,8,496,112)
    c.lineWidth=1.5;c.strokeRect(14,14,484,100)
    c.textAlign='center';c.font='bold 54px Georgia';c.fillText('DE SMET',256,70)
    c.font='bold 27px Georgia';c.fillText('—   1876   —',256,103)
    for(let j=0;j<3900;j++){
      c.fillStyle=rand()>.5?'#160a011e':'#ffecc435'
      c.fillRect(rand()*w,rand()*h,rand()*3,rand()*2)
    }
  })
  const nameplate=material({map:plate,specular:0x655039})
  box(iron,0x6c4425,-.98,.918,3.276,.818,.21,.018)
  add(new T.PlaneGeometry(.806,.2).translate(-.98,.918,3.287),nameplate,0xfff1dc)
  for(const x of [-1.314,-.646])pin(x,.918,3.292,.017)

  // Frail webs above the eaves. Faint individual filaments read at an angle.
  const silk=[]
  for(const [s,z] of [[1,-3.775],[-1,-7.55],[1,3.775],[-1,0],[-1,7.55]]){
    const reach=.73+rand()*.64
    const filament=(i,r)=>{
      const a=i*PI/20
      return [s*(4.91-r*Math.cos(a)),3.56-r*Math.sin(a),z+.08*Math.cos(i*2)]
    }
    for(let i=0;i<=10;i++){
      const len=reach*(.71+.29*rand())
      silk.push(...filament(0,0),...filament(i,len))
      if(i===0)continue
      for(let r=.13;r<len*.8;r+=.085+rand()*.047){
        if(rand()<.22)continue
        const mid=filament(i-.5,r*.934)
        silk.push(...filament(i-1,r),...mid,...mid,...filament(i,r))
      }
    }
  }
  const web=new T.BufferGeometry()
  web.setAttribute('position',new T.Float32BufferAttribute(silk,3))
  scene.add(new T.LineSegments(web,new T.LineBasicMaterial({color:0xe3d8c7,opacity:.12,transparent:true,depthWrite:false})))
  // Mortised stair posts and a short brass sill at the head of the stairs.
  for(const sign of [-1,1]){
    beam([sign*1.045,0,7.796],[sign*1.045,2.66,7.796],.23,.32)
    for(const height of [.17,2.47]){
      box(iron,0x514337,sign*1.054,height,7.62,.24,height<1?.34:.136,.04)
      for(const d of [-1,1])pin(sign*1.054+d*.065,height,7.593,.025)
    }
  }
  box(brass,0xb08854,0,.002,7.934,1.86,.012,.222)
  beam([-1.246,2.819,7.778],[1.246,2.819,7.778],.318,.382)
  const stairs=painted(512,128,(c,w,h)=>{
    c.fillStyle='#122723';c.fillRect(0,0,w,h)
    c.strokeStyle='#d8b374';c.lineWidth=4;c.strokeRect(7,7,w-14,h-14)
    c.fillStyle='#ffedc9';c.textAlign='center';c.font='bold 68px Georgia,serif'
    c.fillText('BRASSERIE',256,87,470)
  })
  add(new T.PlaneGeometry(1.32,.308).rotateY(PI).translate(0,2.819,7.574),windowPane(stairs),0xd9bb96)
  // Brass weather dial on the centre post of the far shutters.
  const dial=painted(384,384,(c,w,h)=>{
    c.fillStyle='#eed6ac';c.fillRect(0,0,w,h)
    c.translate(192,192)
    c.strokeStyle='#261c14';c.fillStyle='#302621';c.textAlign='center'
    for(const radius of [183,178,106,37]){
      c.lineWidth=radius===183?4:2;c.beginPath();c.arc(0,0,radius,0,PI*2);c.stroke()
    }
    for(let i=0;i<80;i++){
      c.lineWidth=i%10?.9:4
      c.beginPath();c.moveTo(0,177);c.lineTo(0,i%10?162:118);c.stroke()
      c.rotate(PI/40)
    }
    for(const [i,label] of ['N','O','Z','W'].entries()){
      c.save();c.rotate(i*PI*.5);c.font='bold 35px Georgia';c.fillText(label,0,-113);c.restore()
    }
    c.rotate(-.78);c.fillStyle='#732c1f'
    c.beginPath();c.moveTo(0,-160);c.lineTo(19,0);c.lineTo(0,103);c.lineTo(-19,0);c.fill()
  })
  rod(iron,0x443724,[0,1.82,-7.8],[0,1.82,-7.65],.325,48)
  add(new T.CircleGeometry(.277,56).translate(0,1.82,-7.643),windowPane(dial),0xffddb3)
  add(new T.TorusGeometry(.291,.027,10,56).translate(0,1.82,-7.638),brass,0xffc05e)
  pin(0,1.82,-7.63,.029)
  // A cast brass house bell and a loop of dark braided string.
  box(iron,0x665546,4.74,2.046,0,.45,.062,.046)
  rod(iron,0x8c704b,[4.58,2.05,0],[4.961,1.73,0],.018)
  rod(brass,0xcd9a50,[4.57,1.863,0],[4.57,2.055,0],.018)
  spin(brass,0xffbc52,4.57,1.549,0,[[.159,0],[.168,.018],[.157,.042],[.136,.073],[.114,.142],[.107,.208],[.097,.26],[.064,.291],[.041,.3],[.039,.33],[0,.33]],32)
  for(const y of [1.576,1.76])spin(brass,0xfdd9a1,4.57,y,0,[[y<1.6?.17:.111,0],[y<1.6?.17:.111,.01]])
  add(new T.SphereGeometry(.046,12,10).translate(4.57,1.53,0),iron,0x774528)
  rod(iron,0xd0a36d,[4.57,1.521,0],[4.57,1.273,0],.01)
  add(new T.TorusGeometry(.054,.012,7,20).rotateY(PI/2).translate(4.57,1.221,0),iron,0xd0a36d)

  // Riveted header run with flanges, on the west side of the roof.
  for(const z of [-6.45,4.24]){
    rod(copper,0xfad1aa,[-4.86,0,z],[-4.86,2.38,z],.091)
    for(const h of [.23,1.46,2.27])rod(brass,0xc39150,[-4.86,h,z],[-4.86,h+.06,z],.113)
    add(new T.TorusGeometry(.18,.094,9,13,PI/2).rotateY(-Math.sign(z)*PI/2)
      .translate(-4.86,2.38,z-.18*Math.sign(z)),brass,0xae572e)
  }
  rod(copper,0xfad1aa,[-4.86,2.56,-6.27],[-4.86,2.56,4.06],.091)
  for(const z of [-6,-3,0,3])rod(brass,0xb67144,[-4.86,2.56,z],[-4.86,2.56,z+.046],.116)
  for(const [x,z] of [[3.75,6.72],[4.01,5.66],[-3.65,-6.91]]){
    // Banded oak pails with raised iron handles.
    const r=.33
    spin(oak,0xc69059,x,0,z,[[.3,0],[r,.648],[r-.033,.648],[.27,.055],[0,.055]])
    for(const y of [.095,.53,.606]){
      const outer=.312+y*.047
      spin(iron,0x7f7363,x,y,z,[[outer,0],[outer,.033],[outer-.011,.034]])
    }
    add(new T.TorusGeometry(.34,.012,7,24,PI).translate(x,.564,z),iron,0x8f836b)
  }
  // Warm pools at each lamp, and blue skylight raking over the copper.
  const haloMap=painted(128,128,(c,n)=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    for(const [t,a] of [[0,1],[.08,.67],[.21,.35],[.52,.094],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')')
    c.fillStyle=g;c.fillRect(0,0,n,n)
  })
  const halos=[]
  function haze(x,y,z,w,h,col,opacity){
    const sprite=new T.Sprite(new T.SpriteMaterial({map:haloMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,color:col,opacity}))
    sprite.position.set(x,y,z);sprite.scale.set(w,h,1);scene.add(sprite)
    return sprite
  }
  haze(2.225,3.16,-7.72,4.5,3.7,0xa6d4ff,.29)
  haze(.2,2.62,-7.7,8,4,0x779dd4,.137)
  const sunHaze=haze(1.56,2.15,-7.71,6.3,2.7,0xffb767,0)
  const dome=new T.HemisphereLight(0xa7c4e9,0xcd9265,.47)
  scene.add(dome)
  const lamp=(x,y,z,col,power,distance)=>{
    const bulb=new T.PointLight(col,power,distance)
    bulb.position.set(x,y,z);scene.add(bulb)
    return bulb
  }
  const crossLight=lamp(4.45,3.23,-1.16,0x80baff,33,11)
  lamp(-4.28,2.53,-3.07,0x75adff,23,8)
  lamp(.55,3.33,-6.72,0x90c4ff,21,9)
  lamp(1.29,2.54,6.38,0xffac60,8,6)
  const key=new T.SpotLight(0xffcd96,49,12,1.01,.74,1.7)
  key.position.set(-2.96,3.23,4.768)
  key.target.position.set(-.5,.26,1.69)
  key.castShadow=true
  key.shadow.mapSize.set(software?768:1024,software?768:1024)
  key.shadow.bias=-.00029;key.shadow.normalBias=.014
  key.shadow.camera.near=.22
  scene.add(key,key.target)
  for(const [i,[x,y,z]] of lampPositions.entries()){
    const rafter=7.4-.74*Math.abs(x)
    rod(iron,0x363129,[x,y+.34,z],[x,rafter+.52,z],.013)
    spin(iron,0x71553a,x,y,z,[[.348,.081],[.36,.09],[.355,.113],[.222,.167],[.095,.26],[.063,.268],[.061,.355],[0,.355]])
    spin(brass,0xd5a466,x,y,z,[[.361,.089],[.361,.11]])
    spin(light,0xffd18a,x,y,z,[[.09,.236],[.344,.082],[.076,.077]])
    add(new T.SphereGeometry(.094,16,10).scale(1,1.34,1).translate(x,y,z),light,0xfff7d6)
    halos.push(haze(x,y-.02,z,2.3,2.11,0xffb15e,.47))
    const pool=haze(x,y-.52,z,5.48,4.8,0xffe7bc,0)
    pool.material.fog=false
    pool.visible=false
    lamplight.push(pool)
    if(i)lamp(x,y-.169,z,0xffb974,i===1?13:8.5,7.7)
    else lamp(x,y-.16,z,0xffb778,5,5)
  }
  // Soft-edged fans of moonlight crossing the steam below the openings.
  const rays=[],intensity=[]
  for(const z of [-4,-.1,3.75]) for(let i=0;i<9;i++){
    const origin=z-1.73+rand()*3.33,w=.04+rand()*.37
    for(let n=0;n<4;n++){
      const y=3.58-n*.256
      for(const [t,u] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]){
        rays.push(5.21-t*5.8,y-2.423*t,origin+u*w+t*1.24)
        intensity.push(.47,.72,1,t?0:.014)
      }
    }
  }
  const shafts=new T.BufferGeometry()
  shafts.setAttribute('position',new T.Float32BufferAttribute(rays,3))
  shafts.setAttribute('color',new T.Float32BufferAttribute(intensity,4))
  const raysMaterial=new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.AdditiveBlending,vertexColors:true,toneMapped:false})
  scene.add(new T.Mesh(shafts,raysMaterial))
  for(const [mat,parts] of batches){
    const mesh=new T.Mesh(mergeGeometries(parts),mat)
    mesh.receiveShadow=!mat.isMeshBasicMaterial
    mesh.castShadow=mesh.receiveShadow
    scene.add(mesh)
    for(const part of parts)part.dispose()
  }
  const {cloud:airborne,shadeOpening}=loftAir(scene,steam,field,clock)
  setFill(1,0)
  function tick(seconds){
    clock.value=seconds
    inlet.tick(clock.value)
    halos.forEach((halo,i)=>halo.material.opacity=.48+.023*Math.sin(seconds*4.1+i*3.18))
  }
  function sync(state){
    const winter=state.turn%4===0||state.weather==='Early frost'
    dome.intensity=winter?.47:.67
  }
  return {
    scene, tick, sync, setFill, setLouvers, shadeOpening, turnInlet:inlet.turnInlet,
    bounds:[-4.41,4.36,-7.19,7.04],
    solids:[[-2.62,2.62,-3.67,3.67],[2.99,4.7,4.86,7.45],[-4.7,-2.96,-7.5,-6.15],[4.11,4.6,-.3,.3]],
    spawn:[-3.18,6.62,-.452,-.071],
    points:[
      {key:'valve',at:inlet.valve},
      {key:'brew',at:[0,1.13,1.4]},
      {key:'down',at:[0,1.55,7.4]},
      {key:'wind',at:[0,1.82,-7.57]},
      {key:'find',at:[4.49,1.73,0]}
    ]
  }
}
