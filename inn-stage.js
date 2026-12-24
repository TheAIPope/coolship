// Saturday Rush. The table and the numbered stock have separate clocks:
// the parent moves glasses, the stage draws only on a change to that state.
import * as T from 'three'
const {PI,sin,cos,min,max}=Math
const W=1080,H=736,tilt=.75,cy=cos(tilt),sy=sin(tilt)
const hues=[
  ['#560516','#dc1932','#ff6f46','#ffd0ac'],
  ['#aa5005','#ffbc22','#fff489','#fff2cd'],
  ['#632301','#cc580c','#ffa21e','#ffe8b0'],
  ['#320e0d','#75271b','#cd5724','#f6cf9d']
]
function paper(w,h=w){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')
}
function blend(g,...colors){
  colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k))
  return g
}
function rect(c,x,y,w,h,fill){
  c.fillStyle=fill;c.fillRect(x,y,w,h)
}
function oval(c,x,y,w,h,fill){
  c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fillStyle=fill;c.fill()
}
function ring(c,x,y,r,w,stroke,a=0,b=PI*2){
  c.beginPath();c.arc(x,y,r,a,b)
  c.lineWidth=w;c.strokeStyle=stroke;c.stroke()
}
function path(c,points,width,stroke){
  c.beginPath()
  for(const [x,y] of points)c.lineTo(x,y)
  c.lineWidth=width;c.strokeStyle=stroke;c.stroke()
}
function pool(c,x,y,r,...inks){
  rect(c,x-r,y-r,2*r,2*r,blend(c.createRadialGradient(x,y,0,x,y,r),...inks))
}
function table(c,wood){
  const band=(y,h,...inks)=>rect(c,0,y,W,h,blend(c.createLinearGradient(0,y,0,y+h),...inks))
  rect(c,0,0,W,H,'#84553a')
  c.save()
  c.translate(0,H);c.rotate(-PI/2)
  if(wood.naturalWidth)c.drawImage(wood,0,0,H,W)
  for(let i=0;i<1300;i++){
    const k=i%35
    rect(c,(i*67.775)%H,(i*41.63)%800,.4+(i%19)/12,6+k*11,i%3?'#2509041d':'#ffdda81a')
  }
  c.restore()
  rect(c,0,0,W,H,'#531c0694')
  for(let y of [186,364,550]){
    band(y-6,9,'#2b0c0600','#220e0b6e','#140201c0','#a4652a66')
    rect(c,0,y+4,W,1,'#e9a6674d')
  }
  // Diffuse window and brass rail reflected in the oiled oak.
  band(0,H,'#0d08089c','#370f0b22','#c4833f33','#411b0770','#0b0505af')
  const light=blend(c.createLinearGradient(145,245,628,500),'#fff4b200','#ffedb93a','#fbcb7140','#ffaf3e00')
  rect(c,0,0,W,H,light)
  c.save()
  c.transform(1,0,-.59,1,0,0)
  for(let i of [0,1,2,3]){
    const x=345+i*93
    rect(c,x,0,79,526,blend(c.createLinearGradient(0,0,0,526),'#fff0c600','#fff0c611','#fff0c600'))
  }
  c.restore()
  for(let [x,y,r] of [[79,233,88],[694,273,89],[984,395,76],[442,580,84],[62,451,65],[802,543,66]]){
    c.save();c.translate(x,y);c.scale(1,.74)
    ring(c,0,0,r,6,'#230b0470',.6,5.2)
    ring(c,0,1,r+2,2,'#ffbe8259',.5,5.2)
    ring(c,0,0,r-5,6,'#ffca8134',2,4.6)
    c.restore()
  }
  for(let i=0;i<84;i++){
    const x=30+((i*i*13.6321)%1000),y=314+62*cos(i*83)+46*sin(i*.24)
    const r=1.4+3.8*(1+cos(i*31))/2
    oval(c,x+1,y+2,r,r*.79,'#290d087d')
    oval(c,x,y,r*.7,r*.5,'#ffb14242')
    oval(c,x-1,y-1,r*.47,r*.23,'#ffddab9e')
  }
  rect(c,0,0,W,H,blend(c.createRadialGradient(490,322,245,540,350,648),'#14080100','#1a080428','#140501bc'))
  for(const y of [8,H-24]){
    band(y-6,28,'#13060050','#110a08ce','#0000')
    band(y,14,'#6d3e17','#fbce88','#b47c39','#442509','#8c673c')
    for(const x of [32,363,718,W-32]){
      oval(c,x+1,y+8,6,6,'#291204')
      oval(c,x,y+7,5,5,'#d1974f');oval(c,x-1,y+5,3,2,'#ffe1a6')
    }
  }
}
// The same hop on every mat. Beer-specific marks here read as orders.
function hop(c,x,y,scale,ink){
  c.save();c.translate(x,y);c.scale(scale,scale)
  c.lineJoin=c.lineCap='round'
  c.strokeStyle=ink;c.lineWidth=6
  c.stroke(new Path2D('M0 -56Q-54 -24 0 56Q54 -24 0 -56Z M-23 -21L0 -35 23 -21 0 -4Z M-24 -2L0 16 24 -2 M-14 19L0 35 14 19'))
  for(let d of [1,-1]){
    c.scale(d,1)
    c.stroke(new Path2D('M44 -38Q57 7 20 38 M45 -29L37 -43 M46 -15L55 -29 M44 0L37 -14 M43 10L57 -4 M37 23L52 17'))
  }
  c.restore()
}
function mat(index){
  const c=paper(280)
  c.translate(140,140);c.rotate([-.11,.035,.095][index])
  pool(c,4,9,135,'#140803ef','#130806de','#100603d4','#0000')
  oval(c,1,5,114,114,'#795133')
  oval(c,0,0,114,114,blend(c.createLinearGradient(-36,-119,26,121),'#ffebbb','#e0bf86','#b98751'))
  const ink='#794821'
  ring(c,0,0,108,7,ink)
  ring(c,0,0,98,2,ink)
  ring(c,0,0,79,2,ink)
  c.save()
  for(let i=0;i<36;i++){
    c.rotate(PI/18)
    oval(c,0,-89,i%3?2:3,i%3?2:4.7,ink)
  }
  c.restore()
  hop(c,0,0,1,ink)
  for(let i=0;i<2200;i++){
    const r=113*Math.sqrt(i/2200),a=i*38.16
    rect(c,cos(a)*r,sin(a)*r,1.8,1.5,i%2?'#5034103c':'#ffebbe3a')
  }
  return c.canvas
}
function service(c,bg,mats,seats,s,k){
  c.drawImage(bg,0,0)
  for(let i=0;i<3;i++){
    const x=W*(i+.5)/3
    if(seats[i]!==-1)c.drawImage(mats[i],x-140*s,H*.2-95*k,280*s,280*sy*k)
    c.save();c.translate(x,H*.77+51*k);c.scale(s,k*sy)
    pool(c,0,3,128,'#1008068f','#100806a2','#10080676','#10080600')
    ring(c,0,0,107,3,'#ddae704f')
    ring(c,0,0,101,4,'#180701ae')
    ring(c,0,0,97,1.9,'#e9b66d7a')
    c.restore()
  }
}
function halo(){
  const c=paper(320)
  pool(c,160,160,160,'#ffc9530d','#ffc8532a','#ffb73c76','#ffc65600')
  ring(c,160,160,125,10,'#ffab2696')
  ring(c,160,160,125,5,'#fff1ab')
  return c.canvas
}
function shadow(beer){
  const c=paper(340)
  c.translate(170,170);c.scale(1,sy)
  pool(c,29,23,132,'#150104f9','#110401d9','#160501b9','#1a040200')
  pool(c,0,1,92,'#110806ed','#130402ef','#1d030580','#0000')
  c.globalCompositeOperation='lighter'
  pool(c,48,49,69,hues[beer][1]+'71',hues[beer][2]+'2f','#0000')
  ring(c,25,16,78,8,hues[beer][2]+'35',.5,1.33)
  return c.canvas
}
function crown(){
  const c=paper(1280,256)
  for(let i=0;i<4;i++){
    c.save();c.translate(128+i*256,128)
    const [shade,body,light,foam]=hues[i]
    rect(c,-128,-128,256,256,blend(c.createRadialGradient(-26,-23,0,0,5,124),light,body,body,shade))
    for(let j=0;j<245;j++){
      const x=99*sin(j*29.3)*cos(j*6.1),y=98*cos(j*3.1)*sin(j*21)
      if(x*x+y*y>96**2)continue
      const r=.7+1.9*cos(j*24)**2
      oval(c,x,y,r,r,foam+'89')
      oval(c,x+1,y+1,r*.78,r*.79,shade+'69')
    }
    for(let j=0;j<1500;j++){
      const a=j*17.216,r=101+13*cos(j*.418)+7*sin(a*7)+6*sin(a*4+i)
      const x=r*cos(a),y=r*sin(a),p=1.25+5*cos(j*53)**6
      oval(c,x,y,p,p,foam+'de')
      if(j%3)oval(c,x+.8,y+1,p*.58,p*.51,shade+'53')
    }
    for(const k of [-1,1]){
      ring(c,0,0,114,4,foam+'f5',k+1.6,k+3.1)
      ring(c,0,0,99,6,'#fff3ce9f',k+2.4,k+2.95)
    }
    c.restore()
  }
  hop(c,1152,128,1.95,'#fff8d9')
  return c.canvas
}
function flatGlass(i,foam){
  const c=paper(260,280),[shade,body,light,head]=hues[i]
  c.translate(130,140)
  c.beginPath();c.moveTo(-82,-52);c.lineTo(-64,58)
  c.ellipse(0,58,64,43,0,PI,0,true)
  c.lineTo(82,-52);c.closePath()
  c.save();c.clip()
  rect(c,-90,-65,180,180,blend(c.createLinearGradient(-82,0,82,0),shade,body,light,body,shade))
  rect(c,-90,-52,180,144,blend(c.createLinearGradient(0,-49,0,99),'#1a03054a','#33050765','#0000'))
  ring(c,0,29,67,15,'#1c0d0dce',.1,3.04)
  oval(c,0,78,59,21,'#ceab7d67')
  for(const k of [-1,1])for(let j=1;j<=5;j++){
    const a=PI*j/10,x=sin(a)*k
    path(c,[[x*61,55+43*cos(a)],[x*72,-8+38*cos(a)]],4,'#ffe9b692')
    path(c,[[x*61-4,55+43*cos(a)],[x*72-4,-8+38*cos(a)]],5,'#14090863')
  }
  for(let a of [-1.3,-.97,.49,1.14]){
    const x=sin(a)
    path(c,[[x*80,-52],[x*66,48]],a<0?6:4,'#fff6d898')
  }
  c.restore()
  c.save();c.beginPath();c.ellipse(0,-52,79,79*sy,0,0,2*PI);c.clip()
  c.drawImage(foam,i*256,0,256,256,-79,-52-79*sy,158,158*sy)
  c.restore()
  if(i===0||i===3)hop(c,0,25,.35,'#fff8d9ba')
  c.translate(0,-52);c.scale(1,sy)
  ring(c,0,0,80,7,'#381002c9')
  ring(c,0,0,82,3,head)
  ring(c,0,0,78,4,'#fffdfa',2.2,4.55)
  ring(c,0,0,77,3,'#fffbddab',-.9,1.2)
  return c.canvas
}
// One revolved mesh for all glasses. The edge rolls over a real lip,
// the lower half tapers into flutes and a thick, faceted glass foot.
function tumbler(){
  const profile=[[0,-82],[59,-82],[63,-81],[65,-78],[66,-69],[66.6,-65],[67,-62],
    [69,-41],[71,-21],[73,-2],[74,2],[76,8],[76.5,14],
    [81,67],[82,75],[82.4,78],[82,80],[80,81],[78,80],[77,78],[76,68],[75,67],[0,67]]
  const g=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),96)
  const p=g.attributes.position
  for(let j=0;j<p.count;j++){
    const x=p.getX(j),y=p.getY(j),z=p.getZ(j)
    const a=Math.atan2(x,z)
    const groove=min(1,max(0,(y+80)/10),max(0,(11-y)/18))
    const f=1-.043*groove*(.5+.5*cos(16*a))**2
    p.setXYZ(j,x*f,y,z*f)
  }
  g.computeVertexNormals()
  return g
}
const vertexShader=`
varying vec3 local,traits;
varying vec3 n;
void main(){
  local=position;
  n=normal;
  traits=instanceColor;
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`
const fragmentShader=`
varying vec3 local,traits,n;
uniform sampler2D crown;
float spot(float x,float pos,float w){
  return 1.-smoothstep(0.,w,abs(x-pos));
}
void main(){
  float k=traits.x;
  float y=local.y;
  vec3 norm=normalize(n);
  vec2 h=normalize(local.xz+vec2(.001));
  vec3 honey=vec3(1.,.82,.53), sky=vec3(.84,.94,1.);
  vec3 wine=k<.5?vec3(.66,.03,.11):k<1.5?vec3(.96,.64,.086):vec3(.74,.25,.019);
  vec3 light=k<.5?vec3(1.,.23,.09):k<1.5?vec3(1.,.99,.49):vec3(1.,.67,.06);
  if(k>2.5){wine=vec3(.34,.085,.075);light=vec3(.77,.24,.11);}
  float r=length(local.xz);
  vec3 col;
  if(y>66.&&y<67.5&&r<75.6){
    vec2 uv=local.xz/158.+.5;
    uv.x=(uv.x+k)/5.;
    col=texture2D(crown,uv).rgb;
    float lens=spot(uv.y+.2*local.x/80.,.72,.12);
    col+=lens*.1*sky+.025*light;
  }else{
    // Bright cores are transmitted candlelight. Skylight and a mullioned
    // window reflect across each glass as it moves over the counter.
    float angle=atan(norm.x,norm.z)+.28*traits.y;
    float channel=sin(16.*atan(h.x,h.y));
    float front=max(0.,h.y);
    float flutes=1.-smoothstep(-18.,-2.,y);
    float glow=clamp(.27-.005*y+.19*h.x+.31*front-.16*channel*flutes,.0,1.);
    col=mix(wine,light,glow*glow);
    col*=.52+.4*front+.1*(-norm.x)+.11*channel*flutes;
    col+=light*.26*spot(y,-52.,15.);
    float bubbles=fract(sin(dot(floor(vec2(local.x*.56,y*.51)),vec2(4.521,46.63)))*2382.19);
    if(bubbles>.991)col+=.44*honey;
    float glint=spot(angle,-.8,.27)*.44+spot(angle,-.65,.05)*.72;
    float sash=spot(angle,-.96,.07)*.82+spot(angle,-.1,.069)*.21;
    float brass=spot(angle,.96,.19)*.39+spot(angle,1.18,.044)*.77;
    float fresnel=pow(1.-max(0.,dot(norm,vec3(.0,.68,.73))),3.);
    if(y< -62.){
      float line=spot(y,-77.,3.)+spot(y,-66.,4.);
      col=mix(vec3(.15,.076,.05),honey,.14+line*(.3+.36*channel));
      col+=light*.19*front;
    }
    if(y>65.){
      float edge=norm.y;
      float tint=clamp(.33+edge*.33-.15*h.x+spot(y,80.4,1.6)*.61,0.,1.);
      vec3 rim=mix(vec3(.29,.17,.1),vec3(1.,.97,.81),tint);
      rim+=sky*(spot(h.x,-.71,.25)+spot(h.x,.66,.19))*.42;
      col=mix(col,rim,.27+.68*smoothstep(72.,80.,y));
    }
    if((k<.5||k>2.5)&&abs(local.x)<23.&&abs(y-30.)<30.&&h.y>.9){
      vec2 stamp=vec2(.9+local.x/230.,.5+(y-30.)/62.);
      col=mix(col,vec3(1.,.97,.85),.78*texture2D(crown,stamp).a);
    }
    col+=sky*(sash+glint)*(.55+.22*cos(y*.04))*(1.-.77*spot(y,38.,4.));
    col+=honey*(brass+.31*fresnel);
  }
  gl_FragColor=vec4(col*traits.z,1.);
}`
// Matching stage-space quads for the target rings, sliding shadows and guide.
function stamps(){
  const c=paper(6*344,344)
  for(let i=0;i<4;i++)c.drawImage(shadow(i),344*(i===3?5:i)+2,2)
  c.drawImage(halo(),344*3+12,12)
  pool(c,344*4+172,172,13,'#fff4af','#ffd570','#fcba49a1','#ffc04800')
  return c.canvas
}
function flat(c,deck,foam,atlas){
  const glass=hues.map((_,i)=>flatGlass(i,foam))
  return {
    refresh(){},dispose(){},
    draw(w,h,items,decals){
      if(c.canvas.width!==w||c.canvas.height!==h){c.canvas.width=w;c.canvas.height=h}
      c.setTransform(w/W,0,0,w/W,0,0)
      c.drawImage(deck,0,0,W,W*h/w)
      for(const {frame,x,y,sx,sy} of decals)c.drawImage(atlas,frame*344,0,344,344,x-172*sx,y-172*sy,344*sx,344*sy)
      for(const {beer,x,y,size} of items)c.drawImage(glass[beer],x-130*size,y-140*size,260*size,280*size)
    }
  }
}
function volume(renderer,deck,foam,atlas){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(0,W,0,-H,1,2000)
  camera.position.z=1200
  const back=new T.CanvasTexture(deck),surface=new T.CanvasTexture(foam),ink=new T.CanvasTexture(atlas)
  back.colorSpace=T.SRGBColorSpace;ink.colorSpace=T.SRGBColorSpace
  const table=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:back}))
  table.position.z=-300;table.renderOrder=-3
  const detail=new T.InstancedMesh(new T.PlaneGeometry(344,344),new T.ShaderMaterial({
    depthWrite:false,transparent:true,uniforms:{paint:{value:ink}},
    vertexShader:`varying vec2 coord; void main(){
      coord=vec2((uv.x+instanceColor.x)/6.,uv.y);
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,fragmentShader:`uniform sampler2D paint; varying vec2 coord; void main(){
      gl_FragColor=texture2D(paint,coord);
      #include <colorspace_fragment>
    }`
  }),32)
  const glass=new T.InstancedMesh(tumbler(),new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:{crown:{value:surface}}}),6)
  for(const mesh of [glass,detail]){
    mesh.frustumCulled=false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  }
  scene.add(table,detail,glass)
  const m=new T.Matrix4(),turn=new T.Matrix4().makeRotationX(tilt),tint=new T.Color()
  return {
    refresh(){back.needsUpdate=true},
    draw(w,h,items,decals){
      if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false)
      const vh=W*h/w
      if(camera.bottom!==-vh){camera.bottom=-vh;camera.updateProjectionMatrix()}
      table.scale.set(W,vh,1);table.position.set(W/2,-vh/2,-300)
      detail.count=0
      for(const {frame,x,y,sx,sy} of decals){
        m.makeScale(sx,sy,1);m.setPosition(x,-y,-180)
        detail.setMatrixAt(detail.count,m)
        detail.setColorAt(detail.count++,tint.setRGB(frame,0,0))
      }
      glass.count=0
      for(const {beer,x,y,size,active} of items){
        m.makeScale(size,size,size).multiply(turn)
        m.setPosition(x,-y,active?350:0)
        glass.setMatrixAt(glass.count,m)
        glass.setColorAt(glass.count++,tint.setRGB(beer,x/W-.5,active?1.1:1))
      }
      for(const mesh of [detail,glass]){
        mesh.visible=mesh.count>0
        mesh.instanceMatrix.needsUpdate=true
        if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
      }
      renderer.render(scene,camera)
    },
    dispose(){
      for(const o of [table,detail,glass]){o.geometry.dispose();o.material.dispose();if(o.isInstancedMesh)o.dispose()}
      for(const m of [back,surface,ink])m.dispose()
      renderer.dispose();renderer.forceContextLoss()
    }
  }
}
export function innStage(canvas){
  const bg=paper(W,H),deck=paper(W,H),mats=[0,1,2].map(mat)
  const glass=crown(),atlas=stamps(),wood=new Image()
  const options={alpha:false,antialias:true,powerPreference:'low-power'}
  let renderer,last,layout,dead=false
  try{
    const context=canvas.getContext('webgl2',options)
    if(context)renderer=new T.WebGLRenderer({canvas,context,...options})
  }catch{}
  const stage=renderer?volume(renderer,deck.canvas,glass,atlas):
    flat(canvas.getContext('2d'),deck.canvas,glass,atlas)
  function update(state){
    if(dead)return
    last=state
    const cw=canvas.clientWidth,ch=canvas.clientHeight
    if(!cw||!ch)return
    const dpr=min(1.6,devicePixelRatio||1,1050/cw,784/ch)
    const w=Math.round(cw*dpr),h=Math.round(ch*dpr),height=W*h/w
    const {stock,seats,selected=-1,focus=-1,drag,slide,swap,copper=false}=state
    const s=min(1.2,.00155*height)
    const key=w+'-'+h+'-'+seats.map(x=>x===-1?0:1).join('')
    if(layout!==key){
      service(deck,bg.canvas,mats,seats,s,s*H/height)
      stage.refresh();layout=key
    }
    const items=[],decals=[]
    function mark(frame,x,y,sx=s,sy=sx){decals.push({frame,x,y,sx,sy})}
    function add(i,x,y,size,active=false){
      if(!(i>=0&&i<=2))return
      const beer=i===0&&copper?3:i
      mark(beer===3?5:beer,x,y+size*51,size)
      items.push({beer,x,y,size,active})
    }
    const moving=slide||drag,target=moving?.target??focus
    // Ease out to leave crossing room when both end glasses have to
    // squeeze through between the middle guest and the house stock.
    const outer=swap&&Math.abs(swap.a-swap.b)===2&&seats[1]!=null&&seats[1]!==-1
    const scale=outer?s*(1-.105*sin(PI*swap.t)):s
    const lane=i=>W*(i+.5)/3
    const clamp=(v,low,high)=>min(high,max(low,v))
    const handX=v=>clamp(v*W,81*s,W-81*s)
    const handY=v=>clamp(v*height,111*s,height-104*s)
    for(let i=0;i<3;i++){
      const x=lane(i)
      if(seats[i]===null){
        if(i===target)mark(3,x,height*.2,s,s*sy)
      }else if(seats[i]!==-1&&i!==swap?.a&&i!==swap?.b)add(seats[i],x,height*.2,.916*scale)
      if(stock[i]>0&&moving?.beer!==i){
        if(selected===i&&!moving)mark(3,x,height*.77+s*42,s,s*sy)
        add(i,x,height*.77,scale)
      }
    }
    if(swap){
      const {a,b,t}=swap,dx=lane(b)-lane(a),arc=sin(PI*t)
      const size=scale*(.916-.082*arc)
      if(outer){
        // For the two end seats, the first glass takes the long curve in
        // front of the centre guest. The other follows as it clears.
        const early=min(1,t/.585),late=max(0,(t-.51)/.49)
        const ax=.5-.5*cos(PI*early),ay=.2+.288*sin(PI*(t**.71))
        const bx=1-.154*min(1,t/.51)**2-.846*(.5-.5*cos(PI*late))
        const by=.2-.019*arc+.298*sin(PI*late)
        add(seats[b],lane(a)+dx*bx,height*by,size,true)
        add(seats[a],lane(a)+dx*ax,height*ay,size,true)
      }else{
        add(seats[b],lane(b)-dx*t,height*(.2-.025*arc),size,true)
        add(seats[a],lane(a)+dx*t,height*(.2+.30*arc),size,true)
      }
    }else if(slide){
      const {beer,fromX,fromY,t}=slide
      const x=handX(fromX),y=handY(fromY)
      add(beer,x+(lane(target)-x)*t,y+(height*.2-y)*t,s*(1.03-.114*t),true)
    }else if(drag){
      const x=handX(drag.x),y=handY(drag.y)
      if(target>=0){
        const dx=lane(target)-x,dy=height*.2-y
        const count=min(19,Math.floor(Math.hypot(dx,dy)/(s*33)))
        for(let i=2;i<count;i++)mark(4,x+dx*i/count,y+dy*i/count,.65*s)
      }
      add(drag.beer,x,y,s*1.03,true)
    }
    stage.draw(w,h,items,decals)
  }
  const repaint=()=>{if(last&&!dead)update(last)}
  canvas.addEventListener('webglcontextrestored',repaint)
  table(bg,wood)
  wood.onload=()=>{if(!dead){table(bg,wood);layout=null;repaint()}}
  const path='materials/rough_wood.jpg'
  wood.src=window.CELLAR_ASSETS?.[path]||path
  return {update,dispose(){
    if(dead)return
    dead=true;wood.onload=null
    canvas.removeEventListener('webglcontextrestored',repaint)
    stage.dispose()
  }}
}
