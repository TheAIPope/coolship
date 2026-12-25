// The public room. Work in bar coordinates, then turn all geometry into the
// west wing. A single view drives both renderers, including the chalk slips.
import {joLabel} from './jo-art.js'
import {weekendClue,weekendTickets} from './weekend-art.js'
const {PI,sin,cos,min,max}=Math,tau=2*PI
export function publicRoom({real,flat,put,front,top,side,block,turn,shade,spindle,art,
    seq,spot,oval,stroke,fill,label,grad,grain,sign,boards,beam,oak,oakStrip,iron,brass,
    harbor,cellar}){
  const first=flat.length
  const green='#1e3430',tarnish='#754329',gold='#d8923d',edge='#fbd58b',coal='#160e0a'
  const bright=new Set()
  const enamel=(s,t)=>art(400,112,c=>sign(c,s,t))
  const way=enamel('TAPROOM','#143931'),wayBack=enamel('CELLAR','#653922')
  const wharf=enamel('FERRY','#173943')
  for(const t of [way,wayBack,wharf])bright.add(t)
  // The two faces of the lintel sit on either side of the real opening.
  for(const dz of [-1.332,1.332]){
    block(-4.24,1.427,6.6+dz,.424,2.86,.184,beam)
    for(const j of [-1,1]){
      block(-4.24+j*.219,1.387,6.6+dz,.042,.444,.126,brass)
      block(-4.24+j*.26,1.387,6.6+dz,.062,.242,.069,edge)
    }
    block(-4.24,.19,6.6+dz,.463,.368,.234,iron)
  }
  block(-4.24,2.943,6.6,.475,.286,2.93,oakStrip)
  block(-4.24,.009,6.6,.44,.02,2.5,oakStrip)
  put(way,[[-3.988,3.3,7.498],[-3.988,3.3,5.702],[-3.988,2.8,5.702],[-3.988,2.8,7.498]],1,0,2).pubSign='cellar'
  side(-4.494,3.05,6.6,1.796,.503,wayBack,1,2).pubSign='pub'
  for(let j=first;j<flat.length;j++){
    flat[j].cellar=true
    flat[j].junction=true
    if(flat[j].pubSign)flat[j].order=-.2
  }
  const start=flat.length
  // The fallback sorts distant walls, counter, fittings and cards in
  // layers. The long bar changes apparent depth across oblique views.
  const layer=(from,order)=>{
    if(!real)for(let i=from;i<flat.length;i++)flat[i].order=order
    return flat.length
  }

  // Salt-stained pine boards. Dark pools touch the skirting boards and the
  // foot of the bar. Warm lamps and the blue bay are reflected underfoot.
  const deck=art(768,640,(c,w,h)=>{
    const r=seq(242)
    fill(c,0,0,w,h,'#100e0b')
    for(let i=0;i<34;i++){
      const x=i*w/34
      for(let j=-1;j<4;j++){
        const y=j*207+(i%3)*60
        c.drawImage(beam,x,y,21,205)
        fill(c,x,y,21,205,'rgba(34,18,9,'+(.14+r()*.4)+')')
        stroke(c,x,y,x,y+205,'#ffd58a57',1)
        for(let n=0;n<2;n++)oval(c,x+4+n*13,y+6,1.3,1.5,'#150f0a')
      }
    }
    fill(c,0,0,w,h,grad(c,0,0,0,h,'#1a131187','#170e0bfa','#35180745','#170e0b8a'))
    for(const s of [-1,1]){
      spot(c,w/2+s*100,421,179,'#ffa03946')
      spot(c,w/2+s*218,418,149,'#9ebdde52')
    }
    for(let i=0;i<500;i++){
      const y=r()*h,x=r()*w
      stroke(c,x,y,x+r(),y+r()*62,r()>.5?'#ffedbf14':'#180e054b',r()*4)
    }
    grain(c,r,16)
  })
  top(0,-.007,-.06,9,7.56,deck,1,8)
  top(0,3.86,-.06,9,7.56,boards,.58,5)
  front(0,1.93,-3.84,9,3.86,cellar.brick,.97,0,6)
  for(const s of [-1,1]){
    side(s*4.5,1.93,-.06,7.56,3.86,cellar.brick,.91,5)
    if(s===1)front(3.42,1.93,3.72,2.16,3.86,cellar.brick,.94,0,3)
    const trim=flat.length
    for(const z of [-3.61,-.623,2.497]){
      block(s*4.308,1.9,z,.195,3.8,.211,beam,.91)
      block(s*3.78,3.125,z,1.44,.143,.186,oakStrip,.83,s*.867)
      if(s===1)block(0,3.679,z,8.87,.272,.208,oakStrip,.78)
    }
    for(const x of [.76,2.61])block(s*x,3.77,-.06,.142,.168,7.47,beam,.78)
    for(const y of [.107,.954])block(s*4.398,y,-.06,.115,.113,7.5,oakStrip)
    for(let i=0;i<6;i++)block(s*4.403,.508,i*1.18-2.94,.08,.842,1.155,oak,.7)
    layer(trim,3.92)
    shade(s*1.13,-.44)
  }
  // The bay is a large uninterrupted panel. The stained, divided lights
  // are timber geometry in front so the parallax survives a walk to the rail.
  front(0,2.09,-3.793,6.46,2.853,harbor,1,0,6).order=3.75
  let cut=flat.length
  for(let i=-4;i<=4;i++){
    block(i*.782,2.146,-3.702,i%2?.059:.102,2.69,.09,beam,.57)
    if(i%2===0)block(i*.782,2.144,-3.615,.05,2.66,.044,oakStrip,.88)
  }
  for(const y of [.965,1.857,2.817,3.437])block(0,y,-3.679,6.359,y>3?.138:.053,.088,oakStrip,.59)
  block(0,.905,-3.54,6.551,.15,.444,oakStrip)
  // A glass-panelled street entrance. There is room here for wet coats,
  // with daylight showing through both door lights.
  const doorStart=layer(cut,3.56)
  block(0,1.374,-.096,2.032,2.749,.119,green)
  layer(doorStart,3.8)
  front(0,1.839,-.019,1.81,1.509,harbor,1,0,3).order=3.7
  cut=flat.length
  for(const x of [-1.038,1.038])block(x,1.421,0,.155,2.842,.193,beam)
  for(const x of [-.877,0,.877])block(x,1.372,.028,.078,2.643,.09,green)
  for(const x of [-.444,.444]){
    block(x,.588,.032,.693,.85,.079,oak,.79)
    block(x,1.85,.024,.023,1.6,.046,iron)
  }
  for(const y of [.065,1.081,1.825,2.605,2.793])block(0,y,.032,2.07,y===1.825?.042:.102,.117,y>2.7?oakStrip:green)
  block(.089,1.201,.117,.05,.249,.109,brass)
  front(0,2.801,.12,1.35,.363,wharf,1,1,2)
  turn(doorStart,4.301,1.377,-PI*.5)
  layer(cut,3.55)
  // A wooden settle and waxed coats on pegs opposite the ferry door.
  block(-4.055,.488,1.03,.589,.09,3.615,oakStrip)
  block(-4.237,1.95,1.03,.099,.209,3.527,oakStrip)
  for(let i=0;i<4;i++){
    const z=-.251+i*.865
    block(-4.055,.238,z,.489,.414,.091,beam)
    block(-4.113,1.94,z,.191,.06,.074,brass)
    if(i===2)continue
    const col=[['#352a20','#503624'],['#1b303e','#233c50'],[],['#845020','#a96827']][i]
    for(const s of [-1,1]){
      block(-4.045,1.387,z+s*.221,.167,.731,.14,col[0])
      block(-4.021,1.332,z+s*.096,.212,1.007,.174,col[1])
    }
    block(-4.053,1.844,z,.215,.207,.434,col[0])
  }

  // Raised oak top, panelled solid front, brass edge and a kick rail.
  const cherry=art(1024,160,(c,w,h)=>{
    const r=seq(3651)
    c.drawImage(oakStrip,0,0,w,h)
    fill(c,0,0,w,h,grad(c,0,0,0,h,'#140d0aae','#220f058a','#49170c2a','#1a140f50'))
    for(const x of [0,1,-1]){
      spot(c,w*.5+x*.97/8.45*w,135,31,'#100801fb')
      oval(c,w*.5+x*.97/8.45*w,138,33,16,'#1208064a')
    }
    for(const s of [-1,1]){
      spot(c,w*.5+s*.53/8.45*w,109,58,'#160e04f7')
      spot(c,w*.5+s*1.625/8.45*w,64,40,'#0d0806e0')
      spot(c,w*.5+s*1.285/8.45*w,122,33,'#ffb44ba0')
    }
    grain(c,r,12)
  })
  cut=flat.length
  block(0,.53,-.558,8.4,1.059,1.055,oak,.77)
  cut=layer(cut,2.85)
  block(0,1.092,-.509,8.45,.105,1.141,oakStrip,.98)
  flat.at(-1).tex=cherry;flat.at(-1).tint=1.18;flat.at(-1).segments=real?1:7
  cut=layer(cut,2.67)
  block(0,1.084,.066,8.432,.025,.028,gold)
  block(0,.103,.01,8.44,.144,.129,oakStrip,.83)
  for(let i=-4;i<=4;i++){
    const x=i*.97
    if(i!==-4)block(x-.485,.567,.029,.073,.935,.108,beam,1.05)
    block(x,.575,-.004,.802,.708,.064,green)
    for(const s of [-1,1]){
      block(x+s*.404,.575,.029,.029,.745,.023,tarnish)
      block(x,.575+s*.374,.029,.834,.035,.022,tarnish)
    }
  }
  cut=layer(cut,2.52)
  block(0,.244,.167,8.3,.038,.036,gold)
  block(0,.255,.184,8.3,.008,.008,edge)
  for(let j=-3;j<=3;j++)block(j*.97,.238,.1,.037,.045,.225,tarnish)
  cut=layer(cut,2.25)
  const tickets=Array.from({length:3},(_,i)=>{
    const x=.97*(i-1)
    const t=art(384,175,()=>{})
    block(x,.801,.082,.885,.419,.051,oakStrip,1.21)
    front(x,.801,.112,.835,.372,t,1,1,2)
    for(const s of [-1,1])block(x+s*.341,1.002,.113,.023,.121,.021,gold)
    bright.add(t)
    return t
  })

  layer(cut,2.18)
  // Two waxed magnums. A pair of letterpress neck labels are repainted only
  // with a different family cask. The silhouettes and reflected slivers stay
  // three-dimensional even viewed along the counter.
  const papers=[0,1].map(()=>art(192,224,()=>{})),bottles=[]
  const bottle=(x,y,z,size,i,hero=false)=>{
    const cap=i?'#db9338':'#a73820'
    const body=i?['#402013','#5b260f','#813d16','#b96634']:['#0b170e','#192519','#28412f','#728467']
    const rings=[[0,.118],[.015,.133],[.316,.133],[.396,.115],[.485,.056],[.529,.038],[.668,.038],[.67,.048],[.731,.048],[.744,.04],[.744,0]]
    spindle(x,y,z,rings.map(([h,r])=>[h*size,r*size]),hero?24:8,(k,j)=>{
      if(k>5)return k===8||k===10?cap:k===9?edge:'#803c21'
      return body[hero?(j===2||j===21?3:j===5||j===3?2:j<4||j>17?1:0):(j===0?2:j===7?1:0)]
    })
    if(hero){
      front(x,y+size*.207,z+.135*size,.212*size,.246*size,papers[i],1,1)
      bright.add(papers[i])
      front(x+.043*size,y+size*.376,z+.116*size,.01*size,.082*size,'#f6d7a5')
      front(x+.01*size,y+size*.595,z+.041*size,.006*size,.121*size,edge)
    }else if(i===0)front(x,y+.207*size,z+.135*size,.192*size,.137*size,'#b98c54')
  }
  for(let i=0;i<2;i++){
    const x=i?.53:-.53
    spindle(x,1.145,-.311,[[0,.197],[.018,.197],[.028,.187],[.028,0]],16,k=>k===2?gold:coal)
    const from=flat.length
    bottle(x,1.175,-.311,1,i,true)
    const body=flat.slice(from).map(f=>({f,local:f.pts.map(([u,v,w])=>[u-x,v-1.175,w+.311])}))
    const neck=flat.length
    spindle(Math.sign(x)*.022,1.143,-.122,[[0,.009],[.229,.012],[.457,.014],[.542,.017]],8,
      (k,j)=>j===1||j===7?'#ffdf87':i?'#b14513':'#fdac28')
    bottles.push({body,stream:flat.slice(neck).map(f=>({f,Y:f.pts.map(p=>p[1])})),tilt:-1,level:-1})
  }
  // Hanging hand pumps and bottle shelves sit behind the counter, with
  // real necks in front of the blue window rather than a printed frieze.
  for(const s of [-1,1]){
    cut=flat.length
    block(s*3.643,1.562,-3.398,.891,2.86,.149,oak,.88)
    for(const y of [.751,1.34,1.948,2.551]){
      block(s*3.643,y,-3.212,1.177,.077,.466,oakStrip)
      for(let j=-2;j<=2;j++)bottle(s*3.643+j*.186,y+.041,-3.117,.53,(j+2)%2)
    }
    for(let j=0;j<6;j++){
      const x=s*(.966+j*.242)
      bottle(x,.982,-3.432,.49+.084*(j%3),j%2)
    }
    layer(cut,3.25)
    const tower=s*1.625
    spindle(tower,1.146,-.648,[[0,.135],[.053,.135],[.067,.074],[.439,.074],[.486,.096],[.525,.094],[.57,.03],[.575,0]],12,
      (k,j)=>k===1||k===5?brass:j===1||j===11?edge:j<3?gold:tarnish)
    for(const j of [-1,1]){
      const x=tower+j*.096
      spindle(x,1.569,-.656,[[0,.066],[.112,.066],[.15,.042],[.267,.042],[.29,.051],[.332,.04],[.351,0]],12,(k,u)=>u===2?edge:k===2?gold:brass,true)
      spindle(x,1.536,-.378,[[-.083,.019],[0,.031],[.066,.032],[.102,.026],[.144,.036],[.268,.038],[.297,.019],[.297,0]],12,
        (k,u)=>k>4&&k<7?j>0?'#663218':'#211a10':u===2?edge:gold)
    }
    // Brass candle cups, a shallow pile of coasters, thumbed menus.
    for(const x of [s*1.285,s*2.202]){
      spindle(x,1.146,-.154,[[0,.069],[.101,.066],[.115,.052],[.121,0]],12,(k,j)=>k>1?'#fff1b9':j%3?gold:tarnish)
      spindle(x,1.262,-.154,[[0,.005],[.019,.016],[.077,0]],7,(k,j)=>k===1?'#fff2c3':j%2?'#ffc55e':'#ffe48a')
      block(x+.182,1.162,-.191,.15,.033,.183,'#ba9163')
    }
  }
  // One tasting glass per arrival. Flat faces at the base disappear when
  // empty. Two bars of glass highlight left and right edges without a costly
  // transparent pass or depth sorting headaches.
  const glasses=[]
  function tastingGlass(x,y,z,index){
    const mint=(k,j)=>j===1||j===14?'#fff6cf':j%4===0?'#a4c8dc':'#5b6059'
    const coaster=index===1?.116:.134
    spindle(x,y,z,[[0,coaster],[.011,coaster],[.011,0]],14,()=>index<0?brass:coal)
    const start=flat.length
    spindle(x,y+.011,z,[[0,.094],[.008,.094],[.025,.056],[.026,0]],16,mint)
    spindle(x,y+.325,z,[[0,.1],[.007,.1],[.007,.094]],16,mint)
    for(const j of [2,3,13,15]){
      const p=(y,r,o)=>[x+sin(j*tau/16)*r+o*cos(j*tau/16),y,z+cos(j*tau/16)*r-o*sin(j*tau/16)]
      const a=j%2?.0025:.0044
      put(j===2||j===13?'#ffedc8':'#a6b8c1',[p(y+.024,.079,-a),p(y+.024,.079,a),p(y+.329,.1,a),p(y+.329,.1,-a)])
    }
    const walls=flat.slice(start).map(f=>({f,Y:f.pts.map(p=>p[1])}))
    const liquid=[]
    // Only the two outer glasses take fruit beer. Its rose head and
    // ruby facets share the existing opaque glass material batch.
    for(let color=0;color<(index===0||index===2?3:2);color++){
      const before=flat.length
      spindle(x,y+.036,z,[[0,.072],[.246,.093],[.271,.093],[.275,0]],16,
        color===2?(k,j)=>k===2?'#f69d90':k===3?'#ffd4bd':j===2||j===15?'#ff7971':j%3?'#be1131':'#840f2d':
        (k,j)=>k===2?'#ffe39a':k===3?'#ffefd4':j===2||j===15?'#ffcf79':color?j%3?'#d96118':'#a03016':j%3?'#f6a123':'#ffd752')
      liquid.push(flat.slice(before).map(f=>({f,Y:f.pts.map(p=>p[1])})))
    }
    glasses.push({liquid,walls,base:y+.036,index,old:{}})
  }
  for(let i=0;i<3;i++)tastingGlass(i===1?.277:(i-1)*.97,1.146,i===1?-.096:-.122,i)
  tastingGlass(0,1.146,-.122,-1)
  // The measuring glass sits on a brass coaster separate from every order.
  const dashes=flat.length
  for(let i=0;i<5;i++)block(.117,1.232+i*.053,-.094,.033,.006,.01,edge)
  const benchBits=flat.slice(dashes)
  // Jo's glass carries the graduations as it lifts off the coaster. Put
  // aside the old fixed marks during her trial.
  let aside=false
  function clearBench(hide){
    if(aside===hide)return
    aside=hide
    for(const f of benchBits){
      for(let j=0;j<4;j++)f.pos.setY(f.index+j,hide?1.091:f.pts[j][1])
      f.pos.needsUpdate=true
    }
  }
  // A vented six-pack sits between the two source bottles. Set it back
  // from the rail so the guest can still taste from the same little glass.
  // Use the existing oak, glass and metal batches, keeping these faces last.
  const caseStart=flat.length
  block(0,1.162,-.61,.737,.033,.526,oakStrip)
  for(const s of [-1,1]){
    for(const y of [1.217,1.365]){
      block(0,y,-.61+s*.254,.738,.105,.021,oakStrip,1.18)
      block(s*.358,y,-.61,.017,.105,.486,oakStrip,.94)
      for(const x of [-.311,.311])front(x,y,-.343,.022,.022,gold)
    }
    for(const x of [-.331,.331])block(x,1.299,-.61+s*.222,.033,.267,.031,brass,.75)
    block(s*.114,1.281,-.61,.012,.204,.463,oakStrip)
  }
  block(0,1.288,-.61,.679,.22,.012,oakStrip)
  for(const s of [-1,1])for(let j=-1;j<=1;j++){
    const x=j*.226,z=-.61+s*.116
    spindle(x,1.179,z,[[0,.096],[.202,.096],[.267,.082],[.325,.037],[.457,.032],
      [.46,.041],[.498,.041],[.499,0]],real?10:7,(k,u)=>{
        if(k>4)return k===5?edge:k===7?'#c34025':'#812419'
        return u===1?'#799068':u===0?'#384e33':u===2?'#1e3425':'#111d16'
      })
    front(x+.014,1.565,z+.036,.008,.102,'#c1c5a2')
    front(x,1.491,z+.055,.063,.03,'#e8bc6f')
  }
  for(let j=caseStart;j<flat.length;j++)flat[j].caseOnly=true
  for(let j=start;j<flat.length;j++){
    flat[j].pub=true
    flat[j].cellar=true
  }
  turn(start,-7.96,6.6,PI*.5)

  function writeTickets(v,refresh,o,service){
    for(const [i,t] of tickets.entries()){
      const g=v.guests?.[i]||{},w=t.width,h=t.height,c=t.getContext('2d')
      fill(c,0,0,w,h,g.served?'#1e4c3e':g.active?'#222521':'#1c1b18')
      const r=seq(615+i)
      for(let j=0;j<99;j++){
        const x=w*r(),y=h*r()
        stroke(c,x,y,x+r()*51,y-r()*14,'#fffced08',r()*4)
      }
      c.strokeStyle=g.served?'#86b799':g.active?'#e5ac57':'#554e42';c.lineWidth=3
      c.strokeRect(7,7,w-14,h-14)
      if(service&&i===1&&service.round!==1&&!service.jo){
        weekendClue(c,service)
      }else if(!g.name){
        label(c,String(i+1).padStart(2,'0'),w/2,85,247,'500 78px Caveat, cursive','#b6a07c')
      }else{
        label(c,g.name,w/2,59,w-27,'bold 69px Georgia',g.served?'#c8ecd7':'#fff0cb')
        label(c,g.served?(g.sample?'Tasted':'Served'):g.recipe,w/2,125,w-28,'bold 44px Georgia',g.served?'#f7e6c1':'#ffd789')
      }
      grain(c,r,11);refresh(t)
    }
    for(const [i,t] of papers.entries()){
      const c=t.getContext('2d')
      fill(c,0,0,192,224,grad(c,0,0,192,0,'#ac8250','#fceacf','#e8cb92','#b08b62'))
      const ink=i?'#5d2718':'#273833'
      c.strokeStyle=ink;c.lineWidth=4;c.strokeRect(8,8,176,208)
      if(service?.jo){
        joLabel(c,service.jo,i,service.numbers[service.target]);refresh(t);continue
      }
      if(service?.round){
        const left=i?service.gift:'Young'
        label(c,left.toUpperCase(),96,66,165,'bold 35px Georgia',ink)
        label(c,i?'II':'I',96,130,165,'bold 58px Georgia',ink)
        label(c,'WINTER',96,186,165,'bold 26px Georgia',ink)
        grain(c,seq(124+i),18);refresh(t);continue
      }
      const hidden=o?.phase==='cherryDawn'||service
      const orchard=o?.phase==='cherryTaste'
      const mixLabel=orchard?(i?o.blend:o.reserved).map((v,j)=>v?o.numbers[j]:null).filter(n=>n!==null).join('·'):''
      label(c,hidden?'RÉSERVE':orchard?(i?'CHERRY':'HOUSE'):o?o.names[i].toUpperCase():i?(v.second||'Lantern').toUpperCase():'SUPPER',96,49,165,'bold 38px Georgia',ink)
      const n=v.blend??2,other=v.number===48?49:48
      const mix=n===3?v.number:n===0?other:n===2?v.number+'·'+other:other+'·'+v.number
      label(c,hidden?(i?'B':'A'):orchard?mixLabel:o?o.numbers[i]:i?v.other:mix,96,119,154,'bold 98px Georgia',ink)
      label(c,o?o.year:i&&v.second==='Oak'?v.name:i?'HARBOUR':n===0||n===3?'SINGLE':'BLEND',96,186,165,'bold 26px Georgia',ink)
      grain(c,seq(124+i),18);refresh(t)
    }
  }
  // Rotate a magnum about its base, lifting it clear of the nearby glasses.
  // The lip comes to rest just above the centre measure. Clip the stream
  // against the rising beer and cut it off when the player lets go.
  // During the first quarter second the bottle is still upright. Match the
  // target before the first 5 cl tick and stop filling as the lip lifts.
  function levelOf(v){
    const level=max(0,min(1,v.level||0))
    if(v.pour==null)return level
    if(level<.2)return max(0,(level-.112)*.2/.088)
    return level>.94?min(1,.94+(level-.94)*1.2):level
  }
  function tip(v,i){
    const bottle=bottles[i],s=i?1:-1
    const amount=v.pour===i?max(0,min(1,v.level||0)):0
    const k=min(1,amount/.127,(1-amount)/.045),tilt=k*k*(3-2*k)
    const level=tilt>.95?levelOf(v):0
    if(bottle.tilt===tilt&&bottle.level===level)return false
    if(bottle.tilt!==tilt){
      const a=s*tilt*1.93,u=cos(a),w=sin(a)
      const x=s*(.53+.19*tilt+.072*sin(PI*tilt)),y=1.175+.767*tilt+.077*sin(PI*tilt)
      for(const {f,local} of bottle.body){
        for(let j=0;j<4;j++){
          const [dx,dy,dz]=local[j],p=f.pts[j]
          p[0]=-8.271+dz+.189*tilt
          p[1]=y+dx*w+dy*u
          p[2]=6.6-(x+dx*u-dy*w)
          if(real)f.pos.setXYZ(f.index+j,...p)
        }
        if(real)f.pos.needsUpdate=true
      }
      bottle.tilt=tilt
    }
    if(bottle.level!==level){
      for(const {f,Y} of bottle.stream){
        for(let j=0;j<4;j++){
          const point=f.pts[j]
          point[1]=level?max(1.179+level*.271,Y[j]):1.128
          if(real)f.pos.setY(f.index+j,point[1])
        }
        if(real)f.pos.needsUpdate=true
      }
      bottle.level=level
    }
    return true
  }
  function clearMagnum(i){
    const bottle=bottles[i]
    if(bottle.tilt===-2)return false
    for(const {f} of [...bottle.body,...bottle.stream]){
      for(let j=0;j<4;j++)f.pos.setY(f.index+j,1.091)
      f.pos.needsUpdate=true
    }
    bottle.tilt=bottle.level=-2
    return true
  }
  let key
  function caseView(o){
    if(o.phase==='cherryTaste'||o.phase==='cherryDawn'){
      const dawn=o.phase==='cherryDawn'
      const sample=i=>{
        const served=!dawn&&!!o.tasted?.[i]
        return {name:dawn?(i?'Right':'Left'):(i?'Cherry':'Plain'),
          recipe:dawn?'Glass':'Taste',active:true,sample:true,served,beer:dawn||i?2:0,size:served?36:71}
      }
      return {guests:[sample(0),{name:o.who,recipe:dawn?'Blind tasting':'Two pours'},sample(1)]}
    }
    if(o.phase==='trial'){
      // Neither colour nor fill level gives away the saved recipe.
      const sample=name=>({name,recipe:'Glass',active:true,sample:true,beer:0,size:46})
      return {guests:[sample('Left'),{name:o.who,recipe:'Blind tasting'},sample('Right')]}
    }
    const [a,b]=o.blend
    const served=o.phase==='result',boxed=o.bottled
    const guests=[{name:o.who,recipe:'6 bottles',active:true,served,beer:Number(b>a),size:46}]
    if(boxed){
      guests.push({name:'№ '+o.numbers[0],recipe:o.names[0]+' × '+a},
        {name:'№ '+o.numbers[1],recipe:o.names[1]+' × '+b})
    }
    return {guests}
  }
  function update(view,refresh,force,o,w){
    const v=w?weekendTickets(w):o?caseView(o):view||{name:'Old Chapel',number:31,other:48}
    const jo=w?.jo,custom=real&&jo?.bench
    if(real)clearBench(!!custom)
    if(jo){
      const early=jo.phase==='keys'||jo.phase==='find'
      v.guests=[{name:w.guest||w.who,recipe:w.order,active:true},
        {name:'Jo',recipe:early?'Three winters':jo.win?'On the menu':jo.sample,active:true},
        {name:jo.right,recipe:jo.right==='Nell'?'Dry':'Round'}]
      if(jo.bench){
        v.tray=[Number(jo.fraction>.48)]
        v.level=jo.tasted?.47:.74
      }
    }
    const token=JSON.stringify([v.number,v.other,v.name,v.second,v.blend,v.guests,o?.year,o?.numbers,o?.names,o?.phase==='cherryTaste'?[o.blend,o.reserved]:null,w?.marks?.[w.target],w?.gift])
    let changed=token!==key||force
    if(changed){key=token;writeTickets(v,refresh,o,w)}
    for(let i=0;i<2;i++)if(custom?clearMagnum(i):tip(v,i))changed=true
    for(const {liquid,walls,base,index,old} of glasses){
      const guest=v.guests?.[index],served=guest?.served||guest?.sample
      const live=!custom&&index<0&&(v.pour!=null||v.tray?.length)
      const type=live?(v.pour??v.tray[0]):guest?.beer??Number(!!guest?.recipe?.includes(v.second||'Lantern'))
      const amount=live?levelOf(v):served?min(1,(guest.size||80)/100):0
      const present=!custom&&(index<0||!!served)
      if(old.present!==present){
        for(const {f,Y} of walls){
          for(let j=0;j<4;j++){
            f.pts[j][1]=present?Y[j]:base-.034
            if(real)f.pos.setY(f.index+j,f.pts[j][1])
          }
          if(real)f.pos.needsUpdate=true
        }
        old.present=present;changed=true
      }
      for(let i=0;i<liquid.length;i++){
        const depth=type===i?amount:0
        if(old[i]===depth)continue
        old[i]=depth;changed=true
        for(const {f,Y} of liquid[i]){
          for(let j=0;j<4;j++){
            const value=depth?base+(Y[j]-base)*depth:base-.034
            f.pts[j][1]=value
            if(real)f.pos.setY(f.index+j,value)
          }
          if(real)f.pos.needsUpdate=true
        }
      }
    }
    return changed
  }
  return {update,bright,deck}
}
