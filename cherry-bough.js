// On Jo's ladder. A long lens keeps the three sprays almost in the same
// focal plane. The bark, veins and distant farm are baked once at each size.
// Berries use one instanced draw, with a dimple, wet skin and a reflected sky.
import * as T from 'three'
const {PI,sin,cos,min,max,abs,exp,round}=Math,tau=2*PI
const random=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const steps=[-.036,.035,-.065,.021,.006,-.048,.04,-.034,-.046,.006,-.017,.05]
const bends=[-.031,.074,-.081,-.014,.04,-.046,.074,-.028,-.01,.061,-.05,.031]
function bounds(w,h){
  const top=min(72,h*.325),dy=(h-top)/3,dx=min(w/4,1.63*dy)
  return {top,dy,dx,size:min(dx,dy)}
}
export function cherryPoints(w,h){
  const {top,dy,dx}=bounds(w,h)
  return steps.map((x,i)=>({x:w*.5+dx*(i%4-1.5+x),y:top+dy*((i>>2)+(i>=8?.445:.535)+bends[i])}))
}
const surface=(w,h)=>{
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d')
}
function dot(c,x,y,r,ry,color,rot=0){
  c.beginPath();c.ellipse(x,y,r,ry,rot,0,tau);c.fillStyle=color;c.fill()
}
function grad(c,x,y,u,v,...cols){
  const a=c.createLinearGradient(x,y,u,v)
  cols.forEach((col,i)=>a.addColorStop(i/(cols.length-1),col))
  return a
}
function haze(c,x,y,r,color){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function line(c,x,y,u,v,col,size=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.lineWidth=size;c.strokeStyle=col;c.stroke()
}
function farm(c,w,h,weather){
  const r=random(417),horizon=h*.61
  c.fillStyle=grad(c,0,0,0,h,'#182d3b','#4a5d62','#6f8487','#d9ba91','#957649','#283725')
  c.fillRect(0,0,w,h)
  for(let i=0;i<125;i++){
    const x=r()*w,y=r()*horizon
    dot(c,x,y,w*(.04+r()*.26),h*(.015+r()*.04),r()<.4?'#fbd9b313':'#10253412',-.06)
  }
  haze(c,w*.26,h*.535,.53*h,'#ffbe7077')
  // Change the light in the gap between the branches with the squall.
  if(weather===2)haze(c,w*.58,h*.42,.69*h,'#1a2a49dc')
  if(weather===3||weather===5){
    const x=weather===3?w*.7:w*.3
    haze(c,x,h*.49,.51*h,weather===3?'#ffc96ee3':'#fe7765e0')
    dot(c,x,h*.49,h*.039,h*.039,'#ffefb2')
  }
  for(let j=0;j<3;j++){
    const y=horizon+(.011+j*.07)*h
    for(let i=0;i<210;i++){
      const x=w*r(),n=sin(x*.017)+cos(x*.03)+sin(x*.05)
      dot(c,x,y+(n*.009-.04*r())*h,.026*w,.096*h,['#5e5f55','#434b42','#242e29'][j])
    }
  }
  c.fillStyle=grad(c,0,h*.69,0,h,'#8e884f','#575c33','#122c26')
  c.fillRect(0,h*.69,w,h*.31)
  for(let i=0;i<170;i++){
    const x=r()*w,y=h*(.7+r()*.3)
    line(c,x,y,x+.13*w*r(),y-2,i%2?'#ead68431':'#0e171a44',1+r()*2)
  }
  // A weatherboard barn, its low lights just visible through the drizzle.
  c.save();c.translate(w*.575,h*.675);c.scale(h*.001,h*.001)
  c.fillStyle='#773d2a';c.fillRect(-92,-56,197,83)
  c.fillStyle='#421f19';c.fillRect(21,-70,84,97)
  c.beginPath();c.moveTo(-99,-53);c.lineTo(-61,-115);c.lineTo(65,-115);c.lineTo(112,-54);c.lineTo(20,-54);c.fillStyle='#263034';c.fill()
  c.fillStyle='#643a2d';c.beginPath();c.moveTo(21,-53);c.lineTo(64,-111);c.lineTo(105,-53);c.fill()
  c.fillStyle='#1d221d';c.fillRect(43,-28,36,55)
  for(const x of [-77,-37,1,61]){
    const y=x===61?-72:-38
    c.fillStyle='#ffcf7a';c.fillRect(x,y,9,14);haze(c,x+5,y+6,30,'#ffa94c99')
  }
  c.restore()
  for(let i=0;i<22;i++){
    const x=r()*w,y=h*(.68+r()*.26)
    if(abs(x-w*.58)<.15*w)continue
    line(c,x,y,x+4,y-h*.152,'#302c21',5)
    for(let j=0;j<15;j++)dot(c,x+(r()-.5)*w*.15,y-r()*.105*h-.1*h,20*r(),20*r(),j<7?'#34472e':'#253824')
  }
  haze(c,w*.19,h*.545,h*.32,'#ffca6e9a')
  for(let i=0;i<112;i++){
    const x=r()*w,y=(.25+r()*.68)*h,s=1+r()**2*9
    dot(c,x,y,s,s,x<.33*w?'#fff6b149':'#ffc67920')
  }
}
// Prunus serration, glancing light across the two sides of the midrib.
function leaf(c,r,x,y,a,scale,light){
  c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale*(.65+.52*r()))
  const b=r()*12-6
  const curve=t=>b*t*t
  const width=t=>14.5*Math.pow(max(0,sin(t*PI)),.83)*(1.26-t*.58)
  c.beginPath();c.moveTo(0,0)
  for(const side of [1,-1])for(let j=0;j<=44;j++){
    const t=side===1?j/44:1-j/44
    c.lineTo(78*t,curve(t)+side*width(t)*(1+(j%2)*.064))
  }
  c.closePath()
  c.fillStyle=light?grad(c,0,-14,2,16,'#c2be52','#697a28','#35491c','#688231'):
    grad(c,0,-14,2,14,'#4b612d','#213a23','#112219','#385026')
  c.fill();c.clip()
  for(let j=1;j<=9;j++)for(const side of [-1,1]){
    const t=j/11+side*.019
    const x=78*t,y=curve(t)
    c.beginPath();c.moveTo(x-7,y);c.quadraticCurveTo(x+6,y+side*2,x+14,y+side*width(t))
    c.strokeStyle=light?'#ffe7855e':'#aebe743b';c.lineWidth=.76;c.stroke()
  }
  c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(39,0,78,b);c.strokeStyle=light?'#e7d77899':'#b0bb715e';c.lineWidth=1.08;c.stroke()
  for(let j=0;j<14;j++)dot(c,76*r(),r()*24-12,1+r()*3,.65,r()<.4?'#16170942':'#e9f89c24')
  c.restore()
}
function branch(c,r,points,start,depth){
  const len=points.length-1
  for(let i=0;i<len;i++){
    const [x,y]=points[i],[u,v]=points[i+1],th=start*(1-.69*i/len)
    c.save();c.translate(x,y);c.rotate(Math.atan2(v-y,u-x))
    const l=Math.hypot(x-u,y-v)
    const dark=depth?'#0c1717':'#211811'
    line(c,0,0,l,0,grad(c,0,-th/2,0,th/2,depth?'#495645':'#ba8961',depth?'#2d3225':'#5a402b','#241b16',dark),th)
    for(let j=0;j<l*.88;j++){
      const X=l*r(),Y=(r()-.5)*th
      if(j%3)line(c,X,Y,min(l,X+th*r()),Y+(r()-.5)*1.6,j%2?'#150c0870':'#d8b48258',.44+r()*.81)
      else dot(c,X,Y,r()*th*.09,r()*th*.17,'#090b0a57',r()*.5)
    }
    c.restore()
  }
}
function fruitRig(w,h){
  const p=cherryPoints(w,h),{size,dx,dy}=bounds(w,h),r=random(920)
  return p.map(({x,y},i)=>{
    const unit=size*(.186+r()*.021)
    const tilt=(r()-.5)*.38
    const parts=[[-.86,-.18,-.57,.96],[.90,-.32,-.39,.95],[.015,.38,.81,1.07]]
    const berries=parts.map(([u,v,z,k])=>({x:(u*cos(tilt)-v*sin(tilt))*unit,y:(u*sin(tilt)+v*cos(tilt))*unit,z:z*unit,radius:unit*k}))
    return {x,y,i,unit,berries,rootX:x+dx*(r()-.5)*.24,rootY:y-min(dy*.58,size*.75)}
  })
}
function backdrop(w,h,rig,weather){
  const {size,dx,dy}=bounds(w,h),d=min(1.6,1440/max(w,h))
  const c=surface(round(w*d),round(h*d)),r=random(4409+weather*13)
  c.scale(c.canvas.width/w,c.canvas.height/h)
  c.lineCap='round'
  const sky=surface(round(w),round(h))
  farm(sky,w,h,weather)
  c.save();c.filter='blur('+max(2,round(d*size*.043))+'px)';c.drawImage(sky.canvas,-7,-7,w+14,h+14);c.restore()
  // Foliage closer to the eye is cooler and darker than the rim-lit orchard.
  const edge=grad(c,0,0,0,h,'#101e1e80','#07191b20','#111b1a62')
  c.fillStyle=edge;c.fillRect(0,0,w,h)
  for(const sign of [1,-1]){
    c.save();if(sign<0){c.translate(w,0);c.scale(-1,1)}
    branch(c,r,[[-size*.3,h+10],[size*.06,h*.74],[size*.02,h*.39],[size*.16,0]],size*.53,true)
    for(let i=0;i<44;i++){
      const x=r()*max(w*.5-dx*2,0)+size*(r()*.29-.2),y=h*r()
      leaf(c,r,x,y,(r()-.46)*3,size/76*(.4+r()*.85),i%13===0)
    }
    c.restore()
  }
  for(let j=0;j<3;j++){
    const row=rig.slice(4*j,4*j+4)
    if(j%2)row.reverse()
    const stem=row.map(e=>[e.rootX,e.rootY])
    stem.unshift([j%2?w+22:-22,stem[0][1]+size*.33])
    stem.push([j%2?-12:w+12,stem[4][1]-size*.26])
    branch(c,r,stem,size*(.166+j*.016))
    for(const e of row){
      const {rootX:x,rootY:y}=e
      const q=size/87
      for(const sign of [-1,1]){
        const a=sign>0?0:PI
        leaf(c,r,x,y,a-sign*(r()*.58+.35),q*(.6+r()*.64),r()<.22)
        leaf(c,r,x,y,a+sign*(.22+r()*.34),q*(.52+r()*.33),r()<.33)
      }
      dot(c,x,y,5*q,6*q,'#332416')
      dot(c,x-2*q,y-3*q,3*q,2*q,'#b9a05d')
    }
  }
  const vignette=c.createRadialGradient(w*.5,h*.49,0,w*.5,h*.49,Math.hypot(w,h)*.55)
  vignette.addColorStop(0,'#131e1800');vignette.addColorStop(.62,'#0c101220');vignette.addColorStop(1,'#020609ad')
  c.fillStyle=vignette;c.fillRect(0,0,w,h)
  return c.canvas
}

const kind=name=>name==='bad'?2:name==='black'?1:0
function fruitMesh(){
  const shape=new T.SphereGeometry(1,23,15)
  const vert=shape.attributes.position
  for(let i=0;i<vert.count;i++){
    const x=vert.getX(i),y=vert.getY(i),z=vert.getZ(i)
    // Slightly heart-shaped and cupped where the stalk joins it.
    vert.setXYZ(i,x*(1+.109*y),.998*y-.255*exp((y-1)*15)+.05*exp((-y-1)*20),z)
  }
  shape.computeVertexNormals()
  const skin=new T.InstancedBufferAttribute(new Float32Array(36*3),3)
  shape.setAttribute('skin',skin)
  const shader=new T.ShaderMaterial({
    vertexShader:`
      attribute vec3 skin;
      varying vec3 vFruit, vN, vP;
      void main(){
        vFruit=skin;
        vec3 p=position;
        float s=skin.y;
        float crinkle=sin(11.*p.x+s)*cos(p.y*10.)*.067+sin(p.x*23.+p.y*4.)*.024;
        float bruised=step(1.5,skin.x);
        p*=1.+crinkle*bruised;
        p.x*=1.-.115*bruised;
        vP=p;
        vN=mat3(instanceMatrix)*normal;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }
    `,
    fragmentShader:`
      varying vec3 vFruit,vN,vP;
      float grain(vec2 u){
        vec3 p=fract(vec3(u.xyx)*.1031);
        p+=dot(p,p.yzx+33.33);
        return fract((p.x+p.y)*p.z);
      }
      float lobe(vec3 n,vec3 h,float a){
        return pow(max(dot(n,normalize(h)),0.),a);
      }
      void main(){
        float berry=vFruit.x,seed=vFruit.y,selected=vFruit.z;
        float flaw=step(1.5,berry);
        vec2 p=vP.xy;
        float q=grain(floor(p*40.+seed));
        float spot=grain(floor(p*13.+seed));
        vec3 n=normalize(vN);
        n.x+=.03*cos(8.*p.x+seed)+flaw*.24*sin(28.*p.x+seed);
        n.y+=.018*sin(13.*p.y)+flaw*.18*cos(19.*p.y);
        n=normalize(n);
        float light=dot(n,normalize(vec3(-.59,.75,.29)));
        float edge=pow(1.-max(n.z,0.),3.);
        vec3 base=berry<.5?vec3(.93,.056,.023):berry<1.5?vec3(.285,.011,.069):vec3(.312,.197,.102);
        vec3 warm=berry<.5?vec3(.91,.155,.039):berry<1.5?vec3(.45,.022,.076):vec3(.61,.483,.318);
        float bent=clamp(.45+.60*light,0.,1.);
        vec3 color=mix(.22*base,base,bent*bent);
        color+=warm*.26*pow(max(0.,-n.y),2.);
        color+=vec3(.68,.56,.45)*(.04+.16*pow(max(n.y,0.),2.));
        float mottled=smoothstep(.83,.96,spot+.1*sin(18.*p.y));
        color=mix(color,vec3(.76,.72,.55),flaw*mottled*.76);
        color*=.9+(.12+.14*flaw)*q+.08*sin(seed);
        color*=1.-.36*smoothstep(.58,.86,p.y)*exp(-10.*p.x*p.x);
        // Orchard canopy, a narrow sky reflection, and the break in the clouds.
        float lightBlob=lobe(n,vec3(-.46,.51,.78),42.);
        float stripes=step(.22,sin(22.*n.x+5.*n.y+seed));
        color+=(1.-flaw*.92)*(vec3(.79,.84,.99)*(.09+.13*stripes)*lobe(n,vec3(.45,.6,.8),10.)
          +vec3(1.,.91,.72)*(lightBlob*(.64+.28*q)+.77*lobe(n,vec3(-.43,.54,.8),210.))
          +vec3(.92,.59,.34)*lobe(n,vec3(-.82,.49,.08),12.));
        color+=edge*(.15+.47*max(n.y,0.))*vec3(.9,.67,.37);
        if(flaw<.5){
          // Beads of rain on the skins, each with a shadow and reflected sky.
          vec2 cells=p*5.+seed;
          vec2 drop=fract(cells)-.5;
          drop*=vec2(1.14,1.);
          float wet=step(.72,grain(floor(cells)));
          color*=1.-.42*wet*(1.-smoothstep(.12,.29,length(drop)));
          color+=vec3(.9,.84,.73)*wet*(1.-smoothstep(.045,.19,length(drop-vec2(-.08,.095))));
          color+=vec3(.47,.32,.2)*wet*(1.-smoothstep(.03,.13,length(drop-vec2(.07,-.12))));
        }
        color+=vec3(1.,.71,.24)*selected*(.16+1.2*edge);
        gl_FragColor=vec4(color,1.);
      }
    `
  })
  const fruit=new T.InstancedMesh(shape,shader,36)
  fruit.frustumCulled=false
  fruit.instanceMatrix.setUsage(T.DynamicDrawUsage)
  return {fruit,skin}
}
function twigMesh(){
  const geometry=new T.CylinderGeometry(.74,1,1,6,5)
  const v=geometry.attributes.position
  for(let i=0;i<v.count;i++)v.setX(i,v.getX(i)+2.7*sin(PI*(v.getY(i)+.5)))
  geometry.computeVertexNormals()
  const material=new T.ShaderMaterial({
    vertexShader:`
      varying float lit;
      void main(){
        lit=.5+.5*normal.x;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying float lit;
      void main(){gl_FragColor=vec4(mix(vec3(.14,.17,.065),vec3(.91,.76,.36),lit*lit),1.);}
    `
  })
  const twig=new T.InstancedMesh(geometry,material,36)
  twig.frustumCulled=false
  return twig
}
function drizzle(){
  const geo=new T.BufferGeometry()
  const drops=new T.BufferAttribute(new Float32Array(6*56),3)
  geo.setAttribute('position',drops)
  const lines=new T.LineSegments(geo,new T.LineBasicMaterial({transparent:true,color:0xfff3d9,opacity:.37,depthWrite:false}))
  lines.frustumCulled=false
  return {lines,drops}
}
function sprite(type,seed){
  const c=surface(132,132),bad=type===2
  const r=random(173+seed*13)
  c.translate(66,66);c.scale(59,59)
  c.save()
  c.beginPath()
  for(let i=0;i<=108;i++){
    const a=i/108*tau,u=sin(a),v=cos(a),k=bad?.95+r()*.09:1
    c.lineTo(u*(1+.109*v)*k,-(v-.27*exp((v-1)*14))*k)
  }
  c.closePath();c.clip()
  const g=c.createRadialGradient(-.44,-.37,0,-.30,-.27,1.38)
  const colors=[['#ff9160','#ef2911','#9b0706','#570606','#b63813'],
    ['#ae5560','#76122c','#490820','#200517','#63152c'],
    ['#ba9569','#836342','#584436','#2b261d','#504533']][type]
  colors.forEach((col,i)=>g.addColorStop(i/4,col))
  c.fillStyle=g;c.fillRect(-1.1,-1.1,2.2,2.2)
  for(let i=0;i<130;i++){
    const x=r()*2-1,y=r()*2-1
    dot(c,x,y,.005+r()*(bad?.052:.019),.006+r()*(bad?.081:.025),i%3?'#16040138':bad?'#cfbe99b8':'#f4c49f4a')
  }
  dot(c,0,-.78,.29,.13,'#230e0a77')
  if(!bad){
    dot(c,-.46,-.52,.32,.115,'#feeacc78',-.71)
    dot(c,-.46,-.52,.19,.088,'#fff9ddcc',-.75)
    dot(c,.37,-.58,.32,.12,'#a4cfff44',.64)
    for(let i=0;i<13;i++){
      const x=r()*1.8-.9,y=r()*1.8-.9,s=.025+.047*r()
      dot(c,x,y,s,s,'#1c020966')
      dot(c,x-s*.36,y-s*.36,s*.53,s*.44,'#fff9d6c9')
    }
  }
  c.restore()
  return c.canvas
}
function rigAt(e,k,t,air,gone,selected,type){
  const {unit,berries}=e,b=berries[k]
  const size=type===2?.94:1
  const radius=b.radius*size*(selected?1.10:1)*(1-gone*.93)
  const y=e.y+b.y+unit*(gone*1.5+(selected?-.18:0)+.035*air*cos(t*.005+e.i))
  const x=e.x+b.x+unit*(gone*(k-1)*1.2+.115*air*sin(t*.004+e.i))
  return {radius,x,y,z:b.z+gone*unit,rx:e.rootX,ry:e.rootY+gone*unit*4}
}
export function cherryBough(canvas,renderer){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(0,1,1,0,1,1024)
  camera.position.z=512
  const ctx=!renderer&&canvas.getContext('2d')
  const sprites=[],resources=[]
  const tmp=new T.Object3D()
  let fruit,skin,twig,lines,drops,background,took=0,began=-Infinity,wind=0,last='',stamp
  const images=[]
  if(renderer){
    ;({fruit,skin}=fruitMesh())
    twig=twigMesh()
    ;({lines,drops}=drizzle())
    resources.push(fruit,twig,lines)
    scene.add(...resources)
  }
  let rig
  function draw(v,t,motion,w,h){
    const {fruit:cells,trail=[],lifted=[],rain=0,weather=0}=v
    const shape=[w,h,weather].join(',')
    if(stamp!==shape){
      rig=fruitRig(w,h)
      background=backdrop(w,h,rig,weather)
      if(renderer){
        scene.background?.dispose()
        scene.background=new T.CanvasTexture(background)
        scene.background.colorSpace=T.SRGBColorSpace
        scene.background.minFilter=T.LinearFilter
        scene.background.generateMipmaps=false
        camera.right=w;camera.top=h;camera.updateProjectionMatrix()
      }
      stamp=shape
    }
    const key=[shape,cells.join(''),trail.join(','),lifted.join(','),rain].join(';')
    if(last!==key){wind=t;last=key}
    if(took!==lifted.join(',')){
      began=t;took=lifted.join(',')
    }
    const q=motion?max(0,min(1,(t-began)/320)):1
    const gust=motion?max(0,1-(t-wind)/1150):0
    if(ctx){
      ctx.save();ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
      ctx.drawImage(background,0,0,w,h)
    }
    let n=0
    for(const e of rig){
      const {i,unit,berries}=e
      const gone=cells[i]==='gone',pulled=lifted.includes(i)&&q<1
      if(!gone)images[i]=cells[i]
      if(gone&&!pulled)continue
      const pick=trail.includes(i)
      const type=kind(images[i])
      const cluster=berries.map((_,k)=>rigAt(e,k,t,gust,pulled?q*q:0,pick,type))
      for(const b of cluster){
        const {x,y,z,rx,ry,radius}=b
        const dy=y-radius*.63-ry,dx=x-rx
        if(ctx){
          ctx.beginPath();ctx.moveTo(rx,ry);ctx.quadraticCurveTo(rx+dx*.43+unit*.28,ry+dy*.42,x,ry+dy)
          ctx.lineWidth=unit*.13;ctx.strokeStyle='#3c4421';ctx.stroke()
          ctx.lineWidth=unit*.067;ctx.strokeStyle='#c6af58';ctx.stroke()
        }else{
          tmp.position.set((x+rx)*.5,h-ry-dy*.5,z-.025*unit)
          tmp.rotation.set(0,0,Math.atan2(dx,dy))
          tmp.scale.set(unit*.079,Math.hypot(dx,dy),unit*.066)
          tmp.updateMatrix();twig.setMatrixAt(n++,tmp.matrix)
        }
      }
      if(ctx&&pick)haze(ctx,e.x,e.y,unit*2.9,'#ffdb69ef')
      for(const [k,b] of cluster.entries()){
        const {x,y,z,radius}=b
        if(ctx){
          const id=type*3+k,pic=sprites[id]??(sprites[id]=sprite(type,id))
          const a=radius*66/59
          ctx.drawImage(pic,x-a,y-a,2*a,2*a)
        }else{
          const id=n-3+k
          tmp.position.set(x,h-y,z)
          tmp.scale.setScalar(radius)
          tmp.rotation.set(.15+sin(i+k)*.092,.38*sin(i+k),.182*sin(4*i+k))
          tmp.updateMatrix();fruit.setMatrixAt(id,tmp.matrix)
          skin.setXYZ(id,type,1+i*.62+k*.77,+pick)
        }
      }
    }
    const wet=round(56*max(0,min(1,rain)))
    const shift=motion?min(1,(t-wind)/1150):0
    for(let i=0;i<wet;i++){
      const x=w*((.5+i*.754877-shift*.2)%1),y=h*((.53+i*.56984+shift*2)%1)
      if(ctx)line(ctx,x,y,x-2,y+13,'#fff3d94d',.8)
      else{
        drops.setXYZ(2*i,x,h-y,72)
        drops.setXYZ(2*i+1,x-2,h-y-13,72)
      }
    }
    if(ctx)ctx.restore()
    else{
      fruit.count=twig.count=n
      fruit.instanceMatrix.needsUpdate=twig.instanceMatrix.needsUpdate=skin.needsUpdate=true
      lines.geometry.setDrawRange(0,2*wet)
      lines.visible=wet>0;drops.needsUpdate=true
      renderer.render(scene,camera)
    }
    return motion&&gust>0
  }
  function dispose(){
    scene.background?.dispose()
    for(const m of resources){m.geometry.dispose();m.material.dispose();m.dispose?.()}
    scene.clear()
  }
  return {draw,dispose}
}
