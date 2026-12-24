// Harvest before rain. The bench and old slatted crates share a painted
// backdrop. All the moving fruit, including each deposited handful, uses
// the same set of instanced cherry skins, stems, leaves and soft shadows.
import * as T from 'three'
const {PI,cos,sin,max,min}=Math, W=1000,H=720
const colors={red:['#ff9376','#f6231f','#a20212','#320308'],
 dark:['#c4779c','#86103e','#4a0522','#1e0615'],
 rare:['#fff2ae','#ffb626','#ec4220','#750c09']}
function art(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h;return c.getContext('2d')
}
function wash(g,...inks){
  inks.forEach((ink,i)=>g.addColorStop(i/(inks.length-1),ink));return g
}
function oval(c,x,y,w,h,ink){
  c.fillStyle=ink;c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fill()
}
function line(c,x,y,u,v,w,ink){
  c.strokeStyle=ink;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()
}
function leaf(c,x,y,s,angle,gold=false){
  c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s)
  const shade=gold?wash(c.createLinearGradient(0,-30,0,30),'#713a08','#f6d154','#c08d34','#813400','#c28110'):
    wash(c.createLinearGradient(0,-30,0,30),'#284110','#909338','#5c731d','#192b0a','#405a19')
  c.fillStyle=shade
  c.beginPath()
  for(let k of [-1,1])for(let i=0;i<=38;i++){
    const t=k<0?i/38:1-i/38
    c.lineTo(124*t,sin(PI*t)*(k*(i%2?26:29)+sin(PI*2*t)*6))
  }
  c.fill()
  for(let k of [-1,1])for(let i=0;i<10;i++){
    const t=i*.079+.15
    line(c,124*t-16,0,124*t,k*23*sin(PI*t),1,'#c3cf6c54')
  }
  line(c,-9,0,119,0,1.8,gold?'#fff0a6':'#c9c55c')
  c.restore()
}
function board(c,oak){
  const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const band=(x,y,w,h,...stops)=>rect(x,y,w,h,wash(c.createLinearGradient(0,y,0,y+h),...stops))
  function wood(x,y,w,h,vertical,seed){
    c.save();c.translate(x,y)
    if(!vertical){c.rotate(-PI/2);c.translate(-h,0);[w,h]=[h,w]}
    rect(0,0,w,h,'#a28065')
    if(oak.naturalWidth){
      const sw=seed===0?W:w*1.56,sh=seed===0?1020:h*1.56
      c.drawImage(oak,Math.abs(sin(seed*14))*(1024-sw),Math.abs(cos(seed*3))*(1024-sh),sw,sh,0,0,w,h)
    }
    for(let i=0;i<w*.56;i++){
      rect((i*45.136)%w,h*(.41+.45*sin(i*9)),1,.14*h,i%3?'#2710092a':'#efbf881e')
    }
    c.restore()
  }
  wood(0,0,W,H,true,0)
  rect(0,0,W,H,'#5223065e')
  for(let x of [328,672]){
    rect(x-6,0,6,H,'#1f0b0888');rect(x-1,0,2,H,'#d5a16690')
  }
  band(0,0,W,H,'#1d100ae6','#38190822','#53230a11','#3011000f','#140801bd')
  const shaft=wash(c.createLinearGradient(330,30,685,540),'#ffbc7112','#fff8ba46','#ffb8770f','#500a0000')
  rect(0,0,W,H,shaft)
  for(let i=0;i<62;i++){
    const x=336+335*(.5+.48*sin(i*75.36)),y=(i*443.78)%H,r=1+1.25*(1+cos(72*i))
    oval(c,x+2,y+1,r,r*.85,'#2c0f076b')
    oval(c,x,y,r*.64,r*.44,'#ffecd770')
  }
  for(let k of [-1,1]){
    c.save()
    if(k===1){c.translate(W,0);c.scale(-1,1)}
    for(let i=0;i<13;i++){
      const y=i<7?i*62:655+(i-10)*17,x=i<7?-28:(i-7)*59
      c.save()
      c.shadowColor='#170803b8';c.shadowBlur=15;c.shadowOffsetY=14
      leaf(c,x,y,.89+.48*sin(i*3.9+k),.89*cos(i*1.64)+k*.34)
      c.restore()
    }
    c.restore()
  }
  // Some fruit is still on the branch above the top rail.
  for(let i=0;i<17;i++){
    const x=500+(i%2?-1:1)*(163+21*i),y=29+64*cos(i*27)
    const r=16+8*(1+sin(i*49))
    line(c,x,y,x+9+54*sin(i),y-80,4,'#667125')
    oval(c,x+10,y+15,r*1.24,r*1.14,'#1a090b7a')
    berry(c,x,y,r,i%3?'dark':'red')
  }
  for(let side of [-1,1]){
    c.save()
    c.translate(500+side*322,390);c.rotate(side*-.045)
    c.shadowColor='#100605f5';c.shadowOffsetX=14;c.shadowOffsetY=26;c.shadowBlur=24
    rect(-150,-176,300,406,'#341808')
    c.shadowColor='transparent'
    rect(-155,-191,310,391,'#201008')
    for(let i=0;i<6;i++){
      let x=-143+i*48
      wood(x,-135,45,319,true,i+1)
      rect(x,-135,45,319,'#38170460')
      rect(x,-135,1.5,319,'#dd96516e')
    }
    band(-145,-147,290,336,'#170805eb','#46230b41','#27100a9f')
    for(let i=0;i<98;i++){
      let x=-130+(i*77.34)%258,y=10+143*sin(i*7.485)
      line(c,x,y,x+sin(i)*14,y+cos(i)*24,1+(i%3),'#b57a3333')
    }
    // Inside faces, end-grain in the corners, sunlit upper lips.
    for(let y of [-189,-161,167,201]){
      let top=y<0
      wood(-156,y,312,top?25:32,false,5+y)
      band(-156,y,312,top?25:32,...(top?['#271004df','#472410cf']:['#ef9b3b7a','#6b2a0877','#1c0b04c0']))
      rect(-156,y,312,2,top?'#dcb07859':'#ffcf88a0')
    }
    for(let k of [-1,1]){
      const x=k*142
      rect(x-15,-178,30,359,'#361705bd')
      wood(x-9,-190,18,371,true,k+3)
      rect(x-9,-190,18,371,'#e8842654')
      rect(x-9,-190,3,371,'#ffdc9eaf')
      rect(x+5,-190,4,371,'#3d1b0897')
    }
    for(let y of [-197,158]){
      wood(-156,y,312,16,false,y)
      rect(-156,y,312,16,'#f5a14a73')
      rect(-156,y,312,3,'#ffdd9bc5')
      rect(-156,y+14,312,3,'#541f09aa')
      for(let k of [-1,1]){
        const x=k*132
        if(y>0){
          rect(x-11,158,22,75,wash(c.createLinearGradient(x-12,0,x+12,0),'#1b140e','#86623a','#32221b','#1d1711'))
          band(x-11,158,22,13,'#eaca99','#ad7d3f','#755029')
        }
        for(let v of (y>0?[166,185,218]:[-189])){
          oval(c,x,v+1,6,6,'#1e120a');oval(c,x,v,4,4,'#bf8645');oval(c,x-1,v-2,3,2,'#ffdba6')
        }
      }
    }
    rect(-111,178,222,17,side<0?'#7e2215d4':'#0b4b3fe0')
    for(let j=0;j<24;j++)rect(-110+(j*39.149)%212,179+(j*13.48)%15,4+j%7,1,'#dfad8485')
    rect(-49,182,98,21,'#1c0e05')
    band(-49,182,98,13,'#130903','#211006')
    rect(-49,202,98,2,'#eeab6280')
    c.restore()
  }
  rect(0,0,W,H,wash(c.createRadialGradient(473,342,193,491,336,620),'#17100500','#1c0c0421','#100808aa'))
  band(0,0,W,193,'#180b08d8','#1c0e099a','#1e130900')
}
function berry(c,x,y,r,kind){
  oval(c,x,y,r,r*.96,wash(c.createRadialGradient(x-r*.42,y-r*.45,1,x,y,r),...colors[kind]))
  oval(c,x-r*.45,y-r*.5,r*.235,r*.143,'#ffe9d1ab')
  oval(c,x-r*.36,y-r*.57,r*.114,r*.075,'#fffdeb')
  oval(c,x+r*.33,y+r*.15,r*.056,r*.081,'#ffefdca1')
}
const cluster=[[-55,13,0,54],[46,-26,5,54],[18,53,64,48]]
function sprite(kind){
  const c=art(310,310)
  c.translate(155,166)
  leaf(c,-8,-96,.94,-.27,kind==='rare')
  if(kind==='dark')leaf(c,-9,-98,.71,-2.75)
  for(const [x,y,,r] of cluster){
    const z=y-r*.57
    berry(c,x,y,r,kind)
    oval(c,x,z,10,6,'#230207ba')
    c.strokeStyle='#96a539';c.lineWidth=5;c.beginPath();c.moveTo(x,z);c.quadraticCurveTo(x-7,z-54,-6,-99);c.stroke()
  }
  return c.canvas
}
function slot(side,i){
  const n=[4,3,5,1,7,0,2,6,8][min(i,8)]
  const k=side==='left'?-1:1
  return {x:500+322*k+83*(n%3-1)+5*cos(14*n+k),y:377+107*(Math.floor(n/3)-1)+9*sin(n*17+k),
    a:.81*sin(n*7+k),s:.429}
}
function handfuls({left=[],right=[],kind,progress=0,drag=0,throwTo,flight=0},aspect){
  const items=[]
  for(const side of ['left','right']){
    const bin=side==='left'?left:right
    for(let i=0;i<min(bin.length,9);i++)items.push({...slot(side,i),kind:bin[i],z:i*13,roll:0,lift:0})
  }
  if(kind){
    const p=progress,e=flight*flight*(3-2*flight)
    let x=500+drag*283+8*sin(p*PI*2),y=H*(.27+.48*p),a=-.13+.29*sin(p*PI*1.08)+drag*.43
    let s=1.18+.087*sin(PI*p),roll=.29*sin(5*p),lift=.31*Math.abs(drag)
    if(throwTo==='miss'){
      y+=e*(H+190-y);a+=flight*.85;roll+=flight
    }else if(throwTo){
      const to=slot(throwTo,throwTo==='left'?left.length:right.length)
      lift=lift*(1-e)+.82*sin(PI*flight)
      x+=e*(to.x-x);y+=e*(to.y-y)-min(y*.29,104)*sin(flight*PI)
      a+=(to.a-a)*e;roll=roll*(1-e)-.42*sin(PI*flight)
      s+=(to.s-s)*e+.14*lift
    }
    items.push({kind,x,y,a,s,z:280,roll,lift})
  }
  // Keep cherries round, even on a very wide or narrow bench.
  for(const o of items){
    o.sx=o.s*min(1,W/H/aspect);o.sy=o.s*min(1,aspect*H/W)
  }
  return items
}
function shadow(){
  const c=art(256,256)
  for(let [x,y] of cluster){
    x=x*.78+125;y=y*.76+111
    c.fillStyle=wash(c.createRadialGradient(x,y,19,x,y,72),'#190204f6','#180603a9','#0d010200')
    c.fillRect(x-74,y-74,149,149)
  }
  return c.canvas
}
function rain(){
  const c=art(800,512)
  for(let i=0;i<145;i++){
    const x=(i*211.7)%800,y=(i*i*27.161)%512,len=6+37*(1+sin(i*31))*.5
    if(Math.abs(x-400)<210&&i%5)continue
    for(let j=0;j<2;j++){
      const v=y-j*512
      line(c,x,v,x-len*.31,v+len,1.25,i%3?'#f6faff85':'#fff8eacf')
    }
  }
  return c.canvas
}
function fallback(c,bg,soft,wet){
  const fruits=Object.fromEntries(Object.keys(colors).map(k=>[k,sprite(k)]))
  return {
    refresh(){},dispose(){},
    draw(w,h,pile,storm,offset){
      if(c.canvas.width!==w||c.canvas.height!==h){c.canvas.width=w;c.canvas.height=h}
      c.setTransform(w/W,0,0,h/H,0,0);c.drawImage(bg,0,0)
      c.fillStyle='rgba(5,14,30,'+(storm*.36)+')';c.fillRect(0,0,W,H)
      for(const o of pile){
        const s=1+o.lift*.36
        c.globalAlpha=(1-.68*o.lift)*.94
        c.drawImage(soft,o.x+11*o.sx-164*s*o.sx,o.y+(34+83*o.lift)*o.sy-164*s*o.sy,328*s*o.sx,328*s*o.sy)
        c.globalAlpha=1
        c.save();c.translate(o.x,o.y);c.scale(o.sx,o.sy)
        c.rotate(o.a);c.transform(1,.14*o.roll,0,1,0,0)
        c.drawImage(fruits[o.kind],-155,-166);c.restore()
      }
      if(storm>.22){
        c.globalAlpha=(storm-.22)*.74
        c.drawImage(wet,0,offset*H,W,H);c.drawImage(wet,0,(offset-1)*H,W,H);c.globalAlpha=1
      }
    }
  }
}
const vertexShader=`
varying vec3 norm,local,traits;
void main(){
  norm=normalize(mat3(instanceMatrix)*normal);
  local=position;
  traits=instanceColor;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`
// A blush grades into the skin on the sun-facing side. The glossy reflection
// stays with the skylight as the cherries tumble and their dimples turn.
const fragmentShader=`
varying vec3 norm,local,traits;
float gloss(vec3 n,vec3 dir,float power){
  return pow(max(0.,dot(n,normalize(dir))),power);
}
void main(){
  vec3 n=normalize(norm);
  float grade=traits.x;
  float shine=dot(n,vec3(-.62,.59,.48));
  float variation=.028*sin(local.z*6.+local.x*9.+traits.y)*cos(local.y*12.);
  float depth=clamp(.37+.58*shine+.087*n.z+variation,0.,1.);
  vec3 dew=vec3(.89,.84,.77);
  vec3 body;
  if(grade<.5)body=mix(vec3(.21,.004,.018),vec3(.98,.064,.032),depth);
  else if(grade<1.5)body=mix(vec3(.069,.008,.035),vec3(.53,.026,.167),depth);
  else body=mix(vec3(.66,.04,.01),vec3(1.,.84,.27),clamp(depth+.26*local.x,0.,1.));
  vec3 p=local-vec3(0.,.53,.53);
  float dent=smoothstep(.014,.18,dot(p,p));
  float skin=.985+.015*sin(66.*dot(local,vec3(.12,.76,.40)))*cos(local.x*58.);
  // The two rear cherries sit in the small shadow of the third.
  float occlusion=traits.y>1.5?1.:.64+.36*smoothstep(.3,.86,
    distance(local,traits.y<.5?vec3(.67,-.37,.6):vec3(-.29,-.78,.6)));
  float factor=skin*(.44+.56*dent)*occlusion;
  body+=vec3(.9,.33,.07)*(grade>1.5?.41:.19)*gloss(n,vec3(.71,-.55,.33),6.);
  float film=gloss(n,vec3(-.68,.47,.61),10.)*.31;
  float wet=gloss(n,vec3(-.53,.48,.74),140.)*.93+gloss(n,vec3(-.71,.24,.72),307.)*.61;
  float rim=gloss(n,vec3(.82,.54,.21),26.)*.51;
  vec3 col=(body+(wet+film)*dew*dent+vec3(.98,.69,.48)*rim)*factor;
  col+=vec3(.22,.21,.23)*pow(1.-max(0.,n.z),4.)*dent;
  col*=traits.z;
  gl_FragColor=vec4(col,1.);
}`
function volume(renderer,bg,soft,wet){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(0,W,H,0,1,1400)
  camera.position.z=950
  const maps=[]
  function tex(src){
    const map=new T.CanvasTexture(src)
    map.colorSpace=T.SRGBColorSpace;maps.push(map)
    return map
  }
  const back=tex(bg),drops=tex(wet)
  drops.wrapT=T.RepeatWrapping
  function layer(map,z){
    const o=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({map,transparent:z>0,depthWrite:false}))
    o.position.set(500,360,z);scene.add(o);o.renderOrder=z
    return o
  }
  const deck=layer(back,-10),weather=layer(drops,770)
  const groups=[]
  function batch(geometry,material,n=19){
    const m=new T.InstancedMesh(geometry,material,n)
    m.frustumCulled=false;scene.add(m);groups.push(m)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    return m
  }
  const shadows=batch(new T.PlaneGeometry(328,328),new T.MeshBasicMaterial({map:tex(soft),transparent:true,depthWrite:false}))
  // Press a small hollow around the stem. Tilt the fruit toward the player.
  const fruit=new T.SphereGeometry(1,24,16)
  const pos=fruit.attributes.position
  for(let j=0;j<pos.count;j++){
    const x=pos.getX(j),y=pos.getY(j),z=pos.getZ(j)
    pos.setXYZ(j,x*(1+.13*y),y*.974-.253*Math.exp(-13*(1-y)),z*(1+.12*y))
  }
  fruit.computeVertexNormals();fruit.rotateX(.78)
  const cherries=batch(fruit,new T.ShaderMaterial({vertexShader,fragmentShader}),57)
  const twig=new T.MeshPhongMaterial({color:0x81972a,specular:0x36411d})
  const stems=cluster.map(([x,y,z,r])=>{
    const path=new T.QuadraticBezierCurve3(new T.Vector3(x,-y+r*.49,z+r*.49),new T.Vector3(x-4,-y+94,z+r+20),new T.Vector3(-8,101,100))
    return batch(new T.TubeGeometry(path,6,2.5,5,false),twig)
  })
  const tag=art(156,72)
  leaf(tag,20,36,1,0)
  const sprig=batch(new T.PlaneGeometry(156,72).translate(58,0,0),
    new T.MeshBasicMaterial({map:tex(tag.canvas),alphaTest:.39}),38)
  const sun=new T.DirectionalLight(0xfff3e3,2.2)
  sun.position.set(-7,4,9)
  scene.add(sun,new T.AmbientLight(0xffeee4,1))
  const m=new T.Matrix4(),part=new T.Matrix4(),shape=new T.Matrix4(),tone=new T.Color()
  return {
    refresh(){back.needsUpdate=true},
    draw(w,h,pile,storm,offset){
      if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false)
      deck.material.color.setRGB(1-.64*storm,1-.48*storm,1-.18*storm)
      weather.visible=storm>.22;weather.material.opacity=(storm-.22)*.74
      drops.offset.y=offset
      groups.forEach(g=>g.count=0)
      for(const o of pile){
        const s=1+o.lift*.36
        m.makeScale(o.sx*s,o.sy*s,1)
        m.setPosition(o.x+11*o.sx,H-o.y-(34+83*o.lift)*o.sy,-4)
        shadows.setMatrixAt(shadows.count++,m)
        m.makeScale(o.sx,o.sy,o.s)
        m.multiply(shape.makeRotationZ(-o.a))
        m.multiply(shape.makeRotationX(o.roll))
        m.setPosition(o.x,H-o.y,o.z+66)
        part.makeRotationZ(.26).setPosition(-8,101,103).premultiply(m)
        sprig.setColorAt(sprig.count,o.kind==='rare'?tone.setRGB(3.8,.91,.45):tone.setRGB(1,1,1))
        sprig.setMatrixAt(sprig.count++,part)
        if(o.kind==='dark'){
          part.makeRotationZ(2.74).multiply(shape.makeScale(.77,.77,.77)).setPosition(-9,102,105).premultiply(m)
          sprig.setColorAt(sprig.count,tone.setRGB(.67,.9,1))
          sprig.setMatrixAt(sprig.count++,part)
        }
        for(let j=0;j<3;j++){
          const [x,y,z,r]=cluster[j],stem=stems[j]
          part.makeScale(r,r,r).setPosition(x,-y,z)
          part.premultiply(m)
          cherries.setColorAt(cherries.count,tone.setRGB(o.kind==='red'?0:o.kind==='dark'?1:2,j,o.z===280?1:.916))
          cherries.setMatrixAt(cherries.count++,part)
          stem.setMatrixAt(stem.count++,m)
        }
      }
      for(const g of groups){
        g.visible=!!g.count
        g.instanceMatrix.needsUpdate=true
        if(g.instanceColor)g.instanceColor.needsUpdate=true
      }
      renderer.render(scene,camera)
    },
    dispose(){
      scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose()})
      for(const map of maps)map.dispose()
      renderer.dispose();renderer.forceContextLoss()
    }
  }
}
export function harvestStage(canvas){
  const bg=art(W,H),soft=shadow(),wet=rain(),oak=new Image()
  let renderer,last,dead=false
  const options={alpha:false,antialias:true,powerPreference:'low-power'}
  try{
    const context=canvas.getContext('webgl2',options)
    if(context)renderer=new T.WebGLRenderer({canvas,context,...options})
  }catch{}
  const stage=renderer?volume(renderer,bg.canvas,soft,wet):fallback(canvas.getContext('2d'),bg.canvas,soft,wet)
  function update(state){
    if(dead)return
    last=state
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    const dpr=min(1.25,window.devicePixelRatio||1,1050/w,760/h)
    const storm=min(1,max(0,state.storm||0))
    const offset=(storm*11+(state.progress||0)*1.21+(state.flight||0)*.26)%1
    stage.draw(Math.round(w*dpr),Math.round(h*dpr),handfuls(state,w/h),storm,offset)
  }
  const redraw=()=>{if(last&&!dead)update(last)}
  canvas.addEventListener('webglcontextrestored',redraw)
  board(bg,oak)
  oak.onload=()=>{board(bg,oak);stage.refresh();redraw()}
  const path='materials/rough_wood.jpg'
  oak.src=window.CELLAR_ASSETS?.[path]||path
  return {update,dispose(){
    if(dead)return
    dead=true;oak.onload=null
    canvas.removeEventListener('webglcontextrestored',redraw)
    stage.dispose()
  }}
}
