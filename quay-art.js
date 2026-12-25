// The Last Crossing • A Maine quay held in long blue light.
// The horizon, far shore, and reflected lights are baked into the view
// once on resize. The cart and its changeable cargo live in front of it.
import * as T from 'three'

const {max,min,hypot,abs,sin,cos,round,PI}=Math
const TAU=PI*2
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const surface=(w,h)=>{
  const el=document.createElement('canvas')
  el.width=max(1,round(w));el.height=max(1,round(h))
  return el.getContext('2d',{willReadFrequently:true})
}
function rect(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
function oval(c,x,y,a,b,col,angle=0){
  c.fillStyle=col;c.beginPath();c.ellipse(x,y,a,b,angle,0,TAU);c.fill()
}
function poly(c,col,...pts){
  c.fillStyle=col;c.beginPath()
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.closePath();c.fill()
}
function line(c,col,n,...pts){
  c.strokeStyle=col;c.lineWidth=n;c.beginPath()
  for(let i=0;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1])
  c.stroke()
}
function grad(c,x,y,u,v,...inks){
  const g=c.createLinearGradient(x,y,u,v)
  inks.forEach((col,i)=>g.addColorStop(i/(inks.length-1),col));return g
}
function spot(c,x,y,s,col){
  const g=c.createRadialGradient(x,y,0,x,y,s)
  g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');rect(c,x-s,y-s,2*s,2*s,g)
}
function grain(c,seed,n){
  const {width:w,height:h}=c.canvas,img=c.getImageData(0,0,w,h),data=img.data
  for(let i=0;i<data.length;i+=4){
    seed=(Math.imul(seed,1664525)+1013904223)|0
    const g=((seed>>16)+(seed&65535)-32768)*n/65536
    data[i]+=g;data[i+1]+=g;data[i+2]+=g
  }
  c.putImageData(img,0,0)
}

const S=.824,C=Math.sqrt(1-S*S)
function layout(w,h){
  const s=min(w/4.92,h/4.08)
  const y=h-1.5*S*s-min(h*.19,.44*s+max(0,h-4.1*s)*.21)
  return {s,y,water:y-(1.5*S+.32)*s}
}
export function quayPoints(w,h){
  const {s,y}=layout(w,h)
  return Array.from({length:12},(_,i)=>({x:w*.5+s*(i%4-1.5),y:y+s*S*((i>>2)-1)}))
}

// The same keeper's light visible from Jo's taproom, now across open water.
// Work in shore units so even an ultra-wide window can see the cottages.
function shore(c,w,h,seed,lit){
  const sky=[
    ['#14273c','#536e89','#c69887','#ffcb87'],
    ['#292940','#59647c','#b47c79','#f3a66c'],
    ['#142b36','#486876','#849592','#efb784'],
    ['#172c49','#386085','#9896a3','#e99462'],
    ['#11303c','#3d6278','#a19085','#ffdd99'],
    ['#151d35','#414163','#8c6872','#d47656']
  ][seed%6]||['#14273c','#536e89','#c69887','#ffcb87']
  const r=rng(911+seed),ha=h*.57,scale=min(w*.00212,h*.0041)
  rect(c,0,0,w,h,grad(c,0,0,0,ha,...sky))
  const sunX=w*(.59+sin(seed*3)*.13)
  for(let i=0;i<190;i++){
    const x=w*r(),y=ha*r(),l=(.1+r()*.57)*ha
    oval(c,x,y,l,(.003+r()*.034)*ha,i%4?'#ffd19610':'#223c5526',.054*sin(x*.01)-.055)
  }
  spot(c,sunX,.94*ha,ha*1.35,'#ffa65994')
  spot(c,sunX,.87*ha,ha*.38,'#ffe5aaaf')
  oval(c,sunX,ha*.88,scale*14,scale*14,'#fff4bd')
  for(let i=0;i<3;i++){
    const col=['#957472','#554b54','#223648'][i]
    c.beginPath();c.moveTo(0,ha+3)
    for(let x=0;x<w+3;x+=1.75){
      const u=x/max(.1,scale)+i*.36
      const d=12*sin(u*.009+i*1.7)+6*sin(u*.034+i)+sin(u*.058)*3
      c.lineTo(x,ha-scale*(max(0,(1-abs(x/w-.13)*2)*22)+12+d+r()*3)*(1-i*.27))
    }
    c.lineTo(w,ha+3);c.fillStyle=col;c.fill()
  }
  const beaconX=w*.785
  // Slatted clapboard, dark north faces, and visible warm panes.
  function house(x,y,k,hue,cafe){
    c.save();c.translate(x,y);c.scale(k,k)
    rect(c,-28,-19,55,20,hue)
    rect(c,3,-19,24,20,'#1024337e')
    rect(c,-19,-29,4,9,'#283139')
    poly(c,'#17232b',-31,-18,-20,-31,15,-31,29,-18)
    poly(c,'#28313b',2,-18,15,-29,27,-18)
    line(c,'#b59b8a',1,-31,-18,-20,-31,15,-31)
    for(let j=1;j<9;j++)line(c,'#10182037',.8,-28,-2*j,27,-2*j)
    for(const i of [-23,-12,-1,11,19]){
      rect(c,i,-13,cafe==null?4:6,cafe==null?7:10,'#14212a')
      if(cafe==null){
        if(r()<.6){rect(c,i,-13,3,6,'#ffcf7c');spot(c,i+1,-10,11,'#ec7f325e')}
      }else if(lit&(1<<cafe)){
        rect(c,i,-13,5,9,'#ffe9a6');spot(c,i+2,-9,18,'#ff962985')
      }
    }
    c.restore()
  }
  for(let j=0;j<2;j++)for(let x=-19;x<w*1.05;x+=scale*(11+18*r())){
    const f=x/w
    if(f>.665&&f<.88||f>.36&&f<.63&&j)continue
    house(x,ha-scale*((1-j)*5+r()*7),scale*(.184+r()*.27),['#935737','#82473c','#e4c598','#6a6e70'][~~(r()*4)])
  }
  // Each supper served lights a particular café along the coast.
  const cafes=[.061,.166,.271,.376,.481,.917]
  const colors=['#70504a','#445265','#956e47','#4c655f','#7b463d','#a2764c']
  cafes.forEach((f,j)=>house(f*w,ha-1,scale*(.7+j%2*.08),colors[j],j))
  c.save();c.translate(beaconX,ha);c.scale(scale,scale)
  oval(c,0,0,64,9,'#1e2933')
  for(let j=0;j<60;j++)oval(c,r()*107-52,-r()*8,4+r()*9,r()*4,j%3?'#27333e':'#563f39')
  house(-22,-7,.84,'#b79065')
  poly(c,grad(c,1,0,21,0,'#f3c890','#dfc2a8','#675657','#2e3946'),2,-8,7,-64,18,-64,22,-8)
  rect(c,3,-67,19,4,'#172332')
  rect(c,6,-76,13,9,'#263342')
  rect(c,7,-75,11,7,'#ffe58a')
  for(const x of [10,15])line(c,'#ac714c',.9,x,-76,x,-68)
  poly(c,'#252736',3,-75,12,-84,22,-75)
  line(c,'#1d2b38',1.85,12,-83,12,-90)
  for(const y of [-55,-38,-21])rect(c,10,y,3,6,'#2e3940')
  spot(c,12,-71,30,'#ffaf449d');spot(c,12,-71,9,'#ffdc7c')
  oval(c,12,-71,2,2,'#fff7df')
  c.restore()
  rect(c,0,ha+scale,w,h,grad(c,0,ha,0,h,'#636e78','#455e70','#253f51','#0b2836'))
  for(let i=0;i<1500;i++){
    const y=r()*(h-ha),g=y/(h-ha),x=w*r()
    line(c,i%3?'#c7ddf228':'#09172e4f',.4+g*.97,x,ha+y,x+scale*(4+r()*16)*(g+.48),ha+y)
  }
  // Ripple the settlement's windows and the narrow vertical line of the sun.
  for(let i=-2;i<37;i++){
    const x=i===-1?sunX:i===-2?beaconX:w*r(),n=i===-1?220:i===-2?45:12
    if(i>=0&&x/w>.36&&x/w<.69)continue
    for(let j=0;j<n;j++){
      const len=j/n,u=x+(r()-.5)*(2+len*32)*scale,dy=2+len*(h-ha)*(i===-1?.99:i===-2?.65:.19)
      rect(c,u,ha+dy,(2+r()*10)*scale,max(.5,scale*.97),
        i===-1?(r()>.38?'#ffba6dac':'#ffe7ab91'):'#ffb65f7d')
    }
  }
  const flicker=rng(56)
  cafes.forEach((f,j)=>{
    if(!(lit&(1<<j)))return
    spot(c,w*f,ha-scale*7,scale*27,'#ffa4318c')
    for(let i=0;i<75;i++){
      const t=i/75,x=w*f+(flicker()-.53)*scale*(33-t*22)
      rect(c,x,ha+2+scale*t*43,(1+flicker()*7)*scale,max(.52,scale*1.4),i%3?'#ffad379e':'#ffdf92cd')
    }
  })
  // Working boats and masts on the far moorings.
  for(const f of [.04,.59,.92]){
    c.save();c.translate(w*f,ha+scale*(14+r()*22));c.scale(scale*.59,scale*.59)
    poly(c,'#182734',-24,-7,19,-7,15,0,-18,0)
    line(c,'#ccb19d',1.62,-22,-6,19,-6)
    line(c,'#2e302e',1.4,0,-8,0,-63)
    line(c,'#2e302e80',.7,-22,-8,0,-62,15,-8)
    oval(c,-1,2,20,1,'#11263795')
    c.restore()
  }
  // Gulls above the channel.
  for(let i=0;i<7;i++){
    const x=w*(.32+r()*.37),y=(.18+.36*r())*ha,d=scale*(1+r()*2.2)
    line(c,'#212733b8',max(.7,d*.4),x-d*2,y-.4*d,x-d,y-d,x,y,x+d,y-d,x+2*d,y-.8*d)
  }
}
// A small local ferry in profile. The mooring deck, wheelhouse, car door,
// rubbing strakes and ladder are built on separate layers of the plate.
function ferry(c,x,y,k,lit,arrived){
  c.save();c.translate(x,y);c.scale(k,k)
  const r=rng(204)
  for(let i=0;i<170;i++){
    const u=r()*148-75,t=1+r()*22
    rect(c,u,t,3+r()*7,.37+r()*.89,abs(u)<20&&r()<.27?'#e4b88955':'#071b2d69')
  }
  poly(c,'#283541',-79,-17,75,-18,71,-9,55,0,-63,0,-71,-5)
  poly(c,grad(c,0,-17,0,0,'#294b4e','#103138','#0a1724'),-79,-18,79,-18,69,-6,55,-1,-65,-1)
  line(c,'#a65b37',2,-65,-1,54,-1,71,-6)
  line(c,'#f6d6a0',2.5,-79,-16,77,-16)
  for(let i=-68;i<75;i+=12)oval(c,i,-11,1.5,1.7,'#d79d53')
  rect(c,-43,-31,78,12,grad(c,-39,0,33,0,'#40606b','#9ca7a2','#e7e1cb'))
  rect(c,-37,-48,9,16,'#783b30');rect(c,-37,-49,9,4,'#122333')
  rect(c,-16,-48,40,16,grad(c,-16,0,21,0,'#98a4a1','#dfdbbf','#fff4da'))
  rect(c,-18,-49,44,2,'#143343')
  rect(c,-49,-33,90,2.8,'#152b3e')
  for(let i=-11;i<24;i+=7)rect(c,i,-45,4.8,8,i>16?'#263442':'#a35627')
  for(let i=-36;i<34;i+=9){
    rect(c,i,-29,6,8,'#152535')
    if(i<0||i>16)rect(c,i,-28,5,6,lit?'#fed68d':'#e4bc79')
  }
  for(const u of [-48,46,63]){
    line(c,'#17222a',1,u,-18,u,-35)
    rect(c,u-1,-36,2,2,'#ffdc81')
  }
  line(c,'#252833',1.4,-2,-48,-2,-71)
  line(c,'#252833',1,-11,-59,8,-59)
  line(c,'#25283395',.6,-35,-34,-2,-68,42,-34)
  if(arrived){
    // The islanders run their supper flags up the stays as the ferry ties up.
    const flags=['#c44429','#efe1ac','#388a79','#ffd068']
    for(const d of [-1,1])for(let i=0;i<6;i++){
      const x=-2+d*(2+i*5.6),y=-68+(x+2)*(d<0?-1.03:.773)
      poly(c,flags[(i+(d>0?2:0))%4],x,y,x+4*d,y+(d>0?3.1:4.1),x+1.7*d,y+8.5)
    }
    poly(c,'#da502c',-3,-71,-24,-75,-20,-70,-23,-67,-3,-65)
    line(c,'#ffdc9a',1.4,-3,-69,-18,-71)
  }
  line(c,'#193338',1,-79,-17,-79,-25,-50,-25)
  line(c,'#193338',1,37,-25,78,-25,78,-17)
  for(let i=-76;i<79;i+=4)if(i< -48||i>37)line(c,'#122639',.78,i,-24,i,-17)
  for(const i of [-65,-52,-22,15,43,58]){
    oval(c,i,-13,3,5,'#14202a');oval(c,i,-13,1,3,'#404953')
  }
  for(let i=-13;i<22;i+=7){
    rect(c,i,-44,4,6,lit?'#fff1ab':'#ffba64')
    spot(c,i+2,-41,11,lit?'#ffb04396':'#ffad584e')
  }
  spot(c,-2,-72,7,'#ffce6d');oval(c,-2,-72,1.2,1.2,'#ffffca')
  for(let i=0;i<38;i++){
    const t=r()
    oval(c,70+t*26,-t*2,2+r()*6,.2+r(),lit?'#fff7cb9e':'#c3d5ec63')
  }
  c.restore()
}

// Salted boards with a wet highlight broken by each plank's grain.
function plank(c,r,x,y,w,h,shade){
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip()
  rect(c,x,y,w,h,shade)
  const knot=w*r(),at=r()*h
  for(let i=0;i<h*1.72;i++){
    const u=y+h*r(),bend=(r()-.4)*3
    c.beginPath();c.moveTo(x,u)
    for(let j=0;j<=18;j++){
      const d=j/18*w
      const z=((d-knot)**2+4*(u-y-at)**2)/h**2
      c.lineTo(x+d,u+sin(j*.82)*.7+bend*j/18+(u-y-at)*1.1*Math.exp(-z*4))
    }
    c.strokeStyle=r()>.6?'#ffdf9a38':'#110f133d';c.lineWidth=r()*1.97+.51;c.stroke()
  }
  if(r()>.36){
    oval(c,x+knot,y+at,h*.3,h*.14,'#190e0c48',-.13)
    oval(c,x+knot,y+at,h*.22,h*.081,'#140d11a6',-.13)
  }
  rect(c,x,y,w,1.15,'#f6db9949');rect(c,x,y+h-3,w,3,'#0a090a99')
  c.restore()
}
function dock(c,w,h,water,deck){
  const r=rng(333)
  // Slipway. Its vanishing point and the two mooring lines converge.
  const head=deck*.58,tail=max(w*.67,deck*2.65),H=h-water
  c.save()
  poly(c,'#180e10',w*.5-head,water,w*.5+head,water,w*.5+tail,h,w*.5-tail,h)
  c.clip()
  const colors=['#583928','#3b2c26','#77503a','#342924','#564239','#624634']
  for(let j=0,last=water;j<17;j++){
    const y=water+Math.pow((j+1)/17,1.46)*H
    plank(c,r,0,last,w,y-last-1,colors[~~(r()*colors.length)])
    const p=(last-water)/H
    for(const a of [-1,-.4,.4,1]){
      const x=w*.5+a*(head+(tail-head)*p)*.88
      oval(c,x,(last+y)/2,1.2+p*2,1.03+p,'#211817')
    }
    last=y
  }
  rect(c,0,water,w,H,grad(c,0,water,0,h,'#d2e1eb78','#1e334077','#00111e47','#100d104a'))
  for(let i=0;i<230;i++){
    const x=r()*w,y=water+H*r(),dx=(x-w/2)/H
    line(c,i%3?'#94bbce33':'#ffbd7d44',r()*3,x,y,x+dx*9,y+r()*12)
  }
  c.restore()
  for(const d of [-1,1]){
    line(c,'#321e17',3,w*.5+d*head,water,w*.5+d*tail,h)
    line(c,'#a88865',1.3,w*.5+d*head-1,water,w*.5+d*tail,h)
    for(let i=0;i<4;i++){
      const t=[.05,.26,.51,.91][i],x=w*.5+d*(head+(tail-head)*t)
      const y=water+H*t,k=deck/120*(.58+t*1.2)
      c.save();c.translate(x,y);c.scale(k,k)
      const board=grad(c,-13,0,13,0,'#16232c','#3c3129','#795640','#463933','#15202a')
      rect(c,-13,-63,26,77,board)
      for(let j=0;j<20;j++)line(c,j%3?'#25121171':'#a5866e70',.6+r(),r()*26-13,-54,r()*26-13,9)
      oval(c,0,-63,13,4,'#b59471')
      oval(c,0,-64,11,3.5,'#725846')
      for(let j=0;j<4;j++){
        line(c,'#33271d',5,-14,-34+j*4,0,-31+j*4,14,-34+j*4)
        line(c,'#b99363',3,-14,-35+j*4,0,-32+j*4,14,-35+j*4)
      }
      if(i===1){
        rect(c,-9,-89,18,25,'#342719')
        rect(c,-7,-87,14,19,grad(c,0,-87,0,-68,'#f59529','#fff2ae','#e66b25'))
        rect(c,-12,-92,24,4,'#23252c')
        poly(c,'#17202b',-12,-92,12,-92,0,-101)
        line(c,'#3e211b',1.4,0,-87,0,-67)
        spot(c,0,-77,69,'#ff9b2eaf')
        spot(c,0,-77,18,'#ffdc70c5')
        line(c,'#ffae5952',2,-8,-56,-7,-35)
      }
      c.restore()
      if(i>0){
        const t0=[.05,.26,.51][i-1],x0=w*.5+d*(head+(tail-head)*t0),y0=water+H*t0
        const draw=(col,width,ofs)=>{
          c.strokeStyle=col;c.lineWidth=width;c.beginPath()
          c.moveTo(x0,y0-(.58+t0*1.2)*deck*.21+ofs)
          c.quadraticCurveTo(x*.43+x0*.57,y+deck*.07+ofs,x,y-k*24+ofs);c.stroke()
        }
        draw('#231a19',max(1,6*k),0);draw('#a07c59',max(.8,3*k),-1)
      }
    }
  }
}
function plate(w,h,seed,rolling,arrived,lit){
  const {s,water}=layout(w,h)
  const want=rolling?h*.6:water
  const d=min(1.7,1400/max(w,h)),c=surface(w*d,h*d)
  c.scale(c.canvas.width/w,c.canvas.height/h)
  const k=min(w*.00225,want*.00415)
  // Water continues underneath the slipway.
  const wash=hypot(w,h),b=surface(w*d,want*d)
  b.scale(b.canvas.width/w,b.canvas.height/want)
  shore(b,w,want,seed,lit)
  c.drawImage(b.canvas,0,0,w,want)
  rect(c,0,want-.6,w,h,grad(c,0,want,0,h,'#0c2a39','#112f3c','#0e1824'))
  const r=rng(63511)
  for(let i=0;i<250;i++){
    const x=r()*w,y=want+(h-want)*r()
    line(c,'#7399b935',1+r()*2,x,y,x+22*r(),y+.7)
  }
  const x=w*(arrived?.526:rolling?.48:.366),y=want*(arrived?.873:.831)
  ferry(c,x,y,k*(arrived?1.53:rolling?1.34:1),rolling,arrived)
  dock(c,w,h,want,rolling?s*1.43:s)
  const glow=c.createRadialGradient(w/2,h*.47,0,w/2,h*.47,wash*.55)
  glow.addColorStop(0,'#00071100');glow.addColorStop(.52,'#0e0a1418');glow.addColorStop(1,'#04091bae')
  rect(c,0,0,w,h,glow)
  grain(c,3877,10)
  return c.canvas
}

// The only texture atlas on the cart. All the faces that have no illustration
// use a white texel, keeping a loaded cart at one draw call per distinct crate.
function paintAtlas(number){
  const c=surface(1024,1024),r=rng(181)
  rect(c,0,0,1024,1024,'white')
  const wood=['#83563a','#745139','#6c4732','#896243','#845339']
  for(let row=0;row<3;row++)for(let col=0;col<4;col++){
    const x=col*256,y=row*256
    rect(c,x,y,256,256,'#2a1912')
    for(let i=0;i<4;i++){
      const u=y+4+i*62
      plank(c,r,x+3,u,250,61,wood[~~(r()*wood.length)])
      for(const x1 of [x+13,x+241]){
        oval(c,x1,u+26,3.6,3.6,'#271713')
        oval(c,x1,u+25,2.8,2.8,'#846f56')
      }
    }
    const edge=grad(c,x,y,x,y+256,'#1d0f0a99','#4d37253d','#f3d0961a')
    rect(c,x,y,256,256,edge)
    rect(c,x,y,256,256,grad(c,x,y,x+256,y,'#1c0d0a47','#efba6d1a','#110c0a3f'))
  }
  for(let i=0;i<4;i++)plank(c,r,0,768+i*32,1022,32,['#a5754b','#7c4e32','#d49856','#67412a'][i])
  const texts=['Nº '+number,'CHERRY','ORCHARD','ICE','SUPPER','GLASS']
  for(let i=0;i<texts.length;i++){
    const x=8+i*168
    const ink=['#e2bd73','#f8d172','#ffd799','#e4f1f0','#dfc593','#edbea0'][i]
    const blue=['#5b2c16','#203d3c','#7f201f','#20526f','#36312c','#4a3626'][i]
    rect(c,x,904,161,54,blue)
    c.strokeStyle=ink;c.lineWidth=2;c.strokeRect(x+3,907,155,48)
    c.fillStyle=ink;c.font='bold 39px Georgia, serif';c.textAlign='center';c.textBaseline='middle'
    c.fillText(texts[i],x+80,932,141)
  }
  grain(c,44,27)
  rect(c,0,985,32,32,'#fff')
  return c.canvas
}

function model(){
  const faces=[]
  const quad=(a,b,c,d,ink,uv)=>{faces.push({p:[a,b,c,d],ink,uv})}
  const lid=(x,y,z,w,h,ink,uv)=>{
    const l=x-.5*w,t=z-.5*h
    quad([l,y,t],[l+w,y,t],[l+w,y,t+h],[l,y,t+h],ink,uv)
  }
  const face=(x,y,z,w,h,ink,uv)=>{
    const l=x-.5*w,t=y+.5*h
    quad([l,t,z],[l+w,t,z],[l+w,t-h,z],[l,t-h,z],ink,uv)
  }
  // Orthogonal view from the front and above. The north and underside
  // of each board always face away, even on a swaying deck.
  const block=(x,y,z,w,h,d,top,side=top,uv)=>{
    const a=x-w*.5,b=x+w*.5,f=z+d*.5,u=y+h*.5,t=y-h*.5
    face(x,y,f,w,h,side)
    lid(x,u,z,w,d,top,uv)
    if(h>.024){
      quad([a,t,f],[a,u,f],[a,u,f-d],[a,t,f-d],side)
      quad([b,t,f],[b,u,f],[b,u,f-d],[b,t,f-d],side)
    }
  }
  const stack=(x,y,z,steps,sides,tint)=>{
    let layer
    for(let k=0;k<steps.length;k++){
      const [dy,radius]=steps[k],ring=[]
      for(let j=0;j<sides;j++){
        const a=TAU*j/sides
        ring.push([x+radius*sin(a),y+dy,z+radius*cos(a)])
      }
      if(layer){
        for(let n=0;n<sides;n++){
          // The overdraw order also serves the fallback painter.
          const j=(n+(sides>>1))%sides,m=(j+1)%sides
          quad(layer[j],layer[m],ring[m],ring[j],tint(k,j))
        }
      }
      layer=ring
    }
  }
  const tag=(i,x,y,z,w,h)=>face(x,y,z,w,h,'#fff',[9+i*168,905,158,52])
  return {faces,lid,face,block,stack,quad,tag}
}
const brass='#d79a55',rim='#ffe1a1',iron='#313848',coal='#141b24'
const bolt=(m,x,y,z,w)=>{
  m.lid(x,y,z,w*1.32,w*1.3,'#271716')
  m.lid(x,y+.003,z,w,w,brass)
  m.lid(x,y+.005,z-w*.27,w,w*.25,rim)
}
const woodstrip=n=>[1,769+(n%4)*32,1020,30]
function cart(){
  const m=model(),{block,lid,face}=m
  for(const s of [-1,1]){
    // Timber shafts, brass ferrules and broad rubber-covered rims.
    block(s*1.23,-.23,1.63,.145,.137,1,'#8d613e','#251710')
    for(const z of [1.55,1.86,2.03])block(s*1.23,-.23,z,.16,.148,.06,brass,'#724029')
    const x=s*2.225
    for(let j=0;j<22;j++){
      const a=(j-11)*PI/22,b=(j-10)*PI/22,l=x-.119,d=x+.119
      const p=(u,v,R=.835)=>[u,R*cos(v)-.596,R*sin(v)]
      const tone=j<4?'#53515a':j<11?'#4c4744':j<15?'#302f34':'#19171e'
      m.quad(p(l,a),p(d,a),p(d,b),p(l,b),tone)
      for(const u of [l+.03,d-.03])m.quad(p(u,a,.837),p(u+.018,a,.837),p(u+.018,b,.837),p(u,b,.837),j<13?'#927353':'#4d3528')
      m.quad(p(l,a,.839),p(d,a,.839),p(d,a+.013,.84),p(l,a+.013,.84),'#120f17')
    }
  }
  block(0,-.11,0,4.24,.208,3.22,'#241916','#1c1110')
  for(let i=0;i<12;i++){
    const x=i%4-1.5,z=(i>>2)-1
    lid(x,.001,z,.979,.979,'#eee9df',[256*(i%4)+2,(i>>2)*256+2,252,252])
    for(const u of [-.45,.45])for(const v of [-.45,.45]){
      lid(x+u,.004,z+v,.088,.01,'#ecd29a')
      lid(x+u,.004,z+v,.01,.085,'#ecd29a')
    }
    // Chalk rub and a small brass centre pin.
    lid(x,.002,z,.084,.014,'#dcb276')
    lid(x,.003,z,.014,.084,'#dcb276')
  }
  for(const s of [-1,1]){
    for(const z of [1.57*s]){
      block(0,.018,z,4.24,.146,.102,'#fff','#492316',woodstrip(2))
      face(0,-.106,z+.052,4.21,.086,'#c68d56',woodstrip(1))
      for(const x of [-1.8,-1.26,-.61,0,.61,1.26,1.8]){
        block(x,.105,z,.176,.022,.13,iron)
        bolt(m,x,.122,z,.046)
        face(x,-.045,z+.054,.15,.226,iron)
      }
    }
    block(2.067*s,.018,0,.122,.146,3.065,'#9a6037','#432514')
    lid(s*2.022,.093,0,.016,3.066,'#d39962')
    lid(s*2.114,.093,0,.014,3.066,'#593b29')
    for(const z of [-1.555,-.6,.6,1.555]){
      block(s*2.067,.104,z,.135,.02,.188,iron)
      bolt(m,s*2.063,.12,z,.052)
    }
  }
  return m
}
function bale(m,x,y,z,layers=1){
  const {quad}=m
  const path=(t,i,r=.092+.245*t)=>[x+sin(t*TAU*4)*r,y+i*.062+.014*t,z+cos(t*TAU*4)*r]
  const colors=['#291916','#755336','#b79060','#ffe3a5','#af814c']
  for(let i=0;i<layers;i++){
    for(let j=0;j<136;j++){
      const t=j/136,p=(t,r)=>path(t,i,.089+.25*t+r)
      for(let k=0;k<4;k++){
        const l=(k-2)*.021,v=(k-1)*.021,u=(j+1)/136
        const h=y+.062*i+.014*t+k*.002
        const q=(t,r)=>{const v=p(t,r);v[1]=h;return v}
        const col=colors[k+((j+i)%3===0&&k>0?-1:0)]
        quad(q(t,l),q(u,l),q(u,v),q(t,v),col)
      }
    }
  }
}
function bottle(m,x,y,z,ale,size=1){
  const glass=ale?['#071016','#0f281f','#194738','#397367','#b3ceaf']:
    ['#23170d','#53240d','#893f11','#c17b29','#ffe293']
  const wax=ale?'#a73927':'#b0813b',lip=ale?'#e58053':'#ffe196'
  const segments=[[0,.114],[.224,.114],[.276,.104],[.327,.055],[.357,.04],[.452,.04],[.459,.05],[.498,.05],[.505,.038],[.505,0]]
  m.stack(x,y,z,segments.map(([h,r])=>[h*size,r*size]),16,(k,j)=>{
    const idx=j===13?4:j===12||j===2?3:j<4||j>10?2:j===8?0:1
    if(k<=5)return glass[k===3&&j<8?max(1,idx-1):idx]
    if(k===9)return wax
    return k===8||j===14?lip:idx<2?'#8c421d':wax
  })
  m.face(x,y+.152*size,z+.116*size,.16*size,.146*size,'#f2d29c')
  m.face(x,y+.192*size,z+.117*size,.147*size,.014*size,'#753822')
  m.lid(x,y+.508*size,z,.033*size,.012*size,rim)
}
function cherry(m,x,y,z,r,s){
  const skin=s===2?['#240714','#541422','#90243b','#d05767']:['#430c18','#82131a','#b52022','#e75747']
  m.stack(x,y,z,[[0,r*.45],[r*.49,r],[r*1.14,r*.88],[r*1.47,r*.44],[r*1.36,0]],8,
    (k,j)=>skin[k===1?0:k===4?1:j===6||j===7?3:j===5||k===3?2:1])
  m.lid(x-r*.39,y+r*1.49,z-r*.4,r*.29,r*.29,'#f9c3a5')
}
function crate(kind){
  const m=model(),{block,lid,face,tag}=m
  const r=rng(9181)
  if(kind==='rope'){
    // Pinned to the cart, it cannot be moved.
    block(0,.066,.08,.85,.099,.85,'#242729','#121115')
    for(const d of [-1,1]){
      lid(.369*d,.119,.08,.016,.83,'#9d7848')
      lid(0,.119,.08+.37*d,.75,.017,'#9d7848')
      for(const z of [-.31,.47])bolt(m,d*.389,.123,z,.041)
    }
    bale(m,0,.156,.08,2)
    m.stack(0,.13,.08,[[0,.065],[.19,.065],[.19,.093],[.225,.093],[.225,0]],12,(k,j)=>k===4?'#776653':j===10?rim:coal)
    return m
  }
  const blue=kind==='ice',box=kind==='box',basket=kind==='basket'
  const dark=blue?'#153b59':box?'#5f3625':basket?'#55381f':'#573116'
  const light=blue?'#5592ad':box?'#b98251':basket?'#b78247':'#ce9650'
  if(blue||box||basket){
    block(0,.201,.093,.91,.334,.874,light,dark)
    if(blue){
      block(0,.38,.093,.926,.058,.904,'#aadbea','#4e728b')
      lid(0,.415,.093,.831,.819,'#4983a0')
      for(const sign of [-1,1]){
        face(sign*.306,.3,.532,.084,.189,'#dfdbbb')
        face(sign*.306,.318,.534,.049,.088,iron)
      }
      tag(3,0,.184,.532,.44,.195)
      for(let a=0;a<6;a++){
        const p=a*PI/3
        const pt=(d,u)=>[sin(p)*d+cos(p)*u,.418,.093+cos(p)*d-sin(p)*u]
        m.quad(pt(0,-.016),pt(0,.016),pt(.31,.016),pt(.31,-.016),'#f6f8df')
        for(const s of [-1,1])m.quad(pt(.15,0),pt(.19,0),pt(.26,.08*s),pt(.239,.107*s),'#e4fbfa')
      }
    }
    if(box){
      lid(0,.371,.093,.905,.87,'#fff',[3,256,244,247])
      for(const s of [-1,1]){
        lid(.32*s,.374,.093,.096,.87,'#4f3a2e')
        lid(.32*s,.38,.093,.08,.88,brass)
        face(.32*s,.203,.534,.089,.315,'#89643d')
        for(const z of [-.239,.431])bolt(m,.32*s,.393,z,.034)
      }
      lid(0,.39,.093,.49,.31,'#efd897')
      lid(0,.393,.093,.41,.24,'#9b3c24')
      lid(0,.396,.093,.31,.04,'#faca7c')
      lid(0,.399,.093,.046,.2,'#faca7c')
      tag(5,0,.21,.533,.444,.183)
    }
    if(basket){
      for(let i=0;i<16;i++){
        for(let j=0;j<16;j++){
          const alt=(j+i)%2
          lid((i-7.5)*.056,.38+.002*alt,.093+(j-7.5)*.054,.055,.052,alt?'#905931':'#be8d50')
        }
      }
      for(let j=0;j<11;j++)face(0,.05+.03*j,.531,.898,.021,j%2?'#be803c':'#946536')
      for(let j=0;j<8;j++)face((j-3.5)*.118,.209,.534,.018,.33,'#e3b573')
      tag(4,0,.195,.537,.471,.215)
      for(const s of [-1,1])lid(.404*s,.392,.09,.061,.876,'#64401e')
      // A leather handle, firmly attached at both ends.
      for(let j=0;j<12;j++){
        const p=(j,z)=>[-.285*cos(PI*j/12),.39+.218*sin(PI*j/12),z]
        m.quad(p(j,.03),p(j+1,.03),p(j+1,.144),p(j,.144),j<=6?'#a85129':'#5d2c16')
      }
      // Leave the label of the next bay visible over the basket.
      for(const f of m.faces)for(const p of f.p)p[2]=.51+(p[2]-.51)*.88
    }
    return m
  }
  // Separate rows of upright bottles in the case, or a deep tray of cherries.
  const fruit=kind==='fruit',ale=kind==='ale'
  const side=fruit?'#90351f':ale?'#275047':'#9e6323'
  const edge=fruit?'#d67147':ale?'#98b691':'#ebbb57'
  block(0,.063,.079,.922,.032,.815,'#160e0b')
  block(0,.18,-.312,.93,.273,.046,edge,side)
  for(const sign of [-1,1]){
    block(.437*sign,.18,.079,.049,.273,.81,edge,side)
    lid(.422*sign,.32,.079,.014,.81,rim)
  }
  if(fruit){
    for(let j=0;j<5;j++)for(let i=0;i<5;i++){
      const x=(i-2)*.16+r()*.041-.02,z=.071+(j-2)*.143+r()*.043-.02
      const y=.193+.059*r()
      cherry(m,x,y,z,.088+r()*.016,~~(r()*3))
      if(r()<.25)m.quad([x-.012,y+.13,z],[x+.01,y+.13,z],[x+.043,y+.206,z-.053],[x+.035,y+.206,z-.052],'#889142')
    }
    for(let j=0;j<5;j++)cherry(m,.113*cos(j*3.61),.331,.11+.115*sin(j*3.61),.098,j%3)
  }else if(!ale){
    // A pair of large house bottles in each of the case's three bays.
    block(0,.156,-.142,.801,.177,.276,'#fff','#563921',[0,768,435,32])
    block(0,.17,.213,.033,.195,.459,'#a87b48','#452a17')
    for(const sign of kind==='single'?[-1]:[-1,1])bottle(m,sign*.193,.072,.197,false,1.41)
  }else{
    for(const sign of [-1,1]){
      if(sign===1)block(0,.132,.08,.789,.133,.024,brass,'#513621')
      for(let i=-1;i<=1;i++)bottle(m,i*.264,.064,.076+sign*.17,ale)
    }
  }
  block(0,.161,.465,.931,.249,.058,edge,side)
  face(0,.068,.495,.908,.016,'#291512')
  face(0,.236,.496,.908,.012,'#eecc7b')
  tag(fruit?2:ale?1:0,0,.163,.498,.645,.236)
  for(const s of [-1,1])for(const y of [.128,.2])face(s*.386,y,.501,.037,.033,rim)
  return m
}

// Faces and UVs are authored once in cart coordinates. On WebGL they become
// a packed triangle buffer. In the fallback bake each object's projection once,
// then move the sprites around the same pivots at the same tilt and scale.
function geometry(item){
  const pos=[],uv=[],ink=[],color=new T.Color()
  for(const f of item.faces){
    const [x,y,w,h]=f.uv||[14,996,0,0]
    color.set(f.ink)
    for(const k of [0,1,2,0,2,3]){
      pos.push(...f.p[k])
      ink.push(color.r,color.g,color.b)
      uv.push((x+(k===1||k===2?w:0))/1024,1-(y+(k>=2?h:0))/1024)
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(ink,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  return g
}
function sprite(item,atlas,wide){
  const extent=wide?5:1.5,pix=wide?980:288
  const c=surface(pix,pix)
  c.translate(pix/2,pix/2);c.scale(pix/extent,pix/extent)
  const proj=p=>[p[0],p[2]*S-p[1]*C]
  for(const f of item.faces){
    const [[a,b],[u,v],[m,n],[x,y]]=f.p.map(proj)
    if(f.uv){
      c.save();c.transform(u-a,v-b,x-a,y-b,a,b)
      c.drawImage(atlas,...f.uv,0,0,1,1);c.restore()
    }else{
      if((u-a)*(y-b)===(v-b)*(x-a))continue
      poly(c,f.ink,a,b,u,v,m,n,x,y)
      c.strokeStyle=f.ink;c.lineWidth=.003;c.stroke()
    }
  }
  return {image:c.canvas,extent}
}
function bitmap(el){
  const p=new T.CanvasTexture(el)
  p.colorSpace=T.SRGBColorSpace
  p.minFilter=T.LinearFilter;p.generateMipmaps=false
  return p
}
function dropShadow(){
  const c=surface(160,160)
  c.fillStyle='#060a0d99';c.shadowColor='#03060cff';c.shadowBlur=17
  c.fillRect(17,21,126,119)
  return c.canvas
}
function viewGL(renderer){
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,8192)
  camera.position.z=4096
  const parent=new T.Group(),board=new T.Group()
  board.rotation.x=Math.asin(S)
  parent.add(board);scene.add(parent)
  const objects=new Map(),pool=[]
  const metal=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
  const shade=new T.MeshBasicMaterial({map:bitmap(dropShadow()),transparent:true,depthWrite:false})
  const deck=new T.Mesh(new T.PlaneGeometry(5.44,4.17),shade)
  deck.position.set(.07,-.18,-3);parent.add(deck)
  const shadows=new T.PlaneGeometry(1.24,1.21)
  let n=0
  function texture(atlas){
    metal.map?.dispose();metal.map=bitmap(atlas)
    metal.map.generateMipmaps=true;metal.map.minFilter=T.LinearMipmapLinearFilter
    metal.needsUpdate=true
  }
  function fit(bg,w,h){
    scene.background?.dispose();scene.background=bitmap(bg)
    camera.left=-w/2;camera.right=w/2;camera.top=h/2;camera.bottom=-h/2
    camera.updateProjectionMatrix()
  }
  function begin(x,y,k,a){
    parent.position.set(x-camera.right,camera.top-y,0);parent.rotation.z=-a
    parent.scale.setScalar(k)
    n=0
  }
  function put(key,x,y,z){
    let geo=objects.get(key)
    if(!geo){
      geo=geometry(key==='cart'?cart():crate(key))
      objects.set(key,geo)
    }
    let entry=pool[n++]
    if(!entry){
      const mesh=new T.Mesh(geo,metal)
      const shadow=new T.Mesh(shadows,shade)
      shadow.rotation.x=-PI/2
      board.add(mesh,shadow)
      entry={mesh,shadow};pool.push(entry)
    }
    const {mesh,shadow}=entry
    mesh.visible=true
    mesh.geometry=geo;mesh.position.set(x,y,z)
    shadow.visible=key!=='cart'
    shadow.position.set(x+.021,.01,z+.111)
  }
  function end(){
    for(let j=n;j<pool.length;j++)pool[j].mesh.visible=pool[j].shadow.visible=false
    renderer.render(scene,camera)
  }
  function dispose(){
    for(const geometry of objects.values())geometry.dispose()
    metal.map?.dispose();metal.dispose();scene.background?.dispose()
    shade.map.dispose();shade.dispose();shadows.dispose();deck.geometry.dispose()
    scene.clear()
  }
  return {texture,fit,begin,put,end,dispose}
}
function viewCPU(canvas){
  const c=canvas.getContext('2d')
  let back,w,h,atlas
  const objects=new Map(),shade=dropShadow()
  function fit(b,x,y){back=b;w=x;h=y}
  function texture(t){atlas=t;objects.clear()}
  function begin(x,y,k,a){
    c.save();c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    c.drawImage(back,0,0,w,h)
    c.translate(x,y);c.rotate(a);c.scale(k,k)
    c.drawImage(shade,-2.66,-1.90,5.44,4.17)
  }
  function put(key,x,y,z){
    if(!objects.has(key))objects.set(key,sprite(key==='cart'?cart():crate(key),atlas,key==='cart'))
    const {image,extent}=objects.get(key)
    if(key!=='cart')c.drawImage(shade,x-.62,z*S-.425,1.24,1.21*S)
    c.drawImage(image,x-.5*extent,z*S-y*C-.5*extent,extent,extent)
  }
  return {texture,fit,begin,put,end:()=>c.restore(),dispose:()=>objects.clear()}
}

export function quayArt(canvas,renderer){
  const drawView=renderer?viewGL(renderer):viewCPU(canvas)
  let stamp='',label,old,walkAt,arriveAt,mode
  const pickedAt=Array(12).fill(-Infinity)
  function draw(v,t,motion,w,h){
    if(!(w&&h))return false
    const rolling=v.mode!=='pack',landed=v.mode==='arrive'
    const key=[w,h,v.seed,v.mode,v.lit].join(',')
    if(stamp!==key){
      drawView.fit(plate(w,h,v.seed,rolling,landed,v.lit),w,h)
      stamp=key
    }
    if(label!==(v.number??31)){
      label=v.number??31;drawView.texture(paintAtlas(label))
    }
    if(v.mode!==mode){
      walkAt=rolling&&mode==='pack'&&motion?t:-Infinity
      arriveAt=landed&&mode==='roll'&&motion?t:-Infinity
      mode=v.mode
    }
    const {s,y}=layout(w,h)
    const tilt=max(-1,min(1,v.tilt||0)),q=landed?1:min(1,max(0,v.progress||0))
    const jump=motion&&rolling?max(0,1-(t-walkAt)/360)**2:0
    const coast=motion&&landed?max(0,1-(t-arriveAt)/650)**2:0
    const travel=rolling?1-jump:0
    const x=w/2+tilt*s*.44*travel
    const center=y+(h*(.773-.15*q)-y)*travel+(landed?.062*h*(1-coast):0)
    const size=s*(1-travel*(.458+.19*q)+(landed?.11*(1-coast):0))
    const angle=tilt*.249*travel
    let more=jump>0||coast>0
    drawView.begin(x,center,size,angle)
    drawView.put('cart',0,0,0)
    let short=v.short||0
    for(let i=0;i<12;i++){
      const cell=v.cells[i]
      if(!cell)continue
      if(!rolling&&motion&&old&&cell!==old[i])pickedAt[i]=t
      const elapsed=t-pickedAt[i]
      const fall=!motion||rolling?1:min(1,elapsed/240)
      const z=fall<.6?.29*(1-(fall/.6)**2):.039*sin((fall-.6)*PI/.4)
      if(fall<1)more=true
      const partial=cell==='case'&&short>0
      if(partial)short--
      drawView.put(partial?'single':cell,i%4-1.5,z,(i>>2)-1)
    }
    old=v.cells.slice()
    drawView.end()
    return more
  }
  return {draw,dispose:drawView.dispose}
}
