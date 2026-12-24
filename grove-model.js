// Sunlit orchard. Fixed bark, foliage, grass and architecture use four
// batches. The picking boughs, their fruit and the basket are independent.
import * as T from 'three'

const {cos,sin,PI,abs,max,min,sqrt}=Math
const tau=2*PI
export const spacing=2.30
export const treeX=i=>(i-1)*spacing
export const height=1.91
export const tipZ=1.05
export const fruits=[0x731026,0xc71c2f,0xee3c26]
const v=(...p)=>new T.Vector3(...p)
const source=name=>window.CELLAR_ASSETS?.['materials/'+name]||'materials/'+name
const col=(c,scale=1)=>new T.Color(c).multiplyScalar(scale)

// Build arbitrary tapered limbs as connected rings. Leaf blades have a
// shallow fold and hang at an angle to catch the afternoon light.
class Batch{
  pos=[];norm=[];uv=[];color=[];index=[]
  vertex(pt,n,c,u,w){
    this.pos.push(...pt)
    this.norm.push(...n)
    this.uv.push(u,w)
    this.color.push(c.r,c.g,c.b)
  }
  join(base,l){
    this.index.push(base,base+1,base+l,base+1,base+l+1,base+l)
  }
  twig(pts,width,c,count=6){
    let ref=v(.9,0,.3).normalize(),dist=0
    pts.forEach((pt,i)=>{
      const dir=v().subVectors(pts[min(i+1,pts.length-1)],pts[max(0,i-1)]).normalize()
      if(abs(dir.dot(ref))>.98)ref=v(0,1,0)
      const off=v().crossVectors(dir,ref).normalize()
      ref=v().crossVectors(off,dir)
      const j=this.pos.length/3
      if(i)dist+=pt.distanceTo(pts[i-1])
      for(let k=0;k<=count;k++){
        const angle=tau*k/count
        const n=off.clone().multiplyScalar(sin(angle)).addScaledVector(ref,cos(angle))
        const p=pt.clone().addScaledVector(n,width[i]*(1+.052*sin(angle*4+pt.y*3)))
        this.vertex(p,n,c,k/count*min(1,tau*width[0]),dist*.57)
        if(i&&k<count)this.join(j+k-count-1,count+1)
      }
    })
  }
  leaf(base,yaw,tilt,h,color,roll=0){
    const dir=v(cos(yaw)*cos(tilt),sin(tilt),sin(yaw)*cos(tilt))
    const span=v(-sin(yaw),0,cos(yaw)).applyAxisAngle(dir,roll)
    const n=v().crossVectors(span,dir)
    for(let i=0;i<3;i++){
      const t=i*.5
      const center=base.clone().addScaledVector(dir,t*h)
      center.y+=h*(.11*sin(t*PI)-.135*t*t)
      const j=this.pos.length/3
      for(let k=-1;k<=1;k++){
        const p=center.clone().addScaledVector(span,k*h*.284)
        p.y+=h*.054*abs(k)
        this.vertex(p,n.clone().addScaledVector(span,-.2*k),color,k*.5+.5,t)
        if(k!==1&&i)this.join(j+k-2,3)
      }
    }
  }
  shape(geo,c){
    const {position:p,normal:n,uv}=geo.attributes
    const j=this.pos.length/3
    for(let i=0;i<p.count;i++){
      this.vertex(v().fromBufferAttribute(p,i),v().fromBufferAttribute(n,i),c,uv?uv.getX(i):0,uv?uv.getY(i):0)
    }
    if(geo.index)for(const i of geo.index.array)this.index.push(i+j)
    else for(let i=0;i<p.count;i++)this.index.push(i+j)
    geo.dispose()
  }
  box(c,x,y,z,w,h,l,rot=0){
    this.shape(new T.BoxGeometry(w,h,l).rotateZ(rot).translate(x,y,z),col(c))
  }
  add(group,material){
    const geo=new T.BufferGeometry()
    for(const [key,data] of Object.entries({position:this.pos,normal:this.norm,color:this.color,uv:this.uv}))
      geo.setAttribute(key,new T.Float32BufferAttribute(data,key==='uv'?2:3))
    geo.setIndex(this.index)
    const m=new T.Mesh(geo,material)
    group.add(m)
    return m
  }
}
function paint(w,h,fn){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  fn(canvas.getContext('2d'))
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  return tex
}
export function groveModel(invalidate){
  let seed=472003
  const rnd=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
  const signed=()=>2*rnd()-1
  const scene=new T.Scene()
  scene.background=new T.Color(0xffecd0)
  const sky=new T.Mesh(new T.SphereGeometry(75,32,18),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 d;
      void main(){ d=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:`varying vec3 d;
      void main(){vec3 u=normalize(d);
        float glow=pow(max(0.,dot(u,normalize(vec3(.49,.38,-1.)))),9.);
        vec3 c=mix(vec3(1.29,1.04,.71),vec3(.182,.447,.70),smoothstep(-.07,.65,u.y));
        gl_FragColor=vec4(c+vec3(1.,.7,.45)*glow,1.);
        #include <colorspace_fragment>
      }`
  }))
  scene.add(sky)
  const lime=new T.TextureLoader().load(source('lime.jpg'),invalidate)
  lime.colorSpace=T.SRGBColorSpace
  lime.wrapS=lime.wrapT=T.RepeatWrapping
  const wood=new T.TextureLoader().load(source('rough_wood.jpg'),invalidate)
  wood.colorSpace=T.SRGBColorSpace
  wood.wrapS=wood.wrapT=T.RepeatWrapping
  wood.anisotropy=2
  const shade=paint(512,512,c=>{
    c.fillStyle='#fff';c.fillRect(0,0,512,512)
    for(let i=0;i<3700;i++){
      const x=rnd()*512,y=rnd()*512,r=1+rnd()**3*11
      c.fillStyle='rgba(0,0,0,'+(.44+rnd()*.55)+')'
      c.beginPath();c.ellipse(x,y,1.89*r,r,rnd()*tau,0,tau);c.fill()
    }
  })
  shade.wrapS=shade.wrapT=T.RepeatWrapping
  const leaf=paint(128,256,c=>{
    const span=t=>Math.pow(sin(PI*t),.75)*(53+12*t)*(.968+.034*sin(t*53*PI))
    c.beginPath()
    for(let i=0;i<=256;i++)c.lineTo(64+span(i/256),i)
    for(let i=256;i>=0;i--)c.lineTo(64-span(i/256),i)
    c.closePath()
    const grad=c.createLinearGradient(0,0,128,0)
    for(const [p,t] of [[0,'#fcffe6'],[.49,'#cfdaa3'],[.5,'#fffed9'],[.94,'#ebefc7']])grad.addColorStop(p,t)
    c.fillStyle=grad;c.fill();c.clip()
    c.strokeStyle='#fffee1ae';c.lineWidth=2
    c.beginPath();c.moveTo(64,0);c.lineTo(64,256);c.stroke()
    c.lineWidth=.95
    for(let i=0;i<17;i++)for(const side of [-1,1]){
      const y=i*14+13+rnd()*7
      c.beginPath();c.moveTo(64,y);c.quadraticCurveTo(64+side*26,y-12,64+side*69,y-65);c.stroke()
    }
    for(let i=0;i<900;i++){
      c.fillStyle=rnd()<.5?'#484b2626':'#ffffed28'
      c.fillRect(128*rnd(),256*rnd(),rnd()*4,rnd()*5)
    }
  })
  const materials=new Map()
  function mat(id){
    if(materials.has(id))return materials.get(id)
    const m=new T.ShaderMaterial({
      uniforms:{albedo:{value:id==='leaf'?leaf:id==='ground'?lime:wood},flicker:{value:shade}},
      vertexColors:true,side:T.DoubleSide,
      vertexShader:`
        varying vec3 P,N,C;
        varying vec2 st;
        void main(){
          P=(modelMatrix*vec4(position,1.)).xyz;
          N=mat3(modelMatrix)*normal;C=color;st=uv;
          gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
        }`,
      fragmentShader:`
        varying vec3 P,N,C; varying vec2 st;
        uniform sampler2D albedo, flicker;
        void main(){
          vec3 n=normalize(N),v=normalize(cameraPosition-P),L=normalize(vec3(.51,.91,-.76));
          vec2 q=.26*(P.xz-L.xz*P.y/L.y);
          float sun=texture2D(flicker,q).r;
          float canopy=.14+.86*sun;
          vec3 base=C;
          float gloss=0.;
          vec3 warm=vec3(1.28,.98,.56);
          float nL=dot(n,L);
          float ao=smoothstep(-.19,.54,P.y);
          vec3 light=vec3(.26,.32,.42)*(.76+n.y*.33)+warm*max(0.,nL)*canopy*1.82;
          ${id==='wood'?`
            vec3 tex=texture2D(albedo,st).rgb;
            base*=.08+tex.r*2.83;
            light*=.39+ao*.78;
          `:id==='leaf'?`
            vec4 t=texture2D(albedo,st);
            if(t.a<.44)discard;
            base*=t.rgb;
            light+=warm*(.14+canopy*1.2)*abs(nL);
            light+=vec3(1.,.73,.34)*max(0.,n.y)*.32;
          `:id==='fruit'?`
            float r=max(0.,1.-dot(v,n));
            vec3 R=reflect(-v,n);
            float sky=pow(max(0.,dot(R,normalize(vec3(.04,1.,-.25)))),6.);
            float spec=pow(max(0.,dot(R,L)),26.);
            light=vec3(.52,.42,.51)+vec3(.50,.20,.037)*n.y+
              vec3(1.38,.86,.43)*max(0.,nL)+vec3(.55,.08,.018)*r;
            gloss=.03*r*r+.19*sky+.96*spec+.56*pow(max(0.,dot(R,normalize(vec3(-.67,.84,.39)))),44.);
          `:id==='ground'?`
            vec3 tex=texture2D(albedo,P.xz*.382).rgb;
            float grass=smoothstep(.48,1.4,abs(P.x-.34*sin(P.z*2.))+tex.r*.83);
            base=mix(vec3(.58,.34,.17),vec3(.29,.34,.048),grass)*(.29+tex.r*1.62);
            float row=min(abs(P.x),abs(abs(P.x)-2.3));
            light*=.36+.64*smoothstep(.01,1.34,length(vec2(row,P.z)));
            light*=.21+.79*smoothstep(.25,.78,length(P.xz-vec2(-1.14,1.37)));
          `:`
            light+=vec3(.24,.18,.12);
          `}
          vec3 rgb=base*light+vec3(1.,.91,.84)*gloss;
          float d=length(cameraPosition-P);
          float fog=1.-exp(-max(0.,d-4.)*.029);
          vec3 haze=vec3(.98,.804,.565);
          float flare=pow(max(0.,dot(-v,L)),6.);
          rgb=mix(rgb,haze,fog*.83)+vec3(1.,.65,.26)*flare*smoothstep(0.,8.,d)*.34;
          gl_FragColor=vec4(rgb,1.);
          #include <colorspace_fragment>
        }`
    })
    materials.set(id,m)
    return m
  }
  const ground=new Batch()
  ground.shape(new T.PlaneGeometry(96,96).rotateX(-PI/2),col(0xffffff))
  ground.add(scene,mat('ground'))
  const trunk=new Batch(),blades=new Batch(),farm=new Batch(),lawn=new Batch()
  const twig=(t,pts,width,color,k=5)=>t.twig(pts,width,col(color),k)
  const greens=[0x759536,0x637b2b,0x8c9a34,0x839029,0x41702a,0x3e6529,0xb0b53c]
  function leafShade(){
    return col(greens[Math.floor(greens.length*rnd())],.58+rnd()*.81)
  }
  function spray(batch,center,width,count,scale){
    for(let q=0;q<count;q++){
      const a=tau*rnd(),h=signed(),d=width*sqrt(1-h*h)*rnd()**.42
      const start=center.clone().add(v(cos(a)*d,width*h*.57,sin(a)*d))
      batch.leaf(start,a+signed()*.84,.09+signed()*.89,scale*(.68+rnd()*.65),leafShade(),signed()*1.16)
    }
  }
  const tiesAt=[]
  function tree(x,z,hero=false){
    const r=hero?.17:.12+rnd()*.1
    const base=v(x,-.05,z),top=v(x+signed()*.22,1.88+signed()*.26,z+signed()*.12)
    const mid=v(x+signed()*.11,.94,z+signed()*.08)
    if(hero)tiesAt.push(mid.clone().lerp(top,(1.13-mid.y)/(top.y-mid.y)))
    twig(trunk,[base,v(x,.2,z),mid,top],[r*1.68,r*1.2,r*.91,r*.72],0xa37b5b,hero?10:6)
    for(let i=0;i<(hero?7:4);i++){
      const a=tau*i/(hero?7:4)+signed()*.2
      const p=top.clone().lerp(mid,rnd()*.59)
      const tip=p.clone().add(v(cos(a)*(.75+rnd()*.54),1.44+rnd()*.87,sin(a)*1.05))
      const b=p.clone().lerp(tip,.46).add(v(.28*signed(),.18,.23*signed()))
      twig(trunk,[p,b,tip],[.073,.048,.006],0x946d54)
      for(let j=0;j<(hero?5:2);j++){
        const bud=tip.clone().add(v(signed()*.85,signed()*.56,signed()*.85))
        const start=b.clone().lerp(tip,.59*rnd())
        twig(trunk,[start,bud],[.032,.006],0x805734,4)
        if(hero)twig(trunk,[bud,bud.clone().add(v(signed()*.42,.19,signed()*.46))],[.008,.002],0x6e4d23,3)
        spray(blades,bud,hero?.53:.82,hero?32:25,hero?.268:.472)
      }
    }
  }
  for(let i=0;i<3;i++)tree(treeX(i),0,true)
  for(let i=-3;i<=3;i++){
    tree(i*3.2,-4.9+signed()*.44)
    if(i)tree(i*3.2,10.9+signed()*.44)
  }
  for(const x of [-6.5,6.5])for(let i=0;i<4;i++)tree(x+signed()*.25,i*3)
  // Tufts and flowers leave a trampled path to the press.
  for(let i=0;i<3200;i++){
    const x=signed()*8,z=signed()*7+3
    if(abs(x-.34*sin(z*2))<.57+rnd()*.93)continue
    const h=.04+rnd()**2*.29
    for(let j=0;j<4;j++){
      const a=rnd()*tau,b=x+.07*signed(),c=z+.07*signed()
      const j0=lawn.pos.length/3,co=leafShade(),n=v(.2,.7,.24)
      lawn.vertex(v(b-.017,0,c),n,co.clone().multiplyScalar(.19),0,0)
      lawn.vertex(v(b+.018,0,c),n,co.clone().multiplyScalar(.19),0,0)
      lawn.vertex(v(b+.08*cos(a),h*(.52+rnd()),c+.08*sin(a)),n,co,0,0)
      lawn.index.push(j0,j0+1,j0+2)
    }
    if(i%13===0)lawn.shape(new T.IcosahedronGeometry(.021,0).translate(x,h*.71,z),col(rnd()<.7?0xffefc8:0xffb940))
  }
  for(const z of [-2.1,8.4]){
    for(let i=-5;i<=5;i++){
      const x=i*1.75
      trunk.box(0xb39462,x,.56,z,.11,1.15+rnd()*.17,.11,.03*signed())
      for(const y of [.4,.88])trunk.box(0xb6845b,x+.89,y,z,1.82,.121,.064,signed()*.025)
    }
  }
  for(const x of [-4.8,4.8]){
    for(let z=-1.9;z<9;z+=2){
      trunk.box(0xbb9562,x,.56,z,.102,1.2,.119)
      for(const y of [.4,.88])trunk.box(0xb98458,x,y,z+.98,.063,.12,2.09)
    }
  }
  for(const [x,z] of [[-4.5,-13],[10,-14],[6.2,16]]){
    farm.box(0x995738,x,1.74,z,7.9,3.6,4.22)
    for(const sign of [-1,1]){
      const gable=new T.ConeGeometry(1,2.16,4,1,false,PI*.25)
      gable.scale(5.61,1,2.93).translate(x,4.62,z)
      if(sign<0)farm.shape(gable,col(0xbd8557))
      farm.box(0x462816,x,3.42,z+2.16*sign,7.9,.17,.16)
    }
    for(const i of [-1,1])farm.box(0x8f4328,x+i*2.18,4.36,z,5.03,.24,4.99,-i*.44)
    farm.box(0x944222,x+2.83,4.99,z,.58,1.78,.68)
    for(let i=-2;i<=2;i++){
      for(const s of [-1,1]){
        const dx=x+i*1.54
        farm.box(0x282119,dx,1.66,z+2.15*s,.77,1.67,.1)
        farm.box(0xeee0ba,dx,.796,z+2.18*s,.87,.14,.18)
        farm.box(0xeee0ba,dx,1.69,z+2.18*s,.76,.05,.14)
        farm.box(0xeee0ba,dx,1.66,z+2.18*s,.05,1.7,.14)
        for(const k of [-1,1])farm.box(0x534323,dx+k*.558,1.66,z+2.14*s,.28,1.7,.08)
      }
    }
  }
  for(let i=0;i<20;i++){
    const a=i*2.399,l=9+rnd()*9,b=v(cos(a)*l,0,sin(a)*l)
    if(abs(b.x)<5&&abs(b.z)<9)continue
    const h=2+rnd()*1.87
    twig(trunk,[b,b.clone().add(v(.14,h,0))],[.14,.048],0x775035)
    for(let j=0;j<5;j++)spray(blades,b.clone().add(v(signed()*.98,h+signed()*.82,signed()*.88)),1.04,9,.704)
  }
  for(let i=0;i<25;i++){
    const a=tau*i/25,h=2+rnd()*3
    lawn.shape(new T.SphereGeometry(1,10,5).scale(11,h,11).translate(28*cos(a),0,28*sin(a)),leafShade())
  }
  const branch=[],clusters=[],tags=[]
  const fruit=(batch,p,r,color,detail=0)=>{
    const geo=new T.SphereGeometry(r,detail?16:8,detail?12:6)
    const a=geo.attributes.position
    for(let i=0;i<a.count;i++){
      const x=a.getX(i)/r,y=a.getY(i)/r,z=a.getZ(i)/r
      a.setXYZ(i,x*r*(1+.12*y),y*r*(1-.24*max(0,y)**11),z*r*.94)
    }
    geo.computeVertexNormals();geo.translate(...p)
    batch.shape(geo,color)
  }
  const distant=new Batch()
  for(let i=0;i<3;i++){
    const x=treeX(i),pivot=new T.Group()
    pivot.position.set(x,height,.144)
    scene.add(pivot)
    branch.push(pivot)
    const bough=new Batch(),leaves=new Batch()
    twig(bough,[v(0,0,-.073),v(-.15,.075,.261),v(-.132,-.014,.62),v(.04,-.1,.862)],[.043,.03,.016,.01],0x8d5839,9)
    twig(bough,[v(-.389,.022,.766),v(-.217,-.073,.84),v(.04,-.1,.862),v(.25,-.092,.81),v(.44,.014,.84)],[.005,.011,.012,.009,.004],0x916238,7)
    const bunch=[]
    for(let k=0;k<3;k++){
      const dx=[0,-.191,.191][k],dz=k?.825:.883
      const source=v(dx,-.086,dz)
      const berries=new Batch(),stems=new Batch(),load=new T.Group()
      bunch.push(load);pivot.add(load)
      for(let j=0;j<6;j++){
        const a=tau*j/5.85
        const pt=source.clone().add(v(cos(a)*.062,-.165-.063*sin(2*a)-rnd()*.03,.042*sin(a)))
        twig(stems,[source,pt],[.0027,.0014],0x79912d,4)
        fruit(berries,pt,.031+rnd()*.009,col(fruits[i],.78+rnd()*.51),1)
      }
      berries.add(load,mat('fruit'));stems.add(load,mat('plain'))
      for(let j=0;j<8;j++)leaves.leaf(source,tau*j/7.73,.15+rnd()*.82,.11+rnd()*.136,leafShade(),signed()*1.37)
    }
    for(let j=0;j<18;j++){
      const side=j%2?1:-1
      const root=v(side*(.305+.125*rnd()),-.044,.829)
      leaves.leaf(root,side===-1?PI+signed():signed(),signed()*.94,.199+rnd()*.136,leafShade(),signed()*1.18)
    }
    for(const side of [-1,1]){
      const pt=v(x+side*.53,2.29,-.112)
      twig(trunk,[v(x,1.57,0),pt],[.043,.016],0x84513a,7)
      spray(blades,pt,.47,34,.254)
      for(let j=0;j<6;j++)fruit(distant,pt.clone().add(v(.21*signed(),signed()*.069-.16,.09*signed())),.025,col(fruits[i]))
    }
    bough.add(pivot,mat('wood'));leaves.add(pivot,mat('leaf'))
    clusters.push(bunch)
    const board=paint(512,170,c=>{
      c.fillStyle='#3a1c0d';c.fillRect(0,0,512,170)
      for(let j=0;j<600;j++){
        c.fillStyle=rnd()<.5?'#0002':'#ffe49d10'
        c.fillRect(rnd()*512,rnd()*170,signed()*178,rnd()*4)
      }
      c.strokeStyle='#cc9658';c.lineWidth=4;c.strokeRect(10,10,492,150)
      c.fillStyle='#ffedc2';c.textAlign='center';c.font='bold 119px Georgia,serif'
      c.fillText(['Chapel','Brook','Hill'][i],256,122,413)
    })
    const label=new T.Mesh(new T.PlaneGeometry(1.32,.438),new T.MeshBasicMaterial({map:board}))
    label.position.set(x,.754,.344);label.rotation.z=signed()*.04
    scene.add(label)
    const marker=new Batch(),tie=tiesAt[i]
    marker.shape(new T.CylinderGeometry(.169,.174,.092,24,1,true).rotateZ(.09).translate(...tie),col(0xffb834))
    const knot=tie.clone().add(v(.066,.002,.164))
    marker.shape(new T.IcosahedronGeometry(.049,1).translate(...knot),col(0xffd665))
    for(const side of [-1,1]){
      // Loop and trailing tails catch the sun on alternate folds.
      const loop=a=>knot.clone().add(v(side*(1-cos(a))*.071,.049*sin(a)+.046*(1-cos(a)),.021*sin(a)))
      marker.twig(Array.from({length:11},(_,i)=>loop(tau*i/10)),Array(11).fill(.019),col(0xffc14b),5)
      const tips=[[0,0,.017],[.064,-.085,.034],[.073,-.143,.046],[.088,-.186,.023]]
      for(const [j,[dx,dy,dz]] of tips.entries()){
        const base=marker.pos.length/3,n=v(0,j===1?.7:-.2,1).normalize()
        for(const edge of [-1,1])marker.vertex(
          knot.clone().add(v(side*dx+edge*.026,dy+edge*side*.011,dz)),n,col(0xffc142),edge,dy)
        if(j)marker.join(base-2,2)
      }
    }
    tags.push(marker.add(scene,mat('plain')))
  }
  distant.add(scene,mat('fruit'))
  // At the path, a marked barrel and a willow basket.
  const at=v(-1.14,.49,1.37)
  trunk.shape(new T.CylinderGeometry(.411,.411,.98,32).rotateX(PI/2).translate(...at),col(0xc09263))
  for(const depth of [-.445,-.238,.245,.454])farm.shape(new T.CylinderGeometry(.416,.416,.058,32,1,true).rotateX(PI/2).translate(at.x,at.y,at.z+depth),col(0x514a3b))
  for(const x of [at.x-.279,at.x+.279])trunk.box(0x9a6942,x,.09,at.z,.16,.18,1)
  const chalk=paint(320,320,()=>{})
  const label=new T.Mesh(new T.PlaneGeometry(.691,.691),new T.MeshBasicMaterial({transparent:true,map:chalk}))
  label.position.set(at.x,at.y,at.z+.495);scene.add(label)
  const basket=v(1.114,0,1.482)
  for(let j=0;j<10;j++){
    const r=.228+j*.012,y=.041+j*.032
    farm.shape(new T.TorusGeometry(r,.027,4,40).rotateX(PI/2).translate(basket.x,y,basket.z),col(j%2?0x925321:0xa0632d))
  }
  for(let j=0;j<26;j++){
    const a=tau*j/26
    const p=r=>v(basket.x+r*cos(a),.073+(r-.238)*2.99,basket.z+r*sin(a))
    twig(farm,[p(.232),p(.344)],[.013,.012],0xd2a053,4)
  }
  const loads=[]
  for(let i=0;i<3;i++){
    loads[i]=[]
    for(let k=0;k<3;k++){
      const top=new Batch()
      for(let t=0;t<17;t++){
        const a=tau*rnd(),rad=.247*rnd()**.58
        fruit(top,v(basket.x+rad*cos(a),.348+.029*k+.017*i+rnd()*.041,basket.z+rad*sin(a)),.04,col(fruits[i]))
      }
      loads[i].push(top.add(scene,mat('fruit')))
    }
  }
  trunk.add(scene,mat('wood'));farm.add(scene,mat('plain'));lawn.add(scene,mat('plain'));blades.add(scene,mat('leaf'))
  // A second, visibly younger tree beside the tree Léa chose last time.
  // The tie on the stake marks the graft union near the bottom.
  const graft=new T.Group(),sapling=new Batch(),foliage=new Batch(),ties=new Batch()
  scene.add(graft)
  twig(sapling,[v(0,-.09,0),v(.04,.49,.022),v(.02,1.17,-.01),v(.07,1.88,0)],[.058,.042,.037,.018],0xa0704b,8)
  sapling.box(0xe2bc83,-.064,.61,.048,.062,1.24,.062,-.036)
  for(const y of [.39,1.12]){
    ties.box(0xffcc61,-.008,y,.032,.214,.057,.131,.115)
    ties.box(0xffd266,.091,y-.022,.094,.032,.167,.032,.32)
  }
  for(let j=0;j<7;j++){
    const y=.90+j*.135,a=j*2.39
    const bud=v(.044+.25*cos(a),y+.201,.26*sin(a))
    twig(sapling,[v(.039,y,0),bud],[.016,.006],0x955327)
    spray(foliage,bud,.163,16,.169)
  }
  sapling.add(graft,mat('wood'));ties.add(graft,mat('plain'));foliage.add(graft,mat('leaf'))
  let last
  function frame(g,angle){
    graft.visible=g.graft>=0
    if(graft.visible)graft.position.set(treeX(g.graft)+(g.graft===0?-.91:.91),0,.073)
    for(let i=0;i<3;i++){
      branch[i].rotation.x=angle[i]
      tags[i].visible=g.protected===i
      for(let k=0;k<3;k++){
        clusters[i][k].visible=k<g.stock[i]
        loads[i][k].visible=k<g.picked[i]
      }
    }
    const key=JSON.stringify([g.number,g.mark])
    if(key!==last){
      last=key
      const c=chalk.image.getContext('2d')
      c.clearRect(0,0,320,320)
      c.textAlign='center';c.font='500 146px Caveat,Georgia,serif';c.fillStyle='#fff5d9'
      c.fillText(g.number||'',160,g.mark?151:205,240)
      if(g.mark?.length){
        c.beginPath()
        for(const [u,w] of g.mark)c.lineTo(85+150*u,166+110*w)
        c.strokeStyle='#fff5d9';c.lineWidth=11;c.lineJoin=c.lineCap='round';c.stroke()
      }
      chalk.needsUpdate=true
    }
  }
  document.fonts.load('500 80px Caveat').then(()=>{last=null;invalidate()},()=>{})
  function dispose(){
    const free=new Set([shade,leaf,wood,lime])
    scene.traverse(o=>{
      if(o.geometry)free.add(o.geometry)
      if(o.material)free.add(o.material)
      if(o.material?.map)free.add(o.material.map)
    })
    for(const x of free)x.dispose()
  }
  return {scene,frame,dispose,branch,clusters,loads,graft,tags}
}

// Shared with the adjacent café yard.
export {Batch,paint}
