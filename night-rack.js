import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {paintSign} from './chalk-sign.js'

// The clear corner of the elm table in props.js, beside the pewter measure.
// The middle bottle is the newest. The other two sit just behind it.
const places=[[0,.04,-.32,1],[-.18,-.028,-.14,.92],[.18,-.028,-.5,.95]]
const mounted=new WeakMap()
const brass=0xb9955d

function inks(b){
  if([b.fruit,b.vat?.orchard].some(f=>f==='Sour cherries'||f==='Wild raspberries'))return ['#8c202b',0x401616]
  if(b.profile?.[3]>45)return ['#aa501c',0x3b2513]
  return ['#22534b',0x152e1f]
}

// Paper, faded brass, the wax crest and the tray share one small atlas.
function artwork(items){
  const sheet=document.createElement('canvas')
  sheet.width=1024;sheet.height=512
  const c=sheet.getContext('2d')
  c.fillStyle='#fff'
  c.fillRect(0,0,1024,512)
  let seed=1641
  const random=()=> (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296
  const circle=r=>{c.beginPath();c.arc(0,0,r,0,Math.PI*2)}
  items.forEach((b,i)=>{
    c.save()
    c.translate(i*336+168,0)
    const [ink]=inks(b)
    const cream=c.createLinearGradient(-166,0,166,0)
    for(const [p,col] of [[0,'#af8258'],[.2,'#e8c794'],[.55,'#fff0c9'],[.85,'#f5d79c'],[1,'#a57446']])
      cream.addColorStop(p,col)
    c.fillStyle=cream
    c.fillRect(-168,0,336,332)
    c.strokeStyle=ink
    c.lineWidth=5;c.strokeRect(-152,14,304,304)
    c.lineWidth=2;c.strokeRect(-144,22,288,288)
    c.textAlign='center'
    c.fillStyle=ink
    c.font='bold 22px Georgia,serif'
    c.fillText('D E   S M E T',0,57)
    c.fillRect(-83,70,166,3)
    c.font='italic bold 51px Georgia,serif'
    c.fillStyle='#2c170e'
    const name=String(b.label||'Réserve').slice(0,48)
    if(c.measureText(name).width<=341)c.fillText(name,0,136,256)
    else{
      const letters=Array.from(name)
      let cut=Math.ceil(letters.length/2)
      for(let d=0;d<4;d++){
        if(letters[cut-d]===' '){cut-=d;break}
        if(letters[cut+d]===' '){cut+=d;break}
      }
      c.font='italic bold 37px Georgia,serif'
      c.fillText(letters.slice(0,cut).join('').trim(),0,109,256)
      c.fillText(letters.slice(cut).join('').trim(),0,145,256)
    }
    c.font='24px Georgia,serif'
    c.fillText(String(b.style||'Lambic').slice(0,45),0,180,231)
    c.fillStyle=ink;c.fillRect(-59,196,118,2)
    c.font='bold 58px Georgia,serif'
    c.fillText('N° '+String(b.id).padStart(2,'0'),0,268,217)
    for(let n=0;n<1700;n++){
      c.fillStyle=n%3?'#60280016':'#ffffef26'
      c.fillRect(random()*336-168,random()*332,1+random()*5,1+random())
    }
    // Transfer the owner's chalk drawing onto the neck seal.
    c.translate(0,416)
    c.fillStyle=ink;c.fillRect(-77,-77,154,154)
    c.strokeStyle='#d7ac69';c.lineWidth=4;circle(59);c.stroke()
    if(b.mark?.length){
      c.translate(-387,-97)
      paintSign(c,b.mark)
    }else{
      c.fillStyle='#ffedb8';c.font='italic bold 75px Georgia,serif'
      c.fillText('D',-4,25)
    }
    c.restore()
  })
  // A narrow strip of quarter-sawn oak for the serving board.
  c.fillStyle='#794422';c.fillRect(265,344,142,156)
  for(let i=0;i<320;i++){
    c.fillStyle=i%3?'#42200f2a':'#ffde9d40'
    c.fillRect(265+random()*45,344+random()*153,random()*100,.35+random())
  }
  // Worn baize. Paint the shadows on the top face in tray coordinates.
  c.save()
  c.translate(672,420)
  c.fillStyle='#762e23';c.fillRect(-76,-76,152,152)
  for(let i=0;i<3100;i++){
    c.fillStyle=i%2?'#370e0552':'#efbe8623'
    c.fillRect(random()*144-72,random()*144-72,.6+random(),1.4)
  }
  c.scale(136/.551,136/.28)
  for(const [x,z] of places.slice(0,items.length)){
    const shadow=c.createRadialGradient(x,z,.059,x+.012,z,.132)
    shadow.addColorStop(0,'#170500ec');shadow.addColorStop(1,'#21080000')
    c.fillStyle=shadow;c.fillRect(x-.14,z-.14,.29,.28)
  }
  c.restore()
  const map=new T.CanvasTexture(sheet)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=2
  return map
}

function assemble(items){
  const parts=[],glass=[]
  // Use a white patch for unprinted solids. Apply tints before batching so
  // three full bottles, the bezels and the tray still cost just two draws.
  function add(g,tint,tile,isGlass=false){
    const uv=g.attributes.uv
    const color=new T.Color(tint)
    const data=new T.BufferAttribute(new Float32Array(3*uv.count),3)
    const [x,y,w,h]=tile||[38,410,0,0]
    for(let i=0;i<uv.count;i++){
      const u=uv.getX(i),v=uv.getY(i)
      if(isGlass){
        // Narrow reflections of the cellar's window and hanging lamp.
        const streak=Math.abs(u-.875)<.01?.18:Math.abs(u-.0833)<.01?.068:.0
        const lift=streak*(.44+.56*Math.sin(Math.PI*v))+.035*Math.max(0,g.attributes.normal.getY(i))
        data.setXYZ(i,color.r+lift,color.g+lift*.85,color.b+lift*.6)
      }else data.setXYZ(i,color.r,color.g,color.b)
      uv.setXY(i,(x+w*u)/1024,1-(y+h*(1-v))/512)
    }
    g.setAttribute('color',data)
    ;(isGlass?glass:parts).push(g)
  }
  const board=(w,h,d,y,tint,tile)=>add(new T.BoxGeometry(w,h,d).translate(0,y,0),tint,tile)
  board(.546,.006,.273,.003,0x351a0f)
  board(.565,.016,.29,.014,0xffffff,[268,351,132,142])
  board(.568,.004,.294,.021,brass)
  board(.551,.005,.28,.025,0xffffff,[604,352,136,136])
  for(const x of [-.258,.258])for(const z of [-.124,.124])
    add(new T.CylinderGeometry(.005,.008,.003,8).translate(x,.029,z),brass)
  for(let i=0;i<items.length;i++){
    const b=items[i]
    const [x,z,r,s]=places[i]
    const [wax,tint]=inks(b)
    const y=.0275
    const piece=(g,c,tile,isGlass)=>add(g.scale(s,s,s).rotateY(r).translate(x,y,z),c,tile,isGlass)
    const lathe=(points,n)=>new T.LatheGeometry(points.map(([radius,level])=>new T.Vector2(radius,level)),n)
    piece(new T.CylinderGeometry(.085,.085,.002,24).translate(0,.001,0),0x351108)
    piece(lathe([[.066,.002],[.072,.005],[.076,.012],[.076,.03],[.074,.038],
      [.074,.238],[.073,.269],[.069,.287],[.058,.307],[.038,.333],[.03,.352],
      [.025,.379],[.021,.443],[.021,.471]],24),tint,null,true)
    piece(new T.CylinderGeometry(.0754,.0754,.178,16,1,true,-1.23,2.46)
      .translate(0,.144,0),0xffffff,[i*336+4,3,328,326])
    const seal=lathe([[.023,.423],[.022,.451],[.029,.457],[.029,.476],
      [.026,.48],[.023,.49],[0,.491]],18)
    // A slight run on the lower lip where the cork was dipped in hot wax.
    const lip=seal.attributes.position
    for(const [meridian,level] of [[1,.418],[2,.408],[3,.42],[17,.415]])lip.setY(meridian*7,level)
    piece(seal,wax)
    for(const [level,radius] of [[.433,.0234],[.46,.0295]])
      piece(new T.CylinderGeometry(radius,radius,.003,18,1,true).translate(0,level,0),brass)
    // A small medallion sits flush against the sloping shoulder.
    piece(new T.CylinderGeometry(.03,.031,.009,22).rotateX(1.06).translate(0,.321,.055),wax)
    piece(new T.CircleGeometry(.029,22).rotateX(-.511).translate(0,.324,.060),
      0xffffff,[i*336+101,349,134,134])
  }
  const tray=new T.Group()
  tray.name='Night Cellar · private bottles'
  tray.position.set(5.146,1.046,2.118)
  tray.rotation.y=-.06
  const labels=new T.Mesh(mergeGeometries(parts),new T.MeshPhongMaterial({
    vertexColors:true,map:artwork(items),specular:0x15120e,shininess:14
  }))
  const bottles=new T.Mesh(mergeGeometries(glass),new T.MeshPhongMaterial({
    vertexColors:true,specular:0x6c5841,shininess:54
  }))
  tray.add(labels,bottles)
  return tray
}

export function syncNightRack(scene,items=[]){
  const visible=items.slice(0,3)
  const key=visible.length?JSON.stringify(visible):undefined
  const old=mounted.get(scene)
  if(old?.key===key)return false
  if(old){
    scene.remove(old.tray)
    for(const mesh of old.tray.children){
      mesh.geometry.dispose()
      mesh.material.map?.dispose()
      mesh.material.dispose()
    }
    mounted.delete(scene)
  }
  if(key){
    const tray=assemble(visible)
    scene.add(tray)
    mounted.set(scene,{key,tray})
  }
  return true
}
