// Sunday at Rosa’s. The camera looks from the service counter across two
// occupied tables towards Jan. All pointer targets use its projected plane.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const PI=Math.PI, tau=PI*2, inclination=PI/6, cs=Math.cos(inclination), sn=.5
const clamp=x=>Math.min(1,Math.max(0,x))
const ease=x=>clamp(x)**2*(3-2*clamp(x))
const src=n=>window.CELLAR_ASSETS?.['materials/'+n]||'materials/'+n
const hand=[0,-2], stops=[[-1.66,.12],[1.66,.12],[0,2.07]]
const colours={house:'#b54514',young:'#da9026',return:'#a93825'}
const xy=(x,y,d)=>[x,1+cs*y+sn*d,-sn*y+cs*d]
function atlas(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')
}
function circle(c,x,y,r,fill){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=fill;c.fill()
}
function blend(g,...col){
  col.forEach((x,i)=>g.addColorStop(i/(col.length-1),x))
  return g
}
function texture(c){
  const map=new T.CanvasTexture(c.canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
}
function plate(scene,repaint){
  const solids=new Map()
  let seed=1989
  const rng=()=>((seed=Math.imul(seed,48271)>>>0)/4294967296)
  const image=n=>{
    const t=new T.TextureLoader().load(src(n),repaint)
    t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
    t.wrapS=t.wrapT=T.RepeatWrapping
    return t
  }
  const wood=image('rough_wood.jpg')
  const oak=new T.MeshPhongMaterial({map:wood,vertexColors:true,specular:0x6c4027,shininess:25})
  const flat=new T.MeshPhongMaterial({vertexColors:true,specular:0x644437,shininess:31})
  const brass=new T.MeshPhongMaterial({vertexColors:true,specular:0xffe5a1,shininess:48})
  const lit=new T.MeshBasicMaterial({vertexColors:true})
  const lamp=new T.DirectionalLight(0xffd6a5,2.35)
  lamp.position.set(-3,7,3)
  const sky=new T.DirectionalLight(0xb2d7ff,2.62)
  sky.position.set(4,5,-6)
  scene.add(new T.HemisphereLight(0xfff8e4,0xfdc084,1.07),lamp,sky)
  const spot=new T.PointLight(0xffce89,16,7)
  spot.position.set(2,3.7,1.5)
  scene.add(spot)
  function add(geo,mat,col,x,y,z,rx=0,ry=0,rz=0){
    if(geo.index){const g=geo;geo=g.toNonIndexed();g.dispose()}
    const tint=new T.Color(col),n=geo.attributes.position.count
    const rgb=new Float32Array(n*3)
    for(let i=0;i<n;i++)tint.toArray(rgb,3*i)
    geo.setAttribute('color',new T.BufferAttribute(rgb,3))
    geo.rotateX(rx);geo.rotateY(ry);geo.rotateZ(rz)
    geo.translate(x,y,z)
    if(!solids.has(mat))solids.set(mat,[])
    solids.get(mat).push(geo)
  }
  const box=(m,c,w,h,d,...v)=>add(new T.BoxGeometry(w,h,d),m,c,...v)
  const cylinder=(m,c,a,b,h,...v)=>add(new T.CylinderGeometry(a,b,h,38),m,c,...v)
  const plate=(m,c,w,h,...v)=>add(new T.PlaneGeometry(w,h),m,c,...v)
  const ring=(m,c,r,t,...v)=>add(new T.TorusGeometry(r,t,8,54),m,c,...v)
  function radial(glow){
    const c=atlas(128,128)
    circle(c,64,64,64,blend(c.createRadialGradient(64,64,0,64,64,64),
      ...(glow?['#fffde4','#efb55867','#ffb05222','#ffb03e0d','#ffe25600']:['#100807f9','#140904db','#14080878','#12090522','#11070400'])))
    return new T.MeshBasicMaterial({map:texture(c),vertexColors:true,transparent:true,depthWrite:false,
      blending:glow?T.AdditiveBlending:T.NormalBlending})
  }
  const glow=radial(true),shade=radial(false)
  const shadow=(x,y,z,w,d)=>plate(shade,0xffffff,w,d,x,y+.004,z,-PI/2)
  const back=new T.MeshBasicMaterial({map:image('saturday.webp'),vertexColors:true})
  plate(back,0xfff4e7,17,9.6,-.2,2.6,-6.5)
  box(oak,0x573424,18,1,16,0,-1.22,1)
  // Wainscot, raised shelf, brass rail, recess behind Jan.
  box(oak,0x58341f,18,1.77,1.23,0,.08,-3.91)
  for(let i=-15;i<=15;i++){
    box(oak,i%2?0x8b573b:0x824a36,.486,1.3,.19,i*.493,.08,-3.21)
    box(oak,0x4e2f18,.39,1,.13,i*.493,.08,-3.1)
  }
  box(oak,0x9e5f43,17,.2,1.68,0,1,-3.95)
  box(brass,0xd09c52,17,.055,.042,0,.991,-3.09)
  cylinder(brass,0xa06934,.053,.053,16,0,.52,-2.97,0,0,PI/2)
  for(let i=-6;i<=6;i++)box(brass,0x946030,.055,.083,.28,i,.52,-3.02)
  const darkGlass=new T.MeshPhongMaterial({vertexColors:true,specular:0xac8967,shininess:84})
  const bottle=new T.LatheGeometry([[0,0],[.135,0],[.137,.02],[.137,.47],[.127,.53],[.069,.61],[.052,.72],[.047,.854],[.059,.87],[.056,.91],[0,.91]].map(v=>new T.Vector2(...v)),17)
  function ale(x,y,z,t=1){
    const tint=[0x201710,0x102214,0x262219][Math.floor(rng()*3)]
    add(bottle.clone().scale(t,t,t),darkGlass,tint,x,y,z)
    cylinder(brass,0xbb9951,.057*t,.06*t,.034*t,x,y+.915*t,z)
    if(rng()>.23){
      cylinder(flat,0xe0c391,.139*t,.139*t,.212*t,x,y+.292*t,z)
      cylinder(flat,0x7b3316,.14*t,.14*t,.054*t,x,y+.296*t,z)
    }
    shadow(x,y,z,.63,.64)
  }
  for(let i=0;i<17;i++){
    const sign=i%2?-1:1,x=sign*(2.86+i*.294)
    ale(x,1.1,-3.64+rng()*.45,1+.28*rng())
    ale(x+.29,1.1,-4.06,.81+.47*rng())
  }
  for(let i=0;i<3;i++)ale(1.27+i*.29,1.1,-3.5+rng()*.16,.91+.25*rng())
  // A row of bistro pendants with spun brass shades.
  for(const x of [-5.27,2.6,5.27]){
    const y=2.78,z=-2.41
    cylinder(flat,0x211713,.018,.018,4,x,y+2,z)
    cylinder(brass,0x91592c,.079,.107,.21,x,y+.105,z)
    cylinder(brass,0xac6831,.113,.45,.233,x,y-.11,z)
    cylinder(lit,0xffe8a8,.44,.432,.04,x,y-.24,z)
    plate(glow,0xffcb87,1.8,1.8,x,y-.24,z+.3,-inclination)
  }
  // Small oak cask resting on chocks. A chalk gauge is painted on its head.
  shadow(-1.77,1.1,-3.61,2.27,1.46)
  const cx=-1.77,cy=1.927,cz=-3.574
  for(const sign of [-1,1])box(oak,0xa76d3d,.34,.31,1.24,cx+sign*.45,1.25,cz,0,0,sign*.35)
  cylinder(oak,0x8d593d,.786,.785,1.19,cx,cy,cz,PI/2)
  for(const d of [0,.35,.99])cylinder(brass,0x443326,.796,.796,.12,cx,cy,cz+.507-d,PI/2)
  ring(brass,0x71503d,.764,.038,cx,cy,cz+.61)
  ring(oak,0x8c5b34,.7,.029,cx,cy,cz+.617)
  for(let i=-3;i<=3;i++){
    const u=i*.18
    box(flat,0x2d1b0d,.012,2*Math.sqrt(.66**2-u*u),.012,cx+u,cy,cz+.602)
  }
  cylinder(brass,0xb17b38,.071,.117,.21,cx,cy-.34,cz+.7,PI/2)
  cylinder(brass,0xcd9041,.046,.029,.25,cx,cy-.37,cz+.81)
  cylinder(brass,0xa3773b,.033,.034,.192,cx,cy-.226,cz+.81,0,0,PI/2)
  // Rounded chair backs with oak spindles.
  function chair(x,z,rotation){
    const tr=(a,h,b)=>[x+a*Math.cos(rotation)+b*Math.sin(rotation),h,z-a*Math.sin(rotation)+b*Math.cos(rotation),0,rotation]
    box(oak,0x975536,.78,.1,.68,...tr(0,.18,0))
    for(const sign of [-1,1]){
      box(oak,0x9f6640,.084,2.19,.085,...tr(sign*.333,.405,-.32))
      box(oak,0x724223,.086,.84,.085,...tr(sign*.333,-.224,.286))
      cylinder(brass,0xc69d58,.037,.044,.047,...tr(sign*.333,1.512,-.32))
    }
    for(let i=-2;i<=2;i++)box(oak,0xa26736,.05,.98,.057,...tr(i*.112,.82,-.32))
    box(oak,0x985d39,.62,.22,.085,...tr(0,1.356,-.32))
    box(brass,0x9c7840,.614,.018,.1,...tr(0,1.319,-.32))
  }
  const check=atlas(256,256)
  check.fillStyle='#e0ceaa';check.fillRect(0,0,256,256)
  for(let x=0;x<256;x+=32){
    check.fillStyle='#911e17a6';check.fillRect(x,0,16,256);check.fillRect(0,x,256,16)
  }
  for(let i=0;i<5500;i++){
    check.fillStyle=rng()<.5?'#3109082f':'#fff3c93a'
    check.fillRect(rng()*256,rng()*256,.7,rng()*5)
  }
  const cloth=new T.MeshPhongMaterial({map:texture(check),vertexColors:true,shininess:1})
  function candle(x,y,z){
    cylinder(flat,0x904219,.094,.111,.18,x,y+.09,z)
    cylinder(lit,0xffd184,.078,.083,.109,x,y+.172,z)
    add(new T.SphereGeometry(.035,10,8).scale(1,2,1),lit,0xfffddd,x,y+.245,z)
    plate(glow,0xffbd54,1.08,1.08,x,y+.201,z+.1,-inclination)
    shadow(x,y,z,.51,.43)
  }
  for(const sign of [-1,1]){
    const x=sign*1.66,z=-.31
    chair(x,z-1.32,0)
    chair(x+.99,z-1,-.74)
    chair(x-.99,z-1,.74)
    shadow(x,-.718,z,4.3,4.3)
    cylinder(flat,0x140d0a,.315,.661,.2,x,-.581,z)
    cylinder(oak,0x61402b,.174,.24,1.16,x,.083,z)
    cylinder(oak,0x794229,1.438,1.422,.158,x,.694,z)
    cylinder(brass,0xbc8943,1.445,1.445,.028,x,.734,z)
    cylinder(oak,0xc5865e,1.441,1.448,.048,x,.784,z)
    ring(oak,0xa06a42,1.43,.02,x,.81,z,PI/2)
    plate(cloth,0xd3caba,1.84,1.89,x,.811,z,-PI/2,sign*.32)
    for(let j=0;j<3;j++){
      const X=x+[0,-.609,.609][j],Z=z+[.747,.459,.459][j]
      shadow(X,.812,Z,.552,.59)
      cylinder(flat,0xd6b98f,.208,.21,.012,X,.82,Z)
      ring(flat,0x843621,.173,.013,X,.828,Z,PI/2)
    }
    candle(x+sign*1.077,.823,z-.52)
  }
  // Jan’s sample on the back counter, warm oak in the foreground.
  candle(.81,1.11,-3.51)
  box(oak,0x915833,16,.93,2.29,0,.205,4.35)
  for(let i=0;i<4;i++)box(oak,i%2?0x965637:0xb5683c,16,.072,.62,0,.68,3.413+i*.625)
  box(oak,0x573315,16,.31,4.3,0,.31,7.4)
  box(brass,0xc38742,16,.069,.04,0,.664,3.128)
  for(const x of [-2.647,-3.12,-3.56,3.69,4.1])ale(x,.721,4.62+rng()*.24,1.5+rng()*.29)
  candle(2.28,.721,4.65)
  box(oak,0x502915,1.16,.143,1.06,1.55,.8,4.77,0,-.26)
  box(flat,0xe7c895,1.12,.095,1.04,1.55,.916,4.77,0,-.26)
  for(let i=0;i<2;i++)box(flat,0xeedbb6,.58,.035,1.03,1.27+.56*i,.992,4.699+.141*i,0,-.26,i?-.046:.046)
  for(let i=0;i<8;i++)box(flat,0x71503d,.13+.036*(i%6),.007,.014,1.286-.026*i,1.029,4.428+.094*i,0,-.26)
  cylinder(brass,0x6e401d,.022,.022,.79,1.868,1.041,4.912,.5,0,-1.51)
  plate(cloth,0xfff2db,1.91,1.85,0,.726,4.282,-PI/2,.16)
  shadow(0,.728,4.35,2.08,1.69)
  bottle.dispose()
  for(const [mat,list] of solids){
    const geo=mergeGeometries(list)
    for(const g of list)g.dispose()
    scene.add(new T.Mesh(geo,mat))
  }
}

// Stoneware jug. The rim is pinched into a lip on the left. The spill
// originates at that vertex in world space, even during a drag or tilt.
function pottery(scene){
  const group=new T.Group()
  const form=[[0,0],[.36,.004],[.42,.02],[.42,.074],[.43,.082],[.431,.116],[.525,.248],
    [.572,.446],[.568,.629],[.531,.791],[.418,.979],[.396,1.075],[.423,1.186],[.5,1.325],
    [.502,1.355],[.453,1.354],[.451,1.318],[.362,1.168],[.319,1.079],[.367,.95],[.442,.71],[0,.694]]
  const body=new T.LatheGeometry(form.map(p=>new T.Vector2(...p)),80)
  const pos=body.attributes.position
  for(let i=0;i<pos.count;i++){
    const z=pos.getZ(i),y=pos.getY(i)
    if(pos.getX(i)<0){
      const u=ease((y-1.046)/.315)*Math.exp(-z*z*26)
      pos.setX(i,pos.getX(i)-u*.21)
      pos.setY(i,y+u*.071)
    }
  }
  body.computeVertexNormals()
  const handle=new T.TubeGeometry(new T.CatmullRomCurve3([
    [.366,1.101],[.701,1.186],[.874,1.122],[.859,.879],[.57,.474],[.53,.47]
  ].map(v=>new T.Vector3(...v,0))),29,.082,14,false)
  const glass=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{ink:{value:new T.Color()}},
    vertexShader:`
      varying vec3 p,n;
      void main(){
        p=position;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      uniform vec3 ink;
      varying vec3 p,n;
      float band(float d,float a,float b){return smoothstep(a-.005,a+.005,d)*(1.-smoothstep(b-.005,b+.005,d));}
      void main(){
        vec3 N=normalize(n);
        float h=p.y;
        float noise=fract(sin(dot(floor(p.xy*190.+p.z*85.),vec2(32.585,41.775)))*6412.27);
        float outwards=dot(p.xz,N.xz);
        float rim=max(max(band(h,.071,.114),band(h,1.032,1.119)),smoothstep(1.29,1.326,h));
        float glaze=band(h,.191,.231)+band(h,.254,.27)+band(h,.827,.844)+band(h,.866,.908);
        float fres=1.-abs(N.z);
        float pat=sin(atan(p.z,p.x)*18.);
        float petal=band(h,.515,.71);
        float strip=1.-smoothstep(.007,.016,abs(h-.554-.084*pat));
        float inkMark=max(max(glaze,rim),strip);
        vec3 c=mix(vec3(.949,.822,.647),ink,inkMark);
        c*=.62+.68*max(0.,dot(N,normalize(vec3(-.56,.7,.52))));
        c*=.882+.13*noise;
        c*=.47+.53*smoothstep(.0,.48,h);
        float window=band(N.x,-.86,-.75)+band(N.x,-.72,-.498)+band(N.x,.754,.83);
        window*=1.-band(N.y,.14,.194);
        c+=vec3(.74,.851,.96)*window*(.16+.51*fres);
        c+=vec3(.87,.65,.306)*(.83*pow(max(0.,dot(N,normalize(vec3(.45,.225,.851)))),25.));
        c+=vec3(1.,1.,.86)*(.8*pow(max(0.,dot(N,normalize(vec3(.457,.232,.855)))),177.));
        c+=vec3(.92,.855,.74)*pow(fres,3.)*.43;
        c*=outwards<-.22?.43:1.;
        gl_FragColor=vec4(c,1.);
      }`
  })
  group.add(new T.Mesh(body,glass),new T.Mesh(handle,glass))
  const surface=new T.Mesh(new T.CircleGeometry(.4,54),new T.MeshBasicMaterial({color:0xb16717,side:T.DoubleSide}))
  surface.rotation.x=-PI/2;surface.position.y=1.223
  group.add(surface)
  const foam=new T.Mesh(new T.TorusGeometry(.392,.012,6,48),new T.MeshBasicMaterial({color:0xf4ce89}))
  foam.rotation.x=-PI/2;foam.position.y=1.226
  group.add(foam)
  const stream=new T.Mesh(new T.CylinderGeometry(.043,.029,1,12),new T.MeshPhongMaterial({
    color:0xf39c21,specular:0xffe7ac,shininess:29}))
  stream.visible=false
  scene.add(group,stream)
  const up=new T.Vector3(0,1,0)
  function pose(x,y,angle,size,target,kind,dir=1){
    group.scale.set(size*dir,size,size)
    group.position.set(...xy(x,y-.572*size,5.67))
    group.rotation.z=angle
    glass.uniforms.ink.value.set(({house:0x284166,young:0x275531,return:0x79240f})[kind]||0x284166).convertLinearToSRGB()
    surface.material.color.set(colours[kind]||colours.house)
    surface.visible=foam.visible=Math.abs(angle)<.44
    stream.visible=!!target
    if(target){
      const tip=group.localToWorld(new T.Vector3(-.71,1.418,0))
      const end=new T.Vector3(...xy(target[0],target[1],5.62))
      stream.position.lerpVectors(tip,end,.5)
      stream.quaternion.setFromUnitVectors(up,end.sub(tip).normalize())
      stream.scale.y=stream.position.distanceTo(tip)*2
    }
  }
  return {pose,group}
}

function glasses(scene){
  // A slightly tapered ridged tumbler, full or empty. Specular bands and a
  // translucent foot remain visible when the newly poured beer is still.
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
      attribute float level;
      attribute float shade;
      varying vec2 st;
      varying float fill,tone;
      void main(){
        fill=level;tone=shade;
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 st;
      varying float fill,tone;
      float band(float x,float k){return 1.-smoothstep(k-.024,k+.024,abs(x));}
      void main(){
        float u=(st.x-.5)*2.,v=st.y;
        float x=u/(.66+.27*v);
        float r=abs(x);
        float top=sqrt(1.-min(1.,x*x));
        float a=.07*top;
        float wall=1.-smoothstep(.954,1.02,r);
        float f=band(v-.1+.038*top,.029);
        float lip=band(abs(v-.89)-a,.014);
        float vert=band(r-.93,.061)+.82*band(x-.65,.052)+band(x+.76,.079);
        float bars=sin(32.*x)*.5+.5;
        float glint=.77*lip+.57*f+.53*vert+.25*bars*(1.-smoothstep(.15,.42,v));
        float h=.178+fill*.623;
        float beer=smoothstep(.14,.177,v)*(1.-smoothstep(h+a*.6,h+a,v))*(1.-smoothstep(.79,.88,r))*step(.006,fill);
        float head=band(v-h+a*.44,.029);
        vec3 c=vec3(.46,.45,.39);
        vec3 b=mix(vec3(.98,.541,.116),vec3(.971,.773,.29),step(.8,tone));
        b=mix(b,vec3(.79,.27,.086),step(1.9,tone));
        b*=.68+.31*top+.16*(1.-v);
        b+=.16*band(v-.225,.033);
        c=mix(c,b+vec3(.37,.47,.38)*head,beer);
        c+=vec3(1.,.951,.848)*glint;
        float alpha=wall*clamp(beer+.258+.91*glint,0.,1.);
        alpha*=smoothstep(.026,.076,v)*(1.-smoothstep(.9+a,.938+a,v));
        gl_FragColor=vec4(c,alpha);
      }`
  })
  const geo=new T.PlaneGeometry(1,1)
  const level=new T.InstancedBufferAttribute(new Float32Array(7),1)
  const shade=new T.InstancedBufferAttribute(new Float32Array(7),1)
  geo.setAttribute('level',level)
  geo.setAttribute('shade',shade)
  const group=new T.InstancedMesh(geo,material,7)
  group.frustumCulled=false
  group.renderOrder=4
  scene.add(group)
  const matrix=new T.Matrix4()
  return {group,display(cups){
    group.count=cups.length
    for(const [i,{x,y,t,kind}] of cups.entries()){
      matrix.makeRotationX(-inclination)
      matrix.scale(new T.Vector3(.39,.637,1))
      matrix.setPosition(...xy(x,y,3))
      group.setMatrixAt(i,matrix)
      level.setX(i,t)
      shade.setX(i,kind==='return'?2:kind==='young'?1:0)
    }
    group.instanceMatrix.needsUpdate=level.needsUpdate=shade.needsUpdate=true
  }}
}

function glassList(p,show){
  const result=[]
  for(let i=0;i<3;i++){
    const seat=p.targets[i]
    const [ax]=stops[i]
    const n=i===2?1:Math.max(1,Math.min(3,seat.people))
    const filling=i===show.id
    for(let j=0;j<n;j++){
      const x=ax+(i===2?0:[0,-.609,.609][j]),y=i===2?1.527:j===0?-.078:.061
      const t=seat.served?(filling?ease((show.t-.36-j*.067)/.235):1):0
      result.push({x,y,t,kind:seat.kind})
    }
  }
  return result
}
// Convert a gesture or a committed pour into one pose shared by both
// renderers. The smaller pitcher at the back is carried away from camera.
function movement(anim,d,now,kind){
  if(d&&d.jug&&d.moved)return {x:d.x,y:d.y,id:-1,size:.83,angle:d.x*.05,kind}
  if(!anim)return {x:hand[0],y:hand[1],id:-1,size:1,angle:0,kind}
  const {id,start,from}=anim
  const t=clamp((now-start)/1070)
  const back=ease((t-.72)/.28)
  const out=ease(t/.34)
  const pour=ease((t-.166)/.208)*(1-ease((t-.603)/.18))
  const [ax]=stops[id]
  const sign=id===1?-1:1
  const top=id===2?1.762:.146
  const onto=1-back
  const x=(from[0]*(1-out)+(ax+sign*.806)*out)*onto+hand[0]*back
  const y=(from[1]*(1-out)+(top+.73)*out)*onto+hand[1]*back+.38*Math.sin((out-back)*PI)
  return {x,y,id,t,size:1-.36*(out-back),angle:sign*1.143*pour,
    target:pour>.86?[ax,top-.23*(1-ease((t-.35)/.24))]:null,kind:anim.kind,sign}
}
function cameo(c,people,slot,x,y,r,lit){
  c.save()
  c.shadowColor='#0a0502';c.shadowBlur=r*.24;c.shadowOffsetY=r*.06
  circle(c,x,y,r,'#26160b')
  c.shadowColor='transparent'
  const trim=blend(c.createLinearGradient(x-r*.7,y-r,x+r*.46,y+r),'#98582a','#fdcf81','#895425','#d5a35f')
  circle(c,x,y,r*.987,trim);circle(c,x,y,r*.929,'#362316')
  circle(c,x,y,r*.909,'#e5c180')
  if(people.naturalWidth){
    circle(c,x,y,r*.889,'#664a34');c.clip()
    const w=people.naturalWidth/3
    if(slot===6&&people.lea.naturalWidth)c.drawImage(people.lea,124,3,650,650,x-r*.96,y-r*.96,r*1.92,r*1.92)
    else c.drawImage(people,w*(slot%3),w*Math.floor(slot/3),w,w,x-r*.96,y-r*.88,r*1.92,r*1.92)
    const patina=blend(c.createRadialGradient(x-r*.1,y-r*.24,r*.43,x,y,r),'#ffb44f0a','#c54f0e26','#2f190dc7')
    circle(c,x,y,r,patina)
    if(!lit)circle(c,x,y,r,'#140f0a70')
  }
  c.restore()
}
function caption(c,x,y,w,h,text,warm,done,selected){
  c.save()
  const gold=warm||selected
  c.beginPath()
  c.roundRect(x-w/2,y-h/2,w,h,h*.17)
  c.shadowColor=selected?'#ffe17f':'#0b0603'
  c.shadowBlur=selected?h*.56:4
  c.shadowOffsetY=selected?0:2
  c.fillStyle=gold?blend(c.createLinearGradient(x,y-h*.5,x,y+h*.5),'#fff0be','#e3ac59'):
    done?'#20392e':'#23180f'
  c.fill()
  c.lineWidth=h*.045
  c.strokeStyle=gold?'#6e462a':done?'#cfe7b1':'#b08a57'
  c.stroke()
  c.shadowColor='transparent'
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold '+h*.696+'px Georgia,serif'
  c.fillStyle=gold?'#271306':'#f7e2b9'
  c.fillText(text,x-(done?h*.216:0),y+h*.059,w-h*(done?.86:.32))
  if(done){
    c.beginPath()
    c.moveTo(x+w*.5-h*.63,y);c.lineTo(x+w*.5-h*.49,y+h*.129);c.lineTo(x+w*.5-h*.246,y-h*.151)
    c.strokeStyle='#c5e0ad';c.lineWidth=h*.07;c.stroke()
  }
  c.restore()
}
// Keep Jan's eyes below the recipe strip when the phone is on its side.
// All four projections (room, chalk, touch, and atlas) share this framing.
function frameRoom(w,h){
  const unit=Math.min(w/6.38,h/6.88)
  return {unit,offset:Math.max(0,3.79-h/(2*unit))}
}
function signs(c,people,p,pose,hover){
  const w=c.canvas.width,h=c.canvas.height,{unit,offset}=frameRoom(w,h)
  c.clearRect(0,0,w,h)
  c.save()
  c.translate(w/2,h/2+offset*unit)
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#fff6d3';c.shadowColor='#210f03';c.shadowBlur=4
  c.font='bold '+unit*.544+'px Caveat,Georgia'
  c.fillText(p.number,-1.805*unit,-2.465*unit)
  c.shadowColor='transparent'
  const n=Math.max(1,p.max)
  for(let j=0;j<n;j++){
    c.beginPath()
    c.moveTo((-2.165+j*.81/n)*unit,-2.171*unit)
    c.lineTo((-2.16+(j+.75)*.81/n)*unit,-2.18*unit)
    c.lineCap='round'
    c.strokeStyle=j<p.stock?'#ffdb87':'#3b2012'
    c.lineWidth=unit*.07
    c.stroke()
  }
  for(let i=0;i<3;i++){
    const seat=p.targets[i],jan=i===2
    const open=seat.available&&p.active
    const lit=open||seat.served||!p.active
    const x=stops[i][0]*unit,y=-(jan?2.583:.981)*unit
    const r=(jan?.423:.523)*unit
    const selected=i===hover&&open
    const arrive=i===pose.id?Math.sin(PI*pose.t):0
    const bounce=i===pose.id?Math.sin(tau*pose.t)*arrive:0
    const grow=i===pose.id?ease((pose.t-.36)/.41):1
    if(!jan&&seat.people>=2){
      const pop=seat.people===2?grow:1
      if(pop>.03)cameo(c,people,i===0?3:5,x-unit*.736,y+.057*unit,r*.692*pop,lit)
    }
    if(!jan&&seat.people>=3&&grow>.03)cameo(c,people,i===0?4:6,x+unit*.736,y+.057*unit,r*.692*grow,lit)
    cameo(c,people,seat.name==='Visitor'?(i===0?3:5):[0,2,1][i],x,y+.09*bounce*unit,r*(selected?1.119:1+arrive*.056),lit)
    caption(c,x,-(jan?1.922:.319)*unit,(jan?1.296:1.867)*unit,.434*unit,seat.name,open,seat.served,selected)
  }
  c.restore()
}

function rich(canvas,people,repaint,context){
  const scene=new T.Scene()
  scene.background=new T.Color(0x211411)
  const camera=new T.OrthographicCamera(-4,4,4,-4,.1,44)
  camera.position.set(...xy(0,0,17));camera.lookAt(0,1,0)
  const renderer=new T.WebGLRenderer({canvas,context})
  plate(scene,repaint)
  const jug=pottery(scene),cups=glasses(scene)
  const c=atlas(1024,1024)
  const map=texture(c)
  map.generateMipmaps=false
  map.minFilter=T.LinearFilter
  const hud=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}))
  hud.rotation.x=-inclination
  hud.renderOrder=6
  scene.add(hud)
  let last
  function resize(w,h,dpr){
    const {unit:u,offset}=frameRoom(w,h)
    renderer.setSize(Math.round(w*dpr),Math.round(h*dpr),false)
    camera.left=-(camera.right=w/(2*u))
    camera.top=h/(2*u)+offset;camera.bottom=-h/(2*u)+offset
    camera.updateProjectionMatrix()
    hud.position.set(...xy(0,offset,3.792))
    hud.scale.set(w/u,h/u,1)
    const factor=Math.min(2.45,1220/Math.max(w,h))
    map.dispose()
    c.canvas.width=Math.round(w*factor);c.canvas.height=Math.round(h*factor)
    last=null
  }
  function draw(p,j,hover){
    jug.pose(j.x,j.y,j.angle,j.size,j.target,j.kind,j.sign)
    cups.display(glassList(p,j))
    const id=j.id>=0?null:JSON.stringify([p,hover,people.naturalWidth,people.lea.naturalWidth])
    if(!id||last!==id){signs(c,people,p,j,hover);map.needsUpdate=true;last=id}
    renderer.render(scene,camera)
  }
  function dispose(){
    const parts=new Set()
    scene.traverse(o=>{
      if(o.isInstancedMesh)parts.add(o)
      if(o.geometry)parts.add(o.geometry)
      if(o.material)parts.add(o.material)
      if(o.material?.map)parts.add(o.material.map)
    })
    for(const p of parts)p.dispose()
    renderer.dispose();renderer.forceContextLoss()
  }
  return {resize,draw,dispose}
}

export function rosaStage(canvas,{moving,onServe}){
  const context=!document.body.classList.contains('fallback')&&canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'})
  const real=!!context
  const people=new Image()
  let w,h,room,anim,drag,state,frame,gone=false,hover=-1
  const listeners=new AbortController()
  function request(){
    if(!gone&&!frame)frame=requestAnimationFrame(update)
  }
  people.lea=new Image()
  people.lea.onload=people.onload=request;people.lea.src=src('lea.webp');people.src=src('guests97.webp')
  room=real?rich(canvas,people,request,context):still(canvas,people,request)
  function draw(p){
    if(state&&state.year===p.year&&moving()){
      const id=p.targets.findIndex((seat,i)=>seat.served&&!state.targets[i]?.served)
      if(id>=0)anim={id,start:performance.now(),from:drag?.moved?[drag.x,drag.y]:hand,kind:p.targets[id].kind||state.kind}
      if(p.targets.some((s,i)=>!s.served&&state.targets[i].served))anim=null
    }else anim=null
    state=p
    request()
  }
  function update(now){
    frame=0
    if(!state||gone||document.hidden)return
    const b=canvas.getBoundingClientRect()
    const width=Math.round(b.width),height=Math.round(b.height)
    if(!width||!height)return
    if(w!==width||h!==height){
      w=width;h=height
      room.resize(w,h,Math.min(2,devicePixelRatio||1,1344/Math.max(w,h)))
    }
    if(anim&&(now-anim.start>1070||!moving()))anim=null
    room.draw(state,movement(anim,drag,now,state.kind),hover)
    if(anim)request()
  }
  const on=(obj,ev,cb)=>obj.addEventListener(ev,cb,{signal:listeners.signal})
  function where(e){
    const b=canvas.getBoundingClientRect(),{unit:u,offset}=frameRoom(b.width,b.height)
    const x=(e.clientX-b.left-b.width*.5)/u,y=offset-(e.clientY-b.top-b.height*.5)/u
    const id=Math.abs(x)<1.04&&y>=1.34&&y<=3.37?2:
      Math.abs(x)>.315&&Math.abs(x)<3.29&&y>=-.891&&y<=1.633?(x<0?0:1):-1
    const jug=Math.abs(x-hand[0])<1.148&&Math.abs(y-hand[1])<1.075
    return {x,y,jug,id}
  }
  const available=id=>state?.active&&state.targets[id]?.available
  function cancel(){
    drag=null;hover=-1;canvas.style.cursor=''
    request()
  }
  const initial=canvas.style.touchAction
  canvas.style.touchAction='none'
  on(canvas,'pointerdown',e=>{
    if(gone||drag||!e.isPrimary||e.button!==0||!state?.active)return
    const q=where(e)
    if(!q.jug&&!available(q.id))return
    canvas.setPointerCapture(e.pointerId)
    drag={...q,sx:q.x,sy:q.y,pointer:e.pointerId}
    hover=q.id;request()
  })
  on(canvas,'pointermove',e=>{
    if(gone||!state?.active)return
    const q=where(e)
    if(!drag){
      if(e.pointerType==='mouse')canvas.style.cursor=q.jug?'grab':available(q.id)?'pointer':''
      return
    }
    if(e.pointerId!==drag.pointer)return
    if(Math.hypot(q.x-drag.sx,q.y-drag.sy)>.15)drag.moved=true
    if(drag.moved&&drag.jug){
      drag.x=q.x;drag.y=q.y
      anim=null
      canvas.style.cursor='grabbing'
    }
    hover=q.id
    request()
  })
  on(canvas,'pointerup',e=>{
    if(drag?.pointer!==e.pointerId)return
    const q=where(e)
    if(available(q.id)&&(drag.jug||!drag.moved&&q.id===drag.id))onServe(q.id)
    cancel()
  })
  for(const ev of ['pointercancel','lostpointercapture'])on(canvas,ev,e=>{if(drag?.pointer===e.pointerId)cancel()})
  on(window,'blur',cancel)
  on(document,'visibilitychange',cancel)
  function dispose(){
    listeners.abort()
    gone=true
    people.lea.onload=people.onload=null
    canvas.style.cursor=''
    canvas.style.touchAction=initial
    cancelAnimationFrame(frame)
    room.dispose()
  }
  return {real,draw,dispose}
}

// On devices without WebGL the atlas contains the empty café and three
// transparent jugs rendered from the same meshes. Service, guest arrivals,
// remaining stock, glasses, gesture hit tests and pouring stay interactive.
function still(canvas,people,repaint){
  const c=canvas.getContext('2d'),overlay=atlas(10,10)
  const art=new Image()
  art.onload=repaint
  art.src=src('rosa-bar.webp')
  let w,h,u,origin
  function resize(width,height,dpr){
    w=overlay.canvas.width=canvas.width=Math.round(width*dpr)
    h=overlay.canvas.height=canvas.height=Math.round(height*dpr)
    const frame=frameRoom(w,h)
    u=frame.unit
    origin=h/2+frame.offset*u
  }
  function glass(cup){
    const {x,y,t,kind}=cup
    c.save()
    c.translate(x,-y)
    c.beginPath();c.moveTo(-.179,-.244)
    c.lineTo(-.124,.244)
    c.quadraticCurveTo(0,.291,.124,.244)
    c.lineTo(.179,-.244)
    c.closePath()
    c.lineWidth=.015
    c.fillStyle=blend(c.createLinearGradient(-.18,0,.18,0),'#fff7d5d7','#fff7d527','#fff7d554','#ece7e10e','#ffeac2c2')
    c.fill()
    c.strokeStyle='#fff8e4dc';c.stroke()
    if(t>0){
      const level=.169-.355*t
      c.beginPath();c.moveTo(-.096,.18)
      c.lineTo(-.105-.042*t,level);c.lineTo(.105+.042*t,level);c.lineTo(.096,.18)
      c.closePath()
      c.fillStyle=blend(c.createLinearGradient(-.165,0,.165,0),colours[kind]||colours.house,
        kind==='return'?'#eb7424':kind==='young'?'#ffe472':'#f3a22a',colours[kind]||colours.house)
      c.fill()
      c.beginPath();c.ellipse(0,level,.105+.042*t,.023,0,0,tau);c.fill()
      c.strokeStyle='#fff2c7';c.lineWidth=.016;c.stroke()
    }
    c.beginPath();c.ellipse(0,-.244,.175,.032,0,0,tau)
    c.moveTo(-.132,-.2);c.lineTo(-.092,.2)
    c.strokeStyle='#fff7e7af';c.lineWidth=.015;c.stroke()
    c.restore()
  }
  function draw(p,j,hover){
    c.fillStyle='#22150c';c.fillRect(0,0,w,h)
    c.save();c.translate(w/2,origin);c.scale(u,u)
    if(art.naturalWidth)c.drawImage(art,0,0,1860,1200,-7.75,-5,15.5,10)
    for(const cup of glassList(p,j))glass(cup)
    c.restore()
    signs(overlay,people,p,j,hover)
    c.drawImage(overlay.canvas,0,0)
    if(!art.naturalWidth)return
    c.save()
    c.translate(w/2+j.x*u,origin-j.y*u)
    c.scale(u*j.size,u*j.size)
    c.rotate(-j.angle)
    c.scale(j.sign||1,1)
    if(j.target){
      const m=c.getTransform().inverse()
      const point=m.transformPoint(new DOMPoint(w/2+j.target[0]*u,origin-j.target[1]*u))
      c.beginPath();c.moveTo(-.71,-.687);c.lineTo(point.x,point.y)
      c.strokeStyle='#fab544';c.lineWidth=.056;c.stroke()
    }
    const slot=j.kind==='young'?1:j.kind==='return'?2:0
    c.drawImage(art,413*slot,1200,412,372,-191/206.67,-186/206.67,412/206.67,372/206.67)
    c.restore()
  }
  return {resize,draw,dispose(){art.onload=null}}
}
