// After the corker. Both resting places use the same camera and finished
// bottle as the bench. Enamelled tumblers and the other bottles are lathed
// in this scene. The view beyond the table falls softly out of focus.
import * as T from 'three'

const seed=()=>{let v=20417;return ()=>((v=Math.imul(48271,v)>>>0)/4294967296)}
function surface(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')
}
function texture(c){
  const t=new T.CanvasTexture(c.canvas)
  t.colorSpace=T.SRGBColorSpace
  return t
}
function wash(c,x,y,w,h,a,b){
  const g=c.createLinearGradient(x,y,x,y+h)
  g.addColorStop(0,a);g.addColorStop(1,b)
  c.fillStyle=g;c.fillRect(x,y,w,h)
}
function halo(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function disc(c,x,y,r,col){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()
}
function room(shelf){
  const c=surface(1300,880),random=seed()
  const rect=(x,y,w,h,tint)=>{c.fillStyle=tint;c.fillRect(x,y,w,h)}
  wash(c,0,0,1300,880,shelf?'#38342e':'#532818','#110f13')
  if(shelf){
    // Slatted cellar window and old oak foudres.
    halo(c,640,245,327,'#849dab')
    for(let x=480;x<817;x+=66)rect(x,0,9,400,'#271812')
    for(let y=0;y<380;y+=49)rect(427,y,410,20,'#39291a')
    for(const x of [132,480,858,1195]){
      disc(c,x,403,217,'#191411')
      disc(c,x,403,196,'#46301d')
      disc(c,x,403,186,'#211508')
      c.save()
      c.beginPath();c.arc(x,403,174,0,2*Math.PI);c.clip()
      for(let i=x-182;i<=x+184;i+=41){
        wash(c,i,217,37,374,random()<.5?'#674022':'#855536','#27180f')
        for(let j=0;j<30;j++)rect(i+random()*35,215+random()*351,2,77,'#d3986f14')
      }
      c.fillStyle='#d6c795a0';c.font='italic 54px Georgia';c.textAlign='center'
      c.fillText(x<650?'01':'02',x,317)
      c.restore()
    }
    halo(c,665,124,293,'#7992b25c')
    halo(c,456,608,333,'#c4743373')
  }else{
    // A high arched street window in the inn.
    c.save()
    c.beginPath();c.arc(643,309,182,Math.PI,0)
    c.lineTo(825,564);c.lineTo(461,564);c.closePath()
    c.strokeStyle='#905432';c.lineWidth=39;c.stroke()
    c.clip()
    wash(c,342,90,640,460,'#233347','#a6b7c3')
    for(let x=450;x<840;x+=8){
      const y=389+Math.sin(x*.051)*16+random()*27
      rect(x,y,10,244,'#3c4759')
    }
    for(let i=0;i<112;i++)disc(c,446+random()*411,182+random()*268,random()*3+2,'#ebf7fb79')
    for(let x=457;x<837;x+=62)rect(x,147,10,460,'#211612')
    for(let y=169;y<565;y+=101)rect(460,y,366,11,'#251811')
    c.restore()
    for(const x of [310,893]){
      for(const y of [291,427,547]){
        for(let n=0;n<3;n++){
          const v=x+34*n
          rect(v,y-67,22,66,'#13130f')
          rect(v+6,y-99,9,35,'#18140d')
          rect(v+3,y-63,5,56,'#ab8049')
          rect(v,y-34,22,25,'#7f6340')
        }
        wash(c,x-120,y,333,18,'#8c502c','#2e190e')
      }
    }
    for(const x of [202,487,810,1015]){
      const y=x===487||x===810?308:403
      rect(x-4,0,7,y,'#150e0c')
      halo(c,x,y,103,'#f8a134d2')
      rect(x-17,y-50,35,36,'#42230d')
      c.fillStyle='#622e13';c.beginPath();c.ellipse(x,y-2,55,27,0,Math.PI,Math.PI*2);c.fill()
      rect(x-54,y-6,108,11,'#ffdd92')
      disc(c,x,y+11,17,'#fff1bc')
      halo(c,x,y+12,75,'#ffd576ed')
      halo(c,x,y+18,175,'#fea143a9')
    }
    for(let k=0;k<52;k++){
      const x=random()*1300,y=184+Math.sin(x/65)*35+random()*10
      halo(c,x,y,17,'#e6963cba')
      disc(c,x,y,4+random()*4,'#ffedc5bc')
    }
  }
  const out=surface(1300,880)
  out.filter='blur(5px)'
  out.drawImage(c.canvas,0,0)
  out.filter='none'
  wash(out,0,0,1300,687,'#1a120b16','#1b0b03a6')
  for(let i=0;i<317;i++){
    const x=random()*1300,y=random()*660
    halo(out,x,y,1+random()*3,'#ebd0acc9')
  }
  return texture(out)
}

function board(shelf){
  const c=surface(1280,268),rand=seed()
  wash(c,0,0,1280,268,shelf?'#75482f':'#74311b','#25110b')
  for(let i=0;i<5400;i++){
    c.fillStyle=rand()<.57?'#1d0c0759':'#efb27b34'
    c.fillRect(rand()*1280,rand()*268,rand()*142,.7+rand()*.75)
  }
  c.fillStyle='#1d0e09';c.fillRect(0,54,1280,4)
  c.fillStyle='#b48453';c.fillRect(0,3,1280,4)
  if(shelf){
    c.fillStyle='#78432b';c.fillRect(552,11,176,36)
    c.fillStyle='#ebe1b1';c.font='italic 29px Georgia';c.textAlign='center'
    c.fillText('1988',640,39)
    for(let x=58;x<1260;x+=131){
      disc(c,x,28,8,'#190f0a')
      disc(c,x,27,6,'#715d43')
      disc(c,x-1,25,4,'#bd9b67')
    }
  }else{
    for(const x of [364,760]){
      c.fillStyle='#e9d4b1'
      c.fillRect(x,0,152,232)
      for(let i=0;i<152;i+=22){
        c.fillStyle='#8016179c'
        c.fillRect(x+i,0,12,232)
      }
      for(let j=0;j<230;j+=22)c.fillRect(x,j,152,12)
      wash(c,x,0,152,232,'#39120430','#0d050ae2')
      for(let i=0;i<152;i+=2){
        c.fillStyle='#361c163d';c.fillRect(x+i,0,1,232)
      }
    }
  }
  return texture(c)
}

// Hand-cut tumblers have an amber bowl under a fine cream head and a
// thick, faceted heel. Environment streaks stay aligned to the lit window.
function sides(shelf){
  const c=surface(512,512),r=seed()
  if(shelf){
    wash(c,0,0,512,512,'#24281c','#0c100b')
    for(const x of [154,309]){
      halo(c,x,183,110,'#87855270')
      c.fillStyle='#e8da9252';c.fillRect(x,85,7,357)
      c.fillStyle='#ffefba31';c.fillRect(x-11,126,4,260)
    }
    for(let j=0;j<7;j++)wash(c,0,j*4,512,6,'#9e5c31','#4c2411')
    c.fillStyle='#985225';c.fillRect(0,24,512,10)
    wash(c,0,35,512,12,'#36241a','#151813')
    for(let j=0;j<7900;j++){
      c.fillStyle='#d3cbb948';c.fillRect(r()*512,r()*512,2,2)
    }
  }else{
    wash(c,0,0,512,512,'#392218','#c3843c')
    wash(c,0,20,512,439,'#872900','#ffc041')
    for(let i=0;i<970;i++)disc(c,r()*512,29+r()*403,.6+r()*2.6,'#fff5b56b')
    for(let x=0;x<512;x+=22){
      wash(c,x,268,18,205,'#ac540d05','#853516e0')
      wash(c,x+4,280,6,204,'#f8a73500','#ffcf638e')
      wash(c,x-2,444,6,57,'#dc7424','#1f120a')
    }
    wash(c,0,23,512,48,'#fff0d6','#f0cf88')
    for(let j=0;j<1400;j++)disc(c,r()*512,35+r()*37,r()*4,'#fff4cea1')
    wash(c,0,0,512,18,'#beb5a1','#493525')
    wash(c,0,471,512,40,'#2b1307','#e4c483')
    c.fillStyle='#fff0c3';c.fillRect(0,3,512,6);c.fillRect(0,504,512,4)
    for(const x of [158,287]){
      c.fillStyle='#fffcee92';c.fillRect(x,0,9,510)
      c.fillStyle='#fffcee62';c.fillRect(x-8,0,4,510)
      c.fillStyle='#fffcee6e';c.fillRect(x+14,0,4,510)
    }
  }
  const g=c.createLinearGradient(128,0,384,0)
  for(const [offset,color] of [[0,'#000006d0'],[.28,'#190d053a'],[.5,'#0b070400'],[.82,'#300f024a'],[1,'#120805cd']])g.addColorStop(offset,color)
  c.fillStyle=g;c.fillRect(0,0,512,512)
  return texture(c)
}
function serving(scene,shelf){
  const profile=shelf?[[.31,.02],[.352,.06],[.36,.14],[.36,1.46],[.346,1.59],[.283,1.71],[.195,1.84],[.138,1.95],[.112,2.43],[.147,2.45],[.144,2.56],[.096,2.56],[.096,2.71],[.001,2.71]]:
    [[.316,.014],[.342,.039],[.359,.15],[.418,.861],[.462,1.483],[.45,1.498],[.428,1.49],[.421,1.42],[.004,1.413]]
  const geo=new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),shelf?32:24)
  const uv=geo.attributes.uv
  // Match texture height to geometry height along the shoulder and lip.
  for(let i=0;i<uv.count;i++)uv.setY(i,profile[i%profile.length][1]/(shelf?2.71:1.498))
  const mat=new T.MeshBasicMaterial({map:sides(shelf)})
  const count=shelf?10:2,items=new T.InstancedMesh(geo,mat,count)
  const o=new T.Object3D()
  for(let i=0;i<count;i++){
    const k=Math.floor(i/2),factor=shelf?1-.045*(k%2):i?.964:1
    o.position.set((i%2?1:-1)*(shelf?.928+k*.841:1.134),.002,i%2?-.49:-.32)
    o.scale.setScalar(factor)
    o.rotation.y=Math.PI+(i%2?.186:-.118)
    o.updateMatrix()
    items.setMatrixAt(i,o.matrix)
  }
  scene.add(items)
}
export function supperScene(scene,kind){
  const shelf=kind==='keep'
  scene.background=new T.Color(0x1c130d)
  scene.add(new T.HemisphereLight(0xffe2c1,0xac7d58,1.65))
  const light=new T.DirectionalLight(0xffe0ad,2)
  light.position.set(-4,5,4)
  scene.add(light)
  const plane=(x,y,z,w,h,map)=>{
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
    m.position.set(x,y,z)
    scene.add(m)
  }
  plane(0,1.72,-2.8,13,8.8,room(shelf))
  plane(0,-1.025,1.09,10.4,2.06,board(shelf))
  const top=new T.Mesh(new T.BoxGeometry(10.4,.117,2.02),new T.MeshBasicMaterial({color:shelf?0x402315:0x9e6542}))
  top.position.y=-.059
  scene.add(top)
  serving(scene,shelf)
}
