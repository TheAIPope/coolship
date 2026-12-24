import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const pi=Math.PI,clamp=T.MathUtils.clamp
const row=i=>(i-1.5)*2.87, height=1.52, radius=1.2
const src=name=>window.CELLAR_ASSETS?.['materials/'+name]||'materials/'+name

// Chalk worn into the wood. The silhouettes are shared with the flat view.
function chalk(c,x,y,scale,mark,seed){
  c.save()
  c.translate(x,y)
  c.scale(scale,scale)
  c.rotate(-.13)
  c.lineWidth=4
  c.lineCap='round'
  c.strokeStyle='#fff6d6'
  const glyph=new Path2D(mark==='pear'
    ?'M1 -29 C-13 -31 -9 -13 -20 0 C-37 21 -19 36 -3 32 C21 37 37 21 20 -1 C11 -13 14 -26 1 -29 M0 -26 Q-3 -38 8 -45 M0 -33 Q-16 -32 -21 -44 Q-6 -45 0 -33 M-17 6 Q-23 16 -15 21'
    :'M-24 24 Q-39 -16 28 -33 Q31 21 -24 24 M-34 38 Q-19 14 14 -14 M-13 10 L-14 -6 M1 -2 L15 -3 M-10 8 L5 10')
  c.stroke(glyph)
  c.globalCompositeOperation='destination-out'
  for(let j=0;j<920;j++)c.fillRect(seed()*76-38,seed()*91-48,.5+seed()*2,seed()*2)
  c.restore()
}

function annex(invalidate){
  const scene=new T.Scene()
  scene.background=new T.Color(0x241715)
  const lamp={value:new T.Vector3()},beam={value:new T.Vector3()}
  const chalkLevel={value:new T.Vector4(0,0,0,0)}
  const knock={value:new T.Vector3()}
  const batches=new Map()
  let s=1989
  const rnd=()=> (s=Math.imul(1664525,s)+1013904223>>>0)/4294967296
  function material(map,kind){
    if(typeof map==='string'){
      map=new T.TextureLoader().load(src(map+'.jpg'),invalidate)
      map.wrapS=map.wrapT=T.RepeatWrapping
    }
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    const mat=new T.ShaderMaterial({
      uniforms:{albedo:{value:map},lamp,beam,ch:chalkLevel,knock},
      vertexColors:true,
      vertexShader:`
        varying vec3 p,n,tint;
        varying vec2 st;
        void main(){
          p=position;n=normal;tint=color;st=uv;
          gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 p,n,tint;
        varying vec2 st;
        uniform sampler2D albedo;
        uniform vec3 lamp,beam,knock;
        uniform vec4 ch;
        void main(){
          vec3 N=normalize(n),V=normalize(cameraPosition-p);
          vec3 L=lamp-p;
          float d=dot(L,L);
          L=normalize(L);
          float fall=max(dot(-L,beam),0.);
          float lantern=(.02+pow(fall,5.)*.35+pow(fall,34.)*1.17)*6./(1.+d);
          float lit=lantern*(.18+.82*max(dot(N,L),0.));
          vec4 texel=texture2D(albedo,st);
          vec3 wood=texel.rgb*tint;
          float grain=dot(texel.rgb,vec3(.33));
          float wall=smoothstep(0.,.47,p.z);
          float edge=smoothstep(5.9,7.9,abs(p.x));
          float up=smoothstep(-.2,1.85,p.y);
          float glow=smoothstep(.72,1.,dot(N,V));
          // Clerestory light crosses through the old casements.
          float stripe=fract((p.x+.46*p.y+.31*p.z+.47)/3.62);
          float pane=smoothstep(.02,.12,stripe)*(1.-smoothstep(.51,.6,stripe));
          float wash=(.28+.65*pane)*(.29+.7*max(dot(N,vec3(.4,.64,.64)),0.));
          vec3 sky=vec3(.26,.49,.88)*wash*(.21+.79*up);
          float dusk=smoothstep(3.,7.8,abs(p.x));
          sky+=vec3(.33,.57,.92)*dusk*(.4+.6*max(0.,sign(p.x)*N.x));
          vec3 B=vec3(p.x<0.?-2.82:2.82,3.18,2.15)-p;
          float bulb=3.55*(.18+max(dot(normalize(B),N),0.))/(1.+dot(B,B));
          vec3 R=reflect(-V,N);
          vec3 lampColor=vec3(1.18,.73,.34);
          vec3 amber=vec3(1.,.45,.14);
          vec3 light=sky+vec3(.06,.05,.049)+bulb*amber;
          ${kind==='iron'?`
            float reflection=pow(max(dot(R,L),0.),18.)*lantern;
            float line=pow(max(dot(R,normalize(B)),0.),16.)*1.4;
            wood=tint*(.075+grain*2.9);
            light+=vec3(.66,.79,1.)*smoothstep(.73,.99,R.y)*1.36+amber*line+lampColor*reflection*2.;
          `:kind==='stone'?`
            vec3 Q=p-(cameraPosition-p)*(3.18/max(cameraPosition.y,.2));
            vec2 q=vec2(abs(Q.x)-2.82,Q.z-2.15)+(grain-.3)*.89;
            q.x*=2.;
            float wet=smoothstep(.06,.17,grain);
            wood*=.62+texture2D(albedo,st*.38+.41).g*2.;
            light+=amber*(.92+wet)*2./(.4+dot(q,q)) + (wet+.14)*vec3(.32,.6,.96)*pow(1.-max(N.y*V.y,.0),5.);
            float dist=length(vec2(fract(p.x/2.87)-.5,p.z-.04));
            wood*=.17+.83*smoothstep(.08,.95,dist);
            wood*=.19+.81*smoothstep(0.,.83,4.58-p.z);
            light+=vec3(.43,.59,.82)*pow(abs(V.x),6.)*wet*4.;
          `:kind==='wall'?`
            vec2 g=abs(vec2(abs(p.x)-3.79,p.y-1.3));
            float shelf=1.-smoothstep(0.,.37,length(max(g-vec2(1.99,1.09),vec2(.0))));
            wood*=mix(1.,.23+abs(fract(p.y/.55)-.5)*.48,shelf*step(4.9,p.z));
            wood*=.12+.88*smoothstep(.2,1.4,p.y);
          `:kind==='oak'?`
            wood*=.61+texture2D(albedo,st*.58+.14).r;
          `:kind==='head'?`
            float g=sin(217.*p.x)*.16+cos(p.y*151.)*.05+3.8*grain;
            light+=.23*vec3(.55,.69,.82)*pow(1.-glow,3.)*g;
          `:''}
          float base=.26+.74*smoothstep(.0,.26,p.y+.2*wall);
          float shade=(1.-.57*edge)*(.4+.6*smoothstep(-2.2,.07,p.z))*base;
          vec3 result=wood*(light+lit*lampColor)*shade;
          ${kind==='head'?`
            float radial=length(p.xy-vec2(knock.x,${height}));
            float front=radial-.15-(1.-knock.y)*1.04;
            float wave=1.-smoothstep(.0,.049,min(abs(front),abs(front+.104*knock.z)));
            result+=lampColor*(.1+.87*wave)*knock.y*step(radial,1.21);
            gl_FragColor=vec4(result,1.);
          `:kind==='mark'?`
            int i=int(clamp(floor(p.x/2.87+2.),0.,3.));
            float revealed=ch[i];
            result=texel.rgb*(vec3(.45,.51,.67)+lit*lampColor);
            gl_FragColor=vec4(result,texel.a*(.032+.86*revealed));
          `:kind==='glow'?`
            float frost=.9;
            if(abs(p.x)>7.){
              frost=(.24+grain*1.8)*(.45+.55*smoothstep(.92,2.99,p.y));
            }
            gl_FragColor=vec4(tint*frost,1.);
          `:'gl_FragColor=vec4(result,1.);'}
          #include <colorspace_fragment>
        }`,
      transparent:kind==='mark',depthWrite:kind!=='mark'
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
  // Only the tiny patch below each cock needs a transparent ink layer.
  const [head,c]=atlas('head',1536),[mark,m]=atlas('mark',384)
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
    for(const which of [head,mark]){
      const g=which===head?new T.CircleGeometry(radius,56):
        new T.PlaneGeometry(.60,.60).translate(.247,-.374,0)
      const uv=g.attributes.uv
      for(let j=0;j<uv.count;j++)uv.setXY(j,((i%2)+uv.getX(j)*.988+.006)*.5,((i<2?1:0)+uv.getY(j)*.988+.006)*.5)
      add(g.translate(x,y,which===head?0:.002),which,0xfff6ea,1.28)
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
  box(stone,0xd6bda3,0,-.05,1,15,.1,8,0,2.54,4)
  box(wall,0xcba689,0,2,-3.03,15,4.3,.1,0,1.8,2)
  box(wall,0xebb99c,0,2,5.03,15,4.3,.1,0,2.3,2)
  for(const sign of [-1,1]){
    box(wall,0xeab393,sign*7.49,2,1,.1,4.3,8,0,1.9,2)
    for(const z of [1.59,3.29]){
      const x=sign*7.38
      box(glow,0xb8d9fa,x,2.18,z,.115,2.6,1.52)
      for(let j=-2;j<3;j++)box(iron,black,x-sign*.064,2.18,z+j*.37,.085,2.69,.041)
      for(let j=-3;j<=3;j++)box(iron,metal,x-sign*.074,2.18+j*.43,z,.083,.047,1.55)
      box(oak,0x74442a,x,.854,z,.57,.09,1.65)
    }
    const u=sign*2.82
    rod(u,3.634,2.15,.015,.78,'y',black)
    rod(u,3.34,2.15,.067,.23,'y',bronze)
    add(new T.CylinderGeometry(.063,.28,.125,28).translate(u,3.26,2.15),iron,black)
    add(new T.SphereGeometry(.091,20,12).translate(u,3.156,2.15),glow,0xffdea4,1.1)
    // Sample shelves and a pair of stout plank doors opposite the casks.
    for(let j=0;j<7;j++)box(oak,0xad7051,sign*(.098+.19*j),1.412,4.91,.187,2.824,.122)
    for(const y of [.44,2.31])box(iron,metal,sign*.67,y,4.835,1.27,.11,.04)
    rod(sign*.16,1.16,4.76,.056,.21,'z',bronze,1.9)
    for(let k=0;k<4;k++){
      const y=.41+k*.55
      box(oak,0x82512a,sign*3.77,y,4.69,3.91,.07,.526)
      for(let j=0;j<21;j++){
        if(rnd()<.28)continue
        const g=new T.LatheGeometry([[.058,0],[.058,.218],[.026,.276],[.019,.367],[.024,.371],[.024,.392],[0,.392]].map(v=>new T.Vector2(...v)),9)
        add(g.translate(sign*(1.95+j*.174),y+.035,4.64+rnd()*.19),iron,rnd()<.5?0x342818:0x182715)
      }
    }
    for(const x of [1.85,5.72])box(oak,0x855438,sign*x,1.27,4.63,.12,2.54,.488)
  }
  for(let i=-2;i<=2;i++){
    box(oak,0x774f35,i*2.87,3.69,1,.338,.315,8.2)
    box(oak,0x86593e,i*2.87,1.79,4.73,.322,3.58,.331)
  }
  for(let i=0;i<28;i++)box(oak,0xb4855a,0,3.915,-2.88+.29*i,15,.15,.285)
  for(const z of [-.42,.27,4.18])box(oak,0x966140,0,3.35,z,15,.35,.323)
  for(const [mat,list] of batches){
    const merged=mergeGeometries(list)
    scene.add(new T.Mesh(merged,mat))
    for(const g of list)g.dispose()
    list.length=0
  }

  const grain=oak.uniforms.albedo.value
  let signature=''
  function paint(casks){
    const key=casks.map(v=>v.number+v.mark).join('.')+!!grain.image+document.fonts.check('500 80px Caveat')
    if(signature===key)return
    signature=key
    s=1989
    for(const [i,v] of casks.entries()){
      const u=(i%2)*768+384,t=(i>>1)*768+384
      m.clearRect(u/4-96,t/4-96,192,192)
      chalk(m,u/4,t/4,1.86,v.mark,rnd)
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
      c.font='500 152px Caveat, cursive';c.fillStyle='#fffbe7df'
      c.fillText(v.number,0,-128)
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
    for(const mat of [head,mark])mat.uniforms.albedo.value.needsUpdate=true
  }
  document.fonts.load('500 80px Caveat').then(invalidate,()=>{})
  function dispose(){
    for(const mesh of scene.children){
      mesh.geometry.dispose()
      mesh.material.uniforms.albedo.value.dispose()
      mesh.material.dispose()
    }
  }
  return {scene,lamp,beam,ch:chalkLevel.value,knock:knock.value,paint,dispose}
}

// A short rail on this side of the cellar keeps the player clear of the taps.
// The player can freely leave a parked view, walk, look around and return.
export function lostCellar(canvas,{onSelect,onKnock,onRead,moving}){
  const gl=!document.body.classList.contains('fallback')&&canvas.getContext('webgl2',{antialias:true,alpha:false,powerPreference:'low-power'})
  const real=!!gl
  const renderer=real&&new T.WebGLRenderer({canvas,context:gl})
  const camera=new T.PerspectiveCamera(67,1,.035,32)
  camera.rotation.order='YXZ'
  const ray=new T.Raycaster(),axis=new T.Vector2()
  const plane=new T.Plane(new T.Vector3(0,0,1),0),hit=new T.Vector3()
  let frame,last=0,gone=false,dirty=true
  let w,h,index=-1,casks,walk,pad,thumb,touch,goal,turn,hover
  const room=real&&annex(()=>{dirty=true;invalidate()})
  const fallback=!real&&photo(canvas,invalidate)
  const light=new T.Vector2(-.36,.025),aim=light.clone()
  let marks=0,reading=-1,readAt=0,knocking=-1,knockAt=0
  const keys=new Set()
  const playMotion=()=>moving?.()!==false
  const screen=()=>canvas.getBoundingClientRect()
  const paused=()=>gone||!canvas.parentElement||canvas.parentElement.inert
  const startTouch=canvas.style.touchAction
  canvas.style.touchAction='none'
  function invalidate(){
    if(!gone&&!frame&&casks)frame=requestAnimationFrame(update)
  }
  function home(i){
    const wide=w>1.1*h
    const z=wide?2.45:2.91
    const dx=(i<3?-1:1)*(wide?.82:1.05)
    return {x:row(i)+dx,z,yaw:Math.atan(dx/z),pitch:-.041}
  }
  function park(i,instant=false){
    index=i
    goal=home(i)
    turn=undefined
    if(!readingNow())aim.set(i%2?.39:-.39,.066)
    if(instant||!real||!playMotion()){
      camera.position.set(goal.x,1.62,goal.z)
      camera.rotation.set(goal.pitch,goal.yaw,0)
      goal=null
      light.copy(aim)
    }else{
      const pos=camera.position,rot=camera.rotation
      const distance=Math.hypot(pos.x-goal.x,pos.z-goal.z),angle=goal.yaw-rot.y
      Object.assign(goal,{x0:pos.x,z0:pos.z,yaw0:rot.y,pitch0:rot.x,
        turn:Math.atan2(Math.sin(angle),Math.cos(angle)),start:performance.now(),
        duration:Math.min(865,332+distance*67)})
    }
    invalidate()
  }
  function approach(i){
    if(gone||!casks||!casks[i])return
    const changed=i!==index
    park(i)
    if(changed)onSelect(i)
  }
  function closest(){
    const v=new T.Vector3()
    let best=.63,k=-1
    for(let i=0;i<4;i++){
      v.set(row(i),height,0).project(camera)
      const dist=Math.hypot(v.x,v.y)
      if(v.z>0&&v.z<1&&dist<best){k=i;best=dist}
    }
    if(k>=0&&k!==index){
      index=k
      onSelect(k)
    }
  }
  function draw(state){
    if(gone)return
    if(paused()){
      release()
      turn=goal=null
    }
    if(state.marks!==undefined&&state.marks!==marks){
      marks=state.marks
      reading=knocking=-1
    }
    casks=state.casks
    fit()
    if(index!==state.index)park(state.index,index===-1)
    dirty=true
    invalidate()
  }
  function fit(){
    const b=screen()
    const width=Math.round(b.width),height=Math.round(b.height)
    if(!width||!height||width===w&&height===h)return
    w=width;h=height
    const ratio=Math.min(2,devicePixelRatio||1,1380/Math.max(w,h))
    if(real)renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false)
    else fallback.resize(w,h,ratio)
    camera.aspect=w/h
    camera.fov=2*Math.atan(Math.max(.687,.515/camera.aspect))*180/pi
    camera.updateProjectionMatrix()
    if(index>=0&&!turn)park(index,true)
    invalidate()
  }
  function readingNow(){
    return reading>=0&&performance.now()-readAt<1700
  }
  function read(i=index){
    if(!casks?.[i]||paused())return
    if(i!==index||turn&&!touch)approach(i)
    reading=i;readAt=performance.now()
    marks|=1<<i
    aim.set(.105,-.195)
    if(!playMotion())light.copy(aim)
    invalidate()
    onRead(i)
  }
  function knock(i=index){
    if(!casks?.[i]||paused())return
    if(i!==index||turn&&!touch)approach(i)
    knocking=i;knockAt=performance.now()
    invalidate()
    onKnock(i)
  }
  function update(t){
    frame=0
    if(!casks||!w||!h||gone||document.hidden)return
    const dt=Math.min(.067,Math.max(.001,(t-last)*.001))
    last=t
    const pos=camera.position, rot=camera.rotation
    const key=k=>Number(keys.has(k))
    const side=key('KeyD')-key('KeyA')+(walk?.x||0)
    const fore=key('KeyW')-key('KeyS')+key('ArrowUp')-key('ArrowDown')-(walk?.y||0)
    const yaw=key('ArrowLeft')-key('ArrowRight')
    if(side||fore||yaw){
      turn=true;goal=null
      rot.y+=yaw*dt*1.89
      const gain=dt*2.58/Math.max(1,Math.hypot(side,fore))
      pos.x=clamp(pos.x+(Math.cos(rot.y)*side-Math.sin(rot.y)*fore)*gain,-6.79,6.79)
      pos.z=clamp(pos.z-(Math.cos(rot.y)*fore+Math.sin(rot.y)*side)*gain,.81,4.03)
      invalidate()
    }else if(goal){
      const u=goal
      const progress=clamp((t-u.start)/u.duration,0,1)
      if(!playMotion()||progress===1)park(index,true)
      else{
        const alpha=progress*progress*(3-2*progress)
        pos.x=u.x0+(u.x-u.x0)*alpha;pos.z=u.z0+(u.z-u.z0)*alpha
        rot.y=u.yaw0+u.turn*alpha
        rot.x=u.pitch0+(u.pitch-u.pitch0)*alpha
        invalidate()
      }
    }
    camera.updateMatrixWorld()
    if(turn&&!paused())closest()
    if(light.distanceToSquared(aim)>.0001&&playMotion()){
      light.lerp(aim,1-Math.exp(-dt*19));invalidate()
    }else light.copy(aim)
    const pulse=knocking===index&&playMotion()&&t-knockAt<440?clamp(1-(t-knockAt)/440,0,1):0
    if(pulse)invalidate()
    if(real){
      if(dirty){room.paint(casks);dirty=false}
      for(let i=0;i<4;i++)room.ch.setComponent(i,Number(!!(marks&1<<i)))
      room.knock.set(row(index),pulse,casks[index].full?0:1)
      const target=room.lamp.value
      target.set(.115+light.x*.17,-.07+light.y*.135,.035).applyMatrix4(camera.matrixWorld)
      ray.setFromCamera(light,camera)
      room.beam.value.copy(ray.ray.direction)
      if(pulse)target.addScaledVector(room.beam.value,.29*pulse*Math.sin(pulse*pi*3))
      renderer.render(room.scene,camera)
    }else fallback.draw(casks,index,light,marks,pulse)
  }

  function locate(e){
    const b=screen()
    axis.set((e.clientX-b.left)*2/b.width-1,1-(e.clientY-b.top)*2/b.height)
    if(!real)return fallback.locate(axis,index)
    ray.setFromCamera(axis,camera)
    if(ray.ray.intersectPlane(plane,hit)){
      const i=Math.round(hit.x/2.87+1.5)
      if(i>=0&&i<4&&Math.hypot(hit.x-row(i),hit.y-height)<=radius+.083)return i
    }
    return -1
  }
  function down(e){
    if(touch||!w||e.button!==0||paused())return
    const i=locate(e)
    touch={id:e.pointerId,x:e.clientX,y:e.clientY,sx:e.clientX,sy:e.clientY,i}
    canvas.setPointerCapture(e.pointerId)
    aim.copy(axis)
    invalidate()
  }
  function drag(e){
    if(!w||paused()||touch&&touch.id!==e.pointerId)return
    const i=locate(e)
    aim.copy(axis)
    if(touch){
      const d=Math.hypot(e.clientX-touch.sx,e.clientY-touch.sy)
      if(d>9)touch.moved=true
      if(real&&touch.moved&&(touch.i<0||touch.looking||touch.read&&i!==index)){
        touch.looking=true
        goal=null
        turn=true
        camera.rotation.y+=(e.clientX-touch.x)*2.55/Math.max(w,h)
        camera.rotation.x=clamp(camera.rotation.x+(e.clientY-touch.y)*2.22/Math.max(w,h),-1.18,1.15)
        aim.set(0,0)
      }else if(touch.i===index&&!touch.read&&d>Math.min(35,.087*Math.min(w,h))){
        touch.read=true
        read(index)
      }
      touch.x=e.clientX;touch.y=e.clientY
    }else if(i===index&&hover?.i===i&&Math.hypot(e.clientX-hover.x,e.clientY-hover.y)>66&&!(marks&1<<i)){
      hover=null;read(i)
    }else if(hover?.i!==i)hover={x:e.clientX,y:e.clientY,i}
    invalidate()
  }
  function up(e){
    if(touch?.id!==e.pointerId)return
    const {i,moved}=touch
    if(e.type==='pointerup'&&!moved&&i>=0&&!paused()){
      if(i===index)knock(i)
      else approach(i)
    }
    touch=null
  }
  const listeners=new AbortController()
  const on=(el,type,f)=>el.addEventListener(type,f,{signal:listeners.signal})
  on(canvas,'pointerdown',down);on(canvas,'pointermove',drag)
  for(const type of ['pointerup','pointercancel','lostpointercapture'])on(canvas,type,up)
  function release(){
    keys.clear();walk=touch=null
    if(thumb)thumb.style.translate='0 0'
  }
  on(window,'blur',release)
  on(document,'visibilitychange',()=>{release();invalidate()})
  on(canvas,'webglcontextrestored',invalidate)
  const resize=new ResizeObserver(fit)
  resize.observe(canvas)
  if(real){
    pad=document.createElement('div')
    pad.setAttribute('aria-hidden','true')
    pad.style.cssText='position:absolute;bottom:10px;left:10px;width:72px;height:72px;border:1px solid #ffe1a47d;border-radius:50%;background:radial-gradient(circle,#0e0b08a6 45%,#70522e44);touch-action:none;cursor:move;display:grid;place-items:center;z-index:2;box-shadow:0 1px 3px #1b100780'
    thumb=document.createElement('span')
    thumb.style.cssText='display:grid;place-items:center;width:33px;height:33px;border-radius:50%;border:1px solid #ffe6bbbe;background:linear-gradient(#a07a46ab,#633c19d1);color:#fff2d0;box-shadow:inset 0 0 0 2px #20120688,0 2px 4px #0009'
    thumb.innerHTML='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="m9 6 3-3 3 3M6 9l-3 3 3 3m3 3 3 3 3-3m3-9 3 3-3 3"/></svg>'
    pad.append(thumb);canvas.parentElement.append(pad)
    function steer(e){
      if(walk?.id!==e.pointerId)return
      const r=pad.getBoundingClientRect()
      const x=e.clientX-r.left-r.width*.5,y=e.clientY-r.top-r.height*.5
      const d=Math.max(22,Math.hypot(x,y))
      walk.x=x/d;walk.y=y/d
      thumb.style.translate=walk.x*20+'px '+walk.y*20+'px'
      invalidate()
    }
    on(pad,'pointerdown',e=>{
      if(walk)return
      walk={id:e.pointerId}
      pad.setPointerCapture(e.pointerId)
      steer(e)
    })
    on(pad,'pointermove',steer)
    for(const type of ['pointerup','pointercancel','lostpointercapture'])on(pad,type,e=>{
      if(e.pointerId===walk?.id){walk=null;thumb.style.translate='0 0'}
    })
    on(window,'keydown',e=>{
      if(e.altKey||e.ctrlKey||e.metaKey||!canvas.clientWidth||paused()||e.target.matches?.('input,textarea,select'))return
      if(!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))return
      e.preventDefault()
      keys.add(e.code)
      invalidate()
    })
    on(window,'keyup',e=>keys.delete(e.code))
  }
  function dispose(){
    gone=true
    listeners.abort()
    resize.disconnect()
    cancelAnimationFrame(frame)
    canvas.style.touchAction=startTouch
    pad?.remove()
    if(real){
      room.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
    }
  }
  return {real,draw,approach,read,knock,dispose}
}

function photo(canvas,invalidate){
  const c=canvas.getContext('2d'),art=new Image()
  art.onload=invalidate
  art.src=src('lost-aisle.webp')
  let width,height,scale
  function resize(w,h,r){
    canvas.width=Math.round(w*r)
    canvas.height=Math.round(h*r)
    width=w;height=h
    scale=Math.max(w/2.72,Math.min(h,1.58*w))
    c.setTransform(r,0,0,r,0,0)
  }
  const offset=.85
  function locate(axis,index){
    const x=axis.x*width*.5/scale,y=axis.y*height*.5/scale
    const step=Math.round(x/offset),i=index+step
    return i>=0&&i<4&&Math.abs(step)<=1&&Math.hypot(x-step*offset,y)<.39?i:-1
  }
  function draw(casks,index,light,marks,pulse){
    c.fillStyle='#1e110b';c.fillRect(0,0,width,height)
    c.save()
    c.translate(width/2,height/2)
    if(art.naturalWidth)c.drawImage(art,-1.36*scale,-.5*scale,2.72*scale,scale)
    c.textAlign='center'
    c.font='500 '+scale*.133+'px Caveat,cursive'
    for(let i=index-1;i<=index+1;i++){
      const x=(i-index)*offset*scale
      if(!casks[i]){
        const dim=c.createLinearGradient(x*.45,0,x*.85,0)
        dim.addColorStop(0,'#12080500');dim.addColorStop(1,'#140b07eb')
        c.fillStyle=dim;c.fillRect(0,-height*.5,x*2,height)
        continue
      }
      c.fillStyle='#fff4da'
      c.fillText(casks[i].number,x,-scale*.12)
      if(marks&1<<i)chalk(c,x+scale*.069,scale*.11,scale*.00165,casks[i].mark,()=>.001)
    }
    const shade=c.createRadialGradient(light.x*width*.5,-light.y*height*.5,4,light.x*width*.5,-light.y*height*.5,.73*scale)
    shade.addColorStop(0,'#ffbd571e');shade.addColorStop(.75,'#15080a6c');shade.addColorStop(1,'#100711b6')
    c.fillStyle=shade;c.fillRect(-width*.5,-height*.5,width,height)
    if(pulse){
      c.beginPath();c.arc(0,0,scale*(.08+.17*(1-pulse)),0,pi*2)
      c.lineWidth=2;c.strokeStyle='rgba(255,227,163,'+pulse+')';c.stroke()
    }
    c.restore()
  }
  return {resize,draw,locate}
}
