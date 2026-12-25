// A tidal Maine inlet at blue hour. One panoramic strip behind the
// louvres keeps the shoreline continuous across the three window openings.
// The barn's faces are used both for WebGL batches and by the no-GL painter.
import * as T from 'three'
import {publicRoom} from './tap-art.js'
import {ageingHouse} from './timber-art.js'
import {frostPan,frostPanFlat} from './frost-pan.js'
import {joBench} from './jo-art.js'
import {weekendPour} from './weekend-art.js'

const {sin,cos,PI,abs,min,max}=Math
const tau=PI*2
const seq=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function art(w,h,paint){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  // These one-off texture generators read pixels back to stipple the grain.
  // Keep that work away from the GPU driving the player's camera.
  paint(c.getContext('2d',{willReadFrequently:true}),w,h)
  return c
}
function fill(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function grad(c,x,y,u,v,...cols){
  const g=c.createLinearGradient(x,y,u,v)
  cols.forEach((a,i)=>g.addColorStop(i/(cols.length-1),a))
  return g
}
function spot(c,x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00')
  fill(c,x-r,y-r,2*r,2*r,g)
}
function oval(c,x,y,a,b,col){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,0,0,tau);c.fill()
}
function stroke(c,x,y,u,v,col,width=1){
  c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=width;c.stroke()
}
function label(c,str,x,y,w,font,col){
  c.font=font;c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(str,x,y,w)
}
function grain(c,r,s){
  const {width:w,height:h}=c.canvas,img=c.getImageData(0,0,w,h),p=img.data
  for(let i=0;i<p.length;i+=4){
    const v=s*(r()+r()-1)
    for(let j=0;j<3;j++)p[i+j]+=v
  }
  c.putImageData(img,0,0)
}
function bay(c,w,h){
  const r=seq(505)
  const horizon=h*.602
  fill(c,0,0,w,h,grad(c,0,0,0,horizon,'#101832','#284262','#466893','#aab1bf','#ffbf89'))
  spot(c,w*.49,horizon,420,'#ffa05a87')
  for(let i=0;i<165;i++){
    const x=r()*w,y=r()*horizon
    oval(c,x,y,1.5,1.5,'#fffdcd66')
    oval(c,x,y-60,4+r()*140,r()*6,'#1029470d')
  }
  const ridge=(y,col,s)=>{
    c.fillStyle=col;c.beginPath();c.moveTo(0,horizon)
    for(let x=0;x<w+4;x+=3){
      const z=y+sin(x*.014+s)*12+sin(x*.035+s)*9+sin(x*.008+s)*16
      c.lineTo(x,z-r()*8)
    }
    c.lineTo(w,horizon);c.fill()
  }
  ridge(horizon-42,'#6c7285',1);ridge(horizon-17,'#354b64',.1)
  fill(c,0,horizon,w,h-horizon,grad(c,0,horizon,0,h,'#92a5be','#3a617b','#1c3143'))
  for(let i=0;i<2400;i++){
    const x=r()*w,y=r()*(h-horizon)
    fill(c,x,y+horizon,(1+y*.1)*r(),.8+r()*2,r()<.5?'#a5bfd43a':'#0f1c364d')
  }
  for(let i=0;i<80;i++){
    const x=r()*w,y=horizon-r()*9
    spot(c,x,y,5,'#f9ae56');oval(c,x,y,1.6,1.6,'#ffefac')
    for(let j=0;j<6;j++)fill(c,x-r()*4,horizon+r()*30,2+r()*8,1,'#ffb95b8c')
  }
  // A low rocky point with a keeper’s cottage and a tapered white tower.
  c.save();c.translate(w*.5,horizon+41)
  oval(c,0,0,149,16,'#162638');oval(c,7,-10,104,9,'#444958')
  for(let i=0;i<44;i++)oval(c,240*r()-120,10*r()-9,r()*18+4,r()*8+3,r()>.55?'#212f3b':'#354351')
  fill(c,28,-46,53,32,'#ccc3b5')
  stroke(c,28,-46,82,-46,'#482733',12)
  stroke(c,27,-50,81,-50,'#ced1c6',3)
  for(let i=0;i<3;i++)fill(c,36+i*15,-38,7,11,'#ffda91')
  c.beginPath();c.moveTo(-25,-11);c.lineTo(-13,-112);c.lineTo(13,-112);c.lineTo(25,-11)
  c.fillStyle=grad(c,-22,0,22,0,'#3e5872','#f7dac1','#fff1cc');c.fill()
  for(let i=0;i<3;i++)fill(c,-6,-92+i*30,6,10,'#15283c')
  fill(c,-23,-116,46,8,'#182638');fill(c,-14,-140,28,24,'#132338')
  fill(c,-11,-138,22,20,'#ffb845')
  stroke(c,-19,-140,0,-154,'#272536',5);stroke(c,0,-154,19,-140,'#272536',5)
  stroke(c,0,-148,0,-161,'#151e2d',3)
  spot(c,0,-128,48,'#ffad4a9c');oval(c,0,-128,8,7,'#fff0b8')
  for(let i=0;i<58;i++)fill(c,r()*29-16,16+r()*150,r()*12+4,1+r()*2,'#ffb64188')
  c.restore()
  for(const side of [0,1])for(let i=0;i<74;i++){
    const x=side*w+(side?-1:1)*r()*w*.32,y=horizon+102+80*r(),z=72+220*r()
    for(let j=0;j<11;j++){
      const a=(.1+j/10)*.135*z
      c.fillStyle='#101f31';c.beginPath()
      c.moveTo(x,y-z+j*z/12);c.lineTo(x-a,y-z+(j+3)*z/12);c.lineTo(x+a,y-z+(j+3)*z/12);c.fill()
      stroke(c,x-a,y-z+(j+2.7)*z/12,x,y-z+(j+.5)*z/12,'#657994',1.5)
    }
  }
  for(let i=0;i<270;i++)oval(c,r()*w,r()*h,1+r(),1+r(),'#c7e5ff99')
  grain(c,r,10)
}
function wood(c,w,h,n=7){
  const r=seq(119+n)
  fill(c,0,0,w,h,'#663a20')
  for(let j=0;j<n;j++){
    const x=j*w/n,end=w/n
    fill(c,x,0,end,h,grad(c,x,0,x+end,0,'#371e15','#794b2e','#966342','#774328','#462a1b'))
    for(let i=0;i<end*2;i++){
      const u=x+end*r(),s=r()*.018,phase=r()*6
      c.beginPath();c.moveTo(u,0)
      for(let y=0;y<=h;y+=18)c.lineTo(u+2.4*sin(s*y+phase)+1.5*r(),y)
      c.lineWidth=.4+r()*2;c.strokeStyle=r()<.6?'#2610084c':'#e9bb790f';c.stroke()
    }
    fill(c,x,0,end,h,'rgba(24,18,13,'+(.04+r()*.28)+')')
    for(let i=0;i<2;i++){
      const a=x+end*(r()*.6+.2),b=h*r(),d=2+r()*5
      oval(c,a,b,d*1.4,d*2.6,'#2606004e')
      oval(c,a,b,d,d*1.7,'#25130d97')
    }
    fill(c,x,0,2,h,'#150c09b3')
    for(const y of [16,h-24,h*.5])oval(c,x+end/5,y,2.8,3,'#191010cd')
  }
  grain(c,r,34)
}
function wall(c,w,h){
  wood(c,w,h,20)
  fill(c,0,0,w,h,grad(c,0,0,0,h,'#0d0b0bc2','#21110d33','#20100d5a','#130c0dc8'))
  for(const x of [.2,.8])spot(c,x*w,h*.4,h*.48,'#ff992c51')
}
function tiles(c,w,h){
  const r=seq(101)
  fill(c,0,0,w,h,'#392922')
  for(let i=0;i<20;i++)for(let j=0;j<19;j++){
    const x=i*w/20,y=j*h/19
    fill(c,x+1,y+1,w/20-2,h/19-2,'hsl(20 28% '+(21+9*r())+'%)')
    fill(c,x+2,y+2,1,h/19-4,'#f1cec542')
    fill(c,x+2,y+2,w/20-4,1,'#ffe4c647')
    for(let k=0;k<7;k++)spot(c,x+r()*51,y+r()*51,11+r()*34,r()>.6?'#aea08d16':'#19110f1c')
  }
  fill(c,0,0,w,h,grad(c,0,0,w,0,'#100907c2','#1e100836','#19130934','#130b0be3'))
  fill(c,0,0,w,h,grad(c,0,0,0,h,'#183049ab','#1c191400','#1109078c'))
  for(const x of [w*.19,w*.81])for(const y of [h*.16,h*.8])spot(c,x,y,196,'#ffc06165')
  for(const x of [130,901]){
    c.save();c.translate(x,165);c.scale(1,1.21)
    spot(c,0,0,158,'#100a05ff')
    for(let i=0;i<12;i++)oval(c,0,0,124-i*4,106-i*3,'#100d0e1e')
    c.restore()
  }
  for(let i=0;i<16;i++)fill(c,w*.228+i*3,h*.315+i*3,w*.544-i*6,h*.37-i*6,'#10090616')
  grain(c,r,25)
}
function sign(c,s,tint){
  const {width:w,height:h}=c.canvas
  fill(c,0,0,w,h,tint)
  fill(c,0,0,w,h,grad(c,0,0,0,h,'#e9cca94d','#4f403100','#1715147d'))
  c.strokeStyle='#dec899';c.lineWidth=4;c.strokeRect(7,7,w-14,h-14)
  for(const x of [22,w-22])oval(c,x,h/2,4,4,'#ffc376')
  label(c,s,w/2,h/2+3,w*.74,'bold 79px Georgia','#fff3cb')
  grain(c,seq(31),23)
}
function face(c,v,oak){
  const s=c.canvas.width,m=s/2
  c.drawImage(oak,0,0,s,s)
  fill(c,0,0,s,s,'#f6ba5d38')
  const r=seq(98)
  for(let i=0;i<290;i++){
    const x=r()*s,y=r()*s,b=3+18*r()
    oval(c,x,y,b*r(),b,r()>.5?'#f2dfbd10':'#1a080913')
  }
  for(let i=0;i<78;i++){
    const x=r()*s,y=r()*s
    stroke(c,x,y,x+r()*42-21,y+r()*19-5,'#edc28f36',1+r())
  }
  const shade=c.createRadialGradient(m,m,0,m,m,m)
  shade.addColorStop(0,'#10080600');shade.addColorStop(.77,'#2b140d00');shade.addColorStop(.97,'#120b07b0')
  fill(c,0,0,s,s,shade)
  c.save()
  c.translate(m,m)
  c.shadowColor='#22160d';c.shadowBlur=5
  label(c,v.number,0,-109,246,'500 177px Caveat, cursive','#ffefcc')
  label(c,v.name,0,12,349,'500 56px Caveat, cursive','#fae7cd')
  if(v.signed||v.customer){
    label(c,v.customer?'For '+v.customer:'Jules & Nell',v.customer&&v.mark?-35:0,75,v.customer&&v.mark?209:311,'500 51px Caveat, cursive','#ffd884')
    stroke(c,-143,106,130,100,'#f1c15bcb',3)
  }
  if(v.mark){
    c.save()
    if(v.customer){c.translate(148,19);c.scale(.61,.61)}
    else if(v.signed){c.translate(119,65);c.scale(.68,.68)}
    c.beginPath();for(const [u,w] of v.mark)c.lineTo((u-.5)*141-61,66+w*82)
    c.lineWidth=9;c.lineCap=c.lineJoin='round';c.strokeStyle='#fffad3';c.stroke();c.restore()
  }
  stroke(c,-96,-24,97,-29,'#fdf4d297',4)
  c.restore()
}

export function frostBarn(canvas,real,invalidate){
  const ctx=real?null:canvas.getContext('2d')
  const scene=new T.Scene()
  scene.background=new T.Color(0x23150e)
  scene.fog=new T.FogExp2(0xc9bdad,.036)
  const deck=art(1024,1024,tiles),boards=art(1024,512,wall),oak=art(512,512,wood)
  const beam=art(128,512,(c,w,h)=>wood(c,w,h,1))
  const signs=['BAY','HILL','MARGOT'].map((s,i)=>art(400,112,c=>sign(c,s,['#16464a','#8d3121','#603d25'][i])))
  const harbor=art(2048,860,bay)
  const head=art(512,512,()=>{})
  const iron='#372f29',brass='#bf7d37',dusk='#190f0a',snow='#cce4fa'
  const materials=new Map(),textures=new Map(),batches=new Map(),flat=[]
  let headKey='',gone=false
  const dynamic=[]
  function put(tex,pts,tint=1,kind=0,segments=1){
    const row={tex,pts,tint,kind,segments}
    flat.push(row)
    return row
  }
  // Quads in upper-left, upper-right, lower-right, lower-left order.
  const front=(x,y,z,w,h,tex,t=1,k=0,n=1)=>put(tex,
    [[x-w/2,y+h/2,z],[x+w/2,y+h/2,z],[x+w/2,y-h/2,z],[x-w/2,y-h/2,z]],t,k,n)
  const top=(x,y,z,w,d,tex,t=1,n=1)=>put(tex,
    [[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],t,0,n)
  const side=(x,y,z,d,h,tex,t=1,n=1)=>put(tex,
    [[x,y+h/2,z-d/2],[x,y+h/2,z+d/2],[x,y-h/2,z+d/2],[x,y-h/2,z-d/2]],t,0,n)
  const block=(x,y,z,w,h,d,tex,t=1,rot=0)=>{
    const begin=flat.length
    for(const j of [-1,1]){
      front(0,0,j*d/2,w,h,tex,t)
      side(j*w/2,0,0,d,h,tex,t*.67)
      top(0,j*h/2,0,w,d,tex,j<0?t*.41:t*1.35)
    }
    for(const row of flat.slice(begin))for(const p of row.pts){
      const [u,v]=p
      p[0]=x+u*cos(rot)-v*sin(rot);p[1]=y+u*sin(rot)+v*cos(rot);p[2]+=z
    }
  }
  const oakStrip=art(512,128,c=>{c.translate(512,0);c.rotate(PI/2);c.drawImage(beam,0,0)})
  front(0,2.02,-4.36,7,2.94,harbor,1,1,6)
  top(0,0,0,8.84,8.55,deck,1,8)
  // One opening, without a plane across the threshold. Both rooms are
  // rendered from the same camera. This wall is visible from either side.
  front(0,4.3,4.26,8.84,3,boards,.67,0,4)
  for(const s of [-1,1])front(2.86*s,1.4,4.26,3.12,2.8,boards,.67,0,3)
  front(0,.52,-4.25,8.84,1.04,boards,.65,0,3)
  front(0,4.6,-4.25,8.84,2.53,boards,.6,0,3)
  const slope=Math.atan(1.9/4.4)
  for(const s of [-1,1]){
    const x=s*1.47
    front(s*3.47,2.18,-4.25,1.91,2.4,boards,.86,0,3)
    side(s*4.41,2,0,8.6,4.1,boards,.8,5)
    put(boards,[[0,5.81,-4.4],[s*4.55,3.85,-4.4],[s*4.55,3.85,4.4],[0,5.81,4.4]],.37,0,4)
    for(const z of [-4.06,-1.7,.76,3.69]){
      block(s*4.21,1.95,z,.24,3.9,.23,beam,.8)
      block(s*3.75,3.03,z,1.54,.16,.2,oakStrip,.92,s*-.835)
      block(s*2.16,4.64,z,4.91,.227,.16,oakStrip,.95,-s*slope)
      block(s*1.8,4.17,z,.15,1.3,.18,beam,.73)
      if(s>0)block(0,3.56,z,8.71,.224,.227,oakStrip,.8)
    }
    for(const gx of [.46,2.5])block(s*gx,2.15,-4.15,.154,2.53,.16,beam,.84)
    for(const y of [1.03,2.73,3.35])block(x,y,-4.15,2.19,.126,.17,oakStrip,.83)
    for(const xx of [-.37,.37])block(x+xx,3.04,-4.17,.047,.54,.086,iron)
    block(x,1.02,-4.005,2.13,.085,.31,oakStrip)
    top(x,1.067,-4.185,2.08,.19,snow,.84)
    for(const j of [-1,1])block(x+j*.966,1.893,-4.06,.058,1.62,.06,iron)
    // Slats turn together around a horizontal steel spindle.
    for(let i=0;i<7;i++){
      const y=1.208+i*.228
      const slat=front(x,y,-4.096,1.923,.226,oakStrip,.76+(i%3)*.08)
      const edge=front(x,y+.11,-4.07,1.92,.011,snow,.71)
      dynamic.push({s,x,y,slat,edge})
    }
    block(x,.812,-3.914,1.67,.432,.078,dusk)
    front(x,.812,-3.87,1.637,.41,signs[s>0?1:0],1,1,2)
    for(const j of [-1,1]){
      block(x+j*.79,1.94,-3.944,.037,1.63,.035,iron)
      block(x+j*.79,1.235,-3.903,.074,.226,.071,brass)
    }
    for(const z of [-2.99,2.15])block(s*4,3.74,z,.085,.085,2.11,iron)
    block(s*4.13,1.46,0,.055,.056,8.42,brass,.8)
    block(s*4.11,1.343,0,.066,.065,8.42,iron)
    for(let i=0;i<7;i++)block(s*4.115,1.411,-3.72+i*1.2,.079,.228,.061,iron)
    for(let i=1;i<=3;i++)block(s*(.45+i*.92),1.78,4.07,.13,3.5,.16,beam)
  }
  for(const y of [1.02,3.34])block(0,y,-4.13,5.33,.116,.18,oakStrip)
  // Lamps. Profiles modelled as rings, plus a soft billboard halo.
  const aura=art(192,192,c=>{
    spot(c,96,96,96,'#ffba4d55');spot(c,96,96,49,'#fff4bb82');spot(c,96,96,18,'#fffed2ee')
  })
  const shade=(x,z)=>{
    block(x,3.32,z,.021,.726,.021,iron)
    const rings=[[.023,3.13],[.059,3.08],[.064,3.012],[.231,2.927],[.236,2.901],[.02,2.9],[.072,2.812],[.042,2.771],[.005,2.761]]
    for(let i=0;i<16;i++){
      const q=(j,i)=>[x+rings[j][0]*cos(i*tau/16),rings[j][1],z+rings[j][0]*sin(i*tau/16)]
      for(let j=1;j<rings.length;j++)put(j<4?iron:j===4?brass:'#fff5cf',
        [q(j-1,i),q(j-1,i+1),q(j,i+1),q(j,i)],1,j>=4?1:0)
    }
    front(x,2.8,z+.086,1.67,1.67,aura,1,2)
  }
  for(const x of [-2.79,2.79])for(const z of [-2.65,2.65])shade(x,z)
  shade(0,-.2)
  for(const z of [-2.65,2.65,-.2])block(0,3.686,z,8.57,.066,.068,iron)
  // The travelling crate and the numbered local counterpart.
  function turn(start,x,z,yaw){
    for(const f of flat.slice(start))for(const p of f.pts){
      const [u,,v]=p
      p[0]=x+u*cos(yaw)+v*sin(yaw);p[2]=z+v*cos(yaw)-u*sin(yaw)
    }
  }
  const cask=flat.length
  for(const s of [-1,1]){
    block(0,.208,s*.59,1.49,.18,.26,oakStrip,.81)
    block(s*.53,.119,0,.28,.235,1.62,beam,.94)
    for(const j of [-1,1])block(s*.42,.369,j*.596,.32,.14,.25,oakStrip,1,s*.584)
  }
  const barrel=(r,z,i)=>[r*sin(i*tau/36),1+r*cos(i*tau/36),z]
  const profile=[[.644,-.89],[.676,-.7],[.707,-.428],[.732,0],[.707,.428],[.676,.7],[.644,.89]]
  for(let i=0;i<36;i++){
    for(let k=1;k<profile.length;k++){
      const [r,z]=profile[k-1],[r2,z2]=profile[k]
      put(beam,[barrel(r,z,i),barrel(r,z,i+.991),barrel(r2,z2,i+.991),barrel(r2,z2,i)],.9+.29*sin(i*73))
    }
    for(const s of [-1,1])for(const [r,z] of [[.665,.852],[.716,.495],[.742,.207]]){
      put(iron,[barrel(r,s*z-.042,i),barrel(r,s*z-.042,i+1),barrel(r,s*z+.042,i+1),barrel(r,s*z+.042,i)])
    }
    for(const s of [-1,1])put(iron,[barrel(.66,s*.9,i),barrel(.66,s*.9,i+1),barrel(.594,s*.9,i+1),barrel(.594,s*.9,i)])
  }
  front(0,1,.886,1.247,1.247,head,1,3,3)
  front(0,1,-.881,1.27,1.27,head,1,3,3)
  // Rings around the Y axis define the glass shoulders and brass fittings.
  function spindle(x,y,z,rings,n,finish,across=false){
    for(let i=0;i<n;i++){
      const p=(a,k)=>{
        const [h,r]=rings[k],u=r*sin(tau*a/n),v=r*cos(tau*a/n)
        return across?[x+u,y+v,z+h]:[x+u,y+h,z+v]
      }
      for(let k=1;k<rings.length;k++){
        put(finish(k,i),[p(i,k-1),p(i+1,k-1),p(i+1,k),p(i,k)],.9+.14*cos((i-2)*tau/n))
      }
    }
  }
  for(let i=0;i<12;i++){
    const [x,y]=barrel(.628,0,i*3+.6)
    if(real)spindle(x,y,.9,[[0,.013],[.008,.009],[.008,.0001]],6,()=>i%3?'#70543c':'#ad8557',true)
  }
  spindle(.154,.697,.881,[[0,.077],[.031,.077],[.038,.031],[.101,.03],[.118,.042],[.163,.042],[.181,.017],[.181,0]],12,()=>brass,true)
  spindle(.154,.645,1.019,[[-.048,.035],[-.03,.035],[-.029,.025],[.078,.026],[.09,.036],[.105,.036],[.112,.021],[.164,.021]],10,()=>brass)
  block(.154,.807,1.019,.117,.026,.038,'#72361e')
  turn(cask,3.18,-2.88,-.424)
  const crate=flat.length
  for(const z of [-.374,.374]){
    block(0,.581,z,1.33,.098,.954,oakStrip)
    for(const x of [-.517,.517])block(x,.27,z,.127,.56,.13,beam)
    block(0,.188,z,1.117,.081,.078,oakStrip,.84)
  }
  block(0,.904,0,1,.571,.757,oak)
  for(const y of [.673,1.144])block(0,y,.407,1.06,.082,.063,oakStrip)
  for(const j of [-1,1])block(j*.429,.927,.418,.064,.58,.033,iron)
  front(0,.912,.39,.75,.238,signs[2],1,1,2)
  for(const i of [-1,0,1]){
    const wax=i<0?'#a34621':brass
    const neck=[[0,.064],[.11,.064],[.133,.056],[.163,.031],[.176,.026],[.272,.024],[.276,.031],[.299,.031],[.305,0]]
    spindle(.207*i,1.18,i===0?.09:-.062,neck,real?14:8,(k,j)=>k>5?wax:j===2?'#596144':'#1d2114')
  }
  turn(crate,-3.212,-3.163,.413)
  const cellar=ageingHouse({real,flat,front,put,side,top,block,turn,spindle,shade,art,
    seq,spot,oval,stroke,fill,label,grad,grain,sign,boards,oak,beam,oakStrip,iron,brass,dusk,aura})
  const pub=publicRoom({real,flat,front,put,side,top,block,turn,spindle,shade,art,
    seq,spot,oval,stroke,fill,label,grad,grain,sign,boards,oak,beam,oakStrip,iron,brass,harbor,cellar})
  const circles=cellar.circleHeads
  circles.add(head)
  function texture(tex){
    if(typeof tex==='string')return null
    if(!textures.has(tex)){
      const t=new T.CanvasTexture(tex)
      t.anisotropy=2
      textures.set(tex,t)
    }
    return textures.get(tex)
  }
  function batch(){
    const white=art(1,1,c=>fill(c,0,0,1,1,'#ffffff'))
    for(const f of flat){
      const tex=typeof f.tex==='string'?white:f.tex
      let list=batches.get(tex)
      if(!list)batches.set(tex,list=[])
      list.push(f)
    }
    for(const [tex,list] of batches){
      const map=texture(tex),P=[],C=[],uv=[],tri=[],norm=[]
      for(const f of list){
        const i=P.length/3
        const a=f.pts[0],b=f.pts[1],d=f.pts[2]
        const ab=new T.Vector3().fromArray(b).sub(new T.Vector3().fromArray(a))
        const ac=new T.Vector3().fromArray(d).sub(new T.Vector3().fromArray(a))
        const n=ab.cross(ac).normalize()
        const rgb=typeof f.tex==='string'?new T.Color(f.tex).convertLinearToSRGB():new T.Color(1,1,1)
        for(const p of f.pts){
          P.push(...p);norm.push(n.x,n.y,n.z)
          C.push(rgb.r*f.tint,rgb.g*f.tint,rgb.b*f.tint)
        }
        uv.push(0,1,1,1,1,0,0,0)
        tri.push(i,i+1,i+2,i+2,i+3,i)
        f.index=i
      }
      const geo=new T.BufferGeometry()
      for(const [name,nums,n] of [['position',P,3],['color',C,3],['normal',norm,3],['uv',uv,2]])geo.setAttribute(name,new T.Float32BufferAttribute(nums,n))
      geo.setIndex(tri)
      const mat=new T.ShaderMaterial({
        uniforms:{map:{value:map},mist:{value:.036}},
        vertexColors:true,side:T.DoubleSide,transparent:tex===aura,depthWrite:tex!==aura,
        vertexShader:`varying vec3 p,t,n;varying vec2 coord;
          void main(){p=position;t=color;n=normal;coord=uv;
            gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
        fragmentShader:`uniform sampler2D map;uniform float mist;varying vec3 p,t,n;varying vec2 coord;
          void main(){
            vec4 diffuse=texture2D(map,coord)*vec4(t,1.);
            ${circles.has(tex)?'if(distance(coord,vec2(.5))>.498)discard;':''}
            vec3 V=cameraPosition-p;
            float dist=length(V);
            V=normalize(V);
            vec3 N=dot(V,n)<0.?-n:n;
            vec3 R=reflect(-V,N);
            vec3 Q=vec3((p.x<0.?-1.:1.)*2.79,2.85,(p.z<0.?-1.:1.)*2.65);
            vec3 A=vec3(0.,2.86,-.2);
            // The second set of pendant lamps lights the cellar. Keep
            // light falloff continuous across both faces of the doors.
            float cellar=smoothstep(3.8,5.8,p.z);
            float sx=p.x<0.?-1.:1.;
            Q=mix(Q,vec3(sx*3.24,2.84,sx<0.?5.05:6.28),cellar);
            A=mix(A,vec3(0.,2.862,7.18+3.92*smoothstep(9.,10.8,p.z)),cellar);
            float tap=smoothstep(4.24,5.38,-p.x);
            Q=mix(Q,vec3(-8.4,2.83,7.73),tap);
            A=mix(A,vec3(-8.4,2.83,5.47),tap);
            vec3 a=Q-p,b=A-p;
            float d=dot(a,a),e=dot(b,b);
            vec3 L=normalize(a),K=normalize(b);
            float warm=(.56+.52*max(dot(N,L),0.))/(.68+.46*d)+(.49+.51*max(dot(N,K),0.))/(1.+.36*e);
            warm*=1.-.43*tap;
            float cold=max(0.,dot(N,normalize(vec3(.1,.36,-.9))))*(1.-smoothstep(-4.3,3.,p.z));
            vec3 amb=vec3(.52,.58,.69)+vec3(1.,.63,.27)*warm+vec3(.35,.54,.74)*cold;
            amb+=cellar*(vec3(.17,.088,.024)+vec3(.8,.50,.28)*
              max(0.,dot(N,normalize(vec3(-sx*.3,.57,-.87))))/(1.+.17*abs(p.z-8.85)));
            amb+=tap*(vec3(.075,.025,.018)+vec3(.25,.22,.16)*
              max(0.,dot(N,normalize(vec3(.75,.45,.15))))/(1.+.15*abs(p.x+8.1)));
            amb*=.72+.28*smoothstep(.01,.69,p.y);
            float shine=pow(max(dot(R,L),0.),12.)/(1.+d*.22)+pow(max(dot(R,K),0.),15.)/(1.+e*.12);
            shine*=1.-.52*tap;
            vec3 finalColor=diffuse.rgb*amb+vec3(1.,.67,.34)*shine*.12;
            ${tex===white?`
              finalColor+=vec3(.9,.6,.25)*shine*.31+vec3(.23,.28,.39)*pow(max(R.y,0.),10.)*.57;
              if(t.g>.69)finalColor=max(finalColor,diffuse.rgb);`:''}
            ${tex===cellar.floor||tex===pub.deck?`
              finalColor=diffuse.rgb*(.97+.39*warm)+vec3(.24,.15,.08)*shine;
              finalColor+=vec3(.1,.105,.12)*max(0.,R.y)*(.5+diffuse.g);`:''}
            ${tex===deck?`
              finalColor=diffuse.rgb*(.96+.27*warm)+vec3(.24,.15,.08)*shine;
              finalColor+=vec3(.1,.17,.22)*smoothstep(.5,.95,-R.z)*(.6+diffuse.g);
            `:''}
            ${tex===harbor||tex===aura||pub.bright.has(tex)||tex===cellar.signboard||tex===cellar.ship||signs.includes(tex)?'finalColor=diffuse.rgb;':''}
            gl_FragColor=vec4(mix(finalColor,mix(vec3(.78,.75,.70),vec3(.42,.30,.19),cellar),1.-exp(-mist*mist*dist*dist*(1.-.66*cellar))),diffuse.a);
          }`
      })
      const mesh=new T.Mesh(geo,mat)
      // Cellar geometry is appended to each existing material batch.
      // Skip its full vertex range while the opening is out of sight.
      const first=list.findIndex(f=>f.cellar)
      mesh.userData.barn=(first<0?list.length:first)*6
      const wing=list.findIndex(f=>f.pub)
      mesh.userData.cellar=(wing<0?list.length:wing)*6
      // Case hardware occupies the tail of existing batches. A free shift
      // submits no extra triangles or material passes.
      const crate=list.findIndex(f=>f.caseOnly)
      mesh.userData.counter=crate<0?Infinity:crate*6
      mesh.frustumCulled=first===0
      if(tex===aura)mat.forceSinglePass=true
      materials.set(tex,mesh);scene.add(mesh)
      for(const f of list)f.pos=geo.attributes.position
    }
  }
  if(real)batch()
  const pan=real?frostPan(scene):frostPanFlat(ctx)
  let painter=null,weekend,bench
  // Keep the background behind its frame even when a player turns to look
  // obliquely through the shutters on a device without WebGL.
  if(!real)for(const f of flat){
    f.layer=f.order??(f.tex===harbor?5:[boards,deck,cellar.brick,cellar.floor,pub.deck].includes(f.tex)?4:
      f.pts.every(p=>p[2]<-3.84)?(f.kind===1?2:3):0)
  }
  const flatDraw=!real?flatRenderer(canvas,ctx,flat,circles,aura):null
  document.fonts.load('500 80px Caveat').then(()=>{if(!gone){headKey='';invalidate()}},()=>{})
  function draw(v,t,motion,project,cacheId,yaw,openings,z=0,x=0,camera){
    const lesson=v.lesson||{...v,second:48}
    const w=v.weekend,o=w?null:v.caseOrder,boxed=!!o?.bottled
    if(pub.update(v.pub,tex=>{if(real)texture(tex).needsUpdate=true},headKey==='',o,w))painter=null
    if(cellar.update(lesson,tex=>{if(real)texture(tex).needsUpdate=true},headKey==='',o,t,motion,w))painter=null
    const index=o?.marked??0
    const barnHead=o?{number:o.numbers[index],name:o.names[index],mark:o.mark,customer:o.marked==null?'':o.who}:v
    const key=JSON.stringify([barnHead.number,barnHead.mark,barnHead.name,barnHead.signed,barnHead.customer])
    if(key!==headKey){
      face(head.getContext('2d'),barnHead,oak);headKey=key
      if(real)texture(head).needsUpdate=true
      painter=null
    }
    for(const d of dynamic){
      const open=openings[d.s<0?'left':'right'],a=.045+open*1.424
      const q=.112*cos(a),z=.112*sin(a)
      for(const f of [d.slat,d.edge]){
        const tip=f===d.edge
        for(let j=0;j<4;j++){
          const top=j<2,p=f.pts[j],s=top||tip?1:-1
          p[1]=d.y+s*q+(tip?(top?.001:-.012):0)
          p[2]=-4.096+s*z+(tip?.007:0)
          if(real)f.pos.setXYZ(f.index+j,...p)
        }
        if(real)f.pos.needsUpdate=true
      }
    }
    const mist=.015+.042*v.steam
    if(real){
      const barn=x> -4.24&&z<4.06&&closedDoor(clipDoor(project),canvas.width,canvas.height)
      const cellar=x> -4.0&&closedDoor(clipDoor(project,true),canvas.width,canvas.height)
      for(const mesh of materials.values()){
        mesh.material.uniforms.mist.value=mist
        const count=barn?mesh.userData.barn:cellar?mesh.userData.cellar:boxed?Infinity:mesh.userData.counter
        mesh.geometry.setDrawRange(0,count)
        mesh.visible=count!==0
      }
      scene.fog.density=mist
    }else{
      const id=[cacheId,openings.left,openings.right,v.steam,canvas.width,canvas.height,boxed].join(':')
      flatDraw(project,painter!==id,yaw,z,x,boxed)
      painter=id
    }
    // The CPU painter has no depth buffer. Clip the older room's pan
    // and atmosphere at the visible opening when looking back.
    // Within the thickness of the jamb the camera is already between
    // the posts. The portal itself can be behind the near plane.
    if(w)weekend??=weekendPour(scene,canvas,ctx)
    if(real&&w?.jo?.bench)bench??=joBench(scene)
    const trial=bench?.draw(w,t,motion)
    const moving=weekend?.draw(w,t,motion,project,camera)||cellar.animating||trial
    if(!real&&x< -4.24)return moving
    if(!real&&z>4.46){
      const portal=clipDoor(project)
      if(portal.length<3)return moving
      ctx.save();ctx.beginPath()
      for(const p of portal)ctx.lineTo(p[0],p[1])
      ctx.closePath();ctx.clip()
      const more=pan.draw(v,t,motion,project)
      ctx.restore()
      return more||moving
    }
    return pan.draw(v,t,motion,project)||moving
  }
  return {draw,scene,invalidate(){painter=null},dispose(){
    gone=true;pan.dispose();weekend?.dispose();bench?.dispose()
    for(const mesh of materials.values()){mesh.material.dispose();mesh.geometry.dispose()}
    for(const tex of textures.values())tex.dispose()
  }}
}

// CPU fallback uses the same wall, face and window coordinates. Break large
// panels into smaller triangles to keep the perspective believable on turns.
function clipDoor(project,tap=false){
  const points=tap?[[5.36,0],[7.84,0],[7.84,2.8],[5.36,2.8]].map(([z,y])=>project(-4.24,y,z)):[[-1.3,0],[1.3,0],[1.3,2.8],[-1.3,2.8]].map(([x,y])=>project(x,y,4.26))
  const result=[]
  for(let i=0;i<4;i++){
    const a=points[i],b=points[(i+1)%4]
    if(a[2]>.046)result.push(a)
    if((a[2]>.046)===(b[2]>.046))continue
    const t=(.046-a[2])/(b[2]-a[2])
    result.push([0,1].map(j=>((1-t)*a[j]*a[2]+t*b[j]*b[2])/.046))
  }
  return result
}
function closedDoor(points,w,h){
  return points.length<3||points.every(p=>p[0]<0)||points.every(p=>p[0]>w)||
    points.every(p=>p[1]<0)||points.every(p=>p[1]>h)
}

function flatRenderer(canvas,ctx,flat,circles,aura){
  const cache=document.createElement('canvas'),c=cache.getContext('2d')
  const layers=[]
  for(const obj of flat){
    const {segments:n,pts:p,tex}=obj
    if(tex===aura)continue
    function point(i,j){
      const a=i/n,b=j/n
      return [0,1,2].map(k=>p[0][k]+(p[1][k]-p[0][k])*a+(p[3][k]-p[0][k])*b)
    }
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const points=n===1?p:[point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1)]
      const uv=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]].map(([u,v])=>[u/n,v/n])
      layers.push({points,uv,obj})
    }
  }
  function triangle(t,p,a,b,d){
    const [x,y,,u,v]=p[a],[x1,y1,,u1,v1]=p[b],[x2,y2,,u2,v2]=p[d]
    const det=(u1-u)*(v2-v)-(v1-v)*(u2-u)
    if(abs(det)<.000001||abs((x1-x)*(y2-y)-(y1-y)*(x2-x))<.35)return
    const m=((x1-x)*(v2-v)-(x2-x)*(v1-v))/det,n=((x2-x)*(u1-u)-(x1-x)*(u2-u))/det
    const r=((y1-y)*(v2-v)-(y2-y)*(v1-v))/det,s=((y2-y)*(u1-u)-(y1-y)*(u2-u))/det
    const X=(x+x1+x2)/3,Y=(y+y1+y2)/3
    c.save();c.beginPath()
    for(const i of [a,b,d]){
      const dx=p[i][0]-X,dy=p[i][1]-Y,k=1+.95/max(.5,Math.hypot(dx,dy))
      c.lineTo(X+k*dx,Y+k*dy)
    }
    c.clip()
    c.setTransform(m/t.width,r/t.width,n/t.height,s/t.height,x-m*u-n*v,y-r*u-s*v)
    c.drawImage(t,0,0);c.restore()
  }
  return (project,changed,yaw,cameraZ,cameraX,boxed)=>{
    if(changed){
      const w=canvas.width,h=canvas.height
      if(cache.width!==w||cache.height!==h){cache.width=w;cache.height=h}
      fill(c,0,0,w,h,'#26190f')
      const pub=cameraX< -4.24,opening=clipDoor(project,true)
      const closedPub=closedDoor(opening,w,h)
      const faces=[],inside=pub||cameraZ>4.26,portal=clipDoor(project)
      const closed=closedDoor(portal,w,h)
      for(const l of layers){
        if(l.obj.caseOnly&&!boxed)continue
        if(!pub&&cameraZ<4.06&&closed&&l.obj.cellar)continue
        if(cameraX> -4&&closedPub&&l.obj.pub)continue
        if(pub&&cameraX< -4.5&&closedPub&&!l.obj.pub&&!l.obj.junction)continue
        if(l.obj.pubSign&&pub!==(l.obj.pubSign==='pub'))continue
        if(l.obj.insideOnly!==undefined&&l.obj.insideOnly!==inside)continue
        let p=l.points.map(x=>project(...x))
        if(p.every(i=>i[2]<.08))continue
        for(let i=0;i<4;i++)p[i].push(...l.uv[i])
        if(p.some(i=>i[2]<.08)){
          const out=[]
          for(let i=0;i<4;i++){
            const a=p[i],b=p[(i+1)%4]
            if(a[2]>=.08)out.push(a)
            if((a[2]>=.08)===(b[2]>=.08))continue
            const t=(.08-a[2])/(b[2]-a[2])
            out.push(...[[((1-t)*a[0]*a[2]+t*b[0]*b[2])/.08,((1-t)*a[1]*a[2]+t*b[1]*b[2])/.08,.08,
              a[3]+(b[3]-a[3])*t,a[4]+(b[4]-a[4])*t]])
          }
          p=out
        }
        if(p.every(i=>i[0]<0)||p.every(i=>i[1]<0)||p.every(i=>i[0]>w)||p.every(i=>i[1]>h))continue
        const z=p.reduce((v,i)=>v+i[2],0)/p.length
        faces.push({p,z:z+(circles.has(l.obj.tex)?-.025:l.obj.kind===1?-.268:0),obj:l.obj,
          rank:l.obj.layer+(pub!==!!l.obj.pub?12:0)+(!inside&&l.obj.cellar||inside&&!l.obj.cellar&&l.obj.pts.every(p=>p[2]<4.24)?6:0)})
      }
      faces.sort((a,b)=>b.rank-a.rank||b.z-a.z)
      for(const f of faces){
        const {tex,tint}=f.obj,p=f.p
        c.beginPath();for(const i of p)c.lineTo(i[0],i[1])
        if(typeof tex==='string'){c.fillStyle=tex;c.fill();continue}
        if(circles.has(tex)){
          c.save()
          const P=f.obj.pts
          c.beginPath()
          for(let i=0;i<40;i++){
            const a=.5+cos(i*tau/40)*.499,b=.5+sin(i*tau/40)*.499
            const q=project(...P[0].map((u,k)=>u+(P[1][k]-u)*a+(P[3][k]-u)*b))
            c.lineTo(q[0],q[1])
          }
          c.clip()
        }
        for(let k=2;k<p.length;k++)triangle(tex,p,0,k-1,k)
        if(tint<1){
          c.beginPath();for(const i of p)c.lineTo(i[0],i[1])
          c.fillStyle='rgba(10,13,26,'+min(1,1-tint)+')';c.fill()
        }
        if(circles.has(tex))c.restore()
      }
      for(const a of flat)if(a.tex===aura){
        if(pub!==!!a.pub)continue
        const [x,y,z]=project((a.pts[0][0]+a.pts[1][0])*.5,2.8,(a.pts[0][2]+a.pts[1][2])*.5),r=min(w,h)*.8/z
        if(z>.05){
          const other=inside!==!!a.cellar
          if(other){
            if(closed)continue
            c.save();c.beginPath()
            for(const p of portal)c.lineTo(p[0],p[1])
            c.closePath();c.clip()
          }
          c.drawImage(aura,x-r/2,y-r/2,r,r)
          if(other)c.restore()
        }
      }
    }
    ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(cache,0,0)
  }
}
