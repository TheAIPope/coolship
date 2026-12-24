import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// x and y relative to the centre of the head, z in cellar coordinates.
// Even the long chalk ages and the moving handle on 04 stay clear.
export const BARREL_TAG={x:.66,y:-.13,z:1.13,width:.35,height:.49,tilt:.08}

const tau=Math.PI*2
function gradient(g,...colors){
  colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c))
  return g
}
function path(c,d,fill,stroke,width=2){
  const p=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
  return p
}
function oval(c,x,y,rx,ry,ink,angle=0){
  c.beginPath()
  c.ellipse(x,y,rx,ry,angle,0,tau)
  c.fillStyle=ink
  c.fill()
}
function leaf(c,x,y,angle,size=1,ink=false){
  c.save()
  c.translate(x,y)
  c.rotate(angle)
  c.scale(size,size)
  const wash=gradient(c.createLinearGradient(0,-24,0,24),
    ...(ink?['#876844','#ead090','#543020']:['#28432a','#97a04d','#254122']))
  path(c,'M0 0 Q27 -47 107 -6 Q75 40 0 0Z',wash,ink?'#4b3117':'#25301c',2.7)
  for(let i=1;i<=7;i++){
    const a=i*10
    const h=Math.sin((a+12)*.031)*16
    path(c,'M'+a+' -2 l20 -'+h+' M'+a+' -2 l18 '+h,null,'#272316aa',1.2)
  }
  path(c,'M0 0 Q53 -1 103 -6',null,'#eed38b',2.5)
  c.restore()
}
function blossom(c){
  const ink='#533317'
  path(c,'M68 326 Q129 287 178 199 L200 174 M134 262 Q131 208 104 177',null,ink,10)
  leaf(c,148,242,.10,1,true)
  leaf(c,118,277,3.66,.79,true)
  leaf(c,102,173,3.72,.63,true)
  for(const [x,y,sz,a] of [[99,178,.63,-.44],[173,209,1,.62]]){
    c.save()
    c.translate(x,y)
    c.rotate(a)
    c.scale(sz,sz)
    const stain=gradient(c.createLinearGradient(-38,0,42,0),'#9f5024','#fff0ba','#c37b52','#744123')
    path(c,'M0 0 C-63 -39 -30 -73 2 -95 C32 -77 64 -26 0 0Z',stain,ink,5)
    path(c,'M0 -3 Q-33 -48 15 -84 M1 -3 Q25 -56 -11 -82 M-7 -8 Q-43 -39 -21 -70 M10 -10 Q42 -48 17 -73',null,ink,3)
    path(c,'M0 6 Q-34 -7 -47 -46 Q-18 -36 -7 -22 L1 -50 L8 -22 Q27 -43 47 -43 Q27 0 0 6Z',ink)
    c.restore()
  }
}

function orchardPrint(c,fruit,random){
  const pear=fruit==='Orchard pears',plum=fruit==='Golden plums',berry=fruit==='Wild raspberries'
  const outline='#461c13'
  function skin(d,x,y,r,...colors){
    const colour=gradient(c.createRadialGradient(x,y,4,x+r*.16,y+r*.1,r),...colors)
    const p=path(c,d,colour,outline,3.6)
    c.save()
    c.clip(p)
    for(let i=0;i<500;i++)
      oval(c,x+r*(random()*2-1),y+r*(random()*2-1),.5+random(),1.4, i%5?'#4c190653':'#fff7af88')
    for(let i=-12;i<23;i++)
      path(c,'M'+(x+i*7)+' '+(y+r)+' q30 -27 41 -68',null,'#4e190d7a',1.3)
    c.restore()
  }
  if(pear||plum){
    path(c,'M137 190 Q174 142 137 114',null,'#573515',10)
    leaf(c,151,143,3.23,.95)
    leaf(c,159,145,-.21,.9)
    if(pear){
      skin('M150 164 C192 152 171 198 214 227 C270 285 201 338 138 324 C52 330 47 253 87 222 C122 199 105 154 150 164Z',111,233,114,'#ffe872','#bcac29','#d57a16','#693b08')
      path(c,'M131 322 l10 -8 11 10 13 -4',null,outline,5)
    }else{
      skin('M145 166 C248 124 270 273 189 319 C74 363 -1 142 145 166Z',107,205,127,'#ffed7c','#ffb00a','#d5580b','#6f240e')
      path(c,'M136 167 C176 182 180 303 156 325',null,'#90210c99',5)
    }
  }else if(berry){
    path(c,'M157 201 Q171 162 151 123',null,'#49290b',9)
    leaf(c,156,140,3.3,1)
    leaf(c,157,148,-.24,.92)
    for(let i=0;i<5;i++){
      const n=[4,5,4,3,2][i]
      for(let j=0;j<n;j++){
        const x=150+(j-(n-1)*.5)*36,y=188+31*i+7*random()
        oval(c,x,y,23,25,gradient(c.createRadialGradient(x-10,y-9,2,x,y,25),'#ff9892','#d01b3d','#610520','#4b1019'))
        oval(c,x-9,y-10,4,6,'#ffeccf99',.5)
      }
    }
    path(c,'M150 155 L84 156 L118 174 L104 198 L151 175 L191 194 L182 172 L224 163Z','#36441c')
  }else{
    path(c,'M93 246 Q91 189 168 121 M158 132 Q197 149 196 216',null,'#473015',8)
    leaf(c,157,133,3.01,.99)
    leaf(c,160,136,.24,.83)
    for(const [x,y,a] of [[192,253,-.24],[101,274,.22]]){
      c.save()
      c.translate(x,y)
      c.rotate(a)
      skin('M0 -44 C80 -78 69 45 9 53 C-47 66 -85 -70 0 -44Z',-25,-21,75,'#ff7d58','#d51c1a','#911022','#450a15')
      oval(c,-26,-22,9,14,'#fff3caaf',.68)
      oval(c,-13,-28,4,5,'#fff8e6c4')
      path(c,'M-12 -40 Q1 -31 13 -42',null,'#531015',4)
      c.restore()
    }
  }
}

function stain(c,fruit,random){
  const dye=/pear|plum/.test(fruit)?'155,69,6':'130,15,43'
  const wash=c.createRadialGradient(148,230,6,148,230,115)
  for(const [offset,opacity] of [[0,.08],[.71,.31],[.84,.74],[.89,.92],[.93,.24],[1,0]])
    wash.addColorStop(offset,'rgba('+dye+','+opacity+')')
  c.fillStyle=wash
  c.fillRect(23,108,254,239)
  for(let i=0;i<72;i++){
    const a=i*1.7,r=89+random()*42
    oval(c,145+r*Math.cos(a),233+r*Math.sin(a),random()**3*6,random()**2*8,'rgba('+dye+',.44)',a)
  }
}

// A hand-poured rim, the press mark and the raised stamp. After tasting,
// the two halves are kept on the tag, with torn paper showing through.
function wax(c,phase){
  const open=phase==='memory',night=phase==='night'
  for(const side of open?[-1,1]:[0]){
    c.save()
    c.translate(150+18*side,226+6*side)
    c.rotate(side*.055-.16)
    const breakLine='M-4 -108 L7 -64 L-16 -31 L6 -5 L-9 19 L11 66 L-6 105'
    if(side){
      c.scale(.89,.89)
      c.clip(new Path2D(breakLine+' H'+side*124+' V-114Z'))
    }
    const rim=new Path2D()
    for(let i=0;i<96;i++){
      const a=i*tau/96,r=103+6*Math.sin(a*6)+2*Math.sin(a*11)+2*Math.cos(a*16)
      rim.lineTo(Math.sin(a)*r,Math.cos(a)*r)
    }
    rim.closePath()
    c.shadowBlur=c.canvas.width*.024
    c.shadowOffsetY=c.canvas.height*.017
    c.shadowColor='#3111009f'
    c.fillStyle=night
      ?gradient(c.createLinearGradient(-20,-97,35,97),'#83a3b2','#273455','#111933','#0d0d1d')
      :gradient(c.createLinearGradient(-20,-97,35,97),'#ff8460','#b01610','#6a0909','#45060b')
    c.fill(rim)
    c.shadowColor='transparent'
    oval(c,0,0,91,91,night
      ?gradient(c.createLinearGradient(0,-85,0,90),'#11182b','#486687','#8aa9ba')
      :gradient(c.createLinearGradient(0,-85,0,90),'#6d0a0a','#ef5633','#ff9d62'))
    oval(c,0,1,83,83,night
      ?gradient(c.createRadialGradient(-28,-23,7,0,0,90),'#3d5b88','#202f52','#161430')
      :gradient(c.createRadialGradient(-28,-23,7,0,0,90),'#f24f21','#c12310','#88030b'))
    const gold=gradient(c.createLinearGradient(0,-69,0,55),'#fee8a2','#fff8cc','#ffc261')
    c.shadowColor=night?'#0f0e22':'#560200'
    c.shadowOffsetY=c.canvas.height*.009
    if(night){
      path(c,'M7 -64 A65 65 0 1 0 63 18 A53 53 0 0 1 7 -64Z M34 -49 L41 -28 L60 -21 L40 -16 L34 7 L27 -15 L7 -21 L28 -28Z',gold)
    }else{
      for(let i=0;i<12;i++){
        c.rotate(tau/12)
        path(c,'M-7 -41 L0 -73 L7 -41 Z',gold)
      }
      oval(c,0,0,34,34,gold)
    }
    if(side){
      c.shadowColor='transparent'
      c.fillStyle='#7d421f55'
      c.fill(rim)
      path(c,breakLine,null,side>0?'#f67841':'#591710',9)
    }
    c.restore()
  }
}

const cut='M63 2 L235 2 L298 66 L298 417 L7 419 L2 65Z'
export function drawTag(c,tag){
  const {width,height}=c.canvas
  c.save()
  c.setTransform(width/300,0,0,height/420,0,0)
  c.clearRect(0,0,300,420)
  if(tag){
    const {phase,name,fruit,id}=tag
    const crop=fruit||'Sour cherries'
    let seed=911+Number(id||1)
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
    c.lineCap=c.lineJoin='round'
    c.clip(path(c,cut,gradient(c.createLinearGradient(40,0,222,411),
      '#bb8143','#f5d88e','#fff0bb','#f1d299','#dfb977','#ba7c3b'),'#83521f',4))
    path(c,'M69 15 H230 L285 72 V403 L19 406 L16 71Z',null,'#8d4a22',2.8)
    path(c,'M72 21 H227 L279 75 V397 L25 400 L22 74Z M43 105 H257 M46 347 H254',null,'#95481a',1.5)
    oval(c,150,39,24,24,'#986131')
    oval(c,150,39,21,21,gradient(c.createLinearGradient(133,29,159,59),'#392212','#eab762','#633414','#ffd686'))
    oval(c,150,39,13,13,'#381708')
    c.textAlign='center'
    c.fillStyle='#5f2611'
    c.font='bold 23px Georgia,serif'
    c.fillText(crop.toUpperCase(),150,91,225)
    c.font='italic bold 37px Georgia,serif'
    c.fillText(name||'Nº '+String(id).padStart(2,'0'),150,382,224)
    if(phase==='waiting')blossom(c)
    else if(phase==='ready')orchardPrint(c,crop,random)
    else if(phase==='resting'){
      c.globalAlpha=.40
      orchardPrint(c,crop,random)
      c.globalAlpha=1
      stain(c,crop,random)
    }else wax(c,phase)
    // Fibres, scuffs and foxing keep exactly the same places on every redraw.
    seed=77+Number(id||1)
    for(let i=0;i<3000;i++){
      c.fillStyle=i%2?'#6025061b':'#fffcda40'
      c.fillRect(random()*300,random()*420,.6+random()*2,1+random()*4)
    }
    path(c,'M259 419 L299 387 L298 419Z','#4b24095e')
    path(c,'M266 418 L299 391 L268 387Z',gradient(c.createLinearGradient(275,391,285,406),'#fff2be','#965727'))
  }
  c.restore()
}

function makeTag(){
  const {x,y,z,width,height,tilt}=BARREL_TAG
  const canvas=document.createElement('canvas')
  canvas.width=300
  canvas.height=420
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=2
  const parts=[]
  function tint(g,fn){
    const count=g.attributes.position.count
    const colors=new T.BufferAttribute(new Float32Array(count*4),4)
    for(let i=0;i<count;i++)colors.setXYZW(i,...fn(i))
    parts.push(g.setAttribute('color',colors))
  }
  // Curl the paper away from the hoop. The dimmer, offset copies cast
  // contact shadows into the cask recess without updating the shadow map.
  const plate=new T.PlaneGeometry(width,height,6,8)
  const p=plate.attributes.position
  for(let i=0;i<p.count;i++){
    const u=p.getX(i)/width,v=p.getY(i)/height
    p.setZ(i,.014*u+.037*(.5-v)**4+.015*u*u)
  }
  plate.rotateZ(tilt)
  tint(plate.clone().translate(.025,-.034,1.055-z),()=>[.009,.004,.001,.44])
  tint(plate.clone().translate(.018,-.022,1.075-z),()=>[.009,.004,.001,.26])
  tint(plate,i=>{
    const light=.88+.14*Math.sin(i%7)-.13*Math.max(0,Math.floor(i/7)-6)
    return [light,light,light,1]
  })
  const group=new T.Group()
  const paper=new T.Mesh(mergeGeometries(parts),new T.MeshBasicMaterial({
    map:texture,vertexColors:true,transparent:true,depthWrite:false,toneMapped:false
  }))
  group.add(paper)
  parts.length=0
  // Baked highlights on the brass tack and cotton twists. Both share a
  // single opaque draw, which also occludes the card inside the knot.
  function metal(g,color){
    const {normal:n}=g.attributes
    const base=new T.Color(color)
    tint(g,i=>{
      const lit=Math.max(0,-.43*n.getX(i)+.51*n.getY(i)+.74*n.getZ(i))
      const row=base.clone().multiplyScalar(.27+lit*.93).addScalar(.43*lit**18)
      return [row.r,row.g,row.b,1]
    })
  }
  const pin=.526-y,eye=height*(.5-39/420)
  function cord(points,r=.009,col=0xc02a12){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)))
    metal(new T.TubeGeometry(curve,points.length*4,r,6),col)
  }
  const u=-.041
  cord([[u-.022,pin,.008],[-.062,.493,.022],[-.043,.35,.034],
    [-.016,eye+.025,.023],[-.016,eye,.004],[-.01,eye+.04,-.009],
    [.009,.393,.01],[u+.024,pin,.008],[u,pin+.024,.008],[u-.022,pin,.008]])
  cord([[-.011,eye+.11,.01],[.039,.301,.035],[.06,.256,.034],
    [-.032,.313,.046],[-.077,.304,.041],[-.007,.293,.039],[.062,.205,.029]],.008)
  cord([[-.046,.295,.031],[-.018,.282,.045],[.003,.298,.038],[-.06,.319,.03],[-.09,.23,.032]],.008,0xe14021)
  metal(new T.CylinderGeometry(.018,.018,.05,12).rotateX(Math.PI/2).translate(u,pin,-.006),0xa46220)
  metal(new T.SphereGeometry(.034,14,9).scale(1,1,.5).translate(u,pin,.024),0xdf983c)
  group.add(new T.Mesh(mergeGeometries(parts),new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})))
  group.position.set(x,y,z)
  return {group,texture,ctx:canvas.getContext('2d')}
}

// One physical tag for the whole player cellar. Nothing ticks in the loop
// and a farm with no orchard order never allocates the meshes or texture.
export function mountBarrelTag(scene,invalidate){
  let model,last
  return {
    sync(tag){
      if(!tag||!Number.isInteger(tag.id)||tag.id<1||tag.id>6){
        if(!model?.group.visible)return
        model.group.visible=false
        invalidate()
        return
      }
      if(!model){
        model=makeTag()
        scene.add(model.group)
      }
      const key=JSON.stringify([tag.id,tag.name,tag.fruit,tag.phase])
      if(key===last&&model.group.visible)return
      const {x,y,z}=BARREL_TAG
      model.group.visible=true
      model.group.position.set((tag.id-1)%3*2-2+x,(tag.id<4?3.212:1.25)+y,z)
      if(key!==last){
        drawTag(model.ctx,tag)
        model.texture.needsUpdate=true
        last=key
      }
      invalidate()
    }
  }
}
