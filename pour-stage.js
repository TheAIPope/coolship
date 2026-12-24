// A fair stall. The brass key, glass, jet and meniscus share one model space
// in centimetres. Thin screen-facing measures read the front of the liquid,
// including the slope of the glass. No postprocessing or extra render pass.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {sampleCock} from './drawtap.js'

const {PI,sin,cos,min,max}=Math
const clamp=(v,a=0,b=1)=>max(a,min(b,v))
// Radius inside the tumbler is 5.52 + 0.108 * h. Invert the volume of
// that frustum so every requested fraction has exactly one waterline.
const floor=1.86,slope=.108,base=5.52,capacity=19.24
const shape=(1+slope*capacity/base)**3-1
const height=t=>base/slope*(Math.cbrt(1+shape*clamp(t))-1)
const radius=h=>base+slope*h
const top=31.7,span=33.2,nose=23.8,angle=.041,tilt=sin(angle),c=cos(angle)
const level=h=>c*(floor+h)-tilt*radius(h)
const bgWidth=80
const film=(w,h)=>{
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d')
}
function fade(g,...ink){
  ink.forEach((color,i)=>g.addColorStop(i/(ink.length-1),color))
  return g
}
function glow(g,x,y,r,...colors){
  g.fillStyle=fade(g.createRadialGradient(x,y,0,x,y,r),...colors)
  g.fillRect(x-r,y-r,2*r,2*r)
}
function oval(g,x,y,w,h,paint){
  g.fillStyle=paint;g.beginPath();g.ellipse(x,y,w,h,0,0,2*PI);g.fill()
}
function path(g,points,ink){
  g.fillStyle=ink;g.beginPath()
  for(const [x,y] of points)g.lineTo(x,y)
  g.closePath();g.fill()
}
// A baked shallow-focus plate. The sharp cask in front, bottles, points
// of light, wood grain and glass highlights never require a blur pass per frame.
function bar(g,images,venue){
  const {width:w,height:h}=g.canvas, k=h/span
  const tone=['#ed933d','#7bb3bf','#c7593d','#bc8532','#89b8d3'][venue]||'#ed933d'
  g.save();g.setTransform(k,0,0,k,w/2,0)
  g.fillStyle='#291a13';g.fillRect(-41,0,82,34)
  if(images.bar.naturalWidth){
    g.save()
    g.filter='blur(8px)'
    for(const sign of [-1,1]){
      g.save()
      g.scale(sign,1)
      if(sign<0)g.translate(42,0)
      g.drawImage(images.bar,sign<0?-42:-2,-5,47,44)
      g.restore()
    }
    g.restore()
  }
  g.fillStyle='#140904ab';g.fillRect(-41,0,82,34)
  glow(g,0,17,27,'#0d0604ed','#1e0c05bb','#13090400')
  for(const n of [-1,1]){
    g.save();g.scale(n,1)
    for(let i=0;i<21;i++){
      const x=9.2+(i*11.89+6*n)%29, y=2+((i+1)*13.34+4*n+n*venue)%22
      const r=.12+.42*(1+cos(i*8.3+venue*n))*.5
      glow(g,x,y,r*3.3,tone+'80',tone+'27',tone+'00')
      oval(g,x,y,r,r,i%3?'#ffc98a90':'#fff8c979')
    }
    for(let i=0;i<2;i++){
      const x=12.25+12*i+n*.45,y=10+2.7*i+.4*n
      glow(g,x,y,10,tone+'ba',tone+'55',tone+'00')
      glow(g,x,y,3.4,'#ffffe8','#ffde85af','#ef831900')
      oval(g,x,y,.72,.93,'#fff7cb')
    }
    g.restore()
  }
  // Projecting stave ends above the stopcock and a ring of iron.
  g.save()
  const ring=20
  g.translate(0,-8.65)
  g.shadowColor='#090402';g.shadowBlur=26;g.shadowOffsetY=16
  oval(g,0,0,ring,ring,'#1f100a')
  g.shadowBlur=0;g.shadowOffsetY=0
  g.beginPath();g.arc(0,0,ring,0,2*PI);g.clip()
  if(images.head.naturalWidth){
    const i=[0,2,4,3,1][venue]||0
    g.drawImage(images.head,i%3*512,Math.floor(i/3)*512,512,512,-ring,-ring,ring*2,ring*2)
  }else{
    for(let x=-19;x<20;x+=2.4){g.fillStyle='#694026';g.fillRect(x,0,2.28,20)}
  }
  g.fillStyle=fade(g.createLinearGradient(-16,0,16,0),'#1506019a','#ffab4918','#36130022','#150601c9')
  g.fillRect(-20,0,40,20)
  glow(g,0,14.4,6,'#1a0b04ff','#1c0905c0','#1a0b0400')
  g.restore()
  glow(g,-12.5,9.5,8,'#ffc67a5b','#ff9d3200')
  glow(g,12,9.5,9,tone+'50',tone+'00')
  const edge=top-2
  g.fillStyle='#532f19';g.fillRect(-40,edge,80,5)
  if(images.oak.naturalWidth){
    g.save();g.translate(0,edge);g.rotate(PI*.5)
    g.drawImage(images.oak,0,-40,5,80);g.restore()
  }
  g.fillStyle=fade(g.createLinearGradient(0,edge,0,34),'#542705dd','#64301195','#4d1e05b2','#340f01c4')
  g.fillRect(-40,edge,80,5)
  g.save();g.translate(0,top);g.scale(1,.13)
  for(const x of [-12,12])glow(g,x,1,6.6,'#ffcf68b4','#f9af4c54','#cf6f1b00')
  g.restore()
  // A brass edged drip tray beneath the glass.
  path(g,[[-14,edge+.5],[14,edge+.5],[15.5,32.84],[-15.5,32.84]],'#331602')
  path(g,[[-13.85,edge+.54],[13.85,edge+.54],[15.15,32.7],[-15.15,32.7]],'#b78340')
  path(g,[[-13.5,edge+.65],[13.5,edge+.65],[14.64,32.58],[-14.64,32.58]],'#2a170b')
  for(let x=-13;x<=13;x+=.5){
    g.fillStyle='#895824';g.fillRect(x,edge+.74,.24,1.97)
    g.fillStyle='#e3aa61';g.fillRect(x,edge+.74,.065,1.86)
  }
  g.fillStyle=fade(g.createLinearGradient(-14,0,14,0),'#684018','#f6d180','#754318','#a96618','#f4c370','#673d13')
  g.fillRect(-15.1,32.7,30.2,.11)
  g.restore()
}

function aim(q){
  const center=height(q.target)
  const y=level(center)
  return {y,half:radius(center)+.56,low:y-level(height(q.target-q.margin)),high:level(height(q.target+q.margin))-y}
}
function widthFor(a){return max(span,20.6/a)}
const varying=`
  varying vec3 N,P;
  varying vec2 st;
  uniform float t,fill,ruby,flow,flavor,sway;
  float bell(float x,float w){return w*w/(x*x+w*w);}
  float grain(vec2 p){
    vec3 a=fract(vec3(p.xyx)*.1031);
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
  vec3 dye(float mixR){
    return mix(vec3(.04,.46,2.24),vec3(.29,2.59,1.74),mixR);
  }
`
function effect(uniforms,shader,motion='',transparent=false){
  return new T.ShaderMaterial({uniforms,transparent,depthWrite:!transparent,vertexShader:varying+`
    void main(){
      st=uv;
      N=normalMatrix*normal;
      P=position;
      ${motion}
      vec4 eye=modelViewMatrix*vec4(P,1.);
      gl_Position=projectionMatrix*eye;
    }`,fragmentShader:varying+'void main(){'+shader+'}'})
}
const glass=`
  vec3 n=normalize(N);
  float x=n.x,y=P.y;
  float foot=1.-smoothstep(.66,2.44,y);
  float rim=bell(y-21.36,.103)+.28*bell(y-21.14,.13);
  float fresnel=pow(1.-abs(n.z),3.);
  
  // Dark cuts in the thick base, a rolled rim and vertical window lights.
  float ring=.44*bell(y-.41,.15)+.52*bell(y-1.75,.091)+.33*bell(y-1.5,.11);
  float roll=(1.-.65*bell(y-14.3,.33))*(.84+.16*sin(y*.48+5.*x));
  float cold=.38*bell(x+.66,.035)+.19*bell(x+.59,.06)+.15*bell(x+.83,.044);
  float warm=.31*bell(x-.72,.031)+.49*bell(x-.91,.033);
  vec3 light=(vec3(.80,.93,1.)*cold+vec3(1.,.79,.46)*warm)*roll;
  light+=vec3(.99,.94,.82)*((ring+.64*rim)*(.43+bell(x-.23,.29)+bell(x+.56,.18))+.52*fresnel);
  light+=vec3(1.,.74,.38)*.26*bell(x-.48,.055)*bell(y-16.,2.3);
  light+=vec3(1.,.83,.59)*.15*bell(y-20.6,.13);
  light+=foot*min(1.,fill*.25)*exp(-dye(ruby))*bell(x,.45)*.65;
  float edge=smoothstep(.865,.995,abs(x));
  float a=clamp(.048+max(light.b,light.r)+.34*foot+.49*edge+.18*fresnel,0.,1.);
  gl_FragColor=vec4((light+vec3(.18,.16,.13)*a)/a,a);
`
const beerMove=`
  float lift=P.y;
  float dist=length(P.xz*7.);
  P.y*=fill;
  P.y+=lift*min(1.,fill)*(.07*flow*sin(dist*2.9-t*27.)+.16*sway*P.x);
  P.xz*=5.52+.108*P.y;
`
const beer=`
  vec3 n=normalize(N);
  float x=n.x;
  float u=st.y;
  
  vec3 light=exp(-dye(ruby)*(.88+.78*max(n.z,0.)+.54*u+.35*x));
  float upper=fill-P.y;
  vec3 color=light*vec3(.98,.92,.93);
  color*=1.-.36*bell(x-.65,.24)-.24*bell(upper,.79);
  vec3 gold=vec3(1.,.63,.23);
  color+=mix(gold,vec3(1.,.12,.11),ruby)*(.25*bell(P.y-.26,.91)+.16*bell(x+.8,.11));
  color+=exp(-dye(ruby)*.61)*.26*bell(x+.3,.17)*bell(u,.48);
  vec2 p=vec2(x*16.,P.y*1.52-t*3.4);
  p.x+=.14*sin(p.y*.55);
  p.y+=grain(vec2(floor(p.x),.7))*19.;
  float bead=smoothstep(.74,1.,grain(floor(p)))*bell(length(fract(p)-.5),.09);
  color+=vec3(1.,.86,.69)*bead*.74;
  float speck=grain(floor(P.xy*9.));
  float cap=.11+.12*flow+.016*cos(P.x*5.-t*4.);
  vec3 head=mix(vec3(1.,.94,.81),vec3(1.,.84,.77),ruby)*(.84+.22*speck);
  float foam=1.-smoothstep(cap-.06,cap+.18*speck+.022,upper);
  if(n.y>.75){
    float r=length(P.xz);
    float edge=5.52+.108*fill-r;
    float grainy=grain(floor(P.xz*8.));
    float wave=sin(r*4.-t*25.)*(.42+.58*grainy);
    float froth=.87*bell(edge-.12,.2+.45*grainy)+flow*bell(r,2.)*(.48+grainy*.72);
    color=mix(exp(-dye(ruby)*.66)*vec3(1.,.96,.93)+gold*(.16*wave*flow+.21*bell(P.x+3.,1.1)),head,min(1.,froth));
  }else color=mix(color,head,foam*min(1.,fill*2.));
  gl_FragColor=vec4(color+.022*(grain(gl_FragCoord.xy)-.5),1.);
`
const jetMove=`
  float d=(1.-st.y)*max(0.,22.1-fill);
  float age=(sqrt(60.*60.+1962.*d)-60.)/981.;
  P.xz*=.484*sqrt(1./(1.+16.*age))*(1.+.038*sin(t*47.-age*47.));
  P.x+=.024*sin(t*28.-age*28.);
  P.y=-d;
`
const jet=`
  float x=normalize(N).x;
  vec3 shine=vec3(1.,.95,.78)*(.67*bell(x+.62,.13)+.31*bell(x-.5,.15));
  gl_FragColor=vec4(shine+exp(-dye(flavor)*(.75+x*.36+.12*sin(P.y*2.13+t*44.))),1.);
`
const sprayMove=`
  float speed=27.+26.*fract(st.y*.633);
  float age=fract(t*490.5/speed+st.y*.71)*speed/490.5;
  P.xz+=(.38+age*19.)*vec2(cos(st.y*2.4),sin(st.y*2.4));
  P.y+=fill+speed*age-490.5*age*age;
`
const spray=`
  float flash=max(0.,dot(normalize(N),normalize(vec3(-.7,.5,.6))));
  gl_FragColor=vec4(mix(exp(-dye(flavor)*.76),vec3(1.,.98,.92),.39+flash*.54),1.);
`
const tray=`
  float r=length(P.xz);
  vec3 color=vec3(.046,.012,.005)+exp(-dye(ruby)*.82)*bell(r-7.2,1.62)*smoothstep(-3.,5.,P.z)*min(1.,fill*.29);
  gl_FragColor=vec4(color,.9*(1.-smoothstep(5.6,11.7,r)));
`
const targetBand=`
  float x=abs(P.x),y=P.y;
  float edge=goal.x;
  float d=x-edge;
  float across=abs(y);
  // Bright gold foil carries a dark hairline on the bright and dark beers.
  float lit=step(-goal.y,y)*step(y,goal.z);
  vec3 gold=mix(vec3(.99,.67,.16),vec3(1.,.92,.58),.4+.45*bell(y,.18));
  float a=lit*(.19+.49*smoothstep(-.97,-.03,d));
  vec3 color=gold;
  float rim=min(abs(y-goal.z),abs(y+goal.y));
  if(rim<.061){a=.87;color=vec3(1.,.84,.32);}
  if(across<.136){color=vec3(.22,.09,.015);a=.9;}
  if(across<.064){color=vec3(1.,.99,.74);a=1.;}
  if(d>0.){
    float k=d-.2-across*1.4;
    a=0.;
    if(k>-.16 && d<1.91){color=vec3(.22,.09,.015);a=1.;}
    if(k>0. && d<1.75){color=gold;a=1.;}
  }
  gl_FragColor=vec4(color,a);
`
function build(renderer,bg){
  const scene=new T.Scene()
  const camera=new T.OrthographicCamera(-20,20,top,top-span,.1,200)
  camera.position.set(0,100*tilt,100*c);camera.lookAt(0,0,0)
  const texture=new T.CanvasTexture(bg.canvas)
  texture.colorSpace=T.SRGBColorSpace
  scene.background=texture
  texture.magFilter=texture.minFilter=T.LinearFilter
  texture.generateMipmaps=false
  const uniforms={t:{value:0},fill:{value:0},ruby:{value:0},flavor:{value:0},flow:{value:0},sway:{value:0},goal:{value:new T.Vector3()}}
  const add=(group,geometry,material,y=0,z=0)=>{
    const mesh=new T.Mesh(geometry,material)
    mesh.position.set(0,y,z);mesh.frustumCulled=false
    group.add(mesh)
    return mesh
  }
  const cock=sampleCock(0,0)
  cock.position.set(0,nose,0)
  cock.scale.setScalar(.366)
  scene.add(cock)
  const drink=new T.Group()
  scene.add(drink)
  const shadow=add(scene,new T.PlaneGeometry(28,24).rotateX(-PI/2),effect(uniforms,tray,'',true))
  shadow.renderOrder=1
  const hull=new T.LatheGeometry([[5.85,.04],[6.13,.22],[6.22,.55],[6.24,1.95],[8.32,21.14],[8.27,21.42],
    [8.11,21.56],[7.94,21.44],[7.92,21.14],[7.88,20.85]].map(p=>new T.Vector2(...p)),58)
  const shell=add(drink,hull.rotateY(PI*.5),effect(uniforms,glass,'',true))
  shell.material.side=T.DoubleSide;shell.renderOrder=4
  const wall=new T.CylinderGeometry(1,1,1,56,4,true).translate(0,.5,0)
  const surface=new T.RingGeometry(0,1,56,10).rotateX(-PI/2).translate(0,1,0)
  const liquid=add(drink,mergeGeometries([wall,surface]),effect(uniforms,beer,beerMove),floor)
  wall.dispose();surface.dispose()
  const stream=add(scene,new T.CylinderGeometry(1,1,1,16,24,true),effect(uniforms,jet,jetMove),nose)
  const droplets=Array.from({length:14},(_,i)=>{
    const geom=new T.SphereGeometry(.029+.08*(i*.677%1),5,4)
    for(let j=0;j<geom.attributes.uv.count;j++)geom.attributes.uv.setY(j,i)
    return geom
  })
  const plume=add(scene,mergeGeometries(droplets),effect(uniforms,spray,sprayMove),floor)
  droplets.forEach(g=>g.dispose())
  const band=effect(uniforms,targetBand,'',true)
  band.fragmentShader='uniform vec3 goal;\n'+band.fragmentShader
  band.depthTest=false
  const guide=add(scene,new T.PlaneGeometry(22,8),band)
  guide.rotation.x=-angle
  guide.renderOrder=9
  return {
    changed(){texture.needsUpdate=true},
    paint(w,h,q){
      const a=w/h,units=widthFor(a)
      const t=clamp(a*units/bgWidth)
      texture.repeat.set(t,units/span)
      texture.offset.set((1-t)*.5,(span-units)/span*.5)
      camera.right=units*a*.5;camera.left=-camera.right
      camera.top=top+(units-span)*.5;camera.bottom=camera.top-units
      camera.updateProjectionMatrix()
      if(w!==renderer.domElement.width||h!==renderer.domElement.height)renderer.setSize(w,h,false)
      const amount=height(q.amount)
      uniforms.t.value=q.time%200
      uniforms.ruby.value=q.red
      uniforms.flavor.value=q.flow===2?1:0
      uniforms.flow.value=q.flow?1:0
      uniforms.sway.value=q.sway
      uniforms.fill.value=amount
      cock.userData.key.rotation.y=q.flow?(q.flow===2?1.18:-1.18):0
      liquid.visible=amount>.001
      stream.visible=!!q.flow&&!q.slide
      plume.visible=stream.visible&&q.amount>.008
      const m=aim(q)
      guide.position.set(0,m.y*c+12*tilt,12*c-m.y*tilt)
      uniforms.goal.value.set(m.half,m.low,m.high)
      guide.visible=q.target>0&&!q.slide
      const shift=slide(q,units*a)
      drink.position.x=shadow.position.x=shift.x
      drink.rotation.z=shift.rot
      drink.position.y=Math.abs(sin(shift.rot))*6.1
      renderer.render(scene,camera)
    },
    dispose(){
      scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
      texture.dispose();renderer.dispose();renderer.forceContextLoss()
    }
  }
}
function slide(q,w){
  const t=clamp(q.slide)
  return {
    x:t*(w*.56+13)*(q.spill?-1:1),
    rot:q.spill?sin(t*PI)*.19:0
  }
}
const mix=(a,b,k)=>'rgb('+a.map((v,i)=>Math.round(v+(b[i]-v)*k)).join(',')+')'
function fallback(g,bg){
  const brass=(x,r)=>fade(g.createLinearGradient(x-r,0,x+r,0),'#4f2107','#ae6f1d','#ffe4a2','#fff4c6','#d69540','#793512','#e7a550','#763715')
  function tap(flow){
    g.save();g.translate(0,nose)
    for(const [r,y] of [[2.57,2.9],[2.34,2.9],[1.83,2.8]])oval(g,0,y,r,r,brass(0,r))
    for(const [x,y,w,h] of [[-1,0,2,.44],[-.78,.44,1.56,3.57],[-1.19,3,2.38,1.66],[-.43,4.66,.86,1.61]]){
      g.fillStyle=brass(x+w*.5,w*.5);g.fillRect(x,y,w,h)
    }
    g.translate(0,6.22)
    if(flow){g.rotate(flow===2?.16:-.16);g.scale(.48,1)}
    g.fillStyle=fade(g.createLinearGradient(0,-.49,0,.49),'#5c300d','#db943a','#fff0b7','#a36228')
    g.fillRect(-3.03,-.46,6.06,.92)
    for(const x of [-2.92,0,2.92])oval(g,x,0,.59,.64,brass(x,.59))
    g.restore()
  }
  function cup(q){
    const r=radius(height(q.amount)),y=level(height(q.amount)),raw=q.flow===2?'#a51130':'#e9961c'
    const color=(a,b)=>mix(a,b,clamp(q.red))
    g.save();g.scale(1,.09);glow(g,0,0,11,'#150401f2','#220604ba','#18040100');g.restore()
    oval(g,0,0,6.1,.36,'#342215')
    oval(g,0,21.28,8.2,.36,'#fff1c132')
    g.strokeStyle='#fff7debb';g.lineWidth=.127;g.stroke()
    if(q.flow&&!q.slide){
      g.fillStyle=fade(g.createLinearGradient(-.46,0,.46,0),raw,'#fff3b9',raw,raw,'#ffcc87')
      path(g,[[-.47,nose],[.47,nose],[.23,y],[0,y-.1],[-.23,y]],g.fillStyle)
      for(let i=0;i<11;i++){
        const t=(q.time*9+i*.371)%1
        oval(g,sin(i*2.53)*(.4+t*1.6),y+4*t*(1-t)*(.42+.51*sin(i)),.067,.087,'#ffe9b5')
      }
    }
    if(q.amount>.002){
      const wave=.16*q.sway*min(1,height(q.amount))
      g.save()
      path(g,[[-base,level(0)],[base,level(0)],[r+.12,y+wave],[-r-.12,y-wave]],
        fade(g.createLinearGradient(-r,0,r,0),color([236,145,18],[162,19,39]), color([251,172,10],[217,15,65]),
        color([232,119,1],[143,6,36]),color([216,103,2],[119,3,28]), color([255,162,31],[244,29,65])))
      g.clip()
      glow(g,-1.5,level(0),r,'#ffdc7a66','#ffb52d00')
      for(let i=0;i<59;i++){
        const x=sin(i*431.434)*r,phase=(i*.1468+q.time*.34)%1
        oval(g,x,level(0)+(y-level(0))*phase,.04+.04*(i%3),.069,'#fff1ba8a')
      }
      g.restore()
      g.save();g.translate(0,y+r*tilt);g.rotate(wave/r)
      oval(g,0,-.085,r,r*tilt+.105,'#fff3cd')
      oval(g,0,0,r-.17,r*tilt*.82,color([245,164,36],[193,40,55]))
      g.restore()
    }
    path(g,[[-6.2,0],[6.2,0],[8.23,21.28],[-8.23,21.28]],'#fff2d111')
    g.lineWidth=.12;g.strokeStyle='#ffead094';g.stroke()
    for(const [x,d,col] of [[-.93,.021,'#f7faff8f'],[-.69,.037,'#fef9e192'],[-.55,.022,'#faf1c84c'],[.76,.018,'#fff3d394'],[.89,.013,'#fffff19c']]){
      path(g,[[6.2*(x-d),.7],[6.2*(x+d),.7],[8.13*(x+d),21.4],[8.13*(x-d),21.4]],col)
    }
    oval(g,0,21.28,8.23,.35,'#ffebb009')
    g.lineWidth=.14;g.strokeStyle='#fff4d69d';g.stroke()
    g.lineWidth=.12;g.strokeStyle='#fff4daaa'
    for(const z of [.15,.41,1.86]){
      oval(g,0,z,6.08,.33,'#ffe8c721');g.stroke()
    }
    if(q.target&&!q.slide){
      const m=aim(q),r=m.half
      g.fillStyle='#ffd64e44';g.fillRect(-r,m.y-m.low,2*r,m.high+m.low)
      g.strokeStyle='#ffdb74';g.lineWidth=.098;g.strokeRect(-r,m.y-m.low,2*r,m.high+m.low)
      g.fillStyle='#502b04';g.fillRect(-r,m.y-.141,2*r,.282)
      g.fillStyle='#fff8b5';g.fillRect(-r,m.y-.066,2*r,.132)
      for(const sign of [-1,1]){
        path(g,[[sign*(r+.04),m.y],[sign*(r+1.8),m.y-1.2],[sign*(r+1.8),m.y+1.2]],'#ffd25b')
        g.lineWidth=.1;g.strokeStyle='#482306';g.stroke()
      }
    }
  }
  return {
    changed(){},
    paint(w,h,q){
      if(g.canvas.width!==w||g.canvas.height!==h){g.canvas.width=w;g.canvas.height=h}
      const units=widthFor(w/h), k=h/units
      g.save()
      g.setTransform(k,0,0,-k,w*.5,h*.5+k*(top-span*.5))
      const plate=max(w/k,bgWidth)
      g.save();g.scale(1,-1);g.drawImage(bg.canvas,-plate*.5,-top,plate,span);g.restore()
      tap(q.flow)
      const shift=slide(q,w/k)
      g.translate(shift.x,Math.abs(sin(shift.rot))*6.1);g.rotate(shift.rot)
      cup(q)
      g.restore()
    },
    dispose(){}
  }
}
export function pourStage(canvas){
  let dead=false,frame=0,q=null,site=-1,pending=true,last=-10,previous=0,released=-10
  const bg=film(1536,Math.round(1536*span/bgWidth))
  let renderer
  try{
    const opts={alpha:false,antialias:true,powerPreference:'low-power'}
    const context=canvas.getContext('webgl2',opts)
    if(context)renderer=new T.WebGLRenderer({canvas,context,...opts})
  }catch{}
  const view=renderer?build(renderer,bg):fallback(canvas.getContext('2d'),bg)
  const images={head:new Image(),bar:new Image(),oak:new Image()}
  function redraw(){
    frame=0
    if(dead||!q)return
    if(pending||site!==q.venue){
      bar(bg,images,q.venue)
      site=q.venue
      pending=false
      view.changed()
    }
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const ratio=min(2,window.devicePixelRatio||1,1024/w,880/h)
    view.paint(Math.round(w*ratio),Math.round(h*ratio),q)
  }
  const resize=()=>{if(!dead&&!frame)frame=requestAnimationFrame(redraw)}
  const observer=new ResizeObserver(resize)
  observer.observe(canvas)
  for(const [key,name] of Object.entries({head:'heads.webp',oak:'rough_wood.jpg',bar:'quietbar.jpg'})){
    const im=images[key],path='materials/'+name
    im.onload=()=>{pending=true;resize()}
    im.src=window.CELLAR_ASSETS?.[path]||path
  }
  canvas.addEventListener('webglcontextrestored',resize)
  return {
    paint({amount=0,red=0,flow=0,target=0,margin=.06,slide=0,spill=false,time=0,venue=0}={}){
      if(dead)return
      if(time<last||!amount)released=-10
      else if(!flow&&previous)released=time
      const sway=flow?.38*sin(time*17):sin((time-released)*22)*Math.exp(-12*(time-released))*.23
      q={amount,red,flow,target,margin,slide,spill,time,venue,sway}
      last=time;previous=flow
      if(frame){cancelAnimationFrame(frame);frame=0}
      redraw()
    },
    dispose(){
      if(dead)return
      dead=true
      for(const im of Object.values(images))im.onload=null
      observer.disconnect()
      canvas.removeEventListener('webglcontextrestored',resize)
      cancelAnimationFrame(frame)
      view.dispose()
    }
  }
}
