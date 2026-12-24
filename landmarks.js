import * as T from 'three'
import {rooms,destinations} from './estate.js'
import {passage} from './layout.js'
import {icon} from './icons.js'
import {medallion} from './medallion.js'
import {facingFoeder} from './foeders.js'

export function hangKey(scene) {
  const brass=new T.MeshStandardMaterial({color:0xc79245,metalness:.63,roughness:.29})
  const dark=new T.MeshStandardMaterial({color:0x522e1e,roughness:.92})
  const red=new T.MeshStandardMaterial({color:0xb43115,roughness:.85})
  const group=new T.Group()
  group.position.set(-1.94,1.84,10.67)
  group.rotation.z=.12
  scene.add(group)
  function part(geometry,material,x,y,z){
    const m=new T.Mesh(geometry,material)
    m.position.set(x,y,z)
    group.add(m)
    return m
  }
  const ring=(r,w)=>new T.TorusGeometry(r,w,9,34)
  part(new T.BoxGeometry(.42,.81,.075),dark,0,.04,.15)
  part(new T.BoxGeometry(.37,.74,.015),brass,0,.04,.106)
  part(new T.BoxGeometry(.35,.72,.024),dark,0,.04,.095)
  part(new T.CylinderGeometry(.025,.022,.16,14),brass,0,.31,.028).rotation.x=Math.PI/2
  part(new T.SphereGeometry(.031,12,8),brass,0,.31,-.055)
  const cord=part(ring(.062,.007),red,0,.2,-.006)
  cord.scale.set(.53,1.96,1)
  part(ring(.074,.016),brass,0,.072,0)
  part(new T.CylinderGeometry(.021,.019,.29,12),brass,0,-.131,0)
  for(const y of [-.038,-.065,-.176,-.27])part(ring(.023,.009),brass,0,y,0).rotation.x=Math.PI/2
  for(const y of [-.244,-.214])part(new T.BoxGeometry(.089,.022,.026),brass,.05,y,0)
  const lamp=new T.PointLight(0xffb365,2.3,3.9)
  lamp.position.set(-1.94,2.37,9.74)
  scene.add(lamp)
}

const info={
  visitor:['bell','Adèle’s order'],orchard:['cherry','Léa’s stall'],
  valve:['brew','See a fill'],portraits:['family','Family'],street:['door','Open front door'],
  corker:['blend','Bottling table'],bond:['walk','To bottle room'],
  brew:['brew','Brew'],blend:['blend','Blending bench'],racks:['blend','House racks'],shelf:['moon','Family shelf'],
  letter:['mail','Read letter'],archive:['journal','Releases'],flight:['flight','Blind tasting'],
  cooper:['cellar','Visit Jules'],wind:['wind','Weather dial'],find:['spark','Inspect']
}
const layer=document.querySelector('#landmarks'), controls=document.querySelector('#tour')
const v=new T.Vector3()
let pins=[],spotlight=false,familiar=false,record,travel,heading,keepsake
const taken=[]
const priority=(a,b)=>a.priority-b.priority
export function mountMarkers(active,index,area) {
  const current=rooms[index]
  const links=destinations[current.id]
  layer.replaceChildren()
  controls.replaceChildren()
  keepsake?.el.remove()
  keepsake=null
  document.body.dataset.room=active?current.id:'rack'
  document.body.classList.remove('in-aisle','in-bond','in-street')
  pins=[]
  record=null
  spotlight=false
  if(!active)return
  controls.innerHTML=`
    <div class="tour-title"><button data-a="calendar" class="tour-heading"><span>${current.name}</span><small id="tour-date"></small></button>
    <div class="traveller"></div>
    <button data-a="camera" class="tour-tool" aria-label="Take a photograph" hidden>${icon('camera')}</button>
    <button data-a="tour-audio" aria-label="Sound" class="tour-tool"></button>
    <button data-a="map" class="floor-plan">${icon('map')} Map</button></div>
    <div class="travel"><button data-a="halt">Stop walking</button>${Object.values(links).map(i=>`<button data-a="stroll:${i}" aria-label="Walk to ${rooms[i].name}">${icon('walk')}${rooms[i].name}</button>`).join('')}
    ${index===3?`<button data-a="street-walk">${icon('walk')}Market lane</button>
      <button data-a="street-back">${icon('walk')}Taproom</button>
      <button data-a="adele">${icon('bell')}Adèle</button>`:''}
    ${index===2?`<button data-a="start-brew">${icon('brew')}Brew</button>`:''}
    ${index===0?`<button data-a="aisle">${icon('cellar')}Long cellar</button>
      <button data-a="rack-view">${icon('cellar')}Oak rack</button>
      <button data-a="to-bond">${icon('walk')}Bottle room</button>
      <button data-a="to-aisle">${icon('walk')}Long cellar</button>`:''}</div>
      ${index===0?'<button class="foeder-tag" hidden></button>':''}`
  record=controls.querySelector('.foeder-tag')
  travel=controls.querySelector('.travel')
  heading=controls.querySelector('.tour-heading span')
  for (const {key,at} of area.points) {
    if(links[key]!=null)continue
    const find=key==='find'
    const [glyph,base]=info[key]
    const label=key==='street'&&area.doorOpen?'Close front door':base
    const el=document.createElement('button')
    el.hidden=true
    el.dataset.a=find?'relic:'+index:'spot-'+key
    el.className='mark'+(find?' glint':'')
    // Keep the CSS anchor for each kind of pin. Project with an independent
    // translate so moving around does not relayout the label every frame.
    el.style.left=el.style.top='0px'
    el.setAttribute('aria-label',label)
    el.innerHTML=icon(glyph)+'<span>'+label+'</span>'
    if(find){
      // The chapter guide replaces the navigation layer while exploring.
      // The object itself should still respond when its story is locked.
      layer.after(el)
      keepsake={el,at:new T.Vector3(...at),corners:relicBounds(index,at)}
      continue
    }
    layer.append(el)
    pins.push({el,key,at:new T.Vector3(...at),width:label.length*7+53})
  }
}
export function refreshTour(s,sound){
  const when=document.querySelector('#tour-date')
  if(when){
    controls.querySelector('.traveller').innerHTML=s.house?medallion(s,true):''
    when.textContent=['Winter','Spring','Summer','Autumn'][s.turn%4]+' '+(1900+Math.floor(s.turn/4))
    controls.querySelector('[data-a=camera]').hidden=!s.regular?.visits
    const ad=controls.querySelector('[data-a=adele]')
    if(ad)ad.classList.toggle('calling',(s.regular?.due??0)<=s.turn)
    const b=controls.querySelector('[data-a=tour-audio]')
    b.innerHTML=icon(sound?'music':'silent')
    b.setAttribute('aria-pressed',String(sound))
  }
  familiar=s.keepsakes?.[document.body.dataset.room]!=null
  if(familiar)spotlight=false
}
let guideTimer
export function guide(){
  spotlight=true
  clearTimeout(guideTimer)
  guideTimer=setTimeout(()=>{spotlight=false},6000)
}
// Physical bounds relative to the four inspection points. The key's cord,
// teeth and the bell pull are well outside a fixed glint when seen close up.
function relicBounds(index,[x,y,z]){
  const [w,h,d,dx,dy]=[
    [.32,.66,.06,0,-.04], [.28,.06,.28,0,-.04],
    [.34,.92,.34,.08,-.12], [.54,.70,.04,0,0]
  ][index]
  return Array.from({length:8},(_,i)=>new T.Vector3(
    x+dx+(i&1?w:-w)/2,y+dy+(i&2?h:-h)/2,z+(i&4?d:-d)/2))
}
export function placeKeepsake(camera,index,following){
  if(!keepsake)return
  const {el,at,corners}=keepsake
  const {x,z}=camera.position,distance=camera.position.distanceTo(at)
  // The key hangs on the rack side of the arch. No reading it through
  // masonry from the long cellar, or across the street from outside.
  if(index===0&&(z>at.z||z<1)||index===3&&x>5.06||
      !spotlight&&distance>[10,4.4,7,6][index]){
    if(!el.hidden)el.hidden=true
    return
  }
  const w=innerWidth,h=innerHeight
  let l=w,t=h,r=0,b=0
  for(const corner of corners){
    v.copy(corner).project(camera)
    if(v.z>=1||v.z<0)continue
    const u=(1+v.x)*w/2,q=(1-v.y)*h/2
    l=Math.min(l,u);r=Math.max(r,u)
    t=Math.min(t,q);b=Math.max(b,q)
  }
  l=Math.max(0,l);r=Math.min(w,r);t=Math.max(0,t);b=Math.min(h,b)
  if(l>=r||t>=b){
    if(!el.hidden)el.hidden=true
    return
  }
  if(el.hidden)el.hidden=false
  const px=Math.round((l+r)/2),py=Math.round((t+b)/2)
  const width=Math.max(54,Math.round(r-l)+16),height=Math.max(54,Math.round(b-t)+16)
  if(px!==keepsake.x||py!==keepsake.y){
    keepsake.x=px;keepsake.y=py
    el.style.translate=px+'px '+py+'px'
  }
  if(width!==keepsake.width||height!==keepsake.height){
    keepsake.width=width;keepsake.height=height
    el.style.width=width+'px'
    el.style.height=height+'px'
  }
  const far=distance>2.35
  const quiet=document.body.matches('.legacy,.first-day,.pouring')
  const action=quiet?'Look closer':far?'Walk closer':familiar?'Read again':'Inspect'
  // Leave the item itself visible. The glint is at the edge, with a
  // caption only on a free walk and when there is room for it.
  el.classList.toggle('near',!far&&!following)
  el.classList.toggle('distant',far)
  el.classList.toggle('subtle',quiet||familiar)
  el.classList.toggle('unmarked',following||!spotlight&&distance>(quiet||familiar?2.8:4.4))
  el.classList.toggle('caption',!quiet&&t>(h<500?130:176)&&px>65&&px<w-65)
  if(keepsake.action!==action){
    keepsake.action=action
    el.lastElementChild.textContent=action
    el.setAttribute('aria-label',action+' · '+rooms[index].object)
  }
}
export function placeMarkers(camera,index,following){
  if(document.body.classList.contains('pouring'))return
  const path=passage(index,camera.position.x,camera.position.z)
  const hidePins=!!path&&path.t>=0&&path.t<=path.link.length||following
  if(layer.hidden!==hidePins)layer.hidden=hidePins
  if(travel)travel.classList.toggle('underway',following)
  if(hidePins){
    if(record&&!record.hidden)record.hidden=true
    return
  }
  if(record){
    const deep=camera.position.z>=38
    const label=deep?'Bottle room':camera.position.z>10.85?'Long cellar':'Cellar'
    if(heading.textContent!==label)heading.textContent=label
    const f=!deep&&facingFoeder(camera)
    if(record.hidden!==!f)record.hidden=!f
    if(f&&record.dataset.a!=='foeder:'+f.number){
      record.dataset.a='foeder:'+f.number
      record.innerHTML=icon('journal')+' Foeder '+f.number+' · Read the ledger'
    }
  }
  const w=innerWidth,h=innerHeight
  const top=h<500?86:130
  taken.length=0
  for (const p of pins){
    // Anchor the single rack control to the bay in front of us. On a
    // narrow phone the centre bay leaves the frame by the outer two.
    if(p.key==='racks'&&camera.position.z>38){
      const x=camera.position.x,look=camera.matrixWorld.elements
      const aim=x+(47.25-camera.position.z)*look[8]/Math.min(-.1,look[10])
      p.at.x=2.5*Math.round(Math.max(-1,Math.min(1,aim/2.5)))
      p.at.y=.94
    }
    p.distance=camera.position.distanceTo(p.at)
    p.priority=p.key==='valve'?-1:p.distance
  }
  pins.sort(priority)
  for(const p of pins){
    const {at,el,width,distance}=p
    v.copy(at).project(camera)
    // Put the shortcut below the chalk pickup date even when the board
    // shrinks in the distance. Keep the same generous touch target.
    const x=Math.round((v.x+1)*w/2),y=Math.round((1-v.y)*h/2)+(p.key==='racks'?51:0)
    const outside=v.z>=1||v.z<0||x<6||x>w-6||y<top-20||y>h-45
    const wrongRoom=index===0&&at.z>=38&&camera.position.z<37.75||
      index===3&&p.key!=='street'&&(camera.position.x>=5.06)!==(p.key==='orchard'||p.key==='visitor')
    // A fitting on the wall should not obscure a room from across the bar.
    const tooFar=distance>(p.key==='valve'?5.6:p.key==='street'?5.6:p.key==='bond'?5.1:9.8)
    const noShelf=p.key==='shelf'&&(distance>2.9||!document.body.classList.contains('night-tray'))
    const hide=outside||wrongRoom||noShelf||tooFar||spotlight||
      ((x<144||x>w-165)&&y>h-(h<500?95:135))||
      taken.some(a=>Math.abs(y-a.y)<53&&Math.abs(x-a.x)<(a.width+width)/2)
    if(el.hidden!==hide)el.hidden=hide
    if(hide)continue
    const px=Math.max(width/2+5,Math.min(w-width/2-5,x))
    if(p.x!==px||p.y!==y){
      p.x=px
      p.y=y
      el.style.translate=px+'px '+y+'px'
    }
    taken.push(p)
  }
}
export function endGuide(){spotlight=false}
