import * as T from 'three'
const pi=Math.PI
const rows=8
// Fragments from the De Smet ledger. These vats hold other families' beer.
// Only the six casks at the rack belong to the playable stock.
const entries=[
  'Henri chalked the date twice. The first time he forgot that it was already past midnight.',
  'The grocer paid for his place here in lamp oil. We used the last of it the night Marie was born.',
  'A brass tap went missing on market day. The little oak peg has held ever since.',
  'The tenant wanted the mark scrubbed off before his first fill. It came back through the damp wood in spring.',
  'Two brothers share this one. Their agreement fits on the back of a café bill.',
  'Old Jules shaved a wedge from a broken cart shaft. You can still see a strip of green paint underneath.',
  'Lucie kept the rent money in an empty tobacco tin. Every September it went straight to the cooper.',
  'A visitor from Brussels spent the afternoon here. When he left, he bought a single bottle.',
  'We wrote the last owner’s initials in the book. His daughter came for the key the next morning.',
  'Émile counted the drips while his father went for a pail. Forty-seven, though Henri swore it was fewer.',
  'This one stood empty for an entire winter. The cellar sounded different when it filled again.',
  'The woman from the mill comes on Sundays. Always with a loaf under her arm and a glass in her pocket.',
  'A circle on the head meant the tenant had paid. One winter Lucie drew it a month early.',
  'The men who rolled it in had to lift the door off its hinges. They stayed for supper.',
  'Every time we swept the floor we found a cherry stone. No one in the house remembered who put the fruit in.',
  'Marie borrowed the steps to write her name on the top stave. Henri left a piece of chalk up there for her.'
]
export const foudres=Array.from({length:2*rows},(_,i)=>({
  number:3+i,side:i%2?-1:1,z:14.18+2.86*(i>>1)+(i%2?.12:0),
  volume:92+(i*7)%17,entry:entries[i],
  height:1.63+Math.sin(32*i)*.034,
  reach:2.006+.058*Math.sin(2.61*i),
  radius:1.181+.04*Math.cos(7.8*i)
}))
const projected=new T.Vector3()
export function facingFoeder(camera){
  const {x,z}=camera.position
  const look=-camera.matrixWorld.elements[8]
  if(z<11.8||Math.abs(look)<.41)return
  let best=.68,found
  for(const f of foudres){
    if(look*f.side<0||Math.hypot(f.side*f.reach-x,f.z-z)>3.7)continue
    projected.set(f.side*f.reach,f.height,f.z).project(camera)
    const offset=Math.hypot(projected.x,projected.y)
    if(projected.z<1&&projected.z>0&&offset<best){best=offset;found=f}
  }
  return found
}

// The grain and lettering are painted directly onto sixteen separate heads.
// The map is shared. No labels or lights follow the player down the aisle.
function faces(oak,invalidate){
  const canvas=document.createElement('canvas')
  const size=512
  canvas.width=canvas.height=size*4
  const c=canvas.getContext('2d')
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  function paint(){
    let seed=1877
    const rnd=()=> (seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296
    const wash=(x,y,w,h,col,opacity)=>{
      c.save()
      c.translate(x,y)
      c.scale(w,h)
      const g=c.createRadialGradient(0,0,0,0,0,1)
      g.addColorStop(0,col)
      g.addColorStop(1,'transparent')
      c.globalAlpha=opacity
      c.fillStyle=g
      c.fillRect(-1,-1,2,2)
      c.restore()
    }
    for(const [i,f] of foudres.entries()){
      c.save()
      c.translate(i%4*size,(i>>2)*size)
      c.beginPath();c.rect(0,0,size,size);c.clip()
      c.fillStyle=['#a1886c','#a48767','#bc9b76','#968371','#af825b'][i%5]
      c.fillRect(0,0,size,size)
      for(let u=-22;u<size;){
        const w=Math.round(28+rnd()*29)
        if(oak.image){
          c.save()
          c.globalCompositeOperation='overlay'
          c.globalAlpha=.64+rnd()*.35
          c.drawImage(oak.image,rnd()*828,rnd()*132,w*1.8,880,u,0,w,512)
          c.restore()
        }
        c.fillStyle=rnd()<.5?'#ffffdb13':'#361f111a'
        c.fillRect(u,0,w,512)
        c.fillStyle='rgba(29,16,9,'+(.2+rnd()*.34)+')'
        c.fillRect(u,0,.86+rnd(),512)
        c.fillStyle='#eed49e58'
        c.fillRect(u+1,0,.9,512)
        u+=w
      }
      // Tide marks, old runs from the sample cock and staining around the hatch.
      for(let j=0;j<135;j++){
        const x=rnd()*512,y=rnd()*512
        wash(x,y,2+rnd()*18,12+rnd()*105,rnd()>.55?'#382419':'#ffe8b4',rnd()*.24)
      }
      for(const [x,y,w] of [[256,222,16],[256,433,39],[92,148,23],[416,75,14]]){
        for(let j=0;j<24;j++){
          const u=x+(rnd()+rnd()-1)*w
          wash(u,y+35*rnd(),rnd()*7,rnd()*101+23,'#241408',rnd()*.23)
        }
      }
      // Years of drips darken the grain downhill from a fitting.
      for(let j=0;j<88;j++){
        const x=256+(rnd()+rnd()-1)*28
        const top=210+rnd()*8
        const run=c.createLinearGradient(x,top,x,top+rnd()*186)
        run.addColorStop(0,'#25130aa0');run.addColorStop(1,'#170c0500')
        c.fillStyle=run
        c.globalAlpha=rnd()*.53
        c.fillRect(x,top,1+rnd()*3,182)
      }
      c.globalAlpha=1
      wash(260,217,36,23,'#291407',.8)
      wash(264,230,38,12,'#140904',.63)
      wash(254,463,123,85,'#230f07',.89)
      wash(263,409,132,37,'#2b150b',.75)
      const edge=c.createRadialGradient(258,274,141,250,248,253)
      edge.addColorStop(0,'#21120700');edge.addColorStop(.68,'#21130724')
      edge.addColorStop(.924,'#1108007f');edge.addColorStop(1,'#0e0806ed')
      c.fillStyle=edge;c.fillRect(0,0,size,size)
      c.textAlign='center'
      c.save()
      c.translate(253,159)
      c.rotate((rnd()-.5)*.092)
      c.fillStyle='#251912a6'
      c.font='bold 19px Georgia'
      c.fillText('D · S',0,4)
      c.font='bold 14px Georgia'
      c.fillText(f.volume+' HL',0,23)
      c.restore()
      c.save()
      c.translate(246+rnd()*23,129+rnd()*8);c.rotate((rnd()-.5)*.24)
      c.font='500 '+Math.round(72+rnd()*17)+'px Caveat, cursive'
      c.fillStyle='#fffce5ce'
      c.shadowColor='#1a0c03';c.shadowBlur=3
      c.fillText(f.number,0,0)
      c.restore()
      if(i%3!==2){
        c.save()
        c.translate(i%4<2?126:372,204+rnd()*94);c.rotate((rnd()-.57)*.38)
        c.font='500 24px Caveat, cursive'
        c.fillStyle='#fff5d3a3'
        c.fillText(['8 / XII  97','J. V.','14 · 3 · 96','nov. 98','22 / I','IV  99','1894'][i%7],0,0)
        c.restore()
      }
      for(let j=0;j<1450;j++){
        c.fillStyle=j%3?'#311a0d3d':'#fcf0d948'
        c.fillRect(rnd()*512,rnd()*512,1+rnd(),1+rnd()*3.6)
      }
      c.restore()
    }
    map.needsUpdate=true
    invalidate()
  }
  return {map,paint}
}

export function cooperage({wood,wall,iron,oak,oakReady,add,box,rod,local,material,rand,invalidate}){
  const atlas=faces(oak,invalidate)
  const heads=material(atlas.map,'heads')
  Promise.all([document.fonts.load('500 80px Caveat').catch(()=>{}),oakReady]).then(atlas.paint)
  const barrelShade=(p,n)=>.74+.51*T.MathUtils.smoothstep(p.y,.28,2.11)
  const metal=0x514b44, bolt=0x948a7f, brass=0xb38c59, black=0x251d18
  function turned(m,col,profile,gain,segments=48,side=false){
    const g=new T.LatheGeometry(profile.map(([r,z])=>new T.Vector2(r,z)),segments).rotateX(pi/2)
    const a=g.attributes.uv
    for(let j=0;j<a.count;j++){
      if(side)a.setXY(j,a.getX(j)*4.3,a.getY(j)*1.17)
      else a.setXY(j,a.getX(j)*8,a.getY(j)*.35)
    }
    add(g,m,col,gain,barrelShade)
  }
  function plug(x,y,z,m,k,r){
    rod(iron,black,x,y,z,.064,.024,'z',.85)
    rod(iron,m,x,y,z+.028,r*1.8,.042,'z',k,14)
    rod(iron,m,x,y,z+.086,r,.116,'z',k,16)
    rod(iron,m,x,y,z+.063,r*1.34,.013,'z',k*1.28,6)
    rod(iron,m,x,y,z+.126,r*1.19,.076,'y',k,14)
    rod(iron,m,x,y-.051,z+.126,r*.81,.057,'y',k,10)
    rod(iron,m,x,y-.074,z+.126,r,.01,'y',k,14)
    rod(iron,m,x,y+.045,z+.126,r*.98,.016,'y',k,8)
    rod(iron,m,x,y+.061,z+.126,.009,.045,'y',k)
    rod(iron,m,x,y+.083,z+.126,.011,.117,'x',k)
    rod(iron,black,x,y-.079,z+.126,r*.68,.003,'y',1)
  }
  for(const [i,f] of foudres.entries()){
    const {side:s,z,height:y,radius:r}=f
    local(s*f.reach,y,z,-s*pi/2)
    const shade=(s===1?2.34:1.2)*(.78+rand()*.38)
    const disc=new T.CircleGeometry(r+.001,64)
    const uv=disc.attributes.uv
    for(let j=0;j<uv.count;j++){
      uv.setXY(j,(i%4+.01+uv.getX(j)*.98)/4,(3-(i>>2)+.01+uv.getY(j)*.98)/4)
    }
    add(disc,heads,0xfff9ea,shade,barrelShade)
    const rad=d=>r+.062+.122*Math.sin((d+.13)/2.99*pi)
    const profile=Array.from({length:13},(_,j)=>[rad(2.83-j*.24),-2.83+j*.24])
    turned(wood,0xe5c09b,profile,1.32,48,true)
    // End grain of each projecting stave, tucked just inside the iron lip.
    const rim=i%5===1?0x74432a:i%3?0x974935:0x794534
    turned(wood,0x53341f,[[r+.052,.042],[r+.011,.074],[r,.071],[r,.003]],1.05)
    turned(wood,rim,[[r+.066,.034],[r+.059,.079],[r+.012,.079],[r,.066]],2.87)
    for(const d of [.026,.324,.94,1.5,2.26,2.71]){
      const w=d<.2?.081:.063
      const r0=rad(d+w),r1=rad(d-w)
      turned(iron,metal,[[r0-.01,-d-w],[r0+.019,-d-w],[r1+.019,-d+w],[r1-.007,-d+w]],2.0)
      if(d<1)for(const sign of [-1,1]){
        const a=(.47+rand()*1.9)*sign
        const x=(rad(d)+.022)*Math.sin(a),h=(rad(d)+.022)*Math.cos(a)
        box(iron,metal,x,h,-d,.19,.024,2*w,1.64,-a)
        for(const q of [-.045,.045]){
          const g=new T.SphereGeometry(.022,6,4).translate(x+q*Math.cos(a)+.013*Math.sin(a),h-q*Math.sin(a)+.013*Math.cos(a),-d)
          add(g,iron,bolt,2.16)
        }
      }
    }
    // Hand hole, a fitted crossbar, draw screw and two small cocks.
    rod(iron,black,0,-.83,.014,.247,.028,'z',1,26)
    rod(wood,rim,0,-.83,.043,.235,.051,'z',2.8,26)
    rod(wood,0xdca773,0,-.83,.077,.197,.035,'z',1.53,26)
    box(wood,0x995f37,0,-.794,.119,.702,.103,.141,1.76,rand()*.058-.029)
    for(const q of [-1,1]){
      box(iron,metal,q*.264,-.788,.151,.038,.166,.113,1.57)
      rod(iron,bolt,q*.264,-.788,.219,.025,.028,'z',1.9,6)
    }
    rod(iron,metal,0,-.789,.227,.028,.18,'z',1.76)
    rod(iron,bolt,0,-.789,.285,.048,.056,'z',2.5,6)
    if(i%5===2)rod(wood,0x825332,0,.19,.02,.043,.093,'z',.85,14)
    else plug(0,.19,.015,i%3===0?bolt:brass,1.32,.021)
    if(i%3!==1)plug(0,-.975,.089,i%4?brass:bolt,1.97,.027)
    // Heavy sleepers, wedges and separate masonry pads keep the lower hoop dry.
    for(const d of [.344,2.29]){
      for(const q of [-1,1]){
        box(wall,0xb6aa9a,q*.694,.13-y,-d,.474,.26,.449,3.8)
        box(wood,0x8f6d4f,q*.682,.524-y,-d,.526,.21,.383,1.8,q*.553)
      }
      box(wood,0xac8862,0,.36-y,-d,2.048,.206,.398,1.72)
      box(iron,metal,0,.251-y,-d,2.021,.019,.401)
    }
  }
  local()
}
