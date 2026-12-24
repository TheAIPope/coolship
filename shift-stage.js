import * as T from 'three'
import {supperScene} from './shift-supper.js'
import {shiftPress,handlePoint} from './shift-press.js'
import {shiftBottle} from './shift-bottle.js'

const mid=1.65
export function projection(w,h,cx){
  const unit=Math.min(w/4.04,h/4.36)
  return {unit,x:x=>w*.5+(x-cx)*unit,y:y=>h*.5+(mid-y)*unit}
}
export const lever=press=>handlePoint(press)
export function shiftStage(canvas){
  if(document.body.classList.contains('fallback'))return flat(canvas)
  const context=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'low-power'})
  if(!context)return flat(canvas)
  const renderer=new T.WebGLRenderer({canvas,context})
  const camera=new T.OrthographicCamera(-3,3,3,-3,.1,28)
  const bottle=shiftBottle()
  let width,height,scene,press,kind
  function setScene(supper){
    if(scene&&kind===supper)return
    if(scene){
      scene.remove(bottle.group)
      release()
    }
    kind=supper
    scene=new T.Scene()
    scene.background=new T.Color(0x201912)
    if(supper){supperScene(scene,supper);press=null}
    else press=shiftPress(scene)
    scene.add(bottle.group)
  }
  function draw(p,w,h){
    if(!w||!h)return
    if(width!==w||height!==h){
      width=w;height=h
      const ratio=Math.min(2,devicePixelRatio||1,1240/Math.max(w,h))
      renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false)
    }
    const {unit}=projection(w,h,p.cx)
    camera.position.set(p.cx,1.88,8)
    camera.lookAt(p.cx,mid,0)
    camera.left=-(camera.right=w/(2*unit))
    camera.bottom=-(camera.top=h/(2*unit))
    camera.updateProjectionMatrix()
    setScene(p.supper)
    bottle.group.position.set(p.x,0,p.z||0)
    bottle.update(p)
    press?.update(p)
    renderer.render(scene,camera)
  }
  function release(){
    const parts=new Set()
    scene.traverse(o=>{
      if(o.geometry)parts.add(o.geometry)
      if(o.isInstancedMesh)parts.add(o)
      for(const m of [o.material].flat())if(m){
        parts.add(m)
        for(const v of Object.values(m))if(v?.isTexture)parts.add(v)
        for(const u of Object.values(m.uniforms||{}))if(u.value?.isTexture)parts.add(u.value)
      }
    })
    for(const item of parts)item.dispose()
  }
  function dispose(){
    if(scene)release()
    renderer.dispose()
  }
  return {real:true,draw,dispose}
}

// The same gesture coordinates also drive an offline canvas fallback. The
// still comes from the press model with its moving parts taken off.
function flat(canvas){
  const c=canvas.getContext('2d')
  let last
  const art={}
  function backdrop(kind){
    if(art[kind])return art[kind]
    const photo=new Image(),file='materials/shift-'+kind+'.webp'
    photo.onload=()=>{if(last)draw(...last)}
    photo.src=window.CELLAR_ASSETS?.[file]||file
    art[kind]=photo
    return photo
  }
  const line=(a,b,x,y,color,width)=>{
    c.beginPath();c.moveTo(a,b);c.lineTo(x,y)
    c.strokeStyle=color;c.lineWidth=width;c.stroke()
  }
  const disc=(x,y,r,color)=>{
    c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()
  }
  const grad=(x,w,colors)=>{
    const g=c.createLinearGradient(x,0,x+w,0)
    colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
    return g
  }
  function draw(p,w,h){
    if(!c||!w||!h)return
    last=[p,w,h]
    const d=Math.min(devicePixelRatio||1,2)
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
      canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
    }
    const {unit,x,y}=projection(w,h,p.cx)
    c.setTransform(d,0,0,d,0,0)
    c.fillStyle='#211910';c.fillRect(0,0,w,h)
    const photo=backdrop(p.supper==='give'?'table':p.supper==='keep'?'shelf':'press')
    const span=p.supper?10:13
    if(photo.naturalWidth)c.drawImage(photo,x(-span/2),y(4.9),span*unit,6.5*unit)
    c.translate(x(0),y(0));c.scale(unit,-unit)
    if(!p.supper)hardware(p)
    renderBottle(p)
  }
  function hardware(p){
    const ry=3.49-.27*p.press,hand=lever(p.press)
    const metal=grad(.9,.41,['#33190c','#af7a3b','#ffeab0','#a07750','#39241d'])
    c.fillStyle=metal;c.fillRect(.94,ry,.32,.6)
    c.fillRect(.895,ry,.41,.15)
    c.lineCap='round'
    line(1.72,2.25,hand.x,hand.y,'#482a16',.119)
    line(1.72,2.28,hand.x,hand.y+.03,'#e2b56f',.05)
    disc(1.72,2.25,.1,'#664124')
    disc(hand.x,hand.y,.14,'#542815');disc(hand.x,hand.y+.03,.112,'#a95726')
    disc(hand.x-.028,hand.y+.085,.033,'#d49457')
  }
  function renderBottle(p){
    c.lineCap='round'
    c.translate(p.x,0)
    c.fillStyle='#0b0805a0';c.beginPath();c.ellipse(0,0,.53,.087,0,0,Math.PI*2);c.fill()
    const outline=new Path2D('M-.34 0 Q-.43 0 -.43 .13 L-.43 1.57 C-.43 1.95 -.16 1.99 -.151 2.38 L-.139 2.82 L-.175 2.85 V2.98 H.175 V2.85 L.139 2.82 L.151 2.38 C.16 1.99 .43 1.95 .43 1.57 V.13 Q.43 0 .34 0 Z')
    c.save();c.clip(outline)
    c.fillStyle=grad(-.43,.86,['#071812','#515d30db','#2d3d20df','#7f8137cc','#3d4c22f5','#102516'])
    c.fillRect(-.44,0,.88,3)
    if(p.level>.02){
      c.fillStyle=grad(-.43,.86,['#301601','#b94d05','#ffb11e','#ffda58','#d66a09','#8f3c03','#3d1502'])
      c.fillRect(-.43,.046,.86,Math.max(.01,p.level-.046))
      for(let i=0;i<42;i++)disc(.36*Math.sin(i*41),.05+(i*.57+p.time*.36)%p.level,.009+(i%4)*.004,'#fff0ad79')
      c.fillStyle='#ffedbc';c.fillRect(-.43,p.level,.86,p.foam)
      for(let i=0;i<50;i++)disc(.408*Math.sin(i*7),p.level+p.foam*(.6+Math.sin(i*.88+p.time*2)*.35),.01+(i%4)*.003,'#fffbea')
    }
    if(p.pour)line(.01,3.04,0,p.level,'#ffc030cb',.062*p.pour)
    c.fillStyle=grad(-.43,.86,['#11190593','#ffffe142','#f2f3d17d','#a4a96a13','#00000000','#15160823','#f4e5ad33','#3523092d'])
    c.fillRect(-.43,0,.86,3)
    line(-.12,2.2,-.105,2.83,'#fffee077',.022)
    line(-.36,.25,-.36,1.59,'#ffeec469',.023)
    line(-.16,2.959,.15,2.959,'#f6e1b6b5',.023)
    c.restore()
    c.strokeStyle='#0d1509';c.lineWidth=.025;c.stroke(outline)
    if(p.spill){
      for(let n=0;n<26;n++)disc(Math.sin(n*5)*.139,2.98+Math.sin(n*8)*.035,.035+.026*Math.sin(n*3)**2,'#ffecc3')
      for(const dx of [-.098,.06]){
        const end=2.98-p.spill*(dx<0?.95:.57)
        line(dx,2.98,dx,end,'#ffefca',.032)
        disc(dx,end,.031,'#fff5d3')
      }
    }
    if(p.cork){
      c.fillStyle='#4c2006'
      c.fillRect(-.164,2.96,.328,.272+.23*(1-p.cork))
      c.fillStyle=grad(-.17,.34,['#7c4621','#f1c686','#9c693b'])
      c.fillRect(-.148,2.97,.296,.245+.23*(1-p.cork))
    }
    if(p.cage){
      c.globalAlpha=p.cage
      for(let i=-1;i<=1;i++)line(.167*i,2.82,.13*i,3.21,'#dacbad',.019)
      for(const v of [2.82,2.85,3.21])line(-.18,v,.18,v,'#d8bd92',.021)
      c.globalAlpha=1
    }
    if(p.label){
      if(p.medal&&p.label>.7){
        for(const dx of [-1,1])line(.095*dx,2.08,0,1.75,'#8c1525',.066)
        disc(0,1.75,.194,'#e7b966')
        disc(0,1.75,.17,'#133b25')
        for(const dy of [0,.068,.134])for(const dx of [-1,1])disc(dx*(.05-dy*.22),1.81-dy,.049,'#efbe62')
      }
      c.globalAlpha=p.label
      c.scale(1,-1)
      c.fillStyle=grad(-.42,.84,['#a27c45','#fff2c8','#fff2c8','#a27c45'])
      c.fillRect(-.424,-1.48,.848,.99)
      c.lineWidth=.015;c.strokeStyle='#815226';c.strokeRect(-.38,-1.43,.76,.89)
      c.fillStyle='#502908';c.textAlign='center';c.font='bold 0.09px serif'
      c.fillText('DE SMET',0,-1.26,.7)
      c.font='bold 0.151px serif'
      c.fillText(p.name,0,-.94,.7)
      c.font='0.1px serif';c.fillText('1988',0,-.66)
      c.globalAlpha=1
    }
  }
  return {draw,real:false,dispose(){last=null;for(const photo of Object.values(art))photo.onload=null}}
}
