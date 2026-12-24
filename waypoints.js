import {Vector3} from 'three'
import {floorHeight,local,passage} from './layout.js'
import './waypoints.css'

const clamp=(x,lo,hi)=>Math.max(lo,Math.min(x,hi))

// At a doorway the room changes halfway through the passage. Keep looking
// along the passage, even after crossing the threshold of the first room.
function approach(aim,room,exit,eye){
  const hall=passage(room,eye.x,eye.z)
  if(hall&&hall.link.room===(room===1?exit:room)){
    const {link,t}=hall
    const ahead=t+(room===1?1:-1)*2.4
    const [x,z]=local(room,link.x+link.dx*ahead,link.z+link.dz*ahead)
    aim.set(x,floorHeight(room,x,z)+1.52,z)
  }else if(room===0&&eye.z>10.8){
    // From the bottle room, pass through the arch before turning upstairs.
    aim.set(0,1.4,eye.z>38.6?37.5:9.3)
  }else if(room===1&&exit===2&&(eye.x<4.5||eye.z>3.45)){
    // Hang over the first tread rather than the open space in front of it.
    aim.set(4.98,1.08,1.92)
  }
}

// Face and walk are two different actions. Only one world marker is visible.
// Off screen it turns the view, on screen it walks over or uses the object.
export function waypoint({destination,auto,direction,g}){
  destination.className=direction.className='quest-beacon'
  destination.replaceChildren()
  destination.style.left=destination.style.top='0px'
  direction.innerHTML='<span></span>'
  const caption=direction.lastElementChild
  const tip=auto.previousElementSibling
  tip.textContent=tip.textContent.replace(' · ','\n')
  const point=new Vector3()
  let lastAction,lastX,lastY,lastSize
  return ({camera,aim,there,near,tracking,room})=>{
    if(!there)approach(aim,room,g.room,camera.position)
    const action=tracking?'Stop walking':near?g.target:'Walk there'
    if(lastAction!==action){
      auto.textContent=action
      auto.classList.toggle('gold',near&&!tracking)
      destination.setAttribute('aria-label',action)
      lastAction=action
    }
    if(tracking){
      if(!direction.hidden)direction.hidden=true
      if(!destination.hidden)destination.hidden=true
      return aim
    }
    const w=innerWidth,h=innerHeight
    // The fourth barrel has Lucie’s chalk heart just left of its number.
    // Focus on the heart itself. Other interactions use the physical fitting.
    const heart=room===0&&there
    point.copy(aim)
    if(heart)point.set(-2.417,1.395,1.041)
    point.applyMatrix4(camera.matrixWorldInverse)
    const diameter=heart?clamp(.20*h*camera.projectionMatrix.elements[5]/Math.max(.1,-point.z),18,77):19
    const behind=point.z>=-.01,left=point.x<0
    point.applyMatrix4(camera.projectionMatrix)
    const x=w*(1+point.x)/2,y=h*(1-point.y)/2
    const sideways=behind||x<0||x>w
    const away=sideways||y<0||y>h
    if(destination.hidden!==away)destination.hidden=away
    if(direction.hidden===away)direction.hidden=!away
    if(away){
      const label=sideways?(left?'Turn left':'Turn right'):(y<0?'Look up':'Look down')
      if(caption.textContent!==label){
        caption.textContent=label
        direction.dataset.edge=sideways?left?'left':'right':y<0?'up':'down'
      }
    }else{
      const short=h<510
      const low=short?h*.71:h-Math.min(188,Math.max(148,h*.21))
      const top=short?h*.31:Math.min(h*.32,174)
      const size=Math.round(diameter)
      if(lastSize!==size){
        lastSize=size
        destination.style.setProperty('--ring-size',size+'px')
      }
      const px=Math.round(clamp(x,26,w-26)),py=Math.round(clamp(y,top,low))
      if(lastX!==px||lastY!==py){
        lastX=px
        lastY=py
        destination.style.translate=px+'px '+py+'px'
      }
    }
    return aim
  }
}
