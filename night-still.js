// The private bench is independent of the walk camera. It only renders while
// a sample, viewing angle, size or light changes. No background render loop.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {sampleCock,tastingSet,restingGlass} from './drawtap.js'
import {orchardStill,orchardFlat} from './orchard-still.js'
import {paintSign} from './chalk-sign.js'

const pi=Math.PI, clamp=T.MathUtils.clamp
const n=id=>String(id).padStart(2,'0')
const redFruit=fruit=>fruit==='Sour cherries'||fruit==='Wild raspberries'
const sampleScale=.0134
// The stream and both glasses use the same absorbance for each red fruit.
export function stain(pigment,fruit,profile,fraction=redFruit(fruit)?1:0){
  if(!fraction)return
  const red=fruit==='Wild raspberries'?.83:1
  const {x,y,z}=pigment
  pigment.set(.15+.055*red,.73+1.4*red,1.87-.36*red)
  // In a flight of two cherry beers, even a change of oak can be visible.
  // Keep the difference subtle, from translucent ruby to deeper garnet.
  if(profile){
    const berry=((profile[2]??65)-65)/100,toast=((profile[3]??30)-30)/100
    pigment.x+=clamp(.6*toast+.3*berry,-.094,.205)
    pigment.y+=clamp(1.4*berry+.3*toast,-.6,.35)
    pigment.z+=clamp(.9*toast-.2*berry,-.24,.68)
  }
  // The trial glass takes on colour as each red pour joins the gold.
  if(fraction<1){
    pigment.x=x+(pigment.x-x)*fraction
    pigment.y=y+(pigment.y-y)*fraction
    pigment.z=z+(pigment.z-z)*fraction
  }
}
const turn=(pairs,steps=48)=>new T.LatheGeometry(pairs.map(v=>new T.Vector2(...v)),steps)
function add(parent,geo,mat,x=0,y=0,z=0){
  const obj=new T.Mesh(geo,mat)
  obj.position.set(x,y,z)
  parent.add(obj)
  return obj
}
function panel(w,h=w){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d')
}
function paper(texture){
  const map=new T.CanvasTexture(texture.canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=2
  return map
}
function gradient(c,x,y,r,steps){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  for(const [at,tint] of steps)g.addColorStop(at,tint)
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function chalk(c,atlas,{id,stage,mark}){
  c.save()
  c.fillStyle='#764529';c.fillRect(0,0,512,512)
  if(atlas?.width){
    const i=id-1
    c.drawImage(atlas,i%3*512,Math.floor(i/3)*512,512,512,0,0,512,512)
  }
  gradient(c,256,256,223,[[0,'#2e1d0900'],[.81,'#18090306'],[1,'#140701af']])
  // Stained wood and a small burn left under the brass collar.
  gradient(c,310,338,71,[[0,'#130804fd'],[.65,'#1f090677'],[1,'#190a0500']])
  c.save()
  c.translate(232,221)
  c.rotate(-.065)
  c.textAlign='center';c.lineCap='round'
  c.fillStyle='#fff7df';c.shadowColor='#180b04';c.shadowBlur=8
  c.font='500 148px Caveat,serif'
  c.fillText(n(id),0,0,190)
  c.beginPath();c.moveTo(-76,14);c.quadraticCurveTo(-8,6,83,14)
  c.strokeStyle='#ffe6bc';c.lineWidth=4;c.stroke()
  c.font='500 42px Caveat,serif'
  c.fillText('De Smet',0,-102,163)
  c.restore()
  if(mark){
    c.save()
    c.translate(-16,39)
    paintSign(c,mark)
    c.restore()
  }
  c.lineWidth=5;c.lineCap='round'
  for(let i=0;i<3;i++){
    c.strokeStyle=i<stage?'#ffedc6':'#412415ab'
    c.beginPath();c.moveTo(138+16*i,323);c.lineTo(149+16*i,290);c.stroke()
  }
  c.restore()
}
function imprint(c,{id,label}){
  const ink='#321d16',centred=String(label||'De Smet').trim()||'De Smet'
  c.save()
  c.fillStyle='#eccb8e';c.fillRect(0,0,384,384)
  gradient(c,180,163,220,[[0,'#fff5d6'],[1,'#f1d69d55']])
  c.lineWidth=6;c.strokeStyle=ink;c.strokeRect(11,11,362,362)
  c.lineWidth=2;c.strokeStyle='#884329';c.strokeRect(20,20,344,344)
  for(let i=0;i<6000;i++){
    c.fillStyle=i%5?'#57220718':'#fffff736'
    c.fillRect(i*377.873%384,i*i*21.546%384,1+i%4,1)
  }
  c.textAlign='center';c.fillStyle=ink
  c.font='bold 38px "EB Garamond",Georgia,serif'
  c.fillText('DE SMET',192,79,269)
  c.font='bold 46px Georgia,serif';c.fillText('✦',192,124)
  c.fillRect(49,102,98,2);c.fillRect(237,102,98,2)
  c.fillStyle='#731f12'
  c.font='600 79px Caveat,serif'
  if(centred.length>10){
    const middle=Math.ceil(centred.length/2),word=centred.lastIndexOf(' ',middle+3)
    const cut=word>middle-4?word:middle
    c.fillText(centred.slice(0,cut),192,183,303)
    c.fillText(centred.slice(cut).trim(),192,241,303)
  }else c.fillText(centred,192,208,303)
  c.fillStyle=ink
  c.fillRect(58,264,268,3)
  c.font='500 48px "EB Garamond",Georgia,serif'
  c.fillText('N° '+n(id),192,326)
  c.restore()
}
function contactTexture(){
  const c=panel(128)
  gradient(c,64,64,64,[[0,'#0e0503fa'],[.45,'#120604de'],[.74,'#1008064e'],[1,'#13080500']])
  return paper(c)
}
function shadow(parent,map,x,z,w,d,opacity=1){
  const mat=new T.MeshBasicMaterial({map,transparent:true,opacity,depthWrite:false})
  const obj=add(parent,new T.PlaneGeometry(w,d).rotateX(-pi/2),mat,x,.002,z)
  obj.renderOrder=-1
}
const alder=(color,map)=>new T.MeshPhongMaterial({color,map,bumpMap:map,bumpScale:.009,specular:0x25160f,shininess:10})
function table(scene,wood){
  const boards=[]
  for(let i=-3;i<=3;i++){
    const z=i*.42
    const plank=new RoundedBoxGeometry(6,.126,.418,1,.006)
    const {uv,position:p}=plank.attributes
    for(let j=0;j<uv.count;j++){
      uv.setXY(j,p.getZ(j)*.46+z*.42-p.getY(j)*.46,p.getX(j)*.49+.38*i)
    }
    boards.push(plank.translate(0,-.063,z))
  }
  return add(scene,mergeGeometries(boards),alder(0xc48d62,wood))
}
function keg(parent,front,wood,shade){
  const h=.72
  const head=turn([[.498,.023],[.492,.044],[.482,.045],[.436,.046],[.423,.027],[.414,0],[.392,0],[0,0]],72).rotateX(pi/2)
  const {uv,position:p}=head.attributes
  for(let j=0;j<uv.count;j++)uv.setXY(j,.5+p.getX(j),.5+p.getY(j))
  add(parent,head,alder(0xffe2c8,front),0,h,.534)
  const r=z=>.549-.176*z*z
  const staves=turn(Array.from({length:17},(_,i)=>{
    const z=(i-8)*.071
    return [r(z),z]
  }),64).rotateX(pi/2)
  const sideUV=staves.attributes.uv
  for(let i=0;i<sideUV.count;i++)sideUV.setXY(i,sideUV.getX(i)*2.2,sideUV.getY(i)*.75)
  add(parent,staves,alder(0xf8bf87,wood),0,h,0)
  const strips=[]
  for(let i=0;i<32;i++){
    const a=2*pi*i/32
    const profile=Array.from({length:17},(_,j)=>{
      const z=(j-8)*.071
      return new T.Vector2(r(z)+.0016,z)
    })
    strips.push(new T.LatheGeometry(profile,1,a,.0087).rotateX(pi/2))
  }
  add(parent,mergeGeometries(strips),new T.MeshBasicMaterial({color:0x27140d}),0,h)
  const iron=new T.MeshPhongMaterial({color:0x6f6763,map:wood,bumpMap:wood,bumpScale:.004,specular:0x89807a,shininess:20})
  const bands=[]
  for(const z of [-.53,-.34,-.16,.16,.34,.53]){
    const d=Math.abs(z)>.5?.041:.026
    const a=z-d,b=z+d,ra=r(a),rb=r(b)
    const band=turn([[ra-.004,a],[ra+.008,a],[ra+.012,a+.005],[rb+.012,b-.005],[rb+.008,b],[rb-.004,b]],64).rotateX(pi/2)
    const uv=band.attributes.uv
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*4,uv.getY(i)*.14+z)
    bands.push(band)
    const angle=-1.1+z*.59
    for(const t of [angle,angle-.087]){
      bands.push(new T.CylinderGeometry(.009,.015,.013,8)
        .rotateZ(t+pi).translate((r(z)+.017)*Math.sin(t),-(r(z)+.017)*Math.cos(t),z))
    }
  }
  add(parent,mergeGeometries(bands),iron,0,h)
  const wedges=[],bolts=[]
  for(const z of [-.38,.38]){
    wedges.push(new RoundedBoxGeometry(1.09,.147,.154,1,.008).translate(0,.074,z))
    for(const s of [-1,1]){
      wedges.push(new RoundedBoxGeometry(.313,.173,.145,1,.009)
        .rotateZ(s*.53).translate(s*.368,.212,z))
      bolts.push(new T.CylinderGeometry(.025,.023,.038,8).rotateX(pi/2).translate(.431*s,.075,z+.083))
    }
    shadow(parent,shade,0,z,1.73,.36)
  }
  const stand=alder(0xb98259,wood)
  add(parent,mergeGeometries(wedges),stand)
  add(parent,mergeGeometries(bolts),iron)
  add(parent,new T.CylinderGeometry(.048,.055,.047,24),stand,0,h+.557,-.06)
  shadow(parent,shade,0,.05,2.03,1.94,.84)
  // Reuse the etched tasting glass, stream and bevelled spigot, with the
  // included tasting board resting flush on the table in this small scale.
  const tap=sampleCock(0,0)
  const size=sampleScale
  tap.scale.setScalar(size)
  tap.position.set(.106,34.7*size,.534+16.7*size)
  parent.add(tap)
  shadow(parent,shade,tap.position.x,tap.position.z,.90,.66)
  const sample=tastingSet(tap,wood)
  const lens=new T.Vector3(),target=new T.Vector3()
  function pour({fill,pouring,profile,fruit,twin,trial},aspect){
    sample.set({level:fill,flow:Number(pouring)||0,top:.1,bottom:.8,fruit:profile?.[2],oak:profile?.[3]},aspect)
    stain(sample.hue,fruit,twin&&profile,trial?.red)
    sample.camera(lens,target)
  }
  return {pour,spout:tap.position}
}
function referenceGlass(wood,shade){
  const tray=new T.Group(),stand=new T.Group()
  stand.scale.setScalar(sampleScale)
  stand.position.y=34.7*sampleScale
  tray.add(stand)
  shadow(tray,shade,0,0,.9,.66)
  const {setLiquid,uniforms}=restingGlass(stand,wood)
  return {tray,serve({profile,fruit}){
    setLiquid(.87,profile?.[2],profile?.[3])
    stain(uniforms.hue.value,fruit,profile)
  }}
}
// Leave the tasting boards clear. A cork and a token rest on the next
// plank, fixed relative to the glasses even as the cask is turned.
function markerX(side,player,together){
  return (side==='old'?-.29:.29)+(together?(player?.113:-.113):0)
}
function predictionPieces(scene,shade){
  const cork=new T.Group(),coin=new T.Group()
  scene.add(cork,coin)
  shadow(cork,shade,0,0,.205,.31)
  shadow(coin,shade,0,0,.312,.31)
  const stopper=new T.Group()
  cork.add(stopper)
  stopper.position.y=.058
  stopper.rotation.x=pi/2-.102
  cork.rotation.y=-.83
  const grain=panel(128)
  grain.fillStyle='#e2af70';grain.fillRect(0,0,128,128)
  for(let i=0;i<980;i++){
    grain.fillStyle=i%4?'#5a25054d':'#fff7d275'
    grain.fillRect(i*57.734%128,i*i*71.643%128,1+i%6,1+i%2)
  }
  for(const at of [18,22,96]){grain.fillStyle='#4c2309ad';grain.fillRect(0,at,128,2)}
  add(stopper,turn([[0,-.104],[.043,-.104],[.048,-.099],[.048,-.008],[.057,.014],[.057,.048],[0,.048]],24),
    alder(0xffe1bd,paper(grain)))
  const wax=turn([[.052,.014],[.06,.02],[.064,.031],[.065,.075],[.059,.085],[.05,.086],[.045,.081],[.037,.082],[.035,.086],[.03,.086],[.028,.08],[0,.08]],32)
  const p=wax.attributes.position
  for(let i=0;i<p.count;i++){
    const a=Math.atan2(p.getX(i),p.getZ(i))
    if(p.getY(i)<.033)p.setY(i,p.getY(i)-.026*Math.max(0,Math.sin(a*5+1))**8)
  }
  wax.computeVertexNormals()
  add(stopper,wax,new T.MeshPhongMaterial({color:0xba180e,specular:0xb16642,shininess:27}))

  const coinage=turn([[0,0],[.09,0],[.096,.006],[.096,.023],[.092,.028],[.086,.028],
    [.082,.023],[.075,.023],[.073,.026],[.069,.026],[.067,.023],[.034,.023],[.03,.03],[.027,.03],[.023,.022],[0,.022]],48)
  // Darken the recessed places where a brass token would lose its polish.
  const vertices=coinage.attributes.position,colors=[]
  for(let i=0;i<vertices.count;i++){
    const y=vertices.getY(i),r=Math.hypot(vertices.getX(i),vertices.getZ(i))
    const ridges=r>.095&&i%2
    const patina=ridges?.48:y>.025?1:r<.027?.27:r>.074?.39:.76
    colors.push(patina,patina**1.5,patina*patina)
  }
  coinage.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  add(coin,coinage,new T.MeshPhongMaterial({color:0xf8bb42,vertexColors:true,specular:0xffe28f,shininess:17}))
  return wager=>{
    const together=wager?.player===wager?.guest
    cork.visible=!!wager?.guest
    coin.visible=!!wager?.player
    if(cork.visible)cork.position.set(markerX(wager.guest,false,together),0,1.207)
    if(coin.visible)coin.position.set(markerX(wager.player,true,together),0,1.207)
  }
}
// The six brass sockets share one strip of numbered enamel. Sliding a token
// into place changes only the UVs, even while a pour is being animated.
function enamel(c,id){
  c.save()
  c.beginPath();c.arc(0,0,64,0,pi*2);c.clip()
  gradient(c,-8,-17,88,id?[[0,'#fff6cf'],[.68,'#ecd3a3'],[1,'#af7a48']]:
    [[0,'#0e0602'],[.73,'#25130a'],[1,'#805136']])
  if(id){
    c.lineWidth=2.5;c.strokeStyle='#885427'
    c.beginPath();c.arc(0,0,57,0,pi*2);c.stroke()
    c.textAlign='center';c.fillStyle='#341409'
    c.font='bold 114px Georgia,serif'
    c.fillText(id,0,38)
  }
  c.restore()
}
function pourTokens(scene,shade,wood){
  const tray=new T.Group(),rack=new T.Group()
  scene.add(tray);tray.add(rack)
  rack.position.set(0,.078,1.344)
  rack.rotation.x=-.82
  shadow(tray,shade,0,1.378,1.65,.46)
  const baseboard=new RoundedBoxGeometry(1.153,.024,.197,1,.007).translate(0,.012,1.36)
  const face=new RoundedBoxGeometry(1.127,.2,.04,1,.009).rotateX(rack.rotation.x).translate(0,rack.position.y,rack.position.z)
  add(tray,mergeGeometries([baseboard,face]),alder(0xf7cb94,wood))
  const strip=panel(1024,128),rings=[],faces=[]
  for(let i=0;i<=6;i++){
    strip.save();strip.translate(64+i*128,64);enamel(strip,i);strip.restore()
  }
  const brass=turn([[.085,0],[.085,.004],[.081,.011],[.077,.011],[.074,.008],[.074,0]],32).rotateX(pi/2)
  const disk=new T.CircleGeometry(.075,32)
  for(let i=0;i<6;i++){
    const x=(i-2.5)*.181
    rings.push(brass.clone().translate(x,0,.019))
    faces.push(disk.clone().translate(x,0,.025))
  }
  add(rack,mergeGeometries(rings),new T.MeshPhongMaterial({color:0xc38943,specular:0xffd68d,shininess:21}))
  const caps=mergeGeometries(faces)
  add(rack,caps,new T.MeshBasicMaterial({map:paper(strip)}))
  const {uv}=caps.attributes,base=disk.attributes.uv,previous=[]
  return trial=>{
    tray.visible=!!trial
    if(!trial)return
    for(let i=0;i<6;i++){
      const id=trial.ids[i]||0
      if(previous[i]===id)continue
      previous[i]=id
      for(let j=0;j<base.count;j++)uv.setX(i*base.count+j,(id+base.getX(j))/8)
      uv.needsUpdate=true
    }
  }
}
function taper(scene,shade){
  const parent=new T.Group()
  scene.add(parent)
  const brass=new T.MeshPhongMaterial({color:0xb2713b,specular:0xffd07d,shininess:29})
  add(parent,turn([[.001,.001],[.156,.001],[.153,.021],[.137,.027],[.12,.022],[.068,.055],[.073,.074],
    [.04,.087],[.04,.15],[.061,.18],[.066,.20],[.114,.223],[.12,.235],[.109,.226],[.076,.226],[.07,.261],[0,.261]]),brass)
  const loop=new T.TorusGeometry(.061,.012,8,32)
  add(parent,loop,brass,.113,.091)
  const wax=new T.MeshPhongMaterial({color:0xffedbc,specular:0x664b31,emissive:0x542305,shininess:12})
  add(parent,turn([[.062,.252],[.063,.46],[.061,.554],[.055,.585],[.049,.587],[.041,.57],[.008,.567],[.001,.567]]),wax)
  const drops=[]
  for(const [a,d] of [[.36,.108],[.57,.067],[-1.3,.143],[-.73,.032]]){
    drops.push(new T.SphereGeometry(.011,9,10).scale(1,d*48,1)
      .translate(.061*Math.sin(a),.565-.43*d,.061*Math.cos(a)))
  }
  add(parent,mergeGeometries(drops),wax)
  add(parent,new T.CylinderGeometry(.004,.006,.038,12),new T.MeshBasicMaterial({color:0x512007}),0,.581)
  const flame=turn([[0,.583],[.021,.603],[.022,.629],[.018,.65],[.008,.68],[0,.712]],16)
  const p=flame.attributes.position
  for(let i=0;i<p.count;i++)p.setX(i,p.getX(i)+.018*Math.pow((p.getY(i)-.58)*7.5,2))
  add(parent,flame,new T.MeshBasicMaterial({color:0xfff5cd}))
  const c=panel(128)
  gradient(c,64,64,64,[[0,'#fff8cedd'],[.061,'#ffc458aa'],[.2,'#ff972648'],[.56,'#ff992314'],[1,'#e36a1400']])
  const glow=new T.Sprite(new T.SpriteMaterial({map:paper(c),depthWrite:false,transparent:true}))
  glow.position.set(0,.637,.037)
  glow.scale.set(.88,.94,1)
  parent.add(glow)
  const light=new T.PointLight(0xffad56,1,2.52,1.76)
  light.position.set(0,.644,.055);parent.add(light)
  shadow(parent,shade,0,0,.54,.49)
  return {parent,light,glow}
}
function prize(scene,label,shade){
  const parent=new T.Group()
  scene.add(parent)
  parent.position.set(.747,0,.766)
  parent.rotation.y=-.15
  const glass=turn([[0,.002],[.145,.002],[.168,.008],[.181,.023],[.182,.044],[.18,.066],
    [.178,.535],[.173,.576],[.152,.611],[.101,.677],[.076,.725],[.062,.771],
    [.05,.946],[.055,.957],[.059,.978],[.055,.991],[0,.991]],64)
  // A reflected bank of tall windows on dark, thick bottle glass. Calculated
  // in view space to let the highlights travel under the turn of the label.
  const glaze=new T.ShaderMaterial({
    vertexShader:`
      varying vec3 N,V;
      varying float y;
      void main() {
        vec4 p=modelViewMatrix*vec4(position,1.);
        N=normalMatrix*normal;V=-p.xyz;y=position.y;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec3 N,V;
      varying float y;
      float band(float d,float w){return w*w/(w*w+d*d);}
      void main(){
        vec3 n=normalize(N),v=normalize(V);
        float x=n.x, edge=pow(1.-clamp(dot(n,v),0.,1.),3.);
        float window=.68*band(x+.68,.048)+.22*band(x+.49,.08)+.28*band(x+.86,.04);
        window*=.32+.68*smoothstep(0.,.023,abs(y-.51));
        float glow=band(x-.81,.05)+.31*band(x-.66,.048);
        vec3 wall=vec3(.065,.087,.054)+vec3(.048,.096,.01)*edge;
        wall+=vec3(.7,.83,.93)*window+vec3(.95,.63,.27)*glow;
        wall+=vec3(.94,.82,.69)*(.56*band(n.y-.72,.087)*band(x-.12,.38)+.27*band(y-.034,.009));
        gl_FragColor=vec4(wall,1.);
      }`
  })
  add(parent,glass,glaze)
  const wrap=new T.CylinderGeometry(.182,.182,.371,48,1,true,-1.2,2.4)
  const slip=add(parent,wrap,new T.MeshPhongMaterial({map:label,specular:0x100903,shininess:7}),0,.286)
  const foil=new T.MeshPhongMaterial({color:0x902517,specular:0xb67948,shininess:22})
  add(parent,turn([[.001,.811],[.063,.811],[.065,.818],[.057,.922],[.056,.943],[.066,.957],[.069,.986],
    [.058,.996],[.057,1.02],[.05,1.04],[0,1.04]]),foil)
  const brass=new T.MeshPhongMaterial({color:0xe4b057,specular:0xffd690,shininess:29})
  const rings=[[.064,.823],[.063,.839],[.061,.938],[.069,.976],[.057,1.017]]
    .map(([r,y])=>new T.TorusGeometry(r,.003,6,32).rotateX(pi/2).translate(0,y,0))
  add(parent,mergeGeometries(rings),brass)
  shadow(parent,shade,0,0,.641,.59)
  return {bottle:parent,slip}
}
function stage(front,label,redraw){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(18,1,.1,14)
  const ambient=new T.HemisphereLight(0xffefd4,0x82472e,.77)
  const key=new T.DirectionalLight(0xffdfbc,1.48)
  const rim=new T.DirectionalLight(0xbdd8ff,1.46)
  key.position.set(2,3,2.71)
  rim.position.set(-2,1.65,-.84)
  const wood=new T.TextureLoader().load('materials/rough_wood.jpg',redraw)
  wood.colorSpace=T.SRGBColorSpace
  wood.wrapS=wood.wrapT=T.RepeatWrapping
  wood.anisotropy=2
  const rack=new T.Group()
  scene.add(ambient,key,rim,rack)
  const bench=table(scene,wood)
  const shade=contactTexture()
  const {pour,spout}=keg(rack,front,wood,shade)
  const light=taper(scene,shade)
  const {bottle,slip}=prize(scene,label,shade)
  let reference,paired,pieces,marked,tokens,fruit
  function frame(){
    if(paired){
      const trial=marked==='trial',orchard=marked==='orchard'
      camera.position.set(0,marked?1.72:1.14,3.95)
      // Keep the cask number above the tap visible behind the tokens.
      camera.lookAt(0,orchard?.4:trial?.34:marked?.29:.422,.83)
      camera.fov=360/pi*Math.atan(Math.max(orchard?1.42:trial?1.31:marked?1.185:1.09,1.32/camera.aspect)/(2*3.21))
    }else{
      camera.position.set(.04,1.508,5.44)
      camera.lookAt(0,.597,.32)
      camera.fov=360/pi*Math.atan(Math.max(1.62,2.35/camera.aspect)/(2*5.21))
    }
    camera.updateProjectionMatrix()
  }
  return {scene,camera,
    fit(w,h){
      camera.aspect=w/h
      frame()
    },
    arrange(state,angle){
      const {daylight,twin,wager,trial,orchard}=state
      // Blind invitations reserve the same foreground until both are shown.
      const showMarkers=orchard?'orchard':trial?'trial':wager?'wager':null
      if(paired!==!!twin||marked!==showMarkers){
        paired=!!twin
        marked=showMarkers
        frame()
        bench.position.z=marked?.42:0
        if(paired&&!reference){
          reference=referenceGlass(wood,shade)
          scene.add(reference.tray)
        }
        if(reference)reference.tray.visible=paired
        slip.position.y=paired?.351:.286
      }
      if(wager&&!pieces)pieces=predictionPieces(scene,shade)
      if(orchard&&!fruit)fruit=orchardStill(scene,shade)
      if(fruit)fruit(orchard)
      if(trial&&!tokens)tokens=pourTokens(scene,shade,wood)
      if(pieces)pieces(trial?null:wager)
      if(tokens)tokens(trial)
      if(paired){
        // Turn the cask about the spout. The two pours stay level and aligned
        // with their captions even after dragging or changing screen shape.
        const yaw=-.12+angle*.18,x=.31,z=.83
        rack.rotation.y=yaw
        rack.position.set(x-spout.x*Math.cos(yaw)-spout.z*Math.sin(yaw),0,z+spout.x*Math.sin(yaw)-spout.z*Math.cos(yaw))
        reference.tray.position.set(-x,0,z)
        reference.tray.rotation.y=-yaw
        reference.serve(twin)
        bottle.position.set(-.534,0,.321)
        bottle.rotation.y=.043+angle*.31
        light.parent.position.set(-.937,0,.52)
      }else{
        rack.rotation.y=.46+angle
        rack.position.set(state.bottle?-.356:-.186,0,0)
        bottle.position.set(.747,0,.766)
        bottle.rotation.y=-.15+angle
        light.parent.position.set(state.bottle?.515:.89,0,state.bottle?-.15:.24)
      }
      bottle.visible=paired||!!state.bottle
      light.light.intensity=daylight?.36:.82
      light.glow.material.opacity=daylight?.66:1
      ambient.intensity=daylight?1.44:.76
      key.color.set(daylight?0xfff0db:0xffce94)
      key.intensity=daylight?1.73:1.17
      rim.intensity=daylight?2.2:1.55
      pour(state,camera.aspect)
    }
  }
}
function flatGlass(c,fruit,fill,pouring=false,red=redFruit(fruit)?1:0){
  c.save()
  c.fillStyle='#fff1dc1f';c.strokeStyle='#f6ddb3';c.lineWidth=.42
  c.beginPath();c.moveTo(-8,10);c.lineTo(-6,29);c.lineTo(6,29);c.lineTo(8,10);c.closePath()
  c.fill();c.stroke()
  c.clip()
  const beer=c.createLinearGradient(-6,0,6,0)
  beer.addColorStop(0,'rgb('+(174+19*red)+','+(96-40*red)+','+(19+12*red)+')')
  beer.addColorStop(1,'rgb('+(246-134*red)+','+(178-153*red)+','+(55-46*red)+')')
  c.fillStyle=beer;c.fillRect(-8,28,16,-16*fill)
  c.fillStyle='#fff1dc6e';c.fillRect(-5,10,.8,19);c.fillRect(4,13,.41,16)
  c.restore()
  if(pouring){
    c.fillStyle=beer;c.fillRect(-.5,5,1,23-16*fill)
  }
}
function flatPieces(c,wager){
  const together=wager.guest===wager.player
  function oval(x,y,w,h,color){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,pi*2);c.fill()
  }
  function locate(side,player){
    c.save();c.translate(markerX(side,player,together)*100,0)
    oval(0,1,12,5,'#090300aa')
  }
  if(wager.guest){
    locate(wager.guest,false)
    c.rotate(-.36)
    c.fillStyle='#d5a261';c.fillRect(-7,-7,14,10)
    c.fillStyle='#a15d32';c.fillRect(-7,0,14,3)
    c.fillStyle='#793b1c';c.fillRect(3,-7,1,10)
    c.fillStyle='#82190f';c.fillRect(-8,-8,5,12)
    oval(-8,-2,4,6,'#ce2f1a');oval(-8,-2,2.5,4.5,'#901407')
    oval(-8,-3,1.8,3.2,'#c72c19')
    c.restore()
  }
  if(!wager.player)return
  locate(wager.player,true)
  oval(0,0,9.6,5.4,'#99570e')
  oval(0,-2,9.6,5.4,'#ffe286');oval(0,-2,8,4.5,'#cc8421')
  oval(0,-2,7,4,'#f8ba37');oval(0,-2,3.1,1.7,'#ffea8a')
  c.restore()
}
function flat(c,w,h,state,head,label){
  // A quiet, inexpensive thumbnail where the 3D context is unavailable.
  const {twin,bottle,wager,trial,orchard}=state
  const marked=twin&&(wager||trial||orchard)
  const size=twin?Math.min(h/(orchard?1.48:marked?1.185:1.09),w/1.32):Math.min(h*.91,w*.64)
  const x=w/2-size*(twin?.3:bottle?.76:.5),y=h*.5-size*(twin?(marked?.755:.707):.5)
  c.clearRect(0,0,w,h)
  c.save()
  c.beginPath();c.arc(x+size*.5,y+size*.5,size*.49,0,pi*2);c.clip()
  c.drawImage(head,x,y,size,size)
  c.restore()
  if(bottle){
    c.drawImage(label,x+size*.975,y+.38*size,size*.48,size*.48)
    return
  }
  c.save();c.translate(x+.61*size,y+.667*size);c.scale(size/100,size/100)
  c.save()
  if(twin){c.beginPath();c.arc(0,0,7,0,pi*2);c.clip()}
  gradient(c,0,0,7,[[0,'#fff4cf'],[.46,'#a57432'],[.82,'#2b1604'],[.94,'#d99d52'],[1,'#140e0a']])
  c.restore()
  const brass=c.createLinearGradient(-2,0,2,0)
  for(const [k,t] of [[0,'#864509'],[.35,'#ffda8c'],[1,'#7e502b']])brass.addColorStop(k,t)
  c.fillStyle=brass;c.fillRect(-2,-8,4,13);c.fillRect(-6,-9,12,2)
  if(twin){
    c.save();c.translate(-80,0)
    const glaze=c.createLinearGradient(-15,0,15,0)
    for(const [k,t] of [[0,'#101312'],[.1,'#63706b'],[.2,'#2e3526'],[.77,'#121006'],[.94,'#ab6931'],[1,'#221607']])glaze.addColorStop(k,t)
    c.fillStyle=glaze;c.beginPath();c.moveTo(-15,31);c.lineTo(-15,-12)
    c.bezierCurveTo(-15,-23,-5,-21,-5,-41);c.lineTo(5,-41)
    c.bezierCurveTo(5,-21,15,-23,15,-12);c.lineTo(15,31);c.fill()
    c.fillStyle='#8b2c1e';c.fillRect(-5,-52,10,15)
    c.fillStyle=brass;c.fillRect(-5,-40,10,1);c.fillRect(-5,-50,10,1)
    c.drawImage(label,-15,-12,30,30)
    c.translate(18,0)
    for(const dx of [0,62]){
      c.fillStyle='#351c11';c.fillRect(dx-26,34,52,11)
      c.fillStyle='#603b22';c.fillRect(dx-26,34,52,7)
    }
    c.scale(1.45,1.35)
    flatGlass(c,twin.fruit,.87)
    c.restore()
    c.scale(1.45,1.35)
  }
  flatGlass(c,state.fruit,state.fill,state.pouring,trial?.red)
  c.restore()
  if(marked){
    c.save();c.translate(w/2,y+1.235*size);c.scale(size/100,size/100)
    if(orchard)orchardFlat(c,orchard)
    else if(trial){
      c.fillStyle='#5b351e';c.fillRect(-56,-10,112,20)
      for(let i=0;i<6;i++){
        c.save();c.translate((i-2.5)*18.1,0)
        c.fillStyle='#c88e46';c.beginPath();c.arc(0,0,8.5,0,pi*2);c.fill()
        c.scale(.117,.117);enamel(c,trial.ids[i]);c.restore()
      }
    }else flatPieces(c,wager)
    c.restore()
  }
}
function release(scene){
  const resources=new Set()
  scene.traverse(obj=>{
    if(obj.geometry&&!obj.isSprite)resources.add(obj.geometry)
    if(obj.material){
      resources.add(obj.material)
      for(const tex of Object.values(obj.material))if(tex?.isTexture)resources.add(tex)
    }
  })
  for(const resource of resources)resource.dispose()
}
export function nightStill(canvas){
  const front=panel(512),label=panel(384)
  const face=paper(front),ink=paper(label)
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
  const renderer=context?new T.WebGLRenderer({canvas,context,alpha:true,antialias:true}):null
  const fallback=renderer?null:canvas.getContext('2d')
  const room=renderer?stage(face,ink,invalidate):null
  const head=new T.ImageLoader().load(window.CELLAR_ASSETS?.['materials/heads.webp']||'materials/heads.webp',refresh)
  let gone=false,scheduled=0,angle=0,grip=null
  let state={id:4,stage:0,fill:0},lastHead,lastLabel
  function paint(){
    scheduled=0
    if(gone||!canvas.clientWidth||!canvas.clientHeight)return
    const ratio=Math.min(2,devicePixelRatio,1160/canvas.clientWidth,780/canvas.clientHeight)
    const w=Math.round(canvas.clientWidth*ratio),h=Math.round(canvas.clientHeight*ratio)
    if(renderer){
      if(canvas.width!==w||canvas.height!==h||room.camera.aspect!==w/h){
        renderer.setSize(w,h,false)
        room.fit(w,h)
      }
      room.arrange(state,angle)
      renderer.render(room.scene,room.camera)
    }else if(fallback){
      if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
      flat(fallback,w,h,state,front.canvas,label.canvas)
    }
  }
  function invalidate(){
    if(!gone&&!scheduled)scheduled=requestAnimationFrame(paint)
  }
  function refresh(){
    if(gone)return
    lastHead=lastLabel=null
    update()
  }
  function update(next){
    if(gone)return
    Object.assign(state,next)
    if(next){
      state.twin=state.bottle?null:next.twin
      state.wager=state.twin?next.wager:null
      state.trial=state.twin?next.trial:null
      state.orchard=state.twin&&!state.trial&&!state.wager?next.orchard:null
    }
    state.id=clamp(Math.floor(+state.id)||4,1,6)
    state.fill=clamp(+state.fill||0,0,1)
    const key=JSON.stringify([state.id,state.stage,state.mark])
    if(key!==lastHead){
      chalk(front,head,state)
      face.needsUpdate=true
      lastHead=key
    }
    const tag=state.twin||state
    const print=tag.id+' '+tag.label
    if(print!==lastLabel){
      imprint(label,tag)
      ink.needsUpdate=true
      lastLabel=print
    }
    invalidate()
  }
  const observer=new ResizeObserver(invalidate)
  observer.observe(canvas)
  const touchAction=canvas.style.touchAction
  if(renderer)canvas.style.touchAction='pan-y'
  function begin(e){
    if(!renderer||!e.isPrimary||e.button!==0)return
    grip={id:e.pointerId,x:e.clientX,angle}
    canvas.setPointerCapture(e.pointerId)
  }
  function turnBench(e){
    if(grip?.id!==e.pointerId)return
    angle=clamp(grip.angle+(e.clientX-grip.x)*1.63/canvas.clientWidth,-.67,.32)
    invalidate()
  }
  function end(e){if(e.pointerId===grip?.id)grip=null}
  const events={pointerdown:begin,pointermove:turnBench,pointerup:end,pointercancel:end,lostpointercapture:end,webglcontextrestored:refresh}
  for(const [key,fn] of Object.entries(events))canvas.addEventListener(key,fn)
  update()
  // Loading the chalk hand can start on the first draw of a cold bench.
  Promise.all([document.fonts.ready,document.fonts.load('500 148px Caveat').catch(()=>{})]).then(refresh)
  return {update,dispose(){
    if(gone)return
    gone=true
    observer.disconnect()
    cancelAnimationFrame(scheduled)
    for(const [key,fn] of Object.entries(events))canvas.removeEventListener(key,fn)
    canvas.style.touchAction=touchAction
    if(renderer){
      release(room.scene)
      renderer.dispose()
      renderer.forceContextLoss()
    }else{face.dispose();ink.dispose()}
  }}
}
