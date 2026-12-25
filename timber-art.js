// Maine, through the open doors. Baked wear, shadows and chalk are reusable
// textures. The fittings, glass and hoops are solid even seen from the side.
// Geometry is shared by the hardware renderer and the no-WebGL projection.
import {weekendHead} from './weekend-art.js'
const {sin,cos,PI,abs,max,min}=Math,tau=2*PI
export function ageingHouse({real,flat,front,put,side,top,block,turn,spindle,shade,art,seq,
    spot,oval,stroke,fill,label,grad,grain,sign,boards,oak,beam,oakStrip,iron,brass,dusk,aura}){
  const circleHeads=new Set()
  const tex=(w,h,f)=>art(w,h,f)
  const facing=(x,y,z,w,h,tex,t=1,k=0,n=1)=>put(tex,
    [[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],[x-w/2,y-h/2,z],[x+w/2,y-h/2,z]],t,k,n)
  const oxide='#48372c',brassEdge='#ffd476'
  const patch=(c,r,w,h,count)=>{
    for(let i=0;i<count;i++){
      const x=w*r(),y=h*r(),d=1+5*r()
      oval(c,x,y,d*.55,d*(.5+2*r()),r()>.54?'#f6bc7830':'#080b1244')
      if(i%11===0)stroke(c,x,y,x+.2,y+14*r(),'#19160d72',.75+r())
    }
  }
  const brick=tex(896,400,(c,w,h)=>{
    const r=seq(3492)
    fill(c,0,0,w,h,'#916952')
    for(let i=0;i<20;i++)for(let j=-1;j<18;j++){
      const x=49.8*(j+.5*(i%2))+r(),y=i*20+r(),b=16+r()*2
      fill(c,x,y,48,b+1,'#38241b')
      fill(c,x,y+1,47,b,'hsl('+(13+r()*14)+' '+(27+r()*26)+'% '+(18+r()*23)+'%)')
      stroke(c,x+1,y+1,x+45,y+1,'#ffdb9957',1+r())
      stroke(c,x+2,y+b,x+46,y+b,'#1d110c92',1.5)
      for(let k=0;k<5;k++)oval(c,x+r()*46,y+3+r()*(b-5),r()*7,r()*4,'#2a171014')
    }
    patch(c,r,w,h,970)
    fill(c,0,0,w,h,grad(c,0,0,0,h,'#110e0cf1','#180a0259','#22151274','#151011e7'))
    for(const x of [.23,.75])spot(c,w*x,h*.31,172,'#ffe48f4d')
    grain(c,r,29)
  })
  const floor=tex(896,896,(c,w,h)=>{
    const r=seq(892)
    fill(c,0,0,w,h,'#382a26')
    for(let i=0;i<19;i++)for(let j=-1;j<14;j++){
      const x=(j+.5*(i%2))*64,y=i*47
      fill(c,x+1,y+1,62,45,'hsl(27 17% '+(19+r()*13)+'%)')
      stroke(c,x+2,y+44,x+61,y+44,'#ffdab745',1)
      stroke(c,x+2,y+1,x+61,y+1,'#28140f92',1.5)
      for(let k=0;k<7;k++)oval(c,x+62*r(),y+44*r(),4+r()*8,r()*6,r()>.4?'#110f161e':'#def4ff14')
    }
    for(let i=0;i<590;i++){
      const x=r()*w,y=r()*h
      spot(c,x,y,35*r()+12,r()<.55?'#eed6ab1d':'#150c0834')
      if(i%7===0)stroke(c,x,y,x+14*r(),y+5*r(),'#130e0c69',r()*2)
    }
    // Contact shadows under timbers and wet, dark rings below the taps.
    for(const x of [320,576]){
      spot(c,x,543,210,'#120a05fc')
      for(let i=0;i<17;i++)oval(c,x,559,121-i*2,92-i,'#0c091117')
      c.save();c.translate(x,448);c.scale(1,.79)
      c.lineWidth=6;c.strokeStyle='#2d160c77'
      c.beginPath();c.arc(0,0,18,.4,5.8);c.stroke()
      for(let j=0;j<33;j++)oval(c,r()*74-39,r()*42-23,r()*4,r()*3,'#150c099d')
      c.restore()
      spot(c,x,274,107,'#ffbb6328')
    }
    for(const x of [0,1])for(let i=0;i<4;i++)spot(c,x*w,h*.27*i,250,'#0d0907e5')
    fill(c,0,0,w,h,grad(c,0,0,0,h,'#170e106e','#120a0926','#110e0b56','#0d0909e6'))
    grain(c,r,22)
  })
  const signboard=tex(512,116,c=>sign(c,'CELLAR','#163532'))
  const ship=tex(512,116,c=>sign(c,'COOLSHIP','#643722'))
  // The opened loading doors slide along the barn wall.
  for(const s of [-1,1]){
    block(s*2.18,1.42,4.026,1.46,2.79,.1,oak,.69)
    block(s*2.18,1.41,3.96,2.82,.14,.063,oakStrip,1,s*1.107)
    for(const y of [.25,2.53])block(s*2.18,y,3.913,1.45,.133,.078,oakStrip)
    block(s*1.618,1.28,3.942,.072,.285,.062,brass)
    block(s*1.401,1.421,4.26,.202,2.842,.46,beam,.91)
    block(s*1.732,2.899,4.256,3.464,.18,.463,oakStrip,.84)
    for(const x of [1.402,2.65])for(const z of [4.019,4.51])
      block(s*x,2.91,z,.092,.091,.04,iron)
  }
  block(0,.01,4.26,2.6,.023,.4,oakStrip)
  facing(0,3.157,4.022,1.89,.433,signboard,1,1,2).insideOnly=false
  front(0,3.154,4.51,1.894,.427,ship,1,1,2).insideOnly=true
  const first=flat.length
  top(0,-.005,8.702,8.84,8.875,floor,1,9)
  top(0,3.86,8.61,8.84,8.78,boards,.47,5)
  front(0,1.95,13,8.84,3.9,brick,.89,0,4)
  for(const s of [-1,1]){
    // An open passage to the public room replaces one bottle rack. Keep
    // the full 2.48 m width clear at standing height on both sides.
    if(s===1)side(s*4.412,1.93,8.72,8.9,3.86,brick,.95,5)
    else{
      const junction=flat.length
      side(-4.24,1.93,4.81,1.10,3.86,brick,.95,2)
      side(-4.24,1.93,10.42,5.16,3.86,brick,.95,4)
      side(-4.24,3.33,6.6,2.48,1.06,brick,.95,2)
      for(let i=junction;i<flat.length;i++)flat[i].junction=true
    }
    for(const z of [4.68,7.21,9.81,12.72]){
      if(s<0&&z<8)continue
      block(s*4.226,1.896,z,.244,3.8,.25,beam)
      block(s*3.732,3.1,z,1.46,.159,.183,oakStrip,.86,s*.887)
      if(s===1)block(0,3.653,z,8.611,.283,.245,oakStrip)
    }
    for(const x of [1.312,2.92])block(s*x,3.77,8.704,.136,.159,8.49,beam,.74)
    if(s<0)continue
    for(const y of [2.64,2.8])block(s*4.045,y,8.72,.057,.056,8.48,y>2.7?brass:iron,.85)
    for(let j=0;j<8;j++)block(s*4.045,2.714,5+j*.98,.081,.285,.067,iron)
  }
  for(const z of [7.18,11.1])shade(0,z)
  shade(3.24,6.28);shade(-3.24,5.05)

  // Flecked, differently sawn heads. Repaint the chalk layer only on a
  // change of identity or a new pour. The wood is generated just once.
  const makeOak=(seed,red)=>tex(512,512,(c,w,h)=>{
    const r=seq(seed)
    c.drawImage(oak,0,0,w,h)
    for(let i=0;i<490;i++){
      const x=w*r(),y=h*r(),a=15+r()*113
      const tone=i%2?'#220e0b29':'#ecd6a016'
      stroke(c,x,y,x+r()*7-3,y+a,tone,.5+r()*4)
    }
    fill(c,0,0,w,h,red?'#67140938':'#fabc633d')
    for(let j=0;j<8;j++){
      const x=w*j/7
      stroke(c,x,0,x+.4,h,'#190b05a8',1.7)
      stroke(c,x+1.7,0,x+2,h,'#d3c78850',1.1)
      for(let k=0;k<3;k++)spot(c,x+7*r(),h*r(),15+r()*23,'#1c0e096b')
    }
    patch(c,r,w,h,720)
    for(let j=0;j<150;j++){
      const a=tau*r(),d=198+r()*48
      spot(c,256+d*sin(a),256+d*cos(a),8+r()*27,j%3?'#1b100f51':'#f5e5c529')
    }
    const g=c.createRadialGradient(256,217,79,256,256,260)
    g.addColorStop(0,'#ffc3870a');g.addColorStop(.85,'#2b140d47');g.addColorStop(.98,'#100801c6')
    fill(c,0,0,w,h,g)
    spot(c,256,331,56,'#160802c7')
    for(let i=0;i<12;i++){
      const y=340+r()*18,b=3+r()*68
      fill(c,246+r()*19,y,1.1+r()*3,b,grad(c,0,y,0,y+b,'#1607029f','#16070200'))
    }
    grain(c,r,27)
  })
  const wood=[makeOak(348,false),makeOak(926,true)]
  const masks=[0,1].map(()=>tex(512,512,()=>{}))
  const circle=(x,y,z,r,canvas)=>{
    circleHeads.add(canvas)
    facing(x,y,z,2*r,2*r,canvas,1,3,real?1:4)
  }
  // The customer's name travels with one head through three winters. Keep
  // the previous lesson's counts, tasting marks and chalk on its own view.
  function promise(c,i,o,progress){
    const {marked,who,phase,stock,blend,names,numbers,mark}=o
    const selected=marked===i,cream='#fff4cb',gold='#ffdd80'
    const write=(s,x,y,w,size,col=cream)=>label(c,s,x,y,w,'500 '+size+'px Caveat, cursive',col)
    const remaining=stock[i],units=blend?.[i]||0
    c.lineCap=c.lineJoin='round'
    write(numbers[i],0,-142,230,122)
    stroke(c,-83,-93,85,-96,'#ffebbaaf',4)
    write(names[i],0,-61,307,61)
    if(selected){
      // Reveal the name in the same direction as the marking hand.
      c.save()
      c.beginPath();c.rect(-197,-39,397*progress,98);c.clip()
      write('For '+who,mark?-25:0,-3,mark?254:307,64,gold)
      if(mark){
        c.beginPath()
        for(const [u,w] of mark)c.lineTo(116+u*62,-29+w*50)
        c.lineWidth=6;c.strokeStyle=cream;c.stroke()
      }
      c.restore()
      // The irregular chalk ring leaves two breaks where the stave joints
      // catch the chalk. Keep this legible even from the other doorway.
      const r=seq(i+562)
      for(let j=0;j<3;j++){
        c.beginPath()
        for(let k=0;k<=progress*124;k++){
          const a=tau*k/124,d=224+3*j+2*r()+3*sin(a*7)
          if(k%62<1)c.moveTo(d*sin(a),-d*cos(a))
          else c.lineTo(d*sin(a),-d*cos(a))
        }
        c.strokeStyle=j?'#ffe89891':'#ffeeb3ce';c.lineWidth=j?2:6;c.stroke()
      }
    }else if(phase==='mark')write('Reserve?',0,-2,230,51,'#f8e5c1')
    if(phase==='mark')return
    // The brass valve occupies the centre. Read available measures to its
    // left and the current draw to its right, even after the final pour.
    if(remaining!=null){
      write(remaining,-114,74,93,72)
      write('left',-114,122,93,43)
    }else if(['taste','blend','deliver','result'].includes(phase))write('Empty',-117,91,115,41)
    if(units){
      write(units,117,74,92,72,gold)
      write('blend',117,122,98,43,gold)
    }else if(o.tasted?.[i])write('Tried',117,92,108,45)
  }
  function chalk(i,v,o,progress,w){
    const c=masks[i].getContext('2d')
    c.drawImage(wood[i],0,0)
    c.save()
    c.translate(256,256)
    c.shadowColor='#150d03';c.shadowBlur=5
    c.rotate(i?.024:-.039)
    if(w){
      weekendHead(c,w,i)
      c.restore()
      return
    }
    if(o){
      promise(c,i,o,progress)
      c.restore()
      return
    }
    const number=i?v.second:v.number
    label(c,number,0,-134,245,'500 126px Caveat, cursive','#fffbdb')
    stroke(c,-91,-74,80,-78,'#ffebbaae',4)
    label(c,i?'Lantern':v.name,0,-39,303,'500 53px Caveat, cursive','#fff3cb')
    if(!i&&v.signed)label(c,'Jules & Nell',0,9,235,'500 35px Caveat, cursive','#ffda82')
    if(v.mark&&!i){
      c.beginPath()
      for(const [u,w] of v.mark)c.lineTo(-157+u*91,43+w*77)
      c.lineWidth=6;c.lineCap=c.lineJoin='round';c.strokeStyle='#fffad3';c.stroke()
    }
    const held=v.served?v.shares?.[i]:v.held?.[i]
    if(held>0){
      // Count every jug served. The fifth crosses the first four.
      for(let j=0;j<min(4,held);j++)stroke(c,79+j*22,59,70+j*22,112,'#ffedb9',8)
      if(held>=5)stroke(c,58,72,154,97,'#ffedb9',8)
    }
    if(v.served){
      label(c,'Jo  '+(v.recipe?.[i]??v.held[i])+'/3',108,139,121,'500 43px Caveat, cursive','#fff3cb')
      if(held)label(c,'SERVED',-111,137,111,'bold 27px Georgia','#ffedab')
    }else label(c,'2024',-108,137,108,'bold 25px Georgia','#351d13')
    c.restore()
  }
  // Use a single group of shaded facets for the hoops, pegs and draw valves.
  // Static backgrounds share those meshes. Moving liquid updates vertices.
  const valves=[]
  function collar(x,y,z,radius,segments,joints=true){
    const p=(a,r,d)=>[x+sin(a*tau/segments)*r*radius,y+cos(a*tau/segments)*r*radius,z+d*radius]
    for(let j=0;j<segments;j++){
      const shade=.81+.21*cos((j+4)*tau/segments)+.06*cos(79*j)
      put(j%5?oxide:'#594333',[p(j,1,0),p(j+1,1,0),p(j+1,.921,0),p(j,.921,0)],shade)
      put('#8a735a',[p(j,1,0),p(j+1,1,0),p(j+1,.994,-.005),p(j,.994,-.005)],shade)
      put('#352214',[p(j,.921,0),p(j+1,.921,0),p(j+1,.918,.056),p(j,.918,.056)],shade)
      if(real&&joints&&j%3===1){
        const [a,b,d]=p(j,.959,-.001)
        spindle(a,b,d,[[0,.018],[-.012,.012],[-.016,.0001]],6,k=>k===1?'#76624c':'#8c7660',true)
      }
    }
  }
  function activate(index){
    const rows=flat.slice(index)
    return rows.map(f=>({f,base:f.pts.map(p=>[...p])}))
  }
  function valve(x,i){
    const bronze=(j,k)=>['#8f5420','#a87535','#875121','#d69437','#ca752f','#69391b','#fec15e','#975b22'][k%8]
    spindle(x,.987,9.107,[[0,.129],[-.037,.129],[-.043,.104],[-.081,.087],[-.09,.06],
      [-.188,.046],[-.193,.06],[-.214,.06],[-.218,.05],[-.234,.058],[-.316,.063],[-.331,.042],[-.351,.044],[-.353,0]],
      real?16:10,(j,k)=>j===1||j===4||j===7||j===11?brassEdge:bronze(j,k),true)
    spindle(x,.94,8.83,[[-.065,.04],[-.045,.042],[-.042,.032],[.045,.036],[.05,.066],[.093,.066],[.104,.052],[.126,.052],[.133,.02],[.185,.018]],10,(k,j)=>k===2||k===8?brassEdge:bronze(k,j))
    const handle=flat.length
    block(x,1.148,8.83,.235,.049,.045,'#572415')
    block(x,1.171,8.83,.085,.017,.049,brassEdge)
    const lever=activate(handle)
    // A racked sampler shelf, and narrow stemless tasting glass.
    block(x,.512,8.846,.759,.065,.499,oakStrip)
    block(x,.486,8.596,.768,.022,.025,brass)
    for(const s of [-1,1])block(x+s*.264,.384,8.992,.05,.218,.142,iron)
    const empty=flat.length
    const glass=(k,j)=>j===0||j===4?'#f7f4dc':j===6?'#cddedc':'#537680'
    const rim=[[-.006,.082],[0,.082],[.005,.076],[.005,.075]]
    spindle(x,.56,8.83,[[-.014,.068],[-.012,.082],[.013,.082],[.015,.068],[.016,.0001]],12,glass)
    spindle(x,.794,8.83,rim,16,glass)
    for(const j of [0,1,5,6,7,12]){
      const a=tau*j/16,u=sin(a),v=cos(a)
      const p=(y,r,o)=>[x+u*r+o*v,y,8.83+v*r-o*u]
      const w=j%2?.001:.0036
      put(j%2?'#dfe4da':'#9bb5ba',[p(.574,.066,-w),p(.574,.066,w),p(.788,.082,w*.81),p(.788,.082,-w*.81)])
    }
    const walls=activate(empty)
    let begin=flat.length
    spindle(x,.576,8.83,[[0,.064],[.185,.077],[.19,.077],[.192,.074],[.192,0]],16,
      (k,j)=>k>=2?k===2?'#ffdf8a':'#fff3c9':j===5?'#ffcb53':i?j%3?'#ae4321':'#d44e21':j%3?'#e5811a':'#ffbf37')
    const beer=activate(begin)
    begin=flat.length
    spindle(x,.576,8.83,[[0,.012],[.302,.016]],7,(k,j)=>j===4?'#ffda77':i?'#c15b28':'#ef9f25')
    valves.push({beer,stream:activate(begin),walls,lever,x,open:false,hidden:false})
  }
  for(let i=0;i<2;i++){
    const x=i?-1.25:1.25
    // Place two large, bilged casks on low, stacked cribbing.
    for(const j of [-1,1]){
      block(x+j*.675,.122,10.51,.294,.218,2.825,beam,.9)
      block(x+j*.675,.318,9.43,.384,.167,.292,oakStrip,.98,-j*.62)
    }
    for(const z of [9.407,11.813])block(x,.206,z,2.25,.123,.339,oakStrip)
    const n=real?48:28
    const p=(j,r,z)=>[x+r*sin(j*tau/n),1.28+r*cos(j*tau/n),z]
    const neck=[[1.082,9.075],[1.17,9.66],[1.226,10.45],[1.19,11.25],[1.084,11.93]]
    for(let j=0;j<n;j++){
      const t=.765+.23*cos(j*tau/n)+.125*sin(j*79+x)
      for(let k=1;k<neck.length;k++){
        const a=neck[k-1],b=neck[k]
        put(beam,[p(j,...a),p(j+.999,...a),p(j+.999,...b),p(j,...b)],t)
      }
      for(const [r,z] of [[1.112,9.097],[1.182,9.61],[1.23,10.268],[1.219,10.892],[1.16,11.59]]){
        put(iron,[p(j,r,z-.055),p(j+1,r,z-.055),p(j+1,r+.012,z+.055),p(j,r+.012,z+.055)])
      }
    }
    circle(x,1.28,9.1,1.056,masks[i])
    collar(x,1.28,9.036,1.112,n)
    valve(x,i)
  }
  // The rest of the row. These are behind the aisle ropes. Hoops round
  // the corners in cross section rather than turning to face the camera.
  const aux=[0,1,2].map(j=>tex(256,256,c=>{
    c.drawImage(wood[j%2],0,0,256,256)
    label(c,[53,41,62][j],128,94,120,'500 61px Caveat, cursive','#eee1be')
    label(c,'2023',128,129,94,'bold 14px Georgia','#3f2719')
    stroke(c,81,148,178,143,'#dfbd8d78',1.8)
    oval(c,129,167,11,11,'#1e1006')
    oval(c,126,165,9,10,'#a06743')
  }))
  for(const s of [-1,1]){
    for(let i=s<0?1:0;i<3;i++){
      const z=7.518+i*1.77,first=flat.length,n=real?24:12
      circle(0,1,.013,.772,aux[s>0?i:2-i])
      collar(0,1,0,.792,n,false)
      const p=(j,r,z)=>[r*sin(j*tau/n),1+r*cos(j*tau/n),z]
      for(let j=0;j<n;j++){
        const f=(tex,a,b,c,d,t=1)=>put(tex,[p(j,a,b),p(j+1,a,b),p(j+1,c,d),p(j,c,d)],t)
        f(beam,.775,.02,.832,.63,.64+.156*sin(j*59));f(beam,.832,.63,.774,1.21,.68)
        f(iron,.803,.01,.803,.084);f(iron,.838,.49,.838,.556);f(iron,.807,1.03,.804,1.105)
      }
      block(0,.171,.423,1.49,.19,.593,oakStrip,.71)
      turn(first,s*3.139,z,s*PI*.5)
    }
    if(s<0)continue
    const start=flat.length
    // A bottle cage down each side with long-necked green glass, corks,
    // foil caps and small paper labels catching lamp reflections.
    block(0,1.195,.344,1.876,2.4,.136,oak,.36)
    for(let j=0;j<5;j++){
      block(0,.176+j*.493,.114,1.933,.084,.49,oakStrip,.94)
      for(let i=0;i<8;i++){
        const x=(i-3.5)*.206,y=.217+j*.493,z=.02+(j+i)%3*.054
        const points=[[0,.084],[.208,.084],[.26,.04],[.295,.023],[.36,.023],[.366,.03],[.393,.03],[.394,0]]
        const cap=(j+i)%3?'#66261c':'#ce9a54'
        if(real)spindle(x,y,z,points,9,(k,m)=>k>5?cap:m===6?'#496143':m===5?'#293224':'#101813')
        else{
          block(x,y+.102,z,.155,.201,.119,'#131a14')
          block(x,y+.278,z,.049,.144,.04,'#283222')
          block(x,y+.37,z,.05,.046,.045,cap)
        }
        if(i%3===1)facing(x,y+.125,z-.087,.119,.09,'#c7b180')
      }
    }
    for(let j of [-1,1])block(j*.912,1.174,.125,.068,2.309,.443,beam)
    turn(start,s*3.927,5.623,s*PI*.5)
  }
  for(let j=first;j<flat.length;j++)flat[j].cellar=true
  const scaled=(group,y,k)=>{
    for(const {f,base} of group){
      for(let j=0;j<4;j++){
        const p=f.pts[j];p[1]=y+(base[j][1]-y)*k
        if(real)f.pos.setY(f.index+j,p[1])
      }
      if(real)f.pos.needsUpdate=true
    }
  }
  let key,levels=[],lastOrder,writing=-Infinity,step=1,animating=false
  const pours=[0,1].map(()=>({start:-Infinity,from:0,level:0,to:0}))
  function update(v,refresh,redraw,o,time,motion,w){
    // A new winter's aroma is chalked only after drawing a sample.
    const hidden=w?.jo&&(w.jo.phase==='keys'||w.jo.phase==='find')
    const labelKey=JSON.stringify(w?[w.numbers,w.names,w.marks,w.notes,w.sold,!!hidden]:o||[v.number,v.second,v.name,v.mark,v.signed,v.served,v.shares,v.held,v.recipe])
    const paintBoth=redraw||labelKey!==key
    let changed=paintBoth
    const flowing=motion&&o&&lastOrder
    if(flowing){
      if(o.marked!=null&&lastOrder.phase==='mark'&&o.marked!==lastOrder.marked)writing=time
    }else writing=-Infinity
    // Short, stepped strokes avoid a per-frame texture upload. Re-entry
    // from another chapter and reduced motion always show settled chalk.
    const progress=min(1,(Math.floor((time-writing)/60)+1)/9)
    animating=progress<1
    for(let j=0;j<2;j++){
      if(paintBoth||progress!==step&&j===o?.marked){
        const label=hidden?{...w,notes:w.notes.map((n,i)=>w.target===i?'?':n)}:w
        chalk(j,v,o,progress,label);refresh(masks[j]);changed=true
      }
    }
    key=labelKey;step=progress
    for(let i=0;i<2;i++){
      let amount,running
      const valve=valves[i],open=!!(w&&w.focus===i&&w.pouring)
      if(open!==valve.open){
        const angle=open?1.18:0
        for(const {f,base} of valve.lever){
          for(let j=0;j<4;j++){
            const a=base[j][0]-valve.x,b=base[j][2]-8.83,p=f.pts[j]
            p[0]=valve.x+a*cos(angle)+b*sin(angle)
            p[2]=8.83+b*cos(angle)-a*sin(angle)
            if(real)f.pos.setXYZ(f.index+j,...p)
          }
          if(real)f.pos.needsUpdate=true
        }
        valve.open=open;changed=true
      }
      if(valve.hidden!==!!w){
        // Set the ordinary cup inside the shelf during this chapter. Its
        // replacement has a gold line and can leave the shelf intact.
        for(const {f,base} of [...valve.walls,...valve.beer,...valve.stream]){
          for(let j=0;j<4;j++){
            const p=f.pts[j]
            p[0]=w?valve.x:base[j][0]
            p[1]=w?.515:base[j][1]
            if(real)f.pos.setXYZ(f.index+j,...p)
          }
          if(real)f.pos.needsUpdate=true
        }
        levels[i]=null;valve.hidden=!!w;changed=true
      }
      if(w)continue
      if(o){
        // One tasting glass per tap. After the bill, empty both glasses
        // and show the relative draw in sixths, even across rapid taps.
        const p=pours[i],sample=o.phase==='taste'||o.phase==='bill'
        const target=sample&&o.tasted[i] ? .43 : o.phase==='blend'?o.blend[i]/6:0
        if(!flowing||p.to!==target){
          p.start=flowing&&target>p.to?time:-Infinity
          p.from=p.level;p.to=target
        }
        const q=min(1,(time-p.start)/320)
        running=q<1
        amount=p.level=q===1?target:p.from+(target-p.from)*q
        if(running)animating=true
      }else{
        const held=v.served?v.shares?.[i]:v.held?.[i]
        const fraction=v.focus===i?min(2,max(0,v.glass||0)):0
        const depth=v.served?0:min(1,((held||0)+fraction)/3)
        amount=depth>0?.19+.81*depth:0
        running=fraction>0&&fraction<(v.maxGlass||2)
      }
      const level=amount+(running?2:0)
      if(level!==levels[i]){
        scaled(valves[i].beer,.576,amount)
        scaled(valves[i].stream,.878,running?(o?1-.192*amount/.302:1):0)
        levels[i]=level
        changed=true
      }
    }
    lastOrder=o
    return changed
  }
  return {update,circleHeads,brick,floor,signboard,ship,get animating(){return animating}}
}
