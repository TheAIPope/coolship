// The same cellar as Claire's first brew. The delivery hoses have been
// taken down and the cooper has made room for three casks abreast.
import * as T from 'three'
import {height} from './twin-model.js'
import {twinStage} from './twin-stage.js'
const {abs,hypot,min,max}=Math
const row=i=>(i-1)*1.76
const framing=.607
const pose=(i,g)=>i<0?{x:0,y:1.52,z:4.55,pitch:-.038,yaw:0}:
  {x:row(i)*.81,y:1.406,z:1.91,pitch:g.sold===i?-.34:-.112,yaw:-row(i)*.099}

// Each sign and chalk tally has the same scale and position on a baked
// head as on the animated one. The steel hoops remain outside the writing.
const owner=['C.','M.']
const chalk=['#ffe497','#bbf6ff']
function head(c,g,i){
  c.save()
  c.shadowBlur=5;c.shadowColor='#2a160c'
  c.lineJoin=c.lineCap='round'
  const who=g.picks.indexOf(i)
  if(g.marks[i]){
    c.beginPath()
    for(const [x,y] of g.marks[i])c.lineTo((x-.5)*263,65+157*y)
    c.strokeStyle=chalk[who]||'#fff6e2'
    c.lineWidth=18;c.stroke()
  }
  if(who>=0){
    c.textAlign='center';c.font='500 104px Caveat,cursive'
    c.fillStyle=chalk[who];c.fillText(owner[who],217,24)
  }
  if(g.age){
    c.strokeStyle='#fff9dfba';c.lineWidth=11
    c.beginPath()
    for(let n=0;n<g.age;n++){
      c.moveTo(-259+28*n,-53+4*n)
      c.lineTo(-268+28*n,27-2*n)
    }
    c.stroke()
  }
  c.restore()
}
function sign(c,sold){
  const w=c.canvas.width,h=c.canvas.height
  c.save()
  c.scale(w/512,h/144)
  const paint=c.createLinearGradient(0,0,512,156)
  paint.addColorStop(0,sold?'#34100a':'#0d1f25')
  paint.addColorStop(.43,sold?'#a24220':'#486975')
  paint.addColorStop(1,sold?'#541f0d':'#243338')
  c.fillStyle=paint;c.fillRect(0,0,512,144)
  c.font='bold 91px Georgia,serif';c.textAlign='center';c.fillStyle='#ffefca'
  c.shadowBlur=5;c.shadowColor='#000'
  c.fillText(sold?'Sold':'Shared',256,102)
  c.strokeStyle='#ffe4b6bc';c.lineWidth=4;c.strokeRect(9,9,494,126)
  for(const x of [31,481]){
    c.beginPath();c.arc(x,67,7,0,Math.PI*2);c.fill()
  }
  c.restore()
}
function install(scene,casks,coin){
  const tags=[true,false].map(sold=>{
    const canvas=document.createElement('canvas')
    canvas.width=512;canvas.height=144
    sign(canvas.getContext('2d'),sold)
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace
    const tag=new T.Mesh(new T.PlaneGeometry(1.026,.289),new T.MeshBasicMaterial({map}))
    scene.add(tag)
    return tag
  })
  const ties=[0xbe5831,0x406976].map(color=>{
    const group=new T.Group()
    group.position.set(.291,-.997,.576)
    const m=new T.MeshBasicMaterial({color,vertexColors:true,side:T.DoubleSide})
    for(const side of [1,-1]){
      const strip=new T.PlaneGeometry(.114,side>0?.331:.393,4,5)
      const p=strip.attributes.position,rgb=[]
      for(let j=0;j<p.count;j++){
        const x=p.getX(j),y=p.getY(j)
        p.setZ(j,.007*Math.sin(x*94)-.016*Math.sin(y*22))
        if(j>=25)p.setY(j,y+x*side*.41)
        const shade=(.73+.28*Math.sin(53*x))*(.86+.21*Math.cos(19*y))
        rgb.push(shade,shade,shade)
      }
      strip.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
      const ribbon=new T.Mesh(strip,m)
      ribbon.position.set(.059*side,-.158,-side*.009)
      ribbon.rotation.z=side*.298
      group.add(ribbon)
    }
    const stud=new T.SphereGeometry(.068,12,8)
    const rgb=[],p=stud.attributes.position
    for(let j=0;j<p.count;j++){
      const shade=.34+p.getY(j)*6+p.getZ(j)*4
      rgb.push(shade,shade,shade)
    }
    stud.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
    const brass=new T.Mesh(stud,new T.MeshBasicMaterial({color:0xe4b869,vertexColors:true}))
    brass.position.z=.026;group.add(brass)
    return group
  })
  return view=>{
    const {sold,guest,picks}=view
    casks.forEach((tub,i)=>{tub.visible=i!==sold})
    for(const [k,i] of [sold,guest].entries()){
      tags[k].position.set(row(i),.497,.359)
      tags[k].visible=i>=0
      tags[k].rotation.z=k?.018:-.017
      const tie=ties[k],parent=casks[picks[k]]
      tie.visible=!!parent
      if(tie.parent!==(parent||scene))(parent||scene).add(tie)
    }
    coin.position.x=row(sold);coin.visible=sold>=0
  }
}
// The anniversary cases sit on skids either side of the reserve. Pack the
// bottles into the same static oak and iron draws as the cellar itself.
function bottles({box,rod,oak,iron,metal,rnd}){
  for(const side of [-1,1]){
    const x=3.39*side
    for(let n=0;n<(side<0?2:3);n++){
      const y=n*.529,z=-.82-.075*n
      const X=x+.106*n*side
      for(const dx of [-.434,.434]){
        for(const dz of [-.353,.353])box(oak,0xb38662,X+dx,y+.253,z+dz,.078,.506,.084)
        for(let b=0;b<3;b++)box(oak,0xc29c76,X+dx,y+.072+b*.144,z,.042,.119,.721)
      }
      for(let a=0;a<6;a++)for(let b=0;b<3;b++){
        const bx=X+(a-2.5)*.123,bz=z+(b-1)*.165
        if(rnd()<.14)continue
        rod(bx,y+.183,bz,.057,.298,'y',0x27331b,.86,8)
        rod(bx,y+.351,bz,.043,.066,'y',0x2f3c19,.91,8)
        rod(bx,y+.415,bz,.022,.111,'y',0x344126,1.2,8)
        rod(bx,y+.481,bz,.029,.023,'y',rnd()>.2?0xb59452:0x9c371b,1.29,8)
      }
      for(let b=0;b<3;b++){
        box(oak,0xd5ac80,X,y+.072+b*.144,z+.39,.934,.119,.052)
        for(const s of [-1,1])rod(X+s*.411,y+.072+b*.144,z+.412,.013,.024,'z',metal,1.14,6)
      }
    }
  }
}
function locate(p,d,g){
  if(d.z>=-.002)return null
  // Front face and exposed side hoops share the same target.
  const surface=-p.z/d.z
  for(let i=0;i<3;i++){
    const x=row(i)
    const slab=(.36-p.z)/d.z
    if(abs(p.x+slab*d.x-x)<.556&&abs(p.y+slab*d.y-.566)<.241)return i
    if(g.sold===i)continue
    if(hypot(p.x+surface*d.x-x,p.y+surface*d.y-height)<.859)return i
  }
  // Find the closest visible point on a curved side, stopping short of
  // the wall. This also works when the player stands beside the frame.
  const denom=d.x*d.x+d.y*d.y
  let closest=Infinity,hit
  if(denom>1e-6)for(let i=0;i<3;i++){
    if(g.sold===i)continue
    const x=p.x-row(i),y=p.y-height,b=x*d.x+y*d.y
    const discriminant=b*b-denom*(x*x+y*y-.804**2)
    if(discriminant<0)continue
    const t=(-b-Math.sqrt(discriminant))/denom
    if(t>surface&&t<closest&&p.z+t*d.z> -1.63){closest=t;hit=i}
  }
  return hit
}
export const reserveRack={row,pose,framing,head,bottles,install,locate,fallback,
  key:g=>g.age+'|'+g.picks.join()}
export const reserveStage=(canvas,actions)=>twinStage(canvas,actions,reserveRack)

// Offline fallback. The projection is taken once from the real aisle.
// Keep the three extra frames for empty saddles rather than assuming a
// mirrored floor, since the lamps are reflected in the damp tiles.
export const atlas={w:1920,h:2304,scale:250,px:440,cx:960,cy:1174}
function fallback(canvas,ask){
  const c=canvas.getContext('2d'),art=new Image()
  const a=atlas
  art.onload=ask
  art.src=window.CELLAR_ASSETS?.['materials/reserve.webp']||'materials/reserve.webp'
  document.fonts.load('500 80px Caveat').then(ask,()=>{})
  let cx=a.cx,cy=a.cy,k=1
  const marker=document.createElement('canvas')
  marker.width=512;marker.height=144
  sign(marker.getContext('2d'),false)
  const barrel=i=>a.cx+(i-1)*a.px
  return {
    resize(w,h,d){canvas.width=w*d;canvas.height=h*d},
    locate(uv,g){
      const x=cx+uv.x*canvas.width/(2*k),y=cy-uv.y*canvas.height/(2*k)
      for(let i=0;i<3;i++){
        const dx=x-barrel(i)
        if(hypot(dx,y-a.cy)<220&&i!==g.sold||abs(dx)<181&&abs(y-1388)<76)return i
      }
      return null
    },
    draw(g,cam){
      const {width:w,height:h}=canvas
      const near=cam.position.z<2.1
      const focus=Math.round(cam.position.x/1.43)+1
      k=max(w/a.w,h/a.h,min(w/1381,h/1032))*(near?2.3:1)
      cx=near?barrel(focus):a.cx
      cy=near?focus===g.sold?1320:1190:a.h/2
      c.setTransform(1,0,0,1,0,0)
      c.fillStyle='#231c16';c.fillRect(0,0,w,h)
      c.setTransform(k,0,0,k,w/2-cx*k,h/2-cy*k)
      const ready=!!art.naturalWidth
      if(ready)c.drawImage(art,0,0,a.w,a.h,0,0,a.w,a.h)
      for(let i=0;i<3;i++){
        const x=barrel(i)
        if(i===g.sold){
          const left=x-240
          if(ready)c.drawImage(art,i*480,a.h,480,544,left,936,480,544)
          else {
            c.fillStyle='#f5d89d';c.font='bold 58px Georgia';c.textAlign='center'
            c.fillText('Sold',x,1388)
          }
          continue
        }
        if(!ready){
          c.beginPath();c.arc(x,a.cy,193,0,Math.PI*2)
          c.fillStyle='#825433';c.fill()
        }
        c.save();c.translate(x,a.cy);c.scale(.465,.465)
        c.shadowColor='#36200b';c.shadowBlur=3
        c.font='500 212px Caveat,cursive';c.textAlign='center';c.fillStyle='#fffbe7df'
        c.fillText(g.numbers[i],0,-128)
        head(c,g,i)
        c.restore()
        if(i===g.guest)c.drawImage(marker,x-138+(i-1)*34,1343,276,78)
      }
    },
    dispose(){art.onload=null}
  }
}
