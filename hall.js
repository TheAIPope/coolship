import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {hangHops,winterGlass} from './lamplight.js'

const PI=Math.PI, tau=PI*2, V=(...a)=>new T.Vector3(...a)
const face=(r,y)=>new T.Vector2(r,y)

// Glass, oxidised sheet metal and type on enamel are made at room entry.
// The metal carries a small reflection panorama with the hall's clerestories.
function paint(w,h,draw){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  draw(c.getContext('2d',{willReadFrequently:true}),w,h)
  const map=new T.CanvasTexture(c)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=map.wrapT=T.RepeatWrapping
  return map
}
function copperSurface(random){
  const metal=paint(512,512,(c,w,h)=>{
    c.fillStyle='#ae6043';c.fillRect(0,0,w,h)
    for(const [r,n] of [[51,96],[20,940],[4,4500]]){
      for(let i=0;i<n;i++){
        const x=random()*w,y=random()*h
        c.fillStyle=random()>.52?'#3f1b121c':'#ffdeb925'
        c.beginPath();c.ellipse(x,y,r*random(),r*random(),random(),0,tau);c.fill()
      }
    }
    for(let i=0;i<1500;i++){
      const sz=2+20*random()**3
      c.fillStyle=random()>.6?'#f6ddaa16':'#351e1715'
      c.fillRect(random()*w,random()*h,.8+random(),sz)
    }
    for(let i=0;i<49;i++){
      const x=random()*w,y=random()*h
      for(let j=0;j<48;j++){
        c.fillStyle=random()>.4?'#86af9e57':'#252c25a0'
        c.fillRect(x+18*(random()-.5),y+random()**4*21,random()*1.8,random()*3)
      }
    }
    // Hammer blows, radial tool marks and cold bloom in the creases.
    for(let j=0;j<1600;j++){
      const x=random()*w,y=random()*h,r=.2+random()*4
      c.strokeStyle=j%3===0?'#40231b26':'#f7b57524'
      c.lineWidth=.5+random()
      c.beginPath();c.ellipse(x,y,r*2.8,r*.74,random()*.109,0,Math.PI);c.stroke()
    }
    for(let j=0;j<5;j++){
      const x=random()*w,y=random()*h
      for(let i=0;i<83;i++){
        c.fillStyle=random()<.4?'#22544675':'#669b8e69'
        c.fillRect(x+18*random(),y+random()**2*28,random()*2,random()*7)
      }
    }
    const d=c.getImageData(0,0,w,h)
    for(let i=0;i<d.data.length;i+=4){
      const g=24*(random()-.5)
      for(let k=0;k<3;k++)d.data[i+k]+=g
    }
    c.putImageData(d,0,0)
  })
  const reflection=paint(512,256,(ctx,w,h)=>{
    const f=ctx.createLinearGradient(0,0,0,h)
    ;['#512a18','#130e09','#542c17','#100c0a','#6b4532','#271709'].forEach((col,i)=>f.addColorStop(i/5,col))
    ctx.fillStyle=f;ctx.fillRect(0,0,w,h)
    ctx.filter='blur(.96px)'
    for(const x of [129,187,241,309,378,421]){
      ctx.fillStyle=x>300?'#ebbd88':'#9fc6ea'
      for(let i=0;i<5;i++)for(let j=0;j<7;j++)ctx.fillRect(x+6*i,73+j*10,4.8,8.4)
    }
    for(let i=0;i<15;i++){
      ctx.fillStyle='#150d0a'
      ctx.fillRect(11+i*36,126,6,60)
      ctx.fillRect(i*42,45,7,58)
    }
    ctx.fillStyle='#fff2c6'
    for(const x of [47,80,146,293,330,474]){
      ctx.beginPath();ctx.arc(x,59,3,0,tau);ctx.fill()
    }
    for(const y of [35,59,115,145,166]){
      ctx.fillStyle='#21110894';ctx.fillRect(0,y,w,4)
    }
  })
  const mat=new T.MeshPhongMaterial({map:metal,bumpMap:metal,bumpScale:.009,
    vertexColors:true,specular:0xe9b18e,shininess:69})
  mat.customProgramCacheKey=()=> 'hall-mirror'
  mat.onBeforeCompile=shader=>{
    shader.uniforms.highGlass={value:reflection}
    shader.fragmentShader='uniform sampler2D highGlass;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 r = transformDirectionByInverseViewMatrix(reflect(-normalize(vViewPosition),normal),viewMatrix);
      vec2 uvR = vec2(atan(r.z,r.x)*.15915494+.5,asin(clamp(r.y,-1.,1.))*.31831+.5);
      vec3 roomLight = texture2D(highGlass,uvR).rgb;
      float fresnel=pow(1.-clamp(dot(normalize(vViewPosition),normal),.0,1.),3.);
      vec3 edgeTint=mix(vec3(1.,.57,.42),vec3(1.,.89,.78),fresnel);
      float polish=clamp(diffuseColor.r*1.97,.09,.94);
      outgoingLight = outgoingLight*(.67+.17*polish) + roomLight*edgeTint*polish*(1.39+1.16*fresnel);
      #include <opaque_fragment>
    `)
  }
  return mat
}

export function hall({environment,software,invalidate}){
  const scene=new T.Scene()
  scene.name='Salle de brassage'
  scene.background=new T.Color(0x49321d)
  scene.fog=new T.FogExp2(0x746858,.027)
  if(environment)scene.environment=environment
  scene.environmentIntensity=.38
  let seed=1879
  function random(){return ((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
  const loader=new T.TextureLoader()
  function texture(asset,normal=false){
    const map=loader.load('materials/'+asset+'.jpg',invalidate)
    if(!normal)map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=software?1:3
    return map
  }
  const baked=(options={})=>new T.MeshPhongMaterial({vertexColors:true,shininess:8,specular:0x110e0b,...options})
  const brick=baked({map:texture('factory_brick'),normalMap:texture('factory_brick_nor_gl',true)})
  const tile=baked({map:texture('worn_tile_floor'),normalMap:texture('worn_tile_floor_nor_gl',true),normalScale:new T.Vector2(.6,.6),shininess:38,specular:0x604e39})
  const wood=baked({map:texture('rough_wood')})
  const brass=baked({shininess:40,specular:0xffcf7b})
  const iron=baked({shininess:26,specular:0x96908a})
  const clay=baked()
  const copper=copperSurface(random)
  const steel=0x49443e,dark=0x272524,oak=0xb27a47,gold=0xbe8537
  const pieces=new Map(), dye=new T.Color()
  let frame=new T.Matrix4()
  function at(x=0,z=0,angle=0,y=0){
    frame.makeRotationY(angle).setPosition(x,y,z)
  }
  // Merge all opaque static elements by finish into a handful of draws.
  function add(g,mat,col){
    if(g.index)g=g.toNonIndexed()
    g.applyMatrix4(frame)
    const p=g.attributes.position
    const color=new T.BufferAttribute(new Float32Array(3*p.count),3)
    dye.set(col)
    const shade=!mat.isMeshBasicMaterial
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      let k=1
      if(shade){
        const edge=Math.min(6-Math.abs(x),5.8+z,7.7-z)
        if(mat===tile){
          const fire=Math.hypot(x+.75,z+.6)-1.68, tun=Math.hypot(x-2.75,z+3.54)-1.31
          k=2.13*(.24+.76*T.MathUtils.smoothstep(Math.min(edge,fire,tun),-.1,.47))
        }else{
          k=(.39+.61*T.MathUtils.smoothstep(y,-.05,.53))*(1-.48*T.MathUtils.smoothstep(y,4.91,6.7))
        }
      }
      color.setXYZ(i,dye.r*k,dye.g*k,dye.b*k)
    }
    g.setAttribute('color',color)
    if(!pieces.has(mat))pieces.set(mat,[])
    pieces.get(mat).push(g)
  }
  function box(mat,col,x,y,z,w,h,d,rz=0,rx=0){
    const g=new T.BoxGeometry(w,h,d)
    const uv=g.attributes.uv
    const unit=mat===brick?1.94:mat===wood?1.28:1
    for(let i=0;i<uv.count;i++){
      const side=i>>3
      const a=side===0?d:w,b=side===1?d:h
      uv.setXY(i,(a*(uv.getX(i)-.5)+x)/unit,(b*(uv.getY(i)-.5)+y)/unit)
    }
    add(g.rotateZ(rz).rotateX(rx).translate(x,y,z),mat,col)
  }
  function lathe(mat,col,x,z,profile,n=36,repeat=1){
    const g=new T.LatheGeometry(profile.map(p=>face(...p)),n)
    const uv=g.attributes.uv
    // Use distance over the curved surface so grain doesn't stretch over
    // long straight panels or collapse into the last few rings of the dome.
    const arc=[0]
    for(let j=1;j<profile.length;j++){
      const [r,y]=profile[j],[lastR,lastY]=profile[j-1]
      arc.push(arc.at(-1)+Math.hypot(r-lastR,y-lastY))
    }
    for(let i=0;i<uv.count;i++){
      uv.setX(i,uv.getX(i)*repeat)
      if(mat===copper)uv.setY(i,arc[i%profile.length]/1.74)
    }
    add(g.translate(x,0,z),mat,col)
  }
  function ring(mat,col,x,y,z,r,gauge,rx=PI/2){
    add(new T.TorusGeometry(r,gauge,r<.045?4:7,r>.9?64:r>.25?34:r<.045?9:18).rotateX(rx).translate(x,y,z),mat,col)
  }
  function ball(mat,col,x,y,z,r,h=r,d=r){
    add(new T.SphereGeometry(1,r<.05?6:14,r<.05?3:10).scale(r,h,d).translate(x,y,z),mat,col)
  }
  function rod(mat,col,a,b,r,n=10){
    const u=V(...a),v=V(...b), axis=v.clone().sub(u)
    const tube=new T.CylinderGeometry(r,r,axis.length(),n)
    tube.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0,1,0),axis.normalize()))
    add(tube.translate(...u.lerp(v,.5).toArray()),mat,col)
  }
  function line(mat,col,pts,r){
    const curve=new T.CatmullRomCurve3(pts.map(p=>V(...p)),false,'centripetal')
    add(new T.TubeGeometry(curve,pts.length*4,r,10),mat,col)
  }
  function plane(mat,col,x,y,z,w,h,rx=0){
    add(new T.PlaneGeometry(w,h).rotateX(rx).translate(x,y,z),mat,col)
  }
  const windowMap=paint(384,576,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,0,h)
    ;['#f8faf4','#e4f1f3','#fffde9','#ebd4a7','#a78f69'].forEach((col,i)=>g.addColorStop(i/4,col))
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h)
    for(let i=0;i<250;i++){
      const x=random()*w,y=h-random()**3*h*.52
      ctx.fillStyle='rgba(73,73,47,'+(random()*.08)+')'
      ctx.beginPath();ctx.arc(x,y,random()*18+4,0,tau);ctx.fill()
    }
    for(let i=0;i<6;i++)for(let j=0;j<9;j++){
      ctx.fillStyle='rgba(80,61,44,'+(random()*.12)+')';ctx.fillRect(64*i,j*64,64,64)
      for(let k=0;k<8;k++){
        ctx.strokeStyle='rgba(34,19,9,'+.32/(1+k)+')'
        ctx.strokeRect(i*64+k,j*64+k,64-2*k,64-2*k)
      }
    }
    for(let i=0;i<800;i++){
      ctx.fillStyle='#7e5f3b0c';ctx.fillRect(random()*w,random()*h,1.3,random()*40)
    }
  })
  const daylight=new T.MeshBasicMaterial({map:windowMap,vertexColors:true,toneMapped:false})
  const seasonGlass=winterGlass(daylight,9,6,invalidate)
  const glow=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})
  const soft=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,0,64,64,64)
    ;['#fff','#fffc','#fff5','#fff0'].forEach((col,i)=>g.addColorStop(i/3,col))
    c.fillStyle=g;c.fillRect(0,0,128,128)
  })
  const shade=new T.MeshBasicMaterial({map:soft,transparent:true,vertexColors:true,opacity:.84,depthWrite:false})
  function contact(x,z,w,d){plane(shade,0x100804,x,.009,z,w,d,-PI/2)}
  function sign(text,x,y,z,w,h){
    const map=paint(512,128,(c,a,b)=>{
      c.fillStyle='#142926';c.fillRect(0,0,a,b)
      c.strokeStyle='#d2b47c';c.lineWidth=4
      c.strokeRect(6,6,a-12,b-12)
      c.fillStyle='#fae4b7';c.textAlign='center'
      c.font='bold 73px Georgia, serif';c.fillText(text,256,89,462)
      for(let i=0;i<1100;i++){c.fillStyle='#160d063a';c.fillRect(random()*a,random()*b,2,1.4)}
    })
    plane(new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false}),0xd5c1a9,x,y,z,w,h)
  }
  function wall(width,opening,level=0){
    // Split both brick and trim at the jambs, including the stair landing.
    const spans=opening==null?[[0,width]]:
      [[(-width/2+opening-.93)/2,width/2+opening-.93],
        [(width/2+opening+.93)/2,width/2-opening-.93]]
    for(const [x,w] of spans)box(brick,0xefd5be,x,3.35,-.16,w,6.7,.32)
    if(opening!=null){
      if(level)box(brick,0xefd5be,opening,(level-.02)/2,-.16,1.86,level-.02,.32)
      const top=level+2.66
      box(brick,0xefd5be,opening,(6.7+top)/2,-.16,1.86,6.7-top,.32)
    }
    for(const h of [.125,.27,1.23,5.77]){
      const parts=h<level||h>level+2.66?[[0,width]]:spans
      for(const [x,w] of parts){
        if(h===.125)box(iron,0x625547,x,h,.025,w,.25,.08)
        else box(brick,0xc0aa8d,x,h,.056,w,.085,.14)
      }
    }
    for(const x of [-width/2+.26,width/2-.26]){
      box(brick,0xd6ab82,x,3.35,.08,.54,6.7,.25)
      box(iron,steel,x,.18,.108,.61,.36,.32)
    }
  }
  function lightWindow(x){
    const r=1.32, bottom=1.43,h=3.97, rise=.54
    // Arched heads and individually jointed voussoirs over deep brick jambs.
    const span=u=>h-rise+rise*Math.sqrt(1-u*u)
    const pane=new T.PlaneGeometry(r*2,h,32,1), p=pane.attributes.position
    for(let i=0;i<p.count;i++)if(p.getY(i)>0){
      const top=span(Math.min(1,Math.abs(p.getX(i)/r)))
      p.setY(i,top-h/2)
      pane.attributes.uv.setY(i,top/h)
    }
    add(pane.translate(x,bottom+h*.5,.05),daylight,0xffffff)
    for(let j=0;j<29;j++){
      const a=PI*(j+.5)/29, dx=Math.cos(a)*r,dy=Math.sin(a)*rise
      const rot=Math.atan2(-rise*Math.cos(a),r*Math.sin(a))
      const gap=Math.hypot(Math.sin(a)*r,Math.cos(a)*rise)*PI/29
      box(brick,0xc0926b,x+dx-.12*Math.sin(rot),bottom+h-rise+dy+.12*Math.cos(rot),.11,gap*.97,.254,.19,rot)
      box(iron,steel,x+dx,bottom+h-rise+dy,.076,gap+.01,.044,.068,rot)
    }
    for(let i=-3;i<=3;i++){
      const high=span(i/3)
      box(iron,steel,x+i*r/3,bottom+high/2,.09,i%3===0?.055:.027,high,.07)
    }
    for(let i=0;i<9;i++){
      const w=i<8?2*r:r*1.9
      box(iron,steel,x,bottom+h*i/9,.09,w,i%3===0?.052:.024,.07)
    }
    for(const side of [-1,1]){
      box(brick,0xc3a892,x+side*(r+.123),bottom+(h-rise)/2,.102,.245,h-rise,.22)
      box(iron,steel,x+side*.016,3,.15,.04,.28,.05,.2)
    }
    box(clay,0xa48c70,x,bottom-.08,.14,3.16,.16,.41)
    box(brick,0xb7946b,x,bottom-.19,.1,3.04,.095,.27)
  }
  function door(x,y,text){
    // Open portals with oak reveals, iron kick plates and an enamel sign.
    for(const d of [-1,1]){
      box(wood,0x684328,x+d*1.033,y+1.33,.087,.206,2.66,.3)
      box(wood,0xb08153,x+d*1.143,y+1.33,.179,.049,2.66,.16)
      for(const v of [.16,2.56]){
        box(iron,steel,x+d*1.053,y+v,.25,.241,v<1?.32:.112,.024)
        for(const t of [.987,1.12])ball(brass,gold,x+d*t,y+v,.268,.017)
      }
    }
    box(wood,0x734934,x,y+2.827,.103,2.45,.334,.31)
    box(iron,dark,x,y+2.997,.139,2.56,.066,.328)
    box(iron,0xa0815a,x,y+.002,.064,1.86,.012,.24)
    sign(text,x,y+2.829,.27,1.485,.306)
  }
  const floor=new T.PlaneGeometry(12,13.5,54,62).rotateX(-PI/2).translate(0,0,.95)
  const p=floor.attributes.position
  for(let i=0;i<p.count;i++)floor.attributes.uv.setXY(i,p.getX(i)/1.93,p.getZ(i)/1.93)
  add(floor,tile,0xf7e0c7)
  at(0,-5.8)
  wall(12);lightWindow(-3.74);lightWindow(-.04)
  at(-6,.95,PI/2)
  wall(13.5,-3.7);lightWindow(.855);lightWindow(4.49);door(-3.7,0,'ESTAMINET')
  at(6,.95,-PI/2)
  wall(13.5,-3.685,2.72);door(-3.685,2.72,'GRENIER')
  lightWindow(3.43)
  at(0,7.7,PI)
  wall(12,.65);door(.65,0,'CAVE')
  for(const side of [-1,1])lightWindow(side*3.75)
  at()
  box(wood,0x653b24,0,6.78,.95,12.2,.16,13.6)
  for(let x=-5.9;x<=5.9;x+=.49)box(wood,0x996440,x,6.614,.95,.085,.18,13.52)
  for(const z of [-5.38,-1.78,1.83,6.035,7.36]){
    box(iron,steel,0,6.21,z,12,.627,.11)
    for(const h of [5.91,6.50])box(iron,steel,0,h,z,12,.071,.345)
    for(let i=-12;i<=12;i++){
      box(iron,0x696055,i*.47,6.203,z,.065,.574,.231)
      for(const y of [5.99,6.41])ball(iron,0x6c6153,i*.47+.077,y,z+.064,.032)
    }
    for(const side of [-1,1]){
      const x=5.65*side
      // The stair bay has wall brackets in place of floor posts.
      if(side===1&&(z===-1.78||z===1.83)){
        box(iron,steel,x,5.815,z,.70,.145,.572)
        box(iron,steel,5.9,5.612,z,.19,.348,.3)
        box(iron,steel,5.64,5.607,z,.11,.55,.129,PI/3)
        continue
      }
      lathe(iron,steel,x,z,[[.25,.02],[.25,.22],[.174,.38],[.14,.45],[.123,5.25],[.19,5.34],[.19,5.41],[.14,5.46],[.241,5.75],[.26,5.85]],14)
      box(iron,steel,x,.068,z,.614,.135,.604)
      box(iron,steel,x,5.815,z,.601,.145,.572)
      box(iron,steel,x-.69*side,5.16,z,.154,2.038,.145,side*PI/4)
      contact(x,z,.99,.89)
    }
  }

  // The copper has a warm hammered belly with a raised rolled lip. Each seam
  // and rivet follows the curvature, including the rows climbing the hood.
  const rivet=(r,y,n,col=0xe2a265,size=.024)=>{
    for(let i=0;i<n;i++)ball(brass,col,Math.sin(tau*i/n)*r,y,Math.cos(tau*i/n)*r,size)
  }
  const kx=-.75,kz=-.6
  at(kx,kz)
  lathe(brick,0xa0775d,0,0,[[1.69,0],[1.69,.79],[1.59,.90],[0,.91]],64,5)
  for(const y of [.13,.753])lathe(iron,dark,0,0,[[1.701,y-.066],[1.706,y+.059],[1.65,y+.076]],64)
  rivet(1.71,.753,42,0x998977)
  const dome=[[1.682,.99],[1.674,2.327],[1.723,2.41],[1.713,2.472],[1.665,2.526],[1.57,2.74],[1.41,2.936],[1.185,3.114],[.894,3.28],[.62,3.391],[.466,3.506],[.412,3.59],[.382,3.714],[.382,3.8]]
  lathe(copper,0xfff4e1,0,0,[[1.58,.8],[1.669,.886],...dome],76,4)
  for(const [y,r] of [[.91,1.671],[1.105,1.68],[1.65,1.68],[2.272,1.68],[2.41,1.72],[2.508,1.689],[3.695,.396],[3.798,.392]]){
    ring(copper,y===1.65?0x956e61:0xffead7,0,y,0,r,y===1.65?.015:.042)
  }
  for(let i=0;i<12;i++){
    const a=i*tau/12, s=Math.sin(a),c=Math.cos(a)
    const pts=dome.slice(4,-2).map(([r,y])=>[s*r,y,c*r])
    line(copper,0xe4caaf,pts,.013)
    for(let j=0;j<9;j++){
      const y=1.153+.131*j
      if(i%2===0)ball(brass,0xcb8647,s*1.684,y,c*1.684,.023)
    }
    rod(copper,0xb49179,[s*1.676,1.1,c*1.676],[s*1.676,2.271,c*1.676],.014)
  }
  for(const y of [1.027,1.581,2.197])rivet(1.68,y,61,0xf3b16d,.022)
  lathe(copper,0xeac8a4,0,0,[[.353,3.74],[.353,6.693]],40)
  for(const y of [3.9,5.14,6.51]){
    ring(iron,steel,0,y,0,.379,.043)
    ring(copper,0xffeece,0,y-.07,0,.36,.015)
    rivet(.409,y,16,0x897358)
  }
  const dial=paint(256,256,c=>{
    c.fillStyle='#f5dba6';c.fillRect(0,0,256,256)
    c.translate(128,128)
    c.strokeStyle='#492712'
    for(let i=0;i<60;i++){
      c.lineWidth=i%5===0?4:2
      c.beginPath();c.moveTo(0,-111);c.lineTo(0,i%5===0?-86:-99);c.stroke()
      c.rotate(tau/60)
    }
    // The old pocket watch in the family journal stopped at ten past four.
    c.lineWidth=8;c.beginPath();c.moveTo(-11,-8);c.lineTo(53,37);c.stroke()
    c.lineWidth=5;c.beginPath();c.moveTo(-13,7);c.lineTo(83,-48);c.stroke()
    c.font='19px Georgia';c.fillStyle='#311f10';c.textAlign='center';c.fillText('BRUXELLES',0,59)
    c.beginPath();c.arc(0,0,11,0,tau);c.fill()
  })
  const clockface=new T.MeshBasicMaterial({map:dial,vertexColors:true})
  at(kx,kz,.32)
  // The firebox, round hatch, cast hinges and enamel maker's plate.
  box(iron,dark,0,.413,1.665,.88,.594,.162)
  box(iron,steel,0,.416,1.757,.789,.47,.066)
  const coals=paint(256,128,(c,w,h)=>{
    c.fillStyle='#4a1006';c.fillRect(0,0,w,h)
    for(let i=0;i<420;i++){
      c.fillStyle=['#611e0d','#d94607','#ff8424','#e23901','#ffb74b'][i%5]
      c.beginPath()
      c.ellipse(random()*w,94-random()*66,14*random(),26*random(),random()*.6,0,tau)
      c.fill()
    }
    const soot=c.createLinearGradient(0,0,0,h)
    for(const [t,s] of [[0,'#220900ed'],[.46,'#3e0d0200'],[.78,'#3215032d'],[1,'#140d0bdc']])soot.addColorStop(t,s)
    c.fillStyle=soot;c.fillRect(0,0,w,h)
  })
  const firebox=new T.MeshBasicMaterial({map:coals,vertexColors:true,toneMapped:false})
  for(let i=-4;i<=4;i++){
    const slit=new T.PlaneGeometry(.037,.286)
    for(let j=0;j<4;j++)slit.attributes.uv.setX(j,(i+4+slit.attributes.uv.getX(j))/9)
    add(slit.translate(i*.071,.386,1.798),firebox,0xffffff)
    box(iron,0x443026,i*.071+.024,.386,1.804,.011,.298,.027)
  }
  for(const side of [-1,1]){
    ball(brass,0x9f7652,.351*side,.533,1.8,.04)
    box(iron,0x55504b,.463*side,.51,1.694,.148,.082,.095)
  }
  rod(iron,dark,[0,1.934,1.412],[0,1.934,1.816],.517,48)
  ring(brass,0xce934e,0,1.934,1.816,.482,.054,0)
  rod(copper,0xffeddb,[0,1.934,1.81],[0,1.934,1.866],.424,48)
  ring(copper,0xfff2d0,0,1.934,1.873,.399,.025,0)
  for(let i=0;i<16;i++){
    const a=i*tau/16
    ball(iron,steel,.476*Math.cos(a),1.934+.476*Math.sin(a),1.865,.023)
  }
  for(const x of [-.508,.508]){
    box(iron,steel,x,1.953,1.852,.331,.094,.086)
    rod(brass,gold,[x,1.843,1.918],[x,2.068,1.918],.043)
  }
  const badge=paint(512,512,c=>{
    c.fillStyle='#21302e';c.fillRect(0,0,512,512)
    c.strokeStyle=c.fillStyle='#e6c896'
    for(const r of [224,235,139]){
      c.beginPath();c.arc(256,256,r,0,tau);c.lineWidth=r===235?8:3;c.stroke()
    }
    c.textAlign='center'
    c.font='bold 146px Georgia';c.fillText('D',256,302)
    c.font='bold 50px Georgia';c.fillText('1876',256,451)
    c.font='bold 35px Georgia';c.fillText('DE SMET',256,98)
    for(const x of [61,451]){c.beginPath();c.arc(x,256,8,0,tau);c.fill()}
  })
  add(new T.CircleGeometry(.29,40).translate(0,1.934,1.873),new T.MeshBasicMaterial({map:badge,vertexColors:true}),0xffe3bd)
  at(kx,kz,.999)
  rod(brass,gold,[0,2.41,1.545],[0,2.802,1.545],.049)
  rod(iron,steel,[0,2.849,1.495],[0,2.849,1.69],.209,24)
  add(new T.CircleGeometry(.195,36).translate(0,2.849,1.698),clockface,0xf8e1b9)
  ring(brass,gold,0,2.849,1.695,.204,.02,0)
  at(kx,kz,-.774)
  for(const x of [-.22,.22]){
    rod(brass,gold,[x,1.249,1.561],[x,1.249,1.985],.073)
    ring(brass,gold,x,1.249,1.722,.104,.026,0)
    rod(brass,gold,[x,1.32,1.876],[x,1.071,1.876],.043)
    rod(wood,oak,[x,1.434,1.876],[x,1.334,1.876],.062)
  }
  at()
  contact(kx,kz,5.58,5.58)
  const joins=(x,z,y,r)=>{
    for(let j=0;j<2;j++)ring(iron,steel,x,y+.047*j,z,r,.024)
  }
  // A small crank pump fits inside the kettle's existing footprint. Its
  // delivery pipe clears the gallery and leaves through the east wall.
  function transferPump(){
    const enamel=0x344b40, worn=0xb4834e, pipe=0xe5bb96
    at(.805,.729,.42)
    contact(0,0,1.18,1.02)
    box(iron,steel,0,.059,0,.652,.118,.418)
    box(iron,enamel,0,.138,0,.549,.058,.364)
    for(const side of [-1,1]){
      for(const z of [-.144,.144])rod(brass,worn,[side*.235,.16,z],[side*.235,.195,z],.025,6)
      box(iron,enamel,side*.119,.329,0,.079,.374,.18,side*.33)
    }
    // Cast bearing, six-spoked flywheel and turned oak handle.
    rod(iron,enamel,[0,.525,-.145],[0,.525,.15],.139,20)
    rod(brass,worn,[0,.525,.134],[0,.525,.295],.062,14)
    ring(iron,0x672d1d,0,.525,.228,.276,.035,0)
    ring(brass,worn,0,.525,.257,.277,.009,0)
    for(let i=0;i<6;i++){
      const a=i*tau/6
      rod(iron,0x90402b,[0,.525,.228],[.269*Math.cos(a),.525+.269*Math.sin(a),.228],.019)
    }
    rod(iron,dark,[0,.525,.281],[0,.525,.31],.039,6)
    rod(brass,worn,[-.135,.291,.225],[-.135,.291,.455],.019)
    rod(wood,oak,[-.135,.291,.293],[-.135,.291,.431],.034)
    // Kettle draw-off, piston barrel and domed copper air chamber.
    line(copper,pipe,[[-.28,1.213,-.38],[-.28,1.213,-.153],[-.28,1.146,-.061],[-.28,.979,-.06],[-.28,.59,-.06],[-.228,.526,-.06],[0,.526,-.06]],.046)
    lathe(iron,enamel,-.28,-.06,[[.069,.559],[.105,.601],[.105,.87],[.079,.907]],16)
    for(const y of [.622,.852])ring(brass,worn,-.28,y,-.06,.106,.014)
    rod(brass,worn,[0,.525,-.06],[.223,.525,-.11],.08)
    lathe(copper,pipe,0,-.048,[[.066,.643],[.066,.696],[.114,.757],[.114,.995],[.096,1.048],[.051,1.083],[0,1.093]],18)
    for(const y of [.773,.976])ring(brass,worn,0,y,-.048,.114,.009)
    // A gate valve below the vertical delivery main.
    lathe(brass,worn,.223,-.11,[[.083,1.123],[.105,1.192],[.078,1.302]],16)
    rod(brass,gold,[.223,1.205,-.11],[.223,1.205,.112],.032)
    ring(iron,0x82341f,.223,1.205,.091,.134,.019,0)
    for(let i=0;i<4;i++)rod(iron,steel,[.223,1.205,.091],[.223+.129*Math.cos(i*PI/2),1.205+.129*Math.sin(i*PI/2),.091],.011)
    const outlet=V(.223,.525,-.11).applyMatrix4(frame)
    const {x,z}=outlet
    at()
    line(copper,pipe,[outlet.toArray(),[x,1.31,z],[x,4.654,z],[x,4.86,z],[x,5.016,z-.147],[x,5.024,-.412],[x+.07,5.024,-.593],[x+.265,5.024,-.67],[2.15,5.024,-.67],[6.08,5.024,-.67]],.063)
    for(const y of [.698,1.079,1.331,2.71,4.626])joins(x,z,y,.071)
    for(const px of [1.44,3.48,5.47]){
      rod(iron,steel,[px,5.024,-.67],[px,6.56,-.67],.017)
      rod(brass,worn,[px-.042,5.024,-.67],[px+.042,5.024,-.67],.084,14)
    }
    rod(iron,steel,[5.936,5.024,-.67],[6.022,5.024,-.67],.156,18)
  }
  transferPump()
  // Secondary round tun standing on iron knees, with a suspended drive wheel.
  at(2.75,-3.54,.06)
  for(let i=0;i<6;i++){
    const x=1.05*Math.cos(i*PI/3),z=1.05*Math.sin(i*PI/3)
    rod(iron,dark,[x,0,z],[x,.759,z],.108)
    box(iron,steel,x,.066,z,.37,.132,.37);contact(x,z,.9,.9)
  }
  lathe(copper,0xd4b698,0,0,[[0,.586],[1.196,.586],[1.287,.638],[1.303,.74],[1.303,2.2],[1.26,2.25],[0,2.25]],56,3)
  for(const y of [.718,1.05,1.93,2.174]){
    ring(copper,0xffeed3,0,y,0,1.314,.034)
    rivet(1.307,y+.052,36)
  }
  box(iron,steel,0,2.404,0,2.92,.228,.295)
  rod(iron,steel,[0,2.25,0],[0,5.366,0],.087)
  for(const y of [2.69,3.08])ring(iron,0x713e23,0,y,0,.378,.07)
  lathe(iron,steel,0,0,[[.366,2.648],[.366,3.117]],28)
  ring(iron,0x8f3921,0,3.51,.434,.653,.063,0)
  rod(iron,dark,[0,3.51,-.39],[0,3.51,.575],.138)
  for(let i=0;i<6;i++)rod(iron,0x913d26,[0,3.51,.434],[.63*Math.cos(i*PI/3),3.51+.63*Math.sin(i*PI/3),.434],.042)
  for(const h of [.921,2.481])line(copper,0xf4dab7,[[1.22,h,0],[1.549,h,0],[1.73,h-.054,0],[1.77,h-.229,0],[1.77,.12,0]],.076)
  at()
  line(copper,0xd6ad88,[[-2.24,1.84,-.83],[-2.795,1.84,-.83],[-2.957,1.95,-.83],[-2.972,2.28,-.83],[-2.972,4.44,-.83],[-2.972,4.78,-.839],[-2.978,4.93,-1.01],[-2.982,4.938,-1.32],[-2.986,4.94,-5.75]],.112)
  for(const y of [2.36,4.28])joins(-2.972,-.83,y,.139)
  for(const y of [4.46,4.88,5.137]){
    rod(copper,0xefc2a8,[-5.87,y,-4.94],[5.8,y,-4.94],y===4.46?.111:.072)
    for(const x of [-5.15,-2.385,1.768,4.194])rod(iron,steel,[x-.06,y,-4.94],[x+.06,y,-4.94],y===4.46?.151:.115)
  }
  for(const x of [-5.15,1.768,4.194])box(iron,steel,x,5.54,-4.94,.072,1.78,.079)
  // Iron flight up to the granary door and gallery.
  const top=2.72
  for(let i=0;i<16;i++){
    const z=1.77-i*.234
    box(wood,0xcb8a55,5.02,(i+1)*.17-.044,z,1.485,.088,.259)
    box(iron,steel,5.02,(i+1)*.17-.066,z+.123,1.489,.075,.033)
  }
  for(const x of [4.286,5.743]){
    rod(iron,steel,[x,.035,1.903],[x,2.601,-1.845],.086)
    rod(wood,oak,[x,1.038,1.861],[x,3.676,-1.76],.061)
    for(let i=0;i<16;i++){
      const z=1.77-i*.234
      rod(iron,steel,[x,i*.17-.021,z],[x,1.11+.17*i,z],i%3===0?.043:.023)
      if(i%3===0)ball(brass,gold,x,1.16+.17*i,z,.061)
    }
    ball(brass,gold,x,1.18,1.77,.118)
  }
  box(wood,oak,5.12,top-.09,-2.822,1.76,.18,1.905)
  for(const z of [-1.977,-3.582])rod(iron,steel,[4.33,0,z],[4.33,top+.977,z],.076)
  rod(wood,oak,[4.33,top+.951,-1.774],[4.33,top+.951,-3.728],.065)
  for(let i=0;i<6;i++)rod(iron,steel,[4.33,top,-2-i*.295],[4.33,top+.937,-2-i*.295],.035)
  rod(wood,oak,[4.33,top+.951,-3.73],[5.95,top+.951,-3.73],.058)
  for(let i=1;i<6;i++)rod(iron,steel,[4.33+i*.3,top,-3.73],[4.33+i*.3,top+.951,-3.73],.039)
  contact(5.06,0,2.69,6.47)
  // Cast drainage channel and individual iron bars in front of the vessels.
  box(iron,0x19130e,0,.013,2.43,5.13,.021,.254)
  for(let i=-48;i<=48;i++)box(iron,0x8c8071,i*.052,.028,2.43,.027,.014,.212)
  for(const z of [2.305,2.553])box(iron,steel,0,.026,z,5.18,.018,.046)
  function bench(){
    for(const x of [-.915,.915])for(const z of [-.339,.339]){
      box(wood,0x85532c,x,.515,z,.147,1.014,.147);contact(x,z,.62,.5)
    }
    for(let j=-2;j<=2;j++)box(wood,oak,0,1.039,j*.197,2.327,.126,.193)
    for(let i=0;i<2;i++){
      box(wood,0x965d37,0,[.253,.927][i],0,1.875,.124,.696)
      box(wood,oak,0,.917,i===1?.403:-.403,1.977,.153,.081)
    }
    contact(0,0,3.31,1.61)
  }
  function cask(x,z){
    const arc=[[.421,.014],[.491,.27],[.523,.631],[.487,.997],[.412,1.251]]
    lathe(wood,0xc48c56,x,z,arc)
    for(const [r,y] of [[.441,.079],[.492,.261],[.53,.628],[.503,.951],[.448,1.166]]){
      lathe(iron,steel,x,z,[[r,y-.04],[r+.007,y],[r+.004,y+.046]],32)
    }
    rod(wood,0xbf986d,[x,1.215,z],[x,1.24,z],.408,32)
    ring(wood,oak,x,1.237,z,.418,.027)
    contact(x,z,1.43,1.56)
  }
  at(5,4.366,-PI/2)
  bench()
  for(let i=0;i<8;i++)box(wood,oak,.19,.346+.064*i,-.018,1.226,.06,.23,0,.092*(i-4))
  for(let i=0;i<3;i++)ring(iron,steel,.409,1.127+i*.038,0,.355,.019)
  rod(wood,0xb78349,[-.86,1.134,-.266],[-.254,1.149,.273],.034)
  rod(wood,0x865734,[-.925,1.209,-.115],[-.71,1.209,-.365],.111)
  cask(1.76,.19)
  at(-3.73,-5.035)
  bench()
  box(wood,0x6f391e,-.282,1.16,-.037,.712,.109,.505)
  for(let i=0;i<3;i++)box(clay,0xdcba89,-.29,1.227+i*.011,-.03,.677,.01,.477)
  for(const x of [-.982,-.814])lathe(iron,0x263427,x,-.236,[[.065,1.101],[.065,1.188],[.038,1.218],[.032,1.343],[0,1.343]],12)
  // Forgotten pocket watch and trailing curb chain, lying face up.
  rod(brass,gold,[.19,1.108,.143],[.19,1.149,.143],.126,28)
  ring(brass,0xe1ab4d,.19,1.155,.143,.113,.014)
  add(new T.CircleGeometry(.105,32).rotateX(-PI/2).translate(.19,1.155,.143),clockface,0xffffff)
  ring(brass,gold,.19,1.14,-.006,.026,.009)
  for(let i=0;i<43;i++){
    const u=i/42
    ring(brass,0xe0aa5d,.19+u*.76,1.119+.019*(1-u)**9,-.031-.187*Math.sin(u*5.74),.017,.004,i%2===0?PI/2:PI/6)
  }
  at()
  for(const x of [-5.03,-3.948,-2.87,2.76,3.845])cask(x,6.93)
  for(const z of [-2.76,-1.53])cask(-5.073,z)
  hangHops(scene,[[-3.99,5.94,1.83,1.41],[-3.48,5.94,1.83,1.21],[-2.91,5.94,1.83,1.61],
    [2.35,5.94,-1.78,1.36],[2.89,5.94,-1.78,1.56],[3.37,5.94,-1.78,1.08]])
  // Pendant lamps, suspended dust and warm oblique sunlight.
  const halos=[]
  function pendant(x,y,z){
    rod(iron,dark,[x,y,z],[x,6.61,z],.015)
    lathe(iron,0x314037,x,z,[[0,y-.045],[.424,y-.045],[.424,y+.021],[.319,y+.115],[.092,y+.153],[.081,y+.315],[0,y+.315]],26)
    ring(brass,0xcd9a56,x,y-.033,z,.42,.012)
    ball(glow,0xffffde,x,y-.085,z,.123,.166,.123)
    const mat=new T.SpriteMaterial({color:0xffaf55,map:soft,blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:.41})
    const flare=new T.Sprite(mat)
    flare.position.set(x,y-.171,z+.045);flare.scale.set(2.57,1.81,1);scene.add(flare)
    halos.push(mat)
  }
  pendant(-2.07,4.55,2.17);pendant(1.61,4.51,.19);pendant(-3.39,3.442,-4.18);pendant(2.091,4.4,5.85)
  const expanse=new T.HemisphereLight(0xd8e2ff,0xb08771,.64)
  const sky=new T.PointLight(0xa1d0ff,38,12)
  sky.position.set(-4.95,3.491,-.46)
  const amber=new T.PointLight(0xffb66c,29,10)
  amber.position.set(1.71,4.105,.28)
  const sun=new T.SpotLight(0xadceff,87,20,1.057,.626,1.64)
  sun.position.set(-4.986,5.35,3.765)
  sun.target.position.set(.302,1.641,.45)
  sun.castShadow=true
  sun.shadow.mapSize.set(software?768:1024,software?768:1024)
  sun.shadow.normalBias=.009;sun.shadow.bias=-.00013
  const counter=new T.PointLight(0xffbf84,27,7.91)
  counter.position.set(1.522,3.608,5.838)
  const ember=new T.PointLight(0xff6521,1.44,2.6)
  ember.position.set(kx+.61,.42,kz+1.91)
  scene.add(expanse,sky,amber,sun,sun.target,counter,ember)
  for(const [mat,geos] of pieces){
    const mesh=new T.Mesh(mergeGeometries(geos),mat)
    mesh.castShadow=!mat.isMeshBasicMaterial&&mat!==tile
    mesh.receiveShadow=!mat.isMeshBasicMaterial
    scene.add(mesh)
    for(const g of geos)g.dispose()
  }
  pieces.clear()
  const coords=[],fade=[],particles=[]
  for(const z of [-3.54,.095]){
    for(let j=0;j<6;j++){
      const az=z-1.25+j*.436
      for(let k=0;k<6;k++){
        const y=2.08+k*.523
        const opacity=.021+.027*random()
        for(const [f,b] of [[0,0],[1,0],[1,1],[1,1],[0,1],[0,0]]){
          coords.push(-5.77+f*7.23,y-4.33*f,az+.398*b+3.135*f)
          fade.push(1,.833,.585,f?0:opacity)
        }
      }
    }
    for(let i=0;i<288;i++)particles.push(random()*6-5.64,random()*4+.6,z+random()*5)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(coords,3))
  g.setAttribute('color',new T.Float32BufferAttribute(fade,4))
  const rays=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}))
  const specs=new T.BufferGeometry()
  specs.setAttribute('position',new T.Float32BufferAttribute(particles,3))
  const motes=new T.Points(specs,new T.PointsMaterial({color:0xffddb3,transparent:true,size:.018,opacity:.53,depthWrite:false,blending:T.AdditiveBlending}))
  const paneLight=paint(384,512,(c,w,h)=>{
    c.filter='blur(5px)'
    c.fillStyle='#fff1b8'
    for(let i=0;i<6;i++)for(let j=0;j<8;j++)c.fillRect(6+i*64,7+j*64,53,52)
  })
  const pattern=new T.PlaneGeometry(5.9,2.65).rotateX(-PI/2)
  const xy=pattern.attributes.position
  for(let i=0;i<xy.count;i++)xy.setZ(i,xy.getZ(i)+xy.getX(i)*.427)
  const light=new T.Mesh(pattern,new T.MeshBasicMaterial({map:paneLight,transparent:true,blending:T.AdditiveBlending,depthWrite:false,opacity:.165}))
  light.position.set(-.14,.012,2.635)
  scene.add(motes,rays,light)
  return {
    scene,
    bounds:[-5.15,5.16,-5.211,7.025],
    solids:[
      [-2.77,1.288,-2.619,1.423],[1.121,4.37,-5.35,-1.911],
      [3.94,6,-4.07,2.226],[3.731,6,2.633,6.409],
      [-5.4,-2.2,-5.8,-4.166],[-6,-4.29,-3.594,-.741],
      [-6,-2.061,6.092,7.7],[1.911,5.5,6.094,7.7],
      [-3.342,-2.675,-1.164,-.426]
    ],
    spawn:[1.38,5.89,.244,.069],
    points:[
      {key:'brew',at:[-.24,2.634,1.32]},
      {key:'up',at:[4.96,1.36,1.59]},
      {key:'down',at:[-.65,1.73,7.35]},
      {key:'taproom',at:[-5.66,1.69,4.65]},
      {key:'cooper',at:[4.54,1.19,4.19]},
      {key:'find',at:[-3.54,1.175,-4.892]}
    ],
    sync(state){
      const overcast=['Gentle rain','Morning mist','Long rain','Thunderclouds','Soft snow'].includes(state.weather)
      const strength=overcast?.56:state.turn%4===2?1.16:1
      const phase=(state.turn||0)%4,winter=phase===0
      seasonGlass(phase)
      sky.color.set(winter?0x81bfff:0xd2edff)
      sky.intensity=winter?34:46
      sun.color.set(winter?0xa5cbff:0xffedc9)
      sun.intensity=(winter?88:127)*strength
      expanse.color.set(winter?0xbccfff:0xfcefe0)
      scene.fog.color.set(winter?0x626e80:0x927454)
      light.material.color.set(winter?0x82baff:0xffffff)
      light.material.opacity=(winter?.106:.154)*strength
      rays.material.color.set(winter?0x77b7ff:0xffffff)
      rays.material.opacity=strength*(winter?.71:1)
      daylight.color.set(overcast?0xe3edf9:0xfff8ee)
    },
    tick(seconds){
      const glow=.94+.047*Math.sin(13.09*seconds)+.062*Math.cos(8.23*seconds)
      ember.intensity=1.33*glow
      firebox.color.setScalar(glow)
      for(let i=0;i<halos.length;i++)halos[i].opacity=.427+.018*Math.cos(seconds*4.64+i)
      motes.position.set(.051*Math.cos(.42*seconds),.119*Math.sin(.4*seconds),.12*Math.cos(.41*seconds))
    }
  }
}
