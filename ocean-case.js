// Both sides of Margot's parcel. All distances on this packing bench are
// metres. The 3D and low-power views share bottle poses and hit testing.
import * as T from 'three'
const {PI,min,max,cos,sin}=Math
const all=[0,1,2],cap=['#864021','#25635e','#72323a'],tilt=1.09,sy=sin(tilt),cy=cos(tilt)
const clamp=x=>max(0,min(1,x)),smooth=x=>clamp(x)**2*(3-2*clamp(x))
const mix=(a,b,k)=>a+(b-a)*k
function surface(w,h=w,paint){
  const el=document.createElement('canvas')
  el.width=w;el.height=h
  paint?.(el.getContext('2d'),w,h)
  return el
}
function fill(c,t,x,y,w,h){c.fillStyle=t;c.fillRect(x,y,w,h)}
function line(c,t,width,...pairs){
  c.strokeStyle=t;c.lineWidth=width;c.beginPath()
  for(let i=0;i<pairs.length;i+=2)c.lineTo(pairs[i],pairs[i+1])
  c.stroke()
}
function gradient(g,...stops){
  stops.forEach((t,i)=>g.addColorStop(i/(stops.length-1),t))
  return g
}
function oval(c,x,y,w,h,t){
  c.fillStyle=t;c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);c.fill()
}
function text(c,s,x,y,font,ink,w){
  c.font=font;c.fillStyle=ink;c.textAlign='center';c.fillText(s,x,y,w)
}
function random(seed){
  return ()=>((seed=Math.imul(seed,48271)>>>0)/4294967296)
}
function grain(c,w,h,seed,n=900){
  const r=random(seed)
  for(let j=0;j<n;j++)fill(c,r()>.48?'#fffbc230':'#270f1133',w*r(),h*r(),1+r()**5*w*.08,1+r()*.9)
}
function rivet(c,x,y){
  oval(c,x,y,6,7,'#381f0b')
  oval(c,x,y-1,4.7,5.7,'#98683c')
  oval(c,x-1.6,y-3,2,2.3,'#fce1a4')
  line(c,'#2a1b0f',1.6,x-2,y+2,x+2,y-3)
}
function timber(c,w,h,oak){
  fill(c,'#c58a4a',0,0,w,h)
  if(oak.complete&&oak.naturalWidth){
    c.globalCompositeOperation='multiply';c.globalAlpha=.65;c.drawImage(oak,0,0,w,h)
    c.globalCompositeOperation='source-over';c.globalAlpha=1
  }
  grain(c,w,h,15,3600)
}
function table(c,w,h,oak,maine){
  timber(c,w,h,oak)
  fill(c,maine?'#18283894':'#38140972',0,0,w,h)
  for(let y=52;y<h;y+=152){
    fill(c,'#120804df',0,y,w,4);fill(c,'#fff0b238',0,y+4,w,2)
    for(let x=125;x<w;x+=454)rivet(c,x,y+21)
  }
  const paper=maine?'#cdc2a2':'#dcc38d',ink=maine?'#244749':'#62301b'
  c.save();c.translate(397,610);c.rotate(.22)
  fill(c,'#23130790',-220,-254,480,550)
  fill(c,paper,-216,-260,480,550)
  for(let i=0;i<22;i++)line(c,'#6e584777',1,-205,i*23-230,245,i*23-230)
  c.translate(-110,-82)
  for(let i=0;i<3;i++){
    oval(c,0,0,96-i*19,96-i*19,ink);oval(c,0,0,94-i*19,94-i*19,paper)
  }
  for(let i=0;i<16;i++){
    const d=i%4===0?129:i%2===0?75:39
    c.rotate(PI/8)
    line(c,ink,1,0,0,-14,-17,0,-d,13,-17,0,0)
    c.fillStyle=ink;c.beginPath();c.moveTo(0,0);c.lineTo(0,-d);c.lineTo(13,-17);c.fill()
  }
  c.translate(245,0)
  text(c,'P A J O T T E N L A N D',0,-106,'bold 18px Georgia',ink,210)
  for(let j=0;j<7;j++){
    text(c,(1897+j)+'      '+(3+j*.38).toFixed(2)+'    /    '+(118+j),0,14+j*23,'italic 17px Georgia',ink,165)
  }
  c.restore()
  // Twine, corks and thumbprints at the edges of the bench.
  const r=random(544)
  for(let j=0;j<4;j++){
    const x=1092+26*r(),y=427+j*54
    c.save();c.translate(x,y);c.rotate(.3+.76*r())
    fill(c,'#18070188',-19,-34,54,93)
    fill(c,gradient(c.createLinearGradient(-28,0,28,0),'#c89553','#fad191','#57311b'),-28,-42,56,84)
    oval(c,0,-41,28,12,'#a4652f')
    for(let k=0;k<52;k++)fill(c,'#4f240c88',-26+r()*48,-35+r()*75,2+r()*5,2)
    c.restore()
  }
  c.save();c.translate(1002,928);c.rotate(-.23)
  for(let j=0;j<10;j++){
    for(const [d,t] of [[9,'#361904'],[6,'#cc9556'],[3,'#fddeb2']]){
      c.beginPath();c.ellipse(4*r(),-j*4+d/3,114+j*3,61+j*1.5,0,0,PI*2)
      c.strokeStyle=t;c.lineWidth=d;c.stroke()
    }
  }
  c.restore()
  c.save();c.transform(1,.28,-.8,1,440,-230)
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    fill(c,maine?'#b5e6ff1b':'#ffd3761b',i*304,j*365,271,332)
    fill(c,maine?'#b5e6ff13':'#ffd37614',i*304+8,j*365+7,255,318)
  }
  c.restore()
  fill(c,gradient(c.createRadialGradient(770,702,132,770,702,665),'#37170400','#190c082e','#100a08af','#100907fa'),0,0,w,h)
}
function crate(c,w,h,oak){
  timber(c,w,h,oak)
  for(const x of [0,380]){
    fill(c,'#230e07',x+33,38,314,h-76)
    c.save();c.beginPath();c.rect(x+34,42,312,h-86);c.clip()
    const r=random(114+x)
    for(let i=0;i<1500;i++){
      let u=x+20+r()*340,v=r()*h
      const k=['#ca8c48','#e4b45a','#92501f','#f7d999','#a87837','#78421a'][i%6]
      line(c,k,1+3*r(),u,v,u+150*(r()-.5),v+166*(r()-.5))
    }
    fill(c,gradient(c.createRadialGradient(x+177,390,58,x+190,390,310),'#6c310a4a','#521e054a','#211003c4'),x+33,38,314,h-76)
    fill(c,gradient(c.createLinearGradient(x+33,0,x+347,0),'#2d1007db','#200d0344','#200d0344','#230e04a5'),x+33,38,314,h-76)
    c.restore()
  }
}
function lid(c,w,h,oak){
  timber(c,w,h,oak)
  for(let y=0;y<h;y+=156){
    fill(c,'#221307bc',0,y,w,4);fill(c,'#ffda8477',0,y+4,w,2)
  }
  for(const x of [18,w-84]){
    fill(c,'#150a04aa',x-6,0,77,h)
    fill(c,'#ab743a',x,0,65,h)
    for(let j=32;j<h;j+=137)rivet(c,x+32,j)
  }
  c.save();c.translate(382,350);c.rotate(-.065)
  fill(c,'#25100377',-242,-181,496,392)
  fill(c,'#f2d69d',-248,-188,496,394)
  c.strokeStyle='#a6753e';c.lineWidth=3;c.strokeRect(-230,-172,460,360)
  text(c,'J U L E S',0,-92,'bold 43px Georgia','#43301a',380)
  text(c,'Portland',0,12,'bold 85px Georgia','#281a0e',410)
  text(c,'MAINE  ·  USA',0,84,'bold 46px Georgia','#603716',419)
  text(c,'D E   S M E T    /    B E L G I U M',0,146,'bold 20px Georgia','#763b18',412)
  grain(c,400,120,12,280)
  c.restore()
  // Crisscross cord and a stamped wax seal, attached to the sliding lid.
  for(let i=-1;i<=1;i++){
    const x=151+i*14,y=608+i*14
    fill(c,'#40200acc',x-7,0,22,h);fill(c,'#40200acc',0,y-7,w,22)
    fill(c,'#dda75c',x-7,0,13,h);fill(c,'#dda75c',0,y-7,w,13)
    for(let j=0;j<h;j+=10){
      line(c,'#946026',4,x-7,j,x+6,j+6)
      line(c,'#946026',4,j,y-7,j+6,y+6)
    }
  }
  oval(c,157,612,79,80,'#320c02a8')
  for(const [r,t] of [[77,'#61140a'],[72,'#d73d1f'],[63,'#6d1404'],[58,'#a72411']])oval(c,151,608,r,r,t)
  text(c,'D',150,637,'bold 90px Georgia','#ef9657',79)
}
function cafe(c,w,h){
  fill(c,'#271101',0,0,w,h)
  fill(c,'#ecc885',4,4,w-8,h-8)
  fill(c,'#243828',10,10,w-20,h-20)
  text(c,'CAFÉ',w/2,100,'bold 100px Georgia','#ffedb0',300)
  grain(c,w,h,527,340)
}
function tag(c,i,v){
  const t=cap[i]
  fill(c,gradient(c.createLinearGradient(0,0,480,0),'#6a3819','#e8c78c','#ffedc0','#dbb47b','#743d1c'),0,0,480,456)
  fill(c,t,0,15,480,88);fill(c,t,0,433,480,5)
  const mark=v.marks?.[i]
  if(mark?.length){
    c.lineCap='round';c.lineJoin='round'
    line(c,'#fff0c9',10,...mark.flatMap(([x,y])=>[185+110*x,23+y*72]))
  }else text(c,'D E   S M E T',240,80,'bold 50px Georgia','#f6d79c',284)
  text(c,v.numbers[i],240,320,'bold 255px Georgia','#30170a',295)
  text(c,v.names?.[i]||'Belgium',240,402,'bold 61px Georgia',t,306)
  grain(c,480,456,544+i)
}
function soft(c,w,h){
  fill(c,gradient(c.createRadialGradient(w/2,h/2,9,w/2,h/2,w/2),'#140901e0','#140902e2','#10060082','#16080000'),0,0,w,h)
}
function board(c,w,h,oak){
  timber(c,w,h,oak)
  fill(c,gradient(c.createLinearGradient(0,0,0,h),'#ffaa312b','#6d350b40','#321400a2'),0,0,w,h)
  for(const x of [22,w-22])rivet(c,x,18)
}

function make3d(scene,p){
  const mapped=new Map()
  function mat(surface){
    if(typeof surface==='string')return new T.MeshBasicMaterial({color:surface})
    if(mapped.has(surface))return mapped.get(surface)
    const tex=new T.CanvasTexture(surface)
    tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2
    const m=new T.MeshBasicMaterial({map:tex,transparent:surface===p.shadow,depthWrite:surface!==p.shadow})
    mapped.set(surface,m)
    return m
  }
  function mesh(parent,geom,material,x=0,y=0,z=0){
    const obj=new T.Mesh(geom,material)
    obj.position.set(x,y,z);parent.add(obj)
    return obj
  }
  function flat(parent,image,w,d,x,y,z){
    const el=mesh(parent,new T.PlaneGeometry(w,d),mat(image),x,y,z)
    el.rotation.x=-PI/2
    return el
  }
  function bar(parent,w,h,d,top,front,side,x,y,z){
    if(top===front){
      const geo=new T.BoxGeometry(w,h,d)
      const color=new Float32Array(geo.attributes.position.count*3)
      for(const {start,count,materialIndex:i} of geo.groups){
        const a=new T.Color(['#885328','#7e451e','#fff5db','#48240c','#deab7e','#93552f'][i])
        for(let k=start;k<start+count;k++)a.toArray(color,geo.index.getX(k)*3)
      }
      geo.clearGroups()
      geo.setAttribute('color',new T.BufferAttribute(color,3))
      const wood=mat(top)
      wood.vertexColors=true
      return mesh(parent,geo,wood,x,y,z)
    }
    const a=mat(side),b=mat(front)
    return mesh(parent,new T.BoxGeometry(w,h,d),[a,a,mat(top),a,b,b],x,y,z)
  }
  function group(parent){
    const g=new T.Group()
    parent.add(g);return g
  }
  flat(scene,p.table,1.43,1.43,0,0,0)
  const crate=group(scene)
  flat(crate,p.shadow,.54,.53,-.026,.0004,.035)
  bar(crate,.301,.024,.311,p.straw,p.board,'#50240e',0,.012,0)
  for(const x of [-.143,0,.143]){
    const plank=bar(crate,.279,.083,x?.017:.009,p.board,p.board,'#593015',x,.060,0)
    plank.rotation.y=-PI/2
  }
  for(const z of [-.148,.148]){
    bar(crate,.304,.09,.017,p.board,p.board,'#71380d',0,.056,z)
    bar(crate,.304,.002,.001,'#885026','#261104','#56250d',0,.059,z+.0086)
  }
  const gold=new T.MeshStandardMaterial({color:0x95704e,metalness:.25,roughness:.48})
  const outline=new T.MeshBasicMaterial({color:0xffdf86})
  for(const x of [-.135,.135]){
    mesh(crate,new T.BoxGeometry(.017,.092,.003),gold,x,.055,.158)
    for(const y of [.023,.089])mesh(crate,new T.SphereGeometry(.0038,8,5),gold,x,y,.160)
  }
  const lid=bar(crate,.313,.016,.318,p.lid,p.board,'#703918',0,.111,0)
  const lock=mesh(lid,new T.BoxGeometry(.053,.031,.005),gold,0,-.007,.161)
  mesh(lock,new T.BoxGeometry(.011,.016,.006),gold,0,-.003,.005)
  const sun=new T.DirectionalLight(0xfff3cc,2.2)
  sun.position.set(2,5,3)
  scene.add(sun,new T.HemisphereLight(0xffefd7,0x553722,1.7))
  const bottles=all.map(i=>{
    const asset=group(scene)
    const body=group(asset)
    body.rotation.x=-PI/2
    body.position.z=.118
    const points=[[0,0],[.035,0],[.041,.003],[.042,.009],[.042,.118],[.039,.128],
      [.035,.134],[.023,.148],[.018,.158],[.014,.179],[.014,.212],[.017,.214],[.017,.220],[.015,.222],[.016,.228],[0,.228]]
    const glass=new T.ShaderMaterial({
      vertexShader:`
        varying vec3 n; varying float height, radius;
        void main(){
          n=normalMatrix*normal;radius=length(position.xz);
          height=position.y;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 n; varying float height, radius;
        float streak(float x,float width){return width*width/(x*x+width*width);}
        void main(){
          vec3 N=normalize(n);
          float x=N.x,y=height;
          float edge=1.-smoothstep(.62,.99,abs(x));
          float rim=streak(x-.88,.029)+.29*streak(x+.79,.034);
          float hot=streak(x-.41,.011)+.37*streak(x+.37,.12);
          float window=(smoothstep(.33,.38,x)-smoothstep(.64,.67,x))*(1.-streak(x-.5,.013))*(1.-streak(y-.132,.003));
          float neck=streak(y-.014,.008)+streak(y-.122,.017)+.8*streak(y-.217,.002);
          vec3 amber=mix(vec3(.051,.031,.021),vec3(.29,.16,.047),edge);
          amber+=neck*vec3(.38,.21,.071)*edge;
          amber+=vec3(.61,.55,.39)*(rim*.72+hot*.54+.41*streak(N.y-.04,.029)*edge);
          amber+=vec3(.41,.52,.49)*window;
          amber+=vec3(.7,.59,.38)*(streak(y-.221,.0009)+streak(y-.006,.0016));
          float base=1.-smoothstep(.0004,.004,y);
          amber=mix(amber,vec3(.083,.042,.024)+vec3(.27,.128,.033)*streak(radius-.024,.004),base);
          gl_FragColor=vec4(amber,1.);
        }`
    })
    mesh(body,new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),40),glass)
    mesh(body,new T.CylinderGeometry(.0424,.0424,.094,38,1,true,-1.2,2.4),mat(p.tags[i]),0,.064)
    mesh(body,new T.CylinderGeometry(.0152,.0152,.023,18),new T.MeshStandardMaterial({color:cap[i]}),0,.190)
    for(const y of [.178,.202])mesh(body,new T.CylinderGeometry(.0156,.0156,.002,18),gold,0,y)
    mesh(body,new T.CylinderGeometry(.0167,.0185,.012,23),gold,0,.231)
    const shadow=flat(scene,p.shadow,.15,.321,0,.001,0)
    // Burnish the wooden slot when it is chosen or ready for a drop.
    const rim=group(asset)
    for(const x of [-.06,.06])mesh(rim,new T.BoxGeometry(.003,.001,.260),outline,x,0,0)
    for(const z of [-.13,.13])mesh(rim,new T.BoxGeometry(.122,.001,.003),outline,0,0,z)
    return {asset,shadow,rim}
  })
  const held=flat(scene,p.cafe,.097,.037,0,.082,0)
  held.rotation.z=.076
  return ({poses,x,z,door,dim,chosen,over,home})=>{
    crate.position.set(x,0,z)
    lid.position.set(0,.111+door*.057,-door*.70)
    lid.visible=door<.995
    for(const i of all){
      const {asset,rim,shadow}=bottles[i],b=poses[i]
      shadow.visible=asset.visible=!!b
      if(!b)continue
      asset.position.set(b.x,b.y,b.z)
      asset.rotation.z=b.a
      shadow.position.set(b.x-.011,max(.001,b.base),b.z+.006)
      shadow.scale.x=1+(b.y-.042)*2
      rim.visible=i===chosen||i===over
      rim.position.y=-.012
    }
    for(const [img,m] of mapped)if(dim.has(img))m.map.needsUpdate=true
    held.visible=home>=0
    if(held.visible){
      const b=poses[home]
      held.position.set(b.x,b.y+.052,b.z-.043)
    }
  }
}
function bottle2d(c,x,y,i,p){
  const ink=cap[i]
  c.save();c.translate(x,y)
  c.fillStyle=gradient(c.createLinearGradient(-42,0,42,0),'#1f1009','#7c4714','#402507','#552808','#9b661e','#1d1006')
  c.beginPath();c.moveTo(-14,-108);c.lineTo(-14,-66)
  c.bezierCurveTo(-14,-27,-42,-31,-42,2)
  c.lineTo(-42,108);c.quadraticCurveTo(-42,119,-30,119)
  c.lineTo(31,119);c.quadraticCurveTo(42,119,42,108);c.lineTo(42,2)
  c.bezierCurveTo(42,-31,14,-27,14,-66);c.lineTo(14,-108)
  c.closePath();c.fill()
  c.strokeStyle='#c4b486';c.lineWidth=1.2;c.stroke()
  fill(c,ink,-15,-84,30,25)
  fill(c,gradient(c.createLinearGradient(-16,0,16,0),'#674318','#edc377','#956331'),-17,-119,34,14)
  fill(c,'#ffedba',-16,-84,32,2);fill(c,'#ffedba',-16,-61,32,2)
  fill(c,'#fffbd58a',7,-106,2.6,64);fill(c,'#fffbd59c',37,6,2.1,103)
  fill(c,'#d6ecff61',15,6,11,101);fill(c,'#fffbd578',-35,4,2,107)
  c.drawImage(p.tags[i],-38,10,76,95)
  c.restore()
}
function flat(c,p,state){
  const {x,z,poses,door,chosen,over}=state
  const d=cy/sy
  c.drawImage(p.table,-715,-715,1430,1430)
  c.save();c.translate(x*1000,z*1000)
  c.drawImage(p.shadow,-296,-230,540,530)
  c.drawImage(p.straw,-150,-155-24*d,300,310)
  for(const dx of [-143,0,143]){
    fill(c,'#562813',dx-7,-138-101*d,14,276)
    c.save();c.translate(dx+7,-138-101*d);c.rotate(PI/2)
    c.drawImage(p.board,0,0,276,14);c.restore()
  }
  c.drawImage(p.board,-152,-157-101*d,304,17)
  c.drawImage(p.board,-152,-140-101*d,304,77*d)
  c.restore()
  function bottle(i){
    const a=poses[i],u=a.x*1000,v=(a.z-a.y*d)*1000
    c.drawImage(p.shadow,u-85,(a.z-a.base*d)*1000-153,150,321)
    if(i===chosen||i===over){c.strokeStyle='#ffdb7c';c.lineWidth=3;c.strokeRect(u-60,v-130,120,260)}
    bottle2d(c,u,v,i,p)
  }
  const lifted=poses.findIndex(a=>a?.y>.116)
  for(const i of all)if(i!==lifted&&poses[i])bottle(i)
  c.save();c.translate(x*1000,z*1000)
  c.drawImage(p.board,-152,157-101*d,304,92*d)
  c.drawImage(p.board,-152,140-101*d,304,17)
  for(const dx of [-135,135]){
    fill(c,'#9d6b3d',dx-8,157-101*d,16,92*d)
    rivet(c,dx,157-88*d);rivet(c,dx,157-26*d)
  }
  if(door<.995){
    c.translate(0,-door*700-(119+door*57)*d)
    c.drawImage(p.lid,-156,-159,312,318)
    c.drawImage(p.board,-156,159,312,17*d)
    fill(c,'#c68850',-26,155,52,18)
  }
  c.restore()
  if(lifted>=0)bottle(lifted)
  if(state.home>=0){
    const b=poses[state.home]
    c.save();c.translate(1000*b.x,1000*(b.z-(b.y+.052)*d-.043));c.rotate(-.076)
    c.drawImage(p.cafe,-48,-18,96,36);c.restore()
  }
}

// Keep hit regions in board space. The wider, side by side arrangement
// leaves a finger's width per bottle even in a short landscape viewport.
function layout(canvas,mode){
  const {width:w,height:h,left,top}=canvas.getBoundingClientRect()
  const room=canvas.closest('dialog')
  const hd=room?.querySelector('header')
  const r=hd?.getBoundingClientRect()
  const head=r&&r.left<left+w-3?max(0,min(h*.34,r.bottom-top-parseFloat(getComputedStyle(hd).paddingBottom))):0
  const tags=room?.querySelector('.fe-tags')?.getBoundingClientRect()
  const foot=tags?.height&&tags.top<top+h?min(h*.22,h+top-tags.top):0
  const inner=h-head-foot,side=mode==='pack'&&w>1.27*inner
  const unit=mode==='pack'?(side?min(w/.77,inner/.365):min(w/.479,inner/.629)):min(w/.404,inner/.395)
  const x=side?.202:0,z=mode==='pack'&&!side?.173:.04
  const home=all.map(i=>({x:(side?-.168:0)+(i-1)*(side?.124:.152),y:.042,z:side?.023:-.144,a:0,base:.001}))
  const slot=i=>({x:x+(i?1:-1)*.0715,z,y:.067,base:.025,a:0})
  return {x,z,unit,w,h,home,slot,ox:w/2,oy:head+inner/2}
}
function poses(view,geo){
  const {picks,mode,selected}=view
  return all.map(i=>{
    const s=picks.indexOf(i)
    if(s<0)return mode==='pack'?geo.home[i]:null
    const o=geo.slot(s)
    if(selected===i&&mode==='pick')o.y+=.047
    return o
  })
}
export function oceanCase(canvas,{onPick,onOpen,moving}){
  const gl=!document.body.classList.contains('fallback')&&canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'})
  const real=!!gl,renderer=real?new T.WebGLRenderer({canvas,context:gl}):null
  const ctx=!real&&canvas.getContext('2d'),scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.05,5)
  scene.background=new T.Color(0x100907)
  camera.position.set(0,sy*2,cy*2);camera.rotation.x=-tilt
  const p={cafe:surface(384,144,cafe),table:surface(1536),straw:surface(760,780),lid:surface(760,780),board:surface(512,96),
    shadow:surface(128,128,soft),tags:all.map(()=>surface(480,456))}
  const oak=new Image(),show=real&&make3d(scene,p)
  let g,geo,model,frame=0,disposed=false,motion,press,drag,patterns='',labels='',w,h
  function ask(){if(!frame&&!disposed&&g)frame=requestAnimationFrame(render)}
  oak.onload=ask
  oak.src=window.CELLAR_ASSETS?.['materials/rough_wood.jpg']||'/materials/rough_wood.jpg'
  function render(t){
    frame=0
    if(disposed||document.hidden)return
    const a=layout(canvas,g.mode)
    if(!a.w||!a.h)return
    if(w!==a.w||h!==a.h){
      w=a.w;h=a.h
      const d=min(devicePixelRatio||1,real?1.6:2,1300/max(w,h))
      if(real)renderer.setSize(Math.round(w*d),Math.round(h*d),false)
      else{canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)}
      drag=press=null
    }
    geo=a
    const {ox,oy,unit:s,x,z}=a
    const dim=new Set(),d=(key,draw)=>{
      const c=p[key]
      draw(c.getContext('2d'),c.width,c.height,oak,g.mode!=='pack')
      dim.add(c)
    }
    const theme=(g.mode==='pack'?'home':'away')+oak.naturalWidth
    if(patterns!==theme){
      d('table',table)
      if(!patterns.endsWith(String(oak.naturalWidth))){
        d('straw',crate);d('lid',lid);d('board',board)
      }
      patterns=theme
    }
    const id=JSON.stringify([g.numbers,g.marks,g.names])
    if(id!==labels){
      for(const i of all){tag(p.tags[i].getContext('2d'),i,g);dim.add(p.tags[i])}
      labels=id
    }
    const v=poses(g,a)
    let door=g.mode==='ship'?0:1
    if(motion){
      const k=smooth((t-motion.start)/motion.ms)
      if(k>=1||moving?.()===false)motion=null
      else{
        if(motion.open)door=k
        else for(const i of all){
          const from=motion.from[i],to=v[i]
          if(to&&from&&(from.x!==to.x||from.z!==to.z||from.y!==to.y)){
            const lift=sin(k*PI)
            v[i]={x:mix(from.x,to.x,k),z:mix(from.z,to.z,k),a:lift*.085,base:k<.5?from.base:to.base,
              y:mix(from.y,to.y,k)+lift*(g.mode==='pack'?.126:.012)}
          }
        }
        ask()
      }
    }
    if(drag)v[drag.i]={x:drag.x,y:.172,z:(drag.d+.172*cy)/sy,base:.001,a:.12}
    const home=g.mode==='pack'&&g.picks.length===2&&!g.dawn?all.find(i=>!g.picks.includes(i)):-1
    model={poses:v,x,z,door,dim,home,chosen:g.mode==='pick'?g.selected:-1,over:drag?.inside?drag.i:-1}
    if(real){
      camera.left=-ox/s;camera.right=(w-ox)/s;camera.top=oy/s;camera.bottom=(oy-h)/s
      camera.updateProjectionMatrix()
      show(model);renderer.render(scene,camera)
    }else{
      ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
      fill(ctx,'#100907',0,0,w,h)
      ctx.translate(ox,oy);ctx.scale(s/1000,sy*s/1000)
      flat(ctx,p,model)
    }
  }
  const abort=new AbortController()
  const bind=(el,k,fn)=>el.addEventListener(k,fn,{signal:abort.signal})
  const previous=canvas.style.touchAction
  canvas.style.touchAction='none'
  const locate=e=>{
    const r=canvas.getBoundingClientRect(),a=geo
    const x=(e.clientX-r.left-a.ox)/a.unit,d=(e.clientY-r.top-a.oy)/a.unit
    const inside=Math.abs(x-a.x)<.166&&Math.abs(d-(a.z*sy-.102*cy))<.17
    let i=-1,best=1
    const spots=poses(g,a)
    for(const j of all){
      const b=spots[j]
      if(!b)continue
      const u=Math.abs(x-b.x)/.067,v=Math.abs(d-(b.z*sy-b.y*cy))/.13
      if(max(u,v)<best){i=j;best=max(u,v)}
    }
    return {i,x,d,inside}
  }
  const input=()=>geo&&g?.live!==false&&!disposed
  bind(canvas,'pointerdown',e=>{
    if(press||!input()||e.button!==0)return
    const {i,inside}=locate(e)
    if(g.mode==='ship'?!inside:i<0||model.home===i)return
    press={i,x:e.clientX,y:e.clientY,id:e.pointerId,inBox:g.picks.includes(i)}
    canvas.setPointerCapture(e.pointerId)
    e.preventDefault()
  })
  bind(canvas,'pointermove',e=>{
    if(!input())return
    const pos=locate(e)
    if(!press){
      if(e.pointerType==='mouse')canvas.style.cursor=g.mode==='ship'?pos.inside?'pointer':'auto':pos.i<0||pos.i===model.home?'auto':g.mode==='pack'?'grab':'pointer'
    }else if(g.mode==='pack'&&press.id===e.pointerId&&(drag||Math.hypot(e.clientX-press.x,e.clientY-press.y)>8)){
      if(g.picks.length===2&&!press.inBox)return
      motion=null;drag={...pos,i:press.i};ask()
    }
  })
  for(const k of ['pointerup','pointercancel','lostpointercapture'])bind(canvas,k,e=>{
    if(!press||press.id!==e.pointerId)return
    const {i,inBox}=press,moved=!!drag
    press=drag=null;ask()
    if(k!=='pointerup'||!input())return
    const p=locate(e)
    if(g.mode==='ship'){if(p.inside)onOpen();return}
    if(moved?inBox===p.inside:i!==p.i)return
    if(g.mode==='pack'&&!inBox&&g.picks.length===2)return
    onPick(i)
  })
  bind(canvas,'webglcontextrestored',ask)
  bind(document,'visibilitychange',ask)
  const resize=new ResizeObserver(ask)
  resize.observe(canvas)
  function draw(view){
    if(disposed)return
    const old=g
    g=view
    if(view.live===false||old?.mode!==view.mode){press=drag=motion=null}
    if(view.live!==false&&old&&model&&moving?.()!==false){
      if(old.mode==='ship'&&view.mode==='pick')motion={start:performance.now(),open:true,ms:580}
      else if(old.mode===view.mode&&(old.picks.join()!==view.picks.join()||old.selected!==view.selected))
        motion={start:performance.now(),from:model.poses,ms:view.mode==='pack'?338:204}
    }
    ask()
  }
  return {real,draw,dispose(){
    disposed=true;abort.abort();resize.disconnect();cancelAnimationFrame(frame);oak.onload=null
    canvas.style.touchAction=previous;canvas.style.cursor=''
    const trash=new Set()
    scene.traverse(o=>{
      if(o.geometry)trash.add(o.geometry)
      if(o.material)for(const m of [o.material].flat()){trash.add(m);if(m.map)trash.add(m.map)}
    })
    for(const item of trash)item.dispose()
    renderer?.dispose()
  }}
}
