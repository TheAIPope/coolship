import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// Furnishings in metres. The room's two ends are batched independently so
// looking at the cellar doesn't also draw the delivery area behind the camera.
export function buildProps(scene, invalidate) {
  const tau = Math.PI * 2
  let seed = 4179
  const rand = () => (seed = Math.imul(seed,1664525)+1013904223 >>> 0) / 4294967296
  const pick = list => list[Math.floor(rand()*list.length)]
  // Keep the two sides separate. A single batch spanning the aisle makes
  // both banks of bottles render even with neither in the camera's view.
  const batches = [new Map(),new Map()]
  const indices = new Map()
  const std = (extra={}) => new T.MeshStandardMaterial({vertexColors:true,...extra})

  function paint(w,h,base,draw) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx=canvas.getContext('2d',{willReadFrequently:true})
    ctx.fillStyle=base
    ctx.fillRect(0,0,w,h)
    draw(ctx,w,h)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    map.wrapS=map.wrapT=T.RepeatWrapping
    return map
  }
  // Irregular overlapping stains and scratches at several scales.
  function stains(ctx,w,h,n,r,colours,aspect=1) {
    for(let i=0;i<n;i++){
      const x=rand()*w,y=rand()*h,s=(.2+.8*rand())*r
      ctx.fillStyle=pick(colours)
      ctx.beginPath()
      ctx.ellipse(x,y,s*aspect,s*.65,rand()*.5-.25,0,tau)
      ctx.fill()
    }
  }
  function grain(ctx,w,h,amount) {
    const pixels=ctx.getImageData(0,0,w,h)
    const a=pixels.data
    for(let i=0;i<a.length;i+=4){
      const delta=amount*(rand()+rand()-1)
      a[i]+=delta; a[i+1]+=delta; a[i+2]+=delta
    }
    ctx.putImageData(pixels,0,0)
  }
  const woodMap=paint(768,256,'#c4ac96',(ctx,w,h)=>{
    const dyes=['#3f22152d','#fff1c828','#30190c15','#a08f801c']
    stains(ctx,w,h,770,15,dyes,1.7)
    const knots=Array.from({length:6},()=>[rand()*w,rand()*h,5+rand()*8])
    for(let i=0;i<1100;i++) {
      const x0=rand()*w-240,y0=rand()*h,l=40+rand()*510,s=.7+rand()*.6
      ctx.beginPath()
      for(let x=x0;x<x0+l;x+=5) {
        let y=y0+Math.sin(x*.024+s+y0*.04)*1.9+rand()*.72
        for(const [kx,ky,r] of knots) {
          const d=(x-kx)/r
          if(Math.abs(d)<8) y+=Math.sign(y0-ky)*r*Math.exp(-d*d*.11-Math.abs(y0-ky)*.087)
        }
        ctx.lineTo(x,y)
      }
      ctx.lineWidth=rand()**4*3+.45
      ctx.strokeStyle=pick(dyes)
      ctx.stroke()
    }
    for(const [x,y,r] of knots) {
      for(let j=1;j<8;j++){
        ctx.beginPath()
        ctx.ellipse(x,y,r*.32*j,r*.134*j,-.045,0,tau)
        ctx.strokeStyle=j<4?'#301e15a3':'#42251652'
        ctx.stroke()
      }
    }
    stains(ctx,w,h,2600,2.2,dyes)
    grain(ctx,w,h,50)
  })
  const timber=std({roughness:.83,map:woodMap,bumpMap:woodMap,bumpScale:.004})
  const rustMap=paint(128,128,'#bdb6aa',(ctx,w,h)=>{
    stains(ctx,w,h,600,5,['#4c2b1538','#7350352a','#ffedd722','#cf704012'])
    grain(ctx,w,h,47)
  })
  const matte=std({roughness:.84})
  const iron=std({roughness:.63,metalness:.49,map:rustMap})
  const pewter=std({roughness:.43,metalness:.54,map:rustMap})
  const copperMap=paint(512,256,'#b46b49',(ctx,w,h)=>{
    const spots=['#45251a22','#fee3ac13','#170f0b22','#49261415','#963d2415']
    for(const [n,r] of [[108,47],[295,20],[2300,5]]) stains(ctx,w,h,n,r,spots)
    for(let i=0;i<78;i++) {
      const x=rand()*w,y=pick([68,88,161,211,rand()*h])
      const radius=rand()*14
      for(let j=0;j<32;j++){
        ctx.fillStyle=pick(['#26544554','#78827662','#74a89f53','#34372e42'])
        ctx.fillRect(x+(rand()-.5)*radius*2,y+rand()**4*radius*2.8,rand()*3,rand()*2.5)
      }
    }
    for(let i=0;i<190;i++){
      ctx.fillStyle=pick(['#ffd5a011','#2614081c','#3436312d'])
      ctx.fillRect(rand()*w,rand()*h,rand()*1.8,rand()*70+7)
    }
    grain(ctx,w,h,34)
  })
  const copper=std({map:copperMap,roughness:.54,metalness:.51,bumpMap:copperMap,bumpScale:.003})
  const canvasMap=paint(256,256,'#d2b89b',(ctx,w,h)=>{
    stains(ctx,w,h,480,12,['#3b2b1b21','#ede7d118','#4c281415'])
    for(let i=0;i<128;i++){
      ctx.fillStyle=pick(['#80654a68','#4c382a61','#976e486b'])
      ctx.fillRect(2*i,0,1,h)
      ctx.fillRect(0,2*i,w,1)
    }
    for(const x of [20,26,217,223]) {
      ctx.fillStyle='#3a3e3578'
      ctx.fillRect(x,0,2,h)
    }
    ctx.textAlign='center'
    ctx.font='bold 19px Georgia, serif'
    ctx.fillStyle='#25211d88'
    ctx.fillText('BRUXELLES',128,142)
    grain(ctx,w,h,33)
  })
  const burlap=std({map:canvasMap,bumpMap:canvasMap,bumpScale:.002,roughness:.92})
  const glassMap=paint(128,128,'#efede6',(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,0,w,0)
    for(const [x,c] of [[0,'#15150012'],[.078,'#fffdf029'],[.083,'#f0ffe1dc'],[.099,'#f0ffe11f'],[.145,'#10190048'],[.5,'#1115003e'],[.77,'#fafff335'],[.905,'#ffffffa0'],[.93,'#f0f0de18'],[1,'#15150012']])g.addColorStop(x,c)
    ctx.fillStyle=g
    ctx.fillRect(0,0,w,h)
    stains(ctx,w,h,720,1.2,['#301d1332','#2e382a24','#e3ceb83a'])
    grain(ctx,w,h,23)
  })
  const glass=std({map:glassMap,roughness:.255,metalness:.14})
  const softEdge=paint(64,64,'#ffffff00',ctx=>{
    const g=ctx.createRadialGradient(32,32,0,32,32,32)
    g.addColorStop(0,'#fff')
    g.addColorStop(.43,'#ffffffbc')
    g.addColorStop(1,'#ffffff00')
    ctx.fillStyle=g
    ctx.fillRect(0,0,64,64)
  })
  softEdge.wrapS=softEdge.wrapT=T.ClampToEdgeWrapping
  const shade=new T.MeshBasicMaterial({map:softEdge,vertexColors:true,transparent:true,opacity:.69,depthWrite:false})
  const label=std({map:paint(192,112,'#cbb895',(ctx,w,h)=>{
    ctx.lineWidth=1.7
    ctx.strokeStyle=ctx.fillStyle='#443226'
    ctx.strokeRect(5,5,w-10,h-10)
    ctx.textAlign='center'
    ctx.font='bold 19px Georgia,serif'
    ctx.fillText('BRASSERIE',96,32)
    ctx.font='italic 27px Georgia,serif'
    ctx.fillText('Bruxelles',96,65)
    ctx.fillRect(52,80,88,2)
    stains(ctx,w,h,140,7,['#6a431931','#332d2513','#fff4e639'])
    grain(ctx,w,h,44)
  })})

  // Local transforms allow grouped objects to be set down a little askew.
  let placement
  function place(x,y,z,yaw,build) {
    const old=placement
    placement=new T.Matrix4().makeRotationY(yaw).setPosition(x,y,z)
    if(old)placement.premultiply(old)
    build()
    placement=old
  }
  function add(g,m,color,x,y,z,rx=0,ry=0,rz=0) {
    if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2))
    if(rx)g.rotateX(rx)
    if(rz)g.rotateZ(rz)
    if(ry)g.rotateY(ry)
    g.translate(x,y,z)
    if(placement)g.applyMatrix4(placement)
    const c=new T.Color(color),p=g.attributes.position
    const a=new T.BufferAttribute(new Float32Array(p.count*3),3)
    for(let i=0;i<a.count;i++){
      const dust=m===glass?Math.max(0,g.attributes.normal.getY(i))*.031:0
      const occlusion=.53+.47*Math.min(1,Math.max(0,p.getY(i)*2.43))
      a.setXYZ(i,(c.r+dust)*occlusion,(c.g+dust*.88)*occlusion,(c.b+dust*.74)*occlusion)
    }
    g.setAttribute('color',a)
    if(!g.index){
      if(!indices.has(p.count))indices.set(p.count,new T.BufferAttribute(Uint16Array.from({length:p.count},(_,i)=>i),1))
      g.setIndex(indices.get(p.count))
    }
    const side=placement?placement.elements[12]:x
    const batch=batches[m.transparent||side<0?0:1]
    if(!batch.has(m))batch.set(m,[])
    batch.get(m).push(g)
  }
  function board(x,y,z,w,h,d,col,m=timber,turn=0,edge=.009,tilt=0) {
    const g=edge?new RoundedBoxGeometry(w,h,d,1,edge):new T.BoxGeometry(w,h,d)
    if(m===timber){
      const uv=g.attributes.uv,vertical=h>w&&h>d,offset=rand()
      for(let i=0;i<uv.count;i++){
        const a=uv.getX(i),b=uv.getY(i)
        uv.setXY(i,offset+(vertical?b:a),offset*.68+(vertical?a:b)*.36)
      }
    }
    add(g,m,col,x,y,z,0,turn,tilt)
  }
  function lathe(x,y,z,points,m,col,n=16,turn=0) {
    const g=new T.LatheGeometry(points.map(([r,h])=>new T.Vector2(r,h)),n)
    add(g,m,col,x,y,z,0,turn)
  }
  function cyl(x,y,z,r,h,m,col,n=12,rx=0,rz=0) {
    add(new T.CylinderGeometry(r,r,h,n),m,col,x,y,z,rx,0,rz)
  }
  function ring(x,y,z,r,t,m,col,rx=Math.PI/2,ry=0) {
    add(new T.TorusGeometry(r,t,6,r>.4?44:20),m,col,x,y,z,rx,ry)
  }
  function stroke(points,r,m,col,n=8) {
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    add(new T.TubeGeometry(path,n,r,7,false),m,col,0,0,0)
  }
  function shadow(x,y,z,w,d) {
    add(new T.PlaneGeometry(w,d),shade,0x130f0a,x,y+(y===0 ? .014 : .002),z,-Math.PI/2)
  }
  const plank=()=>pick([0xb99979,0x998067,0xa1866a,0xc69875,0xae916e])
  const blackIron=0x584d43
  const metal=0x9a8971
  function bottle(x,y,z,h,mark=false,cork=false) {
    const r=h*(.123+rand()*.018)
    const tint=pick([0x152619,0x1b2818,0x233225,0x1c2818,0x161f14,0x2e2718])
    lathe(x,y,z,[[.89,0],[.99,.027],[1,.055],[.99,.531],[.94,.582],[.77,.631],[.49,.695],[.369,.76],[.317,.922],[.427,.926],[.425,.962],[.363,.976],[.362,1],[.223,1],[.223,.936]].map(([a,b])=>[a*r,b*h]),glass,tint,mark?16:10,rand()*.53)
    if(cork)cyl(x,y+h,z,r*.293,h*.081,matte,pick([0xb08a59,0xd3bb92,0x825f3b]),10)
    if(mark) {
      const paper=new T.CylinderGeometry(r*1.025,r*1.025,h*.201,10,1,true,-1.19,2.38)
      add(paper,label,pick([0xad9c89,0xe1cfab,0xdfcdb6]),x,y+.322*h,z,0,(rand()-.5)*1.4)
    }
    shadow(x,y,z,r*3.48,r*3)
  }

  // Narrow bottle bank with blackened steel bracing and uneven fills.
  const shelfX=4.727
  for(let i=0;i<10;i++)board(3.768+i*.213,1.857,-1.543,.21,3.7,.061,0x66503f)
  for(const x of [3.703,5.748]){
    for(const z of [-1.446,-.999])board(x,1.858,z,.105,3.716,.107,0x917659)
    for(let i=0;i<7;i++){
      const y=.19+i*.571
      board(x,y,-.938,.121,.104,.019,blackIron,iron,0,.003)
      cyl(x,y,-.92,.014,.021,iron,metal,7,Math.PI/2)
    }
  }
  for(let j=0;j<7;j++){
    const y=.19+j*.571
    board(shelfX,y,-1.234,2.147,.059,.617,plank())
    if(j===6)break
    for(let i=0;i<13;i++) {
      const x=3.891+i*.139
      if(rand()<.15 || j===4&&i>8)continue
      bottle(x,y+.0295,-1.066-rand()*.118,.386+rand()*.072,rand()<.14,rand()<.64)
    }
  }
  board(shelfX,3.704,-1.234,2.205,.071,.661,0x9a8167)
  shadow(shelfX,0,-1.263,3.15,1.37)

  // Elm table with a thick apron, through bolts and a worn split top.
  const tableY=1.046
  shadow(4.43,0,1.674,3.01,2.02)
  for(const x of [3.474,5.365]){
    for(const z of [1.159,2.182]){
      board(x,.504,z,.133,1.008,.146,0x997657)
      board(x,.094,z,.141,.049,.154,blackIron,iron)
      shadow(x,0,z,.484,.461)
    }
    board(x,.856,1.674,1.087,.162,.084,0x8a684a,timber,Math.PI/2)
  }
  for(const z of [1.162,2.192]){
    board(4.421,.844,z,2.036,.171,.093,0x93684c)
    board(4.421,.249,z,1.839,.088,.081,0x825d46)
    for(const x of [3.474,5.365])cyl(x,.857,z+.06,.026,.029,iron,blackIron,7,Math.PI/2)
  }
  for(let i=0;i<6;i++)board(4.426,1.003,1.115+i*.223,2.215+rand()*.03,.086,.219,plank())
  for(const [x,z,h,mark,cork] of [[3.547,1.22,.481,false,true],[3.754,1.342,.427,false,false],[4.421,1.163,.457,true,true],[4.571,1.326,.506,false,true],[4.778,1.136,.446,false,true]])bottle(x,tableY,z,h,mark,cork)
  // Pewter measure, wire handle and turned foot.
  place(4.683,tableY,1.964,-.45,()=>{
    shadow(0,0,0,.523,.431)
    lathe(0,0,0,[[0,0],[.126,0],[.133,.012],[.133,.023],[.121,.027],[.111,.067],[.102,.294],[.111,.304],[.111,.316],[.098,.316],[.087,.29],[.094,.044],[0,.042]],pewter,0xc1b7a2,23)
    stroke([[.102,.276,0],[.195,.284,0],[.223,.222,0],[.192,.128,0],[.109,.063,0]],.014,pewter,0xb3ac99,16)
    ring(0,.057,0,.115,.005,pewter,0x998f7f)
  })
  // A pair of loose corks, a dark glass inkwell, dip pen and brass rule.
  for(const [x,z] of [[4.194,1.226],[4.035,1.34]])cyl(x,tableY+.023,z,.023,.064,matte,0x936d45,12,Math.PI/2)
  lathe(3.965,tableY,1.209,[[.064,0],[.065,.067],[.037,.082],[.037,.1],[.026,.1],[.026,.077]],glass,0x2f2c26,12)
  shadow(3.965,tableY,1.209,.228,.204)
  board(4.453,tableY+.008,1.981,.323,.013,.015,0x4c2c18,matte,-1.458,.005)
  board(4.473,tableY+.008,2.16,.051,.009,.014,0xb29973,pewter,-1.458,.004)
  board(5.047,tableY+.006,1.507,.61,.011,.046,metal,pewter,-.526,.002)
  // Folded, stained ledger leaves. The pen strokes follow the ruled columns.
  const paper=std({roughness:.93,side:T.DoubleSide,map:paint(768,512,'#d8c6a5',(ctx,w,h)=>{
    stains(ctx,w,h,230,19,['#60350912','#ffffdf24','#c2a17424'])
    const grad=ctx.createLinearGradient(0,0,w,0)
    for(const [p,c] of [[0,'#54351e60'],[.032,'#d8a96918'],[.42,'#fffded32'],[.5,'#301c10bd'],[.59,'#fffcdf1a'],[.961,'#fffcdf12'],[1,'#7540216c']])grad.addColorStop(p,c)
    ctx.fillStyle=grad
    ctx.fillRect(0,0,w,h)
    ctx.fillStyle='#433327'
    ctx.font='italic 24px Georgia,serif'
    ctx.fillText('Livre de cave',84,51)
    ctx.fillText('Bruxelles, 1899',469,51)
    for(const l of [23,410]){
      ctx.fillStyle='#6b2c215c'
      for(const offset of [55,58,268])ctx.fillRect(l+offset,66,1,397)
      ctx.fillStyle='#332d2449'
      for(let i=0;i<=17;i++)ctx.fillRect(l,69+i*23,333,1)
      ctx.fillStyle=ctx.strokeStyle='#241d1bc4'
      ctx.font='italic 13px Georgia,serif'
      for(let i=0;i<(l===23?17:10);i++){
        let x=l+65
        const y=85+i*23
        ctx.fillText(String(3+i),l+17,y)
        ctx.fillText(String(7+Math.floor(rand()*215))+' L',l+277,y)
        const lim=l+129+rand()*91
        while(x<lim) {
          ctx.beginPath()
          ctx.moveTo(x,y)
          for(let j=0;j<7;j++){
            ctx.quadraticCurveTo(x+6,y-rand()**2*25,x+5,y+rand()*4-3)
            x+=5
          }
          ctx.lineWidth=1.71
          ctx.stroke()
          x+=7
        }
      }
    }
    grain(ctx,w,h,24)
  })})
  place(3.905,tableY,1.913,-.131,()=>{
    shadow(0,0,0,1.34,.947)
    board(0,.014,0,.951,.028,.669,0x4a281e,matte)
    for(const side of [-1,1]){
      for(let i=0;i<6;i++)board(.226*side,.031+i*.009,0,.451,.011,.622+rand()*.008,i%2?0xb2a28f:0x998263,matte,0,.002)
    }
    const pages=new T.PlaneGeometry(.917,.638,38,7)
    const pos=pages.attributes.position
    for(let i=0;i<pos.count;i++){
      const x=Math.abs(pos.getX(i))
      pos.setZ(i,.087+.05*Math.sin(x*7.09)+.008*x*Math.sin(i*.37))
    }
    pages.computeVertexNormals()
    add(pages,paper,0xfff8ee,0,0,0,-Math.PI/2)
  })

  // Retired copperware. Rivet rows cross the oxidised seam of each sheet.
  place(-4.768,0,-.433,.09,()=>{
    shadow(0,0,0,3.13,2.93)
    for(let i=0;i<4;i++){
      const a=tau*(i+.5)/4
      const x=.791*Math.sin(a),z=.791*Math.cos(a)
      cyl(x,.316,z,.086,.632,iron,blackIron)
      cyl(x,.048,z,.117,.096,iron,blackIron)
      shadow(x,0,z,.48,.52)
    }
    const body=[[0,.359],[.681,.36],[.818,.401],[.906,.467],[.943,.544],[.947,.636],[.947,1.928],[.934,1.981],[.933,2.064],[.894,2.154],[.811,2.267],[.677,2.394],[.501,2.488],[.295,2.534],[.192,2.541],[.192,2.584],[.224,2.601],[.224,2.637],[0,2.637]]
    lathe(0,0,0,body,copper,0xffffff,44,Math.PI)
    for(const [y,r,t] of [[.531,.944,.016],[.637,.947,.019],[1.909,.947,.012],[2.012,.942,.022],[2.059,.934,.013],[2.61,.227,.012]]){
      ring(0,y,0,r,t,copper,0xebd2b7)
    }
    for(let i=0;i<36;i++) {
      const a=tau*i/36
      const x=.948*Math.sin(a),z=.948*Math.cos(a)
      for(const y of [.677,1.868])add(new T.IcosahedronGeometry(.02),iron,0xba815b,x,y,z)
    }
    for(const theta of [-.56,.925,2.51]){
      place(0,0,0,theta,()=>{
        board(0,1.274,.948,.071,1.269,.018,0xeaebe9,copper,0,.004)
        for(let i=0;i<10;i++)add(new T.IcosahedronGeometry(.016),iron,0xb78161,0,.725+.122*i,.957)
      })
    }
    for(const sign of [-1,1]){
      board(sign*.962,1.72,0,.042,.143,.19,metal,iron)
      ring(sign*.983,1.616,0,.11,.014,iron,blackIron,0,Math.PI/2)
    }
    stroke([[-.073,2.633,0],[-.068,2.701,0],[.062,2.701,0],[.07,2.633,0]],.014,iron,blackIron)
  })

  const stamp=new T.MeshBasicMaterial({map:paint(256,54,'#ffffff00',(ctx,w,h)=>{
    ctx.textAlign='center'
    ctx.font='bold 31px Georgia, serif'
    ctx.fillStyle='#291b12ce'
    ctx.fillText('BRUXELLES',w/2,h*.707)
    ctx.globalCompositeOperation='destination-out'
    stains(ctx,w,h,730,1.7,['#fff9','#ffff','#fff5'],1.7)
  }),transparent:true,depthWrite:false,color:0x544034})

  function crate(x,y,z,angle=0,full=true) {
    place(x,y,z,angle,()=>{
      shadow(0,0,0,1.39,1.045)
      board(0,.028,0,.974,.056,.684,0x8c755b,timber,0,0)
      for(const s of [-1,1]){
        for(const t of [-1,1])board(s*.437,.211,t*.289,.074,.423,.083,plank(),timber,0,.004)
        for(let i=0;i<3;i++){
          const cy=.079+i*.144
          const tilt=(rand()-.5)*.014
          board(0,cy,s*.348,1.02,.122,.031,plank(),timber,0,.005,tilt)
          board(s*.491,cy,0,.657,.123,.036,plank(),timber,Math.PI/2,.004)
          for(const t of [-1,1])cyl(t*.438,cy,s*.361,.011,.012,iron,blackIron,7,Math.PI/2)
        }
        if(rand()>.24)add(new T.PlaneGeometry(.621,.128),stamp,0xffffff,0,.224,s*.366,0,s===1?0:Math.PI)
      }
      if(full)for(let i=0;i<5;i++)for(let j=0;j<3;j++){
        if(rand()<.14)continue
        bottle((i-2)*.149,.056,(j-1)*.154,.459+rand()*.053,false,rand()>.64)
      }
    })
  }
  crate(-4.349,0,1.405,.11)
  crate(4.376,0,.187,-.165,false)
  crate(4.373,.431,.185,-.152)
  function sack(x,z,r,h,angle=0) {
    place(x,0,z,angle,()=>{
      const profile=[[.68,0],[.858,.028],[.946,.082],[.988,.225],[.967,.291],[1,.42],[.938,.614],[.885,.672],[.604,.748],[.236,.814],[.186,.84],[.446,.941],[.377,1],[.127,.858],[0,.828]]
      const g=new T.LatheGeometry(profile.map(([a,b])=>new T.Vector2(a*r,b*h)),28)
      const p=g.attributes.position
      for(let i=0;i<p.count;i++) {
        const a=Math.atan2(p.getX(i),p.getZ(i))
        const b=p.getY(i)/h
        const f=1+.046*Math.sin(6*a+b)+.048*Math.sin(11*a+2*b)+.019*Math.cos(8*a+16*b)
        p.setXYZ(i,p.getX(i)*f+.047*b,p.getY(i)*(1+.039*Math.sin(5*a+.96)),p.getZ(i)*f*.9)
      }
      g.computeVertexNormals()
      add(g,burlap,0xd4c6ae,0,0,0,0,Math.PI)
      shadow(0,0,0,r*3.3,r*2.84)
      for(let i=0;i<3;i++)ring(-.038,.814*h+.014*i,0,r*.24,.013,matte,0x68533d)
    })
  }
  sack(-5.28,.869,.397,1.051,.275)
  sack(-5.101,1.602,.318,.739,.584)
  sack(5.281,.343,.326,.928,-.417)

  const props=new T.Group()
  props.name='Cellar furnishings'
  // The merged shelves and stacks are static, in room coordinates. Their
  // bounding spheres reach several metres past the shelf edges.
  const box=new T.Box3()
  function intersectsFrustum(frustum){
    return frustum.intersectsBox(box.copy(this.geometry.boundingBox).applyMatrix4(this.matrixWorld))
  }
  function finish(name) {
    const group=new T.Group()
    group.name=name
    for(const batch of batches)for(const [material,geos] of batch) {
      const mesh=new T.Mesh(mergeGeometries(geos),material)
      mesh.geometry.computeBoundingBox()
      mesh.intersectsFrustum=intersectsFrustum
      mesh.castShadow=mesh.receiveShadow=!material.transparent
      group.add(mesh)
    }
    for(const batch of batches)batch.clear()
    props.add(group)
  }
  for(const x of [-3.06,-1.02,1.02,3.06])shadow(x,0,0,1.16,3.34)
  for(const x of [-2,0,2])shadow(x,0,0,4.38,3.3)
  for(const x of [-5.48,5.48])for(const z of [-2.1,3.5,9.93])shadow(x,0,z,1.9,1.88)
  shadow(4.73,0,8.4,2.9,4.73)
  shadow(-4.9,0,6.4,4.4,7.46)
  finish('Cellar inventory')

  // Unpacked returns frame the lower part of the portrait view.
  crate(-1.55,0,5.38,.17,false)
  crate(-1.53,.431,5.38,.11,true)
  crate(-.98,0,6.08,-.32,true)
  sack(-1.13,4.45,.37,1.07)
  crate(2.06,0,5.62,-.27,false)
  crate(2.08,.432,5.61,-.28,false)
  crate(2.04,.864,5.60,-.15,true)
  sack(1.47,5.94,.33,.87,-.2)
  finish('Returns')
  for(const mesh of props.children.at(-1).children)mesh.castShadow=false


  // The loading wall is visible when the player turns around.
  crate(-4.908,0,10.333,.058,false)
  crate(-4.91,.431,10.328,.061,false)
  crate(-4.899,.862,10.32,.036)
  crate(-3.736,0,10.271,-.117)
  crate(-4.528,0,9.548,-.034,false)
  sack(-3.396,9.608,.302,.886)
  // A cast-iron hand truck with iron-rimmed spoked wheels.
  place(4.31,0,10.037,.157,()=>{
    shadow(0,0,0,1.808,1.673)
    for(const s of [-1,1]){
      const x=s*.464
      board(x,1.148,.311,.071,1.909,.071,0x8e775d)
      board(x,2.063,.426,.34,.066,.057,0xa78265,timber,Math.PI/2)
      board(x,.447,.296,.091,.324,.087,blackIron,iron)
      ring(s*.588,.322,.208,.285,.031,iron,blackIron,0,Math.PI/2)
      for(let i=0;i<5;i++){
        const spoke=new T.CylinderGeometry(.012,.012,.55,6)
        spoke.rotateX(i*Math.PI/5)
        add(spoke,iron,blackIron,s*.588,.322,.208)
      }
      cyl(s*.588,.322,.208,.065,.129,iron,metal,12,0,Math.PI/2)
    }
    cyl(0,.322,.208,.038,1.216,iron,blackIron,12,0,Math.PI/2)
    for(const y of [.639,1.136,1.684])board(0,y,.301,.932,.088,.058,0x9b8061)
    board(0,.122,-.126,1.078,.056,.828,0x735a43)
    crate(0,.15,-.143,0,false)
    crate(0,.581,-.143,0)
  })
  finish('Deliveries')
  scene.add(props)
  invalidate?.()
  return props
}
