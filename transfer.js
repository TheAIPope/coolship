import {stopWalk,facePoint,showLevel,explore,station,locationIndex} from './scene.js'
import {nightAt,nightLength,flowTime} from './night-clock.js'
import {updateCoolshipSound} from './audio.js'
import {icon} from './icons.js'
import './transfer.css'
import {nightTags} from './night-tags.js'

export const valvePose=[-1.11,4.36,-.96,-.29]
export const pan=[1.66,1.08,2.93]
const rim=[-.28,4.53,-.046,-.092]
let cancel
export function endTransfer(){cancel?.()}

// The player owns the camera. Only the first look and the optional shortcuts
// set a pose. The same pan continues to fill while the player is elsewhere.
export function transfer({play,moving,sound,toggleSound,story,save,night={start:Date.now()}},done=()=>{},replay=false){
  endTransfer()
  stopWalk()
  const begin=Number.isFinite(night.start)?Math.min(Date.now(),night.start):Date.now()
  const start=nightAt(begin)
  let atRim=false
  if(start.elapsed<1&&locationIndex()===2)facePoint([1.23,.99,2.73])
  const shot=document.createElement('section')
  shot.className='transfer'
  shot.setAttribute('aria-label','Coolship night')
  shot.innerHTML=`
    <div class="night-head">
      <div class="night-title"><small></small><strong></strong></div>
      <div class="night-time">${icon('moon')} <span></span></div>
      ${toggleSound?'<button data-night="sound" class="tour-tool"></button>':''}
      <button data-night="skip">Skip to dawn</button>
      <div class="night-line" role="progressbar" aria-label="Coolship night" aria-valuemin="0" aria-valuemax="${nightLength}"><i></i></div>
    </div>
    <p class="night-tip"></p>
    <div class="night-places"><button data-night="view">Pan view</button>
      <button data-night="visit"></button></div>`
  document.body.append(shot)
  const body=document.body
  const tags=story?.step==='wind'&&story.s.turn===0?nightTags(shot,story,save,play):null
  const restoreCard=body.classList.contains('story-card')
  body.classList.remove('story-card')
  body.classList.add('pouring')
  const bar=shot.querySelector('.night-line'),line=bar.firstElementChild
  const tip=shot.querySelector('p'),label=shot.querySelector('strong')
  const time=shot.querySelector('.night-time span'),travel=shot.querySelector('[data-night=visit]')
  const view=shot.querySelector('[data-night=view]')
  const volume=shot.querySelector('[data-night=sound]')
  const events=new AbortController(),listen={signal:events.signal}
  const text=(element,value)=>{if(element.textContent!==value)element.textContent=value}
  shot.querySelector('small').textContent=replay?'Coolship night · Replay':night.name||'Coolship night'
  function audio(){
    if(!volume)return
    volume.innerHTML=icon(sound()?'music':'silent')
    volume.setAttribute('aria-label',sound()?'Mute':'Sound on')
  }
  audio()
  let frame,previous=-Infinity,lastTick=-Infinity,lastRoom=-1,home=true
  function finish(complete){
    if(!shot.isConnected)return
    events.abort()
    tags?.dispose()
    cancelAnimationFrame(frame)
    stopWalk()
    shot.remove()
    body.classList.remove('pouring')
    if(restoreCard)body.classList.add('story-card')
    cancel=null
    showLevel(1,0)
    updateCoolshipSound(1,0,-1,0)
    if(complete){
      if(locationIndex()!==2)explore(true,2,valvePose)
      done()
    }
  }
  cancel=()=>finish(false)
  shot.querySelector('[data-night=skip]').onclick=()=>finish(true)
  volume?.addEventListener('click',()=>{toggleSound();audio()},listen)
  view.onclick=()=>{
    explore(true,2,atRim?valvePose:rim)
    tick(true)
  }
  travel.onclick=()=>{
    if(home)explore(true,0,tags?[1,5.55,0,-.155]:[-.4,5.15,.01,-.085])
    else explore(true,2,valvePose)
    play('door')
    tick(true)
  }
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'){
      e.preventDefault()
      e.stopImmediatePropagation()
      finish(true)
    }
  },{...listen,capture:true})
  function narrative(t,nearby){
    if(!nearby&&tags?.caption())return tags.caption()
    if(!nearby)return t<flowTime?'The pan is still filling upstairs. Walk back or use the shortcut.':'The flow has stopped. The pan is cooling upstairs.'
    if(t<10)return 'Hot wort flows from the kettle. The basket catches the hops.'
    if(tags&&t<23&&!story.woodPick)return 'There’s handwriting on the empty barrels below. You can visit while the pan fills.'
    if(t<23)return 'You can walk away. The coolship keeps filling while you’re gone.'
    if(t<43)return ''
    if(t<53)return 'Watch the steam curl toward the cold windows.'
    if(t<90)return ''
    if(t<101)return 'Cold air slips in through the shutters.'
    if(t<flowTime)return ''
    if(t<flowTime+13)return 'The pump falls quiet. The shallow pan lets the heat escape.'
    if(t<161)return ''
    return night.id?'At dawn this brew goes into barrel 0'+night.id+'.':'Nearly dawn. The brew will soon be ready for the cellar.'
  }
  function tick(force){
    if(!shot.isConnected||document.hidden)return
    const current=nightAt(begin)
    const {elapsed,remaining,clock,filled,heat,title}=current
    if(!remaining)return finish(true)
    const room=locationIndex()
    if(force||room!==lastRoom||elapsed-previous>=(room===2&&moving()?1/30:.25)){
      previous=elapsed
      // Reduced motion slows only texture animation, never the valve or volume.
      showLevel(filled,heat,moving()?elapsed:Math.floor(elapsed/4),current)
    }
    if(!force&&room===lastRoom&&elapsed-lastTick<.22)return
    lastRoom=room
    lastTick=elapsed
    const [x,z,yaw]=station().pose
    const dist=Math.hypot(x-pan[0],z-pan[2])
    home=room===2&&(Math.hypot(x-valvePose[0],z-valvePose[1])<1.55||Math.hypot(x-rim[0],z-rim[1])<1.05)
    view.hidden=!home
    atRim=Math.cos(yaw-rim[2])>.87
    text(view,atRim?'Inlet view':'Pan view')
    shot.dataset.elapsed=Math.floor(elapsed)
    shot.dataset.filled=String(filled)
    shot.dataset.heat=heat.toFixed(5)
    text(travel,home?'Visit cellar':'Back to pan')
    text(label,title)
    text(time,clock)
    const words=narrative(elapsed,room===2)
    tip.hidden=!words
    text(tip,words)
    line.style.transform='scaleX('+(elapsed/nightLength)+')'
    bar.setAttribute('aria-valuenow',String(Math.floor(elapsed)))
    updateCoolshipSound(filled,heat,room,dist,((pan[0]-x)*Math.cos(yaw)-(pan[2]-z)*Math.sin(yaw))/Math.max(1,dist),current)
  }
  function draw(){
    tick(false)
    if(shot.isConnected)frame=requestAnimationFrame(draw)
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick(true)},listen)
  if(start.elapsed<1)play('valve')
  // A resumed night may have ended while the app was closed. Let the caller
  // install its cleanup function before invoking its one completion handler.
  if(!start.remaining)queueMicrotask(()=>finish(true))
  else {tick(true);frame=requestAnimationFrame(draw)}
  return cancel
}
