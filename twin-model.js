import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const pi=Math.PI,clamp=T.MathUtils.clamp
const src=name=>window.CELLAR_ASSETS?.['materials/'+name]||'materials/'+name


export const row=i=>i ? .88 : -.88
export const height=1.26
const radius=1.2
// The old cellar in a dry winter. Batch all fixed surfaces together and
// keep just the two draught casks, hoses and tasting glasses articulated.
export function twinModel(invalidate,rack=null){
  const scene=new T.Scene()
  scene.background=new T.Color(0x433329)
  const lamp={value:new T.Vector3()},beam={value:new T.Vector3()}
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
      uniforms:{albedo:{value:map},lamp,beam},vertexColors:true,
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
        uniform vec3 lamp,beam;
        void main(){
          vec3 N=normalize(n),V=normalize(cameraPosition-p);
          vec3 L=lamp-p;
          float d=dot(L,L);
          L=normalize(L);
          float fall=max(dot(-L,beam),0.);
          float lantern=(.03+pow(fall,5.)*.30+pow(fall,35.)*1.4)*4.25/(1.+d);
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
          vec3 Q=vec3(p.x<0.?-1.47:1.47,2.737,p.z>2.6?4.92:.094);
          vec3 B=Q-p;
          float bulb=4.12*(.18+max(dot(normalize(B),N),0.))/(1.+dot(B,B));
          vec3 R=reflect(-V,N);
          vec3 lampColor=vec3(1.09,.75,.45);
          vec3 amber=vec3(1.,.56,.25);
          vec3 light=sky+vec3(.085,.071,.053)+bulb*amber;
          float rim=max(dot(N,vec3(.33,.51,-.79)),0.);
          light+=vec3(.37,.67,1.)*(.18+1.51*rim)*smoothstep(1.72,2.48,p.y);
          ${kind==='iron'?`
            float reflection=pow(max(dot(R,L),0.),18.)*lantern;
            float line=pow(max(dot(R,normalize(B)),0.),16.)*1.4;
            wood=tint*(.091+grain*2.8);
            light+=vec3(.66,.79,1.)*smoothstep(.73,.99,R.y)*1.36+amber*line+lampColor*reflection*2.;
          `:kind==='stone'?`
            float fine=texture2D(albedo,st*2.5+.27).g;

            float edge=min(abs(abs(p.x)-4.9),abs(p.z-6.65));
            float shadow=smoothstep(.0,.54,max(p.z-.04,abs(p.x)-${rack?'2.6':'1.71'}));
            float ao=(.13+.87*shadow)*smoothstep(0.,.6,edge);
            float seam=min(abs(fract(p.x*1.4)-.5),abs(fract(p.z*1.4)-.5));
            wood*=ao*(.55+.45*smoothstep(.008,.023,seam));
            vec2 q=(p+(p-cameraPosition)*(Q.y/max(cameraPosition.y,.2))-Q).xz;
            ${rack?`
            // Pick the lamp nearest the reflected ray. Picking by tile
            // instead creates a hard seam across the long aisle.
            vec2 reflected=q+Q.xz;
            q.x=abs(reflected.x)-1.47;
            q.y=reflected.y-(reflected.y>2.507?4.92:.094);
            `:''}
            q+=vec2(grain*2.-fine,-fine)*2.;
            light+=amber*2.8/(.22+dot(q,q))+(.07+fine)*vec3(.34,.66,.92)*pow(abs(V.x),4.)*3.;
          `:kind==='wall'?`
            wood*=.12+.88*smoothstep(.2,1.4,p.y);
          `:kind==='oak'?`
            wood*=.72+texture2D(albedo,st*.58+.14).r;
          `:kind==='head'?`
            float g=sin(217.*p.x)*.16+cos(p.y*151.)*.05+3.8*grain;
            light+=.23*vec3(.55,.69,.82)*pow(fresnel,3.)*g;
          `:''}
          float base=.29+.71*smoothstep(.0,.34,p.y+.29*wall);
          float shade=(.66+.34*smoothstep(-2.2,.07,p.z))*base;
          vec3 result=wood*(light+lit*lampColor)*shade;
          ${kind==='glow'?`
            float frost=.94;
            if(abs(p.x)>4.||p.z< -2.48){
              frost=(.26+grain*1.99)*(.22+.82*smoothstep(2.03,2.88,p.y));
            }
            result=tint*frost;
          `:''}
          float mist=.012*max(0.,5.-abs(p.x))*(1.-smoothstep(-2.,.31,p.z));
          result+=mist*vec3(.22,.49,.92)*smoothstep(1.97,2.56,p.y);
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

  const casks=[],glasses=[],hoseRig=new T.Group(),streams=[]
  const coin=new T.Group(),ticket=new T.Group()
  scene.add(hoseRig,coin,ticket)
  function mesh(parent,geo,col,x,y,z,alpha=1){
    const m=new T.Mesh(geo,new T.MeshBasicMaterial({color:col,transparent:alpha<1,opacity:alpha,depthWrite:alpha===1}))
    m.position.set(x,y,z);parent.add(m)
    return m
  }
  for(let i=0;i<(rack?3:4);i++){
    const x=0,y=0
    const tub=new T.Group()
    if(rack)tub.position.set(rack.row(i),height,0)
    else tub.position.set(i<2?row(i):(i===2?-2.88:2.88),height,i<2?0:-1.07)
    tub.scale.setScalar(.598);scene.add(tub)
    casks.push(tub)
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

    rod(0,1.353,-1.19,.097,.126,'y',bronze)
    bunch(tub)
    if(i>=2||rack)continue
    const sign=i?1:-1,X=row(i)
    const glass=new T.Group()
    glass.position.set(X,.675,.123);scene.add(glass)
    mesh(glass,new T.CylinderGeometry(.098,.064,.226,24,true),0xc8e2f8,0,.124,0,.14)
    mesh(glass,new T.TorusGeometry(.098,.003,6,36),0xfff7d1,0,.237,0,.88).rotation.x=pi/2
    mesh(glass,new T.CylinderGeometry(.064,.066,.013,24),0xdee6f1,0,.011,0,.48)
    for(const x of [-1,1]){
      mesh(glass,new T.BoxGeometry(.008,.186,.006),0xffffff,x*.069,.135,.038,.61).rotation.z=-x*.133
    }
    const sample=mesh(glass,new T.CylinderGeometry(.09,.06,.17,28).translate(0,.085,0),0xe58c16,0,.02,0,.92)
    // Amber through the middle with dark edges and a glint on the lip.
    const rgb=[]
    for(let j=0;j<sample.geometry.attributes.position.count;j++){
      const x=sample.geometry.attributes.position.getX(j)
      const e=Math.abs(x/.09)
      rgb.push(1-e**3*.81,1-e*.9,.96-e*.68)
    }
    sample.geometry.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    sample.material.vertexColors=true
    const foam=mesh(glass,new T.CylinderGeometry(.091,.09,.012,28),0xffedc5,0,.197,0)
    const pour=mesh(glass,new T.CylinderGeometry(.007,.004,.214,8),0xffc66b,0,.294,0)
    glasses.push({glass,sample,foam,pour})
    // A single supply splits overhead. Leave both ends free to show the
    // falling wort just above the open funnels.
    const end=X-sign*.045
    hose([[sign*.04,2.79,-.55],[sign*.6,2.84,-.24],[end,2.64,-.45],[X,2.52,-.71]],.048,0x8c4e2c)
    rod(X,2.497,-.71,.068,.103,'y',bronze,2)
    add(new T.CylinderGeometry(.148,.05,.112,26).translate(X,2.176,-.71),iron,bronze,2)
    const stream=mesh(hoseRig,new T.CylinderGeometry(.025,.019,.234,12).translate(0,-.117,0),0xffac27,X,2.447,-.71)
    const specks=new T.InstancedMesh(new T.SphereGeometry(.01,5,4),new T.MeshBasicMaterial({color:0xffdf9b}),12)
    specks.frustumCulled=false
    hoseRig.add(specks)
    streams.push({stream,specks,X})
    for(let j=0;j<4;j++){
      const g=new T.TorusGeometry(.051,.009,8,16)
      add(g.rotateX(pi/2).translate(X,2.515+j*.021,-.71),iron,metal)
    }
    bunch(hoseRig)
  }
  rod(0,3.14,-.55,.062,.757,'y',bronze)
  rod(0,2.795,-.55,.087,.211,'x',bronze)
  for(const y of [2.89,2.92,3.22])rod(0,y,-.55,.079,.026,'y',metal)
  bunch(hoseRig)
  for(let j=0;j<11;j++){
    const x=(rnd()-.5)*.44,z=.17+rnd()*.16,n=j<3?8-j*2:1
    for(let k=0;k<n;k++)rod(x,.682+k*.016,z,.054,.015,'y',0xf3ab32,2.1)
  }
  bunch(coin)
  const [tag,ct]=atlas('tag',256)
  ct.fillStyle='#e7c184';ct.fillRect(0,0,256,256)
  ct.fillStyle='#503016';ct.textAlign='center';ct.font='bold 92px Georgia'
  ct.fillText('JAN',128,161)
  add(new T.PlaneGeometry(.43,.26).translate(0,.53,.327),tag,0xffffff,1.5)
  rod(0,.62,.335,.023,.012,'z',metal)
  bunch(ticket)
  // Timber saddles, plank shelf for tasting and angled knee braces.
  for(const tub of casks){
    const {x,z}=tub.position
    for(const zz of [z-.168,z-1.21]){
      box(oak,0xd59f6e,x,.334,zz,1.74,.21,.26)
      for(const sign of [-1,1]){
        box(oak,0x986542,x+sign*.601,.124,zz,.254,.248,.242)
        box(oak,0xb07849,x+sign*.413,.529,zz,.32,.127,.23,sign*.583)
        rod(x+sign*.601,.336,zz+.133,.038,.036,'z',metal,1.83,6)
      }
    }
    box(oak,0xcda079,x,.634,z+.149,.78,.078,.349)
    for(const sign of [-1,1])box(iron,metal,x+sign*.299,.485,z+.014,.046,.24,.088)
  }
  box(stone,0xd1b49b,0,-.083,2.1,10,.166,9.55,0,1.9,2.48)
  rack?.bottles({box,rod,oak,iron,metal,rnd})
  // Radial bloom around the filament without a render pass.
  const flare=document.createElement('canvas')
  flare.width=flare.height=96
  const l=flare.getContext('2d'),grad=l.createRadialGradient(48,48,1,48,48,48)
  for(const [at,a] of [[0,.96],[.16,.53],[.42,.154],[.77,.042],[1,0]])grad.addColorStop(at,'rgba(255,182,69,'+a+')')
  l.fillStyle=grad;l.fillRect(0,0,96,96)
  const glowMap=new T.CanvasTexture(flare)
  glowMap.colorSpace=T.SRGBColorSpace
  const halo=new T.SpriteMaterial({map:glowMap,blending:T.AdditiveBlending,transparent:true,depthWrite:false})
  for(const sign of [-1,1]){
    box(wall,0xdac2ab,sign*5.04,1.9,2.1,.24,3.8,9.87,0,1.51,3.22)
    box(wall,0xe2c7b0,0,1.9,sign*4.86+2.11,10,.06+3.8,.24,0,1.66,3.22)
    for(const z of [-.8,2.7,5.6]){
      const x=sign*4.82
      box(glow,0xabc8dc,x,1.927,z,.044,2.31,1.779)
      box(oak,0xb68358,x, .768,z,.349,.164,2.09)
      for(let j=-2;j<=2;j++)box(iron,black,x-sign*.054,1.926,z+j*.448,.097,2.39,j%2?.033:.059)
      for(let j=-2;j<=2;j++)box(iron,black,x-sign*.057,1.926+j*.57,z,.109,.036,1.889)
    }
    for(const x of [sign*1.848,sign*4.44]){
      for(const z of [-2.28,6.53])box(oak,0xb98a60,x,1.79,z,.2,3.63,.251)
      box(oak,0xa17146,x,3.521,2.12,.171,.26,9.77)
    }
    for(const z of [-1.24,1.7,4.51]){
      box(oak,0xb4855a,sign*4.52,1.83,z,.219,3.67,.26)
      box(oak,0xb4855a,sign*3.892,2.778,z,.17,1.94,.167,sign*.844)
    }
    for(const z of [.094,4.92]){
      const x=sign*1.47
      rod(x,3.26,z,.016,.689)
      rod(x,2.929,z,.078,.147,'y',bronze)
      add(new T.CylinderGeometry(.092,.312,.115,28).translate(x,2.83,z),iron,0x544436)
      add(new T.SphereGeometry(.112,18,12).translate(x,2.737,z),glow,0xffde92,1.64)
      rod(x,2.78,z,.319,.021,'y',bronze)
      const light=new T.Sprite(halo)
      light.scale.set(1.71,1.71,1)
      light.position.set(x,2.708,z+.154)
      scene.add(light)
    }
    for(let j=0;j<11;j++)box(oak,0xc18e5f,sign*(1.18+j*.302),1.55,6.59,.29,3.1,.099)
    box(oak,0xb37e52,sign*2.6,1.401,6.514,.213,3.92,.128,-sign*.894)
    for(const y of [.34,2.69])box(iron,metal,sign*2.6,y,6.506,3.34,.154,.153)
    rod(sign*1.33,1.275,6.411,.071,.13,'z',bronze,1.92)
  }
  for(let j=0;j<37;j++)box(oak,0xbf905e,0,3.719,-2.7+j*.27,10,.167,.264)
  for(const z of [-1.24,1.7,4.51])box(oak,0xb18459,0,3.332,z,10,.245,.248)
  // Frost on the high north windows casts a blue line on the upper hoops.
  box(glow,0xc4def5,0,2.712,-2.56,7.85,1.13,.059)
  for(let j=-10;j<=10;j++){
    box(iron,black,j*.39,2.702,-2.51,j%3?.031:.084,1.16,.079)
  }
  for(const y of [2.158,2.698,3.242])box(iron,black,0,y,-2.487,7.92,.039,.085)
  box(oak,0xb3875b,0,2.098,-2.41,8.25,.13,.33)
  for(const x of [-1.848,1.848]){
    box(oak,0xa87143,x*.783,3.081,-2.267,.133,1.28,.137,-Math.sign(x)*.758)
  }
  // Keep the bottle store out of the forward-facing draw calls. Its
  // geometry is only submitted when the camera turns toward the doors.
  bunch(scene)
  for(const sign of [-1,1]){
    const x=sign*.513
    for(const y of [.32,.71,1.1,1.49,1.88,2.27,2.66,3.05]){
      box(oak,0xc59661,x,y,6.477,1.02,.06,.35)
      if(y>=3)continue
      for(let j=-4;j<=4;j++){
        if(rnd()<.27)continue
        const X=x+j*.103
        rod(X,y+.133,6.423,.044,.197,'y',0x243b1b,1,8)
        add(new T.CylinderGeometry(.016,.044,.044,8).translate(X,y+.252,6.423),iron,0x243b1b)
        rod(X,y+.313,6.423,.016,.078,'y',0x243b1b,1,8)
        rod(X,y+.353,6.423,.021,.012,'y',bronze,1,8)
        if(rnd()<.24)rod(X,y+.132,6.423,.045,.087,'y',0xd7be8f,1.21,8)
      }
    }
    box(oak,0xa07046,sign*1.01,1.535,6.462,.077,3.07,.371)
  }
  box(oak,0x976543,0,1.535,6.462,.061,3.07,.371)
  bunch(scene)
  const grain=oak.uniforms.albedo.value
  const signatures=[],nextSeeds=[]
  let written,ink,grainLoaded=false,fontLoaded=false
  let stamp
  function paint(numbers,marks,view){
    const labels=rack?.key(view)
    if(stamp===labels&&ink===marks&&written?.every((n,i)=>n===numbers[i])&&grainLoaded===!!grain.image)return
    stamp=labels
    ink=marks;written=numbers;grainLoaded=!!grain.image
    s=1989
    for(const [i,v] of numbers.entries()){
      // A signature on one barrel should not regenerate its neighbours.
      // Preserve the grain pattern even when a preceding cask is skipped.
      const key=[v,JSON.stringify(marks[i]),grainLoaded,fontLoaded,labels].join('|')
      if(signatures[i]===key){s=nextSeeds[i];continue}
      signatures[i]=key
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
      for(let j=0;grainLoaded&&j<135;j++)wash(754*(rnd()-.5),754*(rnd()-.5),2+rnd()*48,30+rnd()*150,rnd()>.62?'#f5d29437':'#2f180f4f')
      for(let j=0;grainLoaded&&j<50;j++){
        const x=38*(rnd()-.5),h=62+rnd()*201
        const g=c.createLinearGradient(x,-24,x,h)
        g.addColorStop(0,'#1c080653');g.addColorStop(1,'#1b0c0600')
        c.fillStyle=g;c.fillRect(x,-24,1+4*rnd(),h)
      }
      wash(4,-12,89,56,'#26150ae3')
      wash(20,-44,53,18,'#160a05d6')
      wash(16,-10,24,67,'#160a05d6')


      const edge=c.createRadialGradient(10,32,120,-3,5,384)
      edge.addColorStop(0,'#25150600');edge.addColorStop(.61,'#21120837')
      edge.addColorStop(.90,'#1c0e098f');edge.addColorStop(1,'#0f0604fa')
      c.fillStyle=edge;c.fillRect(-384,-384,768,768)
      c.save()
      c.rotate((rnd()-.5)*.164)
      c.textAlign='center'
      c.font='bold 25px Georgia,serif';c.fillStyle='#231104a8'
      c.fillText('LAMBIEK',0,-89)
      c.font='bold 17px Georgia,serif'
      c.fillText('D.S.   •   '+(rack?2017:1999),0,-64)
      c.shadowBlur=5;c.shadowColor='#331708'
      c.font='500 212px Caveat, cursive';c.fillStyle='#fffbe7df'
      c.fillText(v,0,-128)
      c.restore()
      if(rack)rack.head(c,view,i)
      else if(marks[i]?.length){
        c.save()
        c.beginPath()
        for(const [x,y] of marks[i])c.lineTo((x-.5)*238,41+y*147)
        c.lineWidth=16;c.lineJoin='round';c.lineCap='round';c.strokeStyle='#fff7df'
        c.shadowBlur=6;c.shadowColor='#291605';c.stroke()
        c.restore()
      }
      c.rotate((rnd()-.58)*.16)
      c.font='500 33px Caveat, cursive';c.fillStyle='#fff8d866'
      c.fillText(['J. V.', 'D. S.', '87', 'V. S.'][i],-247+rnd()*53,-20+rnd()*131)
      for(let j=0;grainLoaded&&j<3900;j++){
        c.fillStyle=j%3?'#27130633':'#ebd39b38'
        c.fillRect(768*rnd()-384,768*rnd()-384,.4+rnd()*2,.4+rnd()*4)
      }
      c.restore()
      nextSeeds[i]=s
    }
    head.uniforms.albedo.value.needsUpdate=true
  }
  document.fonts.load('500 80px Caveat').then(()=>{fontLoaded=true;written=null;invalidate()},()=>{})

  const drop=new T.Matrix4()
  const reserve=rack?.install(scene,casks,coin)
  function frame(view,t,cam,fill,tastes){
    const {sold,guest,marks,numbers}=view
    lamp.value.set(.071,-.071,.035).applyMatrix4(cam.matrixWorld)
    beam.value.set(0,-.08,-1).transformDirection(cam.matrixWorld)
    if(reserve){
      paint(numbers,marks,view)
      ticket.visible=hoseRig.visible=false
      reserve(view,t)
      return
    }
    paint([...numbers,61,72],marks)
    ticket.visible=guest>=0;ticket.position.x=row(guest)
    coin.visible=sold>=0;coin.position.x=row(sold)
    hoseRig.visible=!view.filled||fill<1
    for(let i=0;i<2;i++){
      const {stream,specks,X}=streams[i]
      const f=clamp(Math.min(fill*12,(1-fill)*12),0,1)
      stream.visible=f>0;stream.scale.set(f*(1+.12*Math.sin(t*34)),f,f)
      specks.visible=f>.84
      if(specks.visible)for(let j=0;j<12;j++){
        const a=j*2.399,q=(j*.427+t*2.99)%1
        specks.setMatrixAt(j,drop.makeTranslation(X+Math.cos(a)*.114*q,2.237+.41*q*(1-q),-.71+Math.sin(a)*.114*q))
      }
      specks.instanceMatrix.needsUpdate=specks.visible
      casks[i].visible=i!==sold&&i!==guest
      const {glass,sample,foam,pour}=glasses[i],q=i===guest?1:tastes[i]
      glass.visible=i!==sold&&view.sampled[i]
      sample.scale.set(.69+.31*q,q,.69+.31*q)
      foam.position.y=.026+.17*q;foam.scale.setScalar(.68+.32*q)
      pour.visible=q<1;pour.scale.y=1.76-.76*q;pour.position.y=.403-.107*pour.scale.y
    }
  }
  function dispose(){
    const materials=new Set([...batches.keys()]),maps=new Set(),geo=new Set()
    function collect(m){
      if(m.isInstancedMesh)m.dispose()
      if(m.geometry)geo.add(m.geometry)
      if(m.material)materials.add(m.material)
    }
    scene.traverse(collect)
    for(const g of geo)g.dispose()
    for(const m of materials){
      if(m.map)maps.add(m.map)
      if(m.uniforms?.albedo)maps.add(m.uniforms.albedo.value)
      m.dispose()
    }
    for(const map of maps)map.dispose()
  }
  return {scene,frame,dispose,casks,hoseRig,coin,ticket,glasses}
}
