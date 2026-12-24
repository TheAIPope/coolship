// The Bottle Run. Four small Belgian buildings modelled for the high,
// oblique view of the route. Bake the geometry in village coordinates so
// the entire village, including all the joinery and twigs, costs six draws.
import * as T from 'three'

const pi=Math.PI, v=(x,y,z)=>new T.Vector3(x,y,z)
const tint=hex=>new T.Color(hex)
const snow=0xe2e5e4, flint=0x7d7771, iron=0x2a2926, wood=0x483327
const brick=0xb3664c, lime=0xe5cfac
const amber=0xffb34c

// Paint lapped tiles and Flemish brickwork once at map scale. A few
// courses of snow cling to the eaves and to the shaded pitch.
function masonry(rand){
  const canvas=document.createElement('canvas')
  canvas.width=1024
  canvas.height=512
  const c=canvas.getContext('2d')
  for(let n=0;n<4;n++){
    c.save()
    c.translate(n%2*512,n>1?256:0)
    c.beginPath()
    c.rect(0,0,512,256)
    c.clip()
    if(n===0||n===1){
      c.fillStyle='#cec8c1'
      c.fillRect(0,0,512,256)
      for(let y=0;y<256;y+=11){
        let x=rand()*-30
        while(x<512){
          const w=rand()<.5?13:25, g=Math.floor(165+rand()*80)
          c.fillStyle='rgb('+g+','+(g-rand()*16)+','+(g-rand()*12)+')'
          c.fillRect(x,y,w-1,9.8)
          x+=w
        }
      }
      if(n===1){
        c.fillStyle='#eedfc6de'
        c.fillRect(0,0,512,256)
      }
    }else{
      const slate=n===2
      c.fillStyle=slate?'#303541':'#663823'
      c.fillRect(0,0,512,256)
      for(let y=0;y<256;y+=21){
        for(let x=y%2?-14:0;x<512;x+=17){
          const k=rand()*.24+.72
          c.fillStyle=slate?'rgb('+96*k+','+111*k+','+128*k+')':'rgb('+187*k+','+93*k+','+64*k+')'
          c.fillRect(x,y,16,19)
          c.fillStyle='#fff3e041'
          c.fillRect(x,y+14,16,4)
          c.fillRect(x+9,y,3,17)
          c.fillStyle='#211c2237'
          c.fillRect(x+2,y,3,18)
        }
      }
      // Roof snow melts down the pitch in streaks and collects at the
      // zinc gutters. Wind-scour leaves the middle of each roof exposed.
      for(let x=0;x<512;x+=3){
        const depth=16+10*Math.sin(x*.063)+23*Math.sin(x*.026)+rand()*22
        c.fillStyle='rgba(207,225,244,'+(.24+rand()*.59)+')'
        c.fillRect(x,0,4,depth)
        c.fillRect(x,256,4,-.45*(depth+18))
      }
      for(let k=0;k<660;k++){
        const x=rand()*512, y=rand()*256
        c.fillStyle='rgba(207,225,244,'+rand()*.48+')'
        c.fillRect(x,y,rand()*7+1,rand()*5+3)
      }
    }
    const shade=c.createLinearGradient(0,0,0,256)
    shade.addColorStop(0,'#160e0b62')
    shade.addColorStop(.15,'#160e0b0a')
    shade.addColorStop(.76,'#160e0b00')
    shade.addColorStop(1,n<2?'#160e0b86':'#160e0b16')
    c.fillStyle=shade
    c.fillRect(0,0,512,256)
    c.restore()
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}
function enamel(){
  const canvas=document.createElement('canvas')
  canvas.width=512
  canvas.height=256
  const c=canvas.getContext('2d')
  for(const [i,name] of ['BROUWERIJ','HERBERG','CAFÉ','GEUZESTEKERIJ'].entries()){
    const top=64*i
    c.fillStyle=['#182923','#51221e','#27343a','#392619'][i]
    c.fillRect(0,top,512,64)
    c.strokeStyle='#dfb776'
    c.lineWidth=3
    c.strokeRect(3,top+3,506,58)
    c.textAlign='center'
    c.font='bold 50px Georgia,serif'
    c.fillStyle='#ffebc0'
    c.fillText(name,256,top+49,492)
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

// A single cutout for one fan of needles. Using it on actual sloping
// boughs keeps the needles soft at map scale, with no alpha sorting.
function needles(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=256
  const c=canvas.getContext('2d')
  let seed=7821
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  c.lineCap='round'
  function stroke(x,y,u,w,r,color){
    c.beginPath()
    c.moveTo(x,y)
    c.lineTo(u,w)
    c.lineWidth=r
    c.strokeStyle=color
    c.stroke()
  }
  stroke(128,251,128,28,13,'#293833')
  for(let i=0;i<19;i++)for(const side of [-1,1]){
    const t=i/19,x=128+Math.sin(i*.61)*3,y=252-i*11.1
    const reach=side*(.84+rand()*.2)*(1-t*.76)*113
    const top=y-37-rand()*25
    const snow=rand()<.18
    stroke(x,y,x+reach,top,9,'#334338')
    for(let j=0;j<35;j++){
      const a=rand(),px=x+reach*a,py=y+(top-y)*a
      const color=rand()<.27?'#44533f':'#586455'
      stroke(px,py,px+side*(rand()-.25)*25,py-rand()*32,7,color)
      if(snow||rand()<.083)stroke(px,py,px+side*rand()*22,py-rand()*14,rand()*7+2,rand()<.5?'#d9dee2':'#a5bbbe')
    }
  }
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  return map
}

export function village(scene){
  let seed=1988
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const shell=new T.Group()
  shell.name='Pajottenland • four stops'
  scene.add(shell)
  // No keep-alive render loop. Labels, lights and shadows use the same
  // coordinates as the real walls, even on a closer view of one stop.
  const batches=[]
  function layer(material){
    const batch={material,positions:[],colors:[],uv:[]}
    batches.push(batch)
    return batch
  }
  const base={vertexColors:true,side:T.DoubleSide}
  const solid=layer(new T.MeshLambertMaterial(base))
  const walls=layer(new T.MeshLambertMaterial({...base,map:masonry(rand)}))
  const lit=layer(new T.MeshBasicMaterial(base))
  const sign=layer(new T.MeshBasicMaterial({...base,map:enamel()}))
  const pine=layer(new T.MeshLambertMaterial({...base,map:needles(),alphaTest:.33}))
  const soft=layer(new T.MeshBasicMaterial({...base,transparent:true,depthWrite:false,forceSinglePass:true}))
  let local=new T.Matrix4()
  function at(x,y,z,yaw,fn){
    const save=local
    local=save.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z))
    fn()
    local=save
  }
  const point=(x,y,z)=>v(x,y,z).applyMatrix4(local)
  function push(group,p,color,u,w,alpha=1){
    group.positions.push(p.x,p.y,p.z)
    group.colors.push(color.r,color.g,color.b)
    if(group===soft)group.colors.push(alpha)
    if(group.material.map)group.uv.push(u,w)
  }
  function quad(a,b,c,d,hex,texture=-1,light=false){
    const group=light?lit:texture===-1?solid:texture<4?walls:sign
    const col=tint(hex)
    const u=group===sign?0:(texture%2)*.5
    const top=group===sign?1-(texture-4)*.25:texture<2?1:.5
    const right=u+(group===sign?1:.5),bottom=top-(group===sign?.25:.5)
    push(group,a,col,u+.002,bottom+.004)
    push(group,b,col,right-.002,bottom+.004)
    push(group,c,col,right-.002,top-.004)
    push(group,a,col,u+.002,bottom+.004)
    push(group,c,col,right-.002,top-.004)
    push(group,d,col,u+.002,top-.004)
  }
  function block(x,y,z,width,height,depth,col,texture=-1,glow=false){
    const l=x-width/2,r=x+width/2,b=y-height/2,t=y+height/2,f=z+depth/2,k=z-depth/2
    const bl=point(l,b,f),br=point(r,b,f),tl=point(l,t,f),tr=point(r,t,f)
    const lb=point(l,b,k),rb=point(r,b,k),lt=point(l,t,k),rt=point(r,t,k)
    quad(bl,br,tr,tl,col,texture,glow)
    quad(rb,lb,lt,rt,col,texture,glow)
    quad(lb,bl,tl,lt,col,texture,glow)
    quad(br,rb,rt,tr,col,texture,glow)
    quad(tl,tr,rt,lt,col,-1,glow)
  }
  // Tapered polygonal rods for chimneys, bare branches and the bell spire.
  function rod(a,b,r,s,col,n=5){
    const line=b.clone().sub(a).normalize()
    const u=v(0,0,1).cross(line).normalize(),w=line.clone().cross(u)
    const delta=t=>u.clone().multiplyScalar(Math.cos(t)).addScaledVector(w,Math.sin(t))
    let lastA=a.clone().addScaledVector(u,r),lastB=b.clone().addScaledVector(u,s)
    for(let i=1;i<=n;i++){
      const unit=delta(i*2*pi/n)
      const A=a.clone().addScaledVector(unit,r),B=b.clone().addScaledVector(unit,s)
      quad(lastA,A,B,lastB,col)
      lastA=A
      lastB=B
    }
  }
  const tower=(x,y,z,r,s,h,col,n)=>rod(point(x,y,z),point(x,y+h,z),r,s,col,n)
  function shadow(x,y,z,w,h,opacity=.65,color=0x100f16,halo=false){
    const centre=point(x,y,z),col=tint(color)
    const rim=a=>point(x+Math.cos(a)*w,y+(halo?Math.sin(a)*h*.83:0),z+Math.sin(a)*h*(halo?-.58:1))
    let p=rim(0)
    for(let i=1;i<=20;i++){
      const q=rim(i*pi*.1)
      push(soft,centre,col,0,0,opacity)
      push(soft,p,col,0,0,0)
      push(soft,q,col,0,0,0)
      p=q
    }
  }
  function light(x,y,z,size){
    shadow(x,y,z,size,size,.37,0xffac46,true)
    shadow(x,y,z,size*.47,size*.47,.41,0xffd879,true)
    shadow(x,.027,z+.04,size*1.45,size, .33,0xffad42)
  }
  function lamp(x,z){
    tower(x,0,z,.055,.041,.18,iron)
    tower(x,.17,z,.026,.019,.72,iron)
    block(x,.94,z,.123,.186,.123,0xffdc81,-1,true)
    block(x,.84,z,.16,.04,.16,iron)
    tower(x,1.03,z,.145,.032,.106,iron,4)
    tower(x,1.12,z,.036,0,.077,snow)
    light(x,.94,z,.54)
    shadow(x,.026,z,.22,.16)
  }
  function glass(x,y,z,w,h,shutters){
    block(x,y,z,w+.066,h+.06,.048,wood)
    block(x,y,z+.031,w,h,.022,rand()<.13?0xe68b39:0xffcd73,-1,true)
    block(x,y,z+.048,.016,h,.014,iron)
    block(x,y+.05*h,z+.048,w,.018,.012,iron)
    block(x,y-h/2-.026,z+.025,w+.096,.036,.097,snow)
    if(shutters)for(const side of [-1,1]){
      const a=x+side*(.61*w+.048)
      block(a,y,z+.007,.23*w,h+.032,.033,shutters)
      for(const f of [-1,1])block(a,y+f*h*.35,z+.032,.23*w,.018,.023,iron)
    }
    shadow(x,y,z+.086,w,h,.22,amber,true)
    shadow(x,.022,z+.17,w*.97,h*1.4,.38,amber)
  }
  function portal(x,z,w,h,color,barn=false){
    block(x,h/2,z,w+.09,h+.05,.081,iron)
    block(x,h/2,z+.047,w,h,.044,color)
    block(x,.031,z+.1,w+.12,.07,.23,flint)
    for(let i=1;i<6;i++)block(x+w*(i/6-.5),h/2,z+.073,.012,h,.008,iron)
    if(barn){
      for(const s of [-1,1]){
        const a=point(x+s*w*.47,.09,z+.08),b=point(x,h-.065,z+.08)
        rod(a,b,.026,.026,0xae8560,4)
      }
      for(const f of [.13,.91])block(x,f*h,z+.08,w,.04,.03,0x966941)
    }else glass(x,h*.76,z+.058,w*.73,h*.24)
  }
  function pitched(x,y,z,width,depth,rise,slate){
    const l=x-width/2,r=x+width/2
    for(const s of [-1,1]){
      const e=z+s*depth/2
      const a=point(l,y,e),b=point(r,y,e),c=point(r,y+rise,z),d=point(l,y+rise,z)
      quad(a,b,c,d,s===1?0xffffff:0xdadceb,slate?2:3)
      block(x,y-.042,e,width+.02,.078,.058,wood)
      block(x,y-.002,e,width+.035,.026,.066,snow)
      rod(a,d,.022,.021,snow,4)
      rod(b,c,.022,.021,snow,4)
    }
    block(x,y+rise,z,width+.04,.05,.071,snow)
  }
  function house(w,d,h,rise,plaster,slate){
    shadow(.18,.015,-.17,w*.99,d*1.42,.96)
    shadow(0,.018,0,w*.79,d*.95,.98)
    block(0,h/2,0,w,h,d,plaster?0xffffff:brick,plaster?1:0)
    block(0,.083,0,w+.04,.16,d+.04,flint)
    for(const side of [-1,1]){
      const a=side*w*.5
      quad(point(a,h,d/2),point(a,h,-d/2),point(a,h+rise,0),point(a,h+rise,0),plaster?lime:0x995341)
      for(const f of [-1,1])block(a,.49*h,f*d*.5,.05,h,.055,plaster?0x996448:0xa88966)
    }
    pitched(0,h,0,w+.18,d+.25,rise,slate)
  }
  function plaque(i,z,y,w){
    block(0,y,z+.05,w+.032,.15,.109,wood)
    const f=z+.156
    quad(point(-w/2,y-.067,f+.051),point(w/2,y-.067,f+.051),point(w/2,y+.067,f-.05),point(-w/2,y+.067,f-.05),0xffffff,4+i)
  }
  function chimney(x,z,h){
    block(x,h/2,z,.21,h,.22,brick,0)
    block(x,h-.045,z,.25,.092,.255,0x7d4938)
    block(x,h,z,.257,.024,.25,snow)
    for(const a of [-.061,.061])tower(x+a,h,z,.043,.036,.101,0x773f2c)
  }
  function dormer(x,y,z,slate){
    block(x,y,z,.36,.32,.34,wood)
    glass(x,y,z+.18,.22,.225)
    pitched(x,y+.17,z,.42,.44,.12,slate)
  }
  function barrel(x,z){
    shadow(x,.018,z,.23,.22)
    tower(x,0,z,.116,.143,.164,0x966340,10)
    tower(x,.164,z,.143,.116,.164,0xaa7547,10)
    for(const f of [.05,.24])tower(x,f,z,.132,.132,.026,iron,10)
    tower(x,.325,z,.119,0,.012,snow,10)
  }

  // The brick stack and louvred copper ventilator identify the brewhouse.
  at(-3.78,0,2.08,.17,()=>{
    house(1.95,1.25,.96,.64,true,true)
    portal(.48,.64,.59,.72,0x653f2d,true)
    for(const x of [-.69,-.18])glass(x,.445,.642,.308,.426)
    plaque(0,.66,.802,1.18)
    const x=-.84,z=-.38
    tower(x,.2,z,.23,.121,2.14,0x984932,14)
    for(let i=0;i<4;i++)tower(x,1.67+.18*i,z,.168-.008*i,.168-.008*i,.031,iron,14)
    tower(x,2.32,z,.166,.156,.081,brick,14)
    tower(x,2.4,z,.16,.103,.016,snow,14)
    tower(x,2.4,z,.1,0,.013,iron,14)
    for(let i=0;i<4;i++)block(.164,1.61+i*.055,0,.65,.041,.265,wood)
    pitched(.164,1.82,0,.77,.43,.12,true)
    barrel(-1.13,.51)
    barrel(-1.23,.27)
    lamp(-1.225,.72)
  })
  at(-3.73,0,-3.93,.18,()=>{
    house(2,1.17,1.25,.58,false,false)
    portal(0,.599,.29,.612,0x374336)
    for(const x of [-.65,.65]){
      glass(x,.429,.59,.418,.37,0x30463a)
      glass(x,.949,.59,.283,.285,0x30463a)
    }
    // Projecting stepped gable, with stone caps and an attic light.
    for(let i=0;i<5;i++){
      const w=.9-i*.164
      block(0,1.324+i*.163,.675,w,.175,.127,brick,0)
      block(0,1.413+i*.163,.668,w+.05,.04,.153,snow)
    }
    block(0,1.107,.681,.91,.505,.127,brick,0)
    glass(0,1.453,.75,.207,.272)
    block(0,1.19,.785,.69,.048,.122,0xb7a384)
    plaque(1,.725,.932,.79)
    for(const x of [-.721,.721])dormer(x,1.48,.432,true)
    chimney(-.79,-.1,1.99)
    lamp(-1.03,.815)
  })
  at(3.74,0,-3.94,-.2,()=>{
    house(1.94,1.22,1.11,.66,true,true)
    portal(-.22,.63,.28,.66,0x6c261c)
    glass(-.674,.374,.63,.303,.36)
    glass(.41,.405,.629,.649,.401)
    plaque(2,.752,.935,.68)
    for(let i=0;i<13;i++){
      const x=(i-6)*.122
      const fabric=i%2?0x8f3024:0xffdeac
      quad(point(x-.063,.673,.858),point(x+.063,.673,.858),point(x+.063,.834,.61),point(x-.063,.834,.61),fabric)
      block(x,.643,.86,.124,.068,.019,fabric)
    }
    lamp(1.09,.717)
    chimney(-.749,-.14,1.93)
    // A chapel belfry rises just behind the neighbouring café.
    const x=.697,z=-.37
    block(x,1.04,z,.479,2.05,.481,0x966656,0)
    glass(x,1.88,z+.253,.145,.204)
    block(x,2.083,z,.539,.105,.543,flint)
    block(x,2.141,z,.589,.037,.589,snow)
    tower(x,2.16,z,.391,.322,.094,snow,8)
    tower(x,2.17,z,.405,.151,.394,0x384454,8)
    tower(x,2.55,z,.164,.023,.452,0x576074,8)
    block(x,3.05,z,.026,.247,.026,0xb18a4e)
    block(x,3.094,z,.144,.026,.024,0xb18a4e)
  })
  at(3.81,0,2.062,-.18,()=>{
    house(2,1.3,1.02,.77,false,false)
    portal(0,.676,.749,.715,0x754129,true)
    for(const x of [-.687,.687])glass(x,.498,.664,.26,.32)
    plaque(3,.69,.854,1.15)
    chimney(.78,-.15,1.872)
    for(const x of [.751,1.01,1.25])barrel(x,.86)
    lamp(1.25,.49)
    // Timber hoist and projecting loft over the warehouse opening.
    block(0,1.26,.475,.76,.53,.585,wood)
    for(let i=-2;i<3;i++)block(i*.1,1.264,.79,.088,.281,.063,0x937555)
    pitched(0,1.5,.443,.913,.84,.182,true)
    for(const y of [1.133,1.366])block(0,y,.81,.644,.034,.031,iron)
    block(0,1.471,.85,.068,.068,.473,wood)
    tower(0,1.089,1.024,.008,.008,.413,iron,4)
  })
  function fence(x,z,count,yaw){
    at(x,0,z,yaw,()=>{
      const w=count*.53
      for(let i=0;i<=count;i++){
        const p=i*.53, h=.31+.073*rand()
        block(p,h*.5,0,.063,h,.071,wood)
        block(p,h,0,.077,.018,.083,snow)
      }
      for(const y of [.108,.264])block(w*.5,y,.051,w,.056,.039,0x806049)
      block(w*.5,.298,.051,w,.016,.046,snow)
      shadow(w*.5,.009,0,w*.659,.28)
    })
  }
  function willow(x,z,s){
    shadow(x,.012,z,1.11*s,.72*s)
    const foot=point(x,0,z), fork=point(x+.056*s,.644*s,z-.071*s)
    rod(foot,fork,s*.093,s*.067,wood)
    // Pollarded willow branches head almost straight up after each cut.
    function twig(root,angle,length,r,n){
      const tilt=n>1?.39+rand()*.25:.917
      const tip=v(Math.sin(angle)*tilt,.96,Math.cos(angle)*tilt).multiplyScalar(length).add(root)
      rod(root,tip,r,.46*r,0x423a35,3)
      if(n>1){
        twig(tip,angle+.26+rand()*.93,length*.62,r*.63,n-1)
        twig(tip,angle-.37-rand()*.92,length*.74,r*.52,n-1)
      }
    }
    for(let i=0;i<7;i++)twig(fork,2*pi*i/7,(.38+rand()*.26)*s,s*.034,3)
  }
  function fir(x,z,s){
    shadow(x,.015,z,.65*s,.59*s)
    tower(x,0,z,.052*s,.03*s,.68*s,wood)
    const p=(u,h,d)=>point(x+u*s,h*s,z+d*s)
    tower(x,.17*s,z,.196*s,.012*s,1.12*s,0x303729)
    for(let j=0;j<6;j++){
      const y=.23+.172*j, r=.48-.069*j
      for(let i=0;i<8;i++){
        const f=2*pi*(i+rand()*.34)/8
        const k=r*(.85+.3*rand()),dx=Math.cos(f),dz=Math.sin(f)
        const up=.13+.07*rand()
        const branch=(t,side,bend)=>{
          const u=k*(.16+.597*t)*side
          return p(t*k*dx-u*dz,y+up*(1-2*t)+bend,t*k*dz+u*dx)
        }
        const a=branch(0,-1,0),b=branch(0,1,0)
        const d=branch(1,-1,rand()*.12),e=branch(1,1,rand()*.12)
        const col=tint(0xc7e2fd).multiplyScalar(.45+.24*rand()+.063*j)
        push(pine,a,col,0,0)
        push(pine,b,col,1,0)
        push(pine,d,col,0,1)
        push(pine,b,col,1,0)
        push(pine,e,col,1,1)
        push(pine,d,col,0,1)
      }
    }
  }
  for(const side of [-1,1]){
    const row=side*5.13
    fence(row,-2.15,6,-pi*.5+side*.058)
    fence(row,3.67,5,-pi*.5-side*.07)
    for(const [z,s] of [[-4.99,1.27],[-3.94,1.43],[-2,.83],[.88,1.32],[4.34,1.34],[5.54,1.09],[6.82,1.36]]){
      fir(row+side*(rand()*.55-.16),z+rand()*.41,s)
      fir(row+side*.91,z-.35,s*1.33)
    }
    willow(row,-.826,1.17)
    willow(row,5.1,.78)
    willow(row*.754,6.73,1.08)
    for(const x of [1.69,2.79,3.29,4.88])fir(side*x,6.84+.35*rand(),1+rand()*.45)
    for(const x of [.74,1.29,2.13,2.74,3.3])fir(side*x,-5.92+rand()*.21,.76+rand()*.29)
  }
  fence(-4.91,6.004,7,.018)
  fence(1.312,6.046,7,.09)

  for(const batch of batches){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(batch.positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(batch.colors,batch===soft?4:3))
    if(batch.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2))
    if(batch===solid||batch===walls||batch===pine)g.computeVertexNormals()
    const mesh=new T.Mesh(g,batch.material)
    shell.add(mesh)
  }
}
