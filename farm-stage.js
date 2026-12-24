// The four lease casks. The damp brick, courtyard and low raking light form
// one backdrop. Oak heads share a chalk atlas and the racks share a timber
// texture. No render loop or lights stay running in the background.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const {PI,cos,sin,min,max}=Math
const tau=PI*2,s=320
const tilt=.207,depth=21,span=8.72
const xOf=i=>(i-1.5)*span/4
function surface(w,h){
  const c=document.createElement('canvas')
  c.width=w;c.height=h
  return c.getContext('2d')
}
function wash(g,...colors){
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
}
function glow(c,x,y,r,...colors){
  c.fillStyle=wash(c.createRadialGradient(x,y,0,x,y,r),...colors)
  c.fillRect(x-r,y-r,r*2,r*2)
}
function disk(c,x,y,r,ink){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=ink;c.fill()
}
function timber(c,wood,x,y,w,h,ink){
  c.fillStyle='#361f14';c.fillRect(x,y,w,h)
  if(wood.naturalWidth){
    c.save();c.translate(x,y+h);c.rotate(-PI/2)
    c.drawImage(wood,0,0,h,w);c.restore()
  }
  c.fillStyle=ink;c.fillRect(x,y,w,h)
  c.fillStyle='#ffbf8150';c.fillRect(x,y,w,2)
}
function cellar(c,wood,season){
  // Coordinates span 8.72 metres across a 1360px plate. Wider or shorter
  // layouts crop the rafters and floor equally, keeping all casks reachable.
  const sky=['#9dcde9','#e3e7b7','#ffdc78','#fd9b5b'][season]
  c.fillStyle='#695040';c.fillRect(0,0,1360,960)
  for(let y=0;y<24;y++){
    for(let x=-1;x<18;x++){
      const r=85+25*sin(x*51.1+y*18)
      c.fillStyle='rgb('+r+' '+r*.55+' '+r*.36+')'
      c.fillRect(x*82+y%2*41,y*33,80,31)
    }
  }
  if(wood.naturalWidth){
    c.save();c.globalAlpha=.45;c.globalCompositeOperation='multiply'
    c.drawImage(wood,0,0,1360,840);c.restore()
  }
  // The yard through an arched leaded window.
  c.save()
  c.beginPath()
  c.arc(680,247,180,PI,2*PI)
  c.lineTo(860,478);c.lineTo(500,478);c.closePath()
  c.lineWidth=41;c.strokeStyle='#422617';c.stroke()
  c.lineWidth=20;c.strokeStyle='#150e0a';c.stroke();c.clip()
  c.fillStyle=wash(c.createLinearGradient(0,90,0,422),'#203642',sky,'#ffc47a')
  c.fillRect(480,0,392,490)
  // Chimney, orchard tree and a distant drift of smoke.
  for(let i=0;i<26;i++)disk(c,720+i*2.54,211-i*3.6,6+.8*i,'#f5eded17')
  c.strokeStyle='#2c2421cc'
  function twig(x,y,d,a,w){
    const xx=x+cos(a)*d,yy=y+sin(a)*d
    c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke()
    if(w>.9){
      twig(xx,yy,.7*d,a-.34-.16*cos(x),w*.61)
      twig(xx,yy,.76*d,a+.49+.15*sin(y),w*.64)
    }else if(season)disk(c,xx,yy,10+6*sin(xx),['','#43532655','#27381d87','#9e431680'][season])
  }
  twig(524,303,95,-1.18,10)
  twig(858,284,81,-1.96,9)
  c.fillStyle='#382323';c.fillRect(712,206,16,118)
  c.beginPath();c.moveTo(476,221);c.lineTo(614,308);c.lineTo(781,242);c.lineTo(881,301);c.lineTo(881,444);c.lineTo(476,444);c.fill()
  for(let x=500;x<=860;x+=60)c.fillRect(x-3,24,6,415)
  for(let y=130;y<450;y+=80)c.fillRect(489,y,394,6)
  c.fillRect(672,47,16,397);c.fillRect(485,205,390,12)
  c.restore()
  glow(c,681,253,373,sky+'70',sky+'22',sky+'00')
  for(let x of [57,426,884,1253]){
    c.save();c.translate(x,415);c.rotate(-PI/2)
    timber(c,wood,0,0,430,48,'#140c07ba')
    c.restore()
  }
  timber(c,wood,0,0,1360,53,'#120702ab')
  for(let side=0;side<2;side++){
    c.save()
    if(side){c.translate(1360,0);c.scale(-1,1)}
    timber(c,wood,107,292,322,27,'#2d1008c4')
    for(let i=0;i<10;i++){
      const x=121+i*32,y=201+13*sin(28.53*i+side)
      c.fillStyle=wash(c.createLinearGradient(x-14,0,x+14,0),'#0b0906','#372914','#160e06','#090904')
      c.fillRect(x-6,y-44,12,37);c.fillRect(x-7,y-45,14,5)
      c.beginPath();c.moveTo(x-13,292);c.lineTo(x-13,y+3)
      c.bezierCurveTo(x-13,y-7,x-6,y-4,x-6,y-13)
      c.lineTo(x+6,y-13);c.bezierCurveTo(x+6,y-4,x+13,y-7,x+13,y+3)
      c.lineTo(x+13,292);c.fill()
      c.fillStyle='#ebad6066';c.fillRect(x+7,y+3,2,32)
      if((i+side)%3===1){c.fillStyle='#d2b98688';c.fillRect(x-11,y+11,23,24)}
    }
    // Glass pendant and its copper shade.
    const y=side?200:232
    c.fillStyle='#201208';c.fillRect(403,0,5,y);c.fillRect(393,y-25,25,27)
    c.beginPath();c.moveTo(343,y+13);c.lineTo(386,y-13);c.lineTo(424,y-13);c.lineTo(469,y+13);c.fill()
    c.fillStyle='#ffac45';c.fillRect(343,y+12,126,4)
    disk(c,405,y+22,14,'#fff8d4')
    glow(c,405,y+26,192,'#fffcceee','#ffa3325a','#ff981000')
    c.restore()
  }
  c.fillStyle=wash(c.createLinearGradient(0,241,0,633),'#11070105','#0e0601ee','#0e0601')
  c.fillRect(0,241,1360,520)
  c.fillStyle='#241911';c.fillRect(0,629,1360,331)
  for(let i=0;i<5;i++){
    for(let j=-1;j<9;j++){
      const z=33+8*sin(j*3.4+i*2.9)
      c.fillStyle='rgb('+z+' '+z*.74+' '+z*.62+')'
      c.fillRect(j*186+(i%2)*93,632+i*70,184,68)
    }
  }
  if(wood.naturalWidth){
    c.save();c.globalAlpha=.45;c.globalCompositeOperation='multiply'
    c.drawImage(wood,0,640,1360,320);c.restore()
  }
  c.fillStyle=wash(c.createLinearGradient(0,669,0,956),'#0e0a07e7','#ffaf4221','#100b07de')
  c.fillRect(0,633,1360,327)
  // Occlusion falls behind the timber feet, toward the masonry.
  c.fillStyle=wash(c.createLinearGradient(0,650,0,822),'#080503','#110704be','#10080300')
  c.fillRect(0,645,1360,177)
  for(let i=0;i<4;i++){
    c.save();c.translate(680+153.1*xOf(i),747);c.scale(1,.211)
    glow(c,0,-107,281,'#050302fa','#100604ca','#11070300')
    glow(c,0,0,123,'#050301ff','#0a0503d9','#10060200')
    c.restore()
  }
  for(let i=0;i<350;i++){
    c.fillStyle=i%3?'#dda35942':'#ffdbabb0'
    c.fillRect((91.7*i)%1360,80+((i*i*3.9)%306),i%3+1,i%3+1)
  }
  glow(c,680,470,812,'#0c070500','#0c070509','#0c0705b5')
}
function stamp(c,im,b,i,picked){
  const empty=!b.left,red=!!b.fruit&&!empty
  const x=s*(i+.5),r=s/2
  c.save()
  c.translate(x,r);c.scale(s/512,s/512)
  c.fillStyle='#21150d';c.fillRect(-256,-256,512,512)
  c.save();c.rotate([-.035,.05,.104,-.082][i])
  if(im.naturalWidth)c.drawImage(im,i%3*512,Math.floor(i/3)*512,512,512,-256,-256,512,512)
  c.restore()
  c.fillStyle=wash(c.createLinearGradient(0,-248,0,249),empty?'#18191aad':picked?'#ffbc3d11':'#3e211311',empty?'#0b0c0bea':'#1309039e')
  c.fillRect(-256,-256,512,512)
  if(!empty)glow(c,i>1?-92:96,-122,236,'#ffe7b926','#d1a24a06','#fff1b300')
  c.save();c.rotate(-.043+i*.022)
  c.font='500 210px Caveat, serif';c.textAlign='center'
  c.shadowColor='#090500';c.shadowBlur=4;c.shadowOffsetY=3
  c.fillStyle=empty?'#c4b29b':picked?'#fff7d5':'#fff1d8'
  c.fillText('0'+b.id,0,22,268)
  if(empty){
    c.font='500 104px Caveat, serif';c.fillText('Empty',0,121,272)
  }else{
    c.shadowBlur=2;c.shadowOffsetY=0
    // Inventory at a glance, in the colour of the beer.
    c.strokeStyle='#ebca8c';c.lineWidth=5
    c.strokeRect(-129,65,258,38)
    c.fillStyle='#281407';c.fillRect(-126,68,252,32)
    c.fillStyle=red?'#fa6768':b.ready?'#ffcf6f':'#debb9d'
    c.fillRect(-125,69,max(1,250*min(1,b.left/max(1,b.max))),30)
  }
  c.restore()
  if(b.reserved&&!empty){
    c.save()
    c.translate(-4,-151);c.rotate(-.16)
    c.shadowBlur=4;c.shadowColor='#110401'
    for(let n=0;n<13;n++){
      const a=tau*n/13
      disk(c,29*cos(a),29*sin(a),17,'#721d15')
    }
    disk(c,0,0,42,'#b3311b')
    disk(c,0,0,35,'#70150d')
    disk(c,0,0,30,'#ab2710')
    c.strokeStyle='#ffd394';c.lineWidth=7;c.lineCap='round';c.rotate(-.74)
    c.beginPath();c.arc(-13,0,10,0,tau)
    c.moveTo(-3,0);c.lineTo(24,0);c.lineTo(24,10);c.moveTo(13,0);c.lineTo(13,8);c.stroke()
    c.restore()
  }else if(red){
    c.lineWidth=7;c.strokeStyle='#ffdcaa'
    c.beginPath();c.moveTo(-27,-155);c.lineTo(12,-202);c.lineTo(24,-155);c.stroke()
    for(const x of [-27,24]){
      disk(c,x,-148,26,'#f6b596');disk(c,x,-148,20,'#cd3541')
    }
  }
  if(picked){
    c.beginPath();c.arc(0,0,232,0,tau)
    c.lineWidth=11;c.strokeStyle='#ffde86'
    c.shadowColor='#ffa128';c.shadowBlur=12;c.stroke();c.stroke()
  }
  c.restore()
}

function plate(ctx,bg,w,h){
  const crop=min(960,1360*h/w)
  ctx.drawImage(bg.canvas,0,(960-crop)/2,1360,crop,0,0,w,h)
}
function fallback(c,bg,atlas,wood){
  return {
    changed(){},
    draw(w,h,q,hit){
      if(c.canvas.width!==w||c.canvas.height!==h){c.canvas.width=w;c.canvas.height=h}
      plate(c,bg,w,h)
      const k=w/span
      c.save();c.translate(w/2,h/2);c.scale(k,k)
      c.fillStyle='#190c07';c.fillRect(-4.6,.77,9.2,.25)
      c.fillStyle='#24150d'
      for(let i=0;i<4;i++)c.fillRect(xOf(i)-.25,1.17,.5,.57)
      c.fillStyle='#2a140c';c.fillRect(-4.6,1.02,9.2,.04)
      // In canvas model units the pen is ~80 pixels per unit.
      for(let i=0;i<4;i++){
        const x=xOf(i)
        if(wood.naturalWidth)c.drawImage(wood,0,0,340,1024,x-1.095,1.06,2.19,.27)
      }
      c.fillStyle='#341504a8';c.fillRect(-4.4,1.06,8.8,.28)
      for(let i=0;i<4;i++){
        const x=xOf(i)
        c.save();c.translate(x,0)
        for(let j of [-1,1]){
          c.save();c.fillStyle='#58351e';c.translate(j*.59,.92);c.rotate(-j*.496)
          c.fillRect(-.23,-.11,.46,.22);c.restore()
          disk(c,j*.59,1.2,.052,'#b68042')
        }
        const chosen=q.selected===i+1
        const r=chosen?1.02+hit:.969
        for(let n=0;n<5;n++){
          const z=.26-.055*n,y=z*x/4
          c.fillStyle=wash(c.createLinearGradient(-1,0,1,0),'#170a04','#4c2b15','#a76a3f','#4e2b15','#180a03')
          c.beginPath();c.ellipse(-y,-z,.996,.981,0,0,tau);c.fill()
          c.lineWidth=.035;c.strokeStyle='#2a130a';c.stroke()
        }
        c.scale(1,.98);c.beginPath();c.arc(0,0,r,0,tau);c.clip()
        c.drawImage(atlas.canvas,i*s,0,s,s,-r,-r,r*2,r*2)
        for(let j=0;j<8;j++){
          const a=j*PI/4
          disk(c,.947*r*cos(a),.947*r*sin(a),.034,'#e3a14e')
        }
        disk(c,0,.731*r,.102,'#e8b76b');disk(c,0,.731*r,.075,'#412211')
        c.restore()
      }
      c.restore()
    },
    dispose(){}
  }
}
function build(renderer,bg,atlas,wood){
  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(20,1,.6,50)
  camera.position.set(0,depth*sin(tilt),depth*cos(tilt))
  camera.lookAt(0,0,0)
  const texture=ctx=>{
    const t=new T.CanvasTexture(ctx.canvas)
    t.colorSpace=T.SRGBColorSpace
    return t
  }
  const backdrop=texture(bg),labels=texture(atlas)
  scene.background=backdrop
  const grain=surface(512,512),oak=texture(grain)
  oak.wrapS=oak.wrapT=T.RepeatWrapping
  const boards=[],metal=[],faces=[]
  const plank=(x,y,z,w,h,d,a=0)=>{
    const geo=new T.BoxGeometry(w,h,d,1,1,1)
    const uv=geo.attributes.uv
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,uv.getY(i)*h/1.6+.48+y,uv.getX(i)*w/1.6+x)
    }
    boards.push(geo.rotateZ(a).translate(x,y,z))
  }
  // One vertex-coloured mesh for all the brass and unpolished iron.
  const insert=(g,x,y,z,brass=false)=>{
    g.translate(x,y,z)
    const col=new T.Color(brass?0xe6a957:0x674635)
    const rgb=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
    for(let i=0;i<rgb.count;i++)rgb.setXYZ(i,col.r,col.g,col.b)
    g.setAttribute('color',rgb)
    metal.push(g)
  }
  const turn=(...points)=>new T.LatheGeometry(points.map(p=>new T.Vector2(...p)),52).rotateX(PI/2)
  const peg=(x,y,z,r,brass)=>insert(new T.SphereGeometry(r,8,5).scale(1,1,.54),x,y,z,brass)
  plank(0,-1.18,-.06,9,.3,.43)
  plank(0,-1.18,-1.86,10,.3,.43)
  for(let i=0;i<4;i++){
    const x=xOf(i)
    for(let a of [-1,1]){
      plank(x+a*.592,-.889,-1,.48,.24,1.97,a*.496)
      peg(x+a*.592,-1.193,.159,.063,true)
    }
    plank(x,-1.58,-.22,.49,.47,.48)
    plank(x,-1.58,-1.79,.49,.47,.48)
    const g=turn([.965,-2.22],[1.016,-1.83],[1.059,-1.06],[1.018,-.36],[.965,-.017])
    const uv=g.attributes.uv
    for(let j=0;j<uv.count;j++)uv.setXY(j,uv.getX(j)*2.57+i*.223,uv.getY(j))
    boards.push(g.translate(x,0,0))
    for(const [r,z] of [[.985,-.05],[1.045,-.53],[1.058,-1.44],[1.016,-1.99]]){
      insert(turn([r-.035,-.123],[r,-.121],[r+.003,-.104],[r,.041],[r-.012,.049],[r-.03,.05]),x,0,z)
    }
    const front=new T.CircleGeometry(.966,64)
    for(let j=0;j<front.attributes.uv.count;j++){
      front.attributes.uv.setX(j,(front.attributes.uv.getX(j)+i)/4)
    }
    faces.push(front.translate(x,0,.007))
    for(let j=0;j<8;j++){
      const a=j*PI/4+.05*sin(i+2)
      peg(x+.926*sin(a),.926*cos(a),.015,.0382,true)
    }
    // Raised sampling plug nestled beneath the volume mark.
    insert(new T.TorusGeometry(.098,.023,8,18),x,-.714,.024,true)
    peg(x,-.714,.017,.078)
  }
  const add=(items,material)=>{
    const g=mergeGeometries(items)
    for(const item of items)item.dispose()
    items.length=0
    const mesh=new T.Mesh(g,material)
    scene.add(mesh)
    return mesh
  }
  add(boards,new T.MeshLambertMaterial({map:oak,color:0x976845}))
  add(metal,new T.MeshPhongMaterial({vertexColors:true,specular:0xca9b6d,shininess:18}))
  add(faces,new T.MeshBasicMaterial({map:labels}))
  const halo=new T.Mesh(new T.TorusGeometry(.985,.022,7,72),new T.MeshBasicMaterial({color:0xffde94}))
  scene.add(halo)
  const ambient=new T.HemisphereLight(0xffddba,0x84503a,.89)
  const sun=new T.DirectionalLight(0xffe2b9,2.2)
  sun.position.set(-1,3,2)
  const sky=new T.DirectionalLight(0xcbe3ff,1.17)
  sky.position.set(.12,.57,-2)
  scene.add(ambient,sun,sky)
  return{
    changed(wall,stamps){
      if(wall){
        backdrop.needsUpdate=true
        if(wood.naturalWidth)grain.drawImage(wood,0,0,512,512)
        else {grain.fillStyle='#8b7765';grain.fillRect(0,0,512,512)}
        oak.needsUpdate=true
      }
      if(stamps)labels.needsUpdate=true
    },
    draw(w,h,q,hit){
      if(renderer.domElement.width!==w||renderer.domElement.height!==h){
        renderer.setSize(w,h,false)
      }
      const ar=w/h,viewHeight=max(2.47,span/ar)
      camera.aspect=ar
      camera.fov=Math.atan(viewHeight/(2*depth))*360/PI
      camera.updateProjectionMatrix()
      const ry=min(1,1360/(960*ar))
      backdrop.repeat.y=ry
      backdrop.offset.y=(1-ry)/2
      halo.visible=q.selected>0
      halo.position.set(xOf(q.selected-1),0,.045)
      halo.scale.setScalar(1+hit)
      renderer.render(scene,camera)
    },
    dispose(){
      scene.traverse(o=>{o.geometry?.dispose();o.material?.dispose()})
      for(const map of [backdrop,oak,labels])map.dispose()
      renderer.dispose();renderer.forceContextLoss()
    }
  }
}

export function farmStage(canvas,onPick){
  const bg=surface(1360,960),atlas=surface(s*4,s),wood=new Image(),heads=new Image()
  let renderer
  try{
    const opts={antialias:true,powerPreference:'low-power',alpha:false}
    const context=canvas.getContext('webgl2',opts)
    if(context)renderer=new T.WebGLRenderer({canvas,context,...opts})
  }catch{}
  const v=renderer?build(renderer,bg,atlas,wood):fallback(canvas.getContext('2d'),bg,atlas,wood)
  let dead=false,frame=0,q,wall=true,stamps=true,lastSeason=-1,lastMark='',stampAt=-500
  function refresh(){
    if(!dead&&!frame)frame=requestAnimationFrame(draw)
  }
  function draw(){
    frame=0
    if(dead||!q)return
    const w=canvas.clientWidth,h=canvas.clientHeight
    if(!w||!h)return
    if(wall)cellar(bg,wood,q.season)
    if(stamps)q.barrels.forEach((b,i)=>stamp(atlas,heads,b,i,q.selected===i+1))
    if(stamps||wall)v.changed(wall,stamps)
    wall=stamps=false
    const ratio=min(2,window.devicePixelRatio||1,1280/w,736/h)
    const t=min(1,(performance.now()-stampAt)/260)
    v.draw(Math.round(w*ratio),Math.round(h*ratio),q,.046*sin(PI*t))
    if(t<1)refresh()
  }
  const observer=new ResizeObserver(refresh)
  observer.observe(canvas)
  function pick(e){
    const {left,width}=canvas.getBoundingClientRect()
    if(width&&!dead&&q)onPick?.(min(4,max(1,Math.floor(4*(e.clientX-left)/width)+1)))
  }
  const update=()=>{if(!dead){stamps=true;refresh()}}
  for(const [im,name] of [[wood,'rough_wood.jpg'],[heads,'heads.webp']]){
    const path='materials/'+name
    im.onload=im===heads?update:()=>{wall=true;refresh()}
    im.src=window.CELLAR_ASSETS?.[path]||path
  }
  document.fonts?.load('500 90px Caveat').then(update,()=>{})
  canvas.addEventListener('click',pick)
  canvas.addEventListener('webglcontextrestored',refresh)
  return {
    paint({barrels,selected=0,season=0,shake=false}){
      if(dead||!barrels||barrels.length!==4)return
      const mark=JSON.stringify([selected,...barrels.map(b=>[b.left,b.max,!!b.fruit,!!b.ready,!!b.reserved])])
      if(mark!==lastMark){lastMark=mark;stamps=true}
      if(lastSeason!==season){lastSeason=season;wall=true}
      q={barrels,selected,season}
      if(shake&&!matchMedia('(prefers-reduced-motion:reduce)').matches)stampAt=performance.now()
      if(frame){cancelAnimationFrame(frame);frame=0}
      draw()
    },
    dispose(){
      if(dead)return
      dead=true
      observer.disconnect()
      canvas.removeEventListener('click',pick)
      canvas.removeEventListener('webglcontextrestored',refresh)
      wood.onload=heads.onload=null
      cancelAnimationFrame(frame)
      v.dispose()
    }
  }
}
