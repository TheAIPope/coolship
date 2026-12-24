import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const pi=Math.PI,clamp=T.MathUtils.clamp
const src=name=>window.CELLAR_ASSETS?.['materials/'+name]||'materials/'+name

import {deliveryVan} from './run-van.js'
export const row=i=>((i%4)-1.5)*2.87
export const lane=i=>1.2+Math.floor(i/4)*2.01
const height=1.54,radius=1.2
// A wash of low side light, moving lantern and reflected windows in the
// flooded stones. No depth pass or offscreen texture on mobile GPUs.
export function rescueModel(invalidate){
  const scene=new T.Scene()
  scene.background=new T.Color(0x433329)
  const lamp={value:new T.Vector3()},beam={value:new T.Vector3()}
  const spill={value:new T.Vector4()},clock={value:new T.Vector3()}
  const carts={value:new T.Vector2()}
  const batches=new Map()
  let s=1998
  const rnd=()=> (s=Math.imul(1664525,s)+1013904223>>>0)/4294967296
  function material(map,kind){
    if(typeof map==='string'){
      map=new T.TextureLoader().load(src(map+'.jpg'),invalidate)
      map.wrapS=map.wrapT=T.RepeatWrapping
    }
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=2
    const mat=new T.ShaderMaterial({
      uniforms:{albedo:{value:map},lamp,beam,spill,clock,carts},vertexColors:true,
      vertexShader:`
        varying vec3 p,n,tint;
        varying vec2 st;
        void main(){
          p=(modelMatrix*vec4(position,1.)).xyz;n=mat3(modelMatrix)*normal;tint=color;st=uv;
          gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        }`,
      fragmentShader:`
        varying vec3 p,n,tint;
        varying vec2 st;
        uniform sampler2D albedo;
        ${kind==='stone'?'uniform sampler2D oakGlass; uniform vec2 cases[3];':''}
        uniform vec3 lamp,beam,clock;
        uniform vec4 spill;
        uniform vec2 carts;
        void main(){
          vec3 N=normalize(n),V=normalize(cameraPosition-p);
          vec3 L=lamp-p;
          float d=dot(L,L);
          L=normalize(L);
          float fall=max(dot(-L,beam),0.);
          float lantern=(.03+pow(fall,5.)*.30+pow(fall,35.)*1.4)*7./(1.+d);
          float lit=lantern*(.22+.78*max(dot(N,L),0.));
          vec4 texel=texture2D(albedo,st);
          vec3 wood=texel.rgb*tint;
          float grain=dot(texel.rgb,vec3(.33));
          float wall=smoothstep(0.,.47,p.z);
          float up=smoothstep(-.2,1.6,p.y);
          float fresnel=1.-max(dot(N,V),0.);
          float stripe=fract((p.x+.46*p.y+.31*p.z+.47)/3.62);
          float pane=smoothstep(.02,.12,stripe)*(1.-smoothstep(.51,.6,stripe));
          float wash=(.56+.65*pane)*(.4+.63*max(dot(N,vec3(.4,.64,.64)),0.));
          vec3 sky=vec3(.28,.45,.66)*wash*(.46+.54*up);
          float dusk=smoothstep(3.,8.,abs(p.x));
          sky+=vec3(.35,.59,.89)*dusk*(.4+.6*max(0.,sign(p.x)*N.x));
          vec3 Q=vec3(p.x<0.?-2.82:2.82,3.48,p.z>4.1?5.98:2.15);
          vec3 B=Q-p;
          float bulb=4.85*(.18+max(dot(normalize(B),N),0.))/(1.+dot(B,B));
          vec3 R=reflect(-V,N);
          vec3 lampColor=vec3(1.09,.75,.45);
          vec3 amber=vec3(1.,.48,.17);
          vec3 light=sky+vec3(.085,.071,.053)+bulb*amber;
          ${kind==='iron'?`
            float reflection=pow(max(dot(R,L),0.),18.)*lantern;
            float line=pow(max(dot(R,normalize(B)),0.),16.)*1.4;
            wood=tint*(.091+grain*2.8);
            light+=vec3(.66,.79,1.)*smoothstep(.73,.99,R.y)*1.36+amber*line+lampColor*reflection*2.;
          `:kind==='stone'?`
            float fine=texture2D(albedo,st*2.5+.27).g;
            float broad=texture2D(albedo,st*.6+.18).g;
            vec2 mark=vec2(spill.x,.285);
            vec2 dip=p.xz-mark;
            float u=clamp((p.z-.22)/7.88,0.,1.);
            float path=mix(spill.x,.03,smoothstep(.03,.88,u))+.20*sin(u*13.);
            float noise=(grain-.065)*5.1+(fine-.065)*2.57+(broad-.065)*4.35;
            noise+=.087*sin(2.28*p.z+cos(9.*p.x))+sin(7.92*p.x+sin(5.7*p.z))*.042;
            float puddle=length(dip*vec2(1.,.70))-.51;
            float trail=abs(p.x-path)-(.15-.09*u)+max(0.,p.z-8.21);
            float spatter=length(p.xz-vec2(spill.y,.29))-.27;
            float variation=.084*cos(5.89*p.z)+.17*sin(3.97*p.z+sin(8.*p.x));
            float field=min(min(puddle,trail+variation)-.158-spill.z*.163,spatter)+noise*.97+spill.w;
            field+=.13*max(0.,p.z-3.2)*max(0.,.19+sin(2.7*p.z));
            float wet=1.-smoothstep(.0,.016,field);
            float r=length(dip);
            float ripple=sin(64.*r-clock.x*10.)*exp(-3.5*r)*clock.y;
            float v=sign(p.x);
            vec3 P=p+vec3(fine,0.,grain)*.32;
            vec2 q=(P+(P-cameraPosition)*(Q.y/max(cameraPosition.y,.2))-Q).xz;
            q+=vec2(noise*.42+ripple*.8,ripple*.21);
            float lampRef=1./(.07+dot(q,q));
            float rail=min(abs(abs(p.x)-6.42),abs(p.z-7.27));
            float shadow=1.-.89*smoothstep(0.,.85,p.z-.02);
            float ao=(1.-.64*shadow)*(.29+.71*smoothstep(.0,.61,rail+(.86-.86*step(1.45,abs(p.x)))));
            vec2 cart=(p.xz-carts)*vec2(1.4,1.05);
            ao*=.16+.84*smoothstep(.46,1.47,length(cart));
            for(int j=0;j<3;j++){
              vec2 dr=max(abs(p.xz-cases[j])-vec2(.53,.41),vec2(0.));
              ao*=.21+.79*smoothstep(.0,.41,length(dr));
            }
            wood*=ao*(.83+broad*5.23);
            float seam=min(abs(fract(p.x*1.1)-.5),abs(fract(p.z*1.1)-.5));
            wood*=.69+.31*smoothstep(.008,.023,seam);
            light+=amber*lampRef*.63+(.07+fine)*vec3(.34,.66,.92)*pow(abs(V.x),4.)*2.;
            float warp=dot(vec2(p.x,p.z),vec2(.58,.914))+.88*noise+ripple*.18;
            float glass=pow(.51+.48*cos(1.6*warp),1.38);
            vec3 reflectSky=vec3(.43,.7,.93)*pow(fresnel,1.75)*(.12+.56*glass+.91*abs(V.x));
            vec3 reflection=reflectSky+vec3(1.,.41,.07)*(.074+lampRef*.283)+lampColor*lit*.092;
            vec2 hit=p.xy+R.xy*(-p.z/min(-.01,R.z))+vec2(noise*.68+ripple,noise*.6);
            float index=floor(hit.x/2.87+2.);
            vec2 mirror=hit-vec2((index-1.5)*2.87,1.54);
            vec2 at=(mirror/2.4+.5+vec2(mod(index,2.),1.-floor(index/2.)))*.5;
            vec3 reflected=texture2D(oakGlass,at,1.5).rgb*vec3(1.47,.87,.62);
            float mask=(1.-smoothstep(1.17,1.39,length(mirror)))*step(-R.z,1.)*step(R.z,0.)*step(abs(index-1.5),1.52);
            reflection=mix(reflection,reflected+vec3(.037,.026,.015),mask*.92);
            reflection*=.73+.55*fine+1.94*grain+.97*max(.0,noise);
            float edge=1.-smoothstep(.005,.028,abs(field));
            wood=mix(wood,wood*vec3(.58,.32,.09)+reflection*ao*.83,wet);
            light+=vec3(.87,.69,.45)*(.91*edge+ripple*.41+wet*.24);
          `:kind==='wall'?`
            wood*=.12+.88*smoothstep(.2,1.4,p.y);
          `:kind==='oak'?`
            wood*=.72+texture2D(albedo,st*.58+.14).r;
          `:kind==='head'?`
            float g=sin(217.*p.x)*.16+cos(p.y*151.)*.05+3.8*grain;
            light+=.23*vec3(.55,.69,.82)*pow(fresnel,3.)*g;
            float wet=min(abs(p.x-spill.x),abs(p.x-spill.y))+.007*sin(14.*p.y);
            float drip=(1.-smoothstep(.0,.089,wet))*step(p.y,.69);
            wood*=1.-.63*drip;
          `:''}
          float base=.29+.71*smoothstep(.0,.34,p.y+.29*wall);
          float shade=(.41+.59*smoothstep(-2.2,.07,p.z))*base;
          vec3 result=wood*(light+lit*lampColor)*shade;
          ${kind==='glow'?`
            float frost=.94;
            if(abs(p.x)>6.){
              frost=(.24+grain*1.8)*(.45+.55*smoothstep(.92,2.99,p.y));
            }
            result=tint*frost;
          `:''}
          gl_FragColor=vec4(result,1.);
          #include <colorspace_fragment>
        }`
    })
    batches.set(mat,[])
    return mat
  }
  const oak=material('rough_wood','oak'),iron=material('lime','iron')
  const stone=material('paving','stone'),wall=material('factory_brick','wall')
  const glow=material(iron.uniforms.albedo.value,'glow')
  function atlas(kind,size){
    const canvas=document.createElement('canvas')
    canvas.width=canvas.height=size
    return [material(new T.CanvasTexture(canvas),kind),canvas.getContext('2d')]
  }
  const [head,c]=atlas('head',1536)
  stone.uniforms.oakGlass=head.uniforms.albedo
  const cases=[0,1,2].map(()=>new T.Vector2(-40,-40))
  stone.uniforms.cases={value:cases}
  const tint=new T.Color()
  function add(g,mat,col,k=1){
    tint.set(col).multiplyScalar(k)
    const rgb=new Float32Array(g.attributes.position.count*3)
    for(let j=0;j<rgb.length;j+=3)tint.toArray(rgb,j)
    g.setAttribute('color',new T.BufferAttribute(rgb,3))
    batches.get(mat).push(g)
  }
  function box(mat,col,x,y,z,w,h,d,a=0,k=1,scale=1){
    const g=new T.BoxGeometry(w,h,d)
    const u=g.attributes.uv,r=rnd(),s=rnd()
    for(let j=0;j<u.count;j++){
      const size=j>>3
      const l=size? w:d, v=size===1?d:h
      let tx=u.getX(j)*l/scale,ty=u.getY(j)*v/scale
      if(mat===oak&&l>v)[tx,ty]=[ty,tx]
      u.setXY(j,r+tx,s+ty)
    }
    add(g.rotateZ(a).translate(x,y,z),mat,col,k)
  }
  const bronze=0xc79450, metal=0x857974,black=0x35241c
  function rod(x,y,z,r,h,axis='y',col=metal,k=1,sides=12){
    const g=new T.CylinderGeometry(r,r,h,sides)
    if(axis==='z')g.rotateX(pi/2)
    if(axis==='x')g.rotateZ(pi/2)
    add(g.translate(x,y,z),iron,col,k)
  }
  function profile(x,y,points,col,mat,curve=false){
    const g=new T.LatheGeometry(points.map(v=>new T.Vector2(...v)),56).rotateX(pi/2)
    const uv=g.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*7,uv.getY(j)*(curve?2:.4))
    add(g.translate(x,y,0),mat,col,1.3)
  }
  for(let i=0;i<4;i++){
    const x=row(i),y=height
    {
      const g=new T.CircleGeometry(radius,56)
      const uv=g.attributes.uv
      for(let j=0;j<uv.count;j++)uv.setXY(j,((i%2)+uv.getX(j)*.988+.006)*.5,((i<2?1:0)+uv.getY(j)*.988+.006)*.5)
      add(g.translate(x,y,0),head,0xfff6ea,1.38)
    }
    const r=d=>radius+.045+.123*Math.sin((d+.16)/2.95*pi)
    profile(x,y,Array.from({length:15},(_,n)=>[r(2.74-n*.2),n*.2-2.74]),0xb08057,oak,true)
    profile(x,y,[[1.248,.057],[1.232,.093],[1.2,.089],[1.19,.0]],0xbf8358,oak)
    for(const d of [.014,.32,.863,1.84,2.49]){
      const w=d<.1?.074:.052
      profile(x,y,[[r(d+w)-.014,-d-w],[r(d+w)+.014,-d-w],[r(d-w)+.016,-d+w],[r(d-w)-.009,-d+w]],metal,iron)
    }
    for(let j=0;j<22;j++){
      const a=j*pi/11
      rod(x+1.225*Math.sin(a),y+1.225*Math.cos(a),.092,.013,.01,'z',metal,1.29,6)
    }
    // A brass sample cock with the old tap washer and thumb key.
    rod(x,y+.06,.02,.097,.044,'z',black)
    rod(x,y+.06,.054,.071,.055,'z',bronze,1.5,8)
    rod(x,y+.06,.13,.038,.144,'z',bronze,1.5)
    rod(x,y+.046,.206,.041,.152,'y',bronze,1.4)
    rod(x,y+.11,.206,.053,.023,'y',bronze,1.4,8)
    rod(x,y-.036,.206,.033,.046,'y',bronze,1.2)
    rod(x,y-.061,.206,.037,.016,'y',bronze,1.5)
    rod(x,y+.143,.206,.014,.075,'y',bronze)
    rod(x,y+.174,.206,.019,.188,'x',bronze,1.8)
    rod(x,y-.83,.023,.245,.046,'z',black)
    rod(x,y-.83,.054,.22,.054,'z',0x784321)
    box(oak,0xb38454,x,y-.82,.124,.678,.115,.118)
    for(const sign of [-1,1]){
      box(iron,metal,x+sign*.256,y-.82,.163,.055,.164,.088)
      rod(x+sign*.256,y-.82,.211,.028,.04,'z',metal,1.4,6)
      box(oak,0x995e3b,x+sign*.73,.34,-.25,.54,.23,.421,sign*.6)
    }
    rod(x,y-.82,.213,.045,.104,'z',metal,1.6,6)
    box(oak,0xb48d65,x,.14,-.29,2.37,.28,.535)
  }
  const coal=0x36201a
  const bunch=parent=>{
    for(const [mat,list] of batches){
      if(!list.length)continue
      parent.add(new T.Mesh(mergeGeometries(list),mat))
      for(const g of list)g.dispose()
      list.length=0
    }
  }
  function hose(points,r,col,k=1,mat=iron){
    const path=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)))
    add(new T.TubeGeometry(path,26,r,8,false),mat,col,k)
  }
  // The cooper’s yard is just past a pair of opened plank doors. Keep the
  // entrance wide enough to identify all four foeders from outside.
  box(stone,0xd6bda3,0,-.05,4,13.4,.1,14,0,1.78,4.9)
  box(wall,0xcba689,0,2,-3.03,13.4,4.5,.1,0,1.8,2)
  box(wall,0xebb99c,0,3.86,7.47,3.62,1.1,.20,0,1.78,2)
  box(wall,0xa87763,0,2,11.01,13.4,4.5,.1,0,1.62,2)
  box(oak,0x684330,0,3.32,7.47,4.17,.37,.45)
  for(const sign of [-1,1]){
    box(wall,0xebb99c,sign*4.25,2,7.47,4.91,4.4,.20,0,1.79,2)
    box(wall,0xeab393,sign*6.62,2,4,.1,4.5,14,0,1.9,2)
    box(oak,0x684330,sign*1.78,1.6,7.47,.24,3.24,.37)
    for(let j=0;j<12;j++)box(oak,0xaa7147,sign*1.83,1.58,7.63+.188*j,.118,3.12,.183)
    for(const y of [.4,1.41,2.71]){
      box(iron,coal,sign*1.73,y,8.68,.08,.109,2.29)
      for(let j=0;j<7;j++)rod(sign*1.68,y,7.6+.34*j,.025,.03,'x',bronze)
    }
    rod(sign*1.66,1.2,9.69,.043,.29,'x',bronze)
    for(const z of [1.84,3.53,5.66,9.51]){
      const x=sign*6.5
      box(glow,0xb8d9fa,x,2.18,z,.115,2.6,1.52)
      for(let j=-2;j<3;j++)box(iron,black,x-sign*.064,2.18,z+j*.37,.085,2.69,.041)
      for(let j=-3;j<=3;j++)box(iron,metal,x-sign*.074,2.18+j*.43,z,.083,.047,1.55)
      box(oak,0x74442a,x,.854,z,.57,.09,1.65)
    }
    const u=sign*2.82
    for(const z of [2.15,5.98]){
      rod(u,3.893,z,.015,.65,'y',black)
      rod(u,3.71,z,.067,.23,'y',bronze)
      add(new T.CylinderGeometry(.063,.279,.125,24).translate(u,3.62,z),iron,black)
      add(new T.SphereGeometry(.091,18,10).translate(u,3.51,z),glow,0xffdea4,1.48)
    }
    // Oak sample shelves opposite the cooperage.
    for(let k=0;k<4;k++){
      const y=.41+k*.55
      box(oak,0x82512a,sign*4.46,y,7.09,3.26,.07,.526)
      for(let j=0;j<17;j++){
        if(rnd()<.28)continue
        const g=new T.LatheGeometry([[.058,0],[.058,.218],[.026,.276],[.019,.367],[.024,.371],[.024,.392],[0,.392]].map(v=>new T.Vector2(...v)),8)
        add(g.translate(sign*(3.08+j*.174),y+.035,6.97+rnd()*.19),iron,rnd()<.5?0x342818:0x182715)
      }
    }
    for(const x of [2.93,6.01])box(oak,0x855438,sign*x,1.27,7.06,.12,2.54,.488)
    for(const z of [-.58,4.61,6.97]){
      box(oak,0x795238,sign*6.22,1.86,z,.263,3.72,.289)
      box(oak,0x795238,sign*5.73,3.19,z,1.58,.187,.21,sign*.81)
    }
  }
  for(let i=-2;i<=2;i++)box(oak,0x774f35,i*2.87,3.99,4,.286,.342,14)
  for(let i=0;i<46;i++)box(oak,0xb4855a,0,4.183,-2.88+.31*i,13.4,.15,.305)
  for(const z of [-.63,.29,4.61,6.97,9.86])box(oak,0x966140,0,3.7,z,13.4,.35,.323)
  for(const z of [.66,6.51,8.26]){
    box(iron,coal,0,.001,z,12,.002,.124)
    for(let i=-2;i<=2;i++)box(iron,metal,0,.004,z+i*.026,12,.003,.014)
  }
  bunch(scene)
  // Reuse the vehicle Claire drove. Only the rear is visible in this bay.
  const vehicle=deliveryVan()
  vehicle.group.position.set(3.71,0,9.35)
  vehicle.group.rotation.y=pi/2
  scene.add(vehicle.group,new T.HemisphereLight(0xfff7e3,0x75635c,1.08))
  const sun=new T.DirectionalLight(0xffdfac,1.55)
  sun.position.set(-5,6,-4);scene.add(sun)

  const cart=new T.Group()
  scene.add(cart)
  for(const sign of [-1,1]){
    for(const z of [-.38,.38]){
      rod(sign*.45,.135,z,.133,.067,'x',coal,1.2,20)
      rod(sign*.45,.135,z,.082,.087,'x',metal,1.09)
      rod(sign*.45,.135,z,.036,.093,'x',bronze,1.15)
      box(iron,metal,sign*.35,.247,z,.11,.257,.149)
      box(oak,0x865534,sign*.238,.43,z,.255,.112,.118,sign*.59)
    }
    for(const x of [.095,.286,.477])box(oak,0xad8156,sign*x,.312,0,.188,.088,1.16)
    box(iron,coal,sign*.531,.27,.0,.068,.099,1.17)
    hose([[sign*.505,.275,.27],[sign*.505,.4,.59],[sign*.505,.94,.66]],.027,metal)
    rod(sign*.505,.932,.66,.044,.12,'x',bronze)
  }
  rod(0,.932,.66,.035,1.015,'x',black)
  const y=.738
  const m=d=>.315+.039*Math.cos(d/.984*pi)
  profile(0,y,Array.from({length:17},(_,n)=>[m(n*.062-.496),n*.062-.496]),0xe8b377,oak,true)
  for(const z of [-.458,-.322,-.16,.16,.322,.458])
    profile(0,y,[[m(z-.016)-.003,z-.016],[m(z-.016)+.01,z-.016],[m(z+.016)+.01,z+.016],[m(z+.016)-.003,z+.016]],0x5a524c,iron)
  for(const sign of [-1,1]){
    add(new T.CircleGeometry(.316,32).rotateY(sign>0?0:pi).translate(0,y,.49*sign),oak,0xe4bb8c,1.28)
    const g=new T.TorusGeometry(.304,.012,5,32).translate(0,y,.49*sign)
    add(g,iron,bronze)
  }
  rod(0,1.09,0,.071,.045,'y',bronze)
  rod(0,1.114,0,.049,.01,'y',coal)
  bunch(cart)
  const [tag,label]=atlas('mark',256)
  const card=new T.Mesh(new T.PlaneGeometry(.282,.165),new T.MeshBasicMaterial({map:tag.uniforms.albedo.value}))
  card.position.set(0,.78,.497)
  cart.add(card)
  // Case blocks can be pulled out of the aisle. Height leaves a line of
  // sight from the entrance to the small hatch under the foeder.
  const stack=new T.Group()
  for(const y of [.0,.362]){
    box(oak,0x654225,0,y+.056,0,1.1,.104,.84)
    for(const sign of [-1,1]){
      for(let j=0;j<2;j++){
        box(oak,0xc18a4a,0,y+.156+j*.123,sign*.42,1.1,.101,.036)
        box(oak,0xd49b55,sign*.54,y+.156+j*.123,0,.039,.101,.871)
      }
      for(const k of [-1,1])box(iron,metal,sign*.505,y+.175,k*.445,.06,.32,.014)
    }
  }
  for(let x=-3;x<=3;x++)for(let z=-2;z<=2;z++){
    const g=new T.LatheGeometry([[.061,0],[.061,.21],[.026,.266],[.021,.347],[.025,.36],[.025,.387],[0,.387]].map(v=>new T.Vector2(...v)),7)
    add(g.translate(x*.147,.453,z*.15),iron,rnd()>.5?0x212f0e:0x31210c,1.29)
  }
  bunch(stack)
  const blocks=[]
  const patch=new T.Group()
  box(oak,0xd6a36d,0,.54,.19,.496,.162,.112,-.12)
  for(const x of [-.174,.174])rod(x,.54-x*.117,.248,.019,.033,'z',bronze,1.75,7)
  bunch(patch)
  scene.add(patch)
  // The hose attaches to a dedicated low draw-off on the side of the
  // hatch. It never contacts the spilled beer.
  const transfer=new T.Group()
  const path=[[-.326,.68,.09],[-.423,.68,.276],[-.469,.339,.398],[-.562,.142,.627],[-.58,.14,1.21],[-.466,.88,1.32],[-.193,1.261,1.21],[0,1.235,1.2],[0,1.108,1.2]]
  hose(path,.027,0xd6481a,1.25)
  rod(-.367,.68,.17,.047,.14,'z',bronze,1.78)
  rod(0,1.16,1.2,.035,.085,'y',bronze)
  // Brass hand pump connected at ground level.
  box(iron,0x403932,-.58,.07,1,.159,.115,.359)
  rod(-.58,.161,1,.101,.253,'z',0xc49958)
  rod(-.58,.17,1,.087,.232,'x',bronze)
  bunch(transfer)
  const pump=new T.Mesh(new T.BoxGeometry(.021,.451,.027).translate(0,.222,0),new T.MeshBasicMaterial({color:0xaa724a}))
  pump.position.set(-.58,.186,1)
  transfer.add(pump)
  scene.add(transfer)
  const drops=new T.Group()
  const stream=new T.Mesh(new T.CylinderGeometry(.012,.006,.45,8),new T.MeshBasicMaterial({color:0xffbd5b}))
  stream.position.set(0,.285,.225)
  drops.add(stream)
  const drop=new T.Mesh(new T.SphereGeometry(.023,8,6),new T.MeshBasicMaterial({color:0xffdb8c}))
  drop.scale.y=1.45
  const small=drop.clone()
  scene.add(drop,small,drops)
  const rings=[]
  for(let i=0;i<3;i++){
    const ring=new T.Mesh(new T.RingGeometry(.975,1,24).rotateX(-pi/2),new T.MeshBasicMaterial({color:0xffc269,transparent:true,opacity:.65,depthWrite:false}))
    ring.position.y=.008
    rings.push(ring)
    scene.add(ring)
  }

  const grain=oak.uniforms.albedo.value
  let signature=''
  function paint(numbers){
    const key=numbers.join('.')+!!grain.image+document.fonts.check('500 80px Caveat')
    if(signature===key)return
    signature=key
    s=1989
    for(const [i,v] of numbers.entries()){
      const u=(i%2)*768+384,t=(i>>1)*768+384
      c.save()
      c.translate(u,t)
      c.beginPath();c.rect(-384,-384,768,768);c.clip()
      c.fillStyle=['#98765c','#875f47','#ad906e','#8e6d5b'][i]
      c.fillRect(-384,-384,768,768)
      for(let a=-395;a<384;){
        const w=Math.ceil(41+rnd()*32)
        if(grain.image){
          c.save()
          c.globalCompositeOperation='overlay'
          c.globalAlpha=.8+rnd()*.2
          c.drawImage(grain.image,rnd()*836,rnd()*88,w*1.8,886,a,-384,w,768)
          c.restore()
        }
        c.fillStyle=rnd()>.49?'#1b0e0924':'#ffe5ba0a'
        c.fillRect(a,-384,w,768)
        c.fillStyle='#251508a6';c.fillRect(a,-384,rnd()*2+1,768)
        c.fillStyle='#f5cd8f4c';c.fillRect(a+2,-384,1,768)
        a+=w
      }
      function wash(x,y,w,h,color){
        c.save();c.translate(x,y);c.scale(w,h)
        const g=c.createRadialGradient(0,0,0,0,0,1)
        g.addColorStop(0,color);g.addColorStop(1,'transparent')
        c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
      }
      for(let j=0;j<135;j++)wash(754*(rnd()-.5),754*(rnd()-.5),2+rnd()*48,30+rnd()*150,rnd()>.62?'#f5d29437':'#2f180f4f')
      for(let j=0;j<50;j++){
        const x=38*(rnd()-.5),h=62+rnd()*201
        const g=c.createLinearGradient(x,-24,x,h)
        g.addColorStop(0,'#1c080653');g.addColorStop(1,'#1b0c0600')
        c.fillStyle=g;c.fillRect(x,-24,1+4*rnd(),h)
      }
      wash(4,-12,89,56,'#26150ae3')
      wash(20,-44,53,18,'#160a05d6')
      wash(16,-10,24,67,'#160a05d6')
      wash(5,283,173,149,'#1c0806df')
      wash(1,270,210,61,'#190e09bd')
      const edge=c.createRadialGradient(10,32,120,-3,5,384)
      edge.addColorStop(0,'#25150600');edge.addColorStop(.61,'#21120837')
      edge.addColorStop(.90,'#1c0e098f');edge.addColorStop(1,'#0f0604fa')
      c.fillStyle=edge;c.fillRect(-384,-384,768,768)
      c.save()
      c.rotate((rnd()-.5)*.164)
      c.textAlign='center'
      c.font='bold 25px Georgia,serif';c.fillStyle='#231104a8'
      c.fillText('D  ·  S',0,-89)
      c.font='bold 17px Georgia,serif'
      c.fillText((112+[1,4,-5,2][i])+' HL',0,-64)
      c.shadowBlur=5;c.shadowColor='#331708'
      c.font='500 171px Caveat, cursive';c.fillStyle='#fffbe7df'
      c.fillText(v,0,-128)
      c.restore()
      c.rotate((rnd()-.58)*.16)
      c.font='500 33px Caveat, cursive';c.fillStyle='#fff8d866'
      c.fillText(['J. V.', 'D. S.', '87', 'V. S.'][i],-247+rnd()*53,-20+rnd()*131)
      for(let j=0;j<3900;j++){
        c.fillStyle=j%3?'#27130633':'#ebd39b38'
        c.fillRect(768*rnd()-384,768*rnd()-384,.4+rnd()*2,.4+rnd()*4)
      }
      c.restore()
    }
    for(const mat of [head])mat.uniforms.albedo.value.needsUpdate=true
  }
  document.fonts.load('500 80px Caveat').then(invalidate,()=>{})
  let lastLabel=''
  function frame(input,t,cam,x,z,elapsed){
    const {numbers,leak,other,blocks:ids,wet,patched,saved}=input
    paint(numbers)
    const note=saved?'№ '+numbers[leak]:'VIDE'
    if(lastLabel!==note){
      lastLabel=note
      label.fillStyle='#201c16';label.fillRect(0,0,256,256)
      label.textAlign='center';label.fillStyle='#ffeac6'
      label.font='500 88px Caveat,cursive'
      label.fillText(note,128,164,222)
      tag.uniforms.albedo.value.needsUpdate=true
    }
    for(let n=0;n<cases.length;n++){
      const i=ids[n]
      if(i==null)cases[n].set(-40,-40)
      else cases[n].set(row(i),lane(i))
    }
    for(let n=0;n<Math.max(blocks.length,ids.length);n++){
      if(!blocks[n]){
        blocks[n]=stack.clone()
        scene.add(blocks[n])
      }
      const b=blocks[n],i=ids[n]
      b.visible=i!=null
      if(b.visible)b.position.set(row(i),0,lane(i))
    }
    const X=row(leak),S=row(other)
    cart.position.set(x,0,z)
    carts.value.set(x,z)
    spill.value.set(X,S,wet,0)
    clock.value.set(t,saved?0:1,0)
    transfer.position.x=X
    transfer.visible=!!saved
    pump.rotation.x=.3+.64*Math.sin(t*8)
    patch.position.x=S
    patch.visible=!!patched
    drops.position.x=X
    drops.visible=!saved||elapsed<.59
    drop.visible=drops.visible
    drop.position.set(X,.54-.512*(t%0.31/.31)**2,.225)
    small.visible=!patched
    small.position.set(S,.51-.47*(t%.85/.85)**3,.208)
    for(let n=0;n<3;n++){
      const ring=rings[n],second=n===2
      const f=second?(t/.85)%1:(t/.62+n*.5)%1
      ring.position.set(second?S:X,.008,.23)
      ring.visible=second?!patched:drops.visible
      ring.material.opacity=(1-f)*.74
      ring.scale.setScalar(.02+f*(second?.33:.48))
    }
    lamp.value.set(.071,-.071,.035).applyMatrix4(cam.matrixWorld)
    beam.value.set(0,-.08,-1).transformDirection(cam.matrixWorld)
  }
  function dispose(){
    const materials=new Set([...batches.keys()]),maps=new Set(),geo=new Set()
    function collect(m){
      if(m.geometry)geo.add(m.geometry)
      if(m.material)materials.add(m.material)
    }
    scene.traverse(collect);stack.traverse(collect)
    for(const g of geo)g.dispose()
    for(const m of materials){
      if(m.map)maps.add(m.map)
      if(m.uniforms?.albedo)maps.add(m.uniforms.albedo.value)
      m.dispose()
    }
    for(const map of maps)map.dispose()
  }
  return {scene,frame,dispose,spill,cart,stack,transfer,drops,drop,small,patch,rings,carts}
}
