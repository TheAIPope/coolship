// The Valley • a summer drive through Brabant. X east, Z south, +Z is the
// front of the model. Roads, tyres, map, brush strokes and hit targets all
// come from these same curves, including on a device without WebGL.
import * as T from 'three'
import {deliveryVan} from './run-van.js'

const {min,max,cos,sin,PI,atan2,hypot}=Math
const angle=.854,alt=sin(angle),elev=cos(angle),scale=.435
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const clamp=t=>max(0,min(t,1))
const smooth=t=>clamp(t)**2*(3-2*clamp(t))
const vec=(x,y,z)=>new T.Vector3(x,y,z)
const src=n=>window.CELLAR_ASSETS?.['materials/'+n]||'materials/'+n
const unit=(w,h)=>min(w/11.8,h/10.4)
const labels={cellar:'Cellar',orchard:'Orchard',rosa:'Rosa’s',jan:'Jan’s'}
const sides={cellar:-1,orchard:1,rosa:-1,jan:1}
const north=id=>id==='cellar'||id==='orchard'
const lanes={cross:[[0,0]]}
const curve=arr=>new T.CatmullRomCurve3(arr.map(([x,z])=>vec(x,0,z)))
const roads={}
for(const id of Object.keys(sides)){
  const k=sides[id]
  const pts=north(id)?[[1.34,-.16],[1.89,-1.32],[2.37,-2.19],[3.02,-2.37]]:
    [[1.37,.22],[1.95,1.38],[1.72,2.88],[2.01,4.02],[2.68,4.37]]
  lanes[id]=pts.map(([x,z])=>[k*x,z+(id==='jan'?.07:0)])
}
for(const [a,A] of Object.entries(lanes))for(const [b,B] of Object.entries(lanes))if(a!==b){
  const pts=A.slice().reverse()
  if(a!=='cross'&&b!=='cross'&&sides[a]!==sides[b])pts.push([0,0])
  roads[a+b]=curve(pts.concat(B))
}
export function valleyPoint(id,w,h){
  const [x,z]=lanes[id].at(-1),u=unit(w,h)
  return [w*.5+x*u,h*.5+(z*alt-.18)*u]
}
function sheet(w,h=w){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  return canvas.getContext('2d')
}
function tex(c){
  const t=new T.CanvasTexture(c.canvas)
  t.colorSpace=T.SRGBColorSpace
  t.anisotropy=2
  return t
}
const stream=z=>.32*sin(z*1.14)-.17*sin(.5*z)
function pastures(){
  const c=sheet(1536,1920),r=rng(1939)
  c.translate(768,960);c.scale(64,60)
  c.fillStyle='#66733b';c.fillRect(-12,-16,24,32)
  function wash(x,z,a,b,col){
    c.save();c.translate(x,z);c.scale(a,b)
    const g=c.createRadialGradient(0,0,0,0,0,1)
    g.addColorStop(0,col);g.addColorStop(1,'transparent')
    c.fillStyle=g;c.fillRect(-1,-1,2,2)
    c.restore()
  }
  for(let i=0;i<670;i++)wash(r()*24-12,r()*32-16,.8+r()*2,.38+r()*1.45,
    ['#dcc35456','#daad4571','#353e2538','#00482781'][i%4])
  // Strips of cereal grain, hedge and rows of drying hay.
  for(const side of [-1,1])for(const [x,z,w,d,turn,k] of [
    [8.68,-2.42,5.7,9,-.21,1],[7.45,4.58,5,8,.05,0],
    [4.57,10.7,8,8,.21,1],[3,-10.65,5,6,.12,side>0?0:1],[8.1,-11,6,7,.36,0]
  ]){
    c.save();c.scale(side,1);c.translate(x,z);c.rotate(turn)
    c.fillStyle=k?'#b49448':'#534727';c.fillRect(-w/2,-d/2,w,d)
    for(let j=-w/2;j<w/2;j+=.089){
      c.fillStyle=k?r()<.3?'#d8b966':'#c8a258':r()<.5?'#98a246':'#6b7d2b'
      c.fillRect(j,-d/2,r()*.035+.04,d)
      if(k&&r()<.06){
        c.fillStyle='#70542d93'
        for(const off of [0,.22])c.fillRect(j+off,-d/2,.045,d)
      }
    }
    c.restore()
  }
  // A winding stream runs through the two stone bridges.
  c.lineJoin=c.lineCap='round'
  for(const [width,color] of [[1.62,'#35401f7d'],[1.28,'#423f25'],[1.14,'#7b9059'],[1.02,'#284535'],[.827,'#3c6b56'],[.65,'#477b6c']]){
    c.beginPath()
    for(let z=-16;z<16.1;z+=.086)c.lineTo(stream(z)+r()*.063,z)
    c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  for(let i=0;i<3300;i++){
    const z=r()*28-14
    c.fillStyle=r()<.5?'#f4e6ac75':'#12382754'
    c.fillRect(stream(z)+r()*.883-.46,z,r()*.164,r()*.04)
  }
  const rays=[...Object.keys(sides).map(id=>roads['cross'+id])]
  for(const s of [-1,1]){
    for(const upper of [true,false]){
      const pts=upper?[[3.02,-2.37],[4.55,-2.42],[5.44,-3.69],[5.56,-5.54],[4.41,-6.89],[2,-7.26],[0,-7.4]]:
        [[2.68,4.37],[4.51,4.57],[5.4,5.28],[4.99,5.71],[1.18,6.2],[0,6.25]]
      rays.push(curve(pts.map(([x,z])=>[x*s,z])))
    }
  }
  const traces=rays.map(q=>q.getSpacedPoints(140))
  for(const [w,col,shift] of [
    [1.225,'#74563044',0],[1.125,'#82734874',0],[1.04,'#674927',0],[.99,'#8e714d',0],
    [.9,'#b79b6c',0],[.805,'#cdb789',0],[.11,'#b09a6d',.25],[.11,'#b09a6d',-.25],[.085,'#d7c59d',0]]){
    for(const pts of traces){
      c.beginPath()
      for(let i=1;i<pts.length;i++){
        const p=pts[i],b=pts[i-1],a=atan2(b.z-p.z,b.x-p.x)
        const f=shift+r()*(shift?.017:.035)
        c.lineTo(p.x+f*sin(a),p.z-f*cos(a))
      }
      c.strokeStyle=col;c.lineWidth=w;c.stroke()
    }
  }
  for(const pts of traces)for(let i=1;i<pts.length;i++){
    const p=pts[i],b=pts[i-1],a=atan2(b.z-p.z,b.x-p.x)
    for(let j=0;j<14;j++){
      const l=r()*.47+.18,x=p.x+(j%2?l:-l)*sin(a),z=p.z-(j%2?l:-l)*cos(a)
      c.fillStyle=r()<.35?'#fff6c861':'#4f381e4c'
      c.fillRect(x,z,r()*.058,r()*.042)
    }
  }
  for(let i=0;i<4800;i++){
    const x=r()*16-8,z=r()*22-11
    if(Math.abs(x-stream(z))<.44)continue
    c.fillStyle=i%2?'#ffffbe4d':'#2b260f2c';c.fillRect(x,z,.034,.026)
  }
  const shade=(x,z,a,b,alpha=.6)=>wash(x,z,a,b,'rgba(16,19,11,'+alpha+')')
  function finish(){
    const pixels=c.getImageData(0,0,1536,1920),data=pixels.data
    for(let i=0;i<data.length;i+=4){
      const k=(r()-.5)*30
      data[i]+=k;data[i+1]+=k;data[i+2]+=k
    }
    c.putImageData(pixels,0,0)
    return tex(c)
  }
  return {shade,finish}
}

// Four clusters of leaves. Each is used on many different tilted boughs.
function crowns(){
  const c=sheet(512),r=rng(304)
  for(let k=0;k<4;k++){
    c.save();c.translate(k%2?384:128,k>1?384:128)
    const cherry=k===3
    for(let i=0;i<500;i++){
      const t=2*PI*r(),d=Math.sqrt(r())*(96+6*sin(t*8)+4*sin(t*5)),x=d*cos(t),y=d*sin(t)
      const light=.78+r()*.38-x*.0015-y*.0018
      c.fillStyle='rgb('+light*(k===1?56:79)+','+light*(k===1?71:91)+','+light*(k===2?22:40)+')'
      c.beginPath();c.arc(x,y,7+r()*11,0,2*PI);c.fill()
    }
    for(let i=0;i<840;i++){
      const t=2*PI*r(),d=Math.sqrt(r())*(100+6*sin(t*8)+4*sin(t*5)),x=d*cos(t),y=d*sin(t)
      const l=.47+r()*.94-x*.0028-y*.0023
      c.fillStyle='rgb('+l*(k===1?76:k===2?144:118)+','+l*(k===1?108:145)+','+l*(k===2?39:51)+')'
      c.beginPath();c.ellipse(x,y,4+r()*6,2+r()*3,t+r()*.9,0,2*PI);c.fill()
    }
    if(cherry)for(let i=0;i<26;i++){
      const t=2*PI*r(),d=Math.sqrt(r())*98,x=d*cos(t),y=d*sin(t)
      c.fillStyle='#8b1611'
      c.beginPath();c.arc(x,y,8,0,2*PI);c.fill()
      c.fillStyle='#ff4a29'
      c.beginPath();c.arc(x-1,y-1,6,0,2*PI);c.fill()
      c.fillStyle='#ffc397';c.fillRect(x-5,y-4,4,3)
    }
    c.restore()
  }
  return tex(c)
}
function stone(){
  const c=sheet(768,512),r=rng(996)
  for(let k=0;k<4;k++){
    c.save()
    c.translate(k%2?384:0,k>1?256:0)
    c.beginPath();c.rect(0,0,384,256);c.clip()
    c.fillStyle=['#b88b6b','#ae9878','#853e23','#222a2e'][k]
    c.fillRect(0,0,384,256)
    const h=k<2?11:22
    for(let y=0;y<256;y+=h){
      for(let x=-26*r();x<384;){
        const w=k<2?r()<.51?24:13:16,l=.79+r()*.36
        const [u,v,b]=[[166,78,49],[226,209,170],[182,79,44],[75,80,82]][k]
        c.fillStyle='rgb('+u*l+','+v*l+','+b*l+')'
        c.fillRect(x,y,w-1,h-1)
        if(k>=2){
          c.fillStyle='#110f15a0';c.fillRect(x,y,w,.14*h)
          c.fillStyle='#ffefd138';c.fillRect(x+2,y+3,3,h-5)
        }
        x+=w
      }
    }
    const g=c.createLinearGradient(0,0,0,256)
    g.addColorStop(0,'#2f190889');g.addColorStop(.17,'transparent')
    g.addColorStop(.85,'transparent');g.addColorStop(1,'#3d210f94')
    c.fillStyle=g;c.fillRect(0,0,384,256)
    c.restore()
  }
  return tex(c)
}
// Merge by material for a single draw of all the masonry, a second for
// timber and fittings and one more for all the trees and hedgerows.
function village(scene){
  const r=rng(146),floor=pastures(),oak=0x58321c,flint=0xc8ae81,iron=0x36322b
  const layers=[]
  function layer(mat){
    const batch={mat,positions:[],colors:[],uv:[]}
    layers.push(batch)
    return batch
  }
  const basic={vertexColors:true,side:T.DoubleSide}
  const planks=layer(new T.MeshLambertMaterial(basic))
  const brick=layer(new T.MeshLambertMaterial({...basic,map:stone()}))
  const trees=layer(new T.MeshBasicMaterial({...basic,map:crowns(),alphaTest:.5}))
  const glass=layer(new T.MeshBasicMaterial(basic))
  let origin=new T.Matrix4()
  const p=(x,y,z)=>vec(x,y,z).applyMatrix4(origin)
  function at(x,z,turn,size,fn){
    const saved=origin
    origin=saved.clone().multiply(new T.Matrix4().makeRotationY(turn).scale(vec(size,size,size)).setPosition(x,0,z))
    fn()
    origin=saved
  }
  function quad(a,b,d,e,color,layer=planks,tile=0){
    const hue=new T.Color(color)
    const x=tile%2*.5,y=tile<2?.5:0
    const add=(v,u,h)=>{
      layer.positions.push(v.x,v.y,v.z)
      layer.colors.push(hue.r,hue.g,hue.b)
      if(layer.mat.map)layer.uv.push(x+.006+.488*u,y+.006+.488*h)
    }
    add(a,0,0);add(b,1,0);add(d,1,1)
    add(a,0,0);add(d,1,1);add(e,0,1)
  }
  function box(x,y,z,w,h,d,col,layer=planks,n=0){
    const l=x-w*.5,R=x+w*.5,t=y+h*.5,s=y-h*.5,F=z+d*.5,B=z-d*.5
    const a=p(l,s,F),b=p(R,s,F),c=p(R,t,F),e=p(l,t,F)
    const A=p(l,s,B),J=p(R,s,B),C=p(R,t,B),E=p(l,t,B)
    quad(a,b,c,e,col,layer,n)
    quad(b,J,C,c,col,layer,n);quad(A,a,e,E,col,layer,n)
    quad(J,A,E,C,col,layer,n)
    quad(e,c,C,E,col,layer,n)
  }
  function mast(x,z,y,h,base,cap,col,n=7){
    const spot=(d,u,angle)=>p(x+d*cos(angle),y+u,z+d*sin(angle))
    let a=spot(base,0,0),b=spot(cap,h,0)
    for(let i=1;i<=n;i++){
      const c=spot(base,0,2*PI*i/n),d=spot(cap,h,2*PI*i/n)
      quad(a,b,d,c,col);a=c;b=d
    }
  }
  function canopy(x,y,z,w,h,d,angle,k,light){
    const U=(u,v)=>p(x+cos(angle)*w*u-sin(angle)*h*v,y-.72*(cos(angle)*h*v+sin(angle)*w*u),
      z+.69*(cos(angle)*h*v+sin(angle)*w*u)+d*u)
    quad(U(-.5,.5),U(.5,.5),U(.5,-.5),U(-.5,-.5),new T.Color(1,.97,.9).multiplyScalar(light),trees,k)
  }
  function tree(x,z,s,type=0){
    const tall=type===1,fruit=type===3
    const crown=tall?.38:fruit?.72:.85
    const y=tall?1.48:fruit?.74:1
    floor.shade(x+.37*s,z-.22*s,1.34*s*crown,.97*s*crown,.87)
    floor.shade(x,z,.84*s*crown,.79*s*crown,.91)
    mast(x,z,0,y*s,.068*s,.035*s,oak,5)
    for(let i=0;i<(tall?5:7);i++){
      const k=PI*2*i/6,l=s*crown
      const X=x+(tall?.16:.445)*l*cos(k),Z=z+(tall?.15:.44)*l*sin(k)
      const width=(i===6?1.43:1.02+r()*.43)*l
      canopy(X,(y+(tall?.34*i-.65:i===6?.32:.08*r()))*s,Z,width,width*(tall?1.92:1),r()*.4-.2,
        .42*r()-.21,fruit&&i%2?0:type,.82+r()*.33+(i===6?.26:-.07*cos(k)))
    }
  }
  function hedge(x,z,count,angle){
    for(let i=0;i<count;i++){
      const u=x+.28*i*cos(angle),v=z+.28*i*sin(angle)
      floor.shade(u+.058,v-.07,.42,.36,.62)
      canopy(u,.18,v,.59,.62+r()*.23,0,.23,1,.8+r()*.4)
      canopy(u,.34,v,.48,.5,0,-.37,0,1+r()*.43)
    }
  }
  function rail(x,z,count,angle){
    at(x,z,angle,1,()=>{
      for(let i=0;i<=count;i++){
        const h=.26+r()*.095
        box(i*.45,h*.5,0,.047,h,.047,oak)
      }
      for(const y of [.085,.23])box(count*.225,y,0,count*.45,.036,.043,0xa5794b)
    })
  }
  function gable(x,y,z,w,d,h,tile){
    for(const side of [-1,1]){
      const edge=z+side*d*.5
      quad(p(x-w/2,y,edge),p(x+w/2,y,edge),p(x+w/2,y+h,z),p(x-w/2,y+h,z),
        side===1?0xffffff:0xd6d3ce,brick,tile)
      box(x,y-.028,edge,w,.058,.042,oak)
      box(x,y+.008,edge,w+.03,.026,.035,flint)
    }
    box(x,y+h,z,w+.034,.042,.073,tile===2?0xa4693a:0x817362)
  }
  function window(x,y,z,w,h,shut){
    box(x,y,z,w+.066,h+.072,.051,iron)
    box(x,y,z+.04,w,h,.027,r()<.5?0xf4a14d:0xffcc73,glass)
    box(x,y,z+.066,.021,h,.016,iron);box(x,y,z+.067,w,.02,.018,iron)
    box(x,y-h*.5-.038,z+.052,w+.11,.034,.13,flint)
    if(shut)for(const k of [-1,1]){
      box(x+k*(w*.66+.03),y,z+.01,.285*w,h+.054,.037,shut)
      for(const f of [-1,1])box(x+k*(w*.66+.03),y+f*h*.37,z+.032,.285*w,.027,.024,iron)
    }
  }
  function door(x,z,w,h,tint){
    box(x,h*.5,z,w+.088,h+.047,.086,iron)
    for(let i=0;i<6;i++)box(x+w*(i-2.5)/6,h*.5,z+.071,w/6-.009,h,.055,tint)
    box(x,h*.74,z+.12,w*.71,.15,.031,0xffc776,glass)
    box(x,.042,z+.105,w+.13,.067,.27,flint)
  }
  function house(w,h,d,rise,wall,roof){
    box(0,h/2,0,w,h,d,0xffffff,brick,wall)
    box(0,.076,0,w+.07,.147,d+.066,0x897d6a)
    for(const s of [-1,1]){
      const x=w*.5*s
      quad(p(x,h,-d/2),p(x,h,d/2),p(x,h+rise,0),p(x,h+rise,0),wall?0xc89c68:0x974c34)
      for(const side of [-1,1])box(x,h*.5,d*side*.5,.052,h,.052,wall?oak:flint)
    }
    gable(0,h,0,w+.18,d+.22,rise,roof)
  }
  function chimney(x,z,h){
    box(x,h/2,z,.22,h,.238,0xffffff,brick)
    box(x,h,z,.269,.11,.28,0x964d33)
    for(const k of [-1,1])mast(x+.066*k,z,h,.175,.05,.045,0xb96a47)
  }
  function tun(x,z){
    mast(x,z,0,.22,.154,.192,0x8f4c27,12)
    mast(x,z,.22,.22,.192,.154,0xa76532,12)
    mast(x,z,.44,.023,.154,0,0xd7a464,12)
    for(const u of [.065,.338])mast(x,z,u,.037,.175,.175,iron,12)
  }
  function base(x,z,size,rot,draw){
    floor.shade(x+.44*size,z-.25*size,2.2*size,1.76*size,.98)
    floor.shade(x,z,1.95*size,1.3*size,.98)
    at(x,z,rot,size,draw)
  }
  // The family cellar. Louvres, copper cap, brewhouse stack, two casks.
  base(-3.51,-3.89,1.09,.17,()=>{
    house(2.17,1.12,1.42,.64,1,3)
    door(.54,.72,.61,.817,0x73502b)
    for(const x of [-.72,-.194])window(x,.551,.725,.319,.456,0x364c38)
    mast(-1.095,-.309,0,2.36,.26,.121,0xa24c29,16)
    mast(-1.095,-.309,2.36,.111,.16,.17,0x934221,16)
    mast(-1.095,-.309,2.47,.016,.17,0,0x2b201a,16)
    for(let i=0;i<4;i++)mast(-1.095,-.309,1.24+.29*i,.043,.21-.016*i,.21-.016*i,iron,16)
    for(let i=0;i<4;i++)box(.24,1.75+.079*i,0,.76,.055,.347,oak)
    gable(.24,2.024,0,.92,.51,.194,2)
    tun(-1.18,.544);tun(-1.34,.2)
    mast(1.04,-.33,1.29,.26,.205,.08,0xcd8151,12)
    mast(1.04,-.33,1.55,.16,.08,.08,0x927151,12)
  })
  // Cherries for the roadside fruit market and striped canvas roof.
  base(4.13,-3.55,.868,-.18,()=>{
    house(1.4,.794,1,.46,0,2)
    door(0,.515,.68,.63,0x604129)
    for(let i=0;i<10;i++){
      const x=(i-4.5)*.173,col=i%2?0xffe4b6:0x3e673c
      quad(p(x-.088,.59,1),p(x+.088,.59,1),p(x+.088,.855,.51),p(x-.088,.855,.51),col)
      box(x,.55,1,.174,.088,.035,col)
    }
    for(let i=-1;i<2;i++){
      box(i*.39,.146,.891,.36,.24,.35,oak)
      for(let j=0;j<3;j++)box(i*.39,.068+j*.083,1.069,.39,.057,.035,0xc8864b)
      for(let j=0;j<12;j++)mast(i*.39+r()*.267-.134,.89+r()*.267-.134,.264,.044+r()*.063,.07,.034,0xba1915)
    }
  })
  for(const x of [2.17,3.37,4.55])for(const z of [-5.97,-4.78,-3.65]){
    if(z===-3.65&&x>2.2)continue
    tree(x+.12*r(),z,.77+r()*.17,3)
  }
  rail(1.41,-5.89,5,-1.48)
  // Rosa’s inn. A stepped gable and a red striped canopy over the tables.
  base(-3.811,3.08,1.039,.208,()=>{
    house(2.03,1.429,1.19,.536,0,2)
    door(0,.61,.328,.692,0x4d4726)
    for(const k of [-1,1]){
      window(k*.626,.431,.612,.442,.432,0x264031)
      window(k*.64,1.069,.61,.281,.298,0x264031)
    }
    for(let i=0;i<5;i++){
      const w=.93-i*.157
      box(0,1.469+i*.153,.65,w,.16,.156,0xffffff,brick)
      box(0,1.549+i*.153,.65,w+.046,.038,.18,flint)
    }
    box(0,1.144,.669,.93,.521,.141,0xffffff,brick)
    window(0,1.397,.759,.236,.296)
    chimney(-.765,-.247,2.04)
    for(let i=0;i<15;i++){
      const x=(i-7)*.129,col=i%2?0xffefc1:0x9f3528
      quad(p(x-.066,.706,1.012),p(x+.066,.706,1.012),p(x+.066,.855,.62),p(x-.066,.855,.62),col)
      box(x,.663,1.012,.131,.083,.022,col)
    }
    for(const k of [-1,1]){
      mast(k*.689,.885,0,.194,.078,.05,oak)
      mast(k*.689,.885,.194,.018,.177,.178,0xffe9b5,12)
      mast(k*.689,.885,.212,.02,.18,0,0xffe9b5,12)
    }
  })
  // Jan’s courtyard, blue double door, high timber warehouse and hoist.
  base(3.73,3.052,1.042,-.25,()=>{
    house(2.08,1.305,1.43,.63,1,3)
    door(0,.733,.811,.805,0x24405a)
    for(const k of [-1,1])window(.762*k,.553,.724,.26,.346)
    box(0,1.372,.596,.815,.598,.536,oak)
    for(let k=-2;k<=2;k++)box(k*.128,1.367,.891,.102,.364,.053,0x97714c)
    gable(0,1.662,.542,.97,.866,.235,3)
    box(0,1.688,.922,.057,.066,.51,iron)
    mast(0,1.165,1.262,.416,.012,.012,iron,4)
    chimney(.791,-.26,1.936)
    for(let i=0;i<3;i++)tun(1.19,.688-.45*i)
  })
  // Bridges laid over the river, with a few stones of the old foundation.
  for(const z of [0,6.25,-7.4]){
    const w=z===0?2.21:2.71
    box(0,.007,z,w,.037,1.13,0x98896c)
    for(let j=0;j<12;j++)box(w*((j+.5)/12-.5),.031,z,w/12-.009,.027,1.08,j%2?0xb39b73:0xbca479)
    for(const side of [-1,1]){
      const k=z+side*.594
      box(0,.102,k,w+.05,.205,.113,0x75654a)
      for(let j=0;j<11;j++)box(w*((j+.5)/11-.5),.213,k,w/11-.013,.083,.165,0xdcc091)
      for(const s of [-1,1]){
        box(s*w*.49,.163,k,.177,.326,.184,0x796149)
        box(s*w*.49,.348,k,.204,.056,.207,0xc4b08c)
      }
    }
  }
  // Windbreaks, pastures, houses beyond the valley and the church spire.
  for(const side of [-1,1]){
    rail(side*5.34,-1.796,8,-1.57)
    hedge(side*5.61,-1.762,13,1.577)
    for(let k=0;k<10;k++)tree(side*(5.89+.39*r()),k*.994-5.07,.91+.59*r(),k%4===0?1:0)
    for(let k=0;k<9;k++)tree(side*(1.91+k*.738),-6.61-r()*.524,.96+r()*.64,k%2)
    for(let k=0;k<6;k++)tree(side*(1.136+.869*k),6.988+r()*.35,.74+r()*.71,k%3)
    rail(side*2.64,5.338,5,side*.031)
    hedge(side*1.342,5.39,7,side>0?.076:3.073)
    for(const z of [-6.2,-4.63,-3.21,2.318,3.71,5.03,7.322])tree(side*(.725+r()*.169),z,.54+r()*.28,1)
    for(let k=0;k<3;k++){
      const x=(1.86+k*1.87)*side,z=-9.242+r()*.63
      base(x,z,.58+.181*r(),(r()-.43)*.74,()=>{
        house(1.988,.897,1.306,.586,k%2,k%2+2)
        door(.244,.655,.462,.6,oak)
        window(-.577,.397,.659,.382,.274)
        chimney(.681,0,1.44)
      })
    }
    tree(side*4.92,1.36,.86,1)
    tree(side*4.19,1.236,.77,0)
    tree(side*4.95,-1.14,.987,2)
    tree(side*3.859,-.889,.805,0)
    hedge(side*2.662,1.063,4,side===1?.045:3.1)
    hedge(side*2.696,-.957,4,side===1?.062:3.11)
    for(let i=0;i<19;i++)tree((6.41+5.62*r())*side,-9.33+r()*17.85,.77+r()*.625,i%3)
    for(let i=0;i<13;i++)tree((1.013+5.62*r())*side,9.11+r()*3.14,.947+r()*.86,i%3)
  }
  base(-.368,-9.741,.92,.153,()=>{
    house(1.606,1.17,1.95,.522,0,3)
    box(-.4,1.28,.964,.665,2.54,.635,0xffffff,brick)
    box(-.4,2.566,.964,.767,.15,.76,flint)
    mast(-.4,.964,2.59,1.43,.56,.032,0x393b3a,8)
    box(-.4,4.122,.964,.053,.349,.046,flint)
    box(-.4,4.17,.964,.224,.043,.053,flint)
    window(-.4,2.239,1.295,.171,.284)
  })
  for(const batch of layers){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(batch.positions,3))
    g.setAttribute('color',new T.Float32BufferAttribute(batch.colors,3))
    if(batch.uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2))
    if(batch.mat.isMeshLambertMaterial)g.computeVertexNormals()
    scene.add(new T.Mesh(g,batch.mat))
  }
  const ground=new T.Mesh(new T.PlaneGeometry(24,32),new T.MeshBasicMaterial({map:floor.finish()}))
  ground.rotation.x=-PI/2
  scene.add(ground)
}

function light(scene){
  scene.add(new T.HemisphereLight(0xfffce6,0x8f8981,1.71))
  const sun=new T.DirectionalLight(0xffdfa2,2.46)
  sun.position.set(-7,10,6)
  scene.add(sun)
}
function look(camera,w,h,a=angle,x=0,z=0,y=0){
  camera.left=-(camera.right=w/2)
  camera.bottom=-(camera.top=h/2)
  camera.position.set(x,y+20*sin(a),z+20*cos(a))
  camera.lookAt(x,y,z)
  camera.updateProjectionMatrix()
}
const startYaw={cross:1.278,rosa:-1.464,jan:1.447,cellar:-1.722,orchard:1.803}
function parked(id){
  const [x,z]=lanes[id].at(-1)
  return {x,z,turn:startYaw[id],travel:0,zoom:0}
}
function driving(from,to,f,zoom){
  const q=roads[from+to],m=clamp(f),pt=q.getPointAt(m)
  const v=q.getTangentAt(m)
  const turn=atan2(v.x,v.z)
  const lerp=(a,b,k)=>a+atan2(sin(b-a),cos(b-a))*k
  return {x:pt.x,z:pt.z,travel:m*q.getLength(),zoom,
    turn:lerp(lerp(startYaw[from],turn,smooth(m/.128)),startYaw[to],smooth((m-.926)/.074))}
}
function pose(vehicle,where,bottle){
  const {x,z,turn,travel}=where
  vehicle.group.position.set(x,.07,z)
  vehicle.group.rotation.y=turn
  vehicle.drive(travel/scale)
  vehicle.load(bottle?['beer']:[])
}
const plate=20.8,tile=3.18
const grad=(g,...colors)=>{
  colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
  return g
}
function circle(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,PI*2)
  c.fillStyle=color;c.fill()
}
function board(c,x,y,w,h,r){
  c.beginPath();c.roundRect(x-w*.5,y-h*.5,w,h,r)
}
function nameplate(c,id,v,w,h,hot){
  const sign=sides[id],s=unit(w,h)
  const x=w*.5+sign*3.61*s,y=h*.5+(north(id)?-1.01:4.286)*s
  const lit=v.active.includes(id),here=id===v.at,focus=id===hot,met=v[id]>=4
  const wide=!north(id)
  const gold=focus||lit
  const H=min(42,max(25,s*.81)),W=min(s*4.1,H*(wide?4.28:3.44))
  c.save()
  c.translate(x,y)
  if(focus)c.scale(1.05,1.05)
  c.shadowBlur=focus?H*.65:H*.33
  c.shadowOffsetY=focus?0:H*.116
  c.shadowColor=focus?'#ffd549':'#191000'
  board(c,0,0,W,H,H*.17)
  c.fillStyle=gold?grad(c.createLinearGradient(0,-H*.5,0,H*.5),'#fff1bf','#efc785','#d59547'):
    here||met?'#1b4233':'#291b11'
  c.fill()
  c.shadowColor='transparent'
  c.strokeStyle=focus?'#ffffe1':gold?'#583219':met||here?'#e3dd93':'#dbb36e'
  c.lineWidth=1.4;c.stroke()
  board(c,0,0,W-5,H-5,H*.117)
  c.strokeStyle=gold?'#99492098':'#cfba8955';c.lineWidth=.91;c.stroke()
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold '+H*.611+'px Georgia,serif'
  c.fillStyle=gold?'#2e1608':met||here?'#f5edb0':'#ffdeb1'
  const n=wide?W*.365:0
  c.fillText(labels[id],-n/2,H*.045,W-n-H*.33)
  if(wide){
    const xp=W*.5-n*.595
    if(met){
      c.beginPath();c.moveTo(xp-H*.219,.019*H);c.lineTo(xp-H*.06,H*.172);c.lineTo(xp+H*.225,-H*.173)
      c.strokeStyle=gold?'#2b4731':'#daedba';c.lineWidth=H*.118;c.lineCap='round';c.stroke()
    }else for(let i=0;i<4;i++){
      const x=xp+(i-1.5)*n*.224
      circle(c,x,0,n*.094,gold?'#8a5226':'#efc261')
      circle(c,x,0,n*.072,i<v[id]?(gold?'#23543c':'#ffda7a'):(gold?'#f3c782':'#281707'))
    }
  }
  c.restore()
}
function signs(c,v,w,h,people,hot,hide){
  const k=c.canvas.width/w
  c.setTransform(k,0,0,k,0,0)
  c.clearRect(0,0,w,h+2)
  const u=unit(w,h)
  // The lights lie on the centreline of the same spline the tyres follow.
  const plotted=[]
  for(const stop of [...v.active].sort((a,b)=>Number(b===hot)-Number(a===hot))){
    const r=roads[v.at+stop]
    if(!r)continue
    const d=r.getLength(),n=Math.floor(d/.265)
    const bright=hot===stop
    for(let j=3;j<n-1;j++){
      const p=r.getPointAt(j/n)
      const x=w/2+p.x*u,y=h/2+p.z*u*alt
      if(plotted.some(q=>(q[0]-x)**2+(q[1]-y)**2<(u*.184)**2))continue
      plotted.push([x,y])
      circle(c,x,y,(bright?.117:.091)*u,bright?'#55270a':'#66390fa8')
      circle(c,x,y,(bright?.082:.059)*u,bright?'#fff4b9':'#ffe88b')
    }
  }
  const aura=grad(c.createRadialGradient(w/2,h/2,min(w,h)*.25,w/2,h/2,hypot(w,h)*.5),
    '#5b431000','#42220913','#22170a72')
  c.fillStyle=aura;c.fillRect(0,0,w,h)
  for(const id of Object.keys(labels))nameplate(c,id,v,w,h,hot)
  if(v.passenger&&!hide&&people.naturalWidth){
    const [x,pos]=valleyPoint(v.at,w,h),R=min(37,max(15,u*.68)),y=pos-u*1.47
    const size=people.naturalWidth/3
    c.save()
    c.shadowColor='#251000bd';c.shadowBlur=R*.35;c.shadowOffsetY=R*.15
    c.beginPath();c.moveTo(x-R*.41,y+R*.7);c.lineTo(x+R*.41,y+R*.7);c.lineTo(x,y+R*1.33)
    c.fillStyle='#dfb656';c.fill()
    circle(c,x,y,R*1.075,'#352009')
    c.shadowColor='transparent'
    circle(c,x,y,R,'#ffd27d')
    circle(c,x,y,R*.904,'#715134')
    c.clip()
    c.drawImage(people,(v.guest%3)*size,Math.floor(v.guest/3)*size,size,size,x-R*.92,y-R*.92,R*1.84,R*1.84)
    c.restore()
  }
}
function rich(canvas,gl,people){
  const s=new T.Scene(),camera=new T.OrthographicCamera(-6,6,6,-6,.1,55)
  const renderer=new T.WebGLRenderer({canvas,context:gl})
  s.background=new T.Color(0x423820)
  light(s)
  village(s)
  const van=deliveryVan()
  van.group.scale.setScalar(scale)
  s.add(van.group)
  const c=sheet(64),map=tex(c)
  map.generateMipmaps=false;map.anisotropy=1
  map.minFilter=T.LinearFilter
  const hud=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({map,transparent:true,depthTest:false,depthWrite:false}))
  camera.add(hud);s.add(camera)
  hud.position.z=-1;hud.renderOrder=200
  let previous=null
  function resize(w,h,dpr){
    renderer.setSize(Math.round(w*dpr),Math.round(h*dpr),false)
    const f=min(2.25,1312/max(w,h))
    map.dispose()
    c.canvas.width=Math.round(w*f)
    c.canvas.height=Math.round(h*f)
    previous=null
  }
  function draw(v,hint,pt,w,h,hide){
    const z=pt.zoom,u=unit(w,h)*(1+z*.839)
    pose(van,pt,v.bottle)
    look(camera,w/u,h/u,angle-z*.286,pt.x*z*.946,pt.z*z*.927,z*.28)
    hud.scale.set(w/u,h/u,1)
    hud.material.opacity=1-smooth(z*3.5)
    hud.visible=z<.29
    if(hud.visible){
      const key=JSON.stringify([v,hint,people.naturalWidth,hide])
      if(previous!==key){
        signs(c,v,w,h,people,hint,hide)
        map.needsUpdate=true
        previous=key
      }
    }
    renderer.render(s,camera)
  }
  function dispose(){
    const parts=new Set()
    s.traverse(o=>{
      if(o.geometry)parts.add(o.geometry)
      if(o.material)parts.add(o.material)
      if(o.material?.map)parts.add(o.material.map)
    })
    for(const o of parts)o.dispose()
    renderer.dispose();renderer.forceContextLoss()
  }
  return {draw,resize,dispose}
}
function still(canvas,people,refresh){
  const c=canvas.getContext('2d'),label=sheet(64)
  const art=new Image()
  art.onload=refresh;art.src=src('valley-drive.webp')
  function resize(w,h,dpr){
    label.canvas.width=canvas.width=Math.round(w*dpr)
    label.canvas.height=canvas.height=Math.round(h*dpr)
  }
  function draw(v,hint,pt,w,h,hide){
    const u=unit(w,h)*(1+.7*pt.zoom),d=plate*u
    const x=w/2-pt.x*u*.94*pt.zoom,y=h/2-pt.z*alt*u*.94*pt.zoom
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0)
    c.fillStyle='#423820';c.fillRect(0,0,w,h)
    if(art.naturalWidth){
      const width=art.naturalWidth
      c.drawImage(art,0,0,width,width,x-d*.5,y-d*.5,d,d)
      const frame=width/8,angle=(Math.round(pt.turn/(2*PI)*24)+24)%24
      const left=x+pt.x*u-tile*u/2,top=y+pt.z*alt*u-tile*u/2
      c.drawImage(art,(angle%8)*frame,width+(Math.floor(angle/8)+(v.bottle?3:0))*frame,
        frame,frame,left,top,tile*u,tile*u)
    }
    if(pt.zoom<.29){
      signs(label,v,w,h,people,hint,hide)
      c.globalAlpha=1-smooth(pt.zoom*3.5)
      c.drawImage(label.canvas,0,0,w,h)
      c.globalAlpha=1
    }
  }
  return {resize,draw,dispose(){art.onload=null}}
}

// Gesture projection uses CSS pixels, independent of the capped backing
// store. Dragging between houses never cuts through a hedge or the water.
export function valleyStage(canvas,{moving,onStop}){
  const gl=!document.body.classList.contains('fallback')&&canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'})
  const people=new Image(),hooks=new AbortController()
  let state,drag,trip,hot,frame,disposed=false,w=0,h=0
  const ask=()=>{if(!frame&&!disposed)frame=requestAnimationFrame(update)}
  people.onload=ask;people.src=src('guests97.webp')
  const room=gl?rich(canvas,gl,people):still(canvas,people,ask)
  function draw(view){
    if(disposed)return
    if(state&&view.at!==state.at){
      if(moving()&&view.at!=='cross'&&(view.year===state.year||view.year===1997)){
        const d=roads[state.at+view.at]?.getLength()||0
        const f=drag?.hint===view.at?drag.progress:0
        trip={from:state.at,to:view.at,begin:performance.now(),duration:(890+min(d,12)*47)*(1-.765*f),f}
      }else trip=null
      drag=hot=null
    }
    state=view
    ask()
  }
  function update(now){
    frame=0
    if(disposed||document.hidden||!state)return
    const bounds=canvas.getBoundingClientRect(),width=Math.round(bounds.width),height=Math.round(bounds.height)
    if(!width||!height)return
    if(width!==w||height!==h){
      w=width;h=height
      room.resize(w,h,min(2,devicePixelRatio||1,1344/max(w,h)))
    }
    let pt=parked(state.at)
    if(trip){
      const t=clamp((now-trip.begin)/trip.duration)
      if(t>=1||!moving())trip=null
      else{
        pt=driving(trip.from,trip.to,trip.f+(1-trip.f)*smooth(t),(1-trip.f)*sin(t*PI)**2)
        ask()
      }
    }else if(drag?.hint){
      pt=driving(state.at,drag.hint,drag.progress,0)
    }
    room.draw(state,hot,pt,w,h,!!trip||!!drag?.moved)
  }
  function hit(e){
    const b=canvas.getBoundingClientRect(),u=unit(b.width,b.height)
    const x=(e.clientX-b.left-b.width/2)/u,y=(e.clientY-b.top-b.height/2)/u
    const [a,z]=lanes[state.at].at(-1)
    const vehicle=hypot(x-a,(y-z*alt+.26)*1.19)<1.475
    const stops=state.active.filter(id=>labels[id]&&id!==state.at)
    const id=stops.find(k=>x*sides[k]>.78&&x*sides[k]<5.94&&
      (north(k)?y<-.34&&y>-5.09:y>.56&&y<5.19))
    return {x,y,id,vehicle}
  }
  function follow(q){
    let nearest=1e9
    for(const id of state.active){
      const curve=roads[state.at+id]
      if(!curve||q.id&&q.id!==id)continue
      for(let j=1;j<=36;j++){
        const p=curve.getPointAt(j/36)
        const d=hypot(q.x-p.x,q.y-p.z*alt+.25)
        if(d<nearest){
          drag.hint=id
          drag.progress=min(j/36,.863)
          nearest=d
        }
      }
    }
  }
  function cancel(){
    drag=hot=null
    canvas.style.cursor=''
    ask()
  }
  const on=(obj,ev,handler)=>obj.addEventListener(ev,handler,{signal:hooks.signal})
  const original=canvas.style.touchAction
  canvas.style.touchAction='none'
  on(canvas,'pointerdown',e=>{
    if(!state?.active.length||drag||e.button!==0||!e.isPrimary)return
    const q=hit(e)
    if(!q.vehicle&&!q.id)return
    trip=null
    canvas.setPointerCapture(e.pointerId)
    drag={...q,pointer:e.pointerId}
    hot=q.id
    ask()
  })
  on(canvas,'pointermove',e=>{
    if(!state?.active.length)return
    const q=hit(e)
    if(!drag){
      if(e.pointerType==='mouse')canvas.style.cursor=q.vehicle?'grab':q.id?'pointer':''
      return
    }
    if(drag.pointer!==e.pointerId)return
    if(hypot(drag.x-q.x,drag.y-q.y)>.16)drag.moved=true
    if(drag.vehicle&&drag.moved){
      follow(q)
      canvas.style.cursor='grabbing'
    }
    hot=q.id
    ask()
  })
  on(canvas,'pointerup',e=>{
    if(!drag||drag.pointer!==e.pointerId)return
    const q=hit(e)
    if(q.id&&(drag.vehicle&&drag.moved||drag.id===q.id&&!drag.moved))onStop(q.id)
    cancel()
  })
  for(const event of ['pointercancel','lostpointercapture'])on(canvas,event,e=>{
    if(drag?.pointer===e.pointerId)cancel()
  })
  on(window,'blur',cancel)
  on(document,'visibilitychange',cancel)
  function dispose(){
    disposed=true;hooks.abort()
    people.onload=null
    cancelAnimationFrame(frame)
    canvas.style.touchAction=original
    canvas.style.cursor=''
    room.dispose()
  }
  return {draw,dispose,real:!!gl}
}
