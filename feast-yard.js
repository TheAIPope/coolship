// The farm gate faces Rosa’s open café. Metres throughout. The old threshold
// is the world origin, so the player and the case never swap rooms.
import * as T from 'three'
import {Batch,paint} from './grove-model.js'
const {cos,sin,abs,sqrt,PI}=Math
const tau=PI*2
const v=(...p)=>new T.Vector3(...p)
const color=(c,k=1)=>new T.Color(c).multiplyScalar(k)
const source=name=>window.CELLAR_ASSETS?.['materials/'+name]||'materials/'+name

export const caseAt=[-1.01,1.04,3.54]
export const yardStart={x:0,y:1.55,z:5.6,pitch:-.137,yaw:.15}
export const doorStep={x:0,y:1.56,z:1.83,pitch:-.113,yaw:0}
export const tableEnd={x:0,y:1.57,z:-2.22,pitch:-.345,yaw:0}

export function feastYard(ask){
  let seed=54819
  const rand=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
  const noise=()=>rand()*2-1
  const scene=new T.Scene()
  scene.background=color(0xffeacb)
  const objects=new T.Group()
  scene.add(objects)
  const textures=[]
  function tex(name){
    const t=new T.TextureLoader().load(source(name+'.jpg'),ask)
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.colorSpace=T.SRGBColorSpace
    textures.push(t)
    return t
  }
  const wood=tex('rough_wood'),brick=tex('factory_brick'),paving=tex('paving'),tile=tex('worn_tile_floor')
  const shadow=paint(384,384,c=>{
    c.fillStyle='#fff';c.fillRect(0,0,384,384)
    for(let n=0;n<2080;n++){
      const r=.7+rand()**2.65*7.75
      c.fillStyle='rgba(0,0,0,'+(.31+rand()*.64)+')'
      const x=384*rand(),y=384*rand(),rot=rand()*PI
      c.save();c.translate(x,y);c.rotate(rot);c.beginPath()
      c.moveTo(-2*r,0);c.quadraticCurveTo(0,-1.91*r,2*r,0)
      c.quadraticCurveTo(.75*r,r*1.53,-2*r,0);c.fill();c.restore()
    }
  })
  shadow.wrapS=shadow.wrapT=T.RepeatWrapping
  const leaf=paint(96,128,c=>{
    c.beginPath()
    c.moveTo(48,0);c.bezierCurveTo(101,25,94,86,48,128);c.bezierCurveTo(2,86,-6,25,48,0)
    c.fillStyle='#dae4c6';c.fill()
    c.strokeStyle='#fffed0';c.lineWidth=1.6;c.beginPath();c.moveTo(48,0);c.lineTo(48,128);c.stroke()
  })
  textures.push(shadow,leaf)
  // All static materials share a shader. Texture coordinates for masonry run
  // in world space, so mortar lines meet at corners and across the lintel.
  const materials=new Map()
  const shader=(id=0,map=wood)=>{
    if(materials.has(id))return materials.get(id)
    const m=new T.ShaderMaterial({
      side:T.DoubleSide,vertexColors:true,
      uniforms:{sourceMap:{value:map},dapple:{value:shadow},kind:{value:id}},
      vertexShader:`
        varying vec3 P,N,C; varying vec2 st;
        void main(){
          P=(modelMatrix*vec4(position,1.)).xyz;
          N=mat3(modelMatrix)*normal; C=color;st=uv;
          gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
        }`,
      fragmentShader:`
        varying vec3 P,N,C; varying vec2 st;
        uniform sampler2D sourceMap,dapple;
        uniform int kind;
        float sq(vec3 d){return dot(d,d);}
        void main(){
          vec3 n=normalize(N),view=normalize(cameraPosition-P);
          vec3 sun=normalize(vec3(1.,.78,.46)),gold=vec3(1.28,.78,.39);
          vec2 u=abs(n.z)>.65?P.xy:abs(n.y)>.65?P.xz:P.zy;
          vec3 a=C;
          if(kind==1) a*=.11+texture2D(sourceMap,u*.47).r*3.45;
          if(kind==2) a*=texture2D(sourceMap,u*.42).rgb*2.52;
          if(kind==3||kind==4) a*=.12+texture2D(sourceMap,P.xz*(kind==3?.43:.63)).rgb*1.66;
          if(kind==5){
            vec4 tex=texture2D(sourceMap,st);
            if(tex.a<.44)discard;
            a*=tex.rgb;
          }
          vec3 floorP=P-sun*P.y/sun.y;
          float pattern=texture2D(dapple,floorP.xz*.21).r;
          float stripe=1.-smoothstep(.03,.39,abs(sin(P.z*1.16+.42*P.x)));
          float outside=smoothstep(-.114,.03,P.z);
          float dusk=smoothstep(.1,2.84,P.y);
          float ao=smoothstep(-.13,.33,P.y);
          float L=max(0.,dot(n,sun));
          vec3 sky=vec3(.22,.279,.378)*(.84+n.y*.34);
          vec3 yard=sky+gold*(.18+1.87*pattern)*L;
          if(kind==5)yard+=gold*abs(dot(n,sun))*(.35+pattern*1.44);
          float shade=smoothstep(.27,.80,distance(P.xz,vec2(-1.01,3.54)));
          float falloff=smoothstep(-.31,1.62,P.z);
          if(kind==3){
            yard*=mix(.28,1.,shade)*(.49+.50*falloff);
            a=mix(a,vec3(.21,.25,.04),smoothstep(1.02,2.9,abs(P.x)+.29*sin(P.z*2.)));
          }
          float cone=.42+.58*max(0.,-n.y);
          float lamp=4.2/(1.+sq(P-vec3(.0,2.18,-4.3)))+1.8/(1.+sq(P-vec3(-2.14,1.62,-5.3)));
          float entry=2.76/(1.+sq(P-vec3(0.,1.48,.43)));
          float side=1.-smoothstep(.0,.94,abs(P.z+3.2));
          vec3 inside=vec3(.118,.097,.1)+vec3(1.,.62,.30)*(lamp*cone+entry*(.46+.54*n.z));
          inside+=gold*(.12+side)*max(0.,n.x)*max(0.,P.x*.63);
          if(kind==4){
            inside*=mix(.66,1.,stripe)*(.44+.56*smoothstep(.32,1.53,length(vec2(P.x*.63,P.z+4.))));
            float feet=length(abs(P.xz+vec2(0.,4.))-vec2(1.18,.48));
            inside*=.28+.72*smoothstep(.025,.38,feet);
            inside+=gold*max(.0,1.-abs(P.x+.34*P.z))*.35;
          }
          if(kind<=2){
            inside*=.41+.59*ao;
            yard*=.49+.51*ao;
          }
          float nearLamp=exp(-sq(P-vec3(1.22,2.13,.29))*3.)+exp(-sq(P-vec3(-1.22,2.13,.29))*3.);
          vec3 lit=a*mix(inside,yard,outside)+a*gold*nearLamp*2.67;
          if(kind==0)lit+=vec3(1.,.83,.63)*pow(max(0.,dot(reflect(-view,n),sun)),22.)*.31;
          if(kind==6)lit=a;
          float dist=length(cameraPosition-P);
          float fog=1.-exp(-max(0.,dist-3.)*mix(.010,.031,outside));
          lit=mix(lit,vec3(.89,.58,.28),fog);
          lit+=gold*.46*pow(max(0.,dot(-view,sun)),7.)*smoothstep(0.,8.,dist);
          gl_FragColor=vec4(lit,1.);
          #include <colorspace_fragment>
        }`
    })
    materials.set(id,m)
    return m
  }
  const solid=new Batch(),timber=new Batch(),walls=new Batch(),glow=new Batch()
  const roof=new Batch(),floor=new Batch(),earth=new Batch()
  const cube=(...x)=>timber.box(...x)
  const ball=(batch,pos,r,c,q=10)=>batch.shape(new T.SphereGeometry(r,q,6).translate(...pos),color(c))
  const cyl=(batch,x,y,z,r,h,c,segments=12,r2=r)=>batch.shape(
    new T.CylinderGeometry(r,r2,h,segments).translate(x,y,z),color(c))
  const rod=(batch,a,b,r,c,s=7)=>batch.twig([v(...a),v(...b)],[r,r],color(c),s)
  const placard=(t,x,y,z,w,h)=>{
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false}))
    m.position.set(x,y,z);objects.add(m)
    return m
  }
  const token=(w,h,fn)=>{const t=paint(w,h,fn);textures.push(t);return t}
  const glass=(b,x,y,z,tint=.5,scale=1)=>{
    const co=tint<.48?0x272311:0x0e2718
    b.shape(new T.LatheGeometry([[.04,0],[.043,.012],[.043,.185],[.041,.207],[.027,.236],[.016,.252],[.014,.307],[.016,.31],[.016,.325],[0,.326]]
      .map(([r,y])=>new T.Vector2(r*scale,y*scale)),9).translate(x,y,z),color(co))
    cyl(b,x,y+.32*scale,z,.017*scale,.02*scale,0xe7ac55,8)
    if(tint>.55)cyl(b,x,y+.114*scale,z,.044*scale,.088*scale,0xebcd90,9)
  }
  // Café floor and continuous walkable entrance. Tile sits just above the
  // outside courtyard to avoid fighting the stone in front of the jambs.
  earth.box(0xdab28d,0,-.052,3,72,.10,72)
  floor.box(0xd68f58,0,-.03,-3.28,8.88,.074,6.62)
  cube(0xb28b5c,0,.014,0,1.86,.034,.24)
  walls.box(0xf4e4c8,0,3.66,0,9.02,2.11,.27)
  for(const s of [-1,1]){
    walls.box(0xf4e4c8,2.71*s,1.284,0,3.6,2.64,.27)
    walls.box(0xdfcbae,4.41*s,1.89,-3.35,.26,3.78,6.7)
    cube(0x734324,.932*s,1.3,.07,.156,2.61,.36)
    cube(0x936547,1.024*s,1.369,.174,.057,2.734,.116)
    cube(0x64391d,3.835*s,1.845,.103,.18,3.68,.225)
    cube(0xa97444,s*1.29,1.253,.186,.69,2.42,.09)
    for(let i=-2;i<3;i++)cube(0x68411d,s*(1.29+.14*i),1.245,.234,.124,2.37,.019)
    for(const y of [.19,1.24,2.28])cube(0xa5724a,s*1.282,y,.256,.71,.089,.036)
    for(const y of [.29,2.18])solid.box(0x231e19,s*1.147,y,.278,.43,.047,.025)
    cyl(solid,s*1.53,1.24,.299,.052,.106,0xbe873c)
    for(const z of [-.36,-2.19,-4.5,-6.12]){
      cube(0x674025,4.19*s,1.69,z,.22,3.32,.23)
      if(s===1)cube(0x8d5e36,0,3.18,z,8.49,.24,.21)
    }
    for(const y of [.165,1.028])cube(0x7c4e29,s*4.214,y,-3.34,.18,.117,6.7)
  }
  walls.box(0xf1debe,0,1.87,-6.64,8.85,3.78,.257)
  for(let k=-17;k<=17;k++)cube(0x976138,k*.252,3.45,-3.3,.245,.16,6.62)
  for(let k=-21;k<=21;k++){
    const x=.21*k
    roof.box(0x85381f,x,4.41,-2.194,.201,.13,6.15)
    cube(0x825840,k*.189,.553,-6.44,.179,1.08,.128)
  }
  cube(0x734523,0,2.56,.095,2.09,.176,.36)
  cube(0x59391f,0,3.64,.314,9.11,.205,.54)
  for(let x=-4.1;x<4.4;x+=.51)cube(0xb68052,x,3.53,.306,.096,.2,.62)
  const sign=token(960,228,c=>{
    c.fillStyle='#15302d';c.fillRect(0,0,960,228)
    for(let i=0;i<2600;i++){
      c.fillStyle=rand()<.5?'#ceda980a':'#0001'
      c.fillRect(rand()*960,rand()*228,rand()*183,rand()*2)
    }
    c.strokeStyle='#d5a965';c.lineWidth=4;c.strokeRect(12,12,936,204)
    c.strokeRect(19,19,922,190)
    c.font='bold 141px Georgia,serif';c.fillStyle='#ffdaa1';c.textAlign='center'
    c.fillText('CAFÉ  ROSA',480,166,834)
  })
  cube(0xbf935e,0,2.992,.191,2.83,.705,.103)
  placard(sign,0,2.992,.253,2.77,.659)
  // Lit glazing is hand-framed. Yellow glass reflects a lace of foliage.
  const windowTex=token(256,384,c=>{
    const g=c.createLinearGradient(0,0,0,384)
    g.addColorStop(0,'#80553e');g.addColorStop(.57,'#ffd675');g.addColorStop(1,'#714227')
    c.fillStyle=g;c.fillRect(0,0,256,384)
    for(let i=0;i<917;i++){
      c.fillStyle='rgba(81,46,23,'+rand()*.27+')'
      c.beginPath();c.ellipse(rand()*256,384*rand()**2,3+rand()*15,3+rand()*7,rand()*3,0,tau);c.fill()
    }
    c.fillStyle='#472513af'
    for(let i=0;i<14;i++)c.fillRect(i*28,340+rand()*12,22,64)
  })
  function windowAt(x,y,z,w,h){
    placard(windowTex,x,y,z,w,h)
    for(let i=-2;i<=2;i++)cube(0x362416,x+i*w*.25,y,z+.045,i%2===0?.065:.033,h+.13,.116)
    for(let i=-2;i<=2;i++)cube(0x462612,x,y+i*h*.25,z+.055,w+.124,abs(i)===2?.104:.036,.118)
    solid.box(0xffdca2,x,y-.5*h-.113,z+.078,w+.223,.113,.32)
  }
  for(const s of [-1,1]){
    windowAt(s*2.73,1.681,.158,1.56,1.875)
    windowAt(s*2.925,1.94,-6.458,1.37,1.5)
  }
  const halo=token(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    for(const [n,t] of [[0,'#ffecb9'],[.12,'#ffb641a8'],[.32,'#ff9e3d40'],[1,'#ff742100']])g.addColorStop(n,t)
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const gleam=new T.SpriteMaterial({map:halo,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
  function lamp(x,y,z,size=.9){
    const spread=new T.Sprite(gleam)
    spread.position.set(x,y,z+.081);spread.scale.setScalar(size);objects.add(spread)
    cyl(solid,x,y+.13,z,.084,.133,0x452910,12,.212)
    cyl(glow,x,y-.022,z,.065,.209,0xffeac2)
    cyl(solid,x,y-.142,z,.102,.044,0x653019)
    for(let k=0;k<4;k++)cyl(solid,x+.08*cos(k*tau/4),y-.017,z+.08*sin(k*tau/4),.009,.25,0x311907,5)
    cyl(solid,x,(3.475+y)/2,z,.012,3.18-y,0x422615,6)
  }
  for(const s of [-1,1])lamp(s*1.231,2.065,.364,1.14)
  for(const x of [-2.7,0,2.7])lamp(x,2.357,-4.3,1.293)
  // Long oak back bar with individual corked bottles, tarnished handles,
  // Delft-coloured lower cabinets, and a second shelf inset in the wall.
  for(const z of [-6.114,-2.62]){
    for(const s of [-1,1]){
      if(z<-5){
        cube(0x435944,s*1.022,.566,z,2.01,1.09,.56)
        for(let i=0;i<3;i++){
          cube(0x355049,s*(.321+i*.674),.548,z+.3,.616,.934,.036)
          ball(solid,v(s*(.54+i*.674),.71,z+.357),.039,0xc1844a)
        }
      }else{
        cube(0x48351e,s*3.953,1.16,z,.445,2.33,3.11)
        for(let j=0;j<4;j++){
          const y=1+j*.449
          cube(0xad7345,s*3.799,y,z,.555,.076,3.16)
          for(let k=0;k<14;k++)glass(solid,s*3.665,y+.042,z-1.411+.219*k,rand())
        }
      }
    }
  }
  for(const x of [-2.06,0,2.06])cube(0x753d1d,x,1.942,-6.223,.112,1.91,.363)
  for(const y of [1.13,1.594,2.056,2.53,2.97]){
    cube(0xa26737,0,y,-6.18,4.276,.092,.583)
    if(y>=2.97)continue
    for(let k=0;k<21;k++){
      if(rand()<.12)continue
      glass(solid,(k-10)*.184+noise()*.029,y+.051,-6.08,rand(),1+noise()*.115)
    }
  }
  // The chairs are pulled back a little to leave the nearest side open.
  for(const x of [-1,0,1]){
    const z=-5.037
    for(const sx of [-.214,.214])for(const sz of [-.18,.18]){
      const h=sz<0?1.122:.464
      cube(0x915825,x+sx,h*.5,z+sz,.044,h,.044)
    }
    for(const y of [.29,.88,1.055])cube(0x874729,x,y,z-.186,.464,.071,.044)
    cube(0xb68050,x,.48,z,.491,.057,.449)
  }
  // Oak at the gate, the original chalk is reapplied after fonts arrive.
  const [bx,by,bz]=caseAt
  for(const s of [-1,1])cube(0xb27a46,bx+s*.308,.107,bz,.115,.205,.99)
  const barrelY=.545
  const barrel=(r,h,z,c,b=timber)=>b.shape(new T.CylinderGeometry(r,r,h,40).rotateX(PI/2)
    .translate(bx,barrelY,bz+z),color(c))
  barrel(.472,.883,0,0xbd8453)
  barrel(.485,.341,0,0xaf7142)
  for(const d of [-.43,-.16,.16,.43])barrel(abs(d)>.2?.478:.49,.046,d,0x3e342d,solid)
  barrel(.448,.073,.447,0x60402c)
  barrel(.413,.032,.482,0xaa7249)
  for(const x of [-.33,-.2,-.07,.06,.19,.32]){
    cube(0x79482b,bx+x,barrelY,bz+.5,.008,2*sqrt(.41**2-x*x),.002)
  }
  const chalk=token(384,384,()=>{})
  placard(chalk,bx,barrelY,bz+.506,.722,.722)
  cube(0xbf9058,bx,by-.024,bz,.851,.067,.642)
  const crate=new T.Group(),boards=new Batch(),beer=new Batch()
  // Two bottles travel in a slatted case, which is lifted into the player's
  // hands as the first step of the walk.
  boards.box(0x9c6133,0,.017,0,.489,.034,.254)
  for(const s of [-1,1]){
    for(const y of [.066,.153])boards.box(0xc08646,0,y,.119*s,.509,.076,.019)
    boards.box(0xbb824d,.23*s,.109,0,.025,.17,.241)
    for(const z of [-.093,.093])boards.box(0xc1874c,.213*s,.128,z,.032,.238,.036)
    glass(beer,s*.113,.034,0,s>0?.65:.89,1.31)
    const hat=s===1?0xbb1511:0xf8cb5c
    cyl(beer,s*.113,.42,0,.024,.086,hat)
    cyl(beer,s*.113,.455,0,.029,.021,hat)
    for(const x of [-.219,.219])for(const y of [.067,.165])
      ball(beer,v(x,y,s*.132),.007,0x3a2317,6)
  }
  boards.add(crate,shader(1,wood));beer.add(crate,shader())
  const badge=token(320,89,c=>{
    c.fillStyle='#fff2ba';c.fillRect(0,0,320,89)
    c.font='bold 65px Georgia';c.fillStyle='#621312';c.textAlign='center'
    c.fillText('KRIEK',160,66)
  })
  const label=placard(badge,0,.122,.135,.231,.064)
  crate.add(label)
  objects.add(crate)
  // The closest cherry tree frames the front of the café, with orchard rows
  // behind the player. Tangled flowers meet the paving next to its roots.
  const foliage=new Batch(),lawn=new Batch()
  const green=()=>color([0x768825,0x809534,0x92a844,0x678232,0x527344][Math.floor(rand()*5)],.7+rand()*.55)
  const twig=(p,q,r,s)=>timber.twig([p,q],[r,s],color(0x795336),6)
  const tree=(x,z,hero)=>{
    const mid=v(x-.105,1.28,z),top=v(x,2.49,z+.18)
    timber.twig([v(x,-.12,z),mid,top],[.28,.166,.115],color(0x835b35),9)
    const branches=hero?9:5
    for(let i=0;i<branches;i++){
      const a=tau*i/branches,pt=v(x+1.47*cos(a),2.14+rand()*1.73,z+1.39*sin(a))
      twig(mid.clone().lerp(top,rand()*.61),pt,.09,.025)
      for(let n=0;n<4;n++){
        const bud=pt.clone().add(v(noise()*.62,rand()*.61,noise()*.58))
        twig(pt,bud,.032,.012)
        for(let j=0;j<(hero?24:9);j++){
          foliage.leaf(bud.clone().add(v(noise()*.68,noise()*.324,noise()*.59)),rand()*tau,
            noise()*.91,.2+rand()*.29,green(),noise()*1.57)
        }
      }
      if(hero){
        for(let k=0;k<6;k++){
          const f=pt.clone().add(v(noise()*.098,-.187+noise()*.088,noise()*.094))
          twig(pt,f,.004,.004)
          ball(solid,f,.036,rand()>.4?0xa3051f:0x6a021b,8)
        }
      }
    }
  }
  tree(2.58,2.38,true);tree(-3.01,2.82,true)
  for(let i=-3;i<=3;i++){
    tree(i*3.093,8.15+noise()*.259,false)
    if(abs(i)>1)tree(i*2.8,3.94,false)
  }
  for(let i=0;i<1260;i++){
    const x=noise()*6,z=rand()*9
    if(abs(x)<1.49+sin(z)*.33||z<.486)continue
    const h=.056+rand()*.156
    for(let j=-1;j<=1;j++){
      const q=lawn.pos.length/3,c=green(),n=v(.2,.8,.12)
      lawn.vertex(v(x-.02,.01,z),n,c,0,0)
      lawn.vertex(v(x+.02,.01,z),n,c,1,0)
      lawn.vertex(v(x+j*.126,h,z+.074),n,c,0,1)
      lawn.index.push(q,q+1,q+2)
    }
    if(i%12===0)ball(solid,v(x,h,z),.021,rand()<.5?0xf8ebd9:0xffb315,5)
  }
  for(const s of [-1,1]){
    for(let i=0;i<6;i++){
      cube(0x956747,3.467*s,.514,.361+1.468*i,.106,1.061,.103)
      for(const y of [.44,.87])cube(0xad7548,3.484*s,y,.988+1.468*i,.061,.113,1.555)
    }
  }
  for(let k=-6;k<=6;k++){
    cube(0x90683c,k*1.47,.511,7.236,.11,1.057,.11)
    for(const y of [.43,.88])cube(0xad7349,k*1.47+.739,y,7.233,1.501,.104,.061)
  }
  for(let k=0;k<29;k++){
    const a=tau*k/29,h=2+4*rand()
    lawn.shape(new T.SphereGeometry(1,10,6).scale(9,h,8).translate(24*sin(a),-.262,24*cos(a)),green())
  }
  // The tied bough at the gate.
  cyl(solid,2.5,1.357,2.394,.185,.078,0xffbd34,15)
  for(const s of [-1,1]){
    const q=v(2.414,1.338,2.551)
    const pts=Array.from({length:10},(_,i)=>q.clone().add(v(s*.074*(1-cos(tau*i/9)),.055*sin(tau*i/9),0)))
    solid.twig(pts,pts.map(()=>.019),color(0xffba20),5)
    rod(solid,[...q],[2.415+s*.108,1.147,2.58],.024,0xffbc29)
  }
  const sky=new T.Mesh(new T.SphereGeometry(43,22,14),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 d;void main(){d=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 d;void main(){vec3 n=normalize(d);
      vec3 c=mix(vec3(1.6,1.,.51),vec3(.109,.23,.409),smoothstep(-.09,.83,n.y));
      c+=vec3(1.,.61,.25)*pow(max(0.,dot(n,normalize(vec3(1.,.54,.46)))),14.);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
  }))
  objects.add(sky)
  roof.add(objects,shader());solid.add(objects,shader());timber.add(objects,shader(1,wood))
  walls.add(objects,shader(2,brick));earth.add(objects,shader(3,paving));floor.add(objects,shader(4,tile))
  const leaves=foliage.add(objects,shader(5,leaf)),grass=lawn.add(objects,shader())
  glow.add(objects,shader(6))
  const lampLight=new T.PointLight(0xffc984,3.76,5)
  lampLight.position.set(0,2.39,-4.3)
  const light=new T.DirectionalLight(0xffebd0,1.057)
  light.position.set(3,4,1)
  objects.add(lampLight,new T.HemisphereLight(0xffefd9,0xdca163,1.47),light)
  let last=''
  function frame(g,camera,carrying,walking){
    const key=JSON.stringify([g.number,g.mark])
    if(last!==key){
      last=key
      const c=chalk.image.getContext('2d')
      c.clearRect(0,0,384,384)
      c.fillStyle='#fff9db';c.shadowColor='#311b0f';c.shadowBlur=6
      c.font='500 154px Caveat, Georgia, serif'
      c.textAlign='center';c.fillText(g.number??'',192,g.mark?180:242)
      if(g.mark?.length){
        c.beginPath()
        for(const [x,y] of g.mark)c.lineTo(105+174*x,194+141*y)
        c.strokeStyle='#ffefc9';c.lineJoin=c.lineCap='round';c.lineWidth=14;c.stroke()
      }
      chalk.needsUpdate=true
    }
    const outside=camera.position.z>-.55||camera.getWorldDirection(v()).z>-.02
    leaves.visible=grass.visible=sky.visible=outside
    crate.visible=g.mode==='yard'||carrying
    if(carrying){
      const f=Math.tan(camera.fov*PI/360),z=.566
      crate.scale.setScalar(f*.491)
      crate.position.set(z*f*camera.aspect*.46,-z*f*(.992+(walking?.018*sin(performance.now()*.009):0)),-z)
      crate.position.applyQuaternion(camera.quaternion).add(camera.position)
      crate.quaternion.copy(camera.quaternion)
      crate.rotateY(-.18)
    }else{
      crate.scale.setScalar(1);crate.position.set(...caseAt);crate.rotation.set(0,.08,0)
    }
  }
  document.fonts.load('500 80px Caveat').then(()=>{last='';ask()},()=>{})
  function dispose(){
    const free=new Set(textures)
    objects.traverse(o=>{
      if(o.geometry)free.add(o.geometry)
      if(o.material)free.add(o.material)
    })
    for(const x of free)x.dispose()
  }
  return {scene,frame,crate,dispose}
}
